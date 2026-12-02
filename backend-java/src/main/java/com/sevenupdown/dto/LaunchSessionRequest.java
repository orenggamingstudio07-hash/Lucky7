package com.sevenupdown.dto;

import jakarta.validation.constraints.NotBlank;

public record LaunchSessionRequest(
    @NotBlank(message = "Launch token is required")
    String token,
    String partnerCode,
    String gid,
    String gameCode,
    String username,
    String userId,
    String currency,
    String lang,
    String extsess
) {}
