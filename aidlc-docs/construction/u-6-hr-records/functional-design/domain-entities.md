# Domain Entities — U-6 HR Records

**Stage:** Construction — Functional Design
**Unit:** U-6 HR Records
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-6-hr-records-functional-design-plan.md`

> Every type below is **read from `component-methods.md` §1.1, §5, §6, §8, §11** or from `srs.md` §2.5, §3.3–§3.5. Nothing is added. Where an approved source is silent, the silence is recorded rather than filled.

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
| `LeaveRequestStatus` | `PENDING` · `APPROVED` · `REJECTED` · `CANCELLED` | SRS §3.3 · D-P1-08 |

**Convention 7.** Every method that touches a request or a balance receives the `Actor` **explicitly**. There is no ambient "current user".

---

## 2. `LeaveRequestSummary` — the HR list row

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

**`HrService.listAllRequests` returns `PagedResult<LeaveRequestSummary>`** — the same type C-4's `listOwn` declares (`component-methods.md` §5, §8).

**It carries no `reason`.** SRS §3.3 keeps the reason out of the list and shows it in the detail view (D-P1-22).

**It carries no employee identifier** — and SRS §2.5 requires the HR surface to list *every employee's* records, filterable by employee. **No approved source states whether the HR row carries the employee's identity, and none is invented.** See §8.

---

## 3. `LeaveBalanceView` — the HR balance row

```
{ leaveTypeCode: string, leaveYear: LeaveYear, openingDays: number, usedDays: number, remainingDays: number }
```

| Field | Rule | Source |
|-------|------|--------|
| `leaveTypeCode` | The type's `code` | SRS §3.2 |
| `leaveYear` | The calendar year, `1…9999` | SRS §3.4 |
| `openingDays` | Seed-loaded; **≥ 0** | SRS §3.4 |
| `usedDays` | **≥ 0**; moves only on approval | SRS §3.4 · D-P1-09 |
| `remainingDays` | `openingDays − usedDays`, **from `BalanceEngine.remaining`** — never an expression in the service | `component-methods.md` §6, §11 · `services.md` §4.6 |

**`HrService.listAllBalances` returns `PagedResult<LeaveBalanceView>`** — the same type C-5's `listOwn` declares (`component-methods.md` §6, §8).

**`remainingDays` is produced by the same rule the sufficiency test uses**, so the HR figure is the employee's own figure and the figure the engine tests against.

**It carries no employee identifier either.** See §8.

---

## 4. `LeaveRequestDetail` — the HR detail view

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
| `reason` | **Present here, absent from the summary.** SRS §3.3 fixes the reason as visible to the requester **and to the HR officer** (D-P1-22) | SRS §3.3 |
| `decidedById` | Null **iff** the status is `PENDING` (INV-7) | SRS §3.3 |
| `decidedAt` | Null **iff** the status is `PENDING` (INV-7) | SRS §3.3 |
| `managerComment` | Required when `REJECTED` (INV-6); optional when approved. Visible to the employee and the HR officer | SRS §3.3 · D-P1-16, D-P1-22 |
| `yearSplits` | One entry per touched year; **the sum equals `workingDays`** (INV-1) | SRS §3.5 · `component-methods.md` §10 |

**Returned by** `getAnyRequest`. **U-4's `getOwn`, `submit` and `cancel` return the same type** (`component-methods.md` §5, §8).

**`HrService.getAnyRequest` returns `LeaveRequestDetail` — not `TeamRequestDetail`.** The HR view carries no `balances: { year, current, projected }[]`; that field belongs to U-5's decision view (`component-methods.md` §7, §8).

---

## 5. The query shapes

### 5.1 `listAllRequests`

```
{ page: number, pageSize: number, employeeId?: UserId, status?: LeaveRequestStatus,
  year?: LeaveYear, leaveTypeId?: LeaveTypeId }
```

**The filter is the query.** Unlike U-4's `listOwn` and U-5's `listTeam`, the actor's id is not the filter — the HR officer is authorised to read every employee's records, so the role is the authorisation and the query narrows what the role already permits (SR-16 · SRS §2.5 · `component-methods.md` §5, §8).

### 5.2 `listAllBalances`

```
{ page: number, pageSize: number, employeeId?: UserId, year?: LeaveYear }
```

**The filter is the query**, for the same reason.

### 5.3 `getAnyRequest`

```
{ requestId: RequestId }
```

**No ownership parameter.** `getAnyRequest` calls no `IdentityService.assertOwns` — SR-16 grants this role read access to every employee's request records, so there is no ownership restriction for this role to enforce.

### 5.4 The sort fields — not fixed

SRS §2.1 requires lists to be **sortable**, but **no approved source names a sort field or a default order** for the HR lists. The design records the obligation and invents no field. See §8.

---

## 6. The repository reads this unit makes

| Repository | Accessor | Used by |
|------------|----------|---------|
| `LeaveRequestRepository` | `listAll(query)` | `listAllRequests` |
| `LeaveRequestRepository` | `findById(id)` | `getAnyRequest` |
| `LeaveBalanceRepository` | `listAll(query)` | `listAllBalances` |
| `LeaveRequestYearSplitRepository` | `listByRequest(requestId)` | `getAnyRequest` |

**`services.md` §4.6's `Reads` row for S-6 names exactly these four accessors**, and its `Calls` row names exactly one — `BalanceEngine.remaining`.

**U-6 calls no write accessor.** `LeaveBalanceRepository.incrementUsedDays` is called from exactly one place in the system — S-5's `approve` — and this unit is not it (`services.md:248` · `unit-of-work.md` §3.6).

---

## 7. The typed errors this unit raises

| Error | Status | Raised by | `field` |
|-------|--------|-----------|---------|
| `UnauthenticatedError` | **401** | the route's guard — no valid credential | no |
| `ForbiddenRoleError` | **403** | the route's role guard — any role other than `HR_OFFICER` | no |
| `NotFoundError` | **404** | `getAnyRequest` — the request does not exist | no |
| `NotFoundError` | **404** | a letter requested as `HR_OFFICER` — **raised by U-7's `getLetter`**, not by this unit | no |

**No service chooses a status code.** The boundary and C-15 do (`component-methods.md` conventions 2, 3 · §1.2, §1.3).

**The 404 on this unit means one thing — the record does not exist.** It is not the "another user's record" 404 of U-4 and U-5, because for this role there is no such thing as another user's record.

---

## 8. The three endpoints

| Method | Path | Access | Success | Errors |
|--------|------|--------|---------|--------|
| `GET` | `/api/hr/leave-requests` | HR officer | **200** — **every** employee's request records, paged and filterable by status, employee and leave type | **401**; **403** for any other role |
| `GET` | `/api/hr/leave-requests/:id` | HR officer | **200** — one employee's request record with its decision history | **401**; **403** for any other role; **404** when the request does not exist |
| `GET` | `/api/hr/balances` | HR officer | **200** — **every** employee's balances, per leave type per leave year | **401**; **403** for any other role |

**Source:** SRS §2.5.

**Three endpoints.** No endpoint is served by two services, and no service method serves two endpoints.

**There is no write endpoint for the HR officer.** No create, approve, reject, cancel or modify route is exposed to that role, and this is enforced at the server's authorisation layer (D-P1-11 · SECURITY-08 · SRS §2.5).

**The HR officer has no letter endpoint.** A request for a letter as the HR officer answers **404**, exactly as it would for any other employee's record (D-P1-15 · BR-16 · SRS §2.5).

---

## 9. What this document does not decide

| Not decided | Why |
|-------------|-----|
| **Whether the HR list row carries the employee's identity** | The approved `LeaveRequestSummary` and `LeaveBalanceView` shapes carry no employee id, and SRS §2.5 requires an every-employee list filterable by employee. **No approved source states the HR row's shape, and none is invented** |
| **The search parameter, its matching rule and the column it matches** | This unit's own Gate F story E-06-S10 and its checkpoints QA-228/QA-229 require a search on `GET /api/hr/leave-requests`, but the approved query carries no name field and `components.md` §7.1 records that no separate search surface was added. **No approved source reconciles the two, and none is invented** |
| **The story assignment behind QA-231** | E-06-S10's AC-4 is checkpointed against a **manager** endpoint owned by U-5, while the story is assigned to U-6 under the AC-1-surface rule. The assignment is **approved and unchanged**; only the consequence is recorded |
| **Which sort fields the HR lists accept, and the default order** | SRS §2.1 requires lists to be *sortable*; no approved source names a sort field or a default order |
| The default `pageSize` and its maximum | No approved value |
| The file paths of C-7 and S-6 | `unit-of-work.md` §5.3 records that no approved document fixes them |
| The test-runner choice | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `domain-entities.md` for U-6.**
