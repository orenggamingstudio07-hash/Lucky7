package com.sevenupdown.dto;

import com.sevenupdown.enums.Role;
import java.time.Instant;
import java.util.UUID;

public record UserProfileResponse(
    UUID id,
    String username,
    String email,
    Role role,
    long coinBalance,
    boolean active,
    Instant createdAt
) {}
