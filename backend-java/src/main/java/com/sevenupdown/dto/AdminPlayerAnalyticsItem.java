package com.sevenupdown.dto;

import java.time.Instant;
import java.util.UUID;

public record AdminPlayerAnalyticsItem(
    UUID id,
    String username,
    String email,
    long coinBalance,
    boolean active,
    Instant createdAt,
    long totalBets,
    long totalWagered,
    long totalPayout,
    long playerPnl,
    long platformNet,
    double winRate,
    Instant lastBetAt
) {}
