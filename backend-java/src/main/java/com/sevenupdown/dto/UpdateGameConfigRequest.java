package com.sevenupdown.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record UpdateGameConfigRequest(
    @NotNull @Min(1) Long minStake,
    @NotNull @Min(1) Long maxStake,
    @NotNull @Min(1) Long stakeStep,
    @NotNull @DecimalMin("0.01") @DecimalMax("100.0") Double lowMultiplier,
    @NotNull @DecimalMin("0.01") @DecimalMax("100.0") Double sevenMultiplier,
    @NotNull @DecimalMin("0.01") @DecimalMax("100.0") Double highMultiplier,
    @NotNull Boolean gameEnabled,
    @Min(0) Long defaultStartingCoins
) {}
