# NFR Requirements Plan — U-5 Manager Decisions

**Stage:** Construction — NFR Requirements
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-requirements.md`
**Authorized by:** the user's NFR Requirements authorization of 2026-12-15 — all nine units, one continuous execution.
**Unit slug:** `u-5-manager-decisions` — a directory-placement choice only.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The manager's view of their own team and the decision on those requests — **the only place in the system that writes `used_days`** |
| **Owns** | **C-6** Manager Decisions · **S-5** `ManagerService` |
| **Transactions** | **T-2** Approval — `services.md` §5.2. **Rejection is explicitly not a transaction** |
| **Depends on** | U-1, U-2, U-3 |
| **Gate F baseline** | 13 stories · 62 acceptance criteria · 62 numbered checkpoints — `unit-of-work-story-map.md` §2, U-5 |
| **Unit boundary conditions** | 14 — `unit-of-work.md` §6.3.5 |
| **The single write it owns alone** | `LeaveBalanceRepository.incrementUsedDays` — called from **exactly one place**, S-5's `approve` (`services.md:248`) |
| **The NFR weight this unit carries** | **Concurrency and data integrity.** It holds the project's only row lock, the only balance write, and the invariant that the balance never goes below zero even under concurrent approvals |

**Step 1 sources read.** `aidlc-docs/construction/u-5-manager-decisions/functional-design/business-logic-model.md`, `business-rules.md`, `domain-entities.md` · `requirements.md` §5, §6.1–§6.4, §8, §9 · `srs.md` §1.2, §2.1, §2.4, §3.3–§3.5, §4, §4.1, §5, §7.1–§7.4 · `execution-plan.md` NFR Requirements rationale · `aidlc-state.md` SECURITY-01…15, RESILIENCY-01…15, PBT-01…10.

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
| 1 | Scalability Requirements | What concurrency does this unit have to survive? | The approved scope is **~120 employees and 8 managers** (D-P1-23), and the design's own concurrency case is **two managers approving against the same balance at the same moment** — the case SRS §1.2 reason 1 names as the reason PostgreSQL was chosen. **No approved source states a concurrent-approval ceiling, a lock-wait timeout or a retry policy**, and none is invented | D-P1-23 · SRS §1.2 reason 1 · `services.md` §5.2 · `u-5-…-functional-design-plan.md` Q19 |
| 2 | Scalability Requirements | How does the team list bound its result size? | **By paging** — `PagedResult<TeamRequestSummary>`, **pending first**, which is part of the endpoint's contract. The team filter is the acting manager's team as resolved by `IdentityService.resolveTeam` — direct reports' requests and directly subordinate managers' **own** requests, and nothing from the subordinate managers' teams. **There is no `teamId` in the query.** **The default `pageSize` and its maximum are not fixed and none is invented** | SRS §2.4 · `component-methods.md` §3, §7 · `services.md` §4.5 · `u-5-…-functional-design-plan.md` Q11, Q12 |
| 3 | Performance Requirements | What performance target does the unit carry? | **None.** D-P1-23 records that no response-time, throughput, latency or concurrent-user target is defined. The approval path deliberately **reads the balance row twice** — once under the lock at step 3 and once at step 4 — which is a correctness choice, not a performance target | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 · `u-5-…-functional-design-plan.md` Q2 |
| 4 | Performance Requirements | Is there a lock-wait bound? | **Not fixed.** No approved source states a lock timeout, a deadlock-retry count or a statement timeout. The mechanism the approved T-2 order fixes is the **row lock**, not a timing bound | `services.md` §5.2 · `application-design.md` §6.5 · `u-5-…-functional-design-plan.md` Q1, Q19 |
| 5 | Availability Requirements | What happens if the transaction cannot complete? | It **rolls back whole**. T-2 guarantees three things: the balance never goes below zero even under concurrent approvals (INV-3); the check-and-deduct is **one** atomic operation, not two racing reads; and the request's decided fields and its balance deduction **land together** (INV-7). A partial approval is not a reachable state | `services.md` §5.2, §9 · `unit-of-work.md` §3.5, §6.3.5 rows 5–7 · `u-5-…-functional-design-plan.md` Q18 |
| 6 | Availability Requirements | Is there a pre-check outside the transaction? | **No — deliberately.** A pre-check outside the transaction is exactly the window in which a stale balance passes a check and is then applied. With every check inside, the check and the deduction see the same data | `services.md` §5.2 · `unit-of-work.md` §6.3.5 row 3 · `u-5-…-functional-design-plan.md` Q3 |
| 7 | Security Requirements | What authorization binds the decision endpoints? | **Role first, then object.** **403** for a non-manager role; **404** for another team's request or one that does not exist; **409** for not-pending, self-approval, insufficient balance and the overlap re-check; **422** when a rejection's comment is missing; **401** with no valid credential. The role check precedes the object check — SRS §2.4 lists 403 before 404 | SRS §2.1, §2.4 · D-P1-40 · NFR-06, NFR-13 · SECURITY-06, SECURITY-08 · `u-5-…-functional-design-plan.md` Q15 |
| 8 | Security Requirements | Where does the self-approval check run? | **In the service, inside the transaction**, because it guards a write. `assertDecidableBy` compares `actor.id ≠ request.employeeId` and raises **409, not 403** — the actor *does* have the role to decide requests, they may not decide **this** one. The server refuses the self-approval, so it does not depend on the UI hiding the button | INV-5 · `component-methods.md` §13 · `services.md` §5.2 · `unit-of-work.md` §6.3.5 row 4 · `u-5-…-functional-design-plan.md` Q6, Q13 |
| 9 | Security Requirements | Does the manager's comment reach the letter? | **Never.** It is stored on the request in `manager_comment` and is **never included in the approval letter**. It is visible to the employee and to the HR officer per their access | SR-10 · D-P1-16 · SRS §3.3 · `unit-of-work.md` §6.3.5 row 10 · `u-5-…-functional-design-plan.md` Q17 |
| 10 | Security Requirements | What does the unit owe on auditability? | SECURITY-13 is **Applicable — fully scoped** by D-P1-24: the request record carries the **decider identity, the decision timestamp and the comment**, with **no separate audit-log table** and **no time-based deletion or retention workflow**. `assertDecidedFields` runs **before and after the write**, so an inconsistent pair can never be committed | SECURITY-13 · D-P1-24 · INV-6, INV-7 · `component-methods.md` §13 · `u-5-…-functional-design-plan.md` Q9 |
| 11 | Security Requirements | What is the input contract on the decision? | `approve` takes `ApprovalInput: { comment? }` — **optional**; `reject` takes `RejectionInput: { comment: string }` — **required**. A missing rejection comment is **422**, not 409 — it is a missing required field, not a conflict. Every input is validated on the server | SR-10, INV-6 · D-P1-16 · NFR-07 · SECURITY-05 · `component-methods.md` §7 · `u-5-…-functional-design-plan.md` Q16 |
| 12 | Tech Stack Selection | What is the stack at this unit? | **Node.js (NestJS) in `api/`** with **PostgreSQL** by D-P1-01 — the row lock and the transaction are PostgreSQL's. SRS §1.2 reason 1 records that PostgreSQL gives row-level locking and serialisable transactions, so the check-and-deduct can be one atomic operation | D-P1-01 · SRS §1.2 reason 1 · `services.md` §5.2 |
| 13 | Tech Stack Selection | Which property-based testing framework? | **`fast-check`**, per PBT-09's JavaScript/TypeScript entry, integrated with the project's existing test runner. Recorded in this unit's `tech-stack-decisions.md`. The runner itself remains a Construction-stage implementation detail | PBT-09 · D-P1-01 · `execution-plan.md` NFR Requirements rationale |
| 14 | Reliability Requirements | What is the transaction isolation level? | **Not fixed by any approved source.** The design uses PostgreSQL's default isolation together with the **explicit `SELECT … FOR UPDATE` row lock** at T-2 step 3, which is what makes the check-and-deduct one atomic operation. **The mechanism is the row lock, not the isolation level** — the level itself is an open parameter carried from U-1's plan | SRS §1.2 reason 1 · `services.md` §5.2 · `component-methods.md` §7 `approve` · `u-1-…-functional-design-plan.md` Q6 · `u-5-…-functional-design-plan.md` Q19 |
| 15 | Reliability Requirements | What happens under two concurrent approvals of the same employee's requests? | The `findForUpdate` lock **serialises** them. The second transaction's step-4 read cannot return a value the first has already changed, so its sufficiency test sees the post-deduction balance and refuses with **409** rather than driving the balance negative | `services.md` §5.2 · `application-design.md` §6.5 · `u-5-…-functional-design-plan.md` Q19 |
| 16 | Reliability Requirements | What is the overlap re-check's exclusion? | **The request being decided** is excluded — otherwise every approval would overlap with itself. `OverlapEngine.assertNoOverlap` is given the employee's other requests, and the candidate is the request's own range. **Which statuses block the re-check is an open decision carried from U-2** — no approved source enumerates them | SR-07 · `component-methods.md` §12 · `components.md` C-11 responsibility 2 · `unit-of-work.md` §6.3.2 row 9 · `u-5-…-functional-design-plan.md` Q8, §5 |
| 17 | Maintainability Requirements | What test obligations bind here? | NFR-15 — every acceptance criterion and edge case has at least one test named after it; unit tests cover each business rule away from the database and the network; API tests call each endpoint once with good input and once with bad. NFR-16 — the checkpoints are the regression suite. NFR-17 — coverage **API 80%, web 65%**. PBT-06 is **Applicable** here — the leave request lifecycle is a state machine whose result depends on prior operations, and the balance is mutable state | NFR-15, NFR-16, NFR-17 · PBT-06 · `aidlc-state.md` PBT-06 · `unit-of-work-story-map.md` §2 U-5 |
| 18 | Maintainability Requirements | What code-quality obligation binds here? | NFR-19 — complexity **≤ 15** per function, under 5% duplication, one shared piece instead of copies. NFR-20 — no linter rule switched off. The unit's structural obligation is that **`incrementUsedDays` is called from exactly one place** — S-5's `approve` — so the deduction cannot be reached by accident from anywhere else | NFR-19, NFR-20 · `services.md:248` · `unit-of-work.md` §6.3.5 row 14 · `u-5-…-functional-design-plan.md` §1 |
| 19 | Usability Requirements | What usability obligations bind here? | **UX-03** — a manager sees **pending requests first** and **decides each one in a single step**, with the **comment box right there**; the pending-first ordering is part of the endpoint's contract, and QA-116 is the browser checkpoint for the comment box. The decision view returns **the current and the projected balance per affected year**, both computed by `BalanceEngine.project` **in the service layer** — the decision view neither assembles them nor lets the browser compute them | UX-03 · D-P1-17 · `component-methods.md` §7, §11 · `services.md` §4.5, §6.2 · `u-5-…-functional-design-plan.md` Q10, Q11 |
| 20 | Usability Requirements | What does the team summary omit? | **The leave reason.** SRS §2.4 fixes that the reason is visible only in the detail view, not in the list. **The team list row's employee identity is not stated by any approved source** — an open decision carried from the Functional Design, not invented here | SRS §2.4 · D-P1-22 · `component-methods.md` §7 · Open Item 27 item 6 |
| 21 | Maintainability Requirements | Does the unit own a deliverable document? | **It adds its own endpoint contracts to the shared OpenAPI document** authored by U-3 under D-UG-01 — for `GET /api/manager/leave-requests`, `GET /api/manager/leave-requests/:id`, `POST /api/manager/leave-requests/:id/approve` and `POST /api/manager/leave-requests/:id/reject`. **The file path is not fixed by any approved decision** | D-UG-01 · NFR-01 · `unit-of-work-dependency.md` §3.3 |
| 22 | Reliability Requirements | What does the unit answer when a touched year has no balance row? | Carried from U-4: INV-2 makes the row's existence a seed precondition and SR-06 gives no runtime insert path. **No approved source states what the endpoint answers, and no refusal is invented** | SRS §4.1 INV-2, §5 SR-06 · `u-4-…-functional-design-plan.md` Q10 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `nfr-requirements.md` | The NFRs that bind this unit by category; the concurrency and data-integrity obligations in full; the SECURITY-06/08/13 obligations; the positions it must not invent; and the open parameters it carries forward |
| `tech-stack-decisions.md` | The NestJS + PostgreSQL stack and the row-lock reason, the OpenAPI contract contribution under D-UG-01, and the **PBT-09 `fast-check` selection** — recorded here, not in the approved SRS |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **The transaction isolation level** | No approved value; the row lock, not the isolation level, is the approved mechanism |
| **The lock-wait timeout, deadlock-retry count and statement timeout** | No approved value |
| **The exact call count of `incrementUsedDays` per approval** | Derived from the approved signature and the split row's not-null `balance_id`; no approved source states the count explicitly. **The total movement is fixed by INV-8 either way** |
| **The order of the non-pending rows behind "pending first"** | SRS §2.4 fixes pending first; no approved source fixes what orders the rest |
| **Which sort fields the team list accepts** | SRS §2.1 requires sortability; no approved source names a field |
| **Which statuses block the overlap re-check** | Carried from U-2 — Open Item 27 item 7; **the user's call** |
| **The team list row's employee identity** | Open Item 27 item 6 — no approved source states it |
| **The default `pageSize` and its maximum** | No approved value |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **The test-runner choice** | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and allocation, never new rules |
