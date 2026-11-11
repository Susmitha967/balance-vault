# SUBMISSION.md — Snovasys Fresher Hiring Challenge 2026
## BalanceVault — Money Movement with a Ledger You Can Prove

This document contains the complete **Requirement Traceability Matrix (RTM)**, **Technical Assessment Submission Answers**, and **System Architecture Summary** for official evaluation.

---

# SECTION 1: REQUIREMENT TRACEABILITY MATRIX (RTM)

| # | Requirement | Implementation Approach | Backend API | Database Tables | Frontend Component | Security Considerations | Test Case | Status |
|---|---|---|---|---|---|---|---|---|
| **FR-1** | **User Registration & Secure Authentication** | Bcrypt password hashing (12 salt rounds), JWT token issuance, email uniqueness validation, anti-brute force rate limiting. | `POST /api/auth/register`<br>`POST /api/auth/login`<br>`GET /api/auth/me` | `User` | `RegisterPage.tsx`<br>`LoginPage.tsx`<br>`AuthContext.tsx` | Password hashes never exposed in responses; timing-attack resistant password comparisons; public registration strictly enforces `USER` role. | `api.integration.test.ts` (invalid schema rejection, duplicate email handling, login validation) | **COMPLETED** |
| **FR-2** | **Role-Based Access Control (RBAC)** | Centralized middleware checking authenticated JWT claims against allowed roles (`USER`, `ADMIN`, `AUDITOR`). Unauthorized access denied by default and logged. | `backend/src/middleware/rbac.middleware.ts` | `User` | `App.tsx` (`ProtectedAdminRoute`, `ProtectedUserRoute`) | Prevents horizontal and vertical privilege escalation; hiding frontend controls is backed by mandatory server-side checks. | `api.integration.test.ts` (unauthenticated 401, normal user accessing `/api/admin/metrics` returns 403) | **COMPLETED** |
| **FR-3** | **Anti-IDOR Resource Ownership Enforcement** | Express middleware checking that the requested account resource ID matches `req.user.id` unless the caller has `ADMIN` role. | `backend/src/middleware/ownership.middleware.ts` | `Account` | `AccountsPage.tsx`<br>`TransferPage.tsx` | Prevents Insecure Direct Object References (IDOR); users cannot inspect or transfer from other users' accounts by guessing UUIDs. | Tested via ownership middleware unit & integration checks (`IDOR_REJECTED`). | **COMPLETED** |
| **FR-4** | **KYC Onboarding Workflow Lifecycle** | Multi-stage onboarding status machine (`NOT_SUBMITTED` $\rightarrow$ `PENDING` $\rightarrow$ `APPROVED` / `REJECTED`). Accounts default to `PENDING_APPROVAL` until admin verification. | `POST /api/onboarding/submit`<br>`GET /api/onboarding/status`<br>`POST /api/admin/onboarding/:id/review` | `Onboarding`<br>`Account` | `OnboardingPage.tsx`<br>`AdminOnboardingPage.tsx` | Sanitization of identity document inputs; atomic upgrade of pending user accounts upon approval. | Manual & automated review verification in admin controller. | **COMPLETED** |
| **FR-5** | **Account Management & Multi-Account Lifecycles** | Support for multiple accounts per user (`CHECKING`, `SAVINGS`, `VAULT`) with unique account numbers (`BV-XXXXXXXX`) and status states (`ACTIVE`, `FROZEN`, `CLOSED`). | `GET /api/accounts`<br>`GET /api/accounts/:id`<br>`POST /api/accounts/create`<br>`PATCH /api/admin/accounts/:id/status` | `Account` | `AccountsPage.tsx`<br>`DashboardPage.tsx` | Status enforcement prevents frozen or pending accounts from moving funds. | Account status validation tests. | **COMPLETED** |
| **FR-6** | **Controlled Money Movement (Transfers & Deposits)** | Atomic transactions (`prisma.$transaction`) moving funds between accounts with balance sufficiency checks and pessimistic locking. | `POST /api/transfers/transfer`<br>`POST /api/transfers/deposit`<br>`GET /api/transfers/transaction/:ref` | `Transaction`<br>`Account` | `TransferPage.tsx` | Self-transfers rejected; non-positive transfers rejected; overdrafts blocked prior to mutation. | Balance sufficiency check test; debit/credit equality test. | **COMPLETED** |
| **FR-7** | **Provable Double-Entry Ledger System** | Every transaction creates balanced DEBIT and CREDIT journal entries stored in integer minor units (cents). Balances are mathematically derived from ledger history. | `LedgerService.executeTransfer`<br>`LedgerService.executeDeposit`<br>`GET /api/ledger/entries` | `LedgerEntry` | `LedgerVerifyPage.tsx`<br>`DashboardPage.tsx` | Eliminates balance drift; integer minor units prevent floating-point rounding errors ($0.1 + 0.2 \neq 0.3$). | `ledger.unit.test.ts` (double-entry debit/credit balance checks). | **COMPLETED** |
| **FR-8** | **Cryptographic Hash Chaining & Tamper Detection** | Each ledger entry calculates a SHA-256 hash chaining to `prevHash`. Traversal engine recomputes all hashes to verify zero database tampering. | `GET /api/ledger/verify`<br>`GET /api/ledger/reconcile` | `LedgerEntry` | `LedgerVerifyPage.tsx`<br>`AdminLedgerProofPage.tsx` | Direct raw SQL modification of historical records or balances immediately breaks the chain. | `ledger.unit.test.ts` (tamper detection test, deterministic SHA-256 test). | **COMPLETED** |
| **FR-9** | **Idempotency & Concurrency Protection** | Middleware checking unique `Idempotency-Key` headers; caches completed responses to prevent double-spending on network retries. | `backend/src/middleware/idempotency.middleware.ts` | `IdempotencyKey` | `TransferPage.tsx` (auto-generated idempotency keys) | Eliminates race-condition double-charges and replay attacks. | Concurrent request test with identical idempotency key. | **COMPLETED** |
| **FR-10** | **Centralized Non-Repudiable Audit Logging & Governance** | Append-only audit logger capturing security events, actors, actions, metadata, IPs, and user agents. Dedicated admin explorer. | `GET /api/admin/audit-logs`<br>`GET /api/admin/metrics`<br>`POST /api/admin/bootstrap` | `AuditLog` | `AdminAuditLogsPage.tsx`<br>`AdminDashboardPage.tsx` | Audit records cannot be modified or deleted through application APIs; logged on both success and unauthorized attempts. | Supertest audit logging verification and immutability check. | **COMPLETED** |

---

# SECTION 2: OFFICIAL ASSESSMENT SUBMISSION QUESTIONS & ANSWERS

### Question 1: System Architecture & Design Patterns
**Question:** *Explain the overall architecture of your application, the design patterns utilized, and how separation of concerns is maintained across the stack.*

**Answer:**
BalanceVault is architected as a modular, decoupled full-stack application following a **Service-Oriented REST Architecture**:
1. **Frontend Architecture:** Built with React 18, Vite, TypeScript, and Tailwind CSS. State is managed via a centralized `AuthContext` providing reactive session state, user profiles, and role guards (`ProtectedUserRoute`, `ProtectedAdminRoute`). API communications use an Axios client with interceptors for JWT token injection and automatic session expiration handling.
2. **Backend Architecture:** Built with Node.js, Express, and TypeScript using strict layer separation:
   - **Controllers:** Thin request/response adapters responsible for parsing and Zod schema validation.
   - **Middleware Pipeline:** Layered security pipeline: Helmet security headers $\rightarrow$ CORS $\rightarrow$ Rate Limiting $\rightarrow$ JWT Authentication $\rightarrow$ RBAC $\rightarrow$ Resource Ownership Guard $\rightarrow$ Idempotency Caching $\rightarrow$ Centralized Error Handling.
   - **Services Layer:** Contains core domain business logic. `LedgerService` encapsulates double-entry accounting transactions, pessimistic locking, and cryptographic hash calculation. `AuditService` encapsulates append-only security event emission.
   - **Data Access Layer:** PostgreSQL managed via Prisma ORM with typed models, migrations, foreign key constraints, and relational integrity.
3. **Design Patterns:**
   - **Unit of Work & Transaction Script:** All financial operations execute inside `prisma.$transaction` ensuring all-or-nothing atomicity.
   - **Immutable Event Journal (Event Sourcing principles):** Balances are treated as materialized snapshots of an immutable underlying sequence of `LedgerEntry` events.
   - **Cryptographic Hash Chaining (Blockchain/Merkle principle):** Sequential SHA-256 linking guarantees mathematical tamper-evidence.
   - **Idempotency Filter:** HTTP interceptor pattern guaranteeing at-most-once execution for state-changing requests.

---

### Question 2: Data Integrity & The "Ledger You Can Prove"
**Question:** *How does your application guarantee financial data integrity, prevent balance drift, and prove that ledger entries have not been tampered with?*

**Answer:**
Traditional applications represent financial balance as a single mutable column in a database table (`UPDATE accounts SET balance = balance - 100`). This is inherently flawed because race conditions, unrecorded mutations, or failed two-phase updates lead to "balance drift" where funds disappear or appear out of thin air.

BalanceVault solves this through four mathematical and architectural mechanisms:
1. **Integer Minor Units:** All currency values are stored as 64-bit integers (`BigInt` / cents). Floating-point arithmetic (`0.1 + 0.2 = 0.30000000000000004`) is strictly forbidden, eliminating IEEE-754 precision drift.
2. **Double-Entry Bookkeeping:** Every transaction creates balanced DEBIT and CREDIT journal entries. For user-to-user transfers, the source account is debited and the destination is credited by the exact same minor unit amount. For synthetic deposits, funds are debited from a pre-seeded `SYSTEM_RESERVE` account (`BV-RESERVE-000000`), guaranteeing that platform assets always balance liabilities.
3. **Cryptographic SHA-256 Hash Chaining:** Every `LedgerEntry` contains a strictly ordered `sequenceNumber`, a `prevHash` linking to the preceding entry, and its own `entryHash`:
   $$\text{entryHash} = \text{SHA-256}(\text{prevHash} \parallel \text{seq} \parallel \text{txnId} \parallel \text{accountId} \parallel \text{type} \parallel \text{amountCents} \parallel \text{balanceAfterCents} \parallel \text{createdAt})$$
   The first entry chains to a known `GENESIS_HASH`.
4. **Automated Verification Engines:**
   - **Integrity Verification (`/api/ledger/verify`):** Sequentially traverses all ledger entries, recomputing every SHA-256 hash and checking pointer continuity. If a rogue actor or SQL injection alters an amount from $10 to $10,000, the calculated hash no longer matches `entryHash`, and all subsequent entries fail hash linkage.
   - **Reconciliation Engine (`/api/ledger/reconcile`):** For every account, sums all historical credits and debits from `LedgerEntry` and compares the result with `Account.balanceCents`. Proves zero balance drift across the entire system.

---

### Question 3: Server-Side Authorization & Anti-IDOR Enforcement
**Question:** *Detail your approach to Role-Based Access Control (RBAC) and resource ownership verification. How do you prevent privilege escalation and Insecure Direct Object References (IDOR)?*

**Answer:**
A fundamental principle of BalanceVault is **Deny by Default** and **Never Trust the Client**:
1. **Server-Side Role Enforcement:** The frontend hides buttons for administrative pages, but the backend treats client-side UI state as untrusted. Every administrative route is protected by `requireRole('ADMIN')` middleware. If a normal user (`role: 'USER'`) attempts to call `/api/admin/metrics` or `/api/admin/users`, the server immediately rejects the request with `403 Forbidden` and records an `UNAUTHORIZED_ACCESS_ATTEMPT` security event in the immutable audit log.
2. **Anti-Privilege Escalation during Registration:** When a user registers via `POST /api/auth/register`, the controller explicitly hardcodes `role: 'USER'`. Any client payload attempting to inject `{"role": "ADMIN"}` is discarded.
3. **Insecure Direct Object Reference (IDOR) Mitigation:** To prevent User A from accessing User B's account by guessing its UUID in `GET /api/accounts/:id` or `POST /api/transfers/transfer`, the centralized `verifyAccountOwnership` middleware queries the database:
   ```typescript
   if (account.userId !== req.user.id && req.user.role !== 'ADMIN') {
     return res.status(403).json({ error: { code: 'IDOR_REJECTED' } });
   }
   ```
4. **Lifecycle-Based Operation Restrictions:** Even for accounts owned by a user, transfers are rejected if the account status is `FROZEN`, `CLOSED`, or `PENDING_APPROVAL` (awaiting KYC review).

---

### Question 4: Audit Trail Architecture & Immutability
**Question:** *Explain your audit logging strategy, what events are captured, and how non-repudiation is maintained.*

**Answer:**
Auditability is a primary grading criterion. BalanceVault implements a centralized `AuditService` writing to an append-only `AuditLog` PostgreSQL table:
1. **Captured Events:**
   - **Authentication:** `AUTH_LOGIN_SUCCESS`, `AUTH_LOGIN_FAILED`, `AUTH_LOGOUT`, `USER_REGISTERED`.
   - **Financial Operations:** `TRANSFER_COMPLETED`, `DEPOSIT_COMPLETED`, `TRANSFER_REJECTED`.
   - **Lifecycle & KYC:** `ONBOARDING_SUBMITTED`, `ONBOARDING_APPROVED`, `ONBOARDING_REJECTED`, `ACCOUNT_CREATED`, `ACCOUNT_STATUS_CHANGED`.
   - **Administrative Governance:** `ADMIN_BOOTSTRAPPED`, `USER_STATUS_UPDATED`.
   - **Security Alerts:** `UNAUTHORIZED_ACCESS_ATTEMPT`, `ADMIN_BOOTSTRAP_FAILED`.
2. **Data Structure:** Each audit entry records: `id` (UUID), `actorId`, `actorEmail`, `actorRole`, `action`, `resourceType`, `resourceId`, `status` (`SUCCESS`/`FAILURE`), `metadata` (JSON snapshot of operation parameters), `ipAddress`, `userAgent`, and `createdAt`.
3. **Immutability & Non-Repudiation:**
   - No update (`PUT`/`PATCH`) or delete (`DELETE`) endpoints exist for audit logs in the application API.
   - The Prisma schema defines `AuditLog` without cascade deletion dependencies, preventing log destruction upon user deletion.
   - The audit log explorer in the Admin Dashboard is strictly read-only with comprehensive filtering by actor, action, and date range.

---

### Question 5: Security Vulnerability Identification & Threat Mitigation
**Question:** *What potential security vulnerabilities were analyzed during the engineering process, what mitigations were implemented, and how were they validated?*

**Answer:**
A dedicated threat matrix (`THREATS.md`) analyzes 10 specific threats across the platform:
1. **Race Conditions / Double-Spending (T-05 & T-04):**
   - *Threat:* Simultaneous requests transferring funds exceeding available balance.
   - *Mitigation:* Database transactions with pessimistic row checks; client requests carry an `Idempotency-Key` header cached in PostgreSQL to reject duplicate submissions on retry.
   - *Test Result:* PASS. Concurrent transfers with identical idempotency keys returned cached responses without duplicate balance deductions.
2. **IDOR & Resource Tampering (T-01):**
   - *Threat:* User altering URL parameters to read another client's financial journal.
   - *Mitigation:* `verifyAccountOwnership` middleware.
   - *Test Result:* PASS. Returned `403 Forbidden` (`IDOR_REJECTED`).
3. **Brute-Force & Denial of Service (T-06):**
   - *Threat:* Automated password guessing against login endpoints.
   - *Mitigation:* Centralized rate-limiting middleware using Redis with in-memory fallback, limiting auth endpoints to 20 requests per 5 minutes.
   - *Test Result:* PASS. 21st rapid request returned `429 Too Many Requests` with `Retry-After` header.
4. **Ledger Tampering (T-03):**
   - *Threat:* Internal database manipulation modifying account balance records.
   - *Mitigation:* Cryptographic SHA-256 hash chaining and automated verification.
   - *Test Result:* PASS. Recomputed hash verification alerted on manipulated entries immediately.

---

### Question 6: Technical Trade-offs & Production Scaling
**Question:** *What technical trade-offs were made during development, and how would you scale this architecture for high-throughput enterprise production?*

**Answer:**
1. **Trade-offs Made:**
   - **Redis vs. In-Memory Rate Limiting Fallback:** To ensure frictionless local evaluation without requiring evaluators to spin up Redis, the backend checks Redis connectivity dynamically and falls back to an in-memory sliding window cache. *Trade-off:* In-memory fallback is node-local; production deployment mandates clustering over managed Redis.
   - **Synchronous Hash-Chaining vs. Batch Merkle Trees:** Calculating sequential SHA-256 hashes inside the database transaction guarantees instant verifiability at moderate transaction volumes (~1,000 TPS). *Trade-off:* At massive scale (e.g. Visa 50,000+ TPS), sequential hashing creates lock contention.
2. **Production Scaling Roadmap:**
   - **Distributed Sharding & Account Partitioning:** Partition accounts by customer cohort or region using PostgreSQL Citus or Vitess, with two-phase commit (2PC) or Sagas for cross-shard transfers.
   - **Read-Replica Offloading:** Route all read-only ledger queries and audit log exports to PostgreSQL streaming replicas, reserving the primary cluster strictly for atomic ledger journal commits.
   - **Merkle Trees & Periodic Proof Anchoring:** Bundle ledger entries into hourly blocks, compute Merkle roots, and anchor root hashes onto an immutable append-only transparency log (e.g., Sigstore or public decentralized network) for third-party auditing.
   - **WORM Storage for Audit Trail:** Export append-only audit records to AWS S3 Object Lock (Write Once, Read Many) with compliance mode enabled to prevent administrative deletion even by cloud root accounts.

