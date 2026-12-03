package com.sevenupdown.service;

import com.sevenupdown.dto.*;
import com.sevenupdown.entity.DailyBetCounter;
import com.sevenupdown.entity.GameConfig;
import com.sevenupdown.entity.GameRound;
import com.sevenupdown.entity.User;
import com.sevenupdown.entity.WalletTransaction;
import com.sevenupdown.enums.BetOption;
import com.sevenupdown.enums.Role;
import com.sevenupdown.enums.RoundResult;
import com.sevenupdown.enums.TransactionType;
import com.sevenupdown.exception.BadRequestException;
import com.sevenupdown.exception.ForbiddenException;
import com.sevenupdown.exception.NotFoundException;
import com.sevenupdown.repository.GameConfigRepository;
import com.sevenupdown.repository.GameRoundRepository;
import com.sevenupdown.repository.UserRepository;
import com.sevenupdown.repository.WalletTransactionRepository;
import com.sevenupdown.util.DiceRoller;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.ReentrantLock;

@Service
public class GameService {

    private final UserRepository userRepository;
    private final GameConfigRepository gameConfigRepository;
    private final GameRoundRepository gameRoundRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final DiceRoller diceRoller;
    private final OperationsWalletService operationsWalletService;
    private final MongoTemplate mongoTemplate;
    private final ConcurrentHashMap<UUID, ReentrantLock> playerLocks = new ConcurrentHashMap<>();

    public GameService(
        UserRepository userRepository,
        GameConfigRepository gameConfigRepository,
        GameRoundRepository gameRoundRepository,
        WalletTransactionRepository walletTransactionRepository,
        DiceRoller diceRoller
    ) {
        this(userRepository, gameConfigRepository, gameRoundRepository, walletTransactionRepository, diceRoller, null, null);
    }

    @Autowired
    public GameService(
        UserRepository userRepository,
        GameConfigRepository gameConfigRepository,
        GameRoundRepository gameRoundRepository,
        WalletTransactionRepository walletTransactionRepository,
        DiceRoller diceRoller,
        OperationsWalletService operationsWalletService,
        MongoTemplate mongoTemplate
    ) {
        this.userRepository = userRepository;
        this.gameConfigRepository = gameConfigRepository;
        this.gameRoundRepository = gameRoundRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.diceRoller = diceRoller;
        this.operationsWalletService = operationsWalletService;
        this.mongoTemplate = mongoTemplate;
    }

    public GameConfigResponse getConfig() {
        GameConfig config = getOrThrowConfig();
        return toConfigResponse(config);
    }

    public RollResponse rollDice(UUID playerId, RollRequest request, String idempotencyKey) {
        if (idempotencyKey == null || idempotencyKey.isBlank()) {
            throw new BadRequestException("MISSING_IDEMPOTENCY_KEY", "X-Idempotency-Key header is required.");
        }
        String normalizedKey = idempotencyKey.trim();
        if (normalizedKey.length() > 128) {
            throw new BadRequestException("INVALID_IDEMPOTENCY_KEY", "X-Idempotency-Key must be at most 128 characters.");
        }

        // Fast-path idempotency check
        Optional<GameRound> existing = gameRoundRepository.findByPlayerIdAndIdempotencyKey(playerId, normalizedKey);
        if (existing.isPresent()) {
            return toRollResponse(existing.get());
        }

        ReentrantLock lock = playerLocks.computeIfAbsent(playerId, ignored -> new ReentrantLock());
        lock.lock();
        try {
            // Re-check idempotency after acquiring per-player lock
            existing = gameRoundRepository.findByPlayerIdAndIdempotencyKey(playerId, normalizedKey);
            if (existing.isPresent()) {
                return toRollResponse(existing.get());
            }

            User player = userRepository.findById(playerId)
                .orElseThrow(() -> new NotFoundException("USER_NOT_FOUND", "Player account not found."));

            if (!player.isActive()) {
                throw new ForbiddenException("ACCOUNT_DISABLED", "Your account is currently deactivated.");
            }
            if (player.getRole() != Role.PLAYER) {
                throw new ForbiddenException("PLAYER_ONLY", "Only player accounts can play rounds.");
            }

            GameConfig config = getOrThrowConfig();
            if (!config.isGameEnabled()) {
                throw new BadRequestException("GAME_DISABLED", "The game is currently paused. Please try again later.");
            }

            long stake = request.stake();
            validateStake(stake, config, player.getCoinBalance());
            enforcePlayerLimits(player, stake);

            long balanceBefore = player.getCoinBalance();
            long balanceAfterDebit = balanceBefore - stake;

            BetOption option = request.selectedOption();
            double multiplier = resolveMultiplier(option, config);
            BigDecimal marginSnapshot = config.getPlatformMarginPercent() != null
                ? config.getPlatformMarginPercent().setScale(2, RoundingMode.HALF_UP)
                : new BigDecimal("15.00");

            int diceOne;
            int diceTwo;
            int total;
            boolean won;

            if (diceRoller.supportsMarginProbability()) {
                double probRoll = diceRoller.nextProbabilityRoll();
                BigDecimal rtpRatio = new BigDecimal("100.00")
                    .subtract(marginSnapshot)
                    .divide(new BigDecimal("100.00"), 8, RoundingMode.HALF_UP);
                double winProbability = multiplier > 0
                    ? rtpRatio.divide(BigDecimal.valueOf(multiplier), 8, RoundingMode.HALF_UP).doubleValue()
                    : 0.0;
                winProbability = Math.max(0.0, Math.min(1.0, winProbability));
                won = probRoll < winProbability;
                int[] pair = pickDicePairForOutcome(option, won);
                diceOne = pair[0];
                diceTwo = pair[1];
                total = diceOne + diceTwo;
            } else {
                diceOne = diceRoller.rollDie();
                diceTwo = diceRoller.rollDie();
                total = diceOne + diceTwo;
                won = isWin(option, total);
            }

            RoundResult result = won ? RoundResult.WIN : RoundResult.LOSS;
            BigDecimal stakeBd = BigDecimal.valueOf(stake);
            BigDecimal multBd = BigDecimal.valueOf(multiplier);
            long payout = won ? stakeBd.multiply(multBd).setScale(0, RoundingMode.HALF_UP).longValue() : 0L;
            long balanceAfter = Math.addExact(balanceAfterDebit, payout);

            GameRound round = new GameRound();
            round.setBetId(nextBetId());
            round.setPlayerId(player.getId());
            round.setSelectedOption(option);
            round.setStake(stake);
            round.setDiceOne(diceOne);
            round.setDiceTwo(diceTwo);
            round.setTotal(total);
            round.setMultiplier(multiplier);
            round.setMarginSnapshot(marginSnapshot);
            round.setPayout(payout);
            round.setResult(result);
            round.setBalanceBefore(balanceBefore);
            round.setIdempotencyKey(normalizedKey);

            // Settle via Operations 2052 BEFORE persisting/revealing outcome; use deterministic tranid so retries are idempotent
            boolean opsSettled = false;
            String roundIdStr = round.getId().toString();
            if (operationsWalletService != null && operationsWalletService.isOpsSession(player)) {
                String gidPrefix = (player.getOpsGid() != null && !player.getOpsGid().isBlank()) ? player.getOpsGid().trim() : "0";
                String deterministicTranId = gidPrefix + "-" + normalizedKey + "-1";
                balanceAfter = operationsWalletService.creditTransfer(
                    player,
                    roundIdStr,
                    deterministicTranId,
                    stake,
                    payout,
                    "spin",
                    1
                );
                opsSettled = true;
            }

            try {
                round.setBalanceAfter(balanceAfter);
                player.setCoinBalance(balanceAfter);
                player.setLastBetAt(Instant.now());
                userRepository.save(player);
                round = gameRoundRepository.save(round);
            } catch (RuntimeException persistenceEx) {
                if (opsSettled) {
                    try {
                        operationsWalletService.refundRound(player, roundIdStr, stake);
                    } catch (Exception refundEx) {
                        // Best-effort refund logged in OperationsWalletService
                    }
                }
                throw persistenceEx;
            }

            WalletTransaction debitTx = new WalletTransaction();
            debitTx.setUserId(player.getId());
            debitTx.setGameRoundId(round.getId());
            debitTx.setType(TransactionType.BET_DEBIT);
            debitTx.setAmount(stake);
            debitTx.setBalanceBefore(balanceBefore);
            debitTx.setBalanceAfter(balanceAfterDebit);
            debitTx.setDescription("Stake placed on " + option.name() + " (" + stake + " coins)");
            walletTransactionRepository.save(debitTx);

            if (won && payout > 0) {
                WalletTransaction creditTx = new WalletTransaction();
                creditTx.setUserId(player.getId());
                creditTx.setGameRoundId(round.getId());
                creditTx.setType(TransactionType.WIN_CREDIT);
                creditTx.setAmount(payout);
                creditTx.setBalanceBefore(balanceAfterDebit);
                creditTx.setBalanceAfter(balanceAfter);
                creditTx.setDescription("Won " + payout + " coins on " + option.name() + " (rolled " + total + ")");
                walletTransactionRepository.save(creditTx);
            }

            return toRollResponse(round);
        } finally {
            lock.unlock();
        }
    }

    public PageResponse<GameRoundResponse> getPlayerHistory(UUID playerId, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        return PageResponse.from(
            gameRoundRepository
                .findByPlayerIdOrderByCreatedAtDesc(playerId, PageRequest.of(safePage, safeSize))
                .map(GameService::toRoundResponse)
        );
    }

    private void validateStake(long stake, GameConfig config, long currentBalance) {
        if (stake < config.getMinStake()) {
            throw new BadRequestException("STAKE_TOO_LOW", "Minimum stake is " + config.getMinStake() + " coins.");
        }
        if (stake > config.getMaxStake()) {
            throw new BadRequestException("STAKE_TOO_HIGH", "Maximum stake is " + config.getMaxStake() + " coins.");
        }
        if (config.getStakeStep() > 0 && stake % config.getStakeStep() != 0) {
            throw new BadRequestException("INVALID_STAKE_STEP", "Stake must be a multiple of " + config.getStakeStep() + " coins.");
        }
        if (stake > currentBalance) {
            throw new BadRequestException("INSUFFICIENT_BALANCE", "Insufficient virtual coin balance for this stake.");
        }
    }

    private int[] pickDicePairForOutcome(BetOption option, boolean won) {
        List<int[]> matching = new ArrayList<>(30);
        for (int d1 = 1; d1 <= 6; d1++) {
            for (int d2 = 1; d2 <= 6; d2++) {
                if (isWin(option, d1 + d2) == won) {
                    matching.add(new int[] { d1, d2 });
                }
            }
        }
        return matching.get(diceRoller.nextInt(matching.size()));
    }

    public static boolean isWin(BetOption option, int total) {
        return switch (option) {
            case LOW -> total >= 2 && total <= 6;
            case SEVEN -> total == 7;
            case HIGH -> total >= 8 && total <= 12;
        };
    }

    public static double resolveMultiplier(BetOption option, GameConfig config) {
        return switch (option) {
            case LOW -> config.getLowMultiplier();
            case SEVEN -> config.getSevenMultiplier();
            case HIGH -> config.getHighMultiplier();
        };
    }

    private GameConfig getOrThrowConfig() {
        return gameConfigRepository.findById(GameConfig.DEFAULT_CONFIG_ID)
            .orElseThrow(() -> new NotFoundException("CONFIG_NOT_FOUND", "Game configuration is not initialized."));
    }

    public static GameConfigResponse toConfigResponse(GameConfig config) {
        BigDecimal margin = config.getPlatformMarginPercent() != null
            ? config.getPlatformMarginPercent().setScale(2, RoundingMode.HALF_UP)
            : new BigDecimal("15.00");
        BigDecimal rtp = config.getRtpPercent() != null
            ? config.getRtpPercent().setScale(2, RoundingMode.HALF_UP)
            : new BigDecimal("100.00").subtract(margin).setScale(2, RoundingMode.HALF_UP);
        return new GameConfigResponse(
            config.getMinStake(),
            config.getMaxStake(),
            config.getStakeStep(),
            config.getLowMultiplier(),
            config.getSevenMultiplier(),
            config.getHighMultiplier(),
            margin,
            rtp,
            config.isGameEnabled(),
            config.getDefaultStartingCoins(),
            config.getConfigVersion(),
            config.getUpdatedAt(),
            config.getUpdatedBy()
        );
    }

    private void enforcePlayerLimits(User player, long stake) {
        if (player.getMaxStakeLimit() != null && stake > player.getMaxStakeLimit()) {
            throw new BadRequestException(
                "MAX_STAKE_LIMIT_EXCEEDED",
                "Stake exceeds your configured maximum limit of " + player.getMaxStakeLimit() + "."
            );
        }
        if (player.getCooldownSeconds() != null && player.getCooldownSeconds() > 0 && player.getLastBetAt() != null) {
            Instant readyAt = player.getLastBetAt().plusSeconds(player.getCooldownSeconds());
            if (Instant.now().isBefore(readyAt)) {
                String msg = (player.getResponsiblePlayMessage() != null && !player.getResponsiblePlayMessage().isBlank())
                    ? player.getResponsiblePlayMessage()
                    : "Please wait for your cooldown period to finish before placing another bet.";
                throw new BadRequestException("COOLDOWN_ACTIVE", msg);
            }
        }
        if (player.getDailyWagerLimit() != null && player.getDailyWagerLimit() > 0) {
            Instant startOfDay = LocalDate.now(ZoneOffset.UTC).atStartOfDay().toInstant(ZoneOffset.UTC);
            long todayWagered = Objects.requireNonNullElse(
                gameRoundRepository.sumStakeByPlayerIdSince(player.getId(), startOfDay),
                0L
            );
            if (todayWagered + stake > player.getDailyWagerLimit()) {
                String msg = (player.getResponsiblePlayMessage() != null && !player.getResponsiblePlayMessage().isBlank())
                    ? player.getResponsiblePlayMessage()
                    : "Daily wager limit (" + player.getDailyWagerLimit() + ") exceeded.";
                throw new BadRequestException("DAILY_WAGER_LIMIT_EXCEEDED", msg);
            }
        }
    }

    private String nextBetId() {
        String datePart = LocalDate.now(ZoneOffset.UTC).format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        if (mongoTemplate == null) {
            return "lucky-" + datePart + "-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase();
        }
        String counterId = "lucky-" + datePart;
        DailyBetCounter counter = mongoTemplate.findAndModify(
            Query.query(Criteria.where("_id").is(counterId)),
            new Update().inc("seq", 1L),
            FindAndModifyOptions.options().upsert(true).returnNew(true),
            DailyBetCounter.class
        );
        long seq = counter != null ? counter.getSeq() : 1L;
        return "lucky-" + datePart + "-" + seq;
    }

    public static RollResponse toRollResponse(GameRound r) {
        return new RollResponse(
            r.getId(),
            r.getDiceOne(),
            r.getDiceTwo(),
            r.getTotal(),
            r.getSelectedOption(),
            r.getStake(),
            r.getMultiplier(),
            r.getPayout(),
            r.getResult(),
            r.getBalanceBefore(),
            r.getBalanceAfter(),
            r.getCreatedAt()
        );
    }

    public static GameRoundResponse toRoundResponse(GameRound r) {
        String betId = (r.getBetId() != null && !r.getBetId().isBlank())
            ? r.getBetId()
            : r.getId().toString().substring(0, 8);
        return new GameRoundResponse(
            r.getId(),
            betId,
            r.getSelectedOption(),
            r.getStake(),
            r.getDiceOne(),
            r.getDiceTwo(),
            r.getTotal(),
            r.getMultiplier(),
            r.getPayout(),
            r.getResult(),
            r.getBalanceBefore(),
            r.getBalanceAfter(),
            r.getCreatedAt()
        );
    }
}
