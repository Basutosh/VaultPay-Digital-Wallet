package com.basutosh.wallet.dto.response;

import java.math.BigDecimal;

public record WalletResponse(
    Long id,
    Long userId,
    String ownerName,
    String ownerEmail,
    String currency,
    BigDecimal balance,
    BigDecimal dailyLimit,
    String status
) {}