package com.sevenupdown.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "profit_targets")
public class ProfitTarget {

    public static final long DEFAULT_TARGET_ID = 1L;

    @Id
    private Long id = DEFAULT_TARGET_ID;

    private long dailyTarget = 5000L;

    private long monthlyTarget = 100000L;

    private String updatedBy = "SYSTEM";

    private Instant updatedAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public long getDailyTarget() { return dailyTarget; }
    public void setDailyTarget(long dailyTarget) { this.dailyTarget = dailyTarget; }

    public long getMonthlyTarget() { return monthlyTarget; }
    public void setMonthlyTarget(long monthlyTarget) { this.monthlyTarget = monthlyTarget; }

    public String getUpdatedBy() { return updatedBy; }
    public void setUpdatedBy(String updatedBy) {
        this.updatedBy = updatedBy;
        this.updatedAt = Instant.now();
    }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
