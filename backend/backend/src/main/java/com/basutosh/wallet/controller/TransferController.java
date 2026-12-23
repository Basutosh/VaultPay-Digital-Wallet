package com.basutosh.wallet.controller;

import com.basutosh.wallet.dto.request.TransferRequest;
import com.basutosh.wallet.dto.response.TransferResponse;
import com.basutosh.wallet.service.TransferService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/transfers")
@RequiredArgsConstructor
public class TransferController {

    private final TransferService transferService;

    @PostMapping
    public ResponseEntity<TransferResponse> transfer(
            Authentication auth,
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody TransferRequest request) {
        return ResponseEntity.ok(transferService.executeTransfer(auth.getName(), request, idempotencyKey));
    }
}