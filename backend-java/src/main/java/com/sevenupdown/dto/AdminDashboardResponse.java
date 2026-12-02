package com.sevenupdown.dto;

import java.util.List;

public record AdminDashboardResponse(
    long totalPlayers,
    long activePlayers,
    long totalVirtualCoinBalance,
    long totalRoundsToday,
    long totalStakeToday,
    long totalPayoutToday,
    long netVirtualCoinMovementToday,
    double winLossRatio,
    long totalWins,
    long totalLosses,
    List<DailyMetricPoint> dailyMetrics,
    List<OptionDistributionPoint> optionDistribution
) {
    public record DailyMetricPoint(
        String date,
        long rounds,
        long totalStake,
        long totalPayout
    ) {}

    public record OptionDistributionPoint(
        String option,
        long count
    ) {}
}
