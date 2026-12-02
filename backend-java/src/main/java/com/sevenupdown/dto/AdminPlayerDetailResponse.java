package com.sevenupdown.dto;

import java.time.Instant;
import java.util.UUID;

public record AdminPlayerDetailResponse(
    UUID id,
    String username,
    String email,
    long coinBalance,
    boolean active,
    Instant createdAt,
    Instant updatedAt,
    long totalRounds,
    PageResponse<GameRoundResponse> recentRounds,
    PageResponse<WalletTransactionResponse> recentTransactions
) {}
