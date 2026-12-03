package com.sevenupdown.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record PlatformMarginRequest(
    @NotNull(message = "Platform margin percent is required")
    @DecimalMin(value = "1.00", message = "Minimum allowed margin is 1.00%")
    @DecimalMax(value = "95.00", message = "Maximum allowed margin is 95.00%")
    BigDecimal platformMarginPercent
) {}
