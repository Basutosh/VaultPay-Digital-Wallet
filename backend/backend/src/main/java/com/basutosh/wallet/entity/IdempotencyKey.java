package com.basutosh.wallet.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;

@Entity
@Table(name = "idempotency_keys")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class IdempotencyKey {

    @Id
    @Column(name = "key_value", length = 128)
    private String keyValue;

    @Lob
    @Column(columnDefinition = "TEXT")
    private String responsePayload;

    @Column(nullable = false)
    private Integer statusCode;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        this.createdAt = Instant.now();
    }
}