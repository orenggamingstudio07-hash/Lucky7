package com.sevenupdown.dto;

import jakarta.validation.constraints.NotNull;

public record UpdatePlayerStatusRequest(
    @NotNull(message = "Active status is required")
    Boolean active
) {}
