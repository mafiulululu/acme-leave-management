# Functional Design Plan — U-6 HR Records

**Stage:** Construction — Functional Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/functional-design.md`
**Authorized by:** the user's Construction authorization of 2026-12-15 — all nine units, one continuous execution.
**Unit slug:** `u-6-hr-records` — a directory-placement choice only.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The read-only HR surface over every employee's request records and balances |
| **Owns** | **C-7** HR Records · **S-6** `HrService` — **C-7 only**; C-5 and S-4 are in U-4 |
| **Transactions** | *(none)* — a query service, reads only |
| **Depends on** | U-1, U-2, U-3 |
| **Gate F baseline** | 2 stories · 9 acceptance criteria · 9 numbered checkpoints — `unit-of-work-story-map.md` §2, U-6 |
| **Unit boundary conditions** | 6 — `unit-of-work.md` §6.3.6 |
| **The absence that is a design fact** | There is no `HrService.approve` and no `HrService.reject`. D-P1-39 grants HR no approval authority, and PRD §3 authorises exactly three roles |

**Step 1 sources read.** `unit-of-work.md` §3.6, §4.2, §5.3, §5.4, §6.3.6 · `unit-of-work-story-map.md` §1.2–§1.6, §2 U-6, §3, §4 · `srs.md` §2.1, §2.3, §2.5, §2.6, §3.1, §3.3, §3.4, §3.7, §4, §4.1, §5, §7.2, §8.1 · `components.md` C-7, C-14, §5, §7.1 · `component-methods.md` §1, §1.1–§1.3, §3, §8, §11, §15 · `services.md` §2, §4.6, §5.4, §8 · `component-dependency.md` §3.1, §11 · `application-design.md` §4.3, §5.1, §8.1.

---

## 2. Steps

- [x] **Step 1** — Analyze unit context
- [x] **Step 2** — Create this plan
- [x] **Step 3** — Generate context-appropriate questions (§3)
- [x] **Step 4** — Store this plan
- [x] **Step 5** — Collect and analyze answers (§3)
- [x] **Step 6** — Generate the functional design artefacts (§4)
- [ ] **Steps 7–9** — held at the nine-unit boundary

---

## 3. Questions and answers

| # | Category | Question | [Answer]: | Source |
|---|----------|----------|-----------|--------|
| 1 | Business Logic Modeling | What does `listAllRequests` do? | Reads `LeaveRequestRepository.listAll(query)` with `query: { page, pageSize, employeeId?, status?, year?, leaveTypeId? }` and returns `PagedResult<LeaveRequestSummary>`. No domain rule is called, no transaction opens and nothing is written. The status and year are **data** here, not a decision | `component-methods.md` §8 · `services.md` §4.6 |
| 2 | Business Logic Modeling | What does `listAllBalances` do? | Reads `LeaveBalanceRepository.listAll(query)` with `query: { page, pageSize, employeeId?, year? }` and returns `PagedResult<LeaveBalanceView>`. It calls `BalanceEngine.remaining` so the `remainingDays` figure is produced by **the same rule** the sufficiency test uses, never by an arithmetic expression in the service | `component-methods.md` §8, §6 · `services.md` §4.6 |
| 3 | Business Logic Modeling | What does `getAnyRequest` do? | Reads `LeaveRequestRepository.findById` and `LeaveRequestYearSplitRepository.listByRequest`, and returns `LeaveRequestDetail`. It raises `NotFoundError` (404) when the request does not exist. **It calls no `IdentityService.assertOwns`** — SR-16 grants the HR officer read access to every employee's request records, so there is no ownership restriction for this role to enforce | `component-methods.md` §8 · `services.md` §4.6 · SRS §2.5, §5 SR-16 |
| 4 | Business Rules | Does the HR surface expose any write route? | **No.** No create, approve, reject, cancel or modify route is exposed to the role, and this is enforced at the server's authorisation layer — so "observer" is not merely a hidden UI. C-7 exposes no decision, and U-6 holds no other component | D-P1-39 · D-P1-11 · SECURITY-08 · PRD §3 · SRS §2.5 · `components.md` C-7 · `unit-of-work.md` §6.3.6 row 1 |
| 5 | Business Rules | Does the HR officer's access extend to employees' letters? | **No.** SRS §2.5 states there is no letter endpoint for the HR officer, and a request for a letter as the HR officer answers **404**, exactly as it would for any other employee's record. **U-6 holds no letter component** — the refusal is delivered by U-7's `LettersService.getLetter`, which serves only a request the caller is entitled to see. U-6 records the obligation and owns no part of the letter path | SR-16 · D-P1-15 · BR-16 · SRS §2.3, §2.5 · `unit-of-work.md` §3.6, §6.3.6 row 3 |
| 6 | Business Rules | Does `is_active` change what the HR officer sees? | **No.** D-P1-42 fixes that deactivation grants and removes no permission and leaves visibility unchanged. An active manager and the HR officer keep their existing access to an inactive user's historical requests and balances, per the permissions they already hold — the manager to their own team's records, the HR officer to all employees' requests and balances | D-P1-42 · SR-14, SR-16 · SRS §3.1 · `unit-of-work.md` §6.3.6 row 4 |
| 7 | Domain Model | What does the HR list return per row, and does it identify the employee? | `HrService.listAllRequests` returns `PagedResult<LeaveRequestSummary>`, and the approved `LeaveRequestSummary` shape — declared for C-4's `listOwn` — is `{ id, leaveTypeCode, startDate, endDate, workingDays, status, decidedAt? }`. **It carries no employee identifier**, and `LeaveBalanceView` — `{ leaveTypeCode, leaveYear, openingDays, usedDays, remainingDays }` — carries none either. SRS §2.5 requires the HR surface to list *every employee's* records, filterable by employee. **No approved source states whether the HR row carries the employee's identity, and none is invented** — recorded as an open parameter in §5 | `component-methods.md` §5, §6, §8 · SRS §2.5 |
| 8 | Domain Model | Is the leave `reason` visible to the HR officer? | **Yes, in the detail view.** SRS §3.3 fixes the reason as visible to the requester and to the HR officer, and **not** shown in the manager's pending list. `HrService.getAnyRequest` returns `LeaveRequestDetail`, which carries the decider's comment when there is one. The approved summary shape carries no reason, so the reason appears in the detail and not in the list | SRS §3.3 · D-P1-22 · `component-methods.md` §5, §8 |
| 9 | Domain Model | What is `remainingDays`, and who computes it? | `opening_days − used_days`, computed by `BalanceEngine.remaining` — never by an expression in the service and never in the browser. This is what keeps the HR figure identical to the employee's own figure and to the sufficiency test's figure | INV-3 · `component-methods.md` §6, §8, §11 · `services.md` §4.6 |
| 10 | Business Rules | Which statuses can the HR officer observe? | All four — `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED`. The HR surface is a read over the retained records; SR-12 and INV-9 keep a rejected and a cancelled request retrievable, and there is no delete path anywhere in the application | SRS §3.3, §5 SR-12 · INV-9 · `unit-of-work.md` §6.3.1 row 6 |
| 11 | Business Rules | Which invariant does this read-only unit carry? | **INV-8** — `used_days` changes only on the transition to `APPROVED`. U-6 **observes** the invariant and never writes a balance row; the sole writer is U-5's `approve`. The HR balance read is therefore a pure observation of a value this unit cannot move | INV-8 · `unit-of-work.md` §3.6 · `services.md:248` |
| 12 | Error Handling | Which status does each refusal answer? | **401** with no valid credential · **403** for any role other than `HR_OFFICER` · **404** when the request does not exist. SRS §2.5 lists 401 and 403 for all three HR endpoints, and no 404 on the two list endpoints | SRS §2.1, §2.5 · `component-methods.md` §1.3, §8 |
| 13 | Error Handling | Where is the role check applied? | **At the route boundary, by C-2's role guard**, with the required role declared on the route. The guard authenticates first (**401**) and then checks the role (**403**); a route with no declared role is refused (deny by default). `services.md` §4.6 records the service-level `Raises` as `ForbiddenRoleError` (403) and `NotFoundError` (404) for S-6 as a whole, while `component-methods.md` §8's per-method tables show no `Raises` row on the two list methods — the role refusal belongs to the guard, and the method tables and the service table are describing the same refusal at two altitudes | `component-methods.md` §3, §8 · `services.md` §4.6 · NFR-06 · SECURITY-06, SECURITY-08 |
| 14 | Data Flow | Does the HR list filter on the actor? | **No.** Unlike `EmployeeRequestsService.listOwn`, whose filter is the actor's id and never the query, the HR list's filter is the **query** — `employeeId?`, `status?`, `year?`, `leaveTypeId?` — because the HR officer is authorised to read every employee's records. The authorization is the role, not a per-record ownership check | `component-methods.md` §5, §8 · SRS §2.5 · SR-16 |
| 15 | Business Scenarios | What is the **search field** this unit's own Gate F story speaks of? | **The unit's approved Gate F baseline requires a search surface that no approved component contract provides.** Story **E-06-S10** — assigned to U-6 — has AC-1 *"when that name is typed into the search field, then the matching record is returned"* and AC-2, with checkpoints **QA-228** and **QA-229** whose registered surface is **`GET /api/hr/leave-requests`**. But the approved `HrService.listAllRequests` query is `{ page, pageSize, employeeId?, status?, year?, leaveTypeId? }` — it carries **no name field**, and `components.md` §7.1 SR-20 records the design's position that *"the design adds no separate search surface — a Bangla name reaches the caller through the paged, filterable list responses"*. **No approved source fixes the search parameter's name, its matching rule, or which column it matches.** The design **invents none** — recorded in §5 | `unit-of-work-story-map.md` §2 U-6 E-06-S10 · `qa-checkpoints.md` QA-228, QA-229 · SR-20, BR-20, NFR-14 · `components.md` §7.1 · `component-methods.md` §8 · `unit-of-work.md` §6.3.6 row 5 |
| 16 | Business Scenarios | Why does a U-6 story carry a **manager**-endpoint checkpoint? | E-06-S10's **AC-4** — *"Given a search is run by a manager… the results are restricted to that manager's own team"* — is checkpointed as **QA-231** with the registered surface **`GET /api/manager/leave-requests`**, a **C-6 / S-5** endpoint owned by **U-5**. The story is nonetheless assigned to **U-6**, because the assignment rule resolves on **AC-1's** surface (`GET /api/hr/leave-requests`). This is a **consequence of the approved assignment rule**, not an error to fix here: the checkpoint's definition, test name and `Proves` column are preserved verbatim, and **the story's unit does not change**. The design records it and leaves the assignment exactly as approved | `unit-of-work-story-map.md` §1.2, §2 U-6 E-06-S10, §3 · `qa-checkpoints.md` QA-231 · `unit-of-work.md` §6.3.6 row 6 |
| 17 | Business Scenarios | Does U-6 hold the employee's own balance read? | **No.** Follow-up 1's answer assigned **C-5 and S-4 to U-4**, so U-6 is unambiguously the HR-facing read surface and U-4 owns the employee's own balances. **No tenth unit was created** | `unit-of-work.md` §3.6, §6.3.6 row 6 |
| 18 | Frontend Components | Does this unit have UI? | **No.** C-7 is an `api/` component; the HR screens are W-4 in U-8. No `frontend-components.md` is produced | `unit-of-work.md` §3.6, §3.8 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `business-logic-model.md` | `listAllRequests`, `listAllBalances` and `getAnyRequest` in full; the query-driven filter model; the role-guard boundary; and the no-write-route obligation |
| `business-rules.md` | The 6 unit boundary conditions of §6.3.6 as executable checks, traced to SR/INV ids, plus the read-only-authority obligation, the letter-404 obligation, and the E-06-S10 search-surface gap stated in full |
| `domain-entities.md` | The HR query shapes, `LeaveRequestSummary`, `LeaveBalanceView`, `LeaveRequestDetail` as this unit consumes them, and the shared value types |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Whether the HR list row carries the employee's identity** | The approved `LeaveRequestSummary` and `LeaveBalanceView` shapes carry no employee id, and SRS §2.5 requires an every-employee list filterable by employee. **No approved source states the HR row's shape** — see question 7 |
| **The search parameter, its matching rule and the column it matches** | This unit's own Gate F story E-06-S10 and its checkpoints QA-228/QA-229 require a search on `GET /api/hr/leave-requests`, but the approved query carries no name field and `components.md` §7.1 records that no separate search surface was added. **No approved source reconciles the two, and none is invented** — see question 15 |
| **The story assignment behind QA-231** | E-06-S10's AC-4 is checkpointed against a **manager** endpoint owned by U-5, while the story is assigned to U-6 under the AC-1-surface rule. The assignment is **approved and unchanged**; only the consequence is recorded — see question 16 |
| **Which sort fields the HR lists accept, and the default order** | SRS §2.1 requires lists to be *sortable*; no approved source names a sort field or a default order |
| The default `pageSize` and its maximum | No approved value |
| The file paths of C-7 and S-6 | `unit-of-work.md` §5.3 records that no approved document fixes them |
| The test-runner choice | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |
