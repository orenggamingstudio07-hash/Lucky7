package com.sevenupdown.dto;

import com.sevenupdown.enums.BetOption;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record RollRequest(
    @NotNull(message = "Selected option is required")
    BetOption selectedOption,

    @NotNull(message = "Stake is required")
    @Positive(message = "Stake must be positive")
    Long stake
) {}
