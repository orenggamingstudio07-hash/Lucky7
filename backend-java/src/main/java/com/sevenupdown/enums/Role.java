package com.sevenupdown.enums;

public enum Role {
    PLAYER,
    SUPER_ADMIN,
    ADMIN,
    ANALYST,
    SUPPORT;

    public boolean isAdminConsoleRole() {
        return this == SUPER_ADMIN || this == ADMIN || this == ANALYST || this == SUPPORT;
    }
}
