package com.basutosh.wallet.controller;

import com.basutosh.wallet.dto.request.AddFundsRequest;
import com.basutosh.wallet.dto.response.LedgerEntryResponse;
import com.basutosh.wallet.dto.response.WalletResponse;
import com.basutosh.wallet.service.WalletService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/wallets")
@RequiredArgsConstructor
public class WalletController {

    private final WalletService walletService;

    @GetMapping("/me")
    public ResponseEntity<WalletResponse> getMyWallet(Authentication auth) {
        return ResponseEntity.ok(walletService.getMyWallet(auth.getName()));
    }

    @PostMapping("/me/add-funds")
    public ResponseEntity<WalletResponse> addFunds(
            Authentication auth,
            @Valid @RequestBody AddFundsRequest request) {
        return ResponseEntity.ok(walletService.addFunds(auth.getName(), request));
    }

    @GetMapping("/me/history")
    public ResponseEntity<Page<LedgerEntryResponse>> getHistory(
            Authentication auth,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(walletService.getMyHistory(auth.getName(), pageable));
    }
}