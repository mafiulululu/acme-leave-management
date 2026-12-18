# NFR Design Patterns — U-5 Manager Decisions

**Stage:** Construction — NFR Design
**Unit:** U-5 Manager Decisions
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-5-manager-decisions-nfr-design-plan.md`
**Owns:** **C-6** Manager Decisions · **S-5** `ManagerService`
**Transactions:** **T-2** Approval — **rejection is explicitly not a transaction** · **Depends on:** U-1, U-2, U-3

> This document writes **patterns and references**, never **new rules**. Every pattern below is read from an approved artefact, a closed decision, or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.
>
> **The governing workflow** is `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-design.md`. Its five question categories are the section order below.

---

## 1. What this document is

NFR Requirements allocated this unit's obligations. **NFR Design gives them their pattern** — and at this unit the pattern is **concurrency and data integrity**: the project's only row lock, the only balance write, and SECURITY-13's integrity obligations landing in full.

| | |
|---|---|
| **The NFR design weight this unit carries** | **Concurrency and data integrity.** It holds the project's only row lock, the only balance write and the invariant that the balance never goes below zero even under concurrent approvals — so it is where SECURITY-13's integrity obligations land in full and where the lock-wait, deadlock-retry and statement-timeout parameters sit |
| **Gate F baseline** | 13 stories · 62 acceptance criteria · 62 numbered checkpoints |
| **Unit boundary conditions** | 14 — `unit-of-work.md` §6.3.5 |
| **Extension rules it carries** | SECURITY-06, -08, -13 · PBT-06, PBT-09 |
| **The single write it owns alone** | `LeaveBalanceRepository.incrementUsedDays` — called from **exactly one place**, S-5's `approve` (`services.md:248`) |
| **The execution-plan rationale it executes** | `execution-plan.md` line 209 names *"the security controls, the structured-logging and correlation-ID scheme, the fail-closed error handling (SECURITY-15), and the health-check and backup-restore designs"*. **The security-controls half resolves to SECURITY-13's integrity pattern; the fail-closed half to the transaction's own rollback** |

**The eight resiliency decision points are closed.** `requirement-verification-questions.md` line 1329 records *"all eight resiliency decision points are closed."* Q26–Q33 became **D-P1-26 … D-P1-34**. **This stage references them. It does not re-ask them.**

---

## 2. Resilience Patterns

| Pattern | Position | Source |
|---|---|---|
| **Fault tolerance** | **Every check inside the transaction, and rollback is the whole answer.** T-2 opens, takes the explicit `SELECT … FOR UPDATE` row lock on the balance, runs the sufficiency and overlap checks, writes the decision fields and increments `used_days` — and **any failure rolls the whole transaction back**. **Rejection is explicitly not a transaction**, so it writes no balance and cannot leave one inconsistent. This is a correctness property of T-2, not an availability target | `services.md` §5.2 · `tech-stack-decisions.md` §3 · `unit-of-work.md` §6.3.5 · `nfr-requirements.md` §7, §11.2 |
| **Retry strategy** | **The deadlock-retry count is an open parameter, not a decision.** No approved source fixes a retry count, a backoff curve or an interval. **The reconnection mechanism is an open parameter carried from U-1** | D-P1-34 · RESILIENCY-10 · `nfr-requirements.md` §7, §10 · `u-1-…-nfr-design/nfr-design-patterns.md` §2 |
| **Timeouts** | **The obligation is fixed; every value is open.** RESILIENCY-10 requires explicit timeouts — no unbounded waits — and this unit is where the **lock-wait timeout, deadlock-retry count and statement timeout** sit as open parameters, alongside U-1's pool size and connection ceiling | RESILIENCY-10 · `nfr-requirements.md` §7, §10 |
| **Circuit breaker** | **SHOULD, with no target and no dependency to attach one to at this unit.** The unit's only external dependency is PostgreSQL, reached in-process through U-1 | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| **Bulkheads** | **SHOULD, and the connection pool is the only pool.** The pool is U-1's and its size is an open parameter. **No per-transaction isolation or worker pool is specified** | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| **Graceful degradation** | **The approval does not degrade — it rolls back.** A failed check inside T-2 rolls the transaction back and **C-15 answers the refusal**, with no stack trace, no database message and no internal detail. **No partial approval, no deferred increment and no queued retry is invented** | RESILIENCY-10 · SECURITY-15 · NFR-07 · `component-methods.md` §1.1, §1.2 · `services.md` §5.2 |
| **Failure recovery** | **None with an objective.** D-P1-26 records no RTO, no RPO, best-effort recovery and no HA, multi-region or automated failover. Rollback is **manual by design** per D-P1-29 | D-P1-26 · D-P1-29 · `aidlc-state.md` *Rollback Procedure (D-P1-29, D-P1-35)* |
| **Health checks** | **No — the probes are U-1's.** RESILIENCY-06's shallow and deep probes bind at U-1; **no health-endpoint path is fixed by any approved source** | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §4, §10 |
| **Resiliency testing** | **Referenced, not re-asked.** Q33 → **D-P1-34** fixes a limited set of project-appropriate scenarios as design-time guidance. No production DR schedule, chaos infrastructure, automated failover, recovery guarantee or Operations-phase commitment | D-P1-34 · D-P1-04 · RESILIENCY-14 · `requirement-verification-questions.md` Q33 |
| **Incident response** | **Referenced, not re-asked.** Q32 → **D-P1-33** fixes a lightweight incident response and COE process for project and demo issues only, seven stages in order. Per **D-P1-35** it lives **in `aidlc-state.md` only** | D-P1-33 · D-P1-35 · RESILIENCY-15 |

---

## 3. Scalability Patterns

| Pattern | Position | Source |
|---|---|---|
| **Scaling mechanism** | **None.** D-P1-31 fixes one instance of each Compose service with no cluster, scheduler or service discovery. RESILIENCY-09 is **Guidance**, expressed as container resource limits and documented upstream limits | D-P1-31 · RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 |
| **Load boundaries** | **~120 employees and 8 managers.** No growth pattern, scaling trigger or capacity plan is defined by any approved source | D-P1-23 · `requirements.md` §6.3 · `nfr-requirements.md` §2 |
| **Result-size bound** | **Paging, structurally.** The team list is `PagedResult<T>` — `{ items, page, pageSize, total }`. **The default `pageSize` and its maximum are not fixed by any approved source** | SRS §2.1 · FR-12 · `nfr-requirements.md` §2, §10 |
| **Structural work bound** | **The team resolution is one level deep.** `resolveTeam` reads `directReports` and `subordinateManagers` as one query on `manager_id` — the subordinate managers' own teams are **not** traversed | `component-methods.md` §3 · `components.md` C-2 · `unit-of-work.md` §6.3.3 row 9 |
| **Scaling limits** | **The obligation is recorded; the numbers are open and are U-1's.** RESILIENCY-09 requires minimum and maximum capacity limits and service-quota awareness with an 80% alarm threshold | RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 · `nfr-requirements.md` §11.2 |

---

## 4. Performance Patterns

| Pattern | Position | Source |
|---|---|---|
| **Optimization strategy** | **The row lock, and nothing more.** The balance read inside T-2 is preceded by an explicit `SELECT … FOR UPDATE`, which is the approved concurrency mechanism. **No cache, no materialised view, no read replica and no query-plan directive is specified by any approved source** | SRS §1.2 reason 1 · `services.md` §5.2 · `nfr-requirements.md` §3 |
| **Latency target** | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **Throughput target** | **None defined.** Same source and same prohibition | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **Isolation level** | **An open parameter; the row lock is the approved mechanism.** The mechanism the approved T-2 order fixes is the explicit `SELECT … FOR UPDATE` row lock, **not** the isolation level | SRS §1.2 reason 1 · `services.md` §5.2 · `nfr-requirements.md` §3, §10 |
| **Sort fields and row order** | **Open parameters.** SRS §2.1 requires sortability and **no approved source names a field**. SRS §2.4 fixes only that pending rows come first — **the order of the non-pending rows behind that is not fixed** | SRS §2.1, §2.4 · `nfr-requirements.md` §3, §10 |
| **Index strategy** | **No approved source names an index.** SRS §1.2 reason 5 names only the paged-list implementation. **Carried from U-6** | SRS §1.2 reason 5 · FR-12 · `u-6-…-nfr-requirements.md` §3, §10 |

---

## 5. Security Patterns

| Pattern | Position | Source |
|---|---|---|
| **Implementation approach** | **Allocation, not invention.** The unit carries **SECURITY-06**, **SECURITY-08** and **SECURITY-13** **in full**, and SECURITY-05 **in part** — the primary 422 surface is U-4's | `nfr-requirements.md` §5, §11.1 · `aidlc-state.md` SECURITY-06, SECURITY-08, SECURITY-13 |
| **Access control** | **The role guard plus the object-level decider rule.** The manager sees only their own team, and **a manager may not decide their own request** — `assertDecidableBy` refuses with **409, not 403**, because the actor has the role but may not decide *this* one. The role check itself is U-3's guard | SECURITY-06, SECURITY-08 · INV-5 · `component-methods.md` §13 · `nfr-requirements.md` §5.1 |
| **Integrity verification** | **SECURITY-13, fully scoped here.** The decision fields — who decided, when, and the reason — are written **inside T-2**, so a decision and its balance movement either both land or neither does. D-P1-24 scopes SECURITY-13 to exactly this surface. **No additional integrity control is invented** | SECURITY-13 · D-P1-24 · `services.md` §5.2 · `nfr-requirements.md` §5.3 |
| **Concurrency** | **The row lock, inside the transaction.** The explicit `SELECT … FOR UPDATE` on the balance is the approved mechanism that makes concurrent approvals serialise on the same row, so the balance cannot go below zero. **The isolation level, lock-wait timeout, deadlock-retry count and statement timeout remain open parameters** | SRS §1.2 reason 1 · INV-3 · `services.md` §5.2 · `nfr-requirements.md` §3, §7, §10 |
| **Write safety** | **One write, from one place.** `LeaveBalanceRepository.incrementUsedDays` is called from **exactly one place** — S-5's `approve`. **The exact call count per approval is not stated explicitly by any approved source**; it is derived from the approved signature and the split row's not-null `balance_id`. **The total movement is fixed by INV-8 either way** | `services.md` §5.2 · INV-8 · `nfr-requirements.md` §7, §10 |
| **Threat model** | **No misuse scenario of its own.** The two named scenarios — credential stuffing and cross-tenant enumeration — are U-3's. This unit's exposure is the **self-approval path**, answered by `assertDecidableBy`'s 409, and the **concurrent-approval path**, answered by the row lock | SECURITY-11 · SRS §2.1, §2.2 · INV-5 · `u-3-…-nfr-requirements.md` §5.5 |
| **Logging** | **No — the sink is U-1's.** NFR-09 binds project-wide and SECURITY-03's centralized log service is U-1's boundary. **No log line is invented at this unit** | NFR-09 · SECURITY-03 · `nfr-requirements.md` §11.1 · `u-1-…-nfr-requirements.md` §5.4 |
| **Distributed tracing** | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded as **N/A — the architecture is not multi-service** | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| **Error pattern** | **A typed domain error raised by a rule, mapped at the boundary.** U-2's rules raise `ConflictError` for the sufficiency, overlap and decidability refusals; **C-15 chooses the status**. **`DomainError`'s status mapping is an open parameter** carried from U-2 — Open Item 27 item 2 | `component-methods.md` conventions 2 and 3, §1.2 · `nfr-requirements.md` §7 · `u-2-…-nfr-requirements.md` §7, §10 |
| **Compliance constraints** | **No external compliance regime is named.** The binding constraints are the mentor's own rules plus SECURITY-10's supply-chain obligations, which bind at the dependency-file level | NFR-05, NFR-22, NFR-29 · SECURITY-10 · `nfr-requirements.md` §8, §11.1 |

---

## 6. The positions this stage must not invent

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
| **`DomainError`'s status mapping** | Carried from U-2 — Open Item 27 item 2 |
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
| SECURITY-05 Input validation | **Applicable in part** — the primary 422 surface is U-4's |
| **SECURITY-06** Least-privilege access policies | **Applicable — pattern allocated in §5** |
| SECURITY-07 Restrictive network configuration | **Not this unit's** — U-1's Compose posture |
| **SECURITY-08** Application-level access control | **Applicable — pattern allocated in §5** |
| SECURITY-09 Security hardening | **Not this unit's** — U-1's error boundary |
| SECURITY-10 Software supply chain | **Applicable project-wide** — obligations allocated at NFR Requirements; the dependency file is Code Generation's |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in boundary |
| SECURITY-12 Authentication and credential management | **Not this unit's** — U-3's, with U-1's storage half |
| **SECURITY-13** Software and data integrity verification | **Applicable — fully scoped — pattern allocated in §5** |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15 |

**No security rule is non-compliant at this unit.** Three rules — SECURITY-06, SECURITY-08 and SECURITY-13 — are allocated here in full.

### 7.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 … RESILIENCY-15 | **No rule-level surface at this unit.** The unit's failure behaviour is the transaction's own rollback, which is a correctness property of T-2, not an availability target. RESILIENCY-08 is **N/A** project-wide |
| RESILIENCY-02, -03, -04, -09, -11, -14, -15 | **Guidance** — answered by Q26–Q33, steering design only, no certified target |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 7.3 PBT Compliance

**NFR Design is not a PBT stage** — but this unit carries PBT-06's state machine, so the obligations are recorded here and bind downstream.

| Rule | Status at this unit |
|---|---|
| **PBT-09** Framework selection | **Compliant — referenced, not re-decided.** `fast-check` was selected and recorded in this unit's `tech-stack-decisions.md`. **This stage does not re-open the selection** |
| **PBT-06** Stateful property testing | **Applicable** — the leave-request lifecycle is a state machine; the balance is mutable state. Binds at Code Generation (Generation) |
| **PBT-03** Invariant properties | **Applicable** — INV-3, the balance never negative after a valid transaction. Binds at Code Generation (Generation) |
| PBT-01, -02, -04, -05, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See U-2's `nfr-requirements.md` §8.1.

---

**End of `nfr-design-patterns.md` for U-5.**
