# Domain Entities — U-4 Employee Leave

**Stage:** Construction — Functional Design
**Unit:** U-4 Employee Leave
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-4-employee-leave-functional-design-plan.md`

> Every type below is **read from `component-methods.md` §1.1, §5, §6, §10–§13, §15** or from `srs.md` §2.3, §3.3–§3.5. Nothing is added. Where an approved source is silent, the silence is recorded rather than filled.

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

**Convention 7.** Every method that touches a request or a balance receives the `Actor` **explicitly**. There is no ambient "current user".

---

## 2. `LeaveRequestDraft` — the submit input

```
{ leaveTypeId: LeaveTypeId, startDate: WorkingDate, endDate: WorkingDate, reason: string }
```

| Field | Rule | Source |
|-------|------|--------|
| `leaveTypeId` | **Not null** → `LeaveType` | SRS §2.3, §3.3 |
| `startDate` | **Not null**, a `date` | SRS §2.3, §3.3 |
| `endDate` | **Not null**, a `date`; **must be on or after** `startDate` — otherwise **422** naming `end_date` | SRS §3.3 |
| `reason` | **Not null** | SRS §2.3, §3.3 |

**The preview uses the same type but does not read `reason`.** SRS §2.3 states the preview takes `leave_type_id`, `start_date` and `end_date`, and that *the reason is not needed to compute the figures*. The draft type is shared; the preview simply does not require it (`component-methods.md` §5 · SRS §2.3).

---

## 3. `LeaveRequestPreview` — the preview output

```
{
  workingDays: number,
  yearSplits: { year: LeaveYear, workingDays: number }[],
  balances: { year: LeaveYear, current: number, projected: number }[]
}
```

| Field | Rule | Source |
|-------|------|--------|
| `workingDays` | The total over the inclusive range | `component-methods.md` §5 · `WorkingDayEngine.count` |
| `yearSplits` | One entry per touched year, ascending; **the sum equals `workingDays`** (INV-1) | `component-methods.md` §10 |
| `balances` | One entry per affected year — `current` is the remaining balance now, `projected` is `current − workingDays` | `component-methods.md` §11 · D-P1-17 |

**`projected` may be negative.** The projection reports what the balance *would* be; showing a negative figure is the point. The preview **does not refuse** on insufficient balance (`unit-of-work.md` §6.3.2 row 6 · `services.md` §4.3).

**It is not request-scoped.** No `LeaveRequest` exists at the moment the preview is shown, so a `:id` would have no value to bind to (SRS §2.3 · `unit-of-work.md` §6.3.4 row 7).

**The preview creates nothing** — no request, no split row, no balance write, no transaction.

---

## 4. `LeaveRequestSummary` — the list row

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

**It carries no `reason`.** SRS §3.3 keeps the reason out of the list and shows it in the detail view (D-P1-22).

**It carries no employee identifier.** The list is the actor's own, so the actor is implied by the endpoint.

**This is the shape C-4's `listOwn` declares.** U-6's `HrService.listAllRequests` also returns `PagedResult<LeaveRequestSummary>` — and SRS §2.5 requires an every-employee list filterable by employee. **No approved source states whether the HR row carries the employee's identity, and none is invented** — see U-6's `domain-entities.md`.

---

## 5. `LeaveRequestDetail` — the detail view

**The request, its year splits, and the decider's comment when there is one.**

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
  yearSplits: { year: LeaveYear, workingDays: number }[]
}
```

| Field | Rule | Source |
|-------|------|--------|
| `reason` | **Present here, absent from the summary.** Visible to the requester and the HR officer; **not** shown in the manager's pending list (D-P1-22) | SRS §3.3 |
| `decidedById` | Null **iff** the status is `PENDING` (INV-7) | SRS §3.3 |
| `decidedAt` | Null **iff** the status is `PENDING` (INV-7) | SRS §3.3 |
| `managerComment` | Required when `REJECTED` (INV-6); optional when approved | SRS §3.3 · D-P1-16 |
| `yearSplits` | One entry per touched year; **the sum equals `workingDays`** (INV-1) | SRS §3.5 · `component-methods.md` §10 |

**Returned by** `getOwn`, `submit` and `cancel`. **U-6's `getAnyRequest` returns the same type.**

**`cancel` returns the request with status `CANCELLED`** — the record is retained, not deleted (SR-08 · INV-9).

---

## 6. `LeaveBalanceView` — the balance row

```
{ leaveTypeCode: string, leaveYear: LeaveYear, openingDays: number, usedDays: number, remainingDays: number }
```

| Field | Rule | Source |
|-------|------|--------|
| `leaveTypeCode` | The type's `code` | SRS §3.2 |
| `leaveYear` | The calendar year, `1…9999` | SRS §3.4 |
| `openingDays` | Seed-loaded; **≥ 0** | SRS §3.4 |
| `usedDays` | **≥ 0**; moves only on approval | SRS §3.4 · D-P1-09 |
| `remainingDays` | `openingDays − usedDays`, **from `BalanceEngine.remaining`** — never an expression in the service | `component-methods.md` §6, §11 · `services.md` §4.4 |

**`remainingDays` is produced by the same rule the sufficiency test uses**, so the figure the employee sees is the figure the engine tests against.

**It carries no employee identifier.** The list is the actor's own.

**U-6's `HrService.listAllBalances` returns the same type** — and SRS §2.5 requires an every-employee list filterable by employee. **No approved source states whether the HR row carries the employee's identity, and none is invented.**

---

## 7. The split row's `balance_id` resolution

`LeaveRequestYearSplit` carries `leave_request_id`, `leave_year`, `working_days` and a **not-null** `balance_id` → `LeaveBalance` (SRS §3.5 · REL-7).

| Question | Answer |
|----------|--------|
| **Where does `balance_id` come from?** | T-1's step 6 — the per-year `LeaveBalanceRepository.find(employeeId, leaveTypeId, leaveYear)` |
| **Is step 6 only the sufficiency read?** | **No.** It is also where each split row's `balance_id` comes from |
| **What does it mean?** | The split row points at the balance its year would be deducted from, and the approval later deducts from exactly that row |
| **Is it unique?** | `(leave_request_id, leave_year)` is unique — one split row per request per year |
| **Does U-4 write it?** | **Yes** — U-4 writes the split rows. U-4 does **not** write the balance row |

**Source:** SRS §3.5, §4 REL-7 · `component-methods.md` §15 · `services.md` §4.3.

---

## 8. The query shapes

### 8.1 `listOwn`

```
{ page: number, pageSize: number, status?: LeaveRequestStatus, year?: LeaveYear }
```

**The query carries no employee id.** The actor's id is the only source of the filter (`component-methods.md` §5 · `services.md` §4.3).

### 8.2 `listOwn` balances

```
{ page: number, pageSize: number, year?: LeaveYear }
```

**The query carries no employee id.**

### 8.3 `preview` and `submit`

The body is `LeaveRequestDraft`. The preview reads `leaveTypeId`, `startDate` and `endDate`; the submit reads all four fields.

### 8.4 The sort fields — not fixed

SRS §2.1 requires lists to be **sortable**, but **no approved source names a sort field or a default order** for the employee's own lists. The design records the obligation and invents no field.

---

## 9. The typed errors this unit raises

| Error | Status | Raised by | Reason code | `field` |
|-------|--------|-----------|-------------|---------|
| `ValidationError` | **422** | a missing field; `end_date` before `start_date` | — | **yes** |
| `ConflictError` | **409** | `OverlapEngine.assertNoOverlap` | `OVERLAP` | no |
| `ConflictError` | **409** | `BalanceEngine.assertSufficient` | `INSUFFICIENT_BALANCE` | no |
| `ConflictError` | **409** | `RequestLifecycle.assertCancellable` | the request is not pending | no |
| `NotFoundError` | **404** | `IdentityService.assertOwns` — another employee's, or one that does not exist | — | no |
| `UnauthenticatedError` | **401** | the route's guard | — | no |

**No service chooses a status code.** The boundary and C-15 do (`component-methods.md` conventions 2, 3).

**The 404 is indistinguishable.** "Does not exist" and "may not see it" raise the same `NotFoundError`, so the system does not confirm that the record exists (NFR-13 · SR-14).

---

## 10. The six endpoints

| Method | Path | Access | Success | Errors |
|--------|------|--------|---------|--------|
| `GET` | `/api/leave-requests` | Authenticated | **200** — the actor's own, paged, filterable by status | **401** |
| `GET` | `/api/leave-requests/:id` | Employee, own record | **200** — one request with its working days, balance impact and decision history | **401**; **404** for another employee's record |
| `POST` | `/api/leave-requests/preview` | Employee | **200** — the working days and the balance left, **before any request exists** | **401**; **422** naming the bad field |
| `POST` | `/api/leave-requests` | Employee | **201** — the created request | **401**; **422** naming the bad field; **409** on overlap; **409** on insufficient balance |
| `POST` | `/api/leave-requests/:id/cancel` | Employee, own request | **200** — cancel while `PENDING` | **401**; **404** for another employee's record; **409** once a decision exists |
| `GET` | `/api/balances` | Employee | **200** — the actor's own balances, per leave type per leave year | **401** |

**Source:** SRS §2.3.

---

## 11. What this document does not decide

| Not decided | Why |
|-------------|-----|
| **What the endpoint answers when a touched year has no balance row** | INV-2 makes the row's existence a seed precondition and SR-06 gives no runtime insert path. **No refusal is invented** |
| **Why `preview` reads `LeaveRequestRepository.listByEmployee`** | The read is in `preview`'s **Reads** row but its **Calls** row contains no overlap assertion. **No approved source states what the read is for, and none is invented** |
| **Which sort fields the lists accept, and the default order** | SRS §2.1 requires lists to be *sortable*; no approved source names a sort field |
| The default `pageSize` and its maximum | No approved value |
| **Whether the HR list row carries the employee's identity** | The approved `LeaveRequestSummary` and `LeaveBalanceView` carry none, and SRS §2.5 requires an every-employee list filterable by employee. Carried in U-6 |
| The file paths of C-4, C-5, S-3 and S-4 | `unit-of-work.md` §5.3 records that no approved document fixes them |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `domain-entities.md` for U-4.**
