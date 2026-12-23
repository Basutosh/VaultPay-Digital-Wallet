package com.basutosh.wallet.dto.response;

import java.math.BigDecimal;
import java.time.Instant;

public record TransferResponse(
    String referenceId,
    Long senderWalletId,
    Long receiverWalletId,
    BigDecimal amount,
    BigDecimal senderBalanceAfter,
    String status,
    String note,
    Instant createdAt
) {}