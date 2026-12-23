# VaultPay — Digital Wallet & Double-Entry Ledger

A full-stack digital wallet platform built with **Java / Spring Boot**, **MySQL**, and **React (Vite)**, engineered for safe concurrent transfers, deadlock prevention, and idempotent transaction processing.

## Key Features

- **Double-Entry Ledger:** Records every transfer as balanced ledger entries alongside the transaction record.
- **Deadlock-Free Concurrency:** Uses JPA `PESSIMISTIC_WRITE` row-level locking (`findByIdForUpdate`) acquired in deterministic ascending ID order (`Math.min` / `Math.max`) so simultaneous opposite-direction transfers (A → B and B → A) never deadlock.
- **Idempotent Transfers:** Checks and stores an `IdempotencyKey` with the serialized `TransferResponse` payload so retried requests never double-charge the sender.
- **JWT Authentication & API Docs:** Secured endpoints with JWT and interactive OpenAPI/Swagger documentation.
- **Docker Compose Ready:** Multi-stage Dockerfiles for the Spring Boot API and React/Vite frontend, orchestrated with MySQL 8.0 and a database healthcheck.

## Tech Stack

- **Backend:** Java, Spring Boot, Spring Data JPA / Hibernate, Lombok, MySQL 8.0, Swagger/OpenAPI
- **Frontend:** React, Vite, Nginx (production container)
- **Testing:** JUnit 5, Spring Boot Test (`CountDownLatch` / `ExecutorService` concurrency tests)
- **DevOps:** Docker, Docker Compose

## Project Structure

```text
digital-wallet/
└── backend/
    ├── backend/              # Spring Boot API (pom.xml, Dockerfile, src/)
    ├── frontend/             # React + Vite app (package.json, Dockerfile, src/)
    └── docker-compose.yml    # Orchestrates MySQL, backend, and frontend