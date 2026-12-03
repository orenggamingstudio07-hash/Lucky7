package com.sevenupdown.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.Instant;

@Document(collection = "game_config")
public class GameConfig {

    public static final long DEFAULT_CONFIG_ID = 1L;

    @Id
    private Long id = DEFAULT_CONFIG_ID;

    private long minStake;

    private long maxStake;

    private long stakeStep;

    private double lowMultiplier;

    private double sevenMultiplier;

    private double highMultiplier;

    private BigDecimal platformMarginPercent = new BigDecimal("15.00");

    private BigDecimal rtpPercent = new BigDecimal("85.00");

    private boolean gameEnabled = true;

    private long defaultStartingCoins = 5000L;

    private long configVersion = 1L;

    private Instant updatedAt = Instant.now();

    private String updatedBy;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public long getMinStake() { return minStake; }
    public void setMinStake(long minStake) { this.minStake = minStake; }

    public long getMaxStake() { return maxStake; }
    public void setMaxStake(long maxStake) { this.maxStake = maxStake; }

    public long getStakeStep() { return stakeStep; }
    public void setStakeStep(long stakeStep) { this.stakeStep = stakeStep; }

    public double getLowMultiplier() { return lowMultiplier; }
    public void setLowMultiplier(double lowMultiplier) { this.lowMultiplier = lowMultiplier; }

    public double getSevenMultiplier() { return sevenMultiplier; }
    public void setSevenMultiplier(double sevenMultiplier) { this.sevenMultiplier = sevenMultiplier; }

    public double getHighMultiplier() { return highMultiplier; }
    public void setHighMultiplier(double highMultiplier) { this.highMultiplier = highMultiplier; }

    public boolean isGameEnabled() { return gameEnabled; }
    public void setGameEnabled(boolean gameEnabled) { this.gameEnabled = gameEnabled; }

    public long getDefaultStartingCoins() { return defaultStartingCoins; }
    public void setDefaultStartingCoins(long defaultStartingCoins) { this.defaultStartingCoins = defaultStartingCoins; }

    public long getConfigVersion() { return configVersion; }
    public void setConfigVersion(long configVersion) { this.configVersion = configVersion; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }

    public String getUpdatedBy() { return updatedBy; }
    public void setUpdatedBy(String updatedBy) {
        this.updatedBy = updatedBy;
        this.updatedAt = Instant.now();
    }

    public BigDecimal getPlatformMarginPercent() { return platformMarginPercent; }
    public void setPlatformMarginPercent(BigDecimal platformMarginPercent) { this.platformMarginPercent = platformMarginPercent; }

    public BigDecimal getRtpPercent() { return rtpPercent; }
    public void setRtpPercent(BigDecimal rtpPercent) { this.rtpPercent = rtpPercent; }
}
