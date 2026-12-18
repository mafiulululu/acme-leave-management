# Business Rules — U-5 Manager Decisions

**Stage:** Construction — Functional Design
**Unit:** U-5 Manager Decisions
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-5-manager-decisions-functional-design-plan.md`

> Every rule below is **read from an approved artefact**. Nothing here creates a requirement, an invariant or a field. The unit boundary conditions are `unit-of-work.md` §6.3.5, carried verbatim as executable checks.

---

## 1. The unit boundary conditions — as executable checks

`unit-of-work.md` §6.3.5 states fourteen. Each is restated here as a check that can be verified, with its trace.

| # | Boundary condition (approved) | The executable check | Traces to |
|---|-------------------------------|----------------------|-----------|
| 1 | **T-2 encloses** the pending check, the self-approval check, the row lock, the sufficiency re-check, the overlap re-check, the decision write and the `used_days` increments — in the fixed order of §3.5 | The nine steps run in the approved order; no step is reordered or moved outside the transaction | `services.md` §5.2 · `component-dependency.md` constraint 10 |
| 2 | The balance rows are **locked before they are read**, so the read cannot return a value another transaction has already changed | `findForUpdate` executes before `find`; a read taken before the lock would defeat the arrangement | `services.md` §5.2 |
| 3 | There is **no pre-check outside the transaction** | No sufficiency or overlap check runs before the transaction opens | Q5's answer · `services.md` §5.2 |
| 4 | `decided_by_id ≠ employee_id` — a manager can never decide their own request; the check lives in the service, inside the transaction | `assertDecidableBy` raises 409 when the actor is the request's own employee, and it runs inside T-2 | INV-5 · BR-9 |
| 5 | The balance never goes below zero, **including under concurrent approvals** | Two concurrent approvals of the same employee's requests leave `opening_days − used_days ≥ 0`; the second refuses with 409 | INV-3 · SR-04 · FR-03 |
| 6 | `used_days` changes **only** on the transition to `APPROVED`, and by exactly the sum of that request's split rows | No rejection, cancellation or submission changes `used_days`; an approval changes it by exactly the split total | INV-8 · SR-03 · D-P1-09 |
| 7 | The request's decided fields and its balance deduction land **together** | After T-2 commits, a request with status `APPROVED` carries both decided fields **and** the incremented balance; after a rollback, neither | INV-7 · `services.md` §5.2 |
| 8 | Insufficient balance at approval answers **409**; the overlap re-check answers **409**; self-approval answers **409**; a non-manager role answers **403** | Each refusal answers its fixed status | D-P1-40 · SR-04 · SR-09 · NFR-06 |
| 9 | A rejection **requires** a comment — **422** without one; an approval may carry one | `reject` with an absent or empty comment answers 422; `approve` with no comment answers 200 | SR-10 · INV-6 · D-P1-16 |
| 10 | The comment is stored on the request and is **not** in the letter | `manager_comment` is on the request row and is absent from all seven letter fields | SR-10 · D-P1-16 |
| 11 | The decision view shows the **current** and the **projected** balance per affected year, computed in the service layer | `TeamRequestDetail.balances` carries `{ year, current, projected }` per affected year, produced by `BalanceEngine.project` | D-P1-17 · Q6's answer |
| 12 | The team list is **pending first**; the team is one level deep; another team's request answers **404** | `PENDING` rows precede all others; the team holds only direct reports and directly subordinate managers' own requests; another team's request answers 404 | SRS §2.4 · SR-14 · NFR-13 · `components.md` C-2 |
| 13 | Rejection is **not** a transaction — one row write | `reject` opens no transaction and writes exactly one row | `services.md` §5.4 |
| 14 | **U-5 is the sole writer of `used_days`** — `services.md:248` records the increment called from exactly one place, S-5's `approve` | No other unit calls `LeaveBalanceRepository.incrementUsedDays` | `execution-plan.md` §Multi-Module Coordination · SR-03 |

---

## 2. T-2's rules — the order is the answer

### 2.1 The nine fixed steps

| Order | Step | Rule | On refusal |
|-------|------|------|------------|
| 1 | The pending check | SRS §2.4, INV-7 | **409** |
| 2 | The self-approval check | INV-5 | **409** |
| 3 | **Lock the balance rows for the affected years** (`for update`) | — the lock comes first | — |
| 4 | **Read the latest balance** for those years | — | — |
| 5 | The per-year sufficiency validation | SR-04, SR-05, INV-3 | **409** |
| 6 | The overlap re-check | SR-07 | **409** |
| 7 | The status, decider and timestamp write | INV-7 | — |
| 8 | The `used_days` increments | INV-3, INV-8 | — |
| 9 | Commit | INV-3 | — |

### 2.2 Why the lock comes before the read

**If the balance were read first and locked second, another transaction could change the balance in between, and the check would have been made against a value that no longer held.** Locking first means the read at step 4 **cannot** return a value another transaction has already changed.

**The balance row is read twice, deliberately** — once under the lock at step 3, once at step 4 for the value the check uses (`application-design.md` §6.5).

### 2.3 Why there is no pre-check outside the transaction

**A pre-check outside the transaction is exactly the window in which a stale balance passes the check and is then applied.** With every check inside, the check and the deduction see the same data (Q5's answer).

### 2.4 What T-2 guarantees

| # | Guarantee |
|---|-----------|
| 1 | The balance never goes below zero, even under concurrent approvals (INV-3) |
| 2 | The check-and-deduct is **one** atomic operation, not two racing reads |
| 3 | The request's decided fields and its balance deduction land together (INV-7) |

### 2.5 The mechanism is the lock, not the isolation level

The `findForUpdate` lock serialises two concurrent approvals. The second transaction's step-4 read cannot return a value the first has already changed, so its sufficiency test sees the post-deduction balance and refuses with **409** rather than driving the balance negative.

**The isolation level itself is an open parameter carried from U-1's plan.**

---

## 3. The decision rules

### 3.1 The self-approval check

| Rule | Statement | Trace |
|------|-----------|-------|
| What it compares | `actor.id ≠ request.employeeId` | INV-5 · `component-methods.md` §13 |
| **409, not 403** | The actor *does* have the role to decide requests — they may not decide **this** one. SRS §2.5 names the conflict, not the authorisation failure | `component-methods.md` §13 |
| Where it runs | **In the service, inside the transaction**, because it guards a write | INV-5 · `services.md` §5.2 |
| The server refuses it | The refusal does not depend on the UI hiding the button | SRS §2.4 · BR-9 |

### 3.2 The overlap re-check excludes the request being decided

**Otherwise every approval would overlap with itself.** `OverlapEngine.assertNoOverlap` is given the employee's **other** requests, and the candidate is the request's own range (SR-07 · `component-methods.md` §12 · `components.md` C-11 responsibility 2).

**Which statuses block the re-check is not stated by any approved source** — carried forward from U-2. The engine takes the candidate list it is given, so the answer changes one service-layer filter and no domain rule. See §8.

### 3.3 The decided fields are checked before and after the write

`RequestLifecycle.assertDecidedFields` runs on both sides of the write, so an inconsistent pair can never be committed (INV-6, INV-7 · `component-methods.md` §13).

### 3.4 The comment

| Rule | Statement | Trace |
|------|-----------|-------|
| Required on rejection | `RejectionInput: { comment: string }` — **required** | SR-10 · INV-6 · D-P1-16 |
| Optional on approval | `ApprovalInput: { comment? }` — **optional** | SR-10 |
| **422, not 409** | A missing comment is a missing required field, not a conflict | `component-methods.md` §7 |
| Stored on the request | In `manager_comment` | SRS §3.3 |
| **Never in the letter** | It is not among the seven letter fields | D-P1-16 · SRS §3.6 |
| Visible to | The employee and the HR officer, per their access | SRS §3.3 · D-P1-22 |

### 3.5 Rejection is not a transaction

**One row write. Nothing else changes, so there is nothing to make atomic** (`services.md` §5.4 · `unit-of-work.md` §6.3.5 row 13).

**A rejection touches no balance.** Nothing was reserved at submission, so there is nothing to release (SR-03).

---

## 4. The team rules

### 4.1 The team is a filter on the actor

**There is no `teamId` in the query.** `IdentityService.resolveTeam(actor)` resolves the team, and the repository filters on that id set (`component-methods.md` §7 · `services.md` §4.5).

### 4.2 The team is one level deep

| In the team view | Not in the team view |
|------------------|----------------------|
| The direct reports' requests | A subordinate manager's own team's requests |
| The directly subordinate managers' **own** requests | Anything two levels down |

**The subtree does not propagate** (Q2's answer · `components.md` C-2 · `unit-of-work.md` §6.3.3 row 9).

### 4.3 Pending first

**The ordering is part of the endpoint's contract** (SRS §2.4 · FR-11). **The order of the non-pending rows behind "pending first" is not fixed** — see §8.

### 4.4 No `is_active` filter

**D-P1-42 fixes that visibility is unchanged by deactivation** — an inactive user remains visible in the manager's pending list and in decider information (`unit-of-work.md` §6.3.3 row 4).

### 4.5 The summary carries no reason

**SRS §2.4 fixes that the reason is visible only in the detail view, not in the list** (D-P1-22).

### 4.6 The manager's own request

**A manager submits through the employee endpoints; there is no endpoint for the manager's own request.** Their own request is decided by **their line manager**, and the server refuses the self-approval.

**The single top manager has no line manager above them.** By **D-P1-39** the demo seed contains **no leave request from the top manager**, so no request is ever awaiting a decider above them (SRS §2.4 · BR-9 · D-P1-39).

---

## 5. The sole-`used_days`-writer rule

| Rule | Statement | Trace |
|------|-----------|-------|
| One call site | `LeaveBalanceRepository.incrementUsedDays` is called from **exactly one place** — S-5's `approve` | `services.md:248` · `unit-of-work.md` §6.3.5 row 14 |
| Only on approval | `used_days` changes **only** on the transition to `APPROVED` | INV-8 · SR-03 · D-P1-09 |
| By the split total | It changes by exactly the sum of that request's split rows | INV-8 |
| Never below zero | `opening_days − used_days ≥ 0` at every commit | INV-3 |
| Nothing on rejection | A rejection touches no balance row | SR-03 |
| Nothing on cancellation | Nothing was reserved, so nothing is released | SR-03 · SR-08 |
| Nothing on submission | T-1 touches no balance row | SR-03 · D-P1-09 |

**U-1 owns the accessor; U-5 owns the call.**

### 5.1 The call count — derived, not stated

**`incrementUsedDays(balanceId, days)` takes one balance row per call.** A request that touches **n** years touches **n** balance rows, so step 8 makes **n** calls — one per split row, each with that split row's `balance_id` and `working_days`.

**This is derived from the approved signature and the not-null `balance_id` on the split row.** No approved source states the call count explicitly. **INV-8 fixes the total either way** — `used_days` changes by exactly the sum of that request's split rows. See §8.

---

## 6. The status-code rules

| Condition | Code | Reason code | `field` present |
|-----------|------|-------------|-----------------|
| A non-manager role | **403** | — | no |
| Another team's request — or one that does not exist | **404** | — | no |
| The request is not pending | **409** | already decided | no |
| Self-approval | **409** | self-approval | no |
| Insufficient balance at approval | **409** | `INSUFFICIENT_BALANCE` | no |
| The overlap re-check | **409** | `OVERLAP` | no |
| A rejection with no comment | **422** | — | **yes** |
| No valid credential | **401** | — | no |
| Successful approve / reject / list / detail | **200** | — | — |

**The role check precedes the object check** — SRS §2.4 lists 403 before 404 (D-P1-40).

**The 409 is shared by four distinct reasons here**, and the reason code distinguishes them in the payload.

**No service chooses a status code.** The boundary and C-15 do.

---

## 7. The deactivation rule

**D-P1-42 fixes that deactivation grants and removes no permission and leaves visibility unchanged.** An inactive user remains visible in the manager's pending list and in decider information; an inactive manager keeps the access their role already held (`unit-of-work.md` §6.3.3 row 4 · SRS §3.1).

---

## 8. What this document does not decide

| Not decided | Why |
|-------------|-----|
| **The exact call count of `incrementUsedDays` per approval** | Derived from the approved `incrementUsedDays(balanceId, days)` signature and the split row's not-null `balance_id`. **No approved source states the call count explicitly.** The **total** movement is fixed by INV-8 either way |
| **The order of the non-pending rows behind "pending first"** | SRS §2.4 fixes *pending first*; no approved source fixes what orders the rest |
| **Which sort fields the team list accepts** | SRS §2.1 requires lists to be *sortable*; no approved source names a sort field |
| **Which statuses block the overlap re-check** | Carried forward from U-2's plan — no approved source states it. The engine takes the candidate list it is given, so the answer changes one service-layer filter and no domain rule |
| The transaction isolation level | Carried forward from U-1's plan — the row lock, not the isolation level, is the approved mechanism |
| The default `pageSize` and its maximum | No approved value |
| The file paths of C-6 and S-5 | `unit-of-work.md` §5.3 records that no approved document fixes them |
| The test-runner choice | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `business-rules.md` for U-5.**
