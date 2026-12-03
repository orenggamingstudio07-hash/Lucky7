package com.sevenupdown.entity;

import com.sevenupdown.enums.Role;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.Version;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.UUID;

@Document(collection = "users")
public class User {

    @Id
    private UUID id = UUID.randomUUID();

    @Indexed(unique = true)
    private String username;

    @Indexed(unique = true)
    private String email;

    @Indexed(unique = true, sparse = true)
    private String phoneNumber;

    private String passwordHash;

    private Role role;

    private long coinBalance;

    private String opsToken;

    private String opsPartnerCode;

    private String opsGid;

    private Long maxStakeLimit;

    private Long dailyWagerLimit;

    private Integer cooldownSeconds;

    private String responsiblePlayMessage;

    private String adminNote;

    private Instant lastLoginAt;

    private Instant lastBetAt;

    private boolean active = true;

    private Instant createdAt = Instant.now();

    private Instant updatedAt = Instant.now();

    @Version
    private long version;

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhoneNumber() { return phoneNumber; }
    public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }

    public long getCoinBalance() { return coinBalance; }
    public void setCoinBalance(long coinBalance) {
        this.coinBalance = coinBalance;
        this.updatedAt = Instant.now();
    }

    public boolean isActive() { return active; }
    public void setActive(boolean active) {
        this.active = active;
        this.updatedAt = Instant.now();
    }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }

    public long getVersion() { return version; }
    public void setVersion(long version) { this.version = version; }

    public String getOpsToken() { return opsToken; }
    public void setOpsToken(String opsToken) { this.opsToken = opsToken; }

    public String getOpsPartnerCode() { return opsPartnerCode; }
    public void setOpsPartnerCode(String opsPartnerCode) { this.opsPartnerCode = opsPartnerCode; }

    public String getOpsGid() { return opsGid; }
    public void setOpsGid(String opsGid) { this.opsGid = opsGid; }

    public Long getMaxStakeLimit() { return maxStakeLimit; }
    public void setMaxStakeLimit(Long maxStakeLimit) { this.maxStakeLimit = maxStakeLimit; }

    public Long getDailyWagerLimit() { return dailyWagerLimit; }
    public void setDailyWagerLimit(Long dailyWagerLimit) { this.dailyWagerLimit = dailyWagerLimit; }

    public Integer getCooldownSeconds() { return cooldownSeconds; }
    public void setCooldownSeconds(Integer cooldownSeconds) { this.cooldownSeconds = cooldownSeconds; }

    public String getResponsiblePlayMessage() { return responsiblePlayMessage; }
    public void setResponsiblePlayMessage(String responsiblePlayMessage) { this.responsiblePlayMessage = responsiblePlayMessage; }

    public String getAdminNote() { return adminNote; }
    public void setAdminNote(String adminNote) { this.adminNote = adminNote; }

    public Instant getLastLoginAt() { return lastLoginAt; }
    public void setLastLoginAt(Instant lastLoginAt) { this.lastLoginAt = lastLoginAt; }

    public Instant getLastBetAt() { return lastBetAt; }
    public void setLastBetAt(Instant lastBetAt) { this.lastBetAt = lastBetAt; }
}
