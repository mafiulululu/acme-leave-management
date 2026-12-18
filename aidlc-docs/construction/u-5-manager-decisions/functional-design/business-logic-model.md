# Business Logic Model — U-5 Manager Decisions

**Stage:** Construction — Functional Design
**Unit:** U-5 Manager Decisions
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-5-manager-decisions-functional-design-plan.md`
**Owns:** **C-6** Manager Decisions · **S-5** `ManagerService`
**Transactions:** **T-2** Approval — `services.md` §5.2. **Rejection is explicitly not a transaction**
**Depends on:** U-1, U-2, U-3
**The single write it owns alone:** `LeaveBalanceRepository.incrementUsedDays` — called from **exactly one place**, S-5's `approve` (`services.md:248`)

> This document writes **design**, never **new rules**. Every rule is read from an approved artefact and cited. Where an approved source is silent, the silence is recorded rather than filled.

---

## 1. What this unit is

U-5 is the manager's view of their own team and the decision on those requests — **the only place in the system that writes `used_days`.**

| Method | Endpoint | Kind |
|--------|----------|------|
| `listTeam` | `GET /api/manager/leave-requests` | Query |
| `getTeamRequest` | `GET /api/manager/leave-requests/:id` | Query |
| `approve` | `POST /api/manager/leave-requests/:id/approve` | Command — **T-2** |
| `reject` | `POST /api/manager/leave-requests/:id/reject` | Command — **not a transaction** |

**Four endpoints.** No endpoint is served by two services, and no service method serves two endpoints.

---

## 2. `ManagerService.listTeam(actor, query)`

| | |
|---|---|
| **Endpoint** | `GET /api/manager/leave-requests` |
| **Reads** | `IdentityService.resolveTeam`, `LeaveRequestRepository.listByTeam` |
| **Calls** | `RequestLifecycle` — **none** (the status is data here, not a decision) |
| **Transaction** | None |
| **Raises** | `ForbiddenRoleError` (403) — the actor is not a manager |

### 2.1 The algorithm

| # | Step |
|---|------|
| 1 | `IdentityService.resolveTeam(actor)` → `{ directReports, subordinateManagers }` |
| 2 | `LeaveRequestRepository.listByTeam([...directReports, ...subordinateManagers], query)` with `query: { page, pageSize, status?, year? }` |
| 3 | Map each row to `TeamRequestSummary` |
| 4 | Return `PagedResult<TeamRequestSummary>` — **pending first** |

### 2.2 The team is a filter on the actor, not a parameter

**There is no `teamId` in the query.** The team is resolved from the actor and used as the filter (`component-methods.md` §7 · `services.md` §4.5 · `unit-of-work.md` §6.3.3 row 9).

**The team is one level deep** — the direct reports' requests and the directly subordinate managers' **own** requests, and **nothing from the subordinate managers' teams** (Q2's answer).

### 2.3 Pending first — and the summary carries no reason

**The ordering is part of the endpoint's contract** (SRS §2.4 · FR-11). **The order of the non-pending rows behind "pending first" is not fixed by any approved source** — see §11.

**The summary does not carry the leave reason.** SRS §2.4 fixes that the reason is visible only in the detail view, not in the list (D-P1-22).

### 2.4 No `is_active` filter

**D-P1-42 fixes that visibility is unchanged by deactivation** — an inactive user remains visible in the manager's pending list and in decider information (`unit-of-work.md` §6.3.3 row 4).

---

## 3. `ManagerService.getTeamRequest(actor, requestId)`

| | |
|---|---|
| **Endpoint** | `GET /api/manager/leave-requests/:id` |
| **Reads** | `IdentityService.resolveTeam`, `LeaveRequestRepository.findById`, `LeaveRequestYearSplitRepository.listByRequest`, `LeaveBalanceRepository.find` |
| **Calls** | `BalanceEngine.project` |
| **Transaction** | None |
| **Raises** | `NotFoundError` (404) — not in this manager's team, or does not exist |

### 3.1 The algorithm

| # | Step | Refusal |
|---|------|---------|
| 1 | `IdentityService.resolveTeam(actor)` → the team id set | **403** if the actor is not a manager |
| 2 | `LeaveRequestRepository.findById(requestId)` | — |
| 3 | Is `request.employeeId` in the team id set? | **404** — another team's request, or one that does not exist |
| 4 | `LeaveRequestYearSplitRepository.listByRequest(requestId)` | — |
| 5 | `LeaveBalanceRepository.find` for each affected year | — |
| 6 | `BalanceEngine.project(splits, snapshots)` → `{ year, current, projected }[]` | — |
| 7 | Return `TeamRequestDetail` | — |

### 3.2 The balances come from the engine, computed in the service layer

**The current and projected balances come from `BalanceEngine.project`** — the user's **Q6 answer**. The service passes the request's year splits and the current balance snapshot; the engine returns both figures per affected year.

**The decision view neither assembles them nor lets the browser compute them** (D-P1-17 · `component-methods.md` §7, §11 · `services.md` §4.5, §6.2).

### 3.3 The leave reason is visible here, and only here

**SRS §2.4 fixes that the reason is visible only in the detail view, not in the list** (D-P1-22).

---

## 4. `ManagerService.approve(actor, requestId, decision)` — T-2

| | |
|---|---|
| **Endpoint** | `POST /api/manager/leave-requests/:id/approve` |
| **Input** | `decision: ApprovalInput` — `{ comment? }` — **optional** |
| **Reads** | `LeaveRequestRepository.findById`, `LeaveRequestYearSplitRepository.listByRequest`, `LeaveRequestRepository.listByEmployee`, `LeaveBalanceRepository.findForUpdate` |
| **Calls** | `RequestLifecycle.assertPending`, `RequestLifecycle.assertDecidableBy`, `OverlapEngine.assertNoOverlap`, `BalanceEngine.assertSufficient`, `RequestLifecycle.assertDecidedFields` |
| **Writes** | `LeaveRequestRepository.updateDecision`, `LeaveBalanceRepository.incrementUsedDays` |
| **Transaction** | **T-2** |
| **Raises** | `NotFoundError` (404); `ConflictError` (409) — already decided, self-approval, overlap at approval, insufficient balance |
| **Success status** | **200** |

### 4.1 The nine fixed steps — the order is the answer

`services.md` §5.2's T-2 order, fixed by the user's **Q5 answer**.

| Order | Step | Rule | On refusal |
|-------|------|------|------------|
| 1 | The pending check — `RequestLifecycle.assertPending` | SRS §2.4, INV-7 | **409** |
| 2 | The self-approval check — `RequestLifecycle.assertDecidableBy` | INV-5 | **409** |
| 3 | **Lock the balance rows for the affected years** — `LeaveBalanceRepository.findForUpdate` | — the lock comes first | — |
| 4 | **Read the latest balance** for those years — `LeaveBalanceRepository.find` | — | — |
| 5 | The per-year sufficiency validation — `BalanceEngine.assertSufficient` | SR-04, SR-05, INV-3 | **409** |
| 6 | The overlap re-check — `OverlapEngine.assertNoOverlap` | SR-07 | **409** |
| 7 | The status, decider and timestamp write — `LeaveRequestRepository.updateDecision` | INV-7 | — |
| 8 | The `used_days` increments — `LeaveBalanceRepository.incrementUsedDays` | INV-3, INV-8 | — |
| 9 | Commit | INV-3 — `opening_days − used_days ≥ 0` at every commit | — |

**The order is the answer.** The lock precedes the read, the read precedes the validation, and the validation precedes the deduction — all inside the one transaction (`services.md` §5.2 · `unit-of-work.md` §6.3.5 row 1).

### 4.2 Why the lock comes before the read

**If the balance were read first and locked second, another transaction could change the balance in between, and the check would have been made against a value that no longer held.** Locking first means the read at step 4 **cannot** return a value another transaction has already changed.

**The balance row is read twice, deliberately.** The "latest balance" read at step 4 happens **after** the lock at step 3, so it cannot return a value another transaction has already changed. A read taken before the lock would defeat the whole arrangement (`application-design.md` §6.5 · `unit-of-work.md` §6.3.5 row 2).

### 4.3 No pre-check outside the transaction

**A pre-check outside the transaction is exactly the window in which a stale balance passes the check and is then applied.** With every check inside, the check and the deduction see the same data (Q5's answer · `services.md` §5.2 · `unit-of-work.md` §6.3.5 row 3).

### 4.4 The `assertDecidedFields` calls — before and after the write

`RequestLifecycle.assertDecidedFields` runs **before** step 7 and **again after** step 8, so an inconsistent pair can never be committed (INV-6, INV-7 · `component-methods.md` §13).

### 4.5 The overlap re-check excludes the request being decided

**Otherwise every approval would overlap with itself.** `OverlapEngine.assertNoOverlap` is given the employee's other requests, and the candidate is the request's own range (SR-07 · `component-methods.md` §12 · `components.md` C-11 responsibility 2 · `unit-of-work.md` §6.3.2 row 9).

### 4.6 The `used_days` increments — one per split row

**`incrementUsedDays(balanceId, days)` takes one balance row per call.** A request that touches **n** years touches **n** balance rows, so step 8 makes **n** calls — one per split row, each with that split row's `balance_id` and `working_days`.

**This is derived from the approved signature and the not-null `balance_id` on the split row** — no approved source states the call count explicitly. **INV-8 fixes the total either way**: `used_days` changes by exactly the sum of that request's split rows. See §11.

### 4.7 What T-2 guarantees

| # | Guarantee |
|---|-----------|
| 1 | The balance never goes below zero, **even under concurrent approvals** (INV-3) |
| 2 | The check-and-deduct is **one** atomic operation, not two racing reads |
| 3 | The request's decided fields and its balance deduction **land together** (INV-7) |

**`used_days` changes only on the transition to `APPROVED`** (INV-8 · SR-03 · D-P1-09).

### 4.8 Concurrency — the mechanism is the lock, not the isolation level

The `findForUpdate` lock serialises two concurrent approvals of the same employee's requests. The second transaction's step-4 read cannot return a value the first has already changed, so its sufficiency test sees the post-deduction balance and **refuses with 409** rather than driving the balance negative.

**The isolation level itself is an open parameter carried from U-1's plan** — the row lock, not the isolation level, is the approved mechanism (`services.md` §5.2 · `application-design.md` §6.5 · SRS §1.2 reason 1).

---

## 5. `ManagerService.reject(actor, requestId, decision)`

| | |
|---|---|
| **Endpoint** | `POST /api/manager/leave-requests/:id/reject` |
| **Input** | `decision: RejectionInput` — `{ comment: string }` — **required** |
| **Reads** | `LeaveRequestRepository.findById` |
| **Calls** | `RequestLifecycle.assertPending`, `RequestLifecycle.assertDecidableBy`, `RequestLifecycle.assertDecidedFields` |
| **Writes** | `LeaveRequestRepository.updateDecision` |
| **Transaction** | **None — one row write** |
| **Raises** | `NotFoundError` (404); `ConflictError` (409); `ValidationError` (422) — the comment is missing |
| **Success status** | **200** |

### 5.1 The steps, in order

| # | Step | Refusal |
|---|------|---------|
| 1 | `LeaveRequestRepository.findById(requestId)` | — |
| 2 | The team access check — is `request.employeeId` in the acting manager's team? | **404** — another team's, or one that does not exist |
| 3 | `RequestLifecycle.assertPending(request.status)` | **409** |
| 4 | `RequestLifecycle.assertDecidableBy(actor, request)` | **409** |
| 5 | **The comment check** — is `decision.comment` present and non-empty? | **422** when missing |
| 6 | `RequestLifecycle.assertDecidedFields(…)` — before the write | — |
| 7 | `LeaveRequestRepository.updateDecision(requestId, REJECTED, actor.id, now, comment)` | — |
| 8 | `RequestLifecycle.assertDecidedFields(…)` — after the write | — |

### 5.2 A rejection touches no balance

**Nothing was reserved at submission, so there is nothing to release** (SR-03 · `services.md` §4.5 · `unit-of-work.md` §6.3.5 row 9).

### 5.3 A missing comment is a 422, not a 409

**It is a missing required field, not a conflict.** The comment is not optional on a rejection (SR-10 · INV-6 · D-P1-16 · `component-methods.md` §7).

**`ApprovalInput: { comment? }` is optional; `RejectionInput: { comment: string }` is required.**

### 5.4 A rejection is not a transaction

**One row write. Nothing else changes, so there is nothing to make atomic.** `services.md` §5.4 names it explicitly as not a transaction (`unit-of-work.md` §6.3.5 row 13).

---

## 6. The manager's own request

**A manager submits through the employee endpoints** — there is **no endpoint for the manager's own request**. Their own request is decided by **their line manager**, and the server refuses the self-approval, so it does not depend on the UI hiding the button (SRS §2.4 · BR-9 · INV-5).

**The single top manager has no line manager above them.** By **D-P1-39** the demo seed contains **no leave request from the top manager**, so no request is ever awaiting a decider above them.

---

## 7. The comment's storage and reach

| Rule | Statement | Trace |
|------|-----------|-------|
| Where it is stored | On the request, in `manager_comment` | SRS §3.3 |
| Required when rejected | `status = REJECTED` ⇒ non-null comment | INV-6 · D-P1-16 |
| Optional when approved | An approval may carry one | SR-10 |
| **Never in the letter** | The manager's comment is **not** among the seven letter fields | D-P1-16 · SRS §3.6 · `unit-of-work.md` §6.3.5 row 10 |
| Who sees it | The employee and the HR officer, per their access | SRS §3.3 · D-P1-22 |

---

## 8. The status codes this unit answers

| Condition | Code | Raised by |
|-----------|------|-----------|
| A non-manager role | **403** | the route's role guard |
| Another team's request — or one that does not exist | **404** | the team access check |
| The request is not pending | **409** | `RequestLifecycle.assertPending` |
| Self-approval | **409** | `RequestLifecycle.assertDecidableBy` |
| Insufficient balance at approval | **409** | `BalanceEngine.assertSufficient` |
| The overlap re-check | **409** | `OverlapEngine.assertNoOverlap` |
| A rejection with no comment | **422** | the comment check |
| No valid credential | **401** | the route's guard |
| Successful approve / reject / list / detail | **200** | — |

**The role check precedes the object check** — SRS §2.4 lists 403 before 404 (D-P1-40 · `component-methods.md` §1.2, §1.3, §7 · `unit-of-work.md` §6.3.5 rows 8–9).

**The 409 is shared by four distinct reasons here**, and the reason code distinguishes them: already decided, self-approval, overlap, insufficient balance.

**No service chooses a status code.** The boundary and C-15 do.

---

## 9. The object-level check on this unit's routes

| Method | Guard | Service check |
|--------|-------|---------------|
| `listTeam` | route role | **not needed** — the team is the filter |
| `getTeamRequest` | route role | the team membership check |
| `approve` | route role | the team membership check, then `assertDecidableBy` **inside the transaction** |
| `reject` | route role | the team membership check |

**`assertDecidableBy` lives in the service, inside the transaction, because it guards a write** (INV-5 · `component-methods.md` §13 · `services.md` §5.2 · `unit-of-work.md` §6.3.5 row 4).

---

## 10. The single `used_days` writer

**`LeaveBalanceRepository.incrementUsedDays` is called from exactly one place — S-5's `approve`.** `services.md:248` records the increment called from exactly one place, and `unit-of-work.md` §6.3.5 row 14 names U-5 the sole writer.

| Rule | Statement | Trace |
|------|-----------|-------|
| Only on approval | `used_days` changes **only** on the transition to `APPROVED` | INV-8 · SR-03 · D-P1-09 |
| By the split total | It changes by exactly the sum of that request's split rows | INV-8 |
| Never below zero | `opening_days − used_days ≥ 0` at every commit | INV-3 |
| Nothing on rejection | A rejection touches no balance row | SR-03 |
| Nothing on cancellation | Nothing was reserved, so nothing is released | SR-03 · SR-08 |

**U-1 owns the accessor; U-5 owns the call.**

---

## 11. What this model does not decide

| Not decided | Why |
|-------------|-----|
| **The exact call count of `incrementUsedDays` per approval** | The design derives one call per split row from the approved `incrementUsedDays(balanceId, days)` signature and the split row's not-null `balance_id`. **No approved source states the call count explicitly.** The **total** movement is fixed by INV-8 either way |
| **The order of the non-pending rows behind "pending first"** | SRS §2.4 fixes *pending first*; no approved source fixes what orders the rest |
| **Which sort fields the team list accepts** | SRS §2.1 requires lists to be *sortable*; no approved source names a sort field |
| **Which statuses block the overlap re-check** | Carried forward from U-2's plan — no approved source states it. The engine takes the candidate list it is given, so the answer changes one service-layer filter and no domain rule |
| The transaction isolation level | Carried forward from U-1's plan — the row lock, not the isolation level, is the approved mechanism |
| The default `pageSize` and its maximum | No approved value |
| The file paths of C-6 and S-5 | `unit-of-work.md` §5.3 records that no approved document fixes them |
| The test-runner choice | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `business-logic-model.md` for U-5.**
