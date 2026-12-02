package com.sevenupdown.dto;

import java.time.Instant;
import java.util.UUID;

public record AdminAuditLogResponse(
    UUID id,
    UUID adminId,
    String adminUsername,
    String action,
    String entityType,
    String entityId,
    String oldValue,
    String newValue,
    String ipAddress,
    Instant createdAt
) {}
