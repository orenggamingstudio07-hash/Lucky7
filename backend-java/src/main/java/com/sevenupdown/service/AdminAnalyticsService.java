package com.sevenupdown.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sevenupdown.dto.*;
import com.sevenupdown.entity.*;
import com.sevenupdown.enums.BetOption;
import com.sevenupdown.enums.Role;
import com.sevenupdown.enums.RoundResult;
import com.sevenupdown.exception.BadRequestException;
import com.sevenupdown.exception.ForbiddenException;
import com.sevenupdown.exception.NotFoundException;
import com.sevenupdown.repository.*;
import org.bson.Document;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.ConditionalOperators;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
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
public class AdminAnalyticsService {

    private final UserRepository userRepository;
    private final GameRoundRepository gameRoundRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final ProfitTargetRepository profitTargetRepository;
    private final AdminAuditLogRepository adminAuditLogRepository;
    private final MongoTemplate mongoTemplate;

    @Autowired(required = false)
    private GameConfigRepository gameConfigRepository;

    @Autowired
    public AdminAnalyticsService(
        UserRepository userRepository,
        GameRoundRepository gameRoundRepository,
        WalletTransactionRepository walletTransactionRepository,
        ProfitTargetRepository profitTargetRepository,
        AdminAuditLogRepository adminAuditLogRepository,
        MongoTemplate mongoTemplate
    ) {
        this.userRepository = userRepository;
        this.gameRoundRepository = gameRoundRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.profitTargetRepository = profitTargetRepository;
        this.adminAuditLogRepository = adminAuditLogRepository;
        this.mongoTemplate = mongoTemplate;
    }

    public AdminAnalyticsService(
        UserRepository userRepository,
        GameRoundRepository gameRoundRepository,
        WalletTransactionRepository walletTransactionRepository,
        AdminAuditLogRepository adminAuditLogRepository,
        ProfitTargetRepository profitTargetRepository,
        MongoTemplate mongoTemplate,
        ObjectMapper ignoredObjectMapper
    ) {
        this(userRepository, gameRoundRepository, walletTransactionRepository, profitTargetRepository, adminAuditLogRepository, mongoTemplate);
    }

    public static double computeWinRate(long wins, long totalBets) {
        if (totalBets <= 0) return 0.0;
        return Math.round((wins * 10000.0) / totalBets) / 100.0;
    }

    public static long computePlayerPnl(long totalPayout, long totalWagered) {
        return totalPayout - totalWagered;
    }

    public static long computePlatformNet(long totalWagered, long totalPayout) {
        return totalWagered - totalPayout;
    }

    public PageResponse<AdminPlayerAnalyticsItem> listPlayersAnalytics(
        String search,
        String status,
        Boolean highWager,
        Boolean highWinRate,
        Instant from,
        Instant to,
        String sortBy,
        String sortDir,
        int page,
        int size
    ) {
        PageResponse<AdminPlayerSummaryResponse> filtered = listPlayersFiltered(
            search, status, highWager, highWinRate, from, to, sortBy, sortDir, page, size
        );
        List<AdminPlayerAnalyticsItem> items = filtered.content().stream()
            .map(s -> new AdminPlayerAnalyticsItem(
                s.id(), s.username(), s.email(), s.coinBalance(), s.active(), s.createdAt(),
                s.totalBets(), s.totalWagered(), s.totalPayout(), s.playerPnl(), s.platformNet(),
                s.winRate(), s.lastBetAt()
            ))
            .toList();
        return new PageResponse<>(items, filtered.page(), filtered.size(), filtered.totalElements(), filtered.totalPages(), filtered.last());
    }

    public PageResponse<AdminPlayerSummaryResponse> listPlayersFiltered(
        String search,
        String status,
        Boolean highWager,
        Boolean highWinRate,
        Instant from,
        Instant to,
        String sortBy,
        String sortDir,
        int page,
        int size
    ) {
        List<User> players = findMatchingPlayers(search, status, from, to);
        Map<UUID, PlayerStats> statsMap = aggregatePlayerStats(null);

        List<AdminPlayerSummaryResponse> summaries = players.stream()
            .map(u -> toPlayerSummary(u, statsMap.getOrDefault(u.getId(), PlayerStats.EMPTY)))
            .filter(s -> !Boolean.TRUE.equals(highWager) || s.totalWagered() >= 1000L)
            .filter(s -> !Boolean.TRUE.equals(highWinRate) || (s.totalBets() > 0 && s.winRate() >= 50.0))
            .collect(Collectors.toList());

        Comparator<AdminPlayerSummaryResponse> comparator = resolvePlayerComparator(sortBy);
        if (!"asc".equalsIgnoreCase(sortDir)) {
            comparator = comparator.reversed();
        }
        summaries.sort(comparator);

        return paginateList(summaries, page, size);
    }

    public AdminPlayerOverviewResponse getPlayerOverview(UUID playerId) {
        User player = getPlayerOrThrow(playerId);
        Map<UUID, PlayerStats> statsMap = aggregatePlayerStats(playerId);
        AdminPlayerSummaryResponse summary = toPlayerSummary(player, statsMap.getOrDefault(playerId, PlayerStats.EMPTY));

        List<AdminPlayerOverviewResponse.OptionStat> optionDist = aggregateOptionDistribution(playerId);
        List<AdminPlayerOverviewResponse.DailySeriesPoint> dailyMetrics = aggregateDailySeries(
            playerId,
            LocalDate.now(ZoneOffset.UTC).minusDays(13).atStartOfDay().toInstant(ZoneOffset.UTC)
        );

        List<AdminBetResponse> recentBets = gameRoundRepository
            .findByPlayerIdOrderByCreatedAtDesc(playerId, PageRequest.of(0, 10))
            .getContent()
            .stream()
            .map(r -> toBetResponse(r, player, List.of()))
            .collect(Collectors.toList());

        return new AdminPlayerOverviewResponse(
            summary,
            player.getMaxStakeLimit(),
            player.getDailyWagerLimit(),
            player.getCooldownSeconds(),
            player.getResponsiblePlayMessage(),
            player.getAdminNote(),
            optionDist,
            dailyMetrics,
            recentBets
        );
    }

    public PageResponse<AdminBetResponse> getPlayerBets(
        UUID playerId,
        Instant from,
        Instant to,
        RoundResult result,
        BetOption option,
        Long minStake,
        Long maxStake,
        String roundIdSearch,
        int page,
        int size
    ) {
        User player = getPlayerOrThrow(playerId);
        return queryBets(List.of(playerId), Map.of(playerId, player), from, to, option, result, minStake, maxStake, null, null, roundIdSearch, page, size);
    }

    public PageResponse<AdminTransactionResponse> getPlayerWallet(UUID playerId, int page, int size) {
        User player = getPlayerOrThrow(playerId);
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100));
        var txPage = walletTransactionRepository.findByUserIdOrderByCreatedAtDesc(playerId, pageable);
        return PageResponse.from(txPage.map(tx -> new AdminTransactionResponse(
            tx.getId(),
            tx.getUserId(),
            player.getUsername(),
            tx.getGameRoundId(),
            tx.getType(),
            tx.getAmount(),
            tx.getBalanceBefore(),
            tx.getBalanceAfter(),
            tx.getDescription(),
            tx.getCreatedAt()
        )));
    }

    public AdminPlayerOverviewResponse updatePlayerLimits(
        UUID adminId,
        String ignoredAdminName,
        Role adminRole,
        UUID playerId,
        UpdatePlayerLimitsRequest request,
        String ipAddress
    ) {
        userRepository.findById(playerId)
            .orElseThrow(() -> new NotFoundException("PLAYER_NOT_FOUND", "Player not found."));
        if (adminRole == Role.SUPPORT && (
            request.active() != null ||
            request.maxStakeLimit() != null ||
            request.dailyWagerLimit() != null ||
            request.cooldownSeconds() != null ||
            (request.responsiblePlayMessage() != null && !request.responsiblePlayMessage().isBlank())
        )) {
            throw new ForbiddenException("SUPPORT_NOTES_ONLY", "Support role can only update internal admin notes.");
        }
        return updatePlayerLimits(adminId, playerId, request, ipAddress);
    }

    public AdminPlayerOverviewResponse updatePlayerLimits(
        UUID adminId,
        UUID playerId,
        UpdatePlayerLimitsRequest request,
        String ipAddress
    ) {
        User player = getPlayerOrThrow(playerId);
        Map<String, Object> oldValues = new LinkedHashMap<>();
        oldValues.put("active", player.isActive());
        oldValues.put("maxStakeLimit", player.getMaxStakeLimit());
        oldValues.put("dailyWagerLimit", player.getDailyWagerLimit());
        oldValues.put("cooldownSeconds", player.getCooldownSeconds());
        oldValues.put("responsiblePlayMessage", player.getResponsiblePlayMessage());
        oldValues.put("adminNote", player.getAdminNote());

        if (request.active() != null) {
            player.setActive(request.active());
        }
        player.setMaxStakeLimit(request.maxStakeLimit());
        player.setDailyWagerLimit(request.dailyWagerLimit());
        player.setCooldownSeconds(request.cooldownSeconds());
        player.setResponsiblePlayMessage(request.responsiblePlayMessage() != null ? request.responsiblePlayMessage().trim() : null);
        player.setAdminNote(request.adminNote() != null ? request.adminNote().trim() : null);
        userRepository.save(player);

        Map<String, Object> newValues = new LinkedHashMap<>();
        newValues.put("active", player.isActive());
        newValues.put("maxStakeLimit", player.getMaxStakeLimit());
        newValues.put("dailyWagerLimit", player.getDailyWagerLimit());
        newValues.put("cooldownSeconds", player.getCooldownSeconds());
        newValues.put("responsiblePlayMessage", player.getResponsiblePlayMessage());
        newValues.put("adminNote", player.getAdminNote());

        AdminAuditLog audit = new AdminAuditLog();
        audit.setAdminId(adminId);
        audit.setAction("UPDATE_PLAYER_LIMITS");
        audit.setEntityType("User");
        audit.setEntityId(playerId.toString());
        audit.setOldValue(oldValues.toString());
        audit.setNewValue(newValues.toString());
        audit.setIpAddress(ipAddress);
        adminAuditLogRepository.save(audit);

        return getPlayerOverview(playerId);
    }

    public PageResponse<AdminBetResponse> listBets(
        String playerSearch,
        Instant from,
        Instant to,
        BetOption option,
        RoundResult result,
        Long minStake,
        Long maxStake,
        Integer diceTotal,
        Long minPayout,
        String roundIdSearch,
        int page,
        int size
    ) {
        List<UUID> filterPlayerIds = null;
        if (playerSearch != null && !playerSearch.isBlank()) {
            String trimmed = playerSearch.trim();
            Pattern regex = Pattern.compile(Pattern.quote(trimmed), Pattern.CASE_INSENSITIVE);
            Criteria c = new Criteria().orOperator(
                Criteria.where("username").regex(regex),
                Criteria.where("email").regex(regex)
            );
            List<User> matched = mongoTemplate.find(Query.query(c), User.class);
            if (matched.isEmpty()) {
                return new PageResponse<>(List.of(), Math.max(0, page), Math.min(Math.max(1, size), 100), 0, 0, true);
            }
            filterPlayerIds = matched.stream().map(User::getId).toList();
        }
        return queryBets(filterPlayerIds, null, from, to, option, result, minStake, maxStake, diceTotal, minPayout, roundIdSearch, page, size);
    }

    public AdminBetResponse getBetDetail(String roundIdOrBetId) {
        GameRound round;
        try {
            UUID uuid = UUID.fromString(roundIdOrBetId.trim());
            round = gameRoundRepository.findById(uuid)
                .orElseThrow(() -> new NotFoundException("ROUND_NOT_FOUND", "Bet round not found."));
        } catch (IllegalArgumentException ex) {
            round = gameRoundRepository.findByBetId(roundIdOrBetId.trim())
                .orElseThrow(() -> new NotFoundException("ROUND_NOT_FOUND", "Bet round not found."));
        }
        User player = userRepository.findById(round.getPlayerId()).orElse(null);
        List<UUID> txIds = mongoTemplate.find(
            Query.query(Criteria.where("gameRoundId").is(round.getId())),
            WalletTransaction.class
        ).stream().map(WalletTransaction::getId).toList();
        return toBetResponse(round, player, txIds);
    }

    public AdminReportsOverviewResponse getReportsOverview() {
        long totalPlayers = userRepository.countByRole(Role.PLAYER);
        Instant startOfToday = LocalDate.now(ZoneOffset.UTC).atStartOfDay().toInstant(ZoneOffset.UTC);
        Instant sevenDaysAgo = LocalDate.now(ZoneOffset.UTC).minusDays(6).atStartOfDay().toInstant(ZoneOffset.UTC);
        Instant thirtyDaysAgo = LocalDate.now(ZoneOffset.UTC).minusDays(29).atStartOfDay().toInstant(ZoneOffset.UTC);

        long activePlayersToday = countDistinctPlayersSince(startOfToday);
        PeriodStats todayStats = aggregatePeriodStats(startOfToday);
        PeriodStats weekStats = aggregatePeriodStats(sevenDaysAgo);
        PeriodStats monthStats = aggregatePeriodStats(thirtyDaysAgo);
        PeriodStats allStats = aggregatePeriodStats(null);

        long totalWins = gameRoundRepository.countByResult(RoundResult.WIN);
        long totalLosses = gameRoundRepository.countByResult(RoundResult.LOSS);
        long totalBetsAll = totalWins + totalLosses;
        double overallWinRate = totalBetsAll == 0 ? 0.0 : Math.round((totalWins * 10000.0) / totalBetsAll) / 100.0;
        long avgStake = allStats.count == 0 ? 0L : Math.round((double) allStats.stake / allStats.count);

        ProfitTarget target = profitTargetRepository.findById(ProfitTarget.DEFAULT_TARGET_ID)
            .orElseGet(ProfitTarget::new);

        long netToday = todayStats.stake - todayStats.payout;
        long netWeek = weekStats.stake - weekStats.payout;
        long netMonth = monthStats.stake - monthStats.payout;

        GameConfig gameConfig = gameConfigRepository != null
            ? gameConfigRepository.findById(GameConfig.DEFAULT_CONFIG_ID).orElse(null)
            : null;
        BigDecimal configuredMargin = (gameConfig != null && gameConfig.getPlatformMarginPercent() != null)
            ? gameConfig.getPlatformMarginPercent().setScale(2, RoundingMode.HALF_UP)
            : new BigDecimal("15.00");
        BigDecimal configuredRtp = (gameConfig != null && gameConfig.getRtpPercent() != null)
            ? gameConfig.getRtpPercent().setScale(2, RoundingMode.HALF_UP)
            : new BigDecimal("100.00").subtract(configuredMargin).setScale(2, RoundingMode.HALF_UP);

        BigDecimal totalStakeBd = BigDecimal.valueOf(todayStats.stake);
        BigDecimal totalPayoutBd = BigDecimal.valueOf(todayStats.payout);
        BigDecimal actualNetBd = totalStakeBd.subtract(totalPayoutBd);
        BigDecimal hundred = new BigDecimal("100");
        BigDecimal actualMarginPercent = todayStats.stake > 0
            ? actualNetBd.multiply(hundred).divide(totalStakeBd, 2, RoundingMode.HALF_UP)
            : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal actualRtpPercent = todayStats.stake > 0
            ? totalPayoutBd.multiply(hundred).divide(totalStakeBd, 2, RoundingMode.HALF_UP)
            : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal expectedProfitToday = totalStakeBd.multiply(configuredMargin)
            .divide(hundred, 2, RoundingMode.HALF_UP);
        BigDecimal profitDifferenceToday = actualNetBd.subtract(expectedProfitToday)
            .setScale(2, RoundingMode.HALF_UP);

        List<AdminPlayerOverviewResponse.DailySeriesPoint> dailySeries = aggregateDailySeries(null, thirtyDaysAgo);
        List<AdminPlayerOverviewResponse.OptionStat> optionDist = aggregateOptionDistribution(null);

        List<User> allPlayers = mongoTemplate.find(Query.query(Criteria.where("role").is(Role.PLAYER)), User.class);
        Map<UUID, PlayerStats> statsMap = aggregatePlayerStats(null);
        List<AdminPlayerSummaryResponse> summaries = allPlayers.stream()
            .map(u -> toPlayerSummary(u, statsMap.getOrDefault(u.getId(), PlayerStats.EMPTY)))
            .collect(Collectors.toList());

        List<AdminPlayerSummaryResponse> topWagered = summaries.stream()
            .sorted(Comparator.comparingLong(AdminPlayerSummaryResponse::totalWagered).reversed())
            .limit(10).toList();
        List<AdminPlayerSummaryResponse> topPayout = summaries.stream()
            .sorted(Comparator.comparingLong(AdminPlayerSummaryResponse::totalPayout).reversed())
            .limit(10).toList();
        List<AdminPlayerSummaryResponse> topPnl = summaries.stream()
            .sorted(Comparator.comparingLong(AdminPlayerSummaryResponse::playerPnl).reversed())
            .limit(10).toList();

        return new AdminReportsOverviewResponse(
            totalPlayers,
            activePlayersToday,
            todayStats.count,
            todayStats.stake,
            todayStats.payout,
            netToday,
            netWeek,
            netMonth,
            overallWinRate,
            avgStake,
            totalWins,
            totalLosses,
            target.getDailyTarget(),
            target.getMonthlyTarget(),
            netToday < target.getDailyTarget(),
            netMonth < target.getMonthlyTarget(),
            configuredMargin,
            configuredRtp,
            actualMarginPercent,
            actualRtpPercent,
            expectedProfitToday,
            profitDifferenceToday,
            dailySeries,
            optionDist,
            topWagered,
            topPayout,
            topPnl
        );
    }

    public ProfitTargetResponse getProfitTarget() {
        ProfitTarget target = profitTargetRepository.findById(ProfitTarget.DEFAULT_TARGET_ID)
            .orElseGet(() -> profitTargetRepository.save(new ProfitTarget()));
        return new ProfitTargetResponse(target.getDailyTarget(), target.getMonthlyTarget(), target.getUpdatedBy(), target.getUpdatedAt());
    }

    public ProfitTargetResponse updateProfitTarget(UUID adminId, String adminName, UpdateProfitTargetRequest req, String ip) {
        ProfitTarget target = profitTargetRepository.findById(ProfitTarget.DEFAULT_TARGET_ID)
            .orElseGet(ProfitTarget::new);
        String oldVal = "daily=" + target.getDailyTarget() + ",monthly=" + target.getMonthlyTarget();
        target.setDailyTarget(req.dailyTarget());
        target.setMonthlyTarget(req.monthlyTarget());
        target.setUpdatedBy(adminName);
        target = profitTargetRepository.save(target);

        AdminAuditLog audit = new AdminAuditLog();
        audit.setAdminId(adminId);
        audit.setAction("UPDATE_PROFIT_TARGET");
        audit.setEntityType("ProfitTarget");
        audit.setEntityId(String.valueOf(target.getId()));
        audit.setOldValue(oldVal);
        audit.setNewValue("daily=" + target.getDailyTarget() + ",monthly=" + target.getMonthlyTarget());
        audit.setIpAddress(ip);
        adminAuditLogRepository.save(audit);

        return new ProfitTargetResponse(target.getDailyTarget(), target.getMonthlyTarget(), target.getUpdatedBy(), target.getUpdatedAt());
    }

    public String exportBetsCsv(String playerSearch, Instant from, Instant to, BetOption option, RoundResult result) {
        PageResponse<AdminBetResponse> bets = listBets(playerSearch, from, to, option, result, null, null, null, null, null, 0, 1000);
        StringBuilder sb = new StringBuilder("RoundID,BetID,Player,Option,Stake,Dice1,Dice2,Total,Result,Payout,PlayerPnL,PlatformNet,CreatedAt\n");
        for (AdminBetResponse b : bets.content()) {
            sb.append(csvEscape(b.roundId().toString())).append(',')
              .append(csvEscape(b.betId())).append(',')
              .append(csvEscape(b.playerName())).append(',')
              .append(b.selectedOption()).append(',')
              .append(b.stake()).append(',')
              .append(b.diceOne()).append(',')
              .append(b.diceTwo()).append(',')
              .append(b.total()).append(',')
              .append(b.result()).append(',')
              .append(b.payout()).append(',')
              .append(b.playerPnl()).append(',')
              .append(b.platformNet()).append(',')
              .append(csvEscape(b.createdAt().toString())).append('\n');
        }
        return sb.toString();
    }

    public String exportPlayersCsv(String search, String status, Boolean highWager, Boolean highWinRate) {
        PageResponse<AdminPlayerSummaryResponse> players = listPlayersFiltered(search, status, highWager, highWinRate, null, null, "totalWagered", "desc", 0, 1000);
        StringBuilder sb = new StringBuilder("ID,Username,Email,Balance,Status,TotalBets,TotalWagered,TotalPayout,PlayerPnL,PlatformNet,WinRate,JoinedAt\n");
        for (AdminPlayerSummaryResponse p : players.content()) {
            sb.append(csvEscape(p.id().toString())).append(',')
              .append(csvEscape(p.username())).append(',')
              .append(csvEscape(p.email())).append(',')
              .append(p.coinBalance()).append(',')
              .append(p.active() ? "Active" : "Blocked").append(',')
              .append(p.totalBets()).append(',')
              .append(p.totalWagered()).append(',')
              .append(p.totalPayout()).append(',')
              .append(p.playerPnl()).append(',')
              .append(p.platformNet()).append(',')
              .append(p.winRate()).append("%,")
              .append(csvEscape(p.createdAt() != null ? p.createdAt().toString() : "")).append('\n');
        }
        return sb.toString();
    }

    private PageResponse<AdminBetResponse> queryBets(
        List<UUID> playerIds,
        Map<UUID, User> knownUsers,
        Instant from,
        Instant to,
        BetOption option,
        RoundResult result,
        Long minStake,
        Long maxStake,
        Integer diceTotal,
        Long minPayout,
        String roundIdSearch,
        int page,
        int size
    ) {
        List<Criteria> criteria = new ArrayList<>();
        if (playerIds != null) criteria.add(Criteria.where("playerId").in(playerIds));
        if (from != null && to != null) criteria.add(Criteria.where("createdAt").gte(from).lte(to));
        else if (from != null) criteria.add(Criteria.where("createdAt").gte(from));
        else if (to != null) criteria.add(Criteria.where("createdAt").lte(to));
        if (option != null) criteria.add(Criteria.where("selectedOption").is(option));
        if (result != null) criteria.add(Criteria.where("result").is(result));
        if (minStake != null && maxStake != null) criteria.add(Criteria.where("stake").gte(minStake).lte(maxStake));
        else if (minStake != null) criteria.add(Criteria.where("stake").gte(minStake));
        else if (maxStake != null) criteria.add(Criteria.where("stake").lte(maxStake));
        if (diceTotal != null) criteria.add(Criteria.where("total").is(diceTotal));
        if (minPayout != null) criteria.add(Criteria.where("payout").gte(minPayout));
        if (roundIdSearch != null && !roundIdSearch.isBlank()) {
            String trimmed = roundIdSearch.trim();
            try {
                UUID uuid = UUID.fromString(trimmed);
                criteria.add(Criteria.where("_id").is(uuid));
            } catch (IllegalArgumentException ignored) {
                criteria.add(Criteria.where("betId").regex(Pattern.compile(Pattern.quote(trimmed), Pattern.CASE_INSENSITIVE)));
            }
        }

        Query query = new Query();
        if (!criteria.isEmpty()) {
            query.addCriteria(new Criteria().andOperator(criteria.toArray(new Criteria[0])));
        }

        long total = mongoTemplate.count(query, GameRound.class);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        query.with(PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt")));
        List<GameRound> rounds = mongoTemplate.find(query, GameRound.class);

        Map<UUID, User> usersMap = knownUsers != null ? new HashMap<>(knownUsers) : new HashMap<>();
        Set<UUID> missingIds = rounds.stream().map(GameRound::getPlayerId).filter(id -> id != null && !usersMap.containsKey(id)).collect(Collectors.toSet());
        if (!missingIds.isEmpty()) {
            userRepository.findAllById(missingIds).forEach(u -> usersMap.put(u.getId(), u));
        }

        List<AdminBetResponse> items = rounds.stream()
            .map(r -> toBetResponse(r, usersMap.get(r.getPlayerId()), List.of()))
            .toList();
        return PageResponse.from(new PageImpl<>(items, PageRequest.of(safePage, safeSize), total));
    }

    private AdminBetResponse toBetResponse(GameRound r, User player, List<UUID> txIds) {
        long playerPnl = r.getPayout() - r.getStake();
        long platformNet = r.getStake() - r.getPayout();
        String betId = (r.getBetId() != null && !r.getBetId().isBlank()) ? r.getBetId() : r.getId().toString().substring(0, 8);
        return new AdminBetResponse(
            r.getId(),
            betId,
            r.getPlayerId(),
            player != null ? player.getUsername() : "Unknown",
            player != null ? player.getEmail() : "",
            r.getSelectedOption(),
            r.getStake(),
            r.getDiceOne(),
            r.getDiceTwo(),
            r.getTotal(),
            r.getMultiplier(),
            r.getPayout(),
            r.getResult(),
            playerPnl,
            platformNet,
            r.getBalanceBefore(),
            r.getBalanceAfter(),
            r.getCreatedAt(),
            txIds
        );
    }

    private List<User> findMatchingPlayers(String search, String status, Instant from, Instant to) {
        List<Criteria> criteria = new ArrayList<>();
        criteria.add(Criteria.where("role").is(Role.PLAYER));
        if (search != null && !search.isBlank()) {
            String trimmed = search.trim();
            Pattern regex = Pattern.compile(Pattern.quote(trimmed), Pattern.CASE_INSENSITIVE);
            List<Criteria> orList = new ArrayList<>(List.of(
                Criteria.where("username").regex(regex),
                Criteria.where("email").regex(regex)
            ));
            try {
                orList.add(Criteria.where("_id").is(UUID.fromString(trimmed)));
            } catch (IllegalArgumentException ignored) {
                // Not a UUID
            }
            criteria.add(new Criteria().orOperator(orList.toArray(new Criteria[0])));
        }
        if ("ACTIVE".equalsIgnoreCase(status)) criteria.add(Criteria.where("active").is(true));
        else if ("BLOCKED".equalsIgnoreCase(status)) criteria.add(Criteria.where("active").is(false));
        if (from != null && to != null) criteria.add(Criteria.where("createdAt").gte(from).lte(to));
        else if (from != null) criteria.add(Criteria.where("createdAt").gte(from));
        else if (to != null) criteria.add(Criteria.where("createdAt").lte(to));

        Query q = Query.query(new Criteria().andOperator(criteria.toArray(new Criteria[0])));
        return mongoTemplate.find(q, User.class);
    }

    public Map<UUID, PlayerStats> aggregatePlayerStats(UUID singlePlayerId) {
        List<org.springframework.data.mongodb.core.aggregation.AggregationOperation> ops = new ArrayList<>();
        if (singlePlayerId != null) {
            ops.add(Aggregation.match(Criteria.where("playerId").is(singlePlayerId)));
        }
        ops.add(Aggregation.group("playerId")
            .count().as("totalBets")
            .sum("stake").as("totalWagered")
            .sum("payout").as("totalPayout")
            .sum(ConditionalOperators.when(Criteria.where("result").is(RoundResult.WIN.name())).then(1).otherwise(0)).as("winCount")
            .max("createdAt").as("lastBetAt"));

        var results = mongoTemplate.aggregate(Aggregation.newAggregation(ops), GameRound.class, Document.class);
        Map<UUID, PlayerStats> map = new HashMap<>();
        for (Document d : results.getMappedResults()) {
            Object rawId = d.get("_id");
            if (rawId instanceof UUID pid) {
                long wins = d.containsKey("winCount") ? toLong(d.get("winCount")) : toLong(d.get("wins"));
                map.put(pid, new PlayerStats(
                    toLong(d.get("totalBets")),
                    toLong(d.get("totalWagered")),
                    toLong(d.get("totalPayout")),
                    wins,
                    d.getDate("lastBetAt") != null ? d.getDate("lastBetAt").toInstant() : null
                ));
            }
        }
        return map;
    }

    private List<AdminPlayerOverviewResponse.OptionStat> aggregateOptionDistribution(UUID playerId) {
        List<org.springframework.data.mongodb.core.aggregation.AggregationOperation> ops = new ArrayList<>();
        if (playerId != null) {
            ops.add(Aggregation.match(Criteria.where("playerId").is(playerId)));
        }
        ops.add(Aggregation.group("selectedOption")
            .count().as("count")
            .sum("stake").as("totalStake")
            .sum("payout").as("totalPayout"));

        var results = mongoTemplate.aggregate(Aggregation.newAggregation(ops), GameRound.class, Document.class);
        Map<String, AdminPlayerOverviewResponse.OptionStat> byOpt = new LinkedHashMap<>();
        for (BetOption opt : BetOption.values()) {
            byOpt.put(opt.name(), new AdminPlayerOverviewResponse.OptionStat(opt.name(), 0L, 0L, 0L));
        }
        for (Document d : results.getMappedResults()) {
            String opt = String.valueOf(d.get("_id"));
            byOpt.put(opt, new AdminPlayerOverviewResponse.OptionStat(
                opt, toLong(d.get("count")), toLong(d.get("totalStake")), toLong(d.get("totalPayout"))
            ));
        }
        return new ArrayList<>(byOpt.values());
    }

    private List<AdminPlayerOverviewResponse.DailySeriesPoint> aggregateDailySeries(UUID playerId, Instant since) {
        List<Criteria> matchCriteria = new ArrayList<>();
        matchCriteria.add(Criteria.where("createdAt").gte(since));
        if (playerId != null) matchCriteria.add(Criteria.where("playerId").is(playerId));

        Aggregation agg = Aggregation.newAggregation(
            Aggregation.match(new Criteria().andOperator(matchCriteria.toArray(new Criteria[0]))),
            Aggregation.project("stake", "payout")
                .andExpression("dateToString('%Y-%m-%d', createdAt)").as("day"),
            Aggregation.group("day")
                .sum("stake").as("wagered")
                .sum("payout").as("payout"),
            Aggregation.sort(Sort.Direction.ASC, "_id")
        );

        var results = mongoTemplate.aggregate(agg, GameRound.class, Document.class);
        List<AdminPlayerOverviewResponse.DailySeriesPoint> points = new ArrayList<>();
        for (Document d : results.getMappedResults()) {
            long w = toLong(d.get("wagered"));
            long p = toLong(d.get("payout"));
            points.add(new AdminPlayerOverviewResponse.DailySeriesPoint(String.valueOf(d.get("_id")), w, p, w - p));
        }
        return points;
    }

    private PeriodStats aggregatePeriodStats(Instant since) {
        List<org.springframework.data.mongodb.core.aggregation.AggregationOperation> ops = new ArrayList<>();
        if (since != null) ops.add(Aggregation.match(Criteria.where("createdAt").gte(since)));
        ops.add(Aggregation.group()
            .count().as("count")
            .sum("stake").as("stake")
            .sum("payout").as("payout"));

        Document doc = mongoTemplate.aggregate(Aggregation.newAggregation(ops), GameRound.class, Document.class).getUniqueMappedResult();
        if (doc == null) return new PeriodStats(0L, 0L, 0L);
        return new PeriodStats(toLong(doc.get("count")), toLong(doc.get("stake")), toLong(doc.get("payout")));
    }

    private long countDistinctPlayersSince(Instant since) {
        Aggregation agg = Aggregation.newAggregation(
            Aggregation.match(Criteria.where("createdAt").gte(since)),
            Aggregation.group("playerId"),
            Aggregation.count().as("cnt")
        );
        Document doc = mongoTemplate.aggregate(agg, GameRound.class, Document.class).getUniqueMappedResult();
        return doc != null ? toLong(doc.get("cnt")) : 0L;
    }

    public AdminPlayerSummaryResponse toPlayerSummary(User u, PlayerStats stats) {
        long pnl = stats.totalPayout - stats.totalWagered;
        long net = stats.totalWagered - stats.totalPayout;
        double winRate = stats.totalBets == 0 ? 0.0 : Math.round((stats.winCount * 10000.0) / stats.totalBets) / 100.0;
        return new AdminPlayerSummaryResponse(
            u.getId(),
            u.getUsername(),
            u.getEmail(),
            u.getCoinBalance(),
            u.isActive(),
            u.getCreatedAt(),
            stats.totalBets,
            stats.totalBets,
            stats.totalWagered,
            stats.totalPayout,
            pnl,
            net,
            winRate,
            stats.lastBetAt,
            u.getLastLoginAt()
        );
    }

    private Comparator<AdminPlayerSummaryResponse> resolvePlayerComparator(String sortBy) {
        if ("balance".equalsIgnoreCase(sortBy) || "coinBalance".equalsIgnoreCase(sortBy)) {
            return Comparator.comparingLong(AdminPlayerSummaryResponse::coinBalance);
        }
        if ("totalBets".equalsIgnoreCase(sortBy)) {
            return Comparator.comparingLong(AdminPlayerSummaryResponse::totalBets);
        }
        if ("totalWagered".equalsIgnoreCase(sortBy) || "wagered".equalsIgnoreCase(sortBy)) {
            return Comparator.comparingLong(AdminPlayerSummaryResponse::totalWagered);
        }
        if ("totalPayout".equalsIgnoreCase(sortBy) || "payout".equalsIgnoreCase(sortBy)) {
            return Comparator.comparingLong(AdminPlayerSummaryResponse::totalPayout);
        }
        if ("playerPnl".equalsIgnoreCase(sortBy) || "pnl".equalsIgnoreCase(sortBy)) {
            return Comparator.comparingLong(AdminPlayerSummaryResponse::playerPnl);
        }
        if ("winRate".equalsIgnoreCase(sortBy)) {
            return Comparator.comparingDouble(AdminPlayerSummaryResponse::winRate);
        }
        return Comparator.comparing(AdminPlayerSummaryResponse::createdAt, Comparator.nullsLast(Comparator.naturalOrder()));
    }

    private <T> PageResponse<T> paginateList(List<T> items, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        int fromIdx = Math.min(safePage * safeSize, items.size());
        int toIdx = Math.min(fromIdx + safeSize, items.size());
        return PageResponse.from(new PageImpl<>(items.subList(fromIdx, toIdx), PageRequest.of(safePage, safeSize), items.size()));
    }

    private User getPlayerOrThrow(UUID playerId) {
        User user = userRepository.findById(playerId)
            .orElseThrow(() -> new NotFoundException("PLAYER_NOT_FOUND", "Player not found."));
        if (user.getRole() != Role.PLAYER) {
            throw new BadRequestException("NOT_A_PLAYER", "Target user is not a player.");
        }
        return user;
    }

    private long toLong(Object val) {
        return val instanceof Number n ? n.longValue() : 0L;
    }

    private String csvEscape(String value) {
        if (value == null) return "";
        String escaped = value.replace("\"", "\"\"");
        return "\"" + escaped + "\"";
    }

    public record PlayerStats(long totalBets, long totalWagered, long totalPayout, long winCount, Instant lastBetAt) {
        public static final PlayerStats EMPTY = new PlayerStats(0L, 0L, 0L, 0L, null);
    }

    private record PeriodStats(long count, long stake, long payout) {}
}
