package com.sevenupdown.dto;

import com.sevenupdown.enums.BetOption;
import com.sevenupdown.enums.RoundResult;
import java.time.Instant;
import java.util.UUID;

public record GameRoundResponse(
    UUID id,
    String betId,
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
