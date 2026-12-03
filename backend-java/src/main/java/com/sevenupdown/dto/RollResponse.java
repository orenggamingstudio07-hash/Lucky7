package com.sevenupdown.dto;

import com.sevenupdown.enums.BetOption;
import com.sevenupdown.enums.RoundResult;
import java.time.Instant;
import java.util.UUID;

public record RollResponse(
    UUID roundId,
    int diceOne,
    int diceTwo,
    int total,
    BetOption selectedOption,
    long stake,
    double multiplier,
    long payout,
    RoundResult result,
    long balanceBefore,
    long balanceAfter,
    Instant createdAt
) {}
