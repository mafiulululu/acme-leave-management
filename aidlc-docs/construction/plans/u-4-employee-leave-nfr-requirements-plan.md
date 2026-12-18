# NFR Requirements Plan — U-4 Employee Leave

**Stage:** Construction — NFR Requirements
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-requirements.md`
**Authorized by:** the user's NFR Requirements authorization of 2026-12-15 — all nine units, one continuous execution.
**Unit slug:** `u-4-employee-leave` — a directory-placement choice only.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The employee's own surface — their requests **and** their balances — including the two transactions that write a request |
| **Owns** | **C-4** Leave Requests (employee) · **C-5** Balances (employee) · **S-3** `EmployeeRequestsService` · **S-4** `EmployeeBalancesService` |
| **Transactions** | **T-1** Submission · **T-3** Cancellation — `services.md` §5.1, §5.3 |
| **Depends on** | U-1, U-2, U-3 |
| **Gate F baseline** | 23 stories · 106 acceptance criteria · 106 numbered checkpoints — `unit-of-work-story-map.md` §2, U-4 |
| **Unit boundary conditions** | 14 — `unit-of-work.md` §6.3.4 |
| **The one write it must never make** | `used_days`. U-4 **reads** the balance in `preview`, `submit` and `listOwn`; the only write in the system is in U-5 |
| **The NFR weight this unit carries** | **Input validation and request-shaping.** It is the largest Gate F baseline in the project, the unit that owns the 422 contract and the request-body surface, and the unit where the paged-list and sort obligations land |

**Step 1 sources read.** `aidlc-docs/construction/u-4-employee-leave/functional-design/business-logic-model.md`, `business-rules.md`, `domain-entities.md` · `requirements.md` §5, §6.1–§6.4, §8, §9 · `srs.md` §2.1, §2.3, §3.1–§3.5, §4, §4.1, §5, §7.1–§7.4 · `execution-plan.md` NFR Requirements rationale · `aidlc-state.md` SECURITY-01…15, PBT-01…10.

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
| 1 | Scalability Requirements | What load does this unit carry? | The approved scope is **~120 employees and 8 managers** (D-P1-23). This unit carries the largest Gate F baseline — **23 stories, 106 acceptance criteria, 106 checkpoints** — and the project's two request-writing transactions. **No approved source states a submission rate, a list-size ceiling or a concurrent-submission limit**, and none is invented | D-P1-23 · `unit-of-work-story-map.md` §2 U-4 · `unit-of-work.md` §3.4 |
| 2 | Scalability Requirements | How do the lists bound their result size? | **By paging.** Every list response is `PagedResult<T>` — `{ items, page, pageSize, total }` — and the filter on `listOwn` is **the actor's id, never the query**, so a caller cannot widen the result by asking. **The default `pageSize` and its maximum are not fixed by any approved source and none is invented** | FR-12 · SRS §2.1 · `component-methods.md` §5 · `u-4-…-functional-design-plan.md` Q8, §5 |
| 3 | Performance Requirements | What performance target does the unit carry? | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. The preview endpoint may be called as often as the dates change, and no approved source places a rate limit or a debounce on it | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 · `u-4-…-functional-design-plan.md` Q4 |
| 4 | Performance Requirements | Does `preview` do work the submission does not? | **No — they are the same functions.** `submit` calls `WorkingDayEngine.count` and `WorkingDayEngine.splitByYear` exactly as `preview` does; there is **no dry-run flag**. The preview takes **no transaction**, creates nothing and **does not refuse** | `services.md` §4.3, §5.4, §6.1 · `application-design.md` §6.4 · `u-4-…-functional-design-plan.md` Q4, Q13 |
| 5 | Availability Requirements | What happens when a touched year has no balance row? | **INV-2 makes the row's existence a seed precondition and SR-06 gives no runtime insert path**, so the case is outside the approved model. **No approved source states what the endpoint answers, and no refusal is invented** — recorded as an open parameter carried from the Functional Design | SRS §4.1 INV-2, §5 SR-06 · `services.md` §8.1 · `u-4-…-functional-design-plan.md` Q10, §5 |
| 6 | Availability Requirements | Does the unit carry a degradation path? | **No.** A refusal is a refusal: the two refusals — overlap and insufficient balance — both run **before the first write**, so a refused submission writes nothing at all. There is no partial submission and no queued retry | `services.md` §3.1, §4.3 · `unit-of-work.md` §6.3.4 rows 1–2 · `u-4-…-functional-design-plan.md` Q1 |
| 7 | Security Requirements | What input validation does the unit owe? | **Every input is validated on the server** (NFR-07; SECURITY-05). SECURITY-05's verification additionally requires type, length and format validation, sanitization, **parameterized queries** and **request body size limits**. A malformed body or a missing field answers **422 naming the bad field**; `end_date` before `start_date` answers **422 naming `end_date`**. **No approved source fixes a body-size limit, a field length or a reason-length ceiling, and none is invented** | NFR-07 · SECURITY-05 · SRS §2.1, §2.3 · `u-4-…-functional-design-plan.md` Q11 |
| 8 | Security Requirements | What does the unit owe on injection? | **Parameterized queries**, per SECURITY-05. The persistence layer is U-1's, and U-4's only filter source is the actor's id — never a caller-supplied employee id — so a caller cannot widen a result by asking | SECURITY-05 · `component-methods.md` §5 · `services.md` §4.3 · `u-4-…-functional-design-plan.md` Q8 |
| 9 | Security Requirements | Where is the object-level check applied? | **Twice** — the guard at the route boundary and `IdentityService.assertOwns` inside the service immediately before the write. `getOwn` and `cancel` call `assertOwns`; `listOwn` needs no per-record check because the actor's id is the filter. Another employee's request answers **404**, indistinguishable from one that does not exist | `component-methods.md` §3 · `services.md` §3.3, §4.3 · NFR-13 · SECURITY-08 · `u-4-…-functional-design-plan.md` Q17 |
| 10 | Security Requirements | Does the unit ever compute a figure the browser could compute? | **Never.** The working-day rule is backend-only; the web part sends the dates to `POST /api/leave-requests/preview` and renders what comes back. This is what makes "one rule wherever it is displayed" enforceable rather than aspirational | `application-design.md` §6.10 · `components.md` §3 W-2 · `unit-of-work.md` §6.3.4 row 13 · `u-4-…-functional-design-plan.md` Q15 |
| 11 | Security Requirements | What does the unit owe on the transaction's failure mode? | T-1 encloses the overlap test, the per-year sufficiency test, the request insert and the split-row inserts — **and nothing else**. No balance row is touched. A refusal inside T-1 writes nothing, so there is nothing to roll back | `services.md` §5.1 · `component-dependency.md` constraint 10 · `unit-of-work.md` §6.3.4 rows 1, 3 · `u-4-…-functional-design-plan.md` Q2 |
| 12 | Tech Stack Selection | What is the stack at this unit? | **Node.js (NestJS) in `api/`** by D-P1-01. No framework, ORM or validation library beyond the NestJS data layer and the approved validation pipe is named by any approved source | D-P1-01 · SRS §1.1, §7.1 · `components.md` C-4, C-5 |
| 13 | Tech Stack Selection | Which property-based testing framework? | **`fast-check`**, per PBT-09's JavaScript/TypeScript entry, integrated with the project's existing test runner. Recorded in this unit's `tech-stack-decisions.md`. The runner itself remains a Construction-stage implementation detail | PBT-09 · D-P1-01 · `execution-plan.md` NFR Requirements rationale |
| 14 | Reliability Requirements | What is the refusal contract? | Insufficient balance at submission → **409**; overlap at submission → **409**; malformed body or missing field → **422** naming the bad field; `end_date` before `start_date` → **422** naming `end_date`; another employee's request → **404**; cancel after a decision → **409**; no valid credential → **401**. **No service chooses a status code** — the boundary and C-15 do | SRS §2.1, §2.3, §3.3 · D-P1-40 · `component-methods.md` §1.2, §1.3, §5 · `u-4-…-functional-design-plan.md` Q11, Q16 |
| 15 | Reliability Requirements | What does cancellation release? | **Nothing.** Nothing was reserved at submission, so there is nothing to release. The status becomes `CANCELLED`, the record is **retained**, and no balance row is touched | `services.md` §5.3 · SR-03, SR-08, SR-12, INV-9 · `unit-of-work.md` §6.3.4 row 6 · `u-4-…-functional-design-plan.md` Q12 |
| 16 | Maintainability Requirements | What test obligations bind here? | NFR-15 — every acceptance criterion and edge case has at least one test named after it; unit tests cover each business rule **away from the database and the network**; API tests call each endpoint **once with good input and once with bad**, checking status code and body. NFR-16 — the checkpoints are the regression suite, one command before each push. NFR-17 — coverage **API 80%, web 65%**. With 106 criteria, this unit carries the largest share of that obligation | NFR-15, NFR-16, NFR-17 · SRS §7.2 · `unit-of-work-story-map.md` §2 U-4 |
| 17 | Maintainability Requirements | What code-quality obligation binds here? | NFR-19 — short functions, one shared piece instead of copies, no dead code or debug lines, comments only for *why*, **complexity ≤ 15** per function, **under 5%** duplication. NFR-20 — no linter rule switched off. The unit's structural obligation is that the preview and the submission **share one calculation** rather than two implementations that agree | NFR-19, NFR-20 · `services.md` §6.1 · `application-design.md` §6.4 · `u-4-…-functional-design-plan.md` Q13 |
| 18 | Maintainability Requirements | Does the unit own a deliverable document? | **It adds its own endpoint contracts to the shared OpenAPI document** authored by U-3 under D-UG-01 — the paths, methods, access rules, status codes and payload schemas for `GET /api/leave-requests`, `POST /api/leave-requests`, `GET /api/leave-requests/:id`, `POST /api/leave-requests/preview`, `POST /api/leave-requests/:id/cancel` and `GET /api/balances`. **The document's file path is not fixed by any approved decision** | D-UG-01 · NFR-01 · `unit-of-work-dependency.md` §3.3 · `u-4-…-functional-design-plan.md` Q13 |
| 19 | Usability Requirements | What usability obligations bind here? | **UX-01** — the apply form shows the **working days** and the **balance left** as soon as both dates are picked, which is what the preview endpoint exists to serve. **UX-02** — an error appears **beside the field that caused it**, in plain words, and the form **keeps what was typed**, which is why the 422 payload carries `field`. **UX-04** — lists say what to do when they are empty. The unit's contribution is the **response shapes** that carry those figures and that field | UX-01, UX-02, UX-04 · SRS §8.1 · `u-4-…-functional-design/domain-entities.md` · `u-4-…-functional-design-plan.md` Q5 |
| 20 | Usability Requirements | Does the preview response need a request id? | **No.** It is **not request-scoped** — no `LeaveRequest` exists at the moment the preview is shown, so a `:id` would have no value to bind to. The preview takes `leave_type_id`, `start_date` and `end_date`; **the reason is not needed to compute the figures** | `component-methods.md` §5 · SRS §2.3 · `unit-of-work.md` §6.3.4 row 7 · `u-4-…-functional-design-plan.md` Q5, Q14 |
| 21 | Reliability Requirements | Why does `preview` read `LeaveRequestRepository.listByEmployee`? | **No approved source states what the read is for.** `services.md` §4.3 lists it in `preview`'s **Reads** row, but its **Calls** row contains no overlap assertion and the same section states the preview does not refuse on overlap. **Nothing is invented** — recorded as an open parameter carried from the Functional Design | `services.md` §4.3, §5.4 · `u-4-…-functional-design-plan.md` §5 |
| 22 | Maintainability Requirements | Which sort fields do the lists accept? | **Not fixed.** SRS §2.1 requires lists to be **sortable**, but no approved source names a sort field or a default order for the employee's own list. **None is invented** | SRS §2.1 · FR-12 · `u-4-…-functional-design-plan.md` §5 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `nfr-requirements.md` | The NFRs that bind this unit by category; the SECURITY-05/08 obligations it carries in full; the UX-01/02/04 response obligations; the positions it must not invent; and the open parameters it carries forward |
| `tech-stack-decisions.md` | The NestJS `api/` stack and its reason, the OpenAPI contract contribution under D-UG-01, and the **PBT-09 `fast-check` selection** — recorded here, not in the approved SRS |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **What the endpoint answers when a touched year has no balance row** | INV-2 makes it a seed precondition and SR-06 gives no runtime insert path; **no refusal is invented** |
| **Why `preview` reads `LeaveRequestRepository.listByEmployee`** | `services.md` §4.3 lists the read but no `Calls` row explains it, and the same section states the preview does not refuse on overlap |
| **The default `pageSize` and its maximum** | No approved value |
| **Which sort fields the lists accept** | SRS §2.1 requires sortability; no approved source names a field |
| **The request body size limit and field-length ceilings** | SECURITY-05 requires both; no approved value |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **The test-runner choice** | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and allocation, never new rules |
