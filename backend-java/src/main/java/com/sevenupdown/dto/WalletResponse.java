package com.sevenupdown.dto;

import java.time.Instant;
import java.util.UUID;

public record WalletResponse(
    UUID userId,
    String username,
    long coinBalance,
    Instant updatedAt
) {}
