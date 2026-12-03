package com.sevenupdown.entity;

import com.sevenupdown.enums.BetOption;
import com.sevenupdown.enums.RoundResult;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Document(collection = "game_rounds")
@CompoundIndexes({
    @CompoundIndex(name = "uk_game_rounds_player_idempotency", def = "{'playerId': 1, 'idempotencyKey': 1}", unique = true),
    @CompoundIndex(name = "idx_game_rounds_player_date", def = "{'playerId': 1, 'createdAt': -1}")
})
public class GameRound {

    @Id
    private UUID id = UUID.randomUUID();

    @Indexed(unique = true, sparse = true)
    private String betId;

    private UUID playerId;

    private BetOption selectedOption;

    private long stake;

    private int diceOne;

    private int diceTwo;

    private int total;

    private double multiplier;

    private BigDecimal marginSnapshot;

    private long payout;

    private RoundResult result;

    private long balanceBefore;

    private long balanceAfter;

    @Indexed
    private Instant createdAt = Instant.now();

    private String idempotencyKey;

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getBetId() { return betId; }
    public void setBetId(String betId) { this.betId = betId; }

    public UUID getPlayerId() { return playerId; }
    public void setPlayerId(UUID playerId) { this.playerId = playerId; }

    public BetOption getSelectedOption() { return selectedOption; }
    public void setSelectedOption(BetOption selectedOption) { this.selectedOption = selectedOption; }

    public long getStake() { return stake; }
    public void setStake(long stake) { this.stake = stake; }

    public int getDiceOne() { return diceOne; }
    public void setDiceOne(int diceOne) { this.diceOne = diceOne; }

    public int getDiceTwo() { return diceTwo; }
    public void setDiceTwo(int diceTwo) { this.diceTwo = diceTwo; }

    public int getTotal() { return total; }
    public void setTotal(int total) { this.total = total; }

    public double getMultiplier() { return multiplier; }
    public void setMultiplier(double multiplier) { this.multiplier = multiplier; }

    public BigDecimal getMarginSnapshot() { return marginSnapshot; }
    public void setMarginSnapshot(BigDecimal marginSnapshot) { this.marginSnapshot = marginSnapshot; }

    public long getPayout() { return payout; }
    public void setPayout(long payout) { this.payout = payout; }

    public RoundResult getResult() { return result; }
    public void setResult(RoundResult result) { this.result = result; }

    public long getBalanceBefore() { return balanceBefore; }
    public void setBalanceBefore(long balanceBefore) { this.balanceBefore = balanceBefore; }

    public long getBalanceAfter() { return balanceAfter; }
    public void setBalanceAfter(long balanceAfter) { this.balanceAfter = balanceAfter; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }
}
