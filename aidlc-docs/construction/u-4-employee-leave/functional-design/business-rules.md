# Business Rules — U-4 Employee Leave

**Stage:** Construction — Functional Design
**Unit:** U-4 Employee Leave
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-4-employee-leave-functional-design-plan.md`

> Every rule below is **read from an approved artefact**. Nothing here creates a requirement, an invariant or a field. The unit boundary conditions are `unit-of-work.md` §6.3.4, carried verbatim as executable checks.

---

## 1. The unit boundary conditions — as executable checks

`unit-of-work.md` §6.3.4 states fourteen. Each is restated here as a check that can be verified, with its trace.

| # | Boundary condition (approved) | The executable check | Traces to |
|---|-------------------------------|----------------------|-----------|
| 1 | **T-1 encloses** the overlap test, the per-year sufficiency test, the request insert and the split-row inserts — and nothing else | A submission's writes are exactly the request row and its split rows; no other write occurs inside the transaction | `services.md` §5.1 · `component-dependency.md` constraint 10 |
| 2 | T-1's two refusals run **before** the first write, so a refused submission writes nothing at all | A refused submission leaves no request row and no split row — not even one to roll back | `services.md` §5.1 |
| 3 | **T-1 touches no balance row** — nothing is reserved at submission | No `LeaveBalance` row's `opening_days` or `used_days` changes on submission | SR-03 · D-P1-09 |
| 4 | The request and its split rows land together — the request never exists without its splits | After T-1 commits, `count(splits) ≥ 1` and the sum of their `working_days` equals the request's `working_days` | INV-1 |
| 5 | **T-3 encloses** the pending check and the status write, and touches no balance row | A cancellation changes exactly one `status` value and no balance row | `services.md` §5.3 · SR-08 |
| 6 | A cancelled request is **retained** with status `CANCELLED`; nothing is released, because nothing was reserved | The row still exists after cancellation, with `status = CANCELLED` and its decided fields null | SR-08 · INV-9 · D-P1-08 |
| 7 | The preview creates **nothing** and takes **no** transaction; it is not request-scoped, because no `LeaveRequest` exists at the moment the preview is shown | After any number of previews, no request row, no split row and no balance change exists; the endpoint path carries no `:id` | SRS §2.3 · UX-01 · `services.md` §5.4 |
| 8 | The preview and the submission call the **same** `domain/` functions — one rule, not two copies | Both call `WorkingDayEngine.count` and `WorkingDayEngine.splitByYear`; no second implementation exists | SRS §2.3 · NFR-19 |
| 9 | Insufficient balance at submission answers **409**; overlap at submission answers **409**; a malformed body answers **422** naming the bad field | Each refusal answers its fixed status, and the 422 payload's `field` names the offending input | D-P1-40 · SR-04 · SR-07 · NFR-07 |
| 10 | A request from another employee answers **404**; a cancel after a decision answers **409** | An ownership failure and a non-existent request answer the same 404; a cancellation of a decided request answers 409 | NFR-13 · SR-14 · SR-08 |
| 11 | Every list is paged, sortable and filterable | Every list response is `{ items, page, pageSize, total }`. **Which sort fields it accepts is not fixed** — see §8 | FR-12 · NFR-01 |
| 12 | The employee's balance read returns opening days, used days and remaining, per leave type and per year, and **never** another employee's balance | `LeaveBalanceView` carries all three figures, and the filter is the actor's id — never the query | `components.md` C-5 · NFR-13 |
| 13 | The working-day count is **backend-only** — the browser never computes it | No function in `web/` counts working days | Q10's answer · `components.md` C-4 |
| 14 | U-4 **reads** the balance and never writes `used_days` | No accessor on U-4's paths calls `LeaveBalanceRepository.incrementUsedDays` | SR-03 · `services.md:248` |

---

## 2. The transaction rules

### 2.1 T-1 — Submission

| Rule | Statement | Trace |
|------|-----------|-------|
| What it encloses | The overlap test, the per-year sufficiency test, the request insert and the split-row inserts | `services.md` §5.1 |
| What it guarantees | The request is created **only** if both refusals pass | `services.md` §5.1 |
| No reservation | **No balance row is touched** — nothing is reserved | SR-03 |
| Atomicity of the splits | The split rows and the request land together — the request never exists without its splits | INV-1 |
| The order | The two refusals run **before** the first write | `services.md` §5.1 |

### 2.2 T-3 — Cancellation

| Rule | Statement | Trace |
|------|-----------|-------|
| What it encloses | The pending check and the status write | `services.md` §5.3 |
| Retention | The record is **retained** with status `CANCELLED` | SR-08 · INV-9 · D-P1-08 |
| Nothing released | Because nothing was reserved at submission, there is nothing to release | SR-03 |
| Not a deletion | Cancellation is a status change; no delete path exists anywhere in the application | INV-9 |

### 2.3 The third boundary is not here

**T-2 Approval is U-5's.** T-1, T-2 and T-3 are the only three transaction boundaries in the system, and **the preview, the rejection and the letter are explicitly not transactions** (`component-dependency.md` constraint 10 · `services.md` §5.4).

---

## 3. The submission rules

### 3.1 The order is the answer

| # | Step | Refusal |
|---|------|---------|
| 1 | Validate the draft | **422** |
| 2 | Count the working days | 422 if `end < start` |
| 3 | Split by year | — |
| 4 | Read the employee's existing requests | — |
| 5 | **Assert no overlap** | **409** |
| 6 | Read the balances for the affected years | — |
| 7 | **Assert sufficient per year** | **409** |
| 8 | Insert the request | — |
| 9 | Insert the year-split rows | — |
| | Commit | |

**Both refusals run before the first write.** A refused submission writes nothing at all (`services.md` §3.1).

### 3.2 Per-year sufficiency, never a total

**A request spanning two years must have enough in each year it touches.** If any one year is short, the **whole** request is refused — there is **no partial approval** (SR-04, SR-05 · D-P1-02).

### 3.3 The split row's `balance_id`

| Rule | Statement | Trace |
|------|-----------|-------|
| Not null | `LeaveRequestYearSplit.balance_id` is **not null** → `LeaveBalance` | SRS §3.5 · REL-7 |
| Where it comes from | T-1's step 6 — the per-year `LeaveBalanceRepository.find` | `services.md` §4.3 |
| What it means | The split row points at the balance its year would be deducted from; the approval deducts from exactly that row | `component-methods.md` §15 |
| Uniqueness | `(leave_request_id, leave_year)` is unique | SRS §3.5 |

### 3.4 The missing balance row is a seed precondition

**INV-2** states that every request's employee has a balance row for each leave type and each calendar year the request touches. **SR-06** states the balance rows are seed-written with **no runtime insert path**.

**The invariant is therefore a seed precondition, not a runtime branch.** No approved source states what the endpoint answers if the precondition does not hold, so **no refusal is invented**. See §8.

---

## 4. The preview rules

| Rule | Statement | Trace |
|------|-----------|-------|
| Creates nothing | No request, no split row, no balance write | SRS §2.3 · `services.md` §4.3 |
| No transaction | Read-only | `services.md` §5.4 |
| Not request-scoped | No `LeaveRequest` exists at the moment the preview is shown, so a `:id` would have no value to bind to | SRS §2.3 |
| Does not refuse on overlap | A refusal with a status code inside a preview would make the preview **a second submission path** | Q4's answer · `services.md` §4.3 |
| Does not refuse on insufficient balance | As above — it *reports* the figures | Q4's answer |
| The reason is not needed | SRS §2.3 states the preview takes `leave_type_id`, `start_date` and `end_date`; the reason is not needed to compute the figures | SRS §2.3 |
| The figures are the same | The preview and the submission call the **same** `domain/` functions — one rule, not two copies | SRS §2.3 · NFR-19 |
| The browser never counts | The web part sends the dates and renders what comes back | `application-design.md` §6.10 |

---

## 5. The ownership and access rules

### 5.1 The actor's id is the only filter on `listOwn`

**The query carries `{ page, pageSize, status?, year? }` and never an employee id**, so a caller cannot widen the result by asking (`component-methods.md` §5 · `services.md` §4.3).

### 5.2 The object-level check runs twice

| Layer | Method | When |
|-------|--------|------|
| The route boundary | `OwnershipGuard.resolveOwner` | Before the service is entered |
| The service | `IdentityService.assertOwns` | **Immediately before the write** |

**The service's check is the one that cannot be skipped** (Q1's answer · `services.md` §3.3).

**`listOwn` needs no per-record check**, because the actor's id *is* the filter. **`preview` and `submit` need none**, because no record is addressed.

### 5.3 Another user's record answers 404, never 403

**The system does not confirm that the record exists.** The guard's `resolveOwner` and the service's `assertOwns` raise the **same** `NotFoundError` for "does not exist" and for "may not see it" — the two are indistinguishable to the caller (NFR-13 · SR-14 · SRS §2.1).

---

## 6. The status-code rules

| Condition | Code | Reason code | `field` present |
|-----------|------|-------------|-----------------|
| Insufficient balance at submission | **409** | `INSUFFICIENT_BALANCE` | no |
| Overlap at submission | **409** | `OVERLAP` | no |
| Cancel after a decision | **409** | the request is not pending | no |
| A malformed body, or a missing field | **422** | — | **yes** |
| `end_date` before `start_date` | **422** | — | **yes**, naming `end_date` |
| Another employee's request — or one that does not exist | **404** | — | no |
| No valid credential | **401** | — | no |
| Successful submit | **201** | — | — |
| Successful preview / cancel / list / detail | **200** | — | — |

**The 409 is shared by three distinct reasons**, and the reason code distinguishes them in the payload (`component-methods.md` §1.2 note).

**No service chooses a status code.** The boundary and C-15 do.

---

## 7. The deactivation rule

**D-P1-42 fixes that deactivation grants and removes no permission and leaves visibility unchanged.** An already-issued token keeps working; the employee keeps read access and their own leave actions; the manager's pending list and the decider information still show them (`unit-of-work.md` §6.3.3 row 4 · SRS §3.1).

**Nothing changes for an inactive employee's requests.**

---

## 8. What this document does not decide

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

**End of `business-rules.md` for U-4.**
