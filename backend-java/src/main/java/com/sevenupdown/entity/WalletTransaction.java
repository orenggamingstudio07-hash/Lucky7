package com.sevenupdown.entity;

import com.sevenupdown.enums.TransactionType;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.UUID;

@Document(collection = "wallet_transactions")
@CompoundIndexes({
    @CompoundIndex(name = "idx_wallet_tx_user_date", def = "{'userId': 1, 'createdAt': -1}")
})
public class WalletTransaction {

    @Id
    private UUID id = UUID.randomUUID();

    private UUID userId;

    private UUID gameRoundId;

    private TransactionType type;

    private long amount;

    private long balanceBefore;

    private long balanceAfter;

    private String description;

    @Indexed
    private Instant createdAt = Instant.now();

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }

    public UUID getGameRoundId() { return gameRoundId; }
    public void setGameRoundId(UUID gameRoundId) { this.gameRoundId = gameRoundId; }

    public TransactionType getType() { return type; }
    public void setType(TransactionType type) { this.type = type; }

    public long getAmount() { return amount; }
    public void setAmount(long amount) { this.amount = amount; }

    public long getBalanceBefore() { return balanceBefore; }
    public void setBalanceBefore(long balanceBefore) { this.balanceBefore = balanceBefore; }

    public long getBalanceAfter() { return balanceAfter; }
    public void setBalanceAfter(long balanceAfter) { this.balanceAfter = balanceAfter; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
