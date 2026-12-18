# NFR Design Patterns — U-2 Pure Domain Rules

**Stage:** Construction — NFR Design
**Unit:** U-2 Pure Domain Rules
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-2-pure-domain-rules-nfr-design-plan.md`
**Owns:** **C-9** Working-Day Engine · **C-10** Balance Engine · **C-11** Overlap Engine · **C-12** Request Lifecycle
**Services:** *(none)* · **Transactions:** *(none)* · **Depends on:** *(nothing — pure)*

> This document writes **patterns and references**, never **new rules**. Every pattern below is read from an approved artefact, a closed decision, or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.
>
> **The governing workflow** is `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-design.md`. Its five question categories are the section order below.

---

## 1. What this document is

NFR Requirements allocated this unit's obligations. **NFR Design gives them their pattern** — and at this unit, the pattern is almost entirely a **recorded absence**. The unit owns no I/O, no state and no connection, so most of the workflow's categories resolve to "the surface does not exist here", with the reason cited rather than a pattern invented.

| | |
|---|---|
| **The NFR design weight this unit carries** | **Purity and reproducibility.** The unit has **no logical component of its own** — no pool, no probe, no sink — so its design weight is entirely in what it *refuses* to acquire: no I/O, no state, no connection, no framework import. Its patterns are the reproducibility of the rule evaluation, and its whole property-based surface |
| **Gate F baseline** | 1 story · 5 acceptance criteria · 5 numbered checkpoints |
| **Unit boundary conditions** | 15 — `unit-of-work.md` §6.3.2 |
| **Extension rules it carries** | PBT-01…PBT-10 *(the property surface)* · PBT-09 |
| **The execution-plan rationale it executes** | `execution-plan.md` line 209 names *"the security controls, the structured-logging and correlation-ID scheme, the fail-closed error handling (SECURITY-15), and the health-check and backup-restore designs"*. **This unit owns none of them** — and this document records that rather than inventing a surface |

**The eight resiliency decision points are closed.** `requirement-verification-questions.md` line 1329 records *"all eight resiliency decision points are closed."* Q26–Q33 became **D-P1-26 … D-P1-34**. **This stage references them. It does not re-ask them.**

---

## 2. Resilience Patterns

| Pattern | Position | Source |
|---|---|---|
| **Fault tolerance** | **None of its own, and none is needed.** A pure rule module holds no state, opens no connection and has no failure mode of its own. A rule either answers or raises a typed domain error — **no partial result and no fallback path**. `project` never refuses; it reports what the balance *would* be, which is a design fact rather than an availability position | `components.md` C-9…C-12 · `component-methods.md` §11 · `unit-of-work.md` §6.3.2 row 6 · `nfr-requirements.md` §4 |
| **Retry strategy** | **No, and none can exist here.** A rule call is a synchronous in-process function call over in-memory values; there is no remote dependency to retry against. **No approved source states a retry policy at this unit** | `components.md` C-9…C-12 · `component-dependency.md` §11 constraint 2 |
| **Timeouts** | **The unit makes no external call, so the question has no surface.** RESILIENCY-10's explicit-timeout obligation binds at U-1, which owns the only external dependency in the system | RESILIENCY-10 · `component-dependency.md` §11 constraint 2 · `u-1-…-nfr-requirements.md` §11.2 |
| **Circuit breaker** | **No — the unit has no dependency to break.** RESILIENCY-10's clause is a SHOULD for *critical external dependencies*; the purity constraint forbids importing the framework, the database or a repository, so there is no dependency at all | RESILIENCY-10 · `component-dependency.md` §11 constraint 2 |
| **Bulkheads** | **No — the unit has no pool.** The connection pool is U-1's and is the only pool in the system. The modules share no mutable resource | RESILIENCY-10 · `nfr-requirements.md` §4 |
| **Graceful degradation** | **None is defined, and none is invented.** A rule does not degrade: it computes or it raises. There is no degraded read, no cached answer and no stale-while-revalidate path — **there is nothing to degrade from**, since the module holds no state and reads no source | `component-methods.md` §11 · `nfr-requirements.md` §4 |
| **Failure recovery** | **None.** The unit holds no state, so there is nothing to recover. D-P1-26's absence of RTO/RPO and best-effort recovery is a project-level position recorded at U-1 and **has no unit-level expression here** | D-P1-26 · `components.md` C-9…C-12 |
| **Health checks** | **No.** RESILIENCY-06's shallow and deep probes are U-1's — the shallow one confirms the `api/` process runs, the deep one verifies PostgreSQL connectivity. A pure rule module exposes no process and no dependency | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §11.2 |
| **Resiliency testing** | **Referenced, not re-asked.** Q33 → **D-P1-34** fixes three scenarios as design-time guidance: restarting a stopped application container, handling temporary database unavailability, verifying reconnection. **None of the three has a surface at this unit**, which runs with no database and no network | D-P1-34 · D-P1-04 · RESILIENCY-14 · `requirement-verification-questions.md` Q33 |
| **Incident response** | **Referenced, not re-asked.** Q32 → **D-P1-33** fixes a lightweight incident response and COE process for project and demo issues only, seven stages in order. Per **D-P1-35** it lives **in `aidlc-state.md` only** | D-P1-33 · D-P1-35 · RESILIENCY-15 |

---

## 3. Scalability Patterns

| Pattern | Position | Source |
|---|---|---|
| **Scaling mechanism** | **None.** The unit is five in-process TypeScript files, imported by the services that call them. D-P1-31's single-instance Compose topology means there is no cluster, scheduler or service discovery for a rule module to participate in | D-P1-31 · `components.md` C-9…C-12 · `tech-stack-decisions.md` §1, §2 |
| **Load boundaries** | **~120 employees and 8 managers.** No growth pattern, scaling trigger or capacity plan is defined by any approved source | D-P1-23 · `requirements.md` §6.3 · `nfr-requirements.md` §2 |
| **Input bound** | **Nothing, and the absence is recorded rather than filled.** `count(start, end)` iterates the **inclusive** range `[start, end]`. **D-P1-13 records that no maximum request duration is specified**, so the rule has **no approved input ceiling**. **This stage does not invent a maximum** | D-P1-13 · SRS §3.3 · `component-methods.md` §10 · `nfr-requirements.md` §2, §10 |
| **Work bound** | **No complexity bound and no cache is stated by any approved source.** The only invariant the year-split carries is that the split rows sum to the request's `working_days` (INV-1) and a year touched always emits a row | SRS §4.1 INV-1 · `component-methods.md` §10 · `nfr-requirements.md` §3, §10 |
| **Scaling limits** | **The obligation is project-level and is not allocated here.** RESILIENCY-09's capacity-limit and quota-awareness obligation is expressed as container resource limits and documented upstream limits — both infrastructure surfaces owned by U-1 | RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 · `nfr-requirements.md` §11.2 |

---

## 4. Performance Patterns

| Pattern | Position | Source |
|---|---|---|
| **Optimization strategy** | **None.** The rules are pure functions over in-memory values. **No cache, no memoisation, no precomputed table and no index is specified by any approved source** | `components.md` C-9…C-12 · `nfr-requirements.md` §3 |
| **Latency target** | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **Throughput target** | **None defined.** Same source and same prohibition | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **How the rule code is assessed instead** | **By quality, not by timing.** Complexity **≤ 15** per function and **under 5%** duplication — the mentor's thresholds. **No timing target is invented to stand beside them** | NFR-19 · D-P1-23 · `nfr-requirements.md` §3, §8 |
| **Caching** | **No — and the year-split's stability is a property rather than a cache.** PBT-04 records that the year-split is stable across repeated computation: **that is an invariant to be tested, not a cache to be built** | PBT-04 · `business-logic-model.md` §7 · `nfr-requirements.md` §3, §10 |

---

## 5. Security Patterns

| Pattern | Position | Source |
|---|---|---|
| **Implementation approach** | **A recorded absence, not an allocation.** The four modules take dates, numbers, statuses and an `Actor` `{ id, role }`. **No password, token or personal datum passes through them**, so NFR-09's log-content rule has no rule-level surface here | NFR-09 · `component-methods.md` §10–§13 · `nfr-requirements.md` §5, §11.1 |
| **The constraint that keeps it true** | **Purity, which is structural.** `component-dependency.md` §11 constraint 2 **forbids a file under `domain/` importing the framework, the database or a repository**. That constraint is the pattern: it makes the unit's "no credential, no personal datum, no status code" position **enforceable rather than merely intended** | `component-dependency.md` §11 constraint 2 · D-1 · `unit-of-work.md` §6.3.2 |
| **Logging** | **No.** The rules produce no log line — they carry no text and produce no screen. NFR-09 binds project-wide and SECURITY-03's centralized log service is U-1's boundary. **No log is emitted from `domain/`** | NFR-09 · SECURITY-03 · `nfr-requirements.md` §5, §9, §11.1 |
| **Distributed tracing** | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded as **N/A — the architecture is not multi-service**. The unit has no network surface at all | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| **Error pattern** | **A typed domain error, never a status code.** A rule raises exactly one typed error — `ValidationError`, `ConflictError` or `DomainError` — and the boundary or C-15 chooses the status. **The rules never choose one** | `component-methods.md` conventions 2 and 3 · `nfr-requirements.md` §5, §7 |
| **Access control** | **`assertDecidableBy` — an object-level business rule, not a role check.** It compares `actor.id ≠ request.employeeId` and refuses with **409, not 403**: the actor has the role to decide requests but may not decide **this** one. The role check itself is C-2's guard in U-3 | INV-5 · `component-methods.md` §13 · `unit-of-work.md` §6.3.2 · `nfr-requirements.md` §5 |
| **Input validation** | **A rule-level one, and only for the rule's own precondition.** `count` raises `ValidationError` when the end date precedes the start date. The **422 contract is U-4's**, and the request-body and field-length ceilings remain open parameters there | `component-methods.md` §10 · `nfr-requirements.md` §7 · `u-4-…-nfr-requirements.md` §10 |
| **Threat model** | **No threat surface of its own.** The two named misuse scenarios — credential stuffing against sign-in and cross-tenant record enumeration — are both owned by U-3. This unit contributes no credential, no record and no endpoint | SECURITY-11 · SRS §2.1, §2.2 · `u-3-…-nfr-requirements.md` §5.5 |
| **Compliance constraints** | **No external compliance regime is named.** The binding constraints are the mentor's own rules — no secrets committed, every line read before commit, no AI tool as co-author — plus SECURITY-10's supply-chain obligations, which bind at the dependency-file level and not at a rule file | NFR-05, NFR-22, NFR-29 · SECURITY-10 · `nfr-requirements.md` §8, §11.1 |
| **Integrity verification** | **Not SECURITY-13's** — fully scoped to U-5's decision fields by D-P1-24. The unit's own integrity surface is the **invariants it enforces** — INV-1's split sum and INV-3's non-negative balance — which are properties to be tested at Code Generation, not controls to be configured here | D-P1-24 · SRS §4.1 · `nfr-requirements.md` §11.1, §11.3 |

---

## 6. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **A maximum request duration** | D-P1-13 records that none is specified |
| **A complexity bound or a cache for the year-split** | No approved source states one |
| **Which statuses block an overlap** | Open Item 27 item 7 — no approved source enumerates them; **the user's call** |
| **`DomainError`'s status mapping** | `component-methods.md` §1.2's typed-error table does not list it — Open Item 27 item 2 |
| **The PBT-01 "Testable Properties" section** | The approved Functional Design artefacts are preserved unchanged by the user's authorization; the gap is **reported**, not filled |
| **The PBT generator definitions** | PBT-07 binds at Code Generation |
| **The test-runner choice** | Construction-stage implementation detail |
| **A queue, a cache, a circuit breaker, a bulkhead or a session store** | No approved source specifies any of them, and the unit has no dependency to attach one to |
| **A log line, a metric or a trace from `domain/`** | The unit produces no text and carries no observability surface |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |

---

## 7. Extension compliance

### 7.1 Security Compliance

**The rules handle no credential, no personal datum and no status code, so no rule has a surface here.** Every rule is listed for completeness, with the unit that owns its surface.

| Rule | Status at this unit |
|---|---|
| SECURITY-01 Encryption | **Not this unit's** — U-1's store |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 Application-level logging | **Not this unit's** — U-1's boundary; NFR-09 binds project-wide |
| SECURITY-04 HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| SECURITY-05 Input validation | **Not this unit's primary surface** — U-4 owns the 422 contract |
| SECURITY-06 Least-privilege access policies | **Not this unit's** — U-3's role boundary |
| SECURITY-07 Restrictive network configuration | **Not this unit's** — U-1's Compose posture |
| SECURITY-08 Application-level access control | **Not this unit's** — U-3's guard; the entitlement rules are U-4's, U-5's, U-6's and U-7's |
| SECURITY-09 Security hardening | **Not this unit's** — U-1's error boundary |
| SECURITY-10 Software supply chain | **Applicable project-wide** — obligations allocated at NFR Requirements; the dependency file is Code Generation's |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in boundary |
| SECURITY-12 Authentication and credential management | **Not this unit's** — U-3's, with U-1's storage half |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields (D-P1-24) |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15 |

**No security rule is non-compliant at this unit.**

### 7.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 … RESILIENCY-15 | **No rule-level surface at this unit.** A pure rule module holds no state, opens no connection and has no failure mode of its own. RESILIENCY-08 is **N/A** project-wide |
| RESILIENCY-02, -03, -04, -09, -11, -14, -15 | **Guidance** — answered by Q26–Q33, steering design only, no certified target |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 7.3 PBT Compliance

**NFR Design is not a PBT stage** — but this unit holds the project's whole property surface, so the obligations are recorded here and bind downstream.

| Rule | Status at this unit |
|---|---|
| **PBT-01** Property identification during design | **Applicable — a gap is reported, not fixed.** See §7.4 |
| **PBT-09** Framework selection | **Compliant — referenced, not re-decided.** `fast-check` was selected and recorded in this unit's `tech-stack-decisions.md`. **This stage does not re-open the selection** |
| **PBT-03** Invariant properties | **Applicable** — the balance invariant, overlap detection, the working-day count within range, the split summing to the total. Binds at Code Generation (Generation) |
| **PBT-04** Idempotency properties | **Applicable** — the year-split is stable across repeated computation; applying twice must not double-deduct. Binds at Code Generation (Generation) |
| **PBT-05** Oracle and model-based testing | **Applicable** — a trivial reference implementation of working-day counting (enumerate days, exclude Fri/Sat) can serve as the oracle. Binds at Code Generation (Generation) |
| **PBT-06** Stateful property testing | **Applicable** — the leave-request lifecycle is a state machine. Binds at Code Generation (Generation) |
| **PBT-07** Generator quality | **Applicable** — domain generators for the five rule types. **Binds at Code Generation** |
| **PBT-08** Shrinking and reproducibility | **Applicable** — shrinking enabled, seed logged on failure, PBT in CI. Binds at Build and Test |
| **PBT-10** Complementary testing strategy | **Applicable** — PBT **complements, never replaces** the mentor's example-based tests; a PBT-discovered failure is added as a permanent example-based regression test |
| **PBT-02** Round-trip properties | **Not this unit's** — the letter's template rendering belongs to U-7 |

### 7.4 The PBT-01 finding — reported, not fixed

**PBT-01's verification requires functional design artefacts to include a "Testable Properties" section** listing identified properties per component, each referencing one of the rule's categories, with property-less components explicitly marked **"No PBT properties identified"** and a brief rationale.

**No artefact in the nine units uses that heading, and no component is marked "No PBT properties identified".**

This unit's artefact carries the property surface under a different heading — `business-logic-model.md` §7, *The property-based surface*:

| Property | Category |
|---|---|
| The year-split rows sum to the request's `working_days` | PBT-01, PBT-03 |
| The year-split is stable across repeated computation | PBT-04 |
| The balance never goes negative after a valid transaction | PBT-03 |
| The working-day count stays within the inclusive range | PBT-01, PBT-03 |
| Overlap detection is symmetric and stable | PBT-03, PBT-04 |

**The user instructed that the approved Functional Design artefacts be preserved unchanged, so no artefact is modified.** The gap is carried into the stage report as an observation for the user. **This stage does not fill it.**

---

**End of `nfr-design-patterns.md` for U-2.**
