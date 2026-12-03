package com.sevenupdown.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record UpdateProfitTargetRequest(
    @NotNull @Min(0) Long dailyTarget,
    @NotNull @Min(0) Long monthlyTarget
) {}
