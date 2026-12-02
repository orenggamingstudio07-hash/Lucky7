package com.sevenupdown.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record BalanceAdjustmentRequest(
    @NotNull(message = "Type is required")
    AdjustmentType type,

    @NotNull(message = "Amount is required")
    @Positive(message = "Amount must be positive")
    Long amount,

    @NotBlank(message = "Reason is required")
    @Size(min = 3, max = 200, message = "Reason must be 3 to 200 characters")
    String reason
) {
    public enum AdjustmentType {
        CREDIT,
        DEBIT
    }
}
