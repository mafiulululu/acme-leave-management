# Business Logic Model — U-4 Employee Leave

**Stage:** Construction — Functional Design
**Unit:** U-4 Employee Leave
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-4-employee-leave-functional-design-plan.md`
**Owns:** **C-4** Leave Requests (employee) · **C-5** Balances (employee) · **S-3** `EmployeeRequestsService` · **S-4** `EmployeeBalancesService`
**Transactions:** **T-1** Submission · **T-3** Cancellation
**Depends on:** U-1, U-2, U-3
**The one write it must never make:** `used_days`. U-4 **reads** the balance; the only write in the system is in U-5

> This document writes **design**, never **new rules**. Every rule is read from an approved artefact and cited. Where an approved source is silent, the silence is recorded rather than filled.

---

## 1. What this unit is

U-4 is the employee's own surface — **their requests and their balances** — including the two transactions that write a request.

| Component / service | Endpoints | Kind |
|---------------------|-----------|------|
| **C-4** / **S-3** `EmployeeRequestsService` | `GET /api/leave-requests`, `GET /api/leave-requests/:id`, `POST /api/leave-requests/preview`, `POST /api/leave-requests`, `POST /api/leave-requests/:id/cancel` | Query + Command |
| **C-5** / **S-4** `EmployeeBalancesService` | `GET /api/balances` | Query |

**Six endpoints.** No endpoint is served by two services, and no service method serves two endpoints.

---

## 2. `EmployeeRequestsService.listOwn(actor, query)`

| | |
|---|---|
| **Endpoint** | `GET /api/leave-requests` |
| **Reads** | `LeaveRequestRepository.listByEmployee` |
| **Calls** | — |
| **Transaction** | None |
| **Raises** | — |

**The algorithm.**

| # | Step |
|---|------|
| 1 | Take `actor.id` — **the actor's id is the only source of the filter, never the query** |
| 2 | Call `LeaveRequestRepository.listByEmployee(actor.id, query)` with `query: { page, pageSize, status?, year? }` |
| 3 | Map each row to `LeaveRequestSummary` |
| 4 | Return `PagedResult<LeaveRequestSummary>` |

**The query never carries an employee id.** A caller cannot widen the result by asking (`component-methods.md` §5 · `services.md` §4.3).

**`LeaveRequestSummary` carries no `reason`.** SRS §3.3 keeps the reason out of the list and shows it in the detail view (D-P1-22).

---

## 3. `EmployeeRequestsService.getOwn(actor, requestId)`

| | |
|---|---|
| **Endpoint** | `GET /api/leave-requests/:id` |
| **Reads** | `LeaveRequestRepository.findById`, `LeaveRequestYearSplitRepository.listByRequest` |
| **Calls** | `IdentityService.assertOwns` (the service-level ownership check — Q1's answer) |
| **Transaction** | None |
| **Raises** | `NotFoundError` (404) |

**The algorithm.**

| # | Step | Refusal |
|---|------|---------|
| 1 | `LeaveRequestRepository.findById(requestId)` | — |
| 2 | `IdentityService.assertOwns(actor, request)` | **404** — another employee's request, or one that does not exist. **The two are indistinguishable to the caller** |
| 3 | `LeaveRequestYearSplitRepository.listByRequest(requestId)` | — |
| 4 | Return `LeaveRequestDetail` — the request, its year splits, and the decider's comment when there is one | — |

**The service-level check runs immediately before the read is returned**, and it is the one that cannot be skipped (Q1's answer · `services.md` §3.3).

---

## 4. `EmployeeRequestsService.preview(actor, draft)`

| | |
|---|---|
| **Endpoint** | `POST /api/leave-requests/preview` |
| **Reads** | `LeaveRequestRepository.listByEmployee`, `LeaveBalanceRepository.find` |
| **Calls** | `WorkingDayEngine.count`, `WorkingDayEngine.splitByYear`, `BalanceEngine.remaining`, `BalanceEngine.project` |
| **Transaction** | **None — read-only** |
| **Raises** | `ValidationError` (422) — the end date precedes the start date |

### 4.1 The algorithm

| # | Step |
|---|------|
| 1 | Validate the draft's dates — `end < start` raises `ValidationError` naming `end_date` |
| 2 | `WorkingDayEngine.count(startDate, endDate)` → `workingDays` |
| 3 | `WorkingDayEngine.splitByYear(startDate, endDate)` → `yearSplits` |
| 4 | `LeaveRequestRepository.listByEmployee(actor.id, …)` — read, see §4.3 |
| 5 | For each touched year, `LeaveBalanceRepository.find(actor.id, leaveTypeId, year)` |
| 6 | `BalanceEngine.remaining(openingDays, usedDays)` → the current remaining per year |
| 7 | `BalanceEngine.project(splits, snapshots)` → `{ year, current, projected }[]` |
| 8 | Return `LeaveRequestPreview` |

### 4.2 What the preview does not do

| Not done | Why |
|----------|-----|
| **No transaction** | Read-only (SRS §2.3 · `services.md` §5.4) |
| **Creates no request** | The preview exists *before any request exists* |
| **Creates no split row** | As above |
| **Writes no balance row** | As above |
| **Does not refuse on overlap** | A refusal with a status code inside a preview would make the preview **a second submission path** — the exact thing Q4's answer rules out |
| **Does not refuse on insufficient balance** | As above. It *reports* the figures |
| **Is not request-scoped** | No `LeaveRequest` exists at the moment the preview is shown, so a `:id` would have no value to bind to |

### 4.3 An unexplained read — recorded, not filled

`services.md` §4.3 lists `LeaveRequestRepository.listByEmployee` in `preview`'s **Reads** row, but its **Calls** row contains **no** overlap assertion, and the same section states the preview does not refuse on overlap.

**No approved source states what the read is for, and none is invented.** The read is carried in the contract as approved. See §11.

### 4.4 The figures are the same figures

**The preview and the submission compute the same figures because they are the same functions, not two implementations that agree.** `submit` calls `WorkingDayEngine.count` and `WorkingDayEngine.splitByYear` exactly as `preview` does. There is **no dry-run flag** on `submit`; the two are separate workflows sharing one calculation (SRS §2.3 · NFR-19 · `application-design.md` §6.4 · `unit-of-work.md` §6.3.4 row 8).

---

## 5. `EmployeeRequestsService.submit(actor, draft)` — T-1

| | |
|---|---|
| **Endpoint** | `POST /api/leave-requests` |
| **Reads** | `LeaveRequestRepository.listByEmployee`, `LeaveBalanceRepository.find` |
| **Calls** | `WorkingDayEngine.count`, `WorkingDayEngine.splitByYear`, `OverlapEngine.assertNoOverlap`, `BalanceEngine.assertSufficient` |
| **Writes** | `LeaveRequestRepository.insert`, `LeaveRequestYearSplitRepository.insertMany` |
| **Transaction** | **T-1** |
| **Raises** | `ValidationError` (422); `ConflictError` (409) — overlap or insufficient balance |
| **Success status** | **201** |

### 5.1 The nine steps, in order

`services.md` §3.1's submission sequence, verbatim.

| # | Step | Source | Refusal |
|---|------|--------|---------|
| 1 | Validate the draft | boundary + `ValidationError` | **422** on a bad field |
| 2 | Count the working days | `WorkingDayEngine.count` | 422 if `end < start` |
| 3 | Split by year | `WorkingDayEngine.splitByYear` | — |
| 4 | Read the employee's existing requests | `LeaveRequestRepository.listByEmployee` | — |
| 5 | **Assert no overlap** | `OverlapEngine.assertNoOverlap` | **409** |
| 6 | Read the balances for the affected years | `LeaveBalanceRepository.find` | — |
| 7 | **Assert sufficient per year** | `BalanceEngine.assertSufficient` | **409** |
| 8 | Insert the request | `LeaveRequestRepository.insert` | — |
| 9 | Insert the year-split rows | `LeaveRequestYearSplitRepository.insertMany` | — |
| | **Commit** | | |

**Steps 5 and 7 are the two refusals, and both run before the first write.** A refused submission writes nothing at all — not even a row to roll back (`services.md` §3.1, §5.1 · `unit-of-work.md` §6.3.4 row 2).

### 5.2 What T-1 encloses — and nothing else

| Enclosed | Not enclosed |
|----------|--------------|
| The overlap test | Any balance write |
| The per-year sufficiency test | The validation (step 1, before the transaction) |
| The request insert | The working-day count (pure, before the transaction) |
| The split-row inserts | — |

**T-1 touches no balance row.** Nothing is reserved at submission (SR-03 · D-P1-09 · `unit-of-work.md` §6.3.4 row 3).

**T-1 is one of exactly three transaction boundaries in the system** (`component-dependency.md` constraint 10).

### 5.3 Where each split row's `balance_id` comes from

`LeaveRequestYearSplit.balance_id` is **not null** → `LeaveBalance` (SRS §3.5 · REL-7).

**T-1's step 6 is therefore not only the sufficiency read — it is also where each split row's `balance_id` comes from.** The per-year `LeaveBalanceRepository.find(employeeId, leaveTypeId, leaveYear)` returns the balance row; the split row for that year points at it.

**The split row points at the balance its year would be deducted from**, and the approval later deducts from exactly that row (`component-methods.md` §15 · `services.md` §4.3).

### 5.4 The missing-balance-row case — a seed precondition, not a branch

**INV-2** states that every request's employee *has* a balance row for each leave type and each calendar year the request touches. **SR-06** states that the balance rows are seed-written with **no runtime insert path**.

**The invariant is therefore a seed precondition, not a runtime branch.** No approved source states what the endpoint answers if the precondition does not hold, so **no refusal is invented**. See §11.

---

## 6. `EmployeeRequestsService.cancel(actor, requestId)` — T-3

| | |
|---|---|
| **Endpoint** | `POST /api/leave-requests/:id/cancel` |
| **Reads** | `LeaveRequestRepository.findById` |
| **Calls** | `IdentityService.assertOwns`, `RequestLifecycle.assertCancellable` |
| **Writes** | `LeaveRequestRepository.updateStatus` |
| **Transaction** | **T-3** |
| **Raises** | `NotFoundError` (404); `ConflictError` (409) |
| **Success status** | **200** |

### 6.1 The four steps, in order

| # | Step | Refusal |
|---|------|---------|
| 1 | `LeaveRequestRepository.findById(requestId)` | — |
| 2 | `IdentityService.assertOwns(actor, request)` | **404** — another employee's, or one that does not exist |
| 3 | `RequestLifecycle.assertCancellable(request.status)` | **409** — unless the status is `PENDING` |
| 4 | `LeaveRequestRepository.updateStatus(requestId, CANCELLED)` — inside T-3 | — |

### 6.2 What T-3 encloses

**The pending check and the status write — and nothing else.** No balance row is touched (`services.md` §5.3 · SR-08 · `unit-of-work.md` §6.3.4 row 5).

### 6.3 A cancelled request releases nothing

**Nothing was reserved at submission, so there is nothing to release.** The status becomes `CANCELLED`, the record is **retained**, and no balance row is touched (SR-03, SR-08, SR-12 · INV-9 · `unit-of-work.md` §6.3.4 row 6).

**Cancellation is a status change, not a deletion.** There is no delete path anywhere in the application.

---

## 7. `EmployeeBalancesService.listOwn(actor, query)`

| | |
|---|---|
| **Endpoint** | `GET /api/balances` |
| **Reads** | `LeaveBalanceRepository.listByEmployee` |
| **Calls** | `BalanceEngine.remaining` |
| **Transaction** | None |
| **Raises** | — |

**The algorithm.**

| # | Step |
|---|------|
| 1 | `LeaveBalanceRepository.listByEmployee(actor.id, query)` with `query: { page, pageSize, year? }` |
| 2 | For each row, `BalanceEngine.remaining(openingDays, usedDays)` → `remainingDays` |
| 3 | Return `PagedResult<LeaveBalanceView>` |

**`remainingDays` comes from the balance engine**, so the figure the employee sees is produced by the same rule the sufficiency test uses — never by an arithmetic expression in the service (`component-methods.md` §6 · `services.md` §4.4).

**The result is always the actor's own.** It never returns another employee's balance (NFR-13 · `unit-of-work.md` §6.3.4 row 12).

---

## 8. The status codes this unit answers

| Condition | Code | Raised by |
|-----------|------|-----------|
| Insufficient balance at submission | **409** | `BalanceEngine.assertSufficient` → `ConflictError` |
| Overlap at submission | **409** | `OverlapEngine.assertNoOverlap` → `ConflictError` |
| Cancel after a decision | **409** | `RequestLifecycle.assertCancellable` → `ConflictError` |
| A malformed body, or a missing field | **422**, naming the bad field | `ValidationError` |
| `end_date` before `start_date` | **422**, naming `end_date` | `ValidationError` |
| Another employee's request — or one that does not exist | **404** | `NotFoundError` — **the two are indistinguishable to the caller** |
| No valid credential | **401** | `UnauthenticatedError` |
| Successful submit | **201** | — |
| Successful preview / cancel / list / detail | **200** | — |

**No service chooses a status code.** The boundary and C-15 do (`component-methods.md` conventions 2, 3 · §1.2, §1.3).

---

## 9. The object-level check on this unit's routes

**Applied twice** — the guard at the route boundary, and `IdentityService.assertOwns` inside the service immediately before the write (`component-methods.md` §3 · `services.md` §3.3).

| Method | Guard | Service check |
|--------|-------|---------------|
| `listOwn` | route role | **not needed** — the actor's id is the filter, so no per-record check exists to make |
| `getOwn` | route role + ownership | `assertOwns` |
| `preview` | route role | **not needed** — no record is addressed |
| `submit` | route role | **not needed** — nothing is addressed; the request is created for the actor |
| `cancel` | route role + ownership | `assertOwns`, immediately before the write |

---

## 10. The browser never computes a working-day count

**The working-day rule is backend-only.** The web part sends the dates to `POST /api/leave-requests/preview` and renders what comes back. There is no client-side working-day function anywhere in `web/` (`application-design.md` §6.10 · `components.md` §3 W-2 · `unit-of-work.md` §6.3.4 row 13).

This is what makes *"one rule wherever it is displayed"* enforceable rather than aspirational.

---

## 11. What this model does not decide

| Not decided | Why |
|-------------|-----|
| **What the endpoint answers when a touched year has no balance row** | INV-2 makes the row's existence a seed precondition and SR-06 gives no runtime insert path, so the case is outside the approved model. **No refusal is invented** |
| **Why `preview` reads `LeaveRequestRepository.listByEmployee`** | `services.md` §4.3 lists the read in `preview`'s **Reads** row, but its **Calls** row contains no overlap assertion and the same section states the preview does not refuse on overlap. **No approved source states what the read is for, and none is invented** |
| **Which sort fields the lists accept** | SRS §2.1 requires lists to be *sortable*, but no approved source names a sort field or a default order for the employee's own list |
| The default `pageSize` and its maximum | No approved value |
| The file paths of C-4, C-5, S-3 and S-4 | `unit-of-work.md` §5.3 records that no approved document fixes them |
| The test-runner choice | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `business-logic-model.md` for U-4.**
