# Services — Project 1: Leave Management (Acme Textiles)

**Stage:** Inception — Application Design (Gate H)
**Date:** 2026-12-15
**Status:** Design artefact — awaiting the user's explicit approval
**Derived from:** `aidlc-docs/inception/requirements/srs.md` §1.2, §2, §5, §6 (and §2.2's logout row as amended on 2026-12-15 under the user's approved U-1 decision B); `aidlc-docs/inception/plans/application-design-plan.md` §5 (the transaction boundaries), §9 (the answers), §14 (the analysis); D-P1-01…D-P1-43.

---

## 1. What A Service Is Here

A **service** is the orchestration layer. It sequences domain rules, owns a transaction boundary, and turns a domain outcome into a result the boundary can shape.

**What a service does not do.** It does not compute a rule that more than one caller needs. If two services need the same arithmetic, that arithmetic lives in `domain/`, and the services call it. This is the single rule that keeps the dependency model acyclic and the business rules testable away from the database (NFR-15).

**Three kinds of service.**

| Kind | How many | What it does |
|------|----------|--------------|
| **Query service** | 6 | Reads, shapes, pages. No transaction, no write. |
| **Command service** | 4 | The multi-step transactions. Owns a transaction boundary. |
| **Integration service** | 1 | The letter — reads, renders, returns bytes. |

---

## 2. The Service Inventory

| # | Service | Component | Kind | Method | Endpoints |
|---|---------|-----------|------|--------|-----------|
| S-1 | `AuthService` | C-1 | Query (with a write — the token issue) | `signIn`, `logout` | 2 |
| S-2 | `LeaveTypesService` | C-3 | Query | `list` | 1 |
| S-3 | `EmployeeRequestsService` | C-4 | Query + Command | `listOwn`, `getOwn`, `preview`, `submit`, `cancel` | 5 |
| S-4 | `EmployeeBalancesService` | C-5 | Query | `listOwn` | 1 |
| S-5 | `ManagerService` | C-6 | Query + Command | `listTeam`, `getTeamRequest`, `approve`, `reject` | 4 |
| S-6 | `HrService` | C-7 | Query | `listAllRequests`, `listAllBalances`, `getAnyRequest` | 3 |
| S-7 | `LettersService` | C-8 | Integration | `getLetter` | 1 |

**Seven services, seventeen endpoints.** No endpoint is served by two services, and no service method serves two endpoints.

**The logout adds no service.** `AuthService` already owned the credential; the logout is the second operation on the same credential, so it belongs to the same service. The service count is unchanged at seven, and the method count went from 13 to 14.

---

## 3. The Service Layer's Three Jobs

### 3.1 Job one — sequence the domain rules

A service is the **only** place where domain rules appear in a sequence. A domain rule is asked one question at a time and answers it.

**The submission sequence** (S-3.submit):

```
1. validate the draft                      → 422 on a bad field
2. count the working days                  → domain/working-days
3. split by year                           → domain/working-days
4. read the employee's existing requests   → repository
5. assert no overlap                       → domain/overlap-rules   → 409
6. read the balances for the affected years→ repository
7. assert sufficient per year              → domain/balance-rules    → 409
8. insert the request                      → repository
9. insert the year-split rows              → repository
   ── commit ──
```

Step 5 and step 7 are the two refusals. **The request is created only if both pass.**

### 3.2 Job two — own the transaction boundary

There are exactly **three** transactions in the system. §5 sets out each one.

### 3.3 Job three — enforce the object-level check at the point of use

The route guard (C-2) checks the actor's access to a record at the route boundary. The service **re-checks it immediately before the write**. This is the user's **Q1 answer — "Both"**.

**Why the service's check is not redundant.** The guard reads the record; the service writes it. Between the two there is a read and a write, and the write is the one that matters. A service that trusted the guard's earlier verdict would be trusting a decision made before the record was loaded for the purpose of changing it. The re-check is one comparison, and it is what makes "the service enforces object-level ownership/access" true rather than merely intended.

---

## 4. The Service Contracts

### 4.1 `AuthService` — C-1

#### `signIn(credentials) → SignInResult`

| | |
|---|---|
| **Endpoint** | `POST /api/auth/login` |
| **Method** | `signIn(credentials) → SignInResult` |
| **Reads** | `UserRepository.findByEmail` |
| **Calls** | — (no domain rule; the credential check is a repository-backed comparison) |
| **Transaction** | None |
| **Raises** | `UnauthenticatedError` (401) — bad credentials, or an inactive account (SRS §2.2, D-P1-41) |

**The inactive-account block is here, and it is a 401.** D-P1-41 (OD-2 part 1): an inactive account blocks every new login. It is a 401 rather than a 403 because it is a credential failure, not a role failure — the caller's credentials do not open this door.

**The token issue and the cookie set happen here.** The API sets the HttpOnly cookie; the browser stores it. The web part never sees the token in JavaScript (Q8).

#### `logout() → void`

| | |
|---|---|
| **Endpoint** | `POST /api/auth/logout` |
| **Method** | `logout() → void` — the controller answers **204** |
| **Reads** | — **none** |
| **Calls** | — (no domain rule; there is no rule to evaluate) |
| **Writes** | — **none** |
| **Transaction** | **None** — see §5.4 |
| **Raises** | `UnauthenticatedError` (401) — when no valid credential is presented |

**What it does.** The guard authenticates the request; the service instructs the browser to drop the credential it is holding. That instruction is a `Set-Cookie` response header carrying the **same cookie name, domain and path** as the sign-in cookie, with `Max-Age=0` and a past `Expires`.

**What it deliberately does not do.** It does not revoke the token, does not consult a session table, denylist or revocation list, does not issue or refresh a token, and does not read or write a single row. **A JWT that was captured before the logout remains valid until its own expiry.** This is the user's approved U-1 decision B, and it is a deliberate trade-off: the logout shortens the browser's hold on the credential, and it does not shorten the credential's life for anyone who already has a copy of it.

**It does not change the inactive-account contract.** D-P1-41 and D-P1-42 stand exactly as approved: an inactive account blocks every *new* login, an already-issued token stays effective until its normal expiry, and leave actions and read access continue to behave as they did. Logging out neither extends nor shortens that window — the logout never had a token to revoke in the first place.

**It is idempotent.** Calling it twice, or with no cookie present, changes nothing and returns the same 204. There is no state to make inconsistent.

**It is consistent with the JWT design.** The design's bound on a credential is its `exp` claim — that is what "until its normal expiry" means. The logout cannot and does not change `exp`; it only removes the browser's copy.

### 4.2 `LeaveTypesService` — C-3

| | |
|---|---|
| **Endpoint** | `GET /api/leave-types` |
| **Method** | `list(actor) → LeaveType[]` |
| **Reads** | `LeaveTypeRepository.listAll` |
| **Calls** | — |
| **Transaction** | None |
| **Raises** | — |

**Exactly three rows** (SR-11). There is no write path.

### 4.3 `EmployeeRequestsService` — C-4

#### `listOwn(actor, query) → PagedResult<LeaveRequestSummary>`

| | |
|---|---|
| **Endpoint** | `GET /api/leave-requests` |
| **Reads** | `LeaveRequestRepository.listByEmployee` |
| **Calls** | — |
| **Transaction** | None |
| **Raises** | — |

**The actor's id is the only filter.** The query carries a status and a year, never an employee id.

#### `getOwn(actor, requestId) → LeaveRequestDetail`

| | |
|---|---|
| **Endpoint** | `GET /api/leave-requests/:id` |
| **Reads** | `LeaveRequestRepository.findById`, `LeaveRequestYearSplitRepository.listByRequest` |
| **Calls** | `IdentityService.assertOwns` (the service-level ownership check — Q1) |
| **Transaction** | None |
| **Raises** | `NotFoundError` (404) |

#### `preview(actor, draft) → LeaveRequestPreview`

| | |
|---|---|
| **Endpoint** | `POST /api/leave-requests/preview` |
| **Reads** | `LeaveRequestRepository.listByEmployee`, `LeaveBalanceRepository.find` |
| **Calls** | `WorkingDayEngine.count`, `WorkingDayEngine.splitByYear`, `BalanceEngine.remaining`, `BalanceEngine.project` |
| **Transaction** | **None — read-only** |
| **Raises** | `ValidationError` (422) — the end date precedes the start date (SRS §3.3) |

**The preview creates nothing.** No request, no split row, no balance write, and no transaction. SRS §2.3 says so, and D-P1-15's "no stored artefact" principle is the same idea.

**The preview does not refuse.** It reports the working days, the year split and the balance figures. It does not raise the overlap conflict and does not raise the insufficient-balance conflict. A refusal inside the preview would make the preview a second submission path — and the user's **Q4 answer** explicitly keeps the preview and the submission as **separate workflows** sharing one calculation function.

**The figures come from the same functions the submission uses.** That, and not any agreement between two implementations, is what satisfies SRS §2.3's *"the count is computed by one rule wherever it is displayed"*.

#### `submit(actor, draft) → LeaveRequestDetail`

| | |
|---|---|
| **Endpoint** | `POST /api/leave-requests` |
| **Reads** | `LeaveRequestRepository.listByEmployee`, `LeaveBalanceRepository.find` |
| **Calls** | `WorkingDayEngine.count`, `WorkingDayEngine.splitByYear`, `OverlapEngine.assertNoOverlap`, `BalanceEngine.assertSufficient` |
| **Writes** | `LeaveRequestRepository.insert`, `LeaveRequestYearSplitRepository.insertMany` |
| **Transaction** | **T-1** |
| **Raises** | `ValidationError` (422); `ConflictError` (409) — overlap or insufficient balance |

**No balance row is written.** Nothing is reserved at submission (SR-03) — the balance is only touched when a decision approves the request.

#### `cancel(actor, requestId) → LeaveRequestDetail`

| | |
|---|---|
| **Endpoint** | `POST /api/leave-requests/:id/cancel` |
| **Reads** | `LeaveRequestRepository.findById` |
| **Calls** | `IdentityService.assertOwns`, `RequestLifecycle.assertCancellable` |
| **Writes** | `LeaveRequestRepository.updateStatus` |
| **Transaction** | **T-3** |
| **Raises** | `NotFoundError` (404); `ConflictError` (409) |

**No balance row is written** (SR-03). The record is retained — cancellation is a status change, not a deletion.

### 4.4 `EmployeeBalancesService` — C-5

#### `listOwn(actor, query) → PagedResult<LeaveBalanceView>`

| | |
|---|---|
| **Endpoint** | `GET /api/balances` |
| **Reads** | `LeaveBalanceRepository.listByEmployee` |
| **Calls** | `BalanceEngine.remaining` |
| **Transaction** | None |
| **Raises** | — |

**`remainingDays` comes from the balance engine**, so the figure the employee sees is produced by the same rule the sufficiency test uses.

### 4.5 `ManagerService` — C-6

#### `listTeam(actor, query) → PagedResult<TeamRequestSummary>`

| | |
|---|---|
| **Endpoint** | `GET /api/manager/leave-requests` |
| **Reads** | `IdentityService.resolveTeam`, `LeaveRequestRepository.listByTeam` |
| **Calls** | `RequestLifecycle` — none (the status is data here, not a decision) |
| **Transaction** | None |
| **Raises** | `ForbiddenRoleError` (403) — the actor is not a manager |

**Pending first.** The ordering is part of the endpoint's contract (SRS §2.5, FR-11).

**The team is resolved once and then used as the filter.** `resolveTeam` returns the direct reports' ids and the directly subordinate managers' ids; the repository filters on that set. The subordinate managers' own teams are **not** traversed — the user's **Q2 answer**.

#### `getTeamRequest(actor, requestId) → TeamRequestDetail`

| | |
|---|---|
| **Endpoint** | `GET /api/manager/leave-requests/:id` |
| **Reads** | `IdentityService.resolveTeam`, `LeaveRequestRepository.findById`, `LeaveRequestYearSplitRepository.listByRequest`, `LeaveBalanceRepository.find` |
| **Calls** | `BalanceEngine.project` |
| **Transaction** | None |
| **Raises** | `NotFoundError` (404) — not in this manager's team, or does not exist |

**The current and projected balances come from `BalanceEngine.project`** — the user's **Q6 answer**. The service passes the request's year splits and the current balance snapshot; the engine returns both figures per affected year.

#### `approve(actor, requestId, decision) → TeamRequestDetail`

| | |
|---|---|
| **Endpoint** | `POST /api/manager/leave-requests/:id/approve` |
| **Reads** | `LeaveRequestRepository.findById`, `LeaveRequestYearSplitRepository.listByRequest`, `LeaveRequestRepository.listByEmployee`, `LeaveBalanceRepository.findForUpdate` |
| **Calls** | `RequestLifecycle.assertPending`, `RequestLifecycle.assertDecidableBy`, `OverlapEngine.assertNoOverlap`, `BalanceEngine.assertSufficient`, `RequestLifecycle.assertDecidedFields` |
| **Writes** | `LeaveRequestRepository.updateDecision`, `LeaveBalanceRepository.incrementUsedDays` |
| **Transaction** | **T-2** |
| **Raises** | `NotFoundError` (404); `ConflictError` (409) — already decided, self-approval, overlap at approval, insufficient balance |

**The full sequence is in §5.2.** The order is fixed by the user's **Q5 answer**.

#### `reject(actor, requestId, decision) → TeamRequestDetail`

| | |
|---|---|
| **Endpoint** | `POST /api/manager/leave-requests/:id/reject` |
| **Reads** | `LeaveRequestRepository.findById` |
| **Calls** | `RequestLifecycle.assertPending`, `RequestLifecycle.assertDecidableBy`, `RequestLifecycle.assertDecidedFields` |
| **Writes** | `LeaveRequestRepository.updateDecision` |
| **Transaction** | None — one row write |
| **Raises** | `NotFoundError` (404); `ConflictError` (409); `ValidationError` (422) — the comment is missing (SR-10, INV-6) |

**A rejection touches no balance.** Nothing was reserved at submission, so there is nothing to release.

**The comment is required** and its absence is a **422**, not a 409.

### 4.6 `HrService` — C-7

| | |
|---|---|
| **Endpoints** | `GET /api/hr/leave-requests`, `GET /api/hr/balances`, `GET /api/hr/leave-requests/:id` |
| **Methods** | `listAllRequests`, `listAllBalances`, `getAnyRequest` |
| **Reads** | `LeaveRequestRepository.listAll`, `LeaveBalanceRepository.listAll`, `LeaveRequestRepository.findById`, `LeaveRequestYearSplitRepository.listByRequest` |
| **Calls** | `BalanceEngine.remaining` |
| **Transaction** | None |
| **Raises** | `ForbiddenRoleError` (403) — the actor is not an HR officer; `NotFoundError` (404) |

**Every method is a read.** There is no `HrService.approve` and no `HrService.reject` — D-P1-39 grants HR no approval authority.

### 4.7 `LettersService` — C-8

#### `getLetter(actor, requestId, options) → LetterPdf`

| | |
|---|---|
| **Endpoint** | `GET /api/leave-requests/:id/letter` |
| **Reads** | `LeaveRequestRepository.findById`, `LeaveBalanceRepository.find`, `LeaveTemplateRepository.findForType`, `LeaveTemplateRepository.findGeneric` |
| **Calls** | `LetterRules.defineFields`, `LetterRules.resolveTemplate`, `LetterRules.substitute`, `LetterRenderer.render` |
| **Transaction** | None — read-only, and no PDF is stored (D-P1-15) |
| **Raises** | `NotFoundError` (404) — the request does not exist, is not approved, or the caller may not see it |

**The sequence.** The request is loaded and the access checked; the seven fields are defined; the template is resolved — the type's template for the locale, or the **generic** template for that locale; the fields are substituted; the result is checked for an unresolved placeholder; the PDF is rendered in-process and returned.

**The letter's visibility does not widen for an inactive account.** D-P1-42 keeps the visibility unchanged and the letters owner-only. An employee whose account is deactivated, and whose already-issued token is still effective, can still read their own letter — and no one else's.

### 6.4 The sign-out flow

```
web (W-1, the sign-out control)
   │  POST /api/auth/logout
   ▼
C-2 AuthGuard.canActivate            ← the token is verified; 401 if absent or invalid
   ▼
C-1 AuthController.logout
   ▼
S-1 AuthService.logout
   └── the clearing cookie is emitted
   ▼
Set-Cookie: <CookieName>=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT;
            Path=/api; HttpOnly; Secure; SameSite=Strict
   ▼  204 No Content
Browser drops the cookie
```

**No database is touched on this path.** The flow has no repository call, no domain rule and no transaction. It is the shortest path in the system.

**What "the browser drops the cookie" means, precisely.** A browser identifies a cookie by the triple **(name, domain, path)**. The clearing `Set-Cookie` repeats all three from the sign-in cookie, so the browser recognises it as *the same cookie* and replaces it with an expired one — it does not create a second, differently-scoped cookie while leaving the original in place.

**`HttpOnly` does not prevent the clearing.** `HttpOnly` stops *script* from reading the cookie. It says nothing about the server's ability to instruct the browser to delete it, because the `Set-Cookie` header is processed by the browser's cookie store regardless of the attribute. The attribute is repeated on the clearing cookie so that the deletion is not blocked by any client-side rule.

**The token itself is untouched.** A JWT copied out of the browser before the logout continues to authenticate requests until its `exp`. The logout's guarantee is exactly this: *the browser no longer holds the credential.*

---

## 5. The Three Transactions

There are exactly **three** places where more than one row changes. Each is one transaction.

### 5.1 T-1 — Submission

| | |
|---|---|
| **Service** | `EmployeeRequestsService.submit` |
| **Endpoint** | `POST /api/leave-requests` |
| **Source** | SRS §1.2's reason 1; SR-01, SR-03, SR-04, SR-05, SR-07 |

**Encloses.** The overlap test, the per-year balance sufficiency test, the request insert, and the split-row inserts.

**Guarantees.**

| # | Guarantee |
|---|-----------|
| 1 | The request is created **only** if both refusals pass |
| 2 | **No balance row is touched** — nothing is reserved (SR-03) |
| 3 | The split rows and the request land together — the request never exists without its splits (INV-1) |

**The order.** The two refusals run *before* the first write, so a refused submission writes nothing at all — not even a row to roll back.

### 5.2 T-2 — Approval

| | |
|---|---|
| **Service** | `ManagerService.approve` |
| **Endpoint** | `POST /api/manager/leave-requests/:id/approve` |
| **Source** | SRS §1.2's reason 1; SR-03, SR-04, SR-07, SR-09; INV-3, INV-5, INV-7, INV-8; D-P1-17, D-P1-40 |

**Encloses.** The pending check, the self-approval check, the overlap re-check, the per-year sufficiency re-check, the status and decider write, and the `used_days` increments.

**The order — fixed by the user's Q5 answer.**

| Order | Step | Rule | On refusal |
|-------|------|------|------------|
| 1 | The pending check | SRS §2.4, INV-7 | 409 |
| 2 | The self-approval check | INV-5 | 409 |
| 3 | **Lock the balance rows for the affected years** (`for update`) | — | — |
| 4 | **Read the latest balance** for those years | — | — |
| 5 | The per-year sufficiency validation | SR-04, SR-05, INV-3 | 409 |
| 6 | The overlap re-check | SR-07 | 409 |
| 7 | The status, decider and timestamp write | INV-7 | — |
| 8 | The `used_days` increments | INV-3, INV-8 | — |
| 9 | Commit | INV-3 | — |

**Guarantees.**

| # | Guarantee |
|---|-----------|
| 1 | The balance never goes below zero, even under concurrent approvals (INV-3) |
| 2 | The check-and-deduct is **one** atomic operation, not two racing reads |
| 3 | The request's decided fields and its balance deduction land together |

**Why the lock comes before the read.** This is the whole point of T-2. If the balance were read first and locked second, another transaction could change the balance in between, and the check would have been made against a value that no longer held. Locking first means the read at step 4 **cannot** return a value another transaction has already changed.

**Why there is no pre-check outside the transaction.** The user's Q5 answer rules it out, and it is the right ruling: a pre-check outside the transaction is exactly the window in which a stale balance passes the check and is then applied. With the checks inside, the check and the deduction see the same data.

**The two refusals inside the transaction.** The sufficiency refusal is **409** (D-P1-40, SR-04) — the same code the submission's refusal uses. The overlap re-check is **409** (SR-07).

### 5.3 T-3 — Cancellation

| | |
|---|---|
| **Service** | `EmployeeRequestsService.cancel` |
| **Endpoint** | `POST /api/leave-requests/:id/cancel` |
| **Source** | SR-03, SR-08, SR-12 |

**Encloses.** The pending check and the status write.

**Guarantees.** The status becomes `CANCELLED`, the record is **retained**, and **no balance row is touched** (SR-03). Because nothing was reserved at submission, there is nothing to release.

### 5.4 What is not a transaction

| Operation | Why it is not a transaction |
|-----------|------------------------------|
| **Rejection** | One row write. Nothing else changes, so there is nothing to make atomic |
| **The preview** | Read-only — it creates nothing (SRS §2.3) |
| **Letter generation** | Read-only, and no PDF is stored (D-P1-15) |
| **Logout** | It writes nothing — no session row, no revocation row, no audit row. There is no state to make atomic |
| **Every query service method** | Reads only |

**The rule behind the list.** A transaction exists where two or more rows must change together, or where a read must be protected against a concurrent write. Nothing else needs one.

---

## 6. The Service Interactions

### 6.1 The submission flow

```
web (W-2 apply form)
   │  POST /api/leave-requests/preview          ← UX-01: as soon as both dates are picked
   ▼
C-4 EmployeeRequestsController.preview
   ▼
S-3 EmployeeRequestsService.preview
   ├── C-9 WorkingDayEngine.count            ← domain, pure
   ├── C-9 WorkingDayEngine.splitByYear      ← domain, pure
   ├── C-14 LeaveBalanceRepository.find
   └── C-10 BalanceEngine.project            ← domain, pure
   ▼  { workingDays, yearSplits, balances }
web renders it — no client-side counting

   │  POST /api/leave-requests                 ← the user submits
   ▼
C-4 EmployeeRequestsController.submit
   ▼
S-3 EmployeeRequestsService.submit            ┌─ T-1 begins
   ├── C-9 WorkingDayEngine.count            │  (the same function)
   ├── C-9 WorkingDayEngine.splitByYear      │
   ├── C-14 LeaveRequestRepository.listByEmployee
   ├── C-11 OverlapEngine.assertNoOverlap    │  → 409
   ├── C-14 LeaveBalanceRepository.find
   ├── C-10 BalanceEngine.assertSufficient   │  → 409
   ├── C-14 LeaveRequestRepository.insert     │
   └── C-14 LeaveRequestYearSplitRepository.insertMany
                                             └─ T-1 commits
```

**The two paths share the calculation and nothing else.** The preview has no transaction and creates nothing; the submission has a transaction and creates two things. The *numbers* are identical because they come from the same functions.

### 6.2 The approval flow

```
web (W-3 decision view)
   │  GET /api/manager/leave-requests/:id
   ▼
C-6 ManagerDecisionController.getTeamRequest
   ▼
S-5 ManagerService.getTeamRequest
   ├── C-2 IdentityService.resolveTeam        ← the one-level-deep team (Q2)
   ├── C-14 LeaveRequestRepository.findById
   ├── C-14 LeaveRequestYearSplitRepository.listByRequest
   ├── C-14 LeaveBalanceRepository.find
   └── C-10 BalanceEngine.project             ← current + projected, per year (Q6)
   ▼  { request, balances: [{ year, current, projected }] }
web renders the figures — no client-side projection

   │  POST /api/manager/leave-requests/:id/approve
   ▼
C-6 ManagerDecisionController.approve
   ▼
S-5 ManagerService.approve                    ┌─ T-2 begins
   ├── C-12 RequestLifecycle.assertPending    │  → 409
   ├── C-12 RequestLifecycle.assertDecidableBy│  → 409
   ├── C-14 LeaveBalanceRepository.findForUpdate  ← LOCK
   ├── C-14 LeaveBalanceRepository.find       │  ← the latest balance
   ├── C-10 BalanceEngine.assertSufficient   │  → 409
   ├── C-11 OverlapEngine.assertNoOverlap    │  → 409
   ├── C-12 RequestLifecycle.assertDecidedFields
   ├── C-14 LeaveRequestRepository.updateDecision
   └── C-14 LeaveBalanceRepository.incrementUsedDays
                                             └─ T-2 commits
```

**The lock, the read, the validation and the deduction are all inside the one transaction** — the user's Q5 answer.

### 6.3 The letter flow

```
web (W-2 letter download)
   │  GET /api/leave-requests/:id/letter?locale=bn
   ▼
C-8 LetterController.getLetter
   ▼
S-7 LettersService.getLetter
   ├── C-14 LeaveRequestRepository.findById
   ├── access check — owner, or the manager's team
   ├── C-13 LetterRules.defineFields          → the seven fields
   ├── C-13 LetterRules.resolveTemplate       → the type's template, or the generic one
   ├── C-13 LetterRules.substitute            → no unresolved placeholder may remain
   └── C-13 LetterRenderer.render             → in-process PDF bytes (Q7)
   ▼  application/pdf
```

**Nothing is stored.** The bytes are returned and discarded.

---

## 7. The Orchestration Patterns

### 7.1 The guard-then-service pattern (the user's Q1 answer)

```
Controller
   │
   ├── C-2 RoleGuard.canActivate        → 401 or 403
   ├── C-2 OwnershipGuard.resolveOwner  → 404
   │
   ▼
Service
   │
   ├── C-2 IdentityService.assertOwns   → 404    ← the re-check
   │
   ▼
Domain rule  →  typed error  →  boundary maps it  →  401/403/404/409/422
```

**The guard protects the boundary; the service protects the write.** The two are the same rule at two moments.

### 7.2 The pure-domain-call pattern

```
Service
   │
   ├── C-9 WorkingDayEngine.count(start, end)           → number
   ├── C-9 WorkingDayEngine.splitByYear(start, end)     → YearSplit[]
   ├── C-10 BalanceEngine.remaining(opening, used)      → number
   ├── C-10 BalanceEngine.assertSufficient(splits, bal) → void
   ├── C-10 BalanceEngine.project(splits, bal)          → BalanceProjection[]
   ├── C-11 OverlapEngine.assertNoOverlap(range, list)  → void
   ├── C-12 RequestLifecycle.assertPending(status)      → void
   └── C-13 LetterRules.substitute(template, fields)    → string
```

**Plain values in, plain values out.** No repository, no framework, no database handle. **This is what makes the NFR-15 unit tests possible** — they call these functions directly, away from the database and the network.

### 7.3 The transaction pattern

```
Service method
   │
   ├── BEGIN
   │    ├── the checks
   │    ├── the writes
   │    └── COMMIT        ← or ROLLBACK, with nothing left behind
```

**Three methods use it:** `submit`, `approve`, `cancel`.

**The transaction is owned by the service, never by the repository.** A repository method runs inside the caller's transaction; it does not open one. This is what makes the multi-row operations atomic and the single-row operations simple.

---

## 8. The Service Rules

Every executable rule and invariant is owned by a named service or a named domain component. The full table is in `components.md` §7; this is the service's share of it.

**The identifiers are the SRS's own**, exactly as in `components.md` §7. The third block carries the design constraints that the SRS states as an endpoint, field or entity fact rather than as an `SR` or an `INV`.

### 8.1 The twenty SRS rules — the service's share

| Rule | Owner service | Enforced in |
|------|---------------|-------------|
| SR-01 | `WorkingDayEngine` (C-9) | `count` — the same function the preview, the submission, the decision view and the letter call |
| SR-02 | `LeaveBalanceRepository` (C-14) | `find(employeeId, leaveTypeId, leaveYear)` — the per-year balance row |
| SR-03 | `EmployeeRequestsService` + `ManagerService` | `submit` — T-1 touches no balance; `cancel` — T-3 touches no balance; `approve` — T-2's `incrementUsedDays` is the only movement |
| SR-04 | `BalanceEngine` (C-10) | `assertSufficient`, called by `submit` and by `approve` |
| SR-05 | `WorkingDayEngine` (C-9) + `BalanceEngine` (C-10) | `splitByYear`; `assertSufficient` — per year, not on a total |
| SR-06 | `LeaveBalanceRepository` (C-14) | No insert accessor — the opening rows are seed-written |
| SR-07 | `OverlapEngine` (C-11) | `assertNoOverlap`, called by `submit` and re-checked by `approve` |
| SR-08 | `RequestLifecycle` (C-12) + `IdentityService` (C-2) | `assertCancellable`, behind `assertOwns` |
| SR-09 | `IdentityService` (C-2) + `RequestLifecycle` (C-12) | `resolveTeam`; `assertDecidableBy` |
| SR-10 | `ManagerService` | `reject` — the required comment, **422** when missing |
| SR-11 | `LeaveTypesService` | `list` — exactly three rows |
| SR-12 | `EmployeeRequestsService` + `LeaveRequestRepository` (C-14) | `cancel` writes a status, not a deletion; the repository exposes no delete accessor |
| SR-13 | `RequestLifecycle` (C-12) + `LeaveRequestRepository` (C-14) | `assertDecidedFields`; `updateDecision` |
| SR-14 | `IdentityService` (C-2) | The guard and `assertOwns` |
| SR-15 | `AuthService` + `IdentityService` (C-2) | `signIn` issues the stored role; the role guard. No service sets a role |
| SR-16 | `HrService` | No write method exists; `LettersService` answers 404 for the HR role |
| SR-17 | `UserRepository` (C-14) + `IdentityService` (C-2) | `findDirectReports`, `findSubordinateManagers`, `findLineManager`; `resolveTeam` |
| SR-18 | `LetterRules` (C-13) | `defineFields`, `substitute` — the substitute throws on a surviving placeholder |
| SR-19 | `LettersService` | `getLetter` — rendered per request; nothing is stored |
| SR-20 | `LeaveTypesService` + `LetterRules` (C-13) | `list` returns `name_bn`; the `en` / `bn` template set |

### 8.2 The eleven SRS invariants — the service's share

| Invariant | Owner service | Enforced in |
|-----------|---------------|-------------|
| INV-1 | `WorkingDayEngine` + `EmployeeRequestsService` | `splitByYear` + the split-row insert |
| INV-2 | `BalanceEngine` + `LeaveBalanceRepository` | the per-year balance read inside T-1 and T-2 |
| INV-3 | `BalanceEngine` + `ManagerService` | `assertSufficient` + the T-2 lock and deduction |
| INV-4 | `OverlapEngine` | `assertNoOverlap` |
| INV-5 | `RequestLifecycle` + `ManagerService` | `assertDecidableBy` |
| INV-5a | `UserRepository` | The write path |
| INV-6 | `RequestLifecycle` | `assertDecidedFields` |
| INV-7 | `RequestLifecycle` | `assertDecidedFields` |
| INV-8 | `ManagerService` + `LeaveBalanceRepository` | `incrementUsedDays` — inside T-2 and nowhere else |
| INV-9 | `EmployeeRequestsService` + `LeaveRequestRepository` | `cancel` writes a status; no delete accessor exists |
| INV-10 | `LetterRules` | `substitute` — no unresolved placeholder; `defineFields` draws only from the retained request |

### 8.3 The design constraints that are SRS field or entity facts — the service's share

| SRS reference | Owner service | Enforced in |
|---------------|---------------|-------------|
| SRS §2.1 | `EmployeeRequestsService` | `listOwn` — the paged query |
| SRS §2.2 | `AuthService` | `signIn` — the credential check |
| SRS §2.2 | `AuthService` | `signIn` — the inactive-account block, **401** (D-P1-41) |
| SRS §2.2 | `AuthService` | `logout` — the clearing cookie; **204**; **401** with no valid credential |
| SRS §2.3 | `EmployeeRequestsService` | `submit` — the draft validation |
| SRS §2.3 | `RequestLifecycle` (C-12) | `assertCancellable` — **409** once a decision exists |
| SRS §2.4 | `RequestLifecycle` (C-12) | `assertPending`, in `approve` and in the rejection path |
| SRS §3.3 | `WorkingDayEngine` (C-9) | `count` — the end date must not precede the start date |
| SRS §3.3 | `WorkingDayEngine` (C-9) | `count` — the working days are never negative |
| SRS §3.3 | `RequestLifecycle` (C-12) | the four statuses |
| SRS §3.4, SRS §3.5 | `WorkingDayEngine` (C-9) | `splitByYear` produces the calendar year; the ERD carries both columns |
| SRS §3.5 | `LeaveRequestYearSplitRepository` (C-14) | The unique constraint |
| SRS §3.7 | `AuthService` | `logout` writes nothing — no session table, no denylist, no revocation store

---

## 9. The Invariants On The Transactions

| Transaction | Invariants it protects |
|-------------|------------------------|
| **T-1** | INV-1 (the splits sum to the request's days), INV-2 (a balance row exists for each leave type and each year the request touches). And by *not* touching a balance, it also upholds SR-03 |
| **T-2** | INV-3 (the balance never goes below zero), INV-5 (no self-approval), INV-7 (the decided fields), INV-8 (`used_days` moves only here), and the re-checks of SR-04 and SR-07 |
| **T-3** | SR-08 (only a pending request may be cancelled), and by *not* touching a balance, it upholds SR-03 |

**INV-3 is the one that needs the transaction.** The deduction and the check must see the same numbers. That is why the balance rows are locked inside T-2 rather than read outside it.

---

## 10. What The Service Layer Does Not Do

| Not done | Why |
|----------|-----|
| No business rule that more than one caller needs | It would live in `domain/` |
| No arithmetic in a controller | The controller shapes a response and chooses a status code |
| No database access outside the repositories | The persistence surface is six repositories |
| No HTTP concept below the boundary | A domain rule throws a typed error; it never throws a status |
| No transaction outside the three | A fourth would mean a fourth multi-row change, and there are none |
| No eighteenth endpoint | The SRS fixes seventeen |
| **No logout, refresh or CSRF endpoint** | The logout **now exists** as `POST /api/auth/logout`. There is still no refresh endpoint and no CSRF-token endpoint — see `components.md` §6 |
| No server-side token revocation | The user's approved U-1 decision B — a captured JWT stays valid until its expiry |
| No session table, token denylist or refresh-token mechanism | The user's approved U-1 decision B; SRS §3.7 still lists the session/token table as not modelled |
| No write path for the HR role | D-P1-39 grants HR no approval authority |
| No client-side working-day rule | The user's Q10 answer — the browser displays, the server calculates |

---

**End of `services.md`.** The dependency matrix and the data flows are in `component-dependency.md`; the consolidation and the two diagrams are in `application-design.md`.
