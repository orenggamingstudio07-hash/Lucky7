package com.sevenupdown.dto;

import com.sevenupdown.enums.TransactionType;
import java.time.Instant;
import java.util.UUID;

public record AdminTransactionResponse(
    UUID id,
    UUID userId,
    String username,
    UUID gameRoundId,
    TransactionType type,
    long amount,
    long balanceBefore,
    long balanceAfter,
    String description,
    Instant createdAt
) {}
