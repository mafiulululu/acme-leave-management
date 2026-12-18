# Component Methods — Project 1: Leave Management (Acme Textiles)

**Stage:** Inception — Application Design (Gate H)
**Date:** 2026-12-15
**Status:** Design artefact — awaiting the user's explicit approval
**Derived from:** `aidlc-docs/inception/requirements/srs.md` §2–§6, `aidlc-docs/inception/plans/application-design-plan.md` §4 (the conventions), §9 (the answers), §14 (the analysis), and D-P1-01…D-P1-43.

---

## 0. The Scope Of This Document

This document gives the **signatures**: the method name, its inputs, its output, and the rules it enforces.

**It does not give the branches inside the rules.** `application-design.md`'s Purpose states: *"Detailed business logic design happens later in Functional Design (per-unit, CONSTRUCTION phase)."* So a method below says *what* it checks and *which rule* it enforces — not the decision tree that decides how.

**It does not give the wire payloads.** SRS §2 fixes the API *surface* — the paths, the access, the status codes and the constraints. The request and response bodies follow in Functional Design.

**It does not give the types in full.** The signatures below use descriptive type names. The concrete type declarations belong to Functional Design; what is fixed *here* is the *shape* of each signature and what flows through it, so that all five artefacts agree.

---

## 1. The Conventions

These are fixed once, in the plan's §4, and every signature below obeys them.

| # | Convention | Rule |
|---|------------|------|
| 1 | **Return type** | Every method returns a plain result object or a domain value. **No method returns a database row directly to a controller** — the row shape is a persistence concern, and the SRS fixes the *fields*, not the wire shape |
| 2 | **Errors** | A method **throws a typed domain error** for a refusal. The controller maps it to a status code. The status code is **never** chosen inside a domain rule |
| 3 | **Status code placement** | Only the HTTP boundary component chooses 200 / 201 / 401 / 403 / 404 / 409 / 422. The map is fixed by SRS §2 and is identical everywhere |
| 4 | **Date type** | A working date is a **`date`** — a leave day has no time-of-day (SRS §3.3, §3.5) |
| 5 | **Timestamp type** | A point in time is a **`timestamp with time zone`**, always UTC on storage and rendered in Dhaka time (NFR-08, NFR-12) |
| 6 | **Paging** | Every list method takes a paged query and returns `{ items, page, pageSize, total }` (FR-12, mentor Build line 8) |
| 7 | **Actor** | Every method that touches a request or a balance receives the **acting user** explicitly. There is no ambient "current user" — that is what makes the ownership test auditable |

### 1.1 The shared value types

| Type | Meaning |
|------|---------|
| `Actor` | `{ id, role }` — the acting user. `role` is one of `EMPLOYEE`, `MANAGER`, `HR_OFFICER` and is read from the account record only (D-P1-18) |
| `WorkingDate` | A calendar date with no time component |
| `LeaveYear` | A calendar year as an integer |
| `PagedQuery` | `{ page, pageSize, ...filters }` |
| `PagedResult<T>` | `{ items: T[], page, pageSize, total }` |
| `Money` — *not used* | No monetary quantity appears anywhere in the design. The system counts **days** |
| `DomainError` | A typed error carrying a **reason code** and optional **field**. The boundary maps the reason code to a status code; the reason code is never a status code |

### 1.2 The typed errors and their fixed mapping

The mapping lives in the boundary (and in C-15 for typed errors). It is written **once** here and nowhere else.

| Domain error | Status | Where it arises |
|--------------|--------|-----------------|
| `UnauthenticatedError` | **401** | No credential, an expired token, bad credentials, an inactive account |
| `ForbiddenRoleError` | **403** | A valid token, the wrong role for the route |
| `NotFoundError` | **404** | The record exists but belongs to another user or another team — **or does not exist** (NFR-13, SR-14) |
| `ValidationError` | **422** | Invalid input, naming the bad field (NFR-07) |
| `ConflictError` | **409** | Already decided; self-approval; cancel after a decision; overlap; insufficient balance (D-P1-40, SR-04) |
| `UnprocessableError` | **422** | A rejection with no comment — a missing required field, not a conflict |

**The 409 is shared by three distinct reasons**, and the reason code distinguishes them in the error payload. The status code is the same because the SRS says so; the *reason* is different.

### 1.3 The status-code map, fixed once

| Condition | Code | Where it arises |
|-----------|------|-----------------|
| No token, expired token, bad credentials, inactive account | **401** | C-1 and the guard on every route |
| A valid token but the wrong role for the route | **403** | C-2's role guard |
| The record exists but belongs to another user or another team — **or does not exist** | **404** | C-2's ownership guard and the service's own check — never 403 |
| Invalid input, naming the bad field | **422** | C-15, from the validation pipe |
| The request is already decided; self-approval; cancel after a decision | **409** | C-12 |
| Overlap with another of the employee's requests | **409** | C-11 |
| Insufficient balance, at submission **or** at approval | **409** | C-10 — the same code at both ends |
| A rejection with no comment | **422** | C-6's validation |
| The letter on a request that is not approved | **404** | C-8 |

---

## 2. C-1 — Auth

### 2.1 The cookie definition — one place, used by both operations

The access-token cookie's identity is defined **once**, so that the cookie set at sign-in and the cookie cleared at logout are guaranteed to match.

```
CookieName  = the access-token cookie's name      (a single constant)
CookiePath  = "/api"
CookieDomain= as configured for the deployment
```

| Attribute | Value at creation | Value at clearing |
|-----------|-------------------|-------------------|
| **Name** | `CookieName` | **`CookieName`** — the same constant |
| **`Path`** | `/api` | **`/api`** — the same constant |
| **`Domain`** | `CookieDomain` | **`CookieDomain`** — the same constant |
| **`Max-Age`** | the token's remaining lifetime in seconds | **`0`** |
| **`Expires`** | the token's expiry instant | **a date in the past** |
| **Value** | the JWT | **empty string** |
| **`HttpOnly`** | `true` | `true` |
| **`Secure`** | `true` | `true` |
| **`SameSite`** | `Strict` | `Strict` |

**Why every one of these must match.** A browser identifies a cookie by the triple **(name, domain, path)**. A `Set-Cookie` whose name, domain or path differs does not *replace* the stored cookie — it creates a **second, distinct** cookie, and the original survives. The browser would then send **both** on every request, and the logout would silently fail to end the session.

**Why `HttpOnly` does not prevent the clearing.** `HttpOnly` restricts **script** from reading the cookie. It does not restrict the **server** from instructing the browser to delete it. The `Set-Cookie` response header is processed by the browser's cookie store regardless of the `HttpOnly` attribute, so an `HttpOnly` cookie is cleared exactly like any other.

**Why `Max-Age=0` (and not just `Expires`).** Both are set, deliberately. `Max-Age=0` is the unambiguous, immediate-expiry form; the past `Expires` date is the belt-and-braces form for any client that does not honour `Max-Age`. Either alone is sufficient in a modern browser; together they are unambiguous.

### 2.2 `AuthService.signIn(credentials: SignInCredentials): Promise<SignInResult>`

**Purpose.** Authenticate a caller and issue the credential.

| | |
|---|---|
| **Endpoint** | `POST /api/auth/login` |
| **Input** | `credentials: { email: string, password: string }` |
| **Output** | `SignInResult: { token: string, expiresAt: Instant, user: { id, fullName, role } }` — the API sets the token as an HttpOnly cookie before returning |
| **Raises** | `UnauthenticatedError` — the credential does not match, **or** the account is inactive (D-P1-41); `ValidationError` — the input is malformed |

**Rules enforced.** SRS §2.1, §2.2; D-P1-41.

**The cookie is set here, not in the browser.** The attributes are exactly those in §2.1's creation column — `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api`, and `Max-Age` equal to the token's own expiry, so the browser discards the cookie exactly when the API would refuse the token.

**The role is read, not requested.** The `user.role` in the output comes from the account record. There is no role parameter (D-P1-18).

### 2.3 `AuthService.logout(): Promise<void>`

**Purpose.** Clear the browser's access-token cookie.

| | |
|---|---|
| **Endpoint** | `POST /api/auth/logout` |
| **Input** | *(none — no body, no parameters)* |
| **Output** | Nothing. The controller answers **204** and sets the clearing cookie |
| **Raises** | `UnauthenticatedError` (401) — no valid credential was presented |

**Rules enforced.** SRS §2.2 (the logout endpoint's contract); the U-1 decision of 2026-12-15.

**The operation, in order.**

| # | Step |
|---|------|
| 1 | The route's guard authenticates the request — a missing, malformed or expired credential answers **401** and the method is never reached |
| 2 | The method emits the **clearing cookie** — the same name, `Domain` and `Path` as the live cookie, with `Max-Age=0`, a past `Expires`, and an empty value (§2.1's clearing column) |
| 3 | The controller answers **204** |

**What it does not do.**

| Not done | Why |
|----------|-----|
| **No token revocation** | The decision rules it out. The token remains valid until its normal expiry |
| **No session table, denylist or refresh token** | SRS §3.7 keeps *"a session or token table"* not modelled, and the decision adds no persistence |
| **No database read or write** | The operation persists nothing. It reads nothing beyond the guard's credential check |
| **No transaction** | There is no state to make atomic |
| **No `is_active` check** | Logout is voluntary and unconditional. An inactive account's token stays effective until its expiry (D-P1-42), so refusing to let it log out would add nothing |

**Idempotent.** A valid credential always yields **204**. Clearing a cookie that is already absent is not an error — the browser simply has nothing to delete and the response is the same.

**Consistency with the JWT design.** The token's `exp` claim remains the credential's authoritative bound. Logout only ever shortens the *browser's* hold on the credential; it can never extend it. The cookie's `Max-Age` was the token's expiry at creation, so the clearing cookie's zero `Max-Age` ends the browser's copy **no later than** the token would have expired in any case.

**The `Set-Cookie` header it produces.** A single header, with the attributes in §2.1's clearing column:

```
Set-Cookie: <CookieName>=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT;
            Path=/api; HttpOnly; Secure; SameSite=Strict
```

**D-P1-42 is unchanged.** Deactivation is not a revocation switch and neither is logout. Both leave an already-issued token effective until its normal expiry.

---

## 3. C-2 — Identity & Access *(no endpoint — the guard and the access rules)*

### `RoleGuard.canActivate(context): boolean`

**Purpose.** The route-level role check.

| | |
|---|---|
| **Input** | `context` — the execution context, carrying the route metadata and the request |
| **Output** | `true`, or it raises `UnauthenticatedError` / `ForbiddenRoleError` |

**Rules enforced.** NFR-06, SECURITY-06, SECURITY-08. The route's required role is declared **on the route**, so the check is in one place per route group rather than scattered into the services.

### `OwnershipGuard.resolveOwner(request): Promise<OwnedResource>`

**Purpose.** The object-level check — the reason a record belonging to someone else answers **404**.

| | |
|---|---|
| **Input** | `request` — the execution context |
| **Output** | The resolved resource, or it raises `NotFoundError` |
| **Raises** | `NotFoundError` — the record does not exist **or** the actor may not see it. The two are indistinguishable to the caller |

**Rules enforced.** NFR-13, SR-14, SECURITY-06.

### `IdentityService.resolveTeam(actor: Actor): Promise<TeamMembership>`

**Purpose.** Resolve who is in the acting manager's team.

| | |
|---|---|
| **Input** | `actor: Actor` — the acting manager |
| **Output** | `TeamMembership: { directReports: UserId[], subordinateManagers: UserId[] }` |
| **Raises** | `ForbiddenRoleError` — the actor is not a `MANAGER` |

**Rules enforced.** SRS §3.1, REL-1, and the user's **Q2 answer**.

**The team is one level deep.** `directReports` is every user whose `manager_id` is this manager. `subordinateManagers` is the subset of those whose role is `MANAGER`. The requests in the team view are the **own** requests of the direct reports and of the directly subordinate managers. **The subordinate managers' own teams are not traversed** — the subtree does not propagate. The implementation is therefore a single query on `manager_id`, not a recursive traversal.

### `IdentityService.assertOwns(actor: Actor, resource: OwnedResource): void`

**Purpose.** The service-layer half of the ownership check.

| | |
|---|---|
| **Input** | `actor: Actor`, `resource: OwnedResource` |
| **Output** | Nothing, or it raises `NotFoundError` |

**Rules enforced.** NFR-13, SR-14.

**This is the user's Q1 answer — "Both".** The guard answers 404 at the route boundary; this method re-checks inside the service, immediately before the write. The guard's job is to keep a caller who guesses an id away from the business rules; this method's job is to make the write itself safe. The two are the same concept at two moments, and the service's check is the one that cannot be skipped.

---

## 4. C-3 — Leave Types

### `LeaveTypesService.list(actor: Actor): Promise<LeaveType[]>`

**Purpose.** The three leave types.

| | |
|---|---|
| **Input** | `actor: Actor` |
| **Output** | `LeaveType[]` — `{ id, code, nameEn, nameBn }` — exactly three entries |

**Rules enforced.** SRS §3.2, SR-11.

**There is no create, update or delete method**, because there is no such endpoint. The three types are fixed.

---

## 5. C-4 — Leave Requests (employee)

### `EmployeeRequestsService.listOwn(actor: Actor, query: PagedQuery): Promise<PagedResult<LeaveRequestSummary>>`

**Purpose.** The employee's own requests, paged.

| | |
|---|---|
| **Input** | `actor: Actor`, `query: PagedQuery` — `{ page, pageSize, status?, year? }` |
| **Output** | `PagedResult<LeaveRequestSummary>` — `{ id, leaveTypeCode, startDate, endDate, workingDays, status, decidedAt? }` |

**Rules enforced.** FR-12, SRS §2.1, NFR-13. The result is **always** the actor's own — the actor's id is the only source of the filter, never the query.

### `EmployeeRequestsService.getOwn(actor: Actor, requestId: RequestId): Promise<LeaveRequestDetail>`

**Purpose.** One of the employee's own requests.

| | |
|---|---|
| **Input** | `actor: Actor`, `requestId: RequestId` |
| **Output** | `LeaveRequestDetail` — the request, its year splits, and the decider's comment when there is one |
| **Raises** | `NotFoundError` — another user's request, or a request that does not exist |

**Rules enforced.** NFR-13, SR-14.

### `EmployeeRequestsService.preview(actor: Actor, draft: LeaveRequestDraft): Promise<LeaveRequestPreview>`

**Purpose.** The live preview — the working days, the year split and the balance effect — **creating nothing**.

| | |
|---|---|
| **Input** | `actor: Actor`, `draft: LeaveRequestDraft` — `{ leaveTypeId, startDate, endDate }` |
| **Output** | `LeaveRequestPreview: { workingDays: number, yearSplits: { year: LeaveYear, workingDays: number }[], balances: { year: LeaveYear, current: number, projected: number }[] }` |
| **Raises** | `ValidationError` — the dates are malformed or the end date precedes the start date (SRS §3.3) |

**Rules enforced.** SRS §2.3, UX-01, SR-01, INV-1, INV-2.

**The preview is a separate workflow — the user's Q4 answer.** It is its own method, not a flag on `submit`. It runs **read-only**: no transaction, no insert, no split-row insert, no balance write. It calls the *same* `domain/` functions the submission calls, which is what keeps the "one rule" requirement true.

**The preview does not refuse on overlap or on an insufficient balance.** It *reports* the figures. The refusals belong to the submission, because a refusal with a status code inside a preview would make the preview a second submission path — the exact thing the answer rules out.

### `EmployeeRequestsService.submit(actor: Actor, draft: LeaveRequestDraft): Promise<LeaveRequestDetail>`

**Purpose.** Submit a leave request.

| | |
|---|---|
| **Input** | `actor: Actor`, `draft: LeaveRequestDraft` — `{ leaveTypeId, startDate, endDate, reason }` |
| **Output** | `LeaveRequestDetail` — the created request, its working days and its year splits |
| **Raises** | `ValidationError` (422) — a missing field; `ConflictError` (409) — overlap or insufficient balance |

**Rules enforced.** SR-01, SR-03, SR-04, SR-05, SR-07; INV-1, INV-2. SRS §2.3.

**Runs inside T-1.** The overlap test, the per-year balance sufficiency test, the request insert and the split-row inserts are one transaction. The request is created **only** if both refusals pass, and **no balance row is touched** — nothing is reserved (SR-03).

**The working days come from the same function the preview used.** The preview's figures and the submission's figures are the same figures because they are the same computation, not because two computations agree.

### `EmployeeRequestsService.cancel(actor: Actor, requestId: RequestId): Promise<LeaveRequestDetail>`

**Purpose.** Cancel a pending request.

| | |
|---|---|
| **Input** | `actor: Actor`, `requestId: RequestId` |
| **Output** | `LeaveRequestDetail` — the request with status `CANCELLED` |
| **Raises** | `NotFoundError` (404) — not the actor's request; `ConflictError` (409) — already decided |

**Rules enforced.** SR-03, SR-08, SR-12. Runs inside **T-3**. The status write and the pending check are one transaction; the record is **retained** and **no balance row is touched**.

---

## 6. C-5 — Balances (employee)

### `EmployeeBalancesService.listOwn(actor: Actor, query: PagedQuery): Promise<PagedResult<LeaveBalanceView>>`

**Purpose.** The employee's own balances.

| | |
|---|---|
| **Input** | `actor: Actor`, `query: PagedQuery` — `{ page, pageSize, year? }` |
| **Output** | `PagedResult<LeaveBalanceView>` — `{ leaveTypeCode, leaveYear, openingDays, usedDays, remainingDays }` |

**Rules enforced.** SRS §2.4, FR-12, NFR-13.

**`remainingDays` comes from the balance engine**, not from an arithmetic expression in the service — so the remaining figure is computed by the same rule the submission's sufficiency test uses.

---

## 7. C-6 — Manager Decisions

### `ManagerService.listTeam(actor: Actor, query: PagedQuery): Promise<PagedResult<TeamRequestSummary>>`

**Purpose.** The team's pending requests.

| | |
|---|---|
| **Input** | `actor: Actor` — a `MANAGER`, `query: PagedQuery` — `{ page, pageSize, status?, year? }` |
| **Output** | `PagedResult<TeamRequestSummary>` — pending first |
| **Raises** | `ForbiddenRoleError` (403) — the actor is not a manager |

**Rules enforced.** SRS §2.5, FR-11, NFR-13. **The user's Q2 answer fixes the membership**: the result is restricted to the acting manager's team as resolved by `IdentityService.resolveTeam` — the direct reports' requests and the directly subordinate managers' **own** requests, and nothing from the subordinate managers' teams.

**The team is a filter on the actor, not a parameter.** There is no `teamId` in the query.

### `ManagerService.getTeamRequest(actor: Actor, requestId: RequestId): Promise<TeamRequestDetail>`

**Purpose.** One request from the team, with the balances the decision needs.

| | |
|---|---|
| **Input** | `actor: Actor`, `requestId: RequestId` |
| **Output** | `TeamRequestDetail` — the request, its year splits, and `balances: { year, current, projected }[]` — the **current** remaining balance and the balance **projected** after approval, per affected year |
| **Raises** | `NotFoundError` (404) — the request is not in this manager's team, or does not exist |

**Rules enforced.** D-P1-17, NFR-13, SR-14.

**The current and projected balances are computed in the service layer — the user's Q6 answer.** They come from the balance engine's dedicated method (§11.3), not from an arithmetic expression assembled in the request-detail service, and not from the browser.

### `ManagerService.approve(actor: Actor, requestId: RequestId, decision: ApprovalInput): Promise<TeamRequestDetail>`

**Purpose.** Approve a pending request.

| | |
|---|---|
| **Input** | `actor: Actor`, `requestId: RequestId`, `decision: ApprovalInput` — `{ comment? }` |
| **Output** | `TeamRequestDetail` — the request with status `APPROVED`, the decider and the decision timestamp |
| **Raises** | `NotFoundError` (404); `ConflictError` (409) — already decided, self-approval, overlap at approval, or insufficient balance |

**Rules enforced.** SR-03, SR-04, SR-07, SR-09; INV-3, INV-5, INV-7, INV-8; D-P1-17, D-P1-40.

**Runs inside T-2, in the order the user's Q5 answer fixes.**

| Order | Step | Enforces |
|-------|------|----------|
| 1 | The pending check | SRS §2.4, INV-7 |
| 2 | The self-approval check — `decided_by_id ≠ employee_id` | INV-5 |
| 3 | **Lock the balance rows for the affected years** (`for update`) | — the lock comes first |
| 4 | **Read the latest balance** for those years | INV-3 |
| 5 | The per-year sufficiency validation | SR-04, SR-05 |
| 6 | The overlap re-check | SR-07 |
| 7 | The status, decider and timestamp write | INV-7 |
| 8 | The `used_days` increments | INV-3, INV-8 |
| 9 | Commit | INV-3 — `opening_days − used_days ≥ 0` at every commit |

**The order is the answer.** The lock precedes the read, and the read precedes the validation and the deduction, all inside the one transaction. There is no pre-check outside the transaction, so there is no window in which a stale balance passes a check and is then applied. This is SRS §1.2's reason 1 — the check-and-deduct is one atomic operation, which is why PostgreSQL was chosen.

**The balance row is read twice, deliberately.** The "latest balance" read at step 4 happens **after** the lock at step 3, so it cannot return a value another transaction has already changed. A read taken before the lock would defeat the whole arrangement.

### `ManagerService.reject(actor: Actor, requestId: RequestId, decision: RejectionInput): Promise<TeamRequestDetail>`

**Purpose.** Reject a pending request.

| | |
|---|---|
| **Input** | `actor: Actor`, `requestId: RequestId`, `decision: RejectionInput` — `{ comment: string }` — **required** |
| **Output** | `TeamRequestDetail` — the request with status `REJECTED`, the decider and the comment |
| **Raises** | `NotFoundError` (404); `ConflictError` (409) — already decided or self-approval; `ValidationError` (422) — the comment is missing |

**Rules enforced.** SR-10; INV-5, INV-6, INV-7.

**A missing comment is a 422, not a 409.** It is a missing required field, not a conflict. The comment is not optional on a rejection (INV-6).

**A rejection is not a transaction.** It is one row write. No balance row is touched, and nothing needs to be atomic beyond the single write.

---

## 8. C-7 — HR Records *(read-only)*

### `HrService.listAllRequests(actor: Actor, query: PagedQuery): Promise<PagedResult<LeaveRequestSummary>>`

**Purpose.** Every employee's request records.

| | |
|---|---|
| **Input** | `actor: Actor` — an `HR_OFFICER`, `query: PagedQuery` — `{ page, pageSize, employeeId?, status?, year?, leaveTypeId? }` |
| **Output** | `PagedResult<LeaveRequestSummary>` |

**Rules enforced.** SRS §2.6, FR-10, NFR-06, NFR-13.

### `HrService.listAllBalances(actor: Actor, query: PagedQuery): Promise<PagedResult<LeaveBalanceView>>`

**Purpose.** Every employee's balances.

| | |
|---|---|
| **Input** | `actor: Actor` — an `HR_OFFICER`, `query: PagedQuery` — `{ page, pageSize, employeeId?, year? }` |
| **Output** | `PagedResult<LeaveBalanceView>` |

**Rules enforced.** SRS §2.6, FR-10, NFR-06.

### `HrService.getAnyRequest(actor: Actor, requestId: RequestId): Promise<LeaveRequestDetail>`

**Purpose.** One employee's request record.

| | |
|---|---|
| **Input** | `actor: Actor` — an `HR_OFFICER`, `requestId: RequestId` |
| **Output** | `LeaveRequestDetail` |
| **Raises** | `NotFoundError` (404) — the request does not exist |

**Rules enforced.** SRS §2.6, NFR-06.

**There is no `HrService.approve` and no `HrService.reject`.** D-P1-39 grants HR no approval authority, and PRD §3 authorises exactly three roles. The absence is a design fact, not a gap.

---

## 9. C-8 — Letters

### `LettersService.getLetter(actor: Actor, requestId: RequestId, options: LetterOptions): Promise<LetterPdf>`

**Purpose.** The leave letter, rendered on demand.

| | |
|---|---|
| **Input** | `actor: Actor`, `requestId: RequestId`, `options: LetterOptions` — `{ locale: 'en' | 'bn' }` |
| **Output** | `LetterPdf: { bytes: Uint8Array, contentType: 'application/pdf', locale }` |
| **Raises** | `NotFoundError` (404) — the request does not exist, is not approved, or the caller may not see it |

**Rules enforced.** SRS §2.6, §3.6, NFR-13, D-P1-15, D-P1-42.

**The caller must be entitled to the request.** An employee may fetch their own approved letter. A manager may fetch a letter for a request in their team. **An inactive account's letter remains owner-only** — D-P1-42 keeps the visibility unchanged, and the letter is the one artefact whose visibility does not widen when the account is deactivated.

**Nothing is stored.** The PDF is rendered per request and the bytes are returned. There is no letter store (SRS §3.7).

**The renderer is in-process — the user's Q7 answer.** The rendering library is called inside the `api/` container. There is no external renderer, no network hop and no fourth container.

---

## 10. C-9 — Working-Day Engine *(pure domain)*

> No NestJS DI. No repository. No framework types. Plain functions over `WorkingDate` values.

### `WorkingDayEngine.count(start: WorkingDate, end: WorkingDate): number`

**Purpose.** The working-day count.

| | |
|---|---|
| **Input** | `start: WorkingDate`, `end: WorkingDate` |
| **Output** | `number` — the working days in the inclusive range |
| **Raises** | `ValidationError` — the end date precedes the start date (SRS §3.3) |

**Rules enforced.** SR-01, SRS §3.3.

**Friday and Saturday are the non-working days.** The rule is the whole of the working-day definition the SRS states.

**The holiday calendar is not consulted**, because it is not modelled (SRS §3.7).

### `WorkingDayEngine.splitByYear(start: WorkingDate, end: WorkingDate): YearSplit[]`

**Purpose.** Split a range's working days across the calendar years it touches.

| | |
|---|---|
| **Input** | `start: WorkingDate`, `end: WorkingDate` |
| **Output** | `YearSplit[]` — `{ year: LeaveYear, workingDays: number }[]`, one entry per year the range touches, in ascending year order |

**Rules enforced.** SRS §6, SR-05, INV-1.

**The sum of the returned entries equals `count(start, end)`.** That equality is INV-1, and it is the property that lets the year-split rows be trusted against the request's `working_days`.

**This is the function the preview, the submission and the manager's decision view all call.** One implementation, one rule (SRS §2.3 note).

---

## 11. C-10 — Balance Engine *(pure domain)*

> Plain numbers in, plain numbers out. It never reads a balance row.

### `BalanceEngine.remaining(openingDays: number, usedDays: number): number`

**Purpose.** The remaining balance.

| | |
|---|---|
| **Input** | `openingDays: number`, `usedDays: number` |
| **Output** | `number` — `openingDays − usedDays` |

**Rules enforced.** INV-3, SRS §3.4.

### `BalanceEngine.assertSufficient(splits: YearSplit[], balances: BalanceSnapshot[]): void`

**Purpose.** The per-year sufficiency test.

| | |
|---|---|
| **Input** | `splits: YearSplit[]` — the requested working days per year; `balances: BalanceSnapshot[]` — the current remaining balance per year |
| **Output** | Nothing, or it raises `ConflictError` |
| **Raises** | `ConflictError` (409) — a year does not have enough remaining balance |

**Rules enforced.** SR-04, SR-05, INV-3, D-P1-40.

**The test is per year, not on a total.** A request that spans two years must have enough in **each** year it touches. This is what the year-split rows exist to express.

**The same method serves the submission and the approval.** SR-04 is the same rule at two points in the lifecycle, and D-P1-40 gives both ends the same 409.

### `BalanceEngine.project(splits: YearSplit[], balances: BalanceSnapshot[]): BalanceProjection[]`

**Purpose.** The current and projected balance per affected year — the figures the manager's decision view shows.

| | |
|---|---|
| **Input** | `splits: YearSplit[]`, `balances: BalanceSnapshot[]` |
| **Output** | `BalanceProjection[]` — `{ year: LeaveYear, current: number, projected: number }[]` |

**Rules enforced.** D-P1-17, INV-3.

**`current` is the remaining balance now; `projected` is `current − workingDays` for that year.** This is the user's **Q6 answer** — a dedicated method on the balance engine. The manager's decision view reads these figures from the service; it does not assemble them itself.

**The projection never fails.** It reports what the balance *would* be. The refusal is `assertSufficient`'s job, and it runs only when a decision is actually taken.

---

## 12. C-11 — Overlap Engine *(pure domain)*

### `OverlapEngine.assertNoOverlap(candidate: DateRange, existing: DateRange[]): void`

**Purpose.** The overlap test.

| | |
|---|---|
| **Input** | `candidate: DateRange` — `{ start, end }`; `existing: DateRange[]` — the employee's other requests |
| **Output** | Nothing, or it raises `ConflictError` |
| **Raises** | `ConflictError` (409) — the candidate overlaps one of the existing ranges |

**Rules enforced.** SR-07, INV-4.

**Ranges are inclusive of both ends**, and a range that only touches another range's boundary is an overlap.

**The comparison is against the employee's own requests only.** Two employees may hold the same dates.

**At approval, the request being decided is excluded from `existing`** — otherwise every approval would overlap with itself (SR-07).

---

## 13. C-12 — Request Lifecycle *(pure domain)*

### `RequestLifecycle.assertPending(request: LeaveRequestStatus): void`

**Purpose.** The pending check.

| | |
|---|---|
| **Input** | `request: LeaveRequestStatus` |
| **Output** | Nothing, or it raises `ConflictError` |
| **Raises** | `ConflictError` (409) — the request is already decided or cancelled |

**Rules enforced.** SRS §2.3, SRS §2.4, INV-7.

### `RequestLifecycle.assertCancellable(request: LeaveRequestStatus): void`

**Purpose.** The cancellation precondition.

| | |
|---|---|
| **Input** | `request: LeaveRequestStatus` |
| **Output** | Nothing, or it raises `ConflictError` |
| **Raises** | `ConflictError` (409) — the request is not pending |

**Rules enforced.** SR-08.

### `RequestLifecycle.assertDecidableBy(actor: Actor, request: LeaveRequest): void`

**Purpose.** The self-approval check.

| | |
|---|---|
| **Input** | `actor: Actor`, `request: LeaveRequest` |
| **Output** | Nothing, or it raises `ConflictError` |
| **Raises** | `ConflictError` (409) — the actor is the request's own employee |

**Rules enforced.** INV-5.

**The refusal is a 409, not a 403.** The actor *does* have the role to decide requests — they may not decide **this** one. SRS §2.5 names the conflict, not the authorisation failure.

### `RequestLifecycle.assertDecidedFields(status: LeaveRequestStatus, decidedById: UserId | null, decidedAt: Instant | null): void`

**Purpose.** The PENDING-if-and-only-if-decided-fields rule.

| | |
|---|---|
| **Input** | `status`, `decidedById`, `decidedAt` |
| **Output** | Nothing, or it raises `DomainError` |

**Rules enforced.** INV-7, INV-6.

**Both fields are null if and only if the status is `PENDING`.** A decided request carries both; a pending request carries neither. The rule is applied *after* the write as well as before it, so an inconsistent pair can never be committed.

---

## 14. C-13 — Letter Rendering

### `LetterRules.defineFields(request: LeaveRequest, balance: LeaveBalanceView | null): LetterFields`

**Purpose.** The seven fields the letter carries.

| | |
|---|---|
| **Input** | `request`, `balance` |
| **Output** | `LetterFields` — the seven named values |
| **Raises** | `DomainError` — a field the letter requires cannot be produced |

**Rules enforced.** SRS §3.6.

### `LetterRules.resolveTemplate(templateRepo: TemplateLookup, leaveTypeId: LeaveTypeId, locale: Locale): Promise<LeaveTemplate>`

**Purpose.** The template resolution, with the generic fallback.

| | |
|---|---|
| **Input** | `templateRepo: TemplateLookup` — the narrow lookup interface this function needs; `leaveTypeId`, `locale` |
| **Output** | `LeaveTemplate` |
| **Raises** | `DomainError` — no template exists for the locale, generic or specific |

**Rules enforced.** SRS §3.6.

**The fallback is exactly one step.** The leave type's template for the locale if it exists; otherwise the **generic** template for that locale (`leave_type_id IS NULL`). There is no second fallback and no per-field default.

**The lookup is passed in, not imported.** This keeps the *rule* — which template, in which order — separable from *how* the template is fetched, and it is the one place a domain-side function is given a narrow interface rather than reaching a repository.

### `LetterRules.substitute(template: LeaveTemplate, fields: LetterFields): string`

**Purpose.** The placeholder substitution.

| | |
|---|---|
| **Input** | `template`, `fields` |
| **Output** | `string` — the letter body |
| **Raises** | `DomainError` — an unresolved placeholder remains |

**Rules enforced.** SRS §3.6.

**The no-unresolved-placeholder guarantee is enforced here.** The function throws if any placeholder survives the substitution, so a letter can never be served with a raw `{{...}}` in it.

### `LetterRenderer.render(body: string, locale: Locale): Promise<LetterPdf>`

**Purpose.** The in-process PDF rendering.

| | |
|---|---|
| **Input** | `body: string`, `locale: Locale` |
| **Output** | `LetterPdf` — `{ bytes, contentType: 'application/pdf' }` |

**Rules enforced.** Q7 answer, D-P1-15.

**In-process, and stateless.** The renderer holds nothing between calls; it turns a body into bytes.

---

## 15. C-14 — Repositories *(persistence)*

**Every repository method is listed.** There is no generic update and no arbitrary query.

### `UserRepository`

| Method | Purpose |
|--------|---------|
| `findById(id)` | One account |
| `findByEmail(email)` | The sign-in lookup |
| `findDirectReports(managerId)` | Every user whose `manager_id` is this manager |
| `findSubordinateManagers(managerId)` | The subset of the direct reports whose role is `MANAGER` |
| `findLineManager(userId)` | A manager's own line manager |
| `insert(user)` | Create a user — **used only by the seed**, not by any endpoint |

### `LeaveTypeRepository`

| Method | Purpose |
|--------|---------|
| `listAll()` | The three leave types |

### `LeaveRequestRepository`

| Method | Purpose |
|--------|---------|
| `insert(request)` | Create the request — inside T-1 |
| `findById(id)` | One request |
| `listByEmployee(employeeId, query)` | The employee's own, paged — inside T-1's overlap test |
| `listByTeam(employeeIds, query)` | The team's, paged — one level deep (Q2) |
| `listAll(query)` | Every employee's — the HR read |
| `updateDecision(requestId, status, decidedById, decidedAt, comment)` | The approval and rejection write |
| `updateStatus(requestId, status)` | The cancellation write — inside T-3 |

### `LeaveBalanceRepository`

| Method | Purpose |
|--------|---------|
| `find(employeeId, leaveTypeId, leaveYear)` | One balance |
| `findForUpdate(employeeId, leaveTypeId, leaveYear)` | One balance, **with the row lock** — inside T-2 |
| `listByEmployee(employeeId, query)` | The employee's own balances |
| `listAll(query)` | Every employee's balances — the HR read |
| `incrementUsedDays(balanceId, days)` | The deduction — inside T-2 |

### `LeaveRequestYearSplitRepository`

| Method | Purpose |
|--------|---------|
| `insert(split)` | One split row — inside T-1 |
| `insertMany(splits)` | All the split rows — inside T-1 |
| `listByRequest(requestId)` | The request's year splits |

### `LeaveTemplateRepository`

| Method | Purpose |
|--------|---------|
| `findForType(leaveTypeId, locale)` | The type's template for the locale |
| `findGeneric(locale)` | The generic template for the locale — the null `leave_type_id` row |

### The two repository methods that carry a name beyond a plain read

`findForUpdate` and `incrementUsedDays` are the two accessors the approval transaction needs. They are named methods, not options on a general read, so that the lock and the deduction cannot be reached by accident from anywhere else.

---

## 16. C-15 — Error Handling

### `GlobalExceptionFilter.catch(exception, host): void`

**Purpose.** Turn a failure into a response.

| | |
|---|---|
| **Input** | `exception`, `host` |
| **Output** | Nothing — it writes the response |

**Rules enforced.** SRS §2.1, NFR-07, NFR-13, SECURITY-05.

**The mapping is the table in §1.2.** A typed domain error maps to its fixed status; an unhandled error maps to a generic failure with **no** stack trace, **no** database message and **no** internal detail — the fail-closed shape.

**The error payload.** `{ code: string, message: string, field?: string }` — the field names the offending input where there is one (NFR-07).

---

## 17. The `web/` Methods

The web part holds no leave logic, so its methods are thin. Three shapes appear.

### `apiClient.request<T>(path: string, options?: RequestOptions): Promise<T>`

**Purpose.** The single way the web part reaches the API.

| | |
|---|---|
| **Input** | `path`, `options` — the method, the body, the query |
| **Output** | `Promise<T>` — the parsed response |
| **Raises** | `ApiError` — with the API's `code`, `message` and `field` |

**The credential is attached by the browser, not by this code.** The HttpOnly cookie is sent automatically on a same-origin request; the web part never reads or sets the token (Q8).

**A 401 is handled in one place.** The client raises `ApiError` with status 401, and the shell routes to the sign-in screen. This is the behaviour the expiry position requires: an expired session returns the user to sign-in.

### `useApiQuery<T>(path: string, deps: unknown[]): QueryResult<T>`

**Purpose.** The read hook.

| | |
|---|---|
| **Output** | `QueryResult<T>` — `{ data, loading, error, refetch }` |

### `useApiMutation<TInput, TOutput>(path: string, method: 'POST'): MutationResult<TInput, TOutput>`

**Purpose.** The write hook — submit, cancel, approve, reject.

| | |
|---|---|
| **Output** | `MutationResult<TInput, TOutput>` — `{ mutate, pending, error }` |

**The web part never computes a working-day count.** The apply form calls the preview endpoint and renders the response (Q10, UX-01). There is no client-side working-day function anywhere in `web/`.

---

## 18. The Method Inventory

| Component | Methods |
|-----------|---------|
| C-1 Auth | `signIn`, `logout` |
| C-2 Identity & Access | `canActivate` (guard), `resolveOwner` (guard), `resolveTeam`, `assertOwns` |
| C-3 Leave Types | `list` |
| C-4 Leave Requests (employee) | `listOwn`, `getOwn`, `preview`, `submit`, `cancel` |
| C-5 Balances (employee) | `listOwn` |
| C-6 Manager Decisions | `listTeam`, `getTeamRequest`, `approve`, `reject` |
| C-7 HR Records | `listAllRequests`, `listAllBalances`, `getAnyRequest` |
| C-8 Letters | `getLetter` |
| C-9 Working-Day Engine | `count`, `splitByYear` |
| C-10 Balance Engine | `remaining`, `assertSufficient`, `project` |
| C-11 Overlap Engine | `assertNoOverlap` |
| C-12 Request Lifecycle | `assertPending`, `assertCancellable`, `assertDecidableBy`, `assertDecidedFields` |
| C-13 Letter Rendering | `defineFields`, `resolveTemplate`, `substitute`, `render` |
| C-14 Repositories | 6 repositories, 21 accessors |
| C-15 Error Handling | `catch` |
| `web/` | `apiClient.request`, `useApiQuery`, `useApiMutation` |

**One endpoint, one service method.** All 17 SRS endpoints map to exactly one boundary component and one service method, and no service method serves two endpoints.

---

**End of `component-methods.md`.** The service interactions and the transaction boundaries are in `services.md`; the dependency matrix is in `component-dependency.md`; the consolidation and the two diagrams are in `application-design.md`.
