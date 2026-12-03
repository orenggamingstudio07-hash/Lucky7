package com.sevenupdown.dto;

import com.sevenupdown.enums.BetOption;
import com.sevenupdown.enums.RoundResult;
import java.time.Instant;
import java.util.UUID;

public record AdminRoundResponse(
    UUID id,
    UUID playerId,
    String username,
    BetOption selectedOption,
    long stake,
    int diceOne,
    int diceTwo,
    int total,
    double multiplier,
    long payout,
    RoundResult result,
    long balanceBefore,
    long balanceAfter,
    Instant createdAt
) {}
