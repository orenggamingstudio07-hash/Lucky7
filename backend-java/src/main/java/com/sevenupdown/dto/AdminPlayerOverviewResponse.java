package com.sevenupdown.dto;

import java.util.List;

public record AdminPlayerOverviewResponse(
    AdminPlayerSummaryResponse summary,
    Long maxStakeLimit,
    Long dailyWagerLimit,
    Integer cooldownSeconds,
    String responsiblePlayMessage,
    String adminNote,
    List<OptionStat> optionDistribution,
    List<DailySeriesPoint> dailyMetrics,
    List<AdminBetResponse> recentBets
) {
    public record OptionStat(String option, long count, long totalStake, long totalPayout) {}
    public record DailySeriesPoint(String date, long wagered, long payout, long platformNet) {}
}
