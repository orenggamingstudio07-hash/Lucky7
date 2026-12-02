package com.sevenupdown.dto;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
    String phoneNumber,
    String email,

    @NotBlank(message = "Password is required")
    String password
) {}
