# NFR Design Plan — U-2 Pure Domain Rules

**Stage:** Construction — NFR Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-design.md`
**Authorized by:** the user's NFR Design authorization of 2026-12-15 — all nine units, one continuous execution, no per-unit approval stop.
**Unit slug:** `u-2-pure-domain-rules`. The workflow's `{unit-name}` placeholder is not fixed by any approved document; this slug is a **directory-placement choice only**, identical to the one the Functional Design and NFR Requirements plans used.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The four pure rule modules every other unit calls: working days, balance, overlap and lifecycle |
| **Owns** | **C-9** Working-Day Engine · **C-10** Balance Engine · **C-11** Overlap Engine · **C-12** Request Lifecycle |
| **Services** | *(none)* |
| **Transactions** | *(none)* |
| **Depends on** | *(nothing — pure)* |
| **Gate F baseline** | 1 story · 5 acceptance criteria · 5 numbered checkpoints — `unit-of-work-story-map.md` §2, U-2 |
| **Unit boundary conditions** | 15 — `unit-of-work.md` §6.3.2 |
| **The NFR design weight this unit carries** | **Purity and reproducibility.** The unit has **no logical component of its own** — no pool, no probe, no sink — so its design weight is entirely in what it *refuses* to acquire: no I/O, no state, no connection, no framework import. Its patterns are the reproducibility of the rule evaluation, and its whole property-based surface |

**Step 1 sources read.** `aidlc-docs/construction/u-2-pure-domain-rules/nfr-requirements/nfr-requirements.md` (all 193 lines) and `tech-stack-decisions.md` (all 103 lines) · `aidlc-docs/construction/u-2-pure-domain-rules/functional-design/business-logic-model.md` §7, `domain-entities.md` · `aidlc-docs/inception/requirements/requirements.md` §6.1–§6.4 · `aidlc-docs/inception/requirements/srs.md` §3.3, §3.7, §4.1, §6.5, §7.4 · `aidlc-docs/inception/plans/execution-plan.md` NFR Design rationale · `aidlc-docs/aidlc-state.md` SECURITY-01…15, RESILIENCY-01…15, PBT-01…10, the eight closed resiliency decision points · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/security/baseline/security-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/resiliency/baseline/resiliency-baseline.md`.

**The execution-plan rationale this stage is executing.** `execution-plan.md` line 209 records NFR Design as **EXECUTE** — *"Per-unit, and it follows NFR Requirements. It is where the NFR patterns are written into the design and where the enabled extension baselines are given their concrete form — the security controls, the structured-logging and correlation-ID scheme, the fail-closed error handling (SECURITY-15), and the health-check and backup-restore designs (RESILIENCY-05, RESILIENCY-06, RESILIENCY-12, RESILIENCY-13)."* At this unit that rationale resolves to a **recorded absence**: the unit owns none of those surfaces, and this stage records that rather than inventing one.

---

## 2. Steps

- [x] **Step 1** — Analyze NFR Requirements
- [x] **Step 2** — Create this plan
- [x] **Step 3** — Generate context-appropriate questions (§3 below), evaluating **all five MANDATORY categories**
- [x] **Step 4** — Store this plan
- [x] **Step 5** — Collect and analyze answers (§3 — every answer is read from an approved source, or is recorded as an open parameter with no approved value)
- [x] **Step 6** — Generate the two mandatory artefacts (§4)
- [ ] **Steps 7–9** — completion message, explicit approval, audit/state recording. **Held at the nine-unit boundary** by the user's authorization; the single completion report is issued once, after U-9.

---

## 3. Questions and answers

Every question below was generated against the workflow's **five MANDATORY categories**. **No category is skipped** — each carries a stated reason where its answer is "no approved source states one". **No question is left unanswered** and **no answer invents a pattern, a target or a threshold**: each is either read from an approved artefact or a closed decision, or recorded as an open parameter with no approved value.

### 3.1 Resilience Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 1 | What fault-tolerance approach does this unit carry? | **None of its own, and none is needed.** A pure rule module holds no state, opens no connection and has no failure mode of its own. A rule either answers or raises a typed domain error — there is no partial result and no fallback path. `project` never refuses; it reports what the balance *would* be, which is a design fact rather than an availability position | `components.md` C-9…C-12 · `component-methods.md` §11 · `unit-of-work.md` §6.3.2 row 6 · `nfr-requirements.md` §4 |
| 2 | Is there a retry strategy? | **No, and none can exist here.** A rule call is a synchronous in-process function call over in-memory values; there is no remote dependency to retry against. **No approved source states a retry policy at this unit, and none is invented** | `components.md` C-9…C-12 · `component-dependency.md` §11 constraint 2 |
| 3 | Are timeouts configured on the unit's external calls? | **The unit makes no external call, so the question has no surface.** RESILIENCY-10's explicit-timeout obligation binds at U-1, which owns the only external dependency in the system. **The obligation is recorded and not allocated here** | RESILIENCY-10 · `component-dependency.md` §11 constraint 2 · `u-1-…-nfr-requirements.md` §11.2 |
| 4 | Is a circuit breaker required? | **No — the unit has no dependency to break.** RESILIENCY-10's circuit-breaker clause is a **SHOULD** for *critical external dependencies*. The purity constraint forbids the unit importing the framework, the database or a repository, so there is no dependency at all. **None is invented** | RESILIENCY-10 · `component-dependency.md` §11 constraint 2 |
| 5 | Are bulkheads required? | **No — the unit has no pool.** The connection pool is U-1's and is the only pool in the system. The unit's modules share no mutable resource | RESILIENCY-10 · `nfr-requirements.md` §4 |
| 6 | What is the graceful-degradation behaviour? | **None is defined, and none is invented.** A rule does not degrade: it computes or it raises. There is no degraded read, no cached answer and no stale-while-revalidate path, because there is nothing to degrade *from* — the module holds no state and reads no source | `component-methods.md` §11 · `nfr-requirements.md` §4 |
| 7 | What failure-recovery expectation does the unit carry? | **None.** The unit holds no state, so there is nothing to recover. D-P1-26's absence of RTO/RPO and best-effort recovery is a project-level position recorded at U-1; **it has no unit-level expression here** | D-P1-26 · `components.md` C-9…C-12 |
| 8 | Does the unit carry a health check? | **No.** RESILIENCY-06's shallow and deep probes are U-1's — the shallow one confirms the `api/` process runs and the deep one verifies PostgreSQL connectivity. A pure rule module exposes no process and no dependency, so **no probe is allocated here** | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §11.2 |
| 9 | Is there a resiliency testing approach, and must it be re-asked here? | **No — asked and answered at Requirements Analysis, and this stage references it rather than re-asking it.** Q33 → **D-P1-34** fixes a limited set of project-appropriate resiliency test scenarios as design-time guidance: restarting a stopped application container, handling temporary database unavailability, verifying reconnection. **None of the three has a surface at this unit**, since the unit runs with no database and no network | D-P1-34 · D-P1-04 · RESILIENCY-14 · `requirement-verification-questions.md` Q33 |
| 10 | Is there an incident-response process, and must it be re-asked here? | **No — asked and answered.** Q32 → **D-P1-33** fixes a lightweight incident response and COE process for project and demo issues only, seven stages in order, with no production on-call, PagerDuty, formal production alerting or production-readiness commitment. Per **D-P1-35** it is recorded **in `aidlc-state.md` only**. RESILIENCY-15's clarifying question was discharged at Requirements Analysis | D-P1-33 · D-P1-35 · RESILIENCY-15 |

### 3.2 Scalability Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 11 | What scaling mechanism does the unit carry? | **None.** The unit is five in-process TypeScript files, imported by the services that call them. D-P1-31's single-instance Compose topology means there is no cluster, scheduler or service discovery for a rule module to participate in. **No mechanism is specified or invented** | D-P1-31 · `components.md` C-9…C-12 · `tech-stack-decisions.md` §1, §2 |
| 12 | What are the load boundaries? | **The design load is ~120 employees and 8 managers.** No growth pattern, scaling trigger or capacity plan is defined by any approved source, and none is invented | D-P1-23 · `requirements.md` §6.3 · `nfr-requirements.md` §2 |
| 13 | What bounds the unit's input? | **Nothing, and the absence is recorded rather than filled.** `count(start, end)` iterates the **inclusive** range `[start, end]`. **D-P1-13 records that no maximum request duration is specified**, so the rule has **no approved input ceiling**. **This stage does not invent a maximum** | D-P1-13 · SRS §3.3 · `component-methods.md` §10 · `nfr-requirements.md` §2, §10 |
| 14 | Is the unit's work bounded in any other way? | **No complexity bound and no cache is stated by any approved source.** The only invariant the year-split carries is that the split rows sum to the request's `working_days` (INV-1) and a year touched always emits a row. **No cache, no memoisation and no complexity bound is invented** | SRS §4.1 INV-1 · `component-methods.md` §10 · `nfr-requirements.md` §3, §10 |
| 15 | Are scaling limits documented at this unit? | **The obligation is project-level and is not allocated here.** RESILIENCY-09's capacity-limit and quota-awareness obligation is expressed as container resource limits and documented upstream limits, both of which are infrastructure surfaces owned by U-1 | RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 · `nfr-requirements.md` §11.2 |

### 3.3 Performance Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 16 | What optimization strategy does the unit carry? | **None.** The rules are pure functions over in-memory values. **No cache, no memoisation, no precomputed table and no index is specified by any approved source**, and none is invented | `components.md` C-9…C-12 · `nfr-requirements.md` §3 |
| 17 | What latency target applies? | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| 18 | What throughput requirement applies? | **None defined.** Same source and same prohibition | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| 19 | How is the rule code assessed instead? | **By quality, not by timing.** Complexity **≤ 15** per function and **under 5%** duplication — the mentor's thresholds — are what the unit is judged against. **No timing target is invented to stand beside them** | NFR-19 · D-P1-23 · `nfr-requirements.md` §3, §8 |
| 20 | Does the unit carry a caching pattern? | **No, and the year-split's stability is a property rather than a cache.** PBT-04 records that the year-split is stable across repeated computation — **that is an invariant to be tested, not a cache to be built**. No approved source specifies a cache at any layer | PBT-04 · `business-logic-model.md` §7 · `nfr-requirements.md` §3, §10 |

### 3.4 Security Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 21 | What is the security implementation approach? | **A recorded absence, not an allocation.** The four modules take dates, numbers, statuses and an `Actor` `{ id, role }`. **No password, token or personal datum passes through them**, so NFR-09's log-content rule has no rule-level surface here. Every security rule is listed in the artefact for completeness, with the unit that owns its surface | NFR-09 · `component-methods.md` §10–§13 · `nfr-requirements.md` §5, §11.1 |
| 22 | What keeps the unit's security posture true over time? | **The purity constraint, which is structural.** `component-dependency.md` §11 constraint 2 **forbids a file under `domain/` importing the framework, the database or a repository**. That constraint is the pattern: it makes the unit's "no credential, no personal datum, no status code" position enforceable rather than merely intended | `component-dependency.md` §11 constraint 2 · D-1 · `unit-of-work.md` §6.3.2 |
| 23 | Does the unit carry a logging pattern? | **No.** The rules produce no log line — they carry no text and produce no screen. NFR-09 binds project-wide and SECURITY-03's centralized log service is U-1's boundary. **No log is emitted from `domain/`, and none is invented** | NFR-09 · SECURITY-03 · `nfr-requirements.md` §5, §9, §11.1 |
| 24 | Is distributed tracing required? | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded as **N/A — the architecture is not multi-service**. The unit has no network surface at all | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| 25 | What is the error pattern? | **A typed domain error, never a status code.** A rule raises exactly one typed error — `ValidationError`, `ConflictError` or `DomainError` — and the boundary or C-15 chooses the status. **The rules never choose one** | `component-methods.md` conventions 2 and 3 · `nfr-requirements.md` §5, §7 |
| 26 | What is the access-control pattern at this unit? | **`assertDecidableBy` — an object-level business rule, not a role check.** It compares `actor.id ≠ request.employeeId` and refuses with **409, not 403**: the actor has the role to decide requests but may not decide **this** one. The role check itself is C-2's guard in U-3 | INV-5 · `component-methods.md` §13 · `unit-of-work.md` §6.3.2 · `nfr-requirements.md` §5 |
| 27 | Does the unit carry an input-validation pattern? | **A rule-level one, and only for the rule's own precondition.** `count` raises `ValidationError` when the end date precedes the start date. The **422 contract is U-4's**, and the request-body and field-length ceilings remain open parameters there — **no rule-level validation is invented here** | `component-methods.md` §10 · `nfr-requirements.md` §7 · `u-4-…-nfr-requirements.md` §10 |
| 28 | What threat model applies to the unit? | **No threat surface of its own.** The two named misuse scenarios — credential stuffing against sign-in and cross-tenant record enumeration — are both owned by U-3 and answered at the sign-in boundary and by the 404-not-403 rule. This unit contributes no credential, no record and no endpoint | SECURITY-11 · SRS §2.1, §2.2 · `u-3-…-nfr-requirements.md` §5.5 |
| 29 | Are there compliance constraints that bind the pattern? | **No external compliance regime is named by any approved source.** The binding constraints are the mentor's own rules — no secrets committed, every line read before commit, no AI tool as co-author — plus SECURITY-10's supply-chain obligations, which bind at the dependency-file level and not at a rule file | NFR-05, NFR-22, NFR-29 · SECURITY-10 · `nfr-requirements.md` §8, §11.1 |
| 30 | Does the unit carry an integrity-verification pattern? | **Not SECURITY-13's.** SECURITY-13 is fully scoped to U-5's decision fields by D-P1-24. The unit's own integrity surface is the **invariants it enforces** — INV-1's split sum and INV-3's non-negative balance — which are properties to be tested at Code Generation, not controls to be configured here | D-P1-24 · SRS §4.1 · `nfr-requirements.md` §11.1, §11.3 |

### 3.5 Logical Components

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 31 | Which logical components does this unit's design already name? | **None.** The unit is five files under `domain/` — `working-days.ts`, `year-split.ts`, `balance-rules.ts`, `overlap-rules.ts`, `lifecycle-rules.ts` — all named by `components.md`. **No approved source names a queue, a cache, a pool, a probe, a sink or any other logical component at this unit.** This stage introduces none | `components.md` C-9…C-12 · `tech-stack-decisions.md` §1, §2 |
| 32 | Is a queue required? | **No.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system, and the unit's rules are called synchronously by the services. **None is invented** | SRS §2.1–§2.5 · `components.md` C-9…C-12 |
| 33 | Is a cache required? | **No.** No approved source specifies a cache at any layer. The year-split's stability is a **property** (PBT-04), not a cache | PBT-04 · `business-logic-model.md` §7 · `nfr-requirements.md` §3 |
| 34 | Is a circuit breaker a logical component here? | **No.** There is no dependency to break. RESILIENCY-10's clause is a SHOULD for critical external dependencies and the unit has none | RESILIENCY-10 · `component-dependency.md` §11 constraint 2 |
| 35 | Is a bulkhead a logical component here? | **No.** The unit shares no mutable resource and holds no pool. The connection pool is U-1's | RESILIENCY-10 · `nfr-requirements.md` §4 |
| 36 | Is a session store, token denylist or refresh-token mechanism required? | **No.** No approved source specifies one at any unit, and a pure rule module has no session concept | SRS §2.2 notes · `services.md` §5.4 · `u-3-…-nfr-requirements.md` §4, §10 |
| 37 | Is a backup component required? | **No.** RESILIENCY-12's automated PostgreSQL backup, retention, encryption and test-restore validation bind at U-1's store. The unit holds no data | RESILIENCY-12 · `u-1-…-nfr-requirements.md` §11.2 |
| 38 | Is a secrets manager a logical component? | **Not named, and not applicable.** SECURITY-12's secrets discipline binds at U-1 and U-3, which hold credentials. The unit handles none | SECURITY-12 · D-P1-19 · `nfr-requirements.md` §5 |
| 39 | Is an observability stack a logical component? | **No.** RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are project-level obligations allocated at U-1. The unit emits no metric and no log | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| 40 | What integration patterns connect this unit to the rest of the system? | **A synchronous in-process function call, and nothing else.** The services import the rule modules and call them directly; the rules return a value or raise a typed domain error, and **C-15 turns the error into a response**. The unit reaches no network, opens no connection and calls nothing. **No message bus, no event stream, no webhook and no server-initiated push exists** | `component-dependency.md` §11 constraint 2 · `components.md` C-9…C-12, C-15 · `component-methods.md` conventions 2 and 3 |
| 41 | What is the unit's one structural obligation, stated as a pattern? | **Purity.** The five rule files hold **no framework, database or repository import**. This is what makes NFR-15's "unit tests run away from the database and the network" structurally true at this unit, and what makes the two `*(model)*` checkpoints — QA-090 and QA-150 — executable here with no database and no network | `component-dependency.md` §11 constraint 2 · D-1 · NFR-15 · `unit-of-work.md` §6.2, §6.3.2 · `qa-checkpoints.md` §2 · `nfr-requirements.md` §8 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `aidlc-docs/construction/u-2-pure-domain-rules/nfr-design/nfr-design-patterns.md` | The resilience, scalability, performance and security patterns this unit carries — each read from an approved source and cited, with the positions the stage must not invent and the three extension-compliance tables |
| `aidlc-docs/construction/u-2-pure-domain-rules/nfr-design/logical-components.md` | The recorded **absence** of logical components at this unit, the integration pattern that does exist, the components this stage explicitly does **not** introduce, and every open parameter carried forward |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Any performance target** | D-P1-23 records that none is defined. This stage must not invent one |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined. This stage must not invent one |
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
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes patterns and logical components, never new rules |
