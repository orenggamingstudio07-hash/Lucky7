package com.sevenupdown.dto;

import com.sevenupdown.enums.BetOption;
import com.sevenupdown.enums.RoundResult;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record AdminBetResponse(
    UUID roundId,
    String betId,
    UUID playerId,
    String playerName,
    String playerEmail,
    BetOption selectedOption,
    long stake,
    int diceOne,
    int diceTwo,
    int total,
    double multiplier,
    long payout,
    RoundResult result,
    long playerPnl,
    long platformNet,
    long balanceBefore,
    long balanceAfter,
    Instant createdAt,
    List<UUID> transactionIds
) {}
