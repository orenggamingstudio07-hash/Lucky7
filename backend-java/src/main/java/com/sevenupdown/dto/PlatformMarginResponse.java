package com.sevenupdown.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record PlatformMarginResponse(
    BigDecimal platformMarginPercent,
    BigDecimal rtpPercent,
    BigDecimal lowMultiplier,
    BigDecimal sevenMultiplier,
    BigDecimal highMultiplier,
    long configVersion,
    Instant updatedAt,
    String updatedBy
) {}
