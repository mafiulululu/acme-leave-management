# Domain Entities — U-5 Manager Decisions

**Stage:** Construction — Functional Design
**Unit:** U-5 Manager Decisions
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-5-manager-decisions-functional-design-plan.md`

> Every type below is **read from `component-methods.md` §1.1, §7, §11, §12, §13, §15** or from `srs.md` §2.4, §3.3–§3.5. Nothing is added. Where an approved source is silent, the silence is recorded rather than filled.

---

## 1. The shared value types this unit consumes

| Type | Shape | Source |
|------|-------|--------|
| `Actor` | `{ id: UserId, role: Role }` | `component-methods.md` §1.1 |
| `WorkingDate` | a calendar date with no time component | `component-methods.md` §1.1 |
| `LeaveYear` | integer | `component-methods.md` §1.1 |
| `PagedQuery` | `{ page, pageSize, ...filters }` | `component-methods.md` §1.1 |
| `PagedResult<T>` | `{ items: T[], page, pageSize, total }` | `component-methods.md` §1.1 |
| `YearSplit` | `{ year: LeaveYear, workingDays: number }` | `component-methods.md` §10 |
| `BalanceSnapshot` | `{ year: LeaveYear, remainingDays: number }` | `component-methods.md` §11 |
| `BalanceProjection` | `{ year: LeaveYear, current: number, projected: number }` | `component-methods.md` §11 |
| `DateRange` | `{ start: WorkingDate, end: WorkingDate }` | `component-methods.md` §12 |
| `LeaveRequestStatus` | `PENDING` · `APPROVED` · `REJECTED` · `CANCELLED` | SRS §3.3 · D-P1-08 |
| `TeamMembership` | `{ directReports: UserId[], subordinateManagers: UserId[] }` | `component-methods.md` §3 |
| `LeaveRequest` | the request as the lifecycle assertions receive it — at least `{ id, employeeId, status, startDate, endDate }` | `component-methods.md` §13 |

**Convention 7.** Every method that touches a request or a balance receives the `Actor` **explicitly**. There is no ambient "current user".

---

## 2. `TeamRequestSummary` — the team list row

```
{ id: RequestId, leaveTypeCode: string, startDate: WorkingDate, endDate: WorkingDate,
  workingDays: number, status: LeaveRequestStatus, decidedAt?: Instant }
```

| Field | Rule | Source |
|-------|------|--------|
| `id` | The request's `uuid` | SRS §3.3 |
| `leaveTypeCode` | The type's `code` | SRS §3.2 |
| `startDate`, `endDate` | `date` | SRS §3.3 |
| `workingDays` | The computed count, **≥ 0** | SRS §3.3 |
| `status` | One of the four | SRS §3.3 |
| `decidedAt` | **Optional** — present only once decided | SRS §3.3 |

**`component-methods.md` §7 declares `TeamRequestSummary` as a distinct type name but does not enumerate its fields.** The fields above are the approved `LeaveRequestSummary` shape — declared in §5 for C-4's `listOwn` — and **no field is added**.

**It carries no `reason`.** SRS §2.4 fixes that the reason is visible only in the detail view, not in the list (D-P1-22).

**It carries no employee identifier.** No approved source states that the manager's team row carries the employee's identity, and none is invented — see §9.

**`PENDING` rows precede all others.** The ordering is part of the endpoint's contract (SRS §2.4 · FR-11). The order of the non-pending rows behind "pending first" is **not fixed** — see §9.

---

## 3. `TeamRequestDetail` — the decision view

```
{
  id: RequestId,
  leaveTypeCode: string,
  startDate: WorkingDate,
  endDate: WorkingDate,
  workingDays: number,
  status: LeaveRequestStatus,
  reason: string,
  decidedById: UserId | null,
  decidedAt: Instant | null,
  managerComment: string | null,
  yearSplits: { year: LeaveYear, workingDays: number }[],
  balances: { year: LeaveYear, current: number, projected: number }[]
}
```

| Field | Rule | Source |
|-------|------|--------|
| `reason` | **Present here, absent from the summary.** SRS §2.4 fixes that the reason is visible only in the detail view (D-P1-22) | SRS §2.4, §3.3 |
| `decidedById` | Null **iff** the status is `PENDING` (INV-7) | SRS §3.3 |
| `decidedAt` | Null **iff** the status is `PENDING` (INV-7) | SRS §3.3 |
| `managerComment` | Required when `REJECTED` (INV-6); optional when approved | SRS §3.3 · D-P1-16 |
| `yearSplits` | One entry per touched year; **the sum equals `workingDays`** (INV-1) | SRS §3.5 · `component-methods.md` §10 |
| **`balances`** | **`{ year, current, projected }[]` — one entry per affected year** | `component-methods.md` §7 · D-P1-17 |

**`balances` is what makes this type distinct from `LeaveRequestDetail`.** `component-methods.md` §7 declares it for `getTeamRequest`: *"the request, its year splits, and `balances: { year, current, projected }[]` — the **current** remaining balance and the balance **projected** after approval, per affected year"*.

**`current` is the remaining balance now; `projected` is `current − workingDays` for that year.** Both come from `BalanceEngine.project` — never from an arithmetic expression assembled in the service and never from the browser (Q6's answer · D-P1-17).

**`projected` may be negative.** `BalanceEngine.project` never refuses; it reports what the balance *would* be (`component-methods.md` §11).

**Returned by** `getTeamRequest`, `approve` and `reject` — the three methods whose `Output` row names `TeamRequestDetail` (`component-methods.md` §7).

**`reject`'s output is named `TeamRequestDetail`** — the request with status `REJECTED`, the decider and the comment. **The `balances` entries after a rejection are unchanged from the current balance**, because a rejection touches no balance row (SR-03).

---

## 4. The decision inputs

### 4.1 `ApprovalInput`

```
{ comment?: string }
```

| Field | Rule | Source |
|-------|------|--------|
| `comment` | **Optional** — an approval may carry one | SR-10 · `component-methods.md` §7 |

**A missing comment on an approval is not a refusal.** `approve` with no comment answers **200**.

### 4.2 `RejectionInput`

```
{ comment: string }
```

| Field | Rule | Source |
|-------|------|--------|
| `comment` | **Required** — non-empty | SR-10 · INV-6 · D-P1-16 · `component-methods.md` §7 |

**A missing or empty comment answers 422**, and the payload's `field` names it. It is a missing required field, not a conflict — `UnprocessableError` → **422**, never 409 (`component-methods.md` §1.2, §7).

### 4.3 The comment's storage and reach

| Rule | Statement | Source |
|------|-----------|--------|
| Where it is stored | On the request, in `manager_comment` | SRS §3.3 |
| Required when rejected | `status = REJECTED` ⇒ non-null comment | INV-6 · D-P1-16 |
| Optional when approved | An approval may carry one | SR-10 |
| **Never in the letter** | The manager's comment is **not** among the seven letter fields | D-P1-16 · SRS §3.6 |
| Who sees it | The employee and the HR officer, per their access | SRS §3.3 · D-P1-22 |

---

## 5. The team types

### 5.1 `TeamMembership`

```
{ directReports: UserId[], subordinateManagers: UserId[] }
```

**Produced by `IdentityService.resolveTeam(actor)`** (`component-methods.md` §3). `directReports` is every user whose `manager_id` is this manager; `subordinateManagers` is the subset of those whose role is `MANAGER`.

| In the team view | Not in the team view |
|------------------|----------------------|
| The direct reports' requests | A subordinate manager's own team's requests |
| The directly subordinate managers' **own** requests | Anything two levels down |

**The subtree does not propagate** — the implementation is a single query on `manager_id`, not a recursive traversal (Q2's answer · `component-methods.md` §3 · `unit-of-work.md` §6.3.3 row 9).

### 5.2 There is no `teamId` in the query

**The team is a filter on the actor, not a parameter.** `listTeam`'s query is `{ page, pageSize, status?, year? }` — the team id set comes from `resolveTeam(actor)` and is never supplied by the caller (`component-methods.md` §7 · `services.md` §4.5).

---

## 6. The query shapes

### 6.1 `listTeam`

```
{ page: number, pageSize: number, status?: LeaveRequestStatus, year?: LeaveYear }
```

**The query carries no team id and no employee id.** The actor's team is the only source of the filter.

### 6.2 The sort fields — not fixed

SRS §2.1 requires lists to be **sortable**, but **no approved source names a sort field or a default order** for the team list. The design records the obligation and invents no field. See §9.

---

## 7. The balance movement this unit owns

`LeaveBalanceRepository.incrementUsedDays(balanceId, days)` — **called from exactly one place in the system, S-5's `approve`** (`services.md:248` · `unit-of-work.md` §6.3.5 row 14).

| Rule | Statement | Source |
|------|-----------|--------|
| Only on approval | `used_days` changes **only** on the transition to `APPROVED` | INV-8 · SR-03 · D-P1-09 |
| By the split total | It changes by exactly the sum of that request's split rows | INV-8 |
| Never below zero | `opening_days − used_days ≥ 0` at every commit | INV-3 |
| Nothing on rejection | A rejection touches no balance row | SR-03 |
| Nothing on cancellation | Nothing was reserved, so nothing is released | SR-03 · SR-08 |
| Nothing on submission | T-1 touches no balance row | SR-03 · D-P1-09 |

**U-1 owns the accessor; U-5 owns the call.**

### 7.1 The call count — derived, not stated

**`incrementUsedDays(balanceId, days)` takes one balance row per call.** A request that touches **n** years touches **n** balance rows, so T-2's step 8 makes **n** calls — one per split row, each with that split row's `balance_id` and `working_days`.

**This is derived from the approved signature and the not-null `balance_id` on the split row.** No approved source states the call count explicitly. **INV-8 fixes the total either way.** See §9.

### 7.2 The locking accessor this unit calls

`LeaveBalanceRepository.findForUpdate(employeeId, leaveTypeId, leaveYear)` — one balance, **with the row lock**, inside T-2. It is a **named method**, not an option on a general read, so the lock cannot be reached by accident from anywhere else (`component-methods.md` §15).

---

## 8. The typed errors this unit raises

| Error | Status | Raised by | Reason code | `field` |
|-------|--------|-----------|-------------|---------|
| `ForbiddenRoleError` | **403** | the route's role guard — the actor is not a manager | — | no |
| `NotFoundError` | **404** | the team access check — another team's request, or one that does not exist | — | no |
| `ConflictError` | **409** | `RequestLifecycle.assertPending` — the request is not pending | already decided | no |
| `ConflictError` | **409** | `RequestLifecycle.assertDecidableBy` — self-approval | self-approval | no |
| `ConflictError` | **409** | `BalanceEngine.assertSufficient` | `INSUFFICIENT_BALANCE` | no |
| `ConflictError` | **409** | `OverlapEngine.assertNoOverlap` | `OVERLAP` | no |
| `UnprocessableError` | **422** | the comment check on a rejection | — | **yes** |
| `UnauthenticatedError` | **401** | the route's guard | — | no |

**No service chooses a status code.** The boundary and C-15 do (`component-methods.md` conventions 2, 3 · §1.2, §1.3).

**The 404 is indistinguishable.** "Does not exist" and "may not see it" raise the same `NotFoundError`, so the system does not confirm that the record exists (NFR-13 · SR-14).

**The role check precedes the object check** — SRS §2.4 lists 403 before 404 (D-P1-40).

---

## 9. The four endpoints

| Method | Path | Access | Success | Errors |
|--------|------|--------|---------|--------|
| `GET` | `/api/manager/leave-requests` | Manager | **200** — the team's requests, paged, **pending first** | **401**; **403** |
| `GET` | `/api/manager/leave-requests/:id` | Manager, own team | **200** — one request with its working days, year splits, and current and projected balances | **401**; **403**; **404** for another team's request |
| `POST` | `/api/manager/leave-requests/:id/approve` | Manager, own team | **200** — the approved request, with the balance deducted | **401**; **403**; **404**; **409** — already decided, self-approval, overlap, insufficient balance |
| `POST` | `/api/manager/leave-requests/:id/reject` | Manager, own team | **200** — the rejected request, with the comment | **401**; **403**; **404**; **409** — already decided, self-approval; **422** without a comment |

**Source:** SRS §2.4.

**Four endpoints.** No endpoint is served by two services, and no service method serves two endpoints.

---

## 10. What this document does not decide

| Not decided | Why |
|-------------|-----|
| **The exact call count of `incrementUsedDays` per approval** | Derived from the approved `incrementUsedDays(balanceId, days)` signature and the split row's not-null `balance_id`. **No approved source states the call count explicitly.** The **total** movement is fixed by INV-8 either way |
| **Whether the team list row carries the employee's identity** | The approved `LeaveRequestSummary` shape carries none, and `TeamRequestSummary` is declared by name only. **No approved source states the team row's shape, and none is invented** |
| **The order of the non-pending rows behind "pending first"** | SRS §2.4 fixes *pending first*; no approved source fixes what orders the rest |
| **Which sort fields the team list accepts** | SRS §2.1 requires lists to be *sortable*; no approved source names a sort field |
| **Which statuses block the overlap re-check** | Carried forward from U-2's plan — no approved source states it. The engine takes the candidate list it is given, so the answer changes one service-layer filter and no domain rule |
| The transaction isolation level | Carried forward from U-1's plan — the row lock, not the isolation level, is the approved mechanism |
| The default `pageSize` and its maximum | No approved value |
| The file paths of C-6 and S-5 | `unit-of-work.md` §5.3 records that no approved document fixes them |
| The test-runner choice | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `domain-entities.md` for U-5.**
