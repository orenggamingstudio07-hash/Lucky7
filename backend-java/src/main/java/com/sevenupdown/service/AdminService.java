package com.sevenupdown.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sevenupdown.dto.*;
import com.sevenupdown.entity.*;
import com.sevenupdown.enums.BetOption;
import com.sevenupdown.enums.Role;
import com.sevenupdown.enums.RoundResult;
import com.sevenupdown.enums.TransactionType;
import com.sevenupdown.exception.BadRequestException;
import com.sevenupdown.exception.NotFoundException;
import com.sevenupdown.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.support.PageableExecutionUtils;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final GameConfigRepository gameConfigRepository;
    private final GameRoundRepository gameRoundRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final AdminAuditLogRepository adminAuditLogRepository;
    private final MongoTemplate mongoTemplate;
    private final ObjectMapper objectMapper;

    public AdminService(
        UserRepository userRepository,
        GameConfigRepository gameConfigRepository,
        GameRoundRepository gameRoundRepository,
        WalletTransactionRepository walletTransactionRepository,
        AdminAuditLogRepository adminAuditLogRepository,
        MongoTemplate mongoTemplate,
        ObjectMapper objectMapper
    ) {
        this.userRepository = userRepository;
        this.gameConfigRepository = gameConfigRepository;
        this.gameRoundRepository = gameRoundRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.adminAuditLogRepository = adminAuditLogRepository;
        this.mongoTemplate = mongoTemplate;
        this.objectMapper = objectMapper;
    }

    public AdminDashboardResponse getDashboard() {
        long totalPlayers = userRepository.countByRole(Role.PLAYER);
        long activePlayers = userRepository.countByRoleAndActiveTrue(Role.PLAYER);
        long totalCoinBalance = Objects.requireNonNullElse(userRepository.sumCoinBalanceByRole(Role.PLAYER), 0L);

        Instant startOfToday = LocalDate.now(ZoneOffset.UTC).atStartOfDay().toInstant(ZoneOffset.UTC);
        long roundsToday = gameRoundRepository.countByCreatedAtAfter(startOfToday);
        long stakeToday = Objects.requireNonNullElse(gameRoundRepository.sumStakeSince(startOfToday), 0L);
        long payoutToday = Objects.requireNonNullElse(gameRoundRepository.sumPayoutSince(startOfToday), 0L);
        long netMovementToday = stakeToday - payoutToday;

        long totalWins = gameRoundRepository.countByResult(RoundResult.WIN);
        long totalLosses = gameRoundRepository.countByResult(RoundResult.LOSS);
        double winLossRatio = totalLosses == 0 ? (totalWins > 0 ? totalWins : 0.0) : Math.round(((double) totalWins / totalLosses) * 100.0) / 100.0;

        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        LocalDate startDate = today.minusDays(6);
        Instant sevenDaysAgo = startDate.atStartOfDay().toInstant(ZoneOffset.UTC);
        List<GameRound> recentRounds = gameRoundRepository.findByCreatedAtGreaterThanEqualOrderByCreatedAtAsc(sevenDaysAgo);

        Map<LocalDate, List<GameRound>> roundsByDay = recentRounds.stream()
            .collect(Collectors.groupingBy(r -> r.getCreatedAt().atZone(ZoneOffset.UTC).toLocalDate()));

        List<AdminDashboardResponse.DailyMetricPoint> dailyMetrics = new ArrayList<>();
        for (int i = 0; i < 7; i++) {
            LocalDate day = startDate.plusDays(i);
            List<GameRound> dayRounds = roundsByDay.getOrDefault(day, List.of());
            long dayStake = dayRounds.stream().mapToLong(GameRound::getStake).sum();
            long dayPayout = dayRounds.stream().mapToLong(GameRound::getPayout).sum();
            dailyMetrics.add(new AdminDashboardResponse.DailyMetricPoint(
                day.toString(),
                dayRounds.size(),
                dayStake,
                dayPayout
            ));
        }

        List<AdminDashboardResponse.OptionDistributionPoint> optionDistribution = List.of(
            new AdminDashboardResponse.OptionDistributionPoint("LOW", gameRoundRepository.countBySelectedOption(BetOption.LOW)),
            new AdminDashboardResponse.OptionDistributionPoint("SEVEN", gameRoundRepository.countBySelectedOption(BetOption.SEVEN)),
            new AdminDashboardResponse.OptionDistributionPoint("HIGH", gameRoundRepository.countBySelectedOption(BetOption.HIGH))
        );

        return new AdminDashboardResponse(
            totalPlayers,
            activePlayers,
            totalCoinBalance,
            roundsToday,
            stakeToday,
            payoutToday,
            netMovementToday,
            winLossRatio,
            totalWins,
            totalLosses,
            dailyMetrics,
            optionDistribution
        );
    }

    public GameConfigResponse getGameConfig() {
        GameConfig config = gameConfigRepository.findById(GameConfig.DEFAULT_CONFIG_ID)
            .orElseThrow(() -> new NotFoundException("CONFIG_NOT_FOUND", "Game configuration not found."));
        return GameService.toConfigResponse(config);
    }

    public GameConfigResponse updateGameConfig(
        UUID adminId,
        String adminUsername,
        UpdateGameConfigRequest request,
        String ipAddress
    ) {
        if (request.minStake() > request.maxStake()) {
            throw new BadRequestException("INVALID_STAKE_RANGE", "Minimum stake cannot exceed maximum stake.");
        }
        if (request.stakeStep() > request.maxStake()) {
            throw new BadRequestException("INVALID_STAKE_STEP", "Stake step cannot exceed maximum stake.");
        }

        GameConfig config = gameConfigRepository.findById(GameConfig.DEFAULT_CONFIG_ID)
            .orElseThrow(() -> new NotFoundException("CONFIG_NOT_FOUND", "Game configuration not found."));

        String oldJson = toJson(GameService.toConfigResponse(config));

        config.setMinStake(request.minStake());
        config.setMaxStake(request.maxStake());
        config.setStakeStep(request.stakeStep());
        config.setLowMultiplier(request.lowMultiplier());
        config.setSevenMultiplier(request.sevenMultiplier());
        config.setHighMultiplier(request.highMultiplier());
        config.setGameEnabled(request.gameEnabled());
        if (request.defaultStartingCoins() != null) {
            config.setDefaultStartingCoins(request.defaultStartingCoins());
        }
        config.setConfigVersion(config.getConfigVersion() + 1L);
        config.setUpdatedBy(adminUsername);
        config = gameConfigRepository.save(config);

        GameConfigResponse updated = GameService.toConfigResponse(config);
        recordAudit(adminId, "UPDATE_GAME_CONFIG", "GameConfig", String.valueOf(config.getId()), oldJson, toJson(updated), ipAddress);
        return updated;
    }

    public PlatformMarginResponse getPlatformMargin() {
        GameConfig config = gameConfigRepository.findById(GameConfig.DEFAULT_CONFIG_ID)
            .orElseThrow(() -> new NotFoundException("CONFIG_NOT_FOUND", "Game configuration not found."));
        BigDecimal margin = config.getPlatformMarginPercent() != null
            ? config.getPlatformMarginPercent().setScale(2, RoundingMode.HALF_UP)
            : new BigDecimal("15.00");
        BigDecimal rtp = config.getRtpPercent() != null
            ? config.getRtpPercent().setScale(2, RoundingMode.HALF_UP)
            : new BigDecimal("100.00").subtract(margin).setScale(2, RoundingMode.HALF_UP);
        return new PlatformMarginResponse(
            margin,
            rtp,
            BigDecimal.valueOf(config.getLowMultiplier()).setScale(2, RoundingMode.HALF_UP),
            BigDecimal.valueOf(config.getSevenMultiplier()).setScale(2, RoundingMode.HALF_UP),
            BigDecimal.valueOf(config.getHighMultiplier()).setScale(2, RoundingMode.HALF_UP),
            config.getConfigVersion(),
            config.getUpdatedAt(),
            config.getUpdatedBy()
        );
    }

    public PlatformMarginResponse updatePlatformMargin(
        UUID adminId,
        String adminUsername,
        PlatformMarginRequest request,
        String ipAddress
    ) {
        BigDecimal margin = request.platformMarginPercent().setScale(2, RoundingMode.HALF_UP);
        BigDecimal minMargin = new BigDecimal("1.00");
        BigDecimal maxMargin = new BigDecimal("95.00");
        if (margin.compareTo(minMargin) < 0 || margin.compareTo(maxMargin) > 0) {
            throw new BadRequestException("INVALID_PLATFORM_MARGIN", "Platform margin must be between 1.00% and 95.00%.");
        }

        GameConfig config = gameConfigRepository.findById(GameConfig.DEFAULT_CONFIG_ID)
            .orElseThrow(() -> new NotFoundException("CONFIG_NOT_FOUND", "Game configuration not found."));

        String oldJson = toJson(getPlatformMargin());

        BigDecimal hundred = new BigDecimal("100.00");
        BigDecimal rtp = hundred.subtract(margin).setScale(2, RoundingMode.HALF_UP);
        BigDecimal lowMult = BigDecimal.valueOf(config.getLowMultiplier()).setScale(2, RoundingMode.HALF_UP);
        BigDecimal sevenMult = BigDecimal.valueOf(config.getSevenMultiplier()).setScale(2, RoundingMode.HALF_UP);
        BigDecimal highMult = BigDecimal.valueOf(config.getHighMultiplier()).setScale(2, RoundingMode.HALF_UP);

        config.setPlatformMarginPercent(margin);
        config.setRtpPercent(rtp);
        config.setConfigVersion(config.getConfigVersion() + 1L);
        config.setUpdatedBy(adminUsername);
        config = gameConfigRepository.save(config);

        PlatformMarginResponse updated = new PlatformMarginResponse(
            margin,
            rtp,
            lowMult,
            sevenMult,
            highMult,
            config.getConfigVersion(),
            config.getUpdatedAt(),
            config.getUpdatedBy()
        );
        recordAudit(adminId, "UPDATE_PLATFORM_MARGIN", "GameConfig", String.valueOf(config.getId()), oldJson, toJson(updated), ipAddress);
        return updated;
    }

    /**
     * Computes [rtpPercent, lowMultiplier, sevenMultiplier, highMultiplier] from platformMarginPercent
     * using fair 2-dice probabilities: LOW = 15/36, SEVEN = 6/36, HIGH = 15/36.
     */
    public static BigDecimal[] calculateMarginAndMultipliers(BigDecimal platformMarginPercent) {
        BigDecimal margin = platformMarginPercent.setScale(2, RoundingMode.HALF_UP);
        BigDecimal hundred = new BigDecimal("100.00");
        BigDecimal rtp = hundred.subtract(margin).setScale(2, RoundingMode.HALF_UP);
        BigDecimal rtpRatio = rtp.divide(hundred, 8, RoundingMode.HALF_UP);

        BigDecimal diceOutcomes = new BigDecimal("36");
        BigDecimal lowProbNumerator = new BigDecimal("15");
        BigDecimal sevenProbNumerator = new BigDecimal("6");

        BigDecimal lowMult = rtpRatio.multiply(diceOutcomes).divide(lowProbNumerator, 2, RoundingMode.HALF_UP);
        BigDecimal sevenMult = rtpRatio.multiply(diceOutcomes).divide(sevenProbNumerator, 2, RoundingMode.HALF_UP);
        BigDecimal highMult = lowMult;
        return new BigDecimal[] { rtp, lowMult, sevenMult, highMult };
    }

    public PageResponse<AdminPlayerSummaryResponse> listPlayers(String search, int page, int size) {
        String normalizedSearch = (search == null || search.isBlank()) ? null : search.trim();
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100), Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<User> users = searchPlayers(normalizedSearch, pageable);
        return PageResponse.from(users.map(u -> {
            long rounds = gameRoundRepository.countByPlayerId(u.getId());
            return new AdminPlayerSummaryResponse(
                u.getId(),
                u.getUsername(),
                u.getEmail(),
                u.getCoinBalance(),
                u.isActive(),
                u.getCreatedAt(),
                rounds,
                rounds,
                0L,
                0L,
                0L,
                0L,
                0.0,
                u.getLastBetAt(),
                u.getLastLoginAt()
            );
        }));
    }

    public AdminPlayerDetailResponse getPlayerDetail(UUID playerId) {
        User user = getPlayerOrThrow(playerId);
        PageResponse<GameRoundResponse> rounds = PageResponse.from(
            gameRoundRepository.findByPlayerIdOrderByCreatedAtDesc(playerId, PageRequest.of(0, 20))
                .map(GameService::toRoundResponse)
        );
        PageResponse<WalletTransactionResponse> txs = PageResponse.from(
            walletTransactionRepository.findByUserIdOrderByCreatedAtDesc(playerId, PageRequest.of(0, 20))
                .map(WalletService::toResponse)
        );
        return new AdminPlayerDetailResponse(
            user.getId(),
            user.getUsername(),
            user.getEmail(),
            user.getCoinBalance(),
            user.isActive(),
            user.getCreatedAt(),
            user.getUpdatedAt(),
            gameRoundRepository.countByPlayerId(playerId),
            rounds,
            txs
        );
    }

    public AdminPlayerSummaryResponse updatePlayerStatus(
        UUID adminId,
        UUID playerId,
        UpdatePlayerStatusRequest request,
        String ipAddress
    ) {
        User player = userRepository.findById(playerId)
            .orElseThrow(() -> new NotFoundException("PLAYER_NOT_FOUND", "Player not found."));
        if (player.getRole() != Role.PLAYER) {
            throw new BadRequestException("NOT_A_PLAYER", "Target user is not a player.");
        }

        boolean oldActive = player.isActive();
        boolean newActive = request.active();
        player.setActive(newActive);
        player = userRepository.save(player);

        recordAudit(
            adminId,
            newActive ? "ACTIVATE_PLAYER" : "DEACTIVATE_PLAYER",
            "User",
            player.getId().toString(),
            Map.of("active", oldActive),
            Map.of("active", newActive),
            ipAddress
        );

        long rounds = gameRoundRepository.countByPlayerId(player.getId());
        return new AdminPlayerSummaryResponse(
            player.getId(),
            player.getUsername(),
            player.getEmail(),
            player.getCoinBalance(),
            player.isActive(),
            player.getCreatedAt(),
            rounds,
            rounds,
            0L,
            0L,
            0L,
            0L,
            0.0,
            player.getLastBetAt(),
            player.getLastLoginAt()
        );
    }

    public WalletResponse adjustPlayerBalance(
        UUID adminId,
        String adminUsername,
        UUID playerId,
        BalanceAdjustmentRequest request,
        String ipAddress
    ) {
        User player = userRepository.findById(playerId)
            .orElseThrow(() -> new NotFoundException("PLAYER_NOT_FOUND", "Player not found."));
        if (player.getRole() != Role.PLAYER) {
            throw new BadRequestException("NOT_A_PLAYER", "Target user is not a player.");
        }

        long balanceBefore = player.getCoinBalance();
        long amount = request.amount();
        long balanceAfter;

        if (request.type() == BalanceAdjustmentRequest.AdjustmentType.CREDIT) {
            balanceAfter = Math.addExact(balanceBefore, amount);
        } else {
            if (amount > balanceBefore) {
                throw new BadRequestException("INSUFFICIENT_BALANCE", "Cannot debit more coins than the player's current balance.");
            }
            balanceAfter = balanceBefore - amount;
        }

        player.setCoinBalance(balanceAfter);
        player = userRepository.save(player);

        WalletTransaction tx = new WalletTransaction();
        tx.setUserId(player.getId());
        tx.setType(TransactionType.ADMIN_ADJUSTMENT);
        tx.setAmount(amount);
        tx.setBalanceBefore(balanceBefore);
        tx.setBalanceAfter(balanceAfter);
        tx.setDescription("Admin " + request.type().name() + " by " + adminUsername + ": " + request.reason().trim());
        walletTransactionRepository.save(tx);

        recordAudit(
            adminId,
            "BALANCE_" + request.type().name(),
            "User",
            player.getId().toString(),
            Map.of("coinBalance", balanceBefore),
            Map.of("coinBalance", balanceAfter, "amount", amount, "reason", request.reason().trim()),
            ipAddress
        );

        return new WalletResponse(player.getId(), player.getUsername(), player.getCoinBalance(), player.getUpdatedAt());
    }

    public PageResponse<AdminRoundResponse> listRounds(
        String username,
        BetOption option,
        RoundResult result,
        Instant from,
        Instant to,
        int page,
        int size
    ) {
        Set<UUID> matchingUserIds = resolveMatchingUserIds(username);
        if (matchingUserIds != null && matchingUserIds.isEmpty()) {
            return new PageResponse<>(List.of(), page, size, 0, 0, true);
        }

        List<Criteria> criteria = new ArrayList<>();
        if (matchingUserIds != null) {
            criteria.add(Criteria.where("playerId").in(matchingUserIds));
        }
        if (option != null) {
            criteria.add(Criteria.where("selectedOption").is(option));
        }
        if (result != null) {
            criteria.add(Criteria.where("result").is(result));
        }
        addDateRangeCriteria(criteria, from, to);

        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 500), Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<GameRound> rounds = queryPaged(criteria, pageable, GameRound.class);
        Map<UUID, String> usernames = loadUsernames(rounds.getContent().stream().map(GameRound::getPlayerId).collect(Collectors.toSet()));

        return PageResponse.from(rounds.map(r -> new AdminRoundResponse(
            r.getId(),
            r.getPlayerId(),
            usernames.getOrDefault(r.getPlayerId(), "Unknown"),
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
        )));
    }

    public PageResponse<AdminTransactionResponse> listTransactions(
        String username,
        TransactionType type,
        Instant from,
        Instant to,
        int page,
        int size
    ) {
        Set<UUID> matchingUserIds = resolveMatchingUserIds(username);
        if (matchingUserIds != null && matchingUserIds.isEmpty()) {
            return new PageResponse<>(List.of(), page, size, 0, 0, true);
        }

        List<Criteria> criteria = new ArrayList<>();
        if (matchingUserIds != null) {
            criteria.add(Criteria.where("userId").in(matchingUserIds));
        }
        if (type != null) {
            criteria.add(Criteria.where("type").is(type));
        }
        addDateRangeCriteria(criteria, from, to);

        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 500), Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<WalletTransaction> txs = queryPaged(criteria, pageable, WalletTransaction.class);
        Map<UUID, String> usernames = loadUsernames(txs.getContent().stream().map(WalletTransaction::getUserId).collect(Collectors.toSet()));

        return PageResponse.from(txs.map(t -> new AdminTransactionResponse(
            t.getId(),
            t.getUserId(),
            usernames.getOrDefault(t.getUserId(), "Unknown"),
            t.getGameRoundId(),
            t.getType(),
            t.getAmount(),
            t.getBalanceBefore(),
            t.getBalanceAfter(),
            t.getDescription(),
            t.getCreatedAt()
        )));
    }

    public PageResponse<AdminAuditLogResponse> listAuditLogs(int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100));
        Page<AdminAuditLog> logs = adminAuditLogRepository.findAllByOrderByCreatedAtDesc(pageable);
        Map<UUID, String> usernames = loadUsernames(logs.getContent().stream().map(AdminAuditLog::getAdminId).collect(Collectors.toSet()));

        return PageResponse.from(logs.map(l -> new AdminAuditLogResponse(
            l.getId(),
            l.getAdminId(),
            usernames.getOrDefault(l.getAdminId(), "Admin"),
            l.getAction(),
            l.getEntityType(),
            l.getEntityId(),
            l.getOldValue(),
            l.getNewValue(),
            l.getIpAddress(),
            l.getCreatedAt()
        )));
    }

    private User getPlayerOrThrow(UUID playerId) {
        User user = userRepository.findById(playerId)
            .orElseThrow(() -> new NotFoundException("PLAYER_NOT_FOUND", "Player not found."));
        if (user.getRole() != Role.PLAYER) {
            throw new BadRequestException("NOT_A_PLAYER", "Target user is not a player.");
        }
        return user;
    }

    private Page<User> searchPlayers(String normalizedSearch, PageRequest pageable) {
        if (normalizedSearch == null) {
            return userRepository.findByRole(Role.PLAYER, pageable);
        }
        return userRepository.searchPlayersByRegex(Role.PLAYER, Pattern.quote(normalizedSearch), pageable);
    }

    private void addDateRangeCriteria(List<Criteria> criteria, Instant from, Instant to) {
        if (from != null && to != null) {
            criteria.add(Criteria.where("createdAt").gte(from).lte(to));
        } else if (from != null) {
            criteria.add(Criteria.where("createdAt").gte(from));
        } else if (to != null) {
            criteria.add(Criteria.where("createdAt").lte(to));
        }
    }

    private <T> Page<T> queryPaged(List<Criteria> criteria, PageRequest pageable, Class<T> entityClass) {
        Query countQuery = new Query();
        if (!criteria.isEmpty()) {
            countQuery.addCriteria(new Criteria().andOperator(criteria.toArray(Criteria[]::new)));
        }
        Query findQuery = Query.of(countQuery).with(pageable);
        List<T> content = mongoTemplate.find(findQuery, entityClass);
        return PageableExecutionUtils.getPage(content, pageable, () -> mongoTemplate.count(countQuery, entityClass));
    }

    private Set<UUID> resolveMatchingUserIds(String username) {
        if (username == null || username.isBlank()) {
            return null;
        }
        return searchPlayers(username.trim(), PageRequest.of(0, 200))
            .getContent()
            .stream()
            .map(User::getId)
            .collect(Collectors.toSet());
    }

    private Map<UUID, String> loadUsernames(Set<UUID> userIds) {
        if (userIds.isEmpty()) {
            return Map.of();
        }
        return userRepository.findAllById(userIds).stream()
            .collect(Collectors.toMap(User::getId, User::getUsername));
    }

    private void recordAudit(
        UUID adminId,
        String action,
        String entityType,
        String entityId,
        Object oldValue,
        Object newValue,
        String ipAddress
    ) {
        AdminAuditLog log = new AdminAuditLog();
        log.setAdminId(adminId);
        log.setAction(action);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setOldValue(oldValue instanceof String s ? s : toJson(oldValue));
        log.setNewValue(newValue instanceof String s ? s : toJson(newValue));
        log.setIpAddress(ipAddress);
        adminAuditLogRepository.save(log);
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            return String.valueOf(value);
        }
    }
}
