# NFR Design Patterns — U-6 HR Records

**Stage:** Construction — NFR Design
**Unit:** U-6 HR Records
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-6-hr-records-nfr-design-plan.md`
**Owns:** **C-7** HR Records · **S-6** `HrService` — **C-7 only**; C-5 and S-4 are in U-4
**Transactions:** *(none)* — a query service, reads only · **Depends on:** U-1, U-2, U-3

> This document writes **patterns and references**, never **new rules**. Every pattern below is read from an approved artefact, a closed decision, or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.
>
> **The governing workflow** is `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-design.md`. Its five question categories are the section order below.

---

## 1. What this document is

NFR Requirements allocated this unit's obligations. **NFR Design gives them their pattern** — and at this unit the pattern is **read-scope and data exposure**: the narrowest privilege that can still read every employee, and the query-driven filter model that makes the widest read in the system bounded.

| | |
|---|---|
| **The NFR design weight this unit carries** | **Read-scope and data exposure.** It is the only surface authorised to read **every** employee's records, so it is where the least-privilege pattern, the query-driven filter model and the E-06-S10 search-surface gap land. It is also the unit whose read shape makes the index strategy an open parameter |
| **Gate F baseline** | 2 stories · 9 acceptance criteria · 9 numbered checkpoints |
| **Unit boundary conditions** | 6 — `unit-of-work.md` §6.3.6 |
| **Extension rules it carries** | SECURITY-06, -08 · PBT-09 |
| **The absence that is a design fact** | There is **no `HrService.approve` and no `HrService.reject`**. D-P1-39 grants HR no approval authority, and PRD §3 authorises exactly three roles. **QA-208 proves the HR officer has no write route** |
| **The execution-plan rationale it executes** | `execution-plan.md` line 209 names *"the security controls, the structured-logging and correlation-ID scheme, the fail-closed error handling (SECURITY-15), and the health-check and backup-restore designs"*. **The security-controls half resolves to the least-privilege read pattern** — the narrowest surface that can still read every employee — and the query-driven filter model that makes it bounded |

**The eight resiliency decision points are closed.** `requirement-verification-questions.md` line 1329 records *"all eight resiliency decision points are closed."* Q26–Q33 became **D-P1-26 … D-P1-34**. **This stage references them. It does not re-ask them.**

---

## 2. Resilience Patterns

| Pattern | Position | Source |
|---|---|---|
| **Fault tolerance** | **Fail closed, with no partial result — and a read has nothing to roll back.** The unit owns **no transaction**: a query either returns its paged result or fails, and **C-15 answers the generic failure**. A read surface holds no state of its own, so there is no partial state to leave behind | `services.md` §4.6 · `components.md` C-7 · `unit-of-work.md` §6.3.6 · `nfr-requirements.md` §4, §11.2 |
| **Retry strategy** | **No approved source states one, and none is invented.** D-P1-34's three named local resiliency scenarios are scenarios, not a retry policy; **the reconnection mechanism is an open parameter carried from U-1** | D-P1-34 · RESILIENCY-10 · `u-1-…-nfr-design/nfr-design-patterns.md` §2 |
| **Timeouts** | **The obligation is U-1's; the value is open there.** The unit reaches the database only through U-1's repositories, so RESILIENCY-10's explicit-timeout obligation binds at U-1 with the pool size, statement timeout and connection ceiling all open | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| **Circuit breaker** | **SHOULD, with no target and no dependency to attach one to at this unit.** The unit's only external dependency is PostgreSQL, reached in-process through U-1 | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| **Bulkheads** | **SHOULD, and the connection pool is the only pool.** The pool is U-1's and its size is an open parameter | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| **Graceful degradation** | **The read fails and C-15 answers the generic failure.** **No degraded read, no cached answer and no stale-while-revalidate path is invented** — a read surface with no state of its own has nothing stale to serve | RESILIENCY-10 · SECURITY-15 · NFR-07 · `component-methods.md` §1.1, §1.2 · `nfr-requirements.md` §11.2 |
| **Failure recovery** | **None, and no state to recover.** D-P1-26 records no RTO, no RPO, best-effort recovery and no HA, multi-region or automated failover. The unit holds no state | D-P1-26 · `components.md` C-7 · `nfr-requirements.md` §4 |
| **Health checks** | **No — the probes are U-1's.** RESILIENCY-06's shallow and deep probes bind at U-1; **no health-endpoint path is fixed by any approved source** | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §4, §10 |
| **Resiliency testing** | **Referenced, not re-asked.** Q33 → **D-P1-34** fixes a limited set of project-appropriate scenarios as design-time guidance. No production DR schedule, chaos infrastructure, automated failover, recovery guarantee or Operations-phase commitment | D-P1-34 · D-P1-04 · RESILIENCY-14 · `requirement-verification-questions.md` Q33 |
| **Incident response** | **Referenced, not re-asked.** Q32 → **D-P1-33** fixes a lightweight incident response and COE process for project and demo issues only, seven stages in order. Per **D-P1-35** it lives **in `aidlc-state.md` only** | D-P1-33 · D-P1-35 · RESILIENCY-15 |

---

## 3. Scalability Patterns

| Pattern | Position | Source |
|---|---|---|
| **Scaling mechanism** | **None.** D-P1-31 fixes one instance of each Compose service with no cluster, scheduler or service discovery. RESILIENCY-09 is **Guidance**, expressed as container resource limits and documented upstream limits | D-P1-31 · RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 |
| **Load boundaries** | **~120 employees and 8 managers.** No growth pattern, scaling trigger or capacity plan is defined by any approved source | D-P1-23 · `requirements.md` §6.3 · `nfr-requirements.md` §2 |
| **Result-size bound** | **Paging, structurally.** The largest read scope in the system is bounded by `PagedResult<LeaveRequestSummary>` and `PagedResult<LeaveBalanceView>` — `{ items, page, pageSize, total }`. **The default `pageSize` and its maximum are not fixed by any approved source** | SRS §2.1, §2.5 · FR-12 · `component-methods.md` §8 · `nfr-requirements.md` §2, §10 |
| **Structural work bound** | **The query-driven filter model.** Unlike `EmployeeRequestsService.listOwn`, whose filter is the actor's id and never the query, the HR list's filter is **the query** — `employeeId?`, `status?`, `year?`, `leaveTypeId?` — because the HR officer is authorised to read every employee. The unit does not widen a team or resolve a hierarchy. **The authorization is the role, not a per-record ownership check** | `component-methods.md` §5, §8 · `services.md` §4.6 · SRS §2.5 · SR-16 · `nfr-requirements.md` §2 |
| **Scaling limits** | **The obligation is recorded; the numbers are open and are U-1's.** RESILIENCY-09 requires minimum and maximum capacity limits and service-quota awareness with an 80% alarm threshold | RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 · `nfr-requirements.md` §11.2 |

---

## 4. Performance Patterns

| Pattern | Position | Source |
|---|---|---|
| **Optimization strategy** | **Paged lists, and nothing more.** **No cache, no materialised view, no read replica and no query-plan directive is specified by any approved source** | SRS §1.2 reason 5 · SRS §2.1 · `nfr-requirements.md` §3 |
| **Latency target** | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **Throughput target** | **None defined.** Same source and same prohibition | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **Index strategy** | **No approved source names an index.** SRS §1.2 reason 5 records that PostgreSQL's indexed `LIMIT`/`OFFSET` with `ORDER BY` and `WHERE` is the direct implementation of the paged-list requirement; **no index, no full-text configuration and no search index is named**. The open parameter **originates at this unit** and is carried into U-1 | SRS §1.2 reason 5 · FR-12 · `nfr-requirements.md` §3, §10 |
| **Sort fields and default order** | **Open parameters.** SRS §2.1 requires sortability; **no approved source names a field and no default order is fixed** | SRS §2.1 · `nfr-requirements.md` §8, §10 |
| **The search surface** | **Not a performance pattern — an unresolved approved-source conflict.** E-06-S10's AC-1 requires a search field and QA-228/QA-229 register the surface as `GET /api/hr/leave-requests`, but **the approved query carries no name field** and `components.md` §7.1 SR-20 records that **no separate search surface was added**. Open Item 27 item 5 — **the user's call**. This stage invents neither the parameter, the matching rule nor the matched column | E-06-S10 · QA-228, QA-229 · `components.md` §7.1 SR-20 · SRS §2.5 · `nfr-requirements.md` §8.1, §10 |

---

## 5. Security Patterns

| Pattern | Position | Source |
|---|---|---|
| **Implementation approach** | **Allocation, not invention.** The unit carries **SECURITY-06** (least-privilege access policies) and **SECURITY-08** (application-level access control) **in full**. The guard itself is U-3's; this unit is its widest authorised read | `nfr-requirements.md` §5, §11.1 · `aidlc-state.md` SECURITY-06, SECURITY-08 |
| **Least privilege** | **Read-only, and read-only by construction.** There is **no `HrService.approve` and no `HrService.reject`** — D-P1-39 grants HR no approval authority and PRD §3 authorises exactly three roles. **SECURITY-06 requires read and write to be separated, which this unit satisfies structurally: it holds no write accessor at all.** QA-208 proves the HR officer has no write route. The unit's privilege is the narrowest that can still read every employee | SECURITY-06 · D-P1-39 · D-P1-11 · PRD §3 · QA-208 · `components.md` C-7 · `services.md` §4.6 · `nfr-requirements.md` §1, §5.1 |
| **Access control** | **The role guard, and no ownership check — and that is the approved authorization.** `getAnyRequest` reads `findById` and `listByRequest` and raises `NotFoundError` when the request does not exist. **It calls no `IdentityService.assertOwns`**, because SR-16 grants the HR officer read access to every employee's records, so there is no ownership restriction for this role to enforce. The role check is applied at the route boundary by C-2's guard: **401** first, then **403**, and a route with no declared role is refused — **deny by default**. The decision is **server-side**, never in the client | SECURITY-06, SECURITY-08 · SR-16 · SRS §2.1, §2.5 · `component-methods.md` §3, §8 · `services.md` §4.6 · `nfr-requirements.md` §5.2 |
| **Data exposure** | **The approved summary shapes, and nothing wider.** The list returns `LeaveRequestSummary` `{ id, leaveTypeCode, startDate, endDate, workingDays, status, decidedAt? }` and `LeaveBalanceView` `{ leaveTypeCode, leaveYear, openingDays, usedDays, remainingDays }`. **Neither carries an employee identifier**, yet SRS §2.5 requires an every-employee list filterable by employee. **No field is invented** — Open Item 27 item 6 | SRS §2.5 · `component-methods.md` §5, §6, §8 · `nfr-requirements.md` §5.5, §10 |
| **Letters** | **The HR officer's access does not extend to employees' letters.** SRS §2.5 states there is no letter endpoint for the HR officer, and a request for a letter as the HR officer answers **404** — exactly as it would for any other employee's record. U-6 holds no letter component; the refusal is delivered by U-7's `LettersService.getLetter` | SR-16 · D-P1-15 · BR-16 · SRS §2.3, §2.5 · `unit-of-work.md` §3.6, §6.3.6 row 3 · `nfr-requirements.md` §5.3 |
| **Deactivation** | **Deactivation changes nothing the HR officer sees.** D-P1-42 fixes that deactivation grants and removes no permission and leaves visibility unchanged. An active manager and the HR officer keep their existing access to an inactive user's historical requests and balances | D-P1-42 · SR-14, SR-16 · SRS §3.1 · `unit-of-work.md` §6.3.6 row 4 · `nfr-requirements.md` §5.4 |
| **Computation integrity** | **One calculation, three surfaces.** `remainingDays` is `opening_days − used_days`, computed by **`BalanceEngine.remaining`** — never by an expression in the service and never in the browser. This is what keeps the HR figure identical to the employee's own figure and to the sufficiency test's figure | INV-3 · `component-methods.md` §6, §8, §11 · `services.md` §4.6 · `nfr-requirements.md` §7 |
| **Threat model** | **The widest read in the system, answered by the role guard.** The two named scenarios — credential stuffing and cross-tenant enumeration — are U-3's. This unit's exposure is the **breadth of its own read**, which is why the least-privilege pattern above is the answer and why no write route exists | SECURITY-06, SECURITY-11 · D-P1-39 · QA-208 · `u-3-…-nfr-requirements.md` §5.5 |
| **Logging** | **No — the sink is U-1's.** NFR-09 binds project-wide and SECURITY-03's centralized log service is U-1's boundary. **No log line is invented at this unit**, and no personal datum is written to one | NFR-09 · SECURITY-03 · `nfr-requirements.md` §11.1 · `u-1-…-nfr-requirements.md` §5.4 |
| **Distributed tracing** | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded as **N/A — the architecture is not multi-service** | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| **Error pattern** | **A typed domain error raised by a rule, mapped at the boundary.** U-2's rules raise `ValidationError`, `ConflictError` or `DomainError`; **C-15 chooses the status**. **`DomainError`'s status mapping is an open parameter** carried from U-2 — Open Item 27 item 2 | `component-methods.md` conventions 2 and 3, §1.2 · `nfr-requirements.md` §7 · `u-2-…-nfr-requirements.md` §7, §10 |
| **Integrity verification** | **No.** SECURITY-13 is fully scoped to U-5's decision fields by D-P1-24. A read surface writes nothing, so it has no integrity surface of its own | D-P1-24 · `nfr-requirements.md` §11.1 |
| **Compliance constraints** | **No external compliance regime is named.** The binding constraints are the mentor's own rules plus SECURITY-10's supply-chain obligations, which bind at the dependency-file level | NFR-05, NFR-22, NFR-29 · SECURITY-10 · `nfr-requirements.md` §8, §11.1 |

---

## 6. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **The search parameter, its matching rule and the column it matches** | E-06-S10 and QA-228/QA-229 require a search, but the approved query carries no name field and `components.md` §7.1 SR-20 records that no separate search surface was added — Open Item 27 item 5; **the user's call** |
| **Whether the HR list row carries the employee's identity** | The approved summary shapes carry no employee id, yet SRS §2.5 requires an every-employee list filterable by employee — Open Item 27 item 6 |
| **The story assignment behind QA-231** | E-06-S10's AC-4 is checkpointed against a **manager** endpoint owned by U-5, while the story is assigned to U-6 under the AC-1-surface rule. **The assignment is approved and unchanged** |
| **Which sort fields the HR lists accept, and the default order** | SRS §2.1 requires sortability; no approved source names a field |
| **The default `pageSize` and its maximum** | No approved value |
| **The index strategy** | SRS §1.2 reason 5 names the paged-list implementation; no approved source names an index |
| **`DomainError`'s status mapping** | Carried from U-2 — Open Item 27 item 2 |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **A queue, a cache, a circuit breaker, a bulkhead or a session store** | No approved source specifies any of them |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one; the obligations are U-1's |
| **The test-runner choice** | Construction-stage implementation detail |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |

---

## 7. Extension compliance

### 7.1 Security Compliance

| Rule | Status at this unit |
|---|---|
| SECURITY-01 Encryption | **Not this unit's** — U-1's store |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 Application-level logging | **Not this unit's** — U-1's boundary; NFR-09 binds project-wide |
| SECURITY-04 HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| SECURITY-05 Input validation | **Not this unit's primary surface** — U-4 owns the 422 contract; this unit's inputs are the query parameters |
| **SECURITY-06** Least-privilege access policies | **Applicable — pattern allocated in §5** |
| SECURITY-07 Restrictive network configuration | **Not this unit's** — U-1's Compose posture |
| **SECURITY-08** Application-level access control | **Applicable — pattern allocated in §5** |
| SECURITY-09 Security hardening | **Not this unit's** — U-1's error boundary |
| SECURITY-10 Software supply chain | **Applicable project-wide** — obligations allocated at NFR Requirements; the dependency file is Code Generation's |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in boundary |
| SECURITY-12 Authentication and credential management | **Not this unit's** — U-3's, with U-1's storage half |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields (D-P1-24) |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15 |

**No security rule is non-compliant at this unit.** Two rules — SECURITY-06 and SECURITY-08 — are allocated here in full.

### 7.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 … RESILIENCY-15 | **No rule-level surface at this unit.** A read surface has no state of its own: it observes values it cannot move. RESILIENCY-08 is **N/A** project-wide |
| RESILIENCY-02, -03, -04, -09, -11, -14, -15 | **Guidance** — answered by Q26–Q33, steering design only, no certified target |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 7.3 PBT Compliance

**NFR Design is not a PBT stage.** Per `property-based-testing.md`, the PBT obligations bind at Functional Design (PBT-01), NFR Requirements (PBT-09), Code Generation (PBT-01…PBT-10) and Build and Test (PBT-08).

| Rule | Status at this unit |
|---|---|
| **PBT-09** Framework selection | **Compliant — referenced, not re-decided.** `fast-check` was selected and recorded in this unit's `tech-stack-decisions.md`. **This stage does not re-open the selection** |
| PBT-01, -02, -03, -04, -05, -06, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See U-2's `nfr-requirements.md` §8.1.

---

**End of `nfr-design-patterns.md` for U-6.**
