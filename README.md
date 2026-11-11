# BalanceVault — Money Movement with a Ledger You Can Prove

> **Snovasys Fresher Hiring Challenge 2026**  
> Problem Statement: **BalanceVault — money movement with a ledger you can prove**  
> *A secure account management platform with role-based access, user onboarding, and auditable account operations.*

---

## 1. Problem Statement & Objective

Managing financial accounts and their associated operations requires more than just storing account information. It requires **controlled access**, **secure authentication**, **clear onboarding workflows**, and **verifiable accountability** for all state-changing actions.

**BalanceVault** is engineered to eliminate the fundamental vulnerabilities in traditional account management:
1. **Balance Drift & Lack of Proof:** Traditional applications mutate a single `balance` column, making it impossible to prove whether funds were created, destroyed, or lost to race conditions. BalanceVault implements an **immutable, double-entry ledger** where balances are strictly derived from journal entries and verified through **cryptographic SHA-256 hash chains**.
2. **Broken Authorization (IDOR):** Enforces strict server-side Role-Based Access Control (RBAC) and account ownership checks so users can never view or operate on accounts they do not own.
3. **Onboarding Lifecycle:** Enforces a multi-stage KYC onboarding workflow (`PENDING` $\rightarrow$ `ACTIVE`), requiring administrative verification before accounts unlock transfer rights.
4. **Non-Repudiation & Audit Trail:** Centralized, append-only security audit logging that cannot be modified or deleted via application APIs.

---

## 2. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, React Router 6, Axios, Lucide Icons |
| **Backend** | Node.js (v22), Express.js, TypeScript, Prisma ORM, REST API Architecture |
| **Database** | PostgreSQL 16/17 (Relational constraints, foreign keys, unique indexes, BigInt minor units) |
| **Caching & Rate Limiting** | Redis 7 (with automatic in-memory fallback for local development) |
| **Security & Cryptography** | Bcrypt (12 rounds), JSON Web Tokens (JWT), Node.js `crypto` (SHA-256 hash chains), Helmet |
| **Testing** | Vitest, Supertest (Unit & Integration tests) |
| **Deployment / Containers** | Docker, Docker Compose, Render / Neon / Vercel compatible |

---

## 3. System Architecture & Provable Ledger Design

```
                     ┌──────────────────────────────────────────────┐
                     │          React + TypeScript Frontend         │
                     │  (User Dashboard, Transfers, Admin, Proof)   │
                     └──────────────────────┬───────────────────────┘
                                            │ HTTP / JSON (JWT Auth)
                                            ▼
                     ┌──────────────────────────────────────────────┐
                     │           Node.js Express Backend            │
                     │  - Helmet & CORS Security Headers            │
                     │  - Rate Limiter (Redis / In-Memory Fallback) │
                     │  - Auth & RBAC Middleware                    │
                     │  - Account Ownership Guard (Anti-IDOR)       │
                     │  - Idempotency Engine                        │
                     └──────┬──────────────────┬─────────────┬──────┘
                            │                  │             │
              ┌─────────────▼──────┐    ┌──────▼──────┐   ┌──▼──────────┐
              │   Ledger Service   │    │Audit Service│   │Onboarding/  │
              │- Double-Entry Book │    │- Immutable  │   │Account Mgmt │
              │- Atomic Txns       │    │  Audit Trail│   │- Multi-Role │
              │- SHA-256 Chaining  │    │- Sec Events │   │  Workflows  │
              └─────────────┬──────┘    └──────┬──────┘   └──┬──────────┘
                            │                  │             │
                            └───────────┬──────┴─────────────┘
                                        ▼
                     ┌──────────────────────────────────────────────┐
                     │            PostgreSQL Database               │
                     │  - Users & Onboarding Records                │
                     │  - Accounts (BigInt cents minor units)       │
                     │  - Transactions & Idempotency Keys           │
                     │  - LedgerEntries (Append-only hash chain)    │
                     │  - AuditLogs (Non-deletable security logs)   │
                     └──────────────────────────────────────────────┘
```

### The "Ledger You Can Prove" Guarantee
1. **Integer Minor Units:** All monetary amounts are handled as 64-bit integers (`balanceCents`, `amountCents`), eliminating IEEE-754 floating-point rounding errors.
2. **Double-Entry Journal:** Every transfer generates two balanced entries within a single atomic database transaction:
   - **DEBIT** Source Account
   - **CREDIT** Destination Account
   - Synthetic deposits are balanced against a dedicated `SYSTEM_RESERVE` account (`BV-RESERVE-000000`).
3. **Cryptographic SHA-256 Hash Chain:**
   $$\text{entryHash} = \text{SHA-256}(\text{prevHash} \parallel \text{sequenceNumber} \parallel \text{txnId} \parallel \text{accountId} \parallel \text{type} \parallel \text{amountCents} \parallel \text{balanceAfterCents} \parallel \text{timestamp})$$
   Any direct modification of balances or rows in the database immediately breaks the hash chain, triggering an alert during public and administrative verification runs (`/api/ledger/verify`).
4. **Zero Balance Drift:** The `/api/ledger/reconcile` engine mathematically proves:
   $$\text{Current Account Balance} = \sum \text{Credits} - \sum \text{Debits}$$

---

## 4. Repository & Folder Structure

```
balance-vault/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # Normalized PostgreSQL schema
│   │   └── seed.ts              # Synthetic demonstration seed data
│   ├── src/
│   │   ├── config/              # Typed environment configuration
│   │   ├── controllers/         # Thin HTTP controllers
│   │   ├── lib/                 # Prisma client & Redis client with memory fallback
│   │   ├── middleware/          # Auth, RBAC, Ownership, Idempotency, Rate-limit, Errors
│   │   ├── routes/              # Express routes (Auth, Account, Transfer, Ledger, Admin, Health)
│   │   ├── scripts/             # First administrator bootstrap script
│   │   ├── services/            # Ledger double-entry engine & centralized Audit service
│   │   ├── utils/               # Cryptographic hash chains, bcrypt, reference generators
│   │   └── index.ts             # Express app setup, security headers, server entry
│   ├── tests/                   # Vitest unit & Supertest integration tests
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── components/          # Reusable UI (Button, Card, Badge, Navbar, Sidebar)
│   │   ├── context/             # AuthContext (JWT session, refresh, role checks)
│   │   ├── pages/               # Dashboard, Accounts, Transfers, LedgerVerify, Admin, Onboarding
│   │   ├── services/            # Axios API client with interceptors
│   │   ├── types/               # TypeScript interfaces
│   │   ├── App.tsx              # React Router configuration with protected route guards
│   │   ├── index.css            # Tailwind styling
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
├── .env.example                 # Environment configuration template
├── docker-compose.yml           # PostgreSQL & Redis container orchestrator
├── PROMPTS.md                   # Real AI engineering and interaction log
├── THREATS.md                   # 8-column security threat analysis and testing report
└── package.json                 # Monorepo root with dev, test, and build scripts
```

---

## 5. Getting Started & Installation

### Prerequisites
- **Node.js**: v18.0.0 or higher (v22 recommended)
- **npm**: v9.0.0 or higher
- **PostgreSQL**: v14+ (Local instance, Docker, or managed like Neon/Render)
- **Redis** *(Optional)*: Automatically falls back to in-memory store if Redis is absent.

### Step 1: Clone and Install Dependencies
```bash
# Clone the repository
git clone https://github.com/your-username/balance-vault.git
cd balance-vault

# Install root, backend, and frontend dependencies
npm install
cd backend && npm install
cd ../frontend && npm install
cd ..
```

### Step 2: Configure Environment Variables
Create `.env` inside `backend/` (or in project root):
```bash
cp .env.example backend/.env
```
Ensure your `DATABASE_URL` is set to your PostgreSQL instance:
```env
PORT=5000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/balancevault?schema=public"
JWT_SECRET="balancevault-super-secure-production-jwt-secret-replace-me"
ADMIN_BOOTSTRAP_SECRET="bv-admin-bootstrap-secret-2026-auth"
```

*(Optional)* If using Docker for PostgreSQL and Redis:
```bash
docker-compose up -d
```

### Step 3: Run Database Migrations and Seed
```bash
# Generate Prisma client
npm run db:generate

# Apply migrations to development database
npm run db:migrate

# Seed synthetic demonstration data
npm run db:seed
```

### Step 4: Start Development Servers
Run both backend and frontend concurrently:
```bash
npm run dev
```
- **Frontend Dashboard:** [http://localhost:5173](http://localhost:5173)
- **Backend API:** [http://localhost:5000](http://localhost:5000)
- **Health Endpoint:** [http://localhost:5000/health](http://localhost:5000/health)
- **Readiness Endpoint:** [http://localhost:5000/ready](http://localhost:5000/ready)

---

## 6. Synthetic Demo Accounts for Evaluation

The seed script creates pre-configured demonstration accounts with real balances and ledger history:

| Role | Email | Password | Account Details & Purpose |
|---|---|---|---|
| **System Admin** | `admin@balancevault.internal` | `AdminPass1234!` | Full administrative access: user management, KYC review, audit trail, ledger proof |
| **User (Active)** | `alice@example.com` | `UserPass1234!` | Account: `BV-10001001` (Balance: $4,750.00). Approved KYC, active transfers. |
| **User (Active)** | `bob@example.com` | `UserPass1234!` | Account: `BV-10002002` (Balance: $2,750.00). Approved KYC, active transfers. |
| **User (Pending)**| `charlie@example.com` | `UserPass1234!` | Account: `BV-10003003`. Submitted KYC pending admin approval. |

---

## 7. Testing & Verification

Execute the automated test suite covering authentication, RBAC authorization, cryptographic hash chaining, idempotency, and health endpoints:

```bash
# Run backend automated tests
npm run test

# Run tests with coverage report
npm run test:coverage
```

### Test Coverage Highlights:
- **`ledger.unit.test.ts`**: Verifies deterministic SHA-256 calculation, hash-chain continuity from genesis, and immediate detection of tampered records.
- **`api.integration.test.ts`**: Verifies health/readiness endpoints, unauthenticated API rejection (401), input validation schemas (400), admin bootstrap protection (403), and public ledger proof verification.

---

## 8. API Reference

### Health & Operations
- `GET /health`: Server uptime and health status.
- `GET /ready`: Readiness check (database ping & Redis connectivity).

### Authentication
- `POST /api/auth/register`: Public user signup (enforces `USER` role).
- `POST /api/auth/login`: Issues signed JWT upon valid credentials.
- `GET /api/auth/me`: Returns current user profile and accounts.
- `POST /api/auth/logout`: Records logout in audit trail.

### Account Management & KYC
- `GET /api/accounts`: List accounts for authenticated user.
- `GET /api/accounts/:id`: Get account details and ledger journal (enforces ownership).
- `POST /api/accounts/create`: Open a new sub-account (`SAVINGS`, `VAULT`, `CHECKING`).
- `POST /api/onboarding/submit`: Submit KYC identity information.
- `GET /api/onboarding/status`: Check current KYC onboarding status.

### Money Movement & Ledger
- `POST /api/transfers/transfer`: Atomic double-entry transfer with idempotency protection.
- `POST /api/transfers/deposit`: Synthetic deposit balanced by System Reserve.
- `GET /api/transfers/transaction/:reference`: Inspect transaction receipt and cryptographic stamps.
- `GET /api/ledger/verify`: Public verification recomputing all SHA-256 hashes in sequence.
- `GET /api/ledger/reconcile`: Verifies zero balance drift across all accounts.
- `GET /api/ledger/entries`: Paginated immutable ledger journal.

### Administrative Control (Requires `ADMIN` Role)
- `POST /api/admin/bootstrap`: Secret-gated initial admin initialization.
- `GET /api/admin/metrics`: Platform metrics (users, accounts, volume, reserve, proof).
- `GET /api/admin/users`: User directory with status and account counts.
- `PATCH /api/admin/users/:id/status`: Suspend or reactivate user account.
- `POST /api/admin/onboarding/:id/review`: Approve or reject KYC application.
- `GET /api/admin/audit-logs`: Centralized query interface for immutable audit trail.

---

## 9. Current Status & Known Limitations

### Fully Implemented & Verified
- Complete React frontend with dark-mode enterprise UI and live ledger indicators.
- Express + TypeScript backend with service-oriented architecture.
- PostgreSQL normalized relational schema with Prisma migrations and seeds.
- Provable double-entry ledger with SHA-256 hash chaining and zero balance drift.
- Strict server-side RBAC and anti-IDOR account ownership guards.
- KYC Onboarding workflow with administrator review queue.
- Append-only centralized security audit logging.
- Idempotency key protection and Redis rate limiting with memory fallback.
- Operational health and readiness endpoints (`/health`, `/ready`).

### Known Hackathon Limitations
- This application uses **synthetic demonstration data only**. It does not process real fiat currency or connect to live banking networks.
- In-memory rate limiting falls back per server instance when Redis is not connected.
- First administrator bootstrap has been implemented via CLI and secret-gated API, and verified against local and containerized PostgreSQL.

