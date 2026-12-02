package com.sevenupdown.dto;

import java.time.Instant;

public record GameConfigResponse(
    long minStake,
    long maxStake,
    long stakeStep,
    int lowMultiplier,
    int sevenMultiplier,
    int highMultiplier,
    boolean gameEnabled,
    Instant updatedAt,
    String updatedBy
) {}
