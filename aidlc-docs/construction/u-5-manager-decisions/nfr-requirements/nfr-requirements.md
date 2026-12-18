# NFR Requirements — U-5 Manager Decisions

**Stage:** Construction — NFR Requirements
**Unit:** U-5 Manager Decisions
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-5-manager-decisions-nfr-requirements-plan.md`
**Owns:** **C-6** Manager Decisions · **S-5** `ManagerService`
**Transactions:** **T-2** Approval — **rejection is explicitly not a transaction** · **Depends on:** U-1, U-2, U-3

> This document writes **allocation and references**, never **new rules**. Every non-functional requirement below is read from an approved artefact and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.
>
> **The governing workflow** is `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-requirements.md`. Its eight question categories are the section order below.

---

## 1. What this document is

The approved Gate G plan records this stage as *"largely a confirmation and a per-unit allocation rather than an invention"*: the 29 NFRs are already specified at `requirements.md` §6.1, and the technology is already fixed by D-P1-01. **This document allocates the applicable ones to this unit and records the positions the stage must not invent.**

| | |
|---|---|
| **The NFR weight this unit carries** | **Concurrency and data integrity** — the project's only row lock, the only balance write, and the invariant that the balance never goes below zero even under concurrent approvals |
| **Gate F baseline** | 13 stories · 62 acceptance criteria · 62 numbered checkpoints |
| **Unit boundary conditions** | 14 — `unit-of-work.md` §6.3.5 |
| **The single write it owns alone** | `LeaveBalanceRepository.incrementUsedDays` — called from **exactly one place**, S-5's `approve` (`services.md:248`) |
| **What it allocates** | NFR-06, NFR-07, NFR-13, NFR-15, NFR-16, NFR-17, NFR-19, NFR-20, NFR-22 |
| **Extension rules it carries** | SECURITY-06, -08, -13 · PBT-06, PBT-09 |

---

## 2. Scalability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Design load** | **~120 employees and 8 managers** | D-P1-23 |
| **The concurrency case the design carries** | **Two managers approving against the same balance at the same moment** — the case SRS §1.2 reason 1 names as the reason PostgreSQL was chosen | SRS §1.2 reason 1 · `services.md` §5.2 |
| **Concurrent-approval ceiling, lock-wait timeout, retry policy** | **None defined by any approved source**, and none invented | D-P1-23 · `services.md` §5.2 |
| **How the team list bounds its result size** | **By paging** — `PagedResult<TeamRequestSummary>`, **pending first**, which is part of the endpoint's contract | SRS §2.4 · `component-methods.md` §3, §7 · `services.md` §4.5 |
| **The team filter is the acting manager's team** | Resolved by `IdentityService.resolveTeam` — direct reports' requests and directly subordinate managers' **own** requests, and **nothing** from the subordinate managers' teams. **There is no `teamId` in the query** | `component-methods.md` §3, §7 · `services.md` §4.5 |
| **The default `pageSize` and its maximum** | **Not fixed**, and none is invented | See §10 |

---

## 3. Performance Requirements

| Requirement | Position | Source |
|---|---|---|
| **Response time, throughput, latency, concurrent users** | **None defined.** D-P1-23 records that none exists. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **The approval path reads the balance twice — deliberately** | Once under the lock at step 3 and once at step 4. **This is a correctness choice, not a performance target** | `services.md` §5.2 · `u-5-…-functional-design-plan.md` Q2 |
| **Lock-wait bound** | **Not fixed.** No approved source states a lock timeout, a deadlock-retry count or a statement timeout. **The mechanism the approved T-2 order fixes is the row lock, not a timing bound** | `services.md` §5.2 · `application-design.md` §6.5 |
| **The isolation level** | **Not fixed by any approved source.** The design uses PostgreSQL's default isolation together with the **explicit `SELECT … FOR UPDATE` row lock** at T-2 step 3. **The mechanism is the row lock, not the isolation level** | SRS §1.2 reason 1 · `services.md` §5.2 · `component-methods.md` §7 |

---

## 4. Availability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Availability, RTO, RPO** | **None defined.** D-P1-26 records no guaranteed recovery objectives and best-effort recovery | D-P1-26 · `requirements.md` §6.3 |
| **If the transaction cannot complete, it rolls back whole** | T-2 guarantees three things: the balance never goes below zero even under concurrent approvals (INV-3); the check-and-deduct is **one** atomic operation, not two racing reads; and the request's decided fields and its balance deduction **land together** (INV-7). **A partial approval is not a reachable state** | `services.md` §5.2, §9 · `unit-of-work.md` §3.5, §6.3.5 rows 5–7 |
| **There is no pre-check outside the transaction — deliberately** | A pre-check outside the transaction is exactly the window in which a stale balance passes a check and is then applied. With every check inside, **the check and the deduction see the same data** | `services.md` §5.2 · `unit-of-work.md` §6.3.5 row 3 |
| **When a touched year has no balance row** | Carried from U-4: INV-2 makes the row's existence a seed precondition and SR-06 gives no runtime insert path. **No approved source states what the endpoint answers, and no refusal is invented** | SRS §4.1 INV-2, §5 SR-06 · `u-4-…-functional-design-plan.md` Q10 |

---

## 5. Security Requirements

### 5.1 Authorization — SECURITY-06, SECURITY-08, NFR-06, NFR-13

| Obligation | Source |
|---|---|
| **Role first, then object.** 403 for a non-manager role; 404 for another team's request or one that does not exist; 409 for not-pending, self-approval, insufficient balance and the overlap re-check; 422 when a rejection's comment is missing; 401 with no valid credential | SRS §2.1, §2.4 · D-P1-40 · NFR-06, NFR-13 · SECURITY-06, SECURITY-08 |
| **The role check precedes the object check** — SRS §2.4 lists 403 before 404 | SRS §2.4 |
| **The self-approval check runs in the service, inside the transaction**, because it guards a write. `assertDecidableBy` compares `actor.id ≠ request.employeeId` and raises **409, not 403** — the actor *does* have the role to decide requests, they may not decide **this** one | INV-5 · `component-methods.md` §13 · `services.md` §5.2 · `unit-of-work.md` §6.3.5 row 4 |
| **The server refuses the self-approval**, so it does not depend on the UI hiding the button | INV-5 · `services.md` §5.2 |

### 5.2 Data exposure

| Obligation | Source |
|---|---|
| **The manager's comment never reaches the letter.** It is stored on the request in `manager_comment` and is **never included in the approval letter**. It is visible to the employee and to the HR officer per their access | SR-10 · D-P1-16 · SRS §3.3 · `unit-of-work.md` §6.3.5 row 10 |
| **The team summary omits the leave reason.** SRS §2.4 fixes that the reason is visible only in the detail view, not in the list | SRS §2.4 · D-P1-22 · `component-methods.md` §7 |
| **The team list row's employee identity is not stated by any approved source** — an open decision carried from the Functional Design, not invented here | SRS §2.4 · `component-methods.md` §7 · Open Item 27 item 6 |

### 5.3 Auditability — SECURITY-13

| Obligation | Source |
|---|---|
| SECURITY-13 is **Applicable — fully scoped** by D-P1-24: the request record carries the **decider identity, the decision timestamp and the comment** | SECURITY-13 · D-P1-24 · SRS §3.3 |
| **No separate audit-log table** and **no time-based deletion or retention workflow** | D-P1-24 |
| `assertDecidedFields` runs **before and after the write**, so an inconsistent pair can never be committed | INV-6, INV-7 · `component-methods.md` §13 |

### 5.4 Input validation — NFR-07, SECURITY-05

| Obligation | Source |
|---|---|
| `approve` takes `ApprovalInput: { comment? }` — **optional**; `reject` takes `RejectionInput: { comment: string }` — **required** | SR-10, INV-6 · D-P1-16 · `component-methods.md` §7 |
| A missing rejection comment is **422, not 409** — it is a missing required field, not a conflict | SRS §2.4 · `component-methods.md` §7 |
| **Every input is validated on the server** | NFR-07 · SECURITY-05 |

---

## 6. Tech Stack Selection

| Decision | Position | Source |
|---|---|---|
| **Language and framework** | **Node.js (NestJS) in `api/`** | D-P1-01 |
| **Database** | **PostgreSQL** — the row lock and the transaction are PostgreSQL's. SRS §1.2 reason 1 records that PostgreSQL gives row-level locking and serialisable transactions, so the check-and-deduct can be one atomic operation | D-P1-01 · SRS §1.2 reason 1 |
| **The property-based testing framework** | **`fast-check`** — see `tech-stack-decisions.md` | PBT-09 · D-P1-01 |
| **The test runner** | **Not chosen here** — Jest or Vitest remains a Construction-stage implementation detail | `execution-plan.md` |

---

## 7. Reliability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Under two concurrent approvals of the same employee's requests** | The `findForUpdate` lock **serialises** them. The second transaction's step-4 read cannot return a value the first has already changed, so its sufficiency test sees the post-deduction balance and refuses with **409** rather than driving the balance negative | `services.md` §5.2 · `application-design.md` §6.5 |
| **The transaction isolation level** | **Not fixed by any approved source.** The mechanism is the explicit `SELECT … FOR UPDATE` row lock at T-2 step 3. Carried from U-1's plan | SRS §1.2 reason 1 · `services.md` §5.2 · `component-methods.md` §7 · `u-1-…-functional-design-plan.md` Q6 |
| **The overlap re-check's exclusion** | **The request being decided** is excluded — otherwise every approval would overlap with itself. `OverlapEngine.assertNoOverlap` is given the employee's other requests, and the candidate is the request's own range | SR-07 · `component-methods.md` §12 · `components.md` C-11 responsibility 2 · `unit-of-work.md` §6.3.2 row 9 |
| **Which statuses block the re-check** | **An open decision carried from U-2** — no approved source enumerates them. Open Item 27 item 7 | SR-07 · `component-methods.md` §12 · Open Item 27 |
| **The call count of `incrementUsedDays` per approval** | Derived from the approved signature and the split row's not-null `balance_id`; **no approved source states the count explicitly**. **The total movement is fixed by INV-8 either way** | `component-methods.md` §15 · SRS §4.1 INV-8 |

---

## 8. Maintainability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Named tests** | Every acceptance criterion and edge case has at least one test named after it | NFR-15 · mentor Test rule 1 |
| **Unit tests away from the database and the network** | Unit tests cover each business rule away from the database and the network | NFR-15 · mentor Test rule 2 |
| **Per-endpoint tests** | API tests call each endpoint once with good input and once with bad, checking status code and body | NFR-15 · mentor Test rule 3 |
| **The regression suite** | The QA checkpoints are the regression suite, run by one command before each push | NFR-16 |
| **Coverage** | **API 80%, web 65%** | NFR-17 |
| **PBT-06 is Applicable here** | The leave-request lifecycle is a state machine whose result depends on prior operations, and the balance is mutable state. The rule names *"state machines and workflow engines"* | PBT-06 · `aidlc-state.md` PBT-06 |
| **Code quality** | Complexity **≤ 15** per function; **under 5%** duplication; one shared piece instead of copies | NFR-19 |
| **Linter discipline** | **No linter rule is switched off** | NFR-20 |
| **Supply chain** | Packages with no known high or critical security holes; the lock file committed | NFR-22 |
| **The unit's structural obligation** | **`incrementUsedDays` is called from exactly one place** — S-5's `approve` — so the deduction cannot be reached by accident from anywhere else | `services.md:248` · `unit-of-work.md` §6.3.5 row 14 |
| **The deliverable it contributes** | It adds its own endpoint contracts to the shared OpenAPI document authored by U-3 under D-UG-01 — for `GET /api/manager/leave-requests`, `GET /api/manager/leave-requests/:id`, `POST /api/manager/leave-requests/:id/approve` and `POST /api/manager/leave-requests/:id/reject`. **The file path is not fixed by any approved decision** | D-UG-01 · NFR-01 · `unit-of-work-dependency.md` §3.3 |
| **The order of the non-pending rows** | SRS §2.4 fixes **pending first**; no approved source fixes what orders the rest | SRS §2.4 |
| **Sort fields** | SRS §2.1 requires sortability; no approved source names a field | SRS §2.1 |

---

## 9. Usability Requirements

| Requirement | Position | Source |
|---|---|---|
| **UI** | **None at this unit** — C-6 is an `api/` component. The manager's decision screen is W-3 in U-8 | `components.md` §3 W-3 · `unit-of-work.md` §3.5 |
| **UX-03** | A manager sees **pending requests first** and **decides each one in a single step**, with the **comment box right there**. The pending-first ordering is part of the endpoint's contract, and **QA-116** is the browser checkpoint for the comment box | UX-03 · D-P1-17 · `component-methods.md` §7 · `qa-checkpoints.md` QA-116 |
| **The decision view's figures** | It returns **the current and the projected balance per affected year**, both computed by `BalanceEngine.project` **in the service layer**. The decision view neither assembles them nor lets the browser compute them | `component-methods.md` §7, §11 · `services.md` §4.5, §6.2 |
| **What the team summary omits** | **The leave reason** — SRS §2.4 fixes that it is visible only in the detail view | SRS §2.4 · D-P1-22 |

---

## 10. The positions this stage must not invent

| Not invented | Why |
|---|---|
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
| **What the endpoint answers when a touched year has no balance row** | Carried from U-4 — no refusal is invented |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **The test-runner choice** | Construction-stage implementation detail |

---

## 11. Extension compliance

### 11.1 Security Compliance

| Rule | Status at this unit |
|---|---|
| SECURITY-01 Encryption | **Not this unit's** — U-1's store |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 Application-level logging | **Not this unit's** — U-1's boundary; NFR-09 binds project-wide |
| SECURITY-04 HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| SECURITY-05 Input validation | **Applicable in part** — §5.4; the primary 422 surface is U-4's |
| **SECURITY-06** Least-privilege access policies | **Applicable — obligations allocated in §5.1** |
| SECURITY-07 Restrictive network configuration | **Not this unit's** — U-1's Compose posture |
| **SECURITY-08** Application-level access control | **Applicable — obligations allocated in §5.1** |
| SECURITY-09 Security hardening | **Not this unit's** — U-1's error boundary |
| SECURITY-10 Software supply chain | **Applicable project-wide** — obligations allocated in §8 |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in boundary |
| SECURITY-12 Authentication and credential management | **Not this unit's** — U-3's, with U-1's storage half |
| **SECURITY-13** Software and data integrity verification | **Applicable — fully scoped — obligations allocated in §5.3** |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15 |

**No security rule is non-compliant at this unit.** Three rules — SECURITY-06, SECURITY-08 and SECURITY-13 — are allocated here in full.

### 11.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 … RESILIENCY-15 | **No rule-level surface at this unit.** The unit's failure behaviour is the transaction's own rollback, which is a correctness property of T-2, not an availability target. RESILIENCY-08 is **N/A** project-wide |
| RESILIENCY-02, -03, -04, -09, -11, -14, -15 | **Guidance** — answered by Q26–Q33, steering design only, no certified target |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 11.3 PBT Compliance

| Rule | Status at this unit |
|---|---|
| **PBT-09** Framework selection | **Compliant** — `fast-check` selected and recorded in `tech-stack-decisions.md` |
| **PBT-06** Stateful property testing | **Applicable** — the leave-request lifecycle is a state machine; the balance is mutable state. Binds at Code Generation (Generation) |
| **PBT-03** Invariant properties | **Applicable** — INV-3, the balance never negative after a valid transaction. Binds at Code Generation (Generation) |
| PBT-01, -02, -04, -05, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See the U-2 plan's Q17 and U-2's `nfr-requirements.md` §8.1.

---

**End of `nfr-requirements.md` for U-5.**
