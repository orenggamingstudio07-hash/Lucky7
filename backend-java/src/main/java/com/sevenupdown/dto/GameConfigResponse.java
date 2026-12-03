package com.sevenupdown.dto;

import java.time.Instant;

public record GameConfigResponse(
    long minStake,
    long maxStake,
    long stakeStep,
    double lowMultiplier,
    double sevenMultiplier,
    double highMultiplier,
    boolean gameEnabled,
    long defaultStartingCoins,
    long configVersion,
    Instant updatedAt,
    String updatedBy
) {}
