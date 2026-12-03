package com.sevenupdown.dto;

import java.math.BigDecimal;
import java.util.List;

public record AdminReportsOverviewResponse(
    long totalPlayers,
    long activePlayersToday,
    long betsToday,
    long totalWageredToday,
    long totalPayoutToday,
    long actualPlatformNetToday,
    long weeklyPlatformNet,
    long monthlyPlatformNet,
    double overallWinRate,
    long averageStakeAmount,
    long totalWins,
    long totalLosses,
    long dailyTarget,
    long monthlyTarget,
    boolean belowDailyTarget,
    boolean belowMonthlyTarget,
    BigDecimal configuredMarginPercent,
    BigDecimal configuredRtpPercent,
    BigDecimal actualPlatformMarginPercent,
    BigDecimal actualRtpPercent,
    BigDecimal expectedProfitToday,
    BigDecimal profitDifferenceToday,
    List<AdminPlayerOverviewResponse.DailySeriesPoint> dailySeries,
    List<AdminPlayerOverviewResponse.OptionStat> optionDistribution,
    List<AdminPlayerSummaryResponse> topWageredPlayers,
    List<AdminPlayerSummaryResponse> topPayoutPlayers,
    List<AdminPlayerSummaryResponse> topPnlPlayers
) {}
