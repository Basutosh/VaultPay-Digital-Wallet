package com.basutosh.wallet.service;

import com.basutosh.wallet.dto.request.TransferRequest;
import com.basutosh.wallet.dto.response.TransferResponse;
import com.basutosh.wallet.entity.IdempotencyKey;
import com.basutosh.wallet.entity.LedgerEntry;
import com.basutosh.wallet.entity.Transaction;
import com.basutosh.wallet.entity.User;
import com.basutosh.wallet.entity.Wallet;
import com.basutosh.wallet.enums.EntryType;
import com.basutosh.wallet.enums.TransactionStatus;
import com.basutosh.wallet.enums.WalletStatus;
import com.basutosh.wallet.exception.InsufficientFundsException;
import com.basutosh.wallet.repository.IdempotencyKeyRepository;
import com.basutosh.wallet.repository.LedgerEntryRepository;
import com.basutosh.wallet.repository.TransactionRepository;
import com.basutosh.wallet.repository.UserRepository;
import com.basutosh.wallet.repository.WalletRepository;
import tools.jackson.databind.json.JsonMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TransferService {

    private final UserRepository userRepository;
    private final WalletRepository walletRepository;
    private final TransactionRepository transactionRepository;
    private final LedgerEntryRepository ledgerEntryRepository;
    private final IdempotencyKeyRepository idempotencyKeyRepository;

    private final JsonMapper objectMapper = JsonMapper.builder().build();

    @Transactional
    public TransferResponse executeTransfer(String senderEmail, TransferRequest request, String idempotencyKey) {
        if (idempotencyKey == null || idempotencyKey.isBlank()) {
            throw new IllegalArgumentException("Idempotency-Key header is required");
        }

        // 1. Check idempotency key so retried requests never double-charge
        Optional<IdempotencyKey> existing = idempotencyKeyRepository.findById(idempotencyKey);
        if (existing.isPresent()) {
            return deserialize(existing.get().getResponsePayload());
        }

        Long senderId = walletRepository.findIdByUserEmail(senderEmail)
        .orElseThrow(() -> new IllegalArgumentException("Sender wallet not found"));
        Long receiverId = request.receiverWalletId();

        if (senderId.equals(receiverId)) {
            throw new IllegalArgumentException("Cannot transfer to your own wallet");
        }

        // 2. Deadlock-free ordered pessimistic locking
        Long firstId = Math.min(senderId, receiverId);
        Long secondId = Math.max(senderId, receiverId);

        Wallet first = walletRepository.findByIdForUpdate(firstId)
                .orElseThrow(() -> new IllegalArgumentException("Wallet not found: " + firstId));
        Wallet second = walletRepository.findByIdForUpdate(secondId)
                .orElseThrow(() -> new IllegalArgumentException("Wallet not found: " + secondId));

        Wallet sender = senderId.equals(firstId) ? first : second;
        Wallet receiver = senderId.equals(firstId) ? second : first;

        // 3. Validate wallet status and balance
        if (sender.getStatus() != WalletStatus.ACTIVE || receiver.getStatus() != WalletStatus.ACTIVE) {
            throw new IllegalArgumentException("One of the wallets is frozen");
        }
        if (sender.getBalance().compareTo(request.amount()) < 0) {
            throw new InsufficientFundsException("Insufficient balance");
        }

        // 4. Update balances atomically
        BigDecimal senderAfter = sender.getBalance().subtract(request.amount());
        BigDecimal receiverAfter = receiver.getBalance().add(request.amount());
        sender.setBalance(senderAfter);
        receiver.setBalance(receiverAfter);

        walletRepository.save(sender);
        walletRepository.save(receiver);

        // 5. Record transaction
        Transaction tx = Transaction.builder()
                .referenceId(UUID.randomUUID().toString())
                .senderWallet(sender)
                .receiverWallet(receiver)
                .amount(request.amount())
                .note(request.note())
                .status(TransactionStatus.COMPLETED)
                .idempotencyKey(idempotencyKey)
                .build();
        tx = transactionRepository.save(tx);

        // 6. Append-only double-entry ledger (DEBIT + CREDIT)
        ledgerEntryRepository.save(LedgerEntry.builder()
                .transaction(tx)
                .wallet(sender)
                .entryType(EntryType.DEBIT)
                .amount(request.amount())
                .balanceAfter(senderAfter)
                .build());

        ledgerEntryRepository.save(LedgerEntry.builder()
                .transaction(tx)
                .wallet(receiver)
                .entryType(EntryType.CREDIT)
                .amount(request.amount())
                .balanceAfter(receiverAfter)
                .build());

        TransferResponse response = new TransferResponse(
                tx.getReferenceId(),
                sender.getId(),
                receiver.getId(),
                tx.getAmount(),
                senderAfter,
                tx.getStatus().name(),
                tx.getNote(),
                tx.getCreatedAt()
        );

        // 7. Save idempotency key response
        idempotencyKeyRepository.save(IdempotencyKey.builder()
                .keyValue(idempotencyKey)
                .responsePayload(serialize(response))
                .statusCode(200)
                .build());

        return response;
    }

    private String serialize(TransferResponse response) {
        try {
            return objectMapper.writeValueAsString(response);
        } catch (Exception e) {
            throw new RuntimeException("Failed to serialize response", e);
        }
    }

    private TransferResponse deserialize(String json) {
        try {
            return objectMapper.readValue(json, TransferResponse.class);
        } catch (Exception e) {
            throw new RuntimeException("Failed to deserialize cached response", e);
        }
    }
}