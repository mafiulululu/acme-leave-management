# NFR Design Patterns — U-4 Employee Leave

**Stage:** Construction — NFR Design
**Unit:** U-4 Employee Leave
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-4-employee-leave-nfr-design-plan.md`
**Owns:** **C-4** Leave Requests (employee) · **C-5** Balances (employee) · **S-3** `EmployeeRequestsService` · **S-4** `EmployeeBalancesService`
**Transactions:** **T-1** Submission · **T-3** Cancellation · **Depends on:** U-1, U-2, U-3

> This document writes **patterns and references**, never **new rules**. Every pattern below is read from an approved artefact, a closed decision, or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.
>
> **The governing workflow** is `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-design.md`. Its five question categories are the section order below.

---

## 1. What this document is

NFR Requirements allocated this unit's obligations. **NFR Design gives them their pattern** — and at this unit the pattern is **input validation and request shaping**: it owns the 422 contract and the request-body surface, so SECURITY-05's obligations land here with their numbers left open.

| | |
|---|---|
| **The NFR design weight this unit carries** | **Input validation and request shaping.** The largest Gate F baseline in the project, the unit that owns the 422 contract and the request-body surface, and the unit where the paged-list and sort obligations land. It is also the unit that carries the **one write it must never make** |
| **Gate F baseline** | 23 stories · 106 acceptance criteria · 106 numbered checkpoints — **the largest in the project** |
| **Unit boundary conditions** | 14 — `unit-of-work.md` §6.3.4 |
| **Extension rules it carries** | SECURITY-05, -08 · PBT-09 |
| **The one write it must never make** | `used_days`. U-4 **reads** the balance in `preview`, `submit` and `listOwn`; the only write in the system is in U-5 |
| **The execution-plan rationale it executes** | `execution-plan.md` line 209 names *"the security controls, the structured-logging and correlation-ID scheme, the fail-closed error handling (SECURITY-15), and the health-check and backup-restore designs"*. **The security-controls half resolves to SECURITY-05's validation pattern**, with its two numeric obligations left open |

**The eight resiliency decision points are closed.** `requirement-verification-questions.md` line 1329 records *"all eight resiliency decision points are closed."* Q26–Q33 became **D-P1-26 … D-P1-34**. **This stage references them. It does not re-ask them.**

---

## 2. Resilience Patterns

| Pattern | Position | Source |
|---|---|---|
| **Fault tolerance** | **Fail closed, with no partial result — the transaction's own rollback.** T-1 and T-3 are the unit's two transactions: a submission that fails any check rolls back whole, and a cancellation that fails rolls back whole. The unit **never writes `used_days`**, so it has no balance state to leave inconsistent. Every failure returns through **C-15** | `services.md` §4.3, §4.5 · `components.md` C-4, C-5 · `unit-of-work.md` §6.3.4 · `nfr-requirements.md` §7 |
| **Retry strategy** | **No approved source states one, and none is invented.** D-P1-34's three named scenarios are scenarios, not a retry policy; **the reconnection mechanism is an open parameter carried from U-1** | D-P1-34 · RESILIENCY-10 · `u-1-…-nfr-design/nfr-design-patterns.md` §2 |
| **Timeouts** | **The obligation is U-1's; the value is open there.** The unit reaches the database only through U-1's repositories, so RESILIENCY-10's explicit-timeout obligation binds at U-1 with the pool size, statement timeout and connection ceiling all open | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| **Circuit breaker** | **SHOULD, with no target and no dependency to attach one to at this unit.** The unit's only external dependency is PostgreSQL, reached in-process through U-1. **No approved source specifies a circuit breaker** | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| **Bulkheads** | **SHOULD, and the connection pool is the only pool.** The pool is U-1's and its size is an open parameter | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| **Graceful degradation** | **The request fails and C-15 answers the generic failure.** No degraded read, no cached answer, no stale-while-revalidate path. The preview does not degrade either — it reports what the balance *would* be, or it fails | RESILIENCY-10 · SECURITY-15 · NFR-07 · `component-methods.md` §1.1, §1.2 · `u-2-…-nfr-requirements.md` §4 |
| **Failure recovery** | **None with an objective.** D-P1-26 records no RTO, no RPO, best-effort recovery, a single PostgreSQL via Docker Compose and no HA, multi-region or automated failover. Rollback is **manual by design** per D-P1-29 | D-P1-26 · D-P1-29 · `aidlc-state.md` *Rollback Procedure (D-P1-29, D-P1-35)* |
| **Health checks** | **No — the probes are U-1's.** RESILIENCY-06's shallow and deep probes bind at U-1; **no health-endpoint path is fixed by any approved source** | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §4, §10 |
| **Resiliency testing** | **Referenced, not re-asked.** Q33 → **D-P1-34** fixes a limited set of project-appropriate scenarios as design-time guidance. No production DR schedule, chaos infrastructure, automated failover, recovery guarantee or Operations-phase commitment | D-P1-34 · D-P1-04 · RESILIENCY-14 · `requirement-verification-questions.md` Q33 |
| **Incident response** | **Referenced, not re-asked.** Q32 → **D-P1-33** fixes a lightweight incident response and COE process for project and demo issues only, seven stages in order. Per **D-P1-35** it lives **in `aidlc-state.md` only** | D-P1-33 · D-P1-35 · RESILIENCY-15 |

---

## 3. Scalability Patterns

| Pattern | Position | Source |
|---|---|---|
| **Scaling mechanism** | **None.** D-P1-31 fixes one instance of each Compose service with no cluster, scheduler or service discovery. RESILIENCY-09 is **Guidance**, expressed as container resource limits and documented upstream limits | D-P1-31 · RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 |
| **Load boundaries** | **~120 employees and 8 managers.** No growth pattern, scaling trigger or capacity plan is defined by any approved source | D-P1-23 · `requirements.md` §6.3 · `nfr-requirements.md` §2 |
| **Result-size bound** | **Paging, structurally.** Every list response is `PagedResult<T>` — `{ items, page, pageSize, total }`. **The default `pageSize` and its maximum are not fixed by any approved source** | SRS §2.1 · FR-12 · `nfr-requirements.md` §3, §10 |
| **Structural work bound** | **The approved calculation shape, not a number.** The unit's structural choice is **one calculation, not two** — `preview` and `submit` share the same projection path rather than each computing independently. **No complexity bound is stated by any approved source** | `tech-stack-decisions.md` §3 · `services.md` §4.3 · `nfr-requirements.md` §3 |
| **Scaling limits** | **The obligation is recorded; the numbers are open and are U-1's.** RESILIENCY-09 requires minimum and maximum capacity limits and service-quota awareness with an 80% alarm threshold | RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 · `nfr-requirements.md` §11.2 |

---

## 4. Performance Patterns

| Pattern | Position | Source |
|---|---|---|
| **Optimization strategy** | **The single-calculation shape, and nothing more.** `preview` and `submit` share one projection path, and the lists are paged. **No cache, no materialised view, no read replica and no query-plan directive is specified by any approved source** | `tech-stack-decisions.md` §3 · SRS §2.1 · `nfr-requirements.md` §3 |
| **Latency target** | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **Throughput target** | **None defined.** Same source and same prohibition | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **Debounce / rate limit on preview** | **No approved source places one, and none is invented.** The preview endpoint is a read with no stated throttle. **No rate limit, no debounce and no throttle is specified** | `services.md` §4.3 · `nfr-requirements.md` §3, §10 |
| **Sort fields** | **An open parameter.** SRS §2.1 requires sortability; **no approved source names a field** | SRS §2.1 · `nfr-requirements.md` §3, §10 |
| **Index strategy** | **No approved source names an index.** SRS §1.2 reason 5 names only the paged-list implementation. **Carried from U-6** | SRS §1.2 reason 5 · FR-12 · `u-6-…-nfr-requirements.md` §3, §10 |

---

## 5. Security Patterns

| Pattern | Position | Source |
|---|---|---|
| **Implementation approach** | **Allocation, not invention.** The unit carries **SECURITY-05** (input validation on all API parameters) and **SECURITY-08** (application-level access control) **in full**. The guard itself is U-3's; this unit **consumes** it | `nfr-requirements.md` §5, §11.1 · `aidlc-state.md` SECURITY-05, SECURITY-08 |
| **Input validation** | **The server is the validator, and the 422 contract is this unit's.** A validation failure answers **422** with a `field`; the body is validated at the boundary before it reaches a rule or a repository. **No client-side rule is invented** — NFR-07 and SECURITY-05 make the server the validator | SECURITY-05 · NFR-07 · `component-methods.md` §1.1 · `tech-stack-decisions.md` §2 · `nfr-requirements.md` §5.1, §5.2 |
| **Request-body limits** | **The obligation is fixed; the numbers are open.** SECURITY-05 requires a **request body size limit** and **field-length ceilings**. **No approved source fixes either value** | SECURITY-05 · `nfr-requirements.md` §5.2, §10 |
| **Access control** | **The ownership guard, consumed from U-3.** An employee reads and writes only their own requests and their own balance; a record the caller may not see answers **404, not 403**. The decision is **server-side**, never in the client | SECURITY-08 · SRS §2.1, §2.3 · `component-methods.md` §3, §4 · `nfr-requirements.md` §5.3 |
| **Threat model** | **No misuse scenario of its own.** The two named scenarios — credential stuffing and cross-tenant enumeration — are U-3's, and this unit's exposure is answered by the ownership guard and the 404-not-403 rule it consumes | SECURITY-11 · SRS §2.1, §2.2 · `u-3-…-nfr-requirements.md` §5.5 |
| **Logging** | **No — the sink is U-1's.** NFR-09 binds project-wide and SECURITY-03's centralized log service is U-1's boundary. **No log line is invented at this unit**, and no personal datum is written to one | NFR-09 · SECURITY-03 · `nfr-requirements.md` §11.1 · `u-1-…-nfr-requirements.md` §5.4 |
| **Distributed tracing** | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded as **N/A — the architecture is not multi-service** | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| **Error pattern** | **A typed domain error raised by a rule, mapped at the boundary.** U-2's rules raise `ValidationError`, `ConflictError` or `DomainError`; **C-15 chooses the status**. The unit never chooses one. **`DomainError`'s status mapping is an open parameter** carried from U-2 — Open Item 27 item 2 | `component-methods.md` conventions 2 and 3, §1.2 · `nfr-requirements.md` §7 · `u-2-…-nfr-requirements.md` §7, §10 |
| **Compliance constraints** | **No external compliance regime is named.** The binding constraints are the mentor's own rules plus SECURITY-10's supply-chain obligations, which bind at the dependency-file level | NFR-05, NFR-22, NFR-29 · SECURITY-10 · `nfr-requirements.md` §8, §11.1 |
| **Integrity verification** | **No.** SECURITY-13 is fully scoped to U-5's decision fields by D-P1-24. The unit's own integrity surface is the transaction's rollback — T-1 and T-3 either complete or leave nothing behind | D-P1-24 · `services.md` §4.3, §4.5 · `nfr-requirements.md` §11.1 |

---

## 6. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **The request body size limit and field-length ceilings** | SECURITY-05 requires both; no approved value |
| **The default `pageSize` and its maximum** | No approved value |
| **Which sort fields the lists accept** | SRS §2.1 requires sortability; no approved source names a field |
| **A rate limit or debounce on the preview endpoint** | No approved source places one |
| **What the endpoint answers when a touched year has no balance row** | INV-2 makes it a seed precondition and SR-06 gives no runtime insert path; **no refusal is invented** |
| **Why `preview` reads `LeaveRequestRepository.listByEmployee`** | `services.md` §4.3 lists the read but no `Calls` row explains it |
| **`DomainError`'s status mapping** | Carried from U-2 — Open Item 27 item 2 |
| **Which statuses block an overlap** | Carried from U-2 — Open Item 27 item 7; **the user's call** |
| **The index strategy** | Carried from U-6 — no approved source names an index |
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
| **SECURITY-05** Input validation on all API parameters | **Applicable — patterns allocated in §5** |
| SECURITY-06 Least-privilege access policies | **Not this unit's** — U-3's role boundary; this unit consumes it |
| SECURITY-07 Restrictive network configuration | **Not this unit's** — U-1's Compose posture |
| **SECURITY-08** Application-level access control | **Applicable — pattern allocated in §5** |
| SECURITY-09 Security hardening | **Not this unit's** — U-1's error boundary |
| SECURITY-10 Software supply chain | **Applicable project-wide** — obligations allocated at NFR Requirements; the dependency file is Code Generation's |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in boundary |
| SECURITY-12 Authentication and credential management | **Not this unit's** — U-3's, with U-1's storage half |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields (D-P1-24) |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15 |

**No security rule is non-compliant at this unit.** Two rules — SECURITY-05 and SECURITY-08 — are allocated here in full.

### 7.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 … RESILIENCY-15 | **No rule-level surface at this unit.** The unit writes through U-1's repositories and answers through U-1's boundary. RESILIENCY-08 is **N/A** project-wide |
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

**End of `nfr-design-patterns.md` for U-4.**
