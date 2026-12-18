# Business Logic Model — U-6 HR Records

**Stage:** Construction — Functional Design
**Unit:** U-6 HR Records
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-6-hr-records-functional-design-plan.md`
**Owns:** **C-7** HR Records · **S-6** `HrService` — **C-7 only**; C-5 and S-4 are in U-4
**Transactions:** *(none)* — a query service, reads only
**Depends on:** U-1, U-2, U-3
**The absence that is a design fact:** there is no `HrService.approve` and no `HrService.reject`

> This document writes **design**, never **new rules**. Every rule is read from an approved artefact and cited. Where an approved source is silent, the silence is recorded rather than filled.

---

## 1. What this unit is

U-6 is the **read-only** HR surface over every employee's request records and balances.

| Method | Endpoint | Kind |
|--------|----------|------|
| `listAllRequests` | `GET /api/hr/leave-requests` | Query |
| `getAnyRequest` | `GET /api/hr/leave-requests/:id` | Query |
| `listAllBalances` | `GET /api/hr/balances` | Query |

**Three endpoints.** No endpoint is served by two services, and no service method serves two endpoints.

**Every method is a read.** There is no create, approve, reject, cancel or modify method on C-7, and U-6 holds no other component. The absence is a design fact, not a gap — D-P1-39 grants HR no approval authority, and PRD §3 authorises exactly three roles (`component-methods.md` §8 · `services.md` §4.6 · `components.md` C-7).

---

## 2. `HrService.listAllRequests(actor, query)`

| | |
|---|---|
| **Endpoint** | `GET /api/hr/leave-requests` |
| **Reads** | `LeaveRequestRepository.listAll` |
| **Calls** | `RequestLifecycle` — **none** (the status is data here, not a decision) |
| **Transaction** | None |
| **Raises** | — at the method; the role refusal belongs to the guard |

### 2.1 The algorithm

| # | Step |
|---|------|
| 1 | Take `query: { page, pageSize, employeeId?, status?, year?, leaveTypeId? }` |
| 2 | Call `LeaveRequestRepository.listAll(query)` |
| 3 | Map each row to `LeaveRequestSummary` |
| 4 | Return `PagedResult<LeaveRequestSummary>` |

### 2.2 The filter is the query, not the actor

**This is the one list in the system whose filter is the query.** Unlike `EmployeeRequestsService.listOwn`, whose filter is the actor's id and never the query, the HR list's filter is `{ employeeId?, status?, year?, leaveTypeId? }` — because the HR officer is authorised to read every employee's records. **The authorization is the role, not a per-record ownership check** (SR-16 · `component-methods.md` §5, §8 · SRS §2.5).

**There is no `IdentityService.assertOwns` on this path.** SR-16 grants the HR officer read access to every employee's request records, so there is no ownership restriction for this role to enforce.

### 2.3 The summary carries no reason, and no employee identity

**`LeaveRequestSummary` carries no `reason`.** SRS §3.3 keeps the reason out of the list and shows it in the detail view (D-P1-22).

**`LeaveRequestSummary` carries no employee identifier** — the approved shape is `{ id, leaveTypeCode, startDate, endDate, workingDays, status, decidedAt? }`, and SRS §2.5 requires the HR surface to list *every employee's* records, filterable by employee. **No approved source states whether the HR row carries the employee's identity, and none is invented.** See §9.

---

## 3. `HrService.listAllBalances(actor, query)`

| | |
|---|---|
| **Endpoint** | `GET /api/hr/balances` |
| **Reads** | `LeaveBalanceRepository.listAll` |
| **Calls** | `BalanceEngine.remaining` |
| **Transaction** | None |
| **Raises** | — at the method; the role refusal belongs to the guard |

### 3.1 The algorithm

| # | Step |
|---|------|
| 1 | Take `query: { page, pageSize, employeeId?, year? }` |
| 2 | Call `LeaveBalanceRepository.listAll(query)` |
| 3 | For each row, `BalanceEngine.remaining(openingDays, usedDays)` → `remainingDays` |
| 4 | Return `PagedResult<LeaveBalanceView>` |

### 3.2 `remainingDays` comes from the engine

**`remainingDays` is `opening_days − used_days`, computed by `BalanceEngine.remaining`** — never by an arithmetic expression in the service and never in the browser (`component-methods.md` §6, §8, §11 · `services.md` §4.6).

**This is what keeps the HR figure identical to the employee's own figure and to the figure the sufficiency test uses.** One rule, three consumers.

### 3.3 The HR balance row carries no employee identity

**`LeaveBalanceView` is `{ leaveTypeCode, leaveYear, openingDays, usedDays, remainingDays }`** — it carries no employee identifier either, and SRS §2.5 requires an every-employee list filterable by employee. **No approved source states the HR row's shape, and none is invented.** See §9.

---

## 4. `HrService.getAnyRequest(actor, requestId)`

| | |
|---|---|
| **Endpoint** | `GET /api/hr/leave-requests/:id` |
| **Reads** | `LeaveRequestRepository.findById`, `LeaveRequestYearSplitRepository.listByRequest` |
| **Calls** | `IdentityService.assertOwns` — **none** |
| **Transaction** | None |
| **Raises** | `NotFoundError` (404) — the request does not exist |

### 4.1 The algorithm

| # | Step | Refusal |
|---|------|---------|
| 1 | `LeaveRequestRepository.findById(requestId)` | — |
| 2 | If the request does not exist | **404** |
| 3 | `LeaveRequestYearSplitRepository.listByRequest(requestId)` | — |
| 4 | Return `LeaveRequestDetail` — the request, its year splits, and the decider's comment when there is one | — |

### 4.2 No ownership check — and why that is correct here

**It calls no `IdentityService.assertOwns`.** SR-16 grants the HR officer read access to every employee's request records, so there is no ownership restriction for this role to enforce (`component-methods.md` §8 · `services.md` §4.6 · SRS §2.5, §5 SR-16).

**The 404 here means one thing only — the request does not exist.** It is not the "another user's record" 404, because for this role there is no such thing as another user's record.

### 4.3 The reason is visible here

**SRS §3.3 fixes the reason as visible to the requester and to the HR officer**, and **not** shown in the manager's pending list (D-P1-22). `LeaveRequestDetail` carries `reason`, so the reason appears in the HR detail view and not in the HR list.

**`LeaveRequestDetail` also carries `managerComment`** — the decider's comment when there is one — which SRS §3.3 and D-P1-22 make visible to the employee and the HR officer, per their access.

### 4.4 All four statuses are observable

`PENDING`, `APPROVED`, `REJECTED` and `CANCELLED` are all readable. The HR surface is a read over the retained records; SR-12 and INV-9 keep a rejected and a cancelled request retrievable, and there is no delete path anywhere in the application (SRS §3.3, §5 SR-12 · INV-9 · `unit-of-work.md` §6.3.1 row 6).

---

## 5. The role guard is the boundary

| | |
|---|---|
| **Where the role check runs** | At the route boundary, by **C-2's role guard**, with the required role declared on the route |
| **The order** | The guard authenticates first (**401**), then checks the role (**403**). A route with no declared role is refused — deny by default |
| **Which role** | `HR_OFFICER`, for all three endpoints |

**`services.md` §4.6 records the service-level `Raises` as `ForbiddenRoleError` (403) and `NotFoundError` (404) for S-6 as a whole, while `component-methods.md` §8's per-method tables show no `Raises` row on the two list methods.** The role refusal belongs to the guard, and the method tables and the service table are describing the same refusal at two altitudes (NFR-06 · SECURITY-06, SECURITY-08 · `component-methods.md` §3, §8 · `services.md` §4.6).

**The role check precedes the object check** — SRS §2.5 lists 401 and 403 for all three HR endpoints, and no 404 on the two list endpoints (`component-methods.md` §1.3).

---

## 6. The letter is not the HR officer's

**SRS §2.5 states there is no letter endpoint for the HR officer, and a request for a letter as the HR officer answers 404**, exactly as it would for any other employee's record (SR-16 · D-P1-15 · BR-16 · SRS §2.3, §2.5 · `unit-of-work.md` §3.6, §6.3.6 row 3).

**U-6 holds no letter component.** The refusal is delivered by **U-7's `LettersService.getLetter`**, which serves only a request the caller is entitled to see. U-6 records the obligation and owns no part of the letter path.

---

## 7. The invariant this read-only unit carries

**INV-8** — `used_days` changes only on the transition to `APPROVED`. U-6 **observes** the invariant and never writes a balance row; the sole writer is U-5's `approve` (`services.md:248` · `unit-of-work.md` §3.6).

**The HR balance read is a pure observation of a value this unit cannot move.**

---

## 8. The status codes this unit answers

| Condition | Code | Raised by |
|-----------|------|-----------|
| No valid credential | **401** | the route's guard |
| Any role other than `HR_OFFICER` | **403** | the route's role guard |
| The request does not exist | **404** | `getAnyRequest` |
| Successful list / detail | **200** | — |

**No service chooses a status code.** The boundary and C-15 do (`component-methods.md` conventions 2, 3 · §1.2, §1.3).

**SRS §2.5 lists 401 and 403 for all three endpoints, and no 404 on the two list endpoints** — a list over a filter that matches nothing answers 200 with an empty `items` array, not 404.

---

## 9. The E-06-S10 search surface — a gap the unit's own Gate F baseline requires

**This unit's approved Gate F baseline requires a search surface that no approved component contract provides.**

| | |
|---|---|
| **The story** | **E-06-S10**, assigned to **U-6** — `unit-of-work-story-map.md` §2, U-6 |
| **AC-1** | *"when that name is typed into the search field, then the matching record is returned"* |
| **The checkpoints** | **QA-228** and **QA-229**, whose registered surface is **`GET /api/hr/leave-requests`** |
| **The approved query** | `{ page, pageSize, employeeId?, status?, year?, leaveTypeId? }` — **it carries no name field** |
| **The design layer's position** | `components.md` §7.1 SR-20 records that *"the design adds no separate search surface — a Bangla name reaches the caller through the paged, filterable list responses"* |

**No approved source fixes the search parameter's name, its matching rule, or which column it matches.** The design **invents none** — the gap is recorded and carried to the final report as a decision for the user (`unit-of-work.md` §6.3.6 row 5 · `unit-of-work-story-map.md` §2 U-6 E-06-S10 · `qa-checkpoints.md` QA-228, QA-229 · SR-20, BR-20, NFR-14).

### 9.1 Why a U-6 story carries a manager-endpoint checkpoint

E-06-S10's **AC-4** — *"Given a search is run by a manager… the results are restricted to that manager's own team"* — is checkpointed as **QA-231** with the registered surface **`GET /api/manager/leave-requests`**, a **C-6 / S-5** endpoint owned by **U-5**.

**The story is nonetheless assigned to U-6**, because the assignment rule resolves on **AC-1's** surface (`GET /api/hr/leave-requests`). This is a **consequence of the approved assignment rule**, not an error to fix here: the checkpoint's definition, test name and `Proves` column are preserved verbatim, and **the story's unit does not change** (`unit-of-work-story-map.md` §1.2, §2 U-6 E-06-S10, §3 · `qa-checkpoints.md` QA-231 · `unit-of-work.md` §6.3.6 row 6).

---

## 10. The object-level check on this unit's routes

| Method | Guard | Service check |
|--------|-------|---------------|
| `listAllRequests` | route role | **not needed** — the query is the filter, and the role is the authorisation |
| `listAllBalances` | route role | **not needed** — as above |
| `getAnyRequest` | route role | **not needed** — SR-16 grants this role read access to every employee's records, so there is no ownership restriction to enforce |

**This is the only unit in the nine whose object-level check is uniformly absent**, and it is absent because the role itself is the authorisation (SR-16 · SRS §2.5).

---

## 11. What this model does not decide

| Not decided | Why |
|-------------|-----|
| **Whether the HR list row carries the employee's identity** | The approved `LeaveRequestSummary` and `LeaveBalanceView` shapes carry no employee id, and SRS §2.5 requires an every-employee list filterable by employee. **No approved source states the HR row's shape, and none is invented** |
| **The search parameter, its matching rule and the column it matches** | This unit's own Gate F story E-06-S10 and its checkpoints QA-228/QA-229 require a search on `GET /api/hr/leave-requests`, but the approved query carries no name field and `components.md` §7.1 records that no separate search surface was added. **No approved source reconciles the two, and none is invented** — see §9 |
| **The story assignment behind QA-231** | E-06-S10's AC-4 is checkpointed against a **manager** endpoint owned by U-5, while the story is assigned to U-6 under the AC-1-surface rule. The assignment is **approved and unchanged**; only the consequence is recorded |
| **Which sort fields the HR lists accept, and the default order** | SRS §2.1 requires lists to be *sortable*; no approved source names a sort field or a default order |
| The default `pageSize` and its maximum | No approved value |
| The file paths of C-7 and S-6 | `unit-of-work.md` §5.3 records that no approved document fixes them |
| The test-runner choice | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `business-logic-model.md` for U-6.**
