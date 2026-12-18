# NFR Requirements — U-4 Employee Leave

**Stage:** Construction — NFR Requirements
**Unit:** U-4 Employee Leave
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-4-employee-leave-nfr-requirements-plan.md`
**Owns:** **C-4** Leave Requests (employee) · **C-5** Balances (employee) · **S-3** `EmployeeRequestsService` · **S-4** `EmployeeBalancesService`
**Transactions:** **T-1** Submission · **T-3** Cancellation · **Depends on:** U-1, U-2, U-3

> This document writes **allocation and references**, never **new rules**. Every non-functional requirement below is read from an approved artefact and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.
>
> **The governing workflow** is `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-requirements.md`. Its eight question categories are the section order below.

---

## 1. What this document is

The approved Gate G plan records this stage as *"largely a confirmation and a per-unit allocation rather than an invention"*: the 29 NFRs are already specified at `requirements.md` §6.1, and the technology is already fixed by D-P1-01. **This document allocates the applicable ones to this unit and records the positions the stage must not invent.**

| | |
|---|---|
| **The NFR weight this unit carries** | **Input validation and request-shaping** — the largest Gate F baseline in the project, the unit that owns the 422 contract and the request-body surface, and the unit where the paged-list and sort obligations land |
| **Gate F baseline** | 23 stories · 106 acceptance criteria · 106 numbered checkpoints — the largest in the project |
| **Unit boundary conditions** | 14 — `unit-of-work.md` §6.3.4 |
| **The one write it must never make** | `used_days`. U-4 **reads** the balance in `preview`, `submit` and `listOwn`; the only write in the system is in U-5 |
| **What it allocates** | NFR-07, NFR-13, NFR-15, NFR-16, NFR-17, NFR-19, NFR-20, NFR-22 |
| **Extension rules it carries** | SECURITY-05, -08 · PBT-09 |

---

## 2. Scalability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Design load** | **~120 employees and 8 managers** | D-P1-23 |
| **Submission rate, list-size ceiling, concurrent-submission limit** | **None defined by any approved source**, and none invented | D-P1-23 · `unit-of-work-story-map.md` §2 U-4 |
| **How the lists bound their result size** | **By paging.** Every list response is `PagedResult<T>` — `{ items, page, pageSize, total }` | FR-12 · SRS §2.1 · `component-methods.md` §5 |
| **The filter on `listOwn` is the actor's id, never the query** | A caller cannot widen the result by asking. This is a structural bound, not a numeric one | `component-methods.md` §5 · `services.md` §4.3 |
| **The default `pageSize` and its maximum** | **Not fixed by any approved source**, and none is invented | See §10 |
| **The baseline this unit carries** | 23 stories · 106 acceptance criteria · 106 checkpoints — the project's largest, and the two request-writing transactions T-1 and T-3 | `unit-of-work-story-map.md` §2 U-4 · `unit-of-work.md` §3.4 |

---

## 3. Performance Requirements

| Requirement | Position | Source |
|---|---|---|
| **Response time, page-load, throughput, concurrent users** | **None defined.** D-P1-23 records that none exists. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **The preview endpoint's call frequency** | It may be called as often as the dates change. **No approved source places a rate limit or a debounce on it**, and none is invented | D-P1-23 · `u-4-…-functional-design-plan.md` Q4 |
| **`preview` and `submit` do not duplicate work** | **They are the same functions.** `submit` calls `WorkingDayEngine.count` and `WorkingDayEngine.splitByYear` exactly as `preview` does; there is **no dry-run flag**. The preview takes **no transaction**, creates nothing and **does not refuse** | `services.md` §4.3, §5.4, §6.1 · `application-design.md` §6.4 |
| **The preview is not request-scoped** | No `LeaveRequest` exists at the moment the preview is shown, so a `:id` would have no value to bind to. The preview takes `leave_type_id`, `start_date` and `end_date`; **the reason is not needed to compute the figures** | `component-methods.md` §5 · SRS §2.3 · `unit-of-work.md` §6.3.4 row 7 |

---

## 4. Availability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Availability, RTO, RPO** | **None defined.** D-P1-26 records no guaranteed recovery objectives and best-effort recovery | D-P1-26 · `requirements.md` §6.3 |
| **When a touched year has no balance row** | **INV-2 makes the row's existence a seed precondition and SR-06 gives no runtime insert path**, so the case is outside the approved model. **No approved source states what the endpoint answers, and no refusal is invented** | SRS §4.1 INV-2, §5 SR-06 · `services.md` §8.1 · `u-4-…-functional-design-plan.md` Q10 |
| **Degradation path** | **None.** A refusal is a refusal: the two refusals — overlap and insufficient balance — both run **before the first write**, so a refused submission writes nothing at all. There is no partial submission and no queued retry | `services.md` §3.1, §4.3 · `unit-of-work.md` §6.3.4 rows 1–2 |
| **What cancellation releases** | **Nothing.** Nothing was reserved at submission, so there is nothing to release. The status becomes `CANCELLED`, the record is **retained**, and no balance row is touched | `services.md` §5.3 · SR-03, SR-08, SR-12, INV-9 · `unit-of-work.md` §6.3.4 row 6 |

---

## 5. Security Requirements

### 5.1 Input validation — SECURITY-05, NFR-07

| Obligation | Source |
|---|---|
| **Every input is validated on the server**, and answered with a clear error — **422** naming the bad fields, **401**, **403**, **404** or **409**. **Never a crash or a stack trace** | NFR-07 · SECURITY-05 · mentor Build line 7 |
| SECURITY-05 additionally requires **type, length and format validation**, **sanitization**, **parameterized queries** and **request body size limits** | SECURITY-05 |
| A malformed body or a missing field answers **422 naming the bad field**; `end_date` before `start_date` answers **422 naming `end_date`** | SRS §2.1, §2.3 · `component-methods.md` §5 |
| **The request body size limit and the field-length ceilings are not fixed by any approved source**, and none is invented | See §10 |

### 5.2 Injection — SECURITY-05

| Obligation | Source |
|---|---|
| **Parameterized queries.** The persistence layer is U-1's | SECURITY-05 |
| **U-4's only filter source is the actor's id** — never a caller-supplied employee id — so a caller cannot widen a result by asking | `component-methods.md` §5 · `services.md` §4.3 |

### 5.3 Object-level authorization — SECURITY-08, NFR-13

| Obligation | Source |
|---|---|
| The object-level check is applied **twice** — the guard at the route boundary, and `IdentityService.assertOwns` inside the service immediately before the write | `component-methods.md` §3 · `services.md` §3.3, §4.3 |
| `getOwn` and `cancel` call `assertOwns`; `listOwn` needs no per-record check because **the actor's id is the filter** | `services.md` §4.3 |
| Another employee's request answers **404**, indistinguishable from one that does not exist | NFR-13 · SR-14 · SECURITY-08 |

### 5.4 The figure is never computed here

| Obligation | Source |
|---|---|
| **The working-day rule is backend-only.** The web part sends the dates to `POST /api/leave-requests/preview` and renders what comes back. There is **no client-side working-day function** and **no shared package between `api/` and `web/`** | `application-design.md` §6.10 · `components.md` §3 W-2 · `unit-of-work.md` §6.3.4 row 13 |

### 5.5 The transaction's failure mode

| Obligation | Source |
|---|---|
| T-1 encloses the overlap test, the per-year sufficiency test, the request insert and the split-row inserts — **and nothing else**. **No balance row is touched.** A refusal inside T-1 writes nothing, so there is nothing to roll back | `services.md` §5.1 · `component-dependency.md` constraint 10 · `unit-of-work.md` §6.3.4 rows 1, 3 |

---

## 6. Tech Stack Selection

| Decision | Position | Source |
|---|---|---|
| **Language and framework** | **Node.js (NestJS) in `api/`** | D-P1-01 |
| **Validation library, ORM, framework beyond the NestJS data layer** | **None named by any approved source** beyond the NestJS data layer and the approved validation pipe | D-P1-01 · SRS §1.1, §7.1 · `components.md` C-4, C-5 |
| **The property-based testing framework** | **`fast-check`** — see `tech-stack-decisions.md` | PBT-09 · D-P1-01 |
| **The test runner** | **Not chosen here** — Jest or Vitest remains a Construction-stage implementation detail | `execution-plan.md` |

---

## 7. Reliability Requirements

| Requirement | Position | Source |
|---|---|---|
| **The refusal contract** | Insufficient balance at submission → **409**; overlap at submission → **409**; malformed body or missing field → **422** naming the bad field; `end_date` before `start_date` → **422** naming `end_date`; another employee's request → **404**; cancel after a decision → **409**; no valid credential → **401** | SRS §2.1, §2.3, §3.3 · D-P1-40 · `component-methods.md` §1.2, §1.3, §5 |
| **No service chooses a status code** | The boundary and C-15 do | `component-methods.md` §1.2, §16 |
| **Why the 409s are distinguishable** | The error payload is `{ code, message, field? }`, and the **`code`** distinguishes the several 409 reasons — already decided, self-approval, cancel after a decision, overlap, insufficient balance | `component-methods.md` §1.1, §1.2 |
| **The shared calculation** | The preview and the submission **share one calculation** rather than two implementations that happen to agree | `services.md` §6.1 · `application-design.md` §6.4 |
| **Why `preview` reads `LeaveRequestRepository.listByEmployee`** | **No approved source states what the read is for.** `services.md` §4.3 lists it in `preview`'s **Reads** row, but its **Calls** row contains no overlap assertion and the same section states the preview does not refuse on overlap. **Nothing is invented** | `services.md` §4.3, §5.4 · `u-4-…-functional-design-plan.md` §5 |

---

## 8. Maintainability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Named tests** | Every acceptance criterion and edge case has at least one test named after it | NFR-15 · mentor Test rule 1 |
| **Unit tests away from the database and the network** | Unit tests cover each business rule **away from the database and the network** | NFR-15 · mentor Test rule 2 |
| **Per-endpoint tests** | API tests call each endpoint **once with good input and once with bad**, checking status code and body | NFR-15 · mentor Test rule 3 |
| **The regression suite** | The QA checkpoints are the regression suite, run by **one command** before each push; every bug fixed gets a test that would have caught it | NFR-16 |
| **Coverage** | The test command writes a coverage report for each part; **API 80%, web 65%**; before hand-in every test passes and the linter reports no errors | NFR-17 · mentor Test rule 8 |
| **The share this unit carries** | With **106** acceptance criteria, this unit carries the largest share of the coverage obligation in the project | `unit-of-work-story-map.md` §2 U-4 |
| **Code quality** | Short functions, one shared piece instead of copies, no dead code or debug lines, comments only for *why*; **complexity ≤ 15** per function; **under 5%** duplication | NFR-19 |
| **Linter discipline** | **No linter rule is switched off** | NFR-20 |
| **Supply chain** | Packages with no known high or critical security holes; the lock file committed | NFR-22 |
| **The deliverable it contributes** | It adds its own endpoint contracts to the shared OpenAPI document authored by U-3 under D-UG-01 — the paths, methods, access rules, status codes and payload schemas for `GET /api/leave-requests`, `POST /api/leave-requests`, `GET /api/leave-requests/:id`, `POST /api/leave-requests/preview`, `POST /api/leave-requests/:id/cancel` and `GET /api/balances`. **The document's file path is not fixed by any approved decision** | D-UG-01 · NFR-01 · `unit-of-work-dependency.md` §3.3 |
| **Sort fields** | SRS §2.1 requires lists to be **sortable**, but **no approved source names a sort field or a default order** for the employee's own list. **None is invented** | SRS §2.1 · FR-12 |

---

## 9. Usability Requirements

| Requirement | Position | Source |
|---|---|---|
| **UI** | **None at this unit** — C-4 and C-5 are `api/` components. The employee's apply screen is W-2 in U-8 | `components.md` §3 W-2 · `unit-of-work.md` §3.4 |
| **UX-01** | The apply form shows the **working days** and the **balance left** as soon as both dates are picked — which is what the preview endpoint exists to serve. **This unit's contribution is the response shape that carries those figures** | UX-01 · SRS §8.1 · `u-4-…-functional-design/domain-entities.md` |
| **UX-02** | An error appears **beside the field that caused it**, in plain words, and the form **keeps what was typed** — which is why the 422 payload carries `field`. **This unit's contribution is the `field` in the payload** | UX-02 · SRS §8.1 · `component-methods.md` §1.1 |
| **UX-04** | Lists say **what to do when they are empty**. **This unit's contribution is the response shape the HR and employee shells render** | UX-04 · SRS §8.1 |
| **The preview response needs no request id** | It is **not request-scoped** — no `LeaveRequest` exists at the moment the preview is shown | `component-methods.md` §5 · `unit-of-work.md` §6.3.4 row 7 |

---

## 10. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **What the endpoint answers when a touched year has no balance row** | INV-2 makes it a seed precondition and SR-06 gives no runtime insert path; **no refusal is invented** |
| **Why `preview` reads `LeaveRequestRepository.listByEmployee`** | `services.md` §4.3 lists the read but no `Calls` row explains it, and the same section states the preview does not refuse on overlap |
| **The default `pageSize` and its maximum** | No approved value |
| **Which sort fields the lists accept** | SRS §2.1 requires sortability; no approved source names a field |
| **The request body size limit and field-length ceilings** | SECURITY-05 requires both; no approved value |
| **A rate limit or debounce on the preview endpoint** | No approved source places one |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **The test-runner choice** | Construction-stage implementation detail |
| **Which statuses block an overlap** | Carried from U-2 — Open Item 27 item 7; **the user's call** |

---

## 11. Extension compliance

### 11.1 Security Compliance

| Rule | Status at this unit |
|---|---|
| SECURITY-01 Encryption | **Not this unit's** — U-1's store |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 Application-level logging | **Not this unit's** — U-1's boundary; NFR-09 binds project-wide |
| SECURITY-04 HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| **SECURITY-05** Input validation on all API parameters | **Applicable — obligations allocated in §5.1, §5.2** |
| SECURITY-06 Least-privilege access policies | **Not this unit's** — U-3's role boundary; this unit consumes it |
| SECURITY-07 Restrictive network configuration | **Not this unit's** — U-1's Compose posture |
| **SECURITY-08** Application-level access control | **Applicable — obligations allocated in §5.3** |
| SECURITY-09 Security hardening | **Not this unit's** — U-1's error boundary |
| SECURITY-10 Software supply chain | **Applicable project-wide** — obligations allocated in §8 |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in boundary |
| SECURITY-12 Authentication and credential management | **Not this unit's** — U-3's, with U-1's storage half |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15 |

**No security rule is non-compliant at this unit.** Two rules — SECURITY-05 and SECURITY-08 — are allocated here in full.

### 11.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 … RESILIENCY-15 | **No rule-level surface at this unit.** The unit writes through U-1's repositories and answers through U-1's boundary. RESILIENCY-08 is **N/A** project-wide |
| RESILIENCY-02, -03, -04, -09, -11, -14, -15 | **Guidance** — answered by Q26–Q33, steering design only, no certified target |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 11.3 PBT Compliance

| Rule | Status at this unit |
|---|---|
| **PBT-09** Framework selection | **Compliant** — `fast-check` selected and recorded in `tech-stack-decisions.md` |
| PBT-01, -02, -03, -04, -05, -06, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See the U-2 plan's Q17 and U-2's `nfr-requirements.md` §8.1.

---

**End of `nfr-requirements.md` for U-4.**
