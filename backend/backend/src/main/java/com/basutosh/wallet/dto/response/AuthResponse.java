package com.basutosh.wallet.dto.response;

public record AuthResponse(
    String token,
    Long userId,
    String fullName,
    String email,
    String role,
    Long walletId
) {}