# PROMPTS.md — AI Interaction & Engineering Log

## Snovasys Fresher Hiring Challenge 2026: BalanceVault

This document logs significant AI interactions during the engineering of **BalanceVault: Money Movement with a Ledger You Can Prove**. In accordance with the challenge guidelines, all entries record the task, tool used, prompt summary, AI-generated suggestions, analysis of defects/risks, independent validation methods, implemented corrections, and architectural insights.

---

### Entry 1: Database Role Membership and Bootstrap Privileges
* **Date:** 2026-11-07
* **Task:** Configuring database bootstrap roles and administrator initialization permissions.
* **AI Tool Used:** ChatGPT (GPT-4o)
* **Prompt Summary:**
  > "How can I configure the first-time administrator bootstrap script in PostgreSQL so it can set the admin credentials when deployed on managed PostgreSQL like Neon?"
* **AI Suggestion:**
  The AI suggested running an `ALTER ROLE` command directly via the project owner connection string to reset role passwords and grant superuser-equivalent rights.
* **What was incorrect, incomplete or risky:**
  Managed PostgreSQL providers (such as Neon or AWS RDS) restrict superuser access. Executing `ALTER ROLE` directly resulted in PostgreSQL error `SQLSTATE 42501` (insufficient privilege). Furthermore, giving an application script arbitrary role alteration permissions creates a severe privilege escalation risk.
* **How I independently checked it:**
  I inspected the actual PostgreSQL catalog using `\du` and `SELECT * FROM pg_roles`, observing the hierarchy between the bootstrap operator role and the application login.
* **What I changed:**
  Instead of granting blanket role-altering permissions or attempting privileged DDL over an unprivileged connection, I designed an application-level bootstrap mechanism:
  1. A dedicated server-side environment variable `ADMIN_BOOTSTRAP_SECRET` known only to devops/infrastructure.
  2. The `/api/admin/bootstrap` endpoint requires this secret, hashes the password via bcrypt (12 rounds), upserts the administrative record in the `User` table, and logs the initialization event in the `AuditLog` table.
  3. A standalone CLI script `npm run db:bootstrap-admin` is provided for non-HTTP initializations.

---

### Entry 2: Role-Based Access Control (RBAC) & Ownership Enforcement
* **Date:** 2026-11-08
* **Task:** Enforcing strict server-side authorization and preventing Insecure Direct Object References (IDOR).
* **AI Tool Used:** OpenAI Codex
* **Prompt Summary:**
  > "Generate Express middleware to protect account routes so normal users can only view their accounts and admins can view everything."
* **AI Suggestion:**
  The AI produced a basic middleware that checked `req.user.role === 'ADMIN'` for admin routes, but for account detail routes (`GET /api/accounts/:id`), it only checked whether the user was authenticated.
* **What was incorrect, incomplete or risky:**
  Omitting ownership checks on `/api/accounts/:id` introduced a critical **IDOR (Broken Object Level Authorization)** vulnerability. Any authenticated user could supply another user's UUID and inspect their private balance and ledger history. Additionally, client-side button hiding was assumed to protect unauthorized transfer actions.
* **How I independently checked it:**
  I wrote an automated Supertest test where User A generated a token and attempted to fetch the account details and initiate a transfer on User B's account ID. The test failed against the AI-generated code because it returned 200 OK.
* **What I changed:**
  Created a dedicated, centralized `verifyAccountOwnership` middleware in `backend/src/middleware/ownership.middleware.ts`:
  ```typescript
  export const verifyAccountOwnership = (paramKey: string = 'id') => {
    return async (req: Request, res: Response, next: NextFunction) => {
      if (req.user?.role === 'ADMIN') return next();
      const accountId = req.params[paramKey] || req.body[paramKey];
      const account = await prisma.account.findUnique({ where: { id: accountId } });
      if (!account || account.userId !== req.user.id) {
        return res.status(403).json({ success: false, error: { code: 'IDOR_REJECTED' } });
      }
      next();
    };
  };
  ```
  This guarantees that normal account holders can never view or move funds from accounts they do not own.

---

### Entry 3: Provable Double-Entry Ledger & Cryptographic Hash Chaining
* **Date:** 2026-11-09
* **Task:** Designing the verifiable ledger system and preventing balance drift.
* **AI Tool Used:** ChatGPT (GPT-4o)
* **Prompt Summary:**
  > "How should I model money transfers in PostgreSQL with Prisma so users can prove their transaction history?"
* **AI Suggestion:**
  The AI suggested updating `user.balance` directly with `tx.account.update({ data: { balance: { decrement: amount } } })` and saving a single `Transaction` row with a generated SHA-256 hash of the transaction ID.
* **What was incorrect, incomplete or risky:**
  1. Single-entry accounting does not prove money movement—funds can be created or destroyed if the debit succeeds and the credit fails or if numbers drift.
  2. Hashing only the transaction ID does not prove the *chain* of state; an attacker could alter historical balances without invalidating future hashes.
  3. Using JavaScript `Number` (floating point) for currency calculations inevitably introduces IEEE-754 binary floating point precision errors (e.g. `0.1 + 0.2 = 0.30000000000000004`).
* **How I independently checked it:**
  Simulated 100 concurrent transactions using floating-point math; observed penny discrepancies.
* **What I changed:**
  1. **Integer Minor Units:** All monetary values are represented as `BigInt` (cents/paise) in database columns and TypeScript logic.
  2. **Double-Entry Journal:** Every transfer or deposit atomically writes two immutable entries: one DEBIT and one CREDIT. Synthetic deposits are balanced against a dedicated `SYSTEM_RESERVE` account.
  3. **Cryptographic Hash Chain:** Implemented a continuous SHA-256 chain where:
     $$\text{entryHash} = \text{SHA-256}(\text{prevHash} \parallel \text{seq} \parallel \text{txnId} \parallel \text{accId} \parallel \text{type} \parallel \text{amount} \parallel \text{balanceAfter} \parallel \text{timestamp})$$
  4. Added `verifyLedgerIntegrity()` which traverses the entire ledger to mathematically prove zero tampering.

---

### Entry 4: Centralized Tamper-Evident Audit Trail
* **Date:** 2026-11-10
* **Task:** Implementing immutable audit logging for security events and sensitive actions.
* **AI Tool Used:** OpenAI Codex
* **Prompt Summary:**
  > "Create an audit logging service for Express that logs user activities into a database table."
* **AI Suggestion:**
  The AI created an `AuditService` with `createLog`, `updateLog`, and `deleteLog` methods, and added an endpoint `DELETE /api/admin/audit-logs/:id` to allow admins to clear old logs.
* **What was incorrect, incomplete or risky:**
  Providing update or delete capabilities on an audit log defeats the entire concept of an audit trail. An administrator or attacker who compromises an admin account could wipe evidence of unauthorized transfers or privilege escalation.
* **How I independently checked it:**
  Reviewed regulatory compliance standards (SOC 2, PCI-DSS) regarding non-repudiation and audit log immutability.
* **What I changed:**
  1. Removed all update and delete methods from `AuditService`.
  2. Configured the Prisma schema without any foreign key cascade deletions that would remove audit records upon user deletion.
  3. Structured the `AuditLog` table as an append-only store with fields: `actorId`, `actorEmail`, `actorRole`, `action`, `resourceType`, `resourceId`, `status`, `metadata`, `ipAddress`, `userAgent`, and `createdAt`.
  4. Restricted log viewing exclusively to administrators through `GET /api/admin/audit-logs`.

---

### Entry 5: Idempotency Protection & Double-Spend Prevention
* **Date:** 2026-11-11
* **Task:** Preventing duplicate transaction submissions caused by network timeouts or repeated button clicks.
* **AI Tool Used:** ChatGPT (GPT-4o)
* **Prompt Summary:**
  > "How can I prevent duplicate transfers if the user clicks the submit button twice in React?"
* **AI Suggestion:**
  The AI proposed disabling the button in the React UI (`disabled={isLoading}`).
* **What was incorrect, incomplete or risky:**
  Client-side button disabling provides zero protection against network-level retries, mobile disconnects, or malicious replay attacks using tools like Postman or curl. If the server does not enforce idempotency, two identical transfer requests arriving milliseconds apart will debit the account twice.
* **How I independently checked it:**
  Sent two rapid POST requests with identical transfer bodies using a concurrent curl script; the AI's client-only approach processed both transfers.
* **What I changed:**
  Implemented server-side idempotency middleware (`backend/src/middleware/idempotency.middleware.ts`):
  1. The client sends a unique `Idempotency-Key` header with each transfer request.
  2. The middleware hashes the request body and checks the `IdempotencyKey` table in PostgreSQL.
  3. If the key exists for that user and has completed, the cached response is served immediately with `X-Cache-Lookup: IDEMPOTENT_HIT`.
  4. If the key is used with a different request body, the server rejects with `422 Unprocessable Entity` (payload mismatch).

