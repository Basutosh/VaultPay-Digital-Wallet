package com.basutosh.wallet.service;

import com.basutosh.wallet.dto.request.AddFundsRequest;
import com.basutosh.wallet.dto.response.LedgerEntryResponse;
import com.basutosh.wallet.dto.response.WalletResponse;
import com.basutosh.wallet.entity.LedgerEntry;
import com.basutosh.wallet.entity.Transaction;
import com.basutosh.wallet.entity.User;
import com.basutosh.wallet.entity.Wallet;
import com.basutosh.wallet.enums.EntryType;
import com.basutosh.wallet.enums.TransactionStatus;
import com.basutosh.wallet.enums.WalletStatus;
import com.basutosh.wallet.repository.LedgerEntryRepository;
import com.basutosh.wallet.repository.TransactionRepository;
import com.basutosh.wallet.repository.UserRepository;
import com.basutosh.wallet.repository.WalletRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class WalletService {

    private final UserRepository userRepository;
    private final WalletRepository walletRepository;
    private final TransactionRepository transactionRepository;
    private final LedgerEntryRepository ledgerEntryRepository;

    public WalletResponse getMyWallet(String email) {
        Wallet wallet = getWalletByEmail(email);
        return toResponse(wallet);
    }

    @Transactional
    public WalletResponse addFunds(String email, AddFundsRequest request) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        Wallet wallet = walletRepository.findByUserId(user.getId())
                .orElseThrow(() -> new IllegalArgumentException("Wallet not found"));

        Wallet lockedWallet = walletRepository.findByIdForUpdate(wallet.getId())
                .orElseThrow(() -> new IllegalArgumentException("Wallet not found"));

        if (lockedWallet.getStatus() != WalletStatus.ACTIVE) {
            throw new IllegalArgumentException("Wallet is frozen");
        }

        BigDecimal newBalance = lockedWallet.getBalance().add(request.amount());
        lockedWallet.setBalance(newBalance);
        walletRepository.save(lockedWallet);

        Transaction tx = Transaction.builder()
                .referenceId(UUID.randomUUID().toString())
                .senderWallet(null)
                .receiverWallet(lockedWallet)
                .amount(request.amount())
                .note(request.note() != null ? request.note() : "Wallet Top-Up")
                .status(TransactionStatus.COMPLETED)
                .build();
        tx = transactionRepository.save(tx);

        LedgerEntry entry = LedgerEntry.builder()
                .transaction(tx)
                .wallet(lockedWallet)
                .entryType(EntryType.CREDIT)
                .amount(request.amount())
                .balanceAfter(newBalance)
                .build();
        ledgerEntryRepository.save(entry);

        return toResponse(lockedWallet);
    }

    public Page<LedgerEntryResponse> getMyHistory(String email, Pageable pageable) {
        Wallet wallet = getWalletByEmail(email);
        return ledgerEntryRepository.findByWalletIdOrderByCreatedAtDesc(wallet.getId(), pageable)
                .map(e -> new LedgerEntryResponse(
                        e.getId(),
                        e.getTransaction().getReferenceId(),
                        e.getEntryType().name(),
                        e.getAmount(),
                        e.getBalanceAfter(),
                        e.getCreatedAt()
                ));
    }

    private Wallet getWalletByEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        return walletRepository.findByUserId(user.getId())
                .orElseThrow(() -> new IllegalArgumentException("Wallet not found"));
    }

    private WalletResponse toResponse(Wallet wallet) {
        return new WalletResponse(
                wallet.getId(),
                wallet.getUser().getId(),
                wallet.getUser().getFullName(),
                wallet.getUser().getEmail(),
                wallet.getCurrency(),
                wallet.getBalance(),
                wallet.getDailyLimit(),
                wallet.getStatus().name()
        );
    }
}