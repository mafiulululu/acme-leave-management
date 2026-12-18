# Business Rules — U-6 HR Records

**Stage:** Construction — Functional Design
**Unit:** U-6 HR Records
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-6-hr-records-functional-design-plan.md`

> Every rule below is **read from an approved artefact**. Nothing here creates a requirement, an invariant or a field. The unit boundary conditions are `unit-of-work.md` §6.3.6, carried verbatim as executable checks.

---

## 1. The unit boundary conditions — as executable checks

`unit-of-work.md` §6.3.6 states six. Each is restated here as a check that can be verified, with its trace.

| # | Boundary condition (approved) | The executable check | Traces to |
|---|-------------------------------|----------------------|-----------|
| 1 | The HR surface exposes **no write route** — no approve, no reject, no cancel | No `HrService` method writes; C-7 exposes no decision; no route on the HR surface mutates state, and the refusal is enforced at the server's authorisation layer — so "observer" is not merely a hidden UI | D-P1-39 · D-P1-11 · SECURITY-08 · PRD §3 · SRS §2.5 · `components.md` C-7 · `services.md` §4.6 |
| 2 | The HR officer may read every employee's request records **and** balances, filterable and paged | Both list methods return `{ items, page, pageSize, total }`, and both accept a filter — `employeeId?`, `status?`, `year?`, `leaveTypeId?` on the requests list and `employeeId?`, `year?` on the balances list | SR-16 · FR-12 · SRS §2.5 · `component-methods.md` §8 |
| 3 | A letter request as HR answers **404** — the HR access does not extend to employees' letters | `GET /api/leave-requests/:id/letter` as `HR_OFFICER` answers 404, exactly as it would for any other employee's record. U-6 holds no letter component; the refusal is delivered by U-7's `getLetter` | SR-16 · FR-06 · D-P1-11, D-P1-15 · BR-16 · SRS §2.3, §2.5 · `unit-of-work.md` §3.6 |
| 4 | An active manager and the HR officer keep their existing access to an inactive user's historical requests and balances, per the permissions they already hold | An inactive user's requests and balances remain visible in the HR lists and in the manager's pending list; no `is_active` filter appears on either path | SR-14 · SR-16 · D-P1-42 · SRS §3.1 |
| 5 | Names, letters and searches work in Bangla as well as English, from saving to printing | The leave type's `name_bn` is returned; the `en`/`bn` template set exists; and the list responses carry the data the web part renders. **The search surface this row implies is not provided by any approved contract** — see §6 | SR-20 · NFR-14 · `components.md` §7.1 · `unit-of-work.md` §6.3.6 row 5 |
| 6 | U-6 holds **C-7 only** — the employee's own balance read (C-5) is in U-4 | No tenth unit was created; `EmployeeBalancesService.listOwn` stays in U-4, and U-6 is unambiguously the HR-facing read surface | Follow-up 1's answer · `unit-of-work.md` §3.6, §6.3.6 row 6 |

---

## 2. The read-only rules

| Rule | Statement | Trace |
|------|-----------|--------|
| Every method is a read | `listAllRequests`, `listAllBalances` and `getAnyRequest` read and return; none writes | `services.md` §4.6 · `component-methods.md` §8 |
| No `HrService.approve` | The method does not exist | D-P1-39 · PRD §3 · `component-methods.md` §8 |
| No `HrService.reject` | The method does not exist | D-P1-39 · PRD §3 · `component-methods.md` §8 |
| No create, cancel or modify route | The role has no write route of any kind | SRS §2.5 · D-P1-11 · SECURITY-08 |
| Enforced at the server | "Observer" is not merely a hidden UI | SRS §2.5 · `unit-of-work.md` §6.3.6 row 1 |
| No transaction | `services.md` §4.6's **Transaction** row is **None** — a query service opens no transaction boundary | `services.md` §4.6 · `component-dependency.md` constraint 10 |
| No balance write | U-6 observes INV-8 and never moves `used_days` | INV-8 · `services.md:248` · `unit-of-work.md` §3.6 |

**There are exactly three transaction boundaries in the system — T-1, T-2 and T-3 — and none of them is here.**

---

## 3. The access rules

### 3.1 The role is the authorisation

**There is no per-record ownership check on this unit.** SR-16 grants the HR officer read access to every employee's request records, so there is no ownership restriction for this role to enforce — `getAnyRequest` calls no `IdentityService.assertOwns` (SR-16 · SRS §2.5 · `component-methods.md` §8 · `services.md` §4.6).

**This is the only unit in the nine whose object-level check is uniformly absent.**

### 3.2 The filter is the query, not the actor

| Path | The filter | Why |
|------|-----------|-----|
| `EmployeeRequestsService.listOwn` (U-4) | **the actor's id — never the query** | The employee may see only their own |
| `ManagerService.listTeam` (U-5) | **the actor's resolved team — never the query** | The manager may see only their team's |
| **`HrService.listAllRequests` / `listAllBalances` (U-6)** | **the query — `employeeId?`, `status?`, `year?`, `leaveTypeId?`** | The HR officer may read every employee's records, so the role is the authorisation and the query narrows what the role already permits |

**A caller cannot widen the result by asking on U-4's or U-5's paths; on U-6's paths the query is the whole filter, because the role already permits everything it could ask for** (SR-16 · SRS §2.5 · `component-methods.md` §5, §8).

### 3.3 The guard authenticates first, then checks the role

**401 precedes 403.** A missing, malformed or expired credential answers 401 and the role check is never reached; a valid credential with the wrong role answers 403. A route with no declared role is refused — deny by default (NFR-06 · SECURITY-06, SECURITY-08 · `component-methods.md` §3, §1.3).

### 3.4 The 404 means one thing here

**On `getAnyRequest`, 404 means the request does not exist.** It is not the "another user's record" 404 of U-4 and U-5, because for this role there is no such thing as another user's record (`component-methods.md` §8).

**SRS §2.5 lists 401 and 403 for all three HR endpoints, and no 404 on the two list endpoints** — a list over a filter that matches nothing answers 200 with an empty `items` array.

### 3.5 Deactivation changes nothing the HR officer sees

**D-P1-42 fixes that deactivation grants and removes no permission and leaves visibility unchanged.** An active manager and the HR officer keep their existing access to an inactive user's historical requests and balances, per the permissions they already hold — the manager to their own team's records, the HR officer to all employees' requests and balances. **No `is_active` filter appears on either path** (D-P1-42 · SR-14, SR-16 · SRS §3.1 · `unit-of-work.md` §6.3.6 row 4).

---

## 4. The figure rules

| Rule | Statement | Trace |
|------|-----------|--------|
| `remainingDays` is `opening_days − used_days` | Computed by `BalanceEngine.remaining` | INV-3 · SRS §3.4 · `component-methods.md` §6, §11 |
| Never an expression in the service | The service calls the engine; it does not subtract | `component-methods.md` §6 · `services.md` §4.6 |
| Never in the browser | The web part renders what the API returned | `application-design.md` §6.10 |
| One rule, three consumers | The employee's own figure, the HR figure and the sufficiency test's figure are produced by the same function | NFR-19 · `component-methods.md` §6, §8, §11 |
| `openingDays` and `usedDays` are returned too | All three figures are on `LeaveBalanceView` | SRS §3.4 · `component-methods.md` §6 |

**This is what makes the HR figure trustworthy**: the number the HR officer reads is produced by the same rule that refuses an over-drawn submission.

---

## 5. The visibility rules

| Rule | Statement | Trace |
|------|-----------|--------|
| All four statuses are observable | `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED` are all readable | SRS §3.3 |
| A rejected request is retained | SR-12 keeps it retrievable | SR-12 · INV-9 |
| A cancelled request is retained | The record is retained with status `CANCELLED`; nothing is deleted | SR-08 · INV-9 · D-P1-08 |
| There is no delete path | The application is granted no delete path anywhere | SR-12 · INV-9 · `unit-of-work.md` §6.3.1 row 6 |
| The reason is visible in the detail | SRS §3.3 fixes the reason as visible to the requester and the HR officer | SRS §3.3 · D-P1-22 |
| The reason is absent from the list | `LeaveRequestSummary` carries no reason | SRS §3.3 · D-P1-22 · `component-methods.md` §5 |
| The manager's comment is visible in the detail | `LeaveRequestDetail` carries `managerComment` when there is one | SRS §3.3 · D-P1-22 |
| The reason is **not** in the manager's pending list | SRS §3.3 states it explicitly | SRS §3.3 · D-P1-22 |

---

## 6. The E-06-S10 search surface — the gap, stated in full

**This unit's own approved Gate F baseline requires a search surface that no approved component contract provides.**

| | |
|---|---|
| **The story** | **E-06-S10** — `unit-of-work-story-map.md` §2, U-6 |
| **AC-1** | *"when that name is typed into the search field, then the matching record is returned"* |
| **AC-2** | The second criterion of the same story |
| **The checkpoints** | **QA-228** and **QA-229**, registered surface **`GET /api/hr/leave-requests`** |
| **The approved query** | `{ page, pageSize, employeeId?, status?, year?, leaveTypeId? }` — **no name field** |
| **The design layer's position** | `components.md` §7.1 SR-20 — *"the design adds no separate search surface — a Bangla name reaches the caller through the paged, filterable list responses"* |

**What no approved source fixes:** the search parameter's **name**, its **matching rule** (prefix, substring, exact), and **which column it matches** (`users.full_name`? `leave_types.name_bn`? both?).

**The design invents none of them.** The gap is recorded and carried to the final report as a decision for the user (`unit-of-work.md` §6.3.6 row 5 · `unit-of-work-story-map.md` §2 U-6 E-06-S10 · `qa-checkpoints.md` QA-228, QA-229 · SR-20, BR-20, NFR-14).

### 6.1 The QA-231 consequence — recorded, not corrected

| | |
|---|---|
| **The criterion** | E-06-S10's **AC-4** — *"Given a search is run by a manager… the results are restricted to that manager's own team"* |
| **The checkpoint** | **QA-231**, registered surface **`GET /api/manager/leave-requests`** — a **C-6 / S-5** endpoint owned by **U-5** |
| **The assignment** | The story is assigned to **U-6**, because the assignment rule resolves on **AC-1's** surface (`GET /api/hr/leave-requests`) |
| **What this design does** | Preserves the checkpoint's definition, test name and `Proves` column **verbatim**; **does not change the story's unit**; records the consequence |

**This is a consequence of the approved assignment rule, not an error to fix here** (`unit-of-work-story-map.md` §1.2, §2 U-6 E-06-S10, §3 · `qa-checkpoints.md` QA-231 · `unit-of-work.md` §6.3.6 row 6).

---

## 7. The status-code rules

| Condition | Code | Reason code | `field` present |
|-----------|------|-------------|-----------------|
| No valid credential | **401** | — | no |
| Any role other than `HR_OFFICER` | **403** | — | no |
| The request does not exist | **404** | — | no |
| A letter requested as `HR_OFFICER` | **404** | — | no |
| Successful list / detail | **200** | — | — |

**The role check precedes the object check** — SRS §2.5 lists 401 and 403 for all three endpoints (`component-methods.md` §1.3).

**No service chooses a status code.** The boundary and C-15 do.

---

## 8. The deactivation rule

**D-P1-42 fixes that deactivation grants and removes no permission and leaves visibility unchanged.** An already-issued token keeps working; the HR officer keeps read access to an inactive user's historical requests and balances; the manager's pending list and the decider information still show them (`unit-of-work.md` §6.3.6 row 4 · SRS §3.1).

**Nothing changes for an inactive employee's records, and no `is_active` filter appears on this unit's paths.**

---

## 9. What this document does not decide

| Not decided | Why |
|-------------|-----|
| **Whether the HR list row carries the employee's identity** | The approved `LeaveRequestSummary` and `LeaveBalanceView` shapes carry no employee id, and SRS §2.5 requires an every-employee list filterable by employee. **No approved source states the HR row's shape, and none is invented** |
| **The search parameter, its matching rule and the column it matches** | E-06-S10 and QA-228/QA-229 require a search on `GET /api/hr/leave-requests`, but the approved query carries no name field and `components.md` §7.1 records that no separate search surface was added. **No approved source reconciles the two, and none is invented** — see §6 |
| **The story assignment behind QA-231** | E-06-S10's AC-4 is checkpointed against a **manager** endpoint owned by U-5, while the story is assigned to U-6 under the AC-1-surface rule. The assignment is **approved and unchanged**; only the consequence is recorded |
| **Which sort fields the HR lists accept, and the default order** | SRS §2.1 requires lists to be *sortable*; no approved source names a sort field or a default order |
| The default `pageSize` and its maximum | No approved value |
| The file paths of C-7 and S-6 | `unit-of-work.md` §5.3 records that no approved document fixes them |
| The test-runner choice | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `business-rules.md` for U-6.**
