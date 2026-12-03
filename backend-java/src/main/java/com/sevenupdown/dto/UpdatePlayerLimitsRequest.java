package com.sevenupdown.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

public record UpdatePlayerLimitsRequest(
    @Min(1) Long maxStakeLimit,
    @Min(1) Long dailyWagerLimit,
    @Min(0) Integer cooldownSeconds,
    @Size(max = 250) String responsiblePlayMessage,
    @Size(max = 500) String adminNote,
    Boolean active
) {}
