# NFR Requirements — U-6 HR Records

**Stage:** Construction — NFR Requirements
**Unit:** U-6 HR Records
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-6-hr-records-nfr-requirements-plan.md`
**Owns:** **C-7** HR Records · **S-6** `HrService` — **C-7 only**; C-5 and S-4 are in U-4
**Transactions:** *(none)* — a query service, reads only · **Depends on:** U-1, U-2, U-3

> This document writes **allocation and references**, never **new rules**. Every non-functional requirement below is read from an approved artefact and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.
>
> **The governing workflow** is `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-requirements.md`. Its eight question categories are the section order below.

---

## 1. What this document is

The approved Gate G plan records this stage as *"largely a confirmation and a per-unit allocation rather than an invention"*: the 29 NFRs are already specified at `requirements.md` §6.1, and the technology is already fixed by D-P1-01. **This document allocates the applicable ones to this unit and records the positions the stage must not invent.**

| | |
|---|---|
| **The NFR weight this unit carries** | **Read-scope and data exposure** — the only surface authorised to read **every** employee's records, so it is where the least-privilege question, the query-driven filter model and the E-06-S10 search-surface gap land |
| **Gate F baseline** | 2 stories · 9 acceptance criteria · 9 numbered checkpoints |
| **Unit boundary conditions** | 6 — `unit-of-work.md` §6.3.6 |
| **The absence that is a design fact** | There is no `HrService.approve` and no `HrService.reject`. D-P1-39 grants HR no approval authority, and PRD §3 authorises exactly three roles |
| **What it allocates** | NFR-06, NFR-13, NFR-14, NFR-15, NFR-16, NFR-17, NFR-19, NFR-20, NFR-22 |
| **Extension rules it carries** | SECURITY-06, -08 · PBT-09 |

---

## 2. Scalability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Design load** | **~120 employees and 8 managers** | D-P1-23 |
| **The result size this surface exposes** | It is authorised to read **every** employee's records and balances — **the largest read scope in the system**. The bound is **paging**: `PagedResult<LeaveRequestSummary>` and `PagedResult<LeaveBalanceView>` | D-P1-23 · SRS §2.5 · FR-12 · `component-methods.md` §8 |
| **The HR filter is bounded by the query, not by the actor — deliberately** | Unlike `EmployeeRequestsService.listOwn`, whose filter is the actor's id and never the query, the HR list's filter is the **query** — `employeeId?`, `status?`, `year?`, `leaveTypeId?` — because the HR officer is authorised to read every employee's records. **The authorization is the role, not a per-record ownership check** | `component-methods.md` §5, §8 · SRS §2.5 · SR-16 |
| **The default `pageSize` and its maximum** | **Not fixed by any approved source**, and none is invented | See §10 |

---

## 3. Performance Requirements

| Requirement | Position | Source |
|---|---|---|
| **Response time, throughput, latency, concurrent users** | **None defined.** D-P1-23 records that none exists. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **Index strategy, materialised view, cache** | **None specified by any approved source**, and none invented | D-P1-23 · `requirements.md` §6.3 |
| **Search index obligation** | **No approved source states one.** SRS §1.2 reason 5 records that PostgreSQL's indexed `LIMIT`/`OFFSET` with `ORDER BY` and `WHERE` is the direct implementation of the paged-list requirement; **no index, no full-text configuration and no search index is named** | SRS §1.2 reason 5 · FR-12 |
| **The index strategy itself** | **An open parameter** — SRS §1.2 reason 5 names the paged-list implementation; no approved source names an index | See §10 |

---

## 4. Availability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Availability, RTO, RPO** | **None defined.** D-P1-26 records no guaranteed recovery objectives and best-effort recovery | D-P1-26 · `requirements.md` §6.3 |
| **This unit's own state** | **None.** A read surface has no state of its own; it observes values it cannot move | `unit-of-work.md` §3.6 · `services.md` §4.6 |
| **When the read cannot be served** | **404** when the request does not exist; **403** for any role other than `HR_OFFICER`; **401** with no valid credential. SRS §2.5 lists 401 and 403 for all three HR endpoints, and **no 404 on the two list endpoints** | SRS §2.1, §2.5 · `component-methods.md` §1.3, §8 |

---

## 5. Security Requirements

### 5.1 Least privilege — SECURITY-06, SECURITY-08, D-P1-39

| Obligation | Source |
|---|---|
| **Read-only, enforced at the server's authorisation layer** — not a hidden UI. No create, approve, reject, cancel or modify route is exposed to the role, and C-7 exposes no decision | D-P1-39 · D-P1-11 · SECURITY-06, SECURITY-08 · PRD §3 · SRS §2.5 · `components.md` C-7 · `unit-of-work.md` §6.3.6 row 1 |
| **SECURITY-06 requires that read and write be separated**, which this unit satisfies **structurally**: it holds no write accessor at all | SECURITY-06 · `component-methods.md` §8 |
| **No `HrService.approve` and no `HrService.reject` exist.** D-P1-39 grants HR no approval authority | D-P1-39 · `services.md` §4.6 |

### 5.2 The read scope — SR-16

| Obligation | Source |
|---|---|
| **`getAnyRequest` applies no ownership check — and that is the approved authorization.** It reads `findById` and `listByRequest` and raises `NotFoundError` when the request does not exist. **It calls no `IdentityService.assertOwns`** — SR-16 grants the HR officer read access to every employee's request records, so there is no ownership restriction for this role to enforce | `component-methods.md` §8 · `services.md` §4.6 · SRS §2.5, §5 SR-16 |
| **The role check is applied at the route boundary, by C-2's role guard**, with the required role declared on the route. The guard authenticates first (**401**) and then checks the role (**403**); a route with no declared role is refused — deny by default. `services.md` §4.6 records the service-level `Raises` and `component-methods.md` §8's per-method tables show no `Raises` row on the two list methods: **the two are describing the same refusal at two altitudes** | `component-methods.md` §3, §8 · `services.md` §4.6 · NFR-06 · SECURITY-06, SECURITY-08 |
| **QA-208 proves the HR officer has no write route** | `qa-checkpoints.md` §2 · SRS §2.5 |

### 5.3 Letters

| Obligation | Source |
|---|---|
| **The HR officer's access does not extend to employees' letters.** SRS §2.5 states there is no letter endpoint for the HR officer, and a request for a letter as the HR officer answers **404**, exactly as it would for any other employee's record | SR-16 · D-P1-15 · BR-16 · SRS §2.3, §2.5 · `unit-of-work.md` §3.6, §6.3.6 row 3 |
| **U-6 holds no letter component** — the refusal is delivered by U-7's `LettersService.getLetter` | `unit-of-work.md` §3.6 · `services.md` §4.7 |

### 5.4 Deactivation

| Obligation | Source |
|---|---|
| **Deactivation changes nothing the HR officer sees.** D-P1-42 fixes that deactivation grants and removes no permission and leaves visibility unchanged. An active manager and the HR officer keep their existing access to an inactive user's historical requests and balances | D-P1-42 · SR-14, SR-16 · SRS §3.1 · `unit-of-work.md` §6.3.6 row 4 |

### 5.5 What the HR row exposes — Open Item 27 item 6

| Fact | Source |
|---|---|
| The approved `LeaveRequestSummary` is `{ id, leaveTypeCode, startDate, endDate, workingDays, status, decidedAt? }` and `LeaveBalanceView` is `{ leaveTypeCode, leaveYear, openingDays, usedDays, remainingDays }` | `component-methods.md` §5, §6, §8 |
| **Neither carries an employee identifier**, yet SRS §2.5 requires the HR surface to list *every employee's* records, filterable by employee | SRS §2.5 · `component-methods.md` §8 |
| **No approved source states whether the HR row carries the employee's identity, and none is invented** | Open Item 27 item 6 |

---

## 6. Tech Stack Selection

| Decision | Position | Source |
|---|---|---|
| **Language and framework** | **Node.js (NestJS) in `api/`** | D-P1-01 |
| **Database** | **PostgreSQL**, reached through U-1's repositories | D-P1-01 · SRS §1.1, §7.1 |
| **What this unit holds** | No write accessor, no transaction, and no domain-rule call beyond `BalanceEngine.remaining` | `components.md` C-7 · `services.md` §4.6, §5.4 |
| **The property-based testing framework** | **`fast-check`** — see `tech-stack-decisions.md` | PBT-09 · D-P1-01 |
| **The test runner** | **Not chosen here** — Jest or Vitest remains a Construction-stage implementation detail | `execution-plan.md` |

---

## 7. Reliability Requirements

| Requirement | Position | Source |
|---|---|---|
| **The `remainingDays` computation contract** | `opening_days − used_days`, computed by **`BalanceEngine.remaining`** — never by an expression in the service and never in the browser. This is what keeps the HR figure identical to the employee's own figure and to the sufficiency test's figure | INV-3 · `component-methods.md` §6, §8, §11 · `services.md` §4.6 |
| **Which statuses the HR officer can observe** | **All four** — `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED`. The HR surface is a read over the retained records; SR-12 and INV-9 keep a rejected and a cancelled request retrievable, and there is **no delete path anywhere in the application** | SRS §3.3, §5 SR-12 · INV-9 · `unit-of-work.md` §6.3.1 row 6 |
| **The leave `reason` is visible to the HR officer** | SRS §3.3 fixes the reason as visible to the requester and to the HR officer, and **not** shown in the manager's pending list. `getAnyRequest` returns `LeaveRequestDetail`, which carries the decider's comment when there is one. **The approved summary shape carries no reason, so the reason appears in the detail and not in the list** | SRS §3.3 · D-P1-22 · `component-methods.md` §5, §8 |

---

## 8. Maintainability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Named tests** | Every acceptance criterion and edge case has at least one test named after it; API tests call each endpoint once with good input and once with bad, checking status code and body | NFR-15 · mentor Test rules 1, 3 |
| **The regression suite** | The QA checkpoints are the regression suite, run by one command before each push | NFR-16 |
| **Coverage** | **API 80%, web 65%** | NFR-17 |
| **The baseline this unit carries** | 2 stories, 9 criteria, 9 checkpoints — small, but it carries **QA-228, QA-229 and QA-231**, whose surfaces and story assignment are recorded below | `unit-of-work-story-map.md` §2 U-6 · `qa-checkpoints.md` QA-228, QA-229, QA-231 |
| **Code quality** | Complexity **≤ 15** per function; **under 5%** duplication | NFR-19 |
| **Linter discipline** | **No linter rule is switched off** | NFR-20 |
| **Supply chain** | Packages with no known high or critical security holes; the lock file committed | NFR-22 |
| **The deliverable it contributes** | It adds its own endpoint contracts to the shared OpenAPI document authored by U-3 under D-UG-01 — for `GET /api/hr/leave-requests`, `GET /api/hr/leave-requests/:id` and `GET /api/hr/balances`. **The file path is not fixed by any approved decision** | D-UG-01 · NFR-01 · `unit-of-work-dependency.md` §3.3 |
| **Sort fields** | SRS §2.1 requires sortability; no approved source names a field or a default order | SRS §2.1 |

### 8.1 The E-06-S10 search-surface position — a gap stated and not filled

**Story E-06-S10's AC-1 requires that *"when that name is typed into the search field, then the matching record is returned"*, and QA-228/QA-229 register the surface as `GET /api/hr/leave-requests`.**

But the approved `HrService.listAllRequests` query carries **no name field**, and `components.md` §7.1 SR-20 records that the design adds no separate search surface.

**No approved source fixes the search parameter's name, its matching rule or which column it matches, and none is invented.** Open Item 27 item 5 — **the user's call**.

### 8.2 Why a U-6 story carries a manager-endpoint checkpoint

E-06-S10's **AC-4** — *"Given a search is run by a manager… the results are restricted to that manager's own team"* — is checkpointed as **QA-231** with the registered surface `GET /api/manager/leave-requests`, a **C-6 / S-5** endpoint owned by **U-5**.

The story is nonetheless assigned to U-6 because the assignment rule resolves on **AC-1's** surface. **This is a consequence of the approved assignment rule, not an error to fix here.** The checkpoint's definition, test name and `Proves` column are preserved verbatim, and **the story's unit does not change**.

---

## 9. Usability Requirements

| Requirement | Position | Source |
|---|---|---|
| **UI** | **None at this unit** — C-7 is an `api/` component. The HR shell is W-4 in U-8 | `components.md` §3 W-4 · `unit-of-work.md` §3.6 |
| **UX-04** | Lists say **what to do when they are empty**, and every page works on a phone and with the keyboard alone. **This unit's contribution is the response shapes the HR shell renders** | UX-04 · SRS §8.1 |
| **NFR-14 — bilingual** | Names and searches work in **Bangla as well as English**. This binds **the search surface this unit's own story requires**, which is exactly the gap in §8.1 | NFR-14 · SR-20 · `unit-of-work-story-map.md` §2 U-6 |

---

## 10. The positions this stage must not invent

| Not invented | Why |
|---|---|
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

---

## 11. Extension compliance

### 11.1 Security Compliance

| Rule | Status at this unit |
|---|---|
| SECURITY-01 Encryption | **Not this unit's** — U-1's store |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 Application-level logging | **Not this unit's** — U-1's boundary; NFR-09 binds project-wide |
| SECURITY-04 HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| SECURITY-05 Input validation | **Not this unit's primary surface** — U-4 owns the 422 contract; this unit's inputs are the query parameters |
| **SECURITY-06** Least-privilege access policies | **Applicable — obligations allocated in §5.1** |
| SECURITY-07 Restrictive network configuration | **Not this unit's** — U-1's Compose posture |
| **SECURITY-08** Application-level access control | **Applicable — obligations allocated in §5.2** |
| SECURITY-09 Security hardening | **Not this unit's** — U-1's error boundary |
| SECURITY-10 Software supply chain | **Applicable project-wide** — obligations allocated in §8 |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in boundary |
| SECURITY-12 Authentication and credential management | **Not this unit's** — U-3's, with U-1's storage half |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15 |

**No security rule is non-compliant at this unit.** Two rules — SECURITY-06 and SECURITY-08 — are allocated here in full.

### 11.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 … RESILIENCY-15 | **No rule-level surface at this unit.** A read surface has no state of its own. RESILIENCY-08 is **N/A** project-wide |
| RESILIENCY-02, -03, -04, -09, -11, -14, -15 | **Guidance** — answered by Q26–Q33, steering design only, no certified target |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 11.3 PBT Compliance

| Rule | Status at this unit |
|---|---|
| **PBT-09** Framework selection | **Compliant** — `fast-check` selected and recorded in `tech-stack-decisions.md` |
| PBT-01, -02, -03, -04, -05, -06, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See the U-2 plan's Q17 and U-2's `nfr-requirements.md` §8.1.

---

**End of `nfr-requirements.md` for U-6.**
