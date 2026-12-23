# VaultPay — Digital Wallet & Double-Entry Ledger

A full-stack digital wallet platform built with **Java / Spring Boot**, **Spring Security (JWT)**, **MySQL 8.0**, **React (Vite)**, and **Docker Compose** — engineered for safe concurrent transfers, deadlock prevention, and idempotent transaction processing.

## Key Features

- **Double-Entry Ledger:** Records every transfer as balanced ledger entries alongside the transaction record so sender and receiver balances stay accurate.
- **Deadlock-Free Concurrency:** Uses JPA `PESSIMISTIC_WRITE` row-level locking (`findByIdForUpdate`) acquired in deterministic ascending ID order (`Math.min` / `Math.max`) so simultaneous opposite-direction transfers (A → B and B → A) never deadlock.
- **Idempotent Transfers:** Accepts an `Idempotency-Key` header, checks and stores an `IdempotencyKey` with the serialized `TransferResponse` payload, and ensures retried requests never double-charge the sender.
- **JWT Authentication & Role-Based Access:** Stateless authentication via Spring Security with protected endpoints and `/api/admin/**` restricted to `ADMIN` users.
- **API Documentation:** Interactive OpenAPI / Swagger UI documentation via `springdoc-openapi`.
- **Docker Compose Ready:** Multi-stage Dockerfiles for the Spring Boot API and React/Vite frontend (served via Nginx), orchestrated with MySQL 8.0 and a database healthcheck.

## Tech Stack

- **Backend:** Java, Spring Boot, Spring Security, Spring Data JPA / Hibernate, JWT, Lombok, Maven, Swagger / OpenAPI
- **Frontend:** React, Vite, Nginx (production container)
- **Database:** MySQL 8.0
- **Testing:** JUnit 5, Spring Boot Test (`CountDownLatch` / `ExecutorService` concurrency tests)
- **DevOps:** Docker, Docker Compose

## Project Structure

```text
VaultPay-Digital-Wallet/
├── backend/
│ ├── backend/ # Spring Boot source code & Dockerfile
│ └── docker-compose.yml # MySQL, backend, and frontend stack
├── frontend/ # React + Vite frontend
├── .gitignore
└── README.md
```

## Getting Started (Docker Compose)

1. **Clone the repository**
   ```bash
   git clone [https://github.com/Basutosh/VaultPay-Digital-Wallet.git](https://github.com/Basutosh/VaultPay-Digital-Wallet.git)
   cd VaultPay-Digital-Wallet/backend
   ```

2. **Configure environment variables**
   Copy `backend/backend/.env.example` to `backend/backend/.env` and set your database password (`DB_PASSWORD`).

3. **Start the full stack**
   ```bash
   docker compose up -d --build
   ```

4. **Verify all containers are running**
   ```bash
   docker ps
   ```
   You should see `vaultpay-mysql`, `vaultpay-backend`, and `vaultpay-frontend` running.

## Access URLs

| Service | URL |
| :--- | :--- |
| **Frontend** | `http://localhost:3000` |
| **Backend API** | `http://localhost:8080` |
| **Swagger UI** | `http://localhost:8080/swagger-ui.html` |

*(Backend CORS is configured for both `http://localhost:3000` in Docker and `http://localhost:5173` for local Vite development.)*

## Useful Commands

```bash
# View backend logs
docker logs vaultpay-backend --tail 25

# Rebuild only the backend after code changes
docker compose up -d --build backend

# Stop all containers
docker compose down
```

## Author

**Basutosh Singh** — [GitHub](https://github.com/Basutosh)
