# NFR Requirements Plan — U-6 HR Records

**Stage:** Construction — NFR Requirements
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-requirements.md`
**Authorized by:** the user's NFR Requirements authorization of 2026-12-15 — all nine units, one continuous execution.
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
| **The NFR weight this unit carries** | **Read-scope and data exposure.** It is the only surface authorised to read **every** employee's records, so it is where the least-privilege question, the query-driven filter model and the E-06-S10 search-surface gap land |

**Step 1 sources read.** `aidlc-docs/construction/u-6-hr-records/functional-design/business-logic-model.md`, `business-rules.md`, `domain-entities.md` · `requirements.md` §5, §6.1–§6.4, §8, §9 · `srs.md` §2.1, §2.3, §2.5, §3.1, §3.3, §3.4, §3.7, §4, §4.1, §5, §7.1–§7.4 · `execution-plan.md` NFR Requirements rationale · `aidlc-state.md` SECURITY-01…15, PBT-01…10, Open Item 27.

---

## 2. Steps

- [x] **Step 1** — Analyze Functional Design
- [x] **Step 2** — Create this plan
- [x] **Step 3** — Generate context-appropriate questions (§3)
- [x] **Step 4** — Store this plan
- [x] **Step 5** — Collect and analyze answers (§3)
- [x] **Step 6** — Generate the two mandatory artefacts (§4)
- [ ] **Steps 7–9** — held at the nine-unit boundary

---

## 3. Questions and answers

| # | Category | Question | [Answer]: | Source |
|---|----------|----------|-----------|--------|
| 1 | Scalability Requirements | What result size does the HR surface expose? | The approved scope is **~120 employees and 8 managers** (D-P1-23), and this unit is authorised to read **every** employee's records and balances — so it is the largest read scope in the system. The bound is **paging**: `PagedResult<LeaveRequestSummary>` and `PagedResult<LeaveBalanceView>`. **The default `pageSize` and its maximum are not fixed by any approved source and none is invented** | D-P1-23 · SRS §2.5 · FR-12 · `component-methods.md` §8 · `u-6-…-functional-design-plan.md` Q1, Q2, §5 |
| 2 | Scalability Requirements | Is the HR filter bounded by the actor? | **No — deliberately.** Unlike `EmployeeRequestsService.listOwn`, whose filter is the actor's id and never the query, the HR list's filter is the **query** — `employeeId?`, `status?`, `year?`, `leaveTypeId?` — because the HR officer is authorised to read every employee's records. **The authorization is the role, not a per-record ownership check** | `component-methods.md` §5, §8 · SRS §2.5 · SR-16 · `u-6-…-functional-design-plan.md` Q14 |
| 3 | Performance Requirements | What performance target does the unit carry? | **None.** D-P1-23 records that no response-time, throughput, latency or concurrent-user target is defined. No index strategy, materialised view or cache is specified by any approved source, and none is invented | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| 4 | Performance Requirements | Is there a search index obligation? | **No approved source states one.** SRS §1.2 reason 5 records that PostgreSQL's indexed `LIMIT`/`OFFSET` with `ORDER BY` and `WHERE` is the direct implementation of the paged-list requirement; **no index, no full-text configuration and no search index is named**, and none is invented | SRS §1.2 reason 5 · FR-12 · `u-6-…-functional-design-plan.md` Q15 |
| 5 | Availability Requirements | Does the read-only unit carry an availability obligation? | The project's position applies unchanged: **none defined** — D-P1-26 records no guaranteed recovery objectives and best-effort recovery. A read surface has no state of its own; it observes values it cannot move | D-P1-26 · `requirements.md` §6.3 · `u-6-…-functional-design-plan.md` Q11 |
| 6 | Availability Requirements | What happens when the read cannot be served? | **404** when the request does not exist; **403** for any role other than `HR_OFFICER`; **401** with no valid credential. SRS §2.5 lists 401 and 403 for all three HR endpoints, and **no 404 on the two list endpoints** | SRS §2.1, §2.5 · `component-methods.md` §1.3, §8 · `u-6-…-functional-design-plan.md` Q12 |
| 7 | Security Requirements | What is the least-privilege position for this role? | **Read-only, and enforced at the server's authorisation layer** — not a hidden UI. No create, approve, reject, cancel or modify route is exposed to the role, and C-7 exposes no decision. **SECURITY-06 requires that read and write be separated**, which this unit satisfies structurally: it holds no write accessor at all | D-P1-39 · D-P1-11 · SECURITY-06, SECURITY-08 · PRD §3 · SRS §2.5 · `components.md` C-7 · `unit-of-work.md` §6.3.6 row 1 · `u-6-…-functional-design-plan.md` Q4 |
| 8 | Security Requirements | Does the HR officer's access extend to employees' letters? | **No.** SRS §2.5 states there is no letter endpoint for the HR officer, and a request for a letter as the HR officer answers **404**, exactly as it would for any other employee's record. **U-6 holds no letter component** — the refusal is delivered by U-7's `LettersService.getLetter` | SR-16 · D-P1-15 · BR-16 · SRS §2.3, §2.5 · `unit-of-work.md` §3.6, §6.3.6 row 3 · `u-6-…-functional-design-plan.md` Q5 |
| 9 | Security Requirements | Does the HR surface apply an ownership check? | **No — and that is the approved authorization.** `getAnyRequest` reads `findById` and `listByRequest` and raises `NotFoundError` when the request does not exist. **It calls no `IdentityService.assertOwns`** — SR-16 grants the HR officer read access to every employee's request records, so there is no ownership restriction for this role to enforce | `component-methods.md` §8 · `services.md` §4.6 · SRS §2.5, §5 SR-16 · `u-6-…-functional-design-plan.md` Q3 |
| 10 | Security Requirements | Where is the role check applied? | **At the route boundary, by C-2's role guard**, with the required role declared on the route. The guard authenticates first (**401**) and then checks the role (**403**); a route with no declared role is refused — deny by default. `services.md` §4.6 records the service-level `Raises` and `component-methods.md` §8's per-method tables show no `Raises` row on the two list methods: **the two are describing the same refusal at two altitudes** | `component-methods.md` §3, §8 · `services.md` §4.6 · NFR-06 · SECURITY-06, SECURITY-08 · `u-6-…-functional-design-plan.md` Q13 |
| 11 | Security Requirements | Does deactivation change what the HR officer sees? | **No.** D-P1-42 fixes that deactivation grants and removes no permission and leaves visibility unchanged. An active manager and the HR officer keep their existing access to an inactive user's historical requests and balances | D-P1-42 · SR-14, SR-16 · SRS §3.1 · `unit-of-work.md` §6.3.6 row 4 · `u-6-…-functional-design-plan.md` Q6 |
| 12 | Security Requirements | What personal data does the HR row expose? | The approved `LeaveRequestSummary` shape is `{ id, leaveTypeCode, startDate, endDate, workingDays, status, decidedAt? }` and `LeaveBalanceView` is `{ leaveTypeCode, leaveYear, openingDays, usedDays, remainingDays }`. **Neither carries an employee identifier**, yet SRS §2.5 requires the HR surface to list *every employee's* records, filterable by employee. **No approved source states whether the HR row carries the employee's identity, and none is invented** — Open Item 27 item 6 | `component-methods.md` §5, §6, §8 · SRS §2.5 · `u-6-…-functional-design-plan.md` Q7, §5 · Open Item 27 |
| 13 | Tech Stack Selection | What is the stack at this unit? | **Node.js (NestJS) in `api/`** with **PostgreSQL** by D-P1-01. The unit holds no write accessor, no transaction and no domain-rule call beyond `BalanceEngine.remaining` | D-P1-01 · SRS §1.1, §7.1 · `components.md` C-7 · `services.md` §4.6, §5.4 |
| 14 | Tech Stack Selection | Which property-based testing framework? | **`fast-check`**, per PBT-09's JavaScript/TypeScript entry, integrated with the project's existing test runner. Recorded in this unit's `tech-stack-decisions.md`. The runner itself remains a Construction-stage implementation detail | PBT-09 · D-P1-01 · `execution-plan.md` NFR Requirements rationale |
| 15 | Reliability Requirements | What is the `remainingDays` computation contract? | `opening_days − used_days`, computed by **`BalanceEngine.remaining`** — never by an expression in the service and never in the browser. This is what keeps the HR figure identical to the employee's own figure and to the sufficiency test's figure | INV-3 · `component-methods.md` §6, §8, §11 · `services.md` §4.6 · `u-6-…-functional-design-plan.md` Q9 |
| 16 | Reliability Requirements | Which statuses can the HR officer observe? | **All four** — `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED`. The HR surface is a read over the retained records; SR-12 and INV-9 keep a rejected and a cancelled request retrievable, and there is **no delete path anywhere in the application** | SRS §3.3, §5 SR-12 · INV-9 · `unit-of-work.md` §6.3.1 row 6 · `u-6-…-functional-design-plan.md` Q10 |
| 17 | Maintainability Requirements | What test obligations bind here? | NFR-15 — every acceptance criterion and edge case has at least one test named after it; API tests call each endpoint once with good input and once with bad, checking status code and body. NFR-16 — the checkpoints are the regression suite. NFR-17 — coverage **API 80%, web 65%**. This unit's baseline is small — 2 stories, 9 criteria, 9 checkpoints — but it carries **QA-228, QA-229 and QA-231**, whose surfaces and story assignment are recorded below | NFR-15, NFR-16, NFR-17 · `unit-of-work-story-map.md` §2 U-6 · `qa-checkpoints.md` QA-228, QA-229, QA-231 |
| 18 | Maintainability Requirements | What is the E-06-S10 search-surface position? | **A gap that is stated and not filled.** Story E-06-S10's AC-1 requires that *"when that name is typed into the search field, then the matching record is returned"*, and QA-228/QA-229 register the surface as `GET /api/hr/leave-requests`. But the approved `HrService.listAllRequests` query carries **no name field**, and `components.md` §7.1 SR-20 records that the design adds no separate search surface. **No approved source fixes the search parameter's name, its matching rule or which column it matches, and none is invented** — Open Item 27 item 5 | `unit-of-work-story-map.md` §2 U-6 E-06-S10 · `qa-checkpoints.md` QA-228, QA-229 · SR-20, BR-20, NFR-14 · `components.md` §7.1 · `component-methods.md` §8 · `unit-of-work.md` §6.3.6 row 5 · `u-6-…-functional-design-plan.md` Q15 · Open Item 27 |
| 19 | Maintainability Requirements | Why does a U-6 story carry a manager-endpoint checkpoint? | E-06-S10's **AC-4** — *"Given a search is run by a manager… the results are restricted to that manager's own team"* — is checkpointed as **QA-231** with the registered surface `GET /api/manager/leave-requests`, a **C-6 / S-5** endpoint owned by **U-5**. The story is nonetheless assigned to U-6 because the assignment rule resolves on **AC-1's** surface. This is a **consequence of the approved assignment rule, not an error to fix here**; the checkpoint's definition, test name and `Proves` column are preserved verbatim and **the story's unit does not change** | `unit-of-work-story-map.md` §1.2, §2 U-6 E-06-S10, §3 · `qa-checkpoints.md` QA-231 · `unit-of-work.md` §6.3.6 row 6 · `u-6-…-functional-design-plan.md` Q16 |
| 20 | Usability Requirements | What usability obligations bind here? | **UX-04** — lists say **what to do when they are empty**, and every page works on a phone and with the keyboard alone. The unit's contribution is the **response shapes** the HR shell renders. **NFR-14** — names and searches work in **Bangla as well as English** — binds the search surface this unit's own story requires, which is exactly the gap in question 18 | UX-04 · NFR-14 · SR-20 · SRS §8.1 · `u-6-…-functional-design-plan.md` Q15 |
| 21 | Usability Requirements | Is the leave `reason` visible to the HR officer? | **Yes, in the detail view.** SRS §3.3 fixes the reason as visible to the requester and to the HR officer, and **not** shown in the manager's pending list. `getAnyRequest` returns `LeaveRequestDetail`, which carries the decider's comment when there is one. The approved summary shape carries no reason, so the reason appears in the detail and not in the list | SRS §3.3 · D-P1-22 · `component-methods.md` §5, §8 · `u-6-…-functional-design-plan.md` Q8 |
| 22 | Maintainability Requirements | Does the unit own a deliverable document? | **It adds its own endpoint contracts to the shared OpenAPI document** authored by U-3 under D-UG-01 — for `GET /api/hr/leave-requests`, `GET /api/hr/leave-requests/:id` and `GET /api/hr/balances`. **The file path is not fixed by any approved decision** | D-UG-01 · NFR-01 · `unit-of-work-dependency.md` §3.3 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `nfr-requirements.md` | The NFRs that bind this unit by category; the least-privilege and read-scope obligations in full; the E-06-S10 search-surface gap stated and not filled; the positions it must not invent; and the open parameters it carries forward |
| `tech-stack-decisions.md` | The NestJS + PostgreSQL read stack and its reason, the OpenAPI contract contribution under D-UG-01, and the **PBT-09 `fast-check` selection** — recorded here, not in the approved SRS |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **The search parameter, its matching rule and the column it matches** | E-06-S10 and QA-228/QA-229 require a search, but the approved query carries no name field and `components.md` §7.1 records that no separate search surface was added — Open Item 27 item 5; **the user's call** |
| **Whether the HR list row carries the employee's identity** | The approved summary shapes carry no employee id, yet SRS §2.5 requires an every-employee list filterable by employee — Open Item 27 item 6 |
| **The story assignment behind QA-231** | E-06-S10's AC-4 is checkpointed against a **manager** endpoint owned by U-5, while the story is assigned to U-6 under the AC-1-surface rule. **The assignment is approved and unchanged** |
| **Which sort fields the HR lists accept, and the default order** | SRS §2.1 requires sortability; no approved source names a field |
| **The default `pageSize` and its maximum** | No approved value |
| **The index strategy** | SRS §1.2 reason 5 names the paged-list implementation; no approved source names an index |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **The test-runner choice** | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and allocation, never new rules |
