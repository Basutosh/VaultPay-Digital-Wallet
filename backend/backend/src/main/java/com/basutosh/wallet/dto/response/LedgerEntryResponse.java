package com.basutosh.wallet.dto.response;

import java.math.BigDecimal;
import java.time.Instant;

public record LedgerEntryResponse(
    Long id,
    String referenceId,
    String entryType,
    BigDecimal amount,
    BigDecimal balanceAfter,
    Instant createdAt
) {}