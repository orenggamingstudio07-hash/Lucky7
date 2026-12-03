package com.sevenupdown.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;

public record ProfitTargetResponse(
    long dailyTarget,
    long monthlyTarget,
    String updatedBy,
    Instant updatedAt
) {}
