package com.sevenupdown.dto;

import java.time.Instant;
import java.util.UUID;

public record AdminPlayerSummaryResponse(
    UUID id,
    String username,
    String email,
    long coinBalance,
    boolean active,
    Instant createdAt,
    long totalRounds
) {}
