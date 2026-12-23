package com.basutosh.wallet;

import com.basutosh.wallet.dto.request.TransferRequest;
import com.basutosh.wallet.repository.UserRepository;
import com.basutosh.wallet.repository.WalletRepository;
import com.basutosh.wallet.service.TransferService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.math.BigDecimal;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest
class TransferConcurrencyTest {

    @Autowired
    private TransferService transferService;

    @Autowired
    private WalletRepository walletRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    void testConcurrentIdempotentTransfer_OnlyDebitsOnce() throws InterruptedException {
        Long senderWalletId = 1L;
        Long receiverWalletId = 2L;

        BigDecimal initialSenderBalance = walletRepository.findById(senderWalletId).orElseThrow().getBalance();
        BigDecimal initialReceiverBalance = walletRepository.findById(receiverWalletId).orElseThrow().getBalance();
        BigDecimal transferAmount = new BigDecimal("100.00");
        String idempotencyKey = "test-idem-" + UUID.randomUUID();

        Long senderUserId = walletRepository.findById(senderWalletId).orElseThrow().getUser().getId();
        String senderEmail = userRepository.findById(senderUserId).orElseThrow().getEmail();

        int threads = 2;
        ExecutorService executor = Executors.newFixedThreadPool(threads);
        CountDownLatch ready = new CountDownLatch(threads);
        CountDownLatch start = new CountDownLatch(1);
        CountDownLatch done = new CountDownLatch(threads);
        AtomicInteger successCount = new AtomicInteger(0);

        for (int i = 0; i < threads; i++) {
            executor.submit(() -> {
                ready.countDown();
                try {
                    start.await();
                    TransferRequest req = new TransferRequest(
                            receiverWalletId,
                            transferAmount,
                            "Idempotency concurrency test"
                    );
                    transferService.executeTransfer(senderEmail, req, idempotencyKey);
                    successCount.incrementAndGet();
                } catch (Exception e) {
                    System.err.println("Transfer thread failed: " + e.getClass().getSimpleName() + " - " + e.getMessage());
                } finally {
                    done.countDown();
                }
            });
        }

        ready.await();
        start.countDown(); // Fire both threads at the exact same instant
        done.await();
        executor.shutdown();

        BigDecimal finalSenderBalance = walletRepository.findById(senderWalletId).orElseThrow().getBalance();
        BigDecimal finalReceiverBalance = walletRepository.findById(receiverWalletId).orElseThrow().getBalance();

        System.out.println("Success count: " + successCount.get());
        System.out.println("Initial: " + initialSenderBalance + " | Final: " + finalSenderBalance);

        assertEquals(0, initialSenderBalance.subtract(transferAmount).compareTo(finalSenderBalance),
                "Sender should only be debited once");
        assertEquals(0, initialReceiverBalance.add(transferAmount).compareTo(finalReceiverBalance),
                "Receiver should only be credited once");
    }

    @Test
    void testBidirectionalTransfers_NoDeadlock() throws InterruptedException {
        Long walletAId = 1L;
        Long walletBId = 2L;

        Long userAId = walletRepository.findById(walletAId).orElseThrow().getUser().getId();
        Long userBId = walletRepository.findById(walletBId).orElseThrow().getUser().getId();
        String userAEmail = userRepository.findById(userAId).orElseThrow().getEmail();
        String userBEmail = userRepository.findById(userBId).orElseThrow().getEmail();

        BigDecimal initialA = walletRepository.findById(walletAId).orElseThrow().getBalance();
        BigDecimal initialB = walletRepository.findById(walletBId).orElseThrow().getBalance();
        BigDecimal amount = new BigDecimal("50.00");

        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch start = new CountDownLatch(1);
        CountDownLatch done = new CountDownLatch(2);

        executor.submit(() -> {
            try {
                start.await();
                TransferRequest req = new TransferRequest(walletBId, amount, "A -> B");
                transferService.executeTransfer(userAEmail, req, UUID.randomUUID().toString());
            } catch (Exception e) {
                System.err.println("A->B failed: " + e.getClass().getSimpleName() + " - " + e.getMessage());
            } finally {
                done.countDown();
            }
        });

        executor.submit(() -> {
            try {
                start.await();
                TransferRequest req = new TransferRequest(walletAId, amount, "B -> A");
                transferService.executeTransfer(userBEmail, req, UUID.randomUUID().toString());
            } catch (Exception e) {
                System.err.println("B->A failed: " + e.getClass().getSimpleName() + " - " + e.getMessage());
            } finally {
                done.countDown();
            }
        });

        start.countDown(); // Opposite-direction lock race
        done.await();
        executor.shutdown();

        BigDecimal finalA = walletRepository.findById(walletAId).orElseThrow().getBalance();
        BigDecimal finalB = walletRepository.findById(walletBId).orElseThrow().getBalance();

        assertEquals(0, initialA.compareTo(finalA), "Wallet A balance should net to zero change");
        assertEquals(0, initialB.compareTo(finalB), "Wallet B balance should net to zero change");
    }
}