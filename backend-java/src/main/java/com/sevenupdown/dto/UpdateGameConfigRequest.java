package com.sevenupdown.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record UpdateGameConfigRequest(
    @NotNull @Min(1) Long minStake,
    @NotNull @Min(1) Long maxStake,
    @NotNull @Min(1) Long stakeStep,
    @NotNull @Min(1) @Max(100) Integer lowMultiplier,
    @NotNull @Min(1) @Max(100) Integer sevenMultiplier,
    @NotNull @Min(1) @Max(100) Integer highMultiplier,
    @NotNull Boolean gameEnabled,
    @Min(0) Long defaultStartingCoins
) {}
