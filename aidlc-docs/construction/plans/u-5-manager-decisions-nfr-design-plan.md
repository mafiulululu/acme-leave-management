# NFR Design Plan — U-5 Manager Decisions

**Stage:** Construction — NFR Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-design.md`
**Authorized by:** the user's NFR Design authorization of 2026-12-15 — all nine units, one continuous execution, no per-unit approval stop.
**Unit slug:** `u-5-manager-decisions`. The workflow's `{unit-name}` placeholder is not fixed by any approved document; this slug is a **directory-placement choice only**, identical to the one the Functional Design and NFR Requirements plans used.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The manager's decision surface: the team list, the approve and reject paths, and the project's only balance write |
| **Owns** | **C-6** Manager Decisions · **S-5** `ManagerService` |
| **Transactions** | **T-2** Approval — **rejection is explicitly not a transaction** |
| **Depends on** | U-1, U-2, U-3 |
| **Gate F baseline** | 13 stories · 62 acceptance criteria · 62 numbered checkpoints |
| **Unit boundary conditions** | 14 — `unit-of-work.md` §6.3.5 |
| **The NFR design weight this unit carries** | **Concurrency and data integrity.** It holds the project's only row lock, the only balance write and the invariant that the balance never goes below zero even under concurrent approvals — so it is where SECURITY-13's integrity obligations land in full and where the lock-wait, deadlock-retry and statement-timeout parameters sit |
| **The single write it owns alone** | `LeaveBalanceRepository.incrementUsedDays` — called from **exactly one place**, S-5's `approve` (`services.md:248`) |

**Step 1 sources read.** `aidlc-docs/construction/u-5-manager-decisions/nfr-requirements/nfr-requirements.md` (all 223 lines) and `tech-stack-decisions.md` (all 140 lines) · `aidlc-docs/construction/u-5-manager-decisions/functional-design/business-logic-model.md`, `business-rules.md` · `aidlc-docs/inception/requirements/requirements.md` §6.1–§6.4 · `aidlc-docs/inception/requirements/srs.md` §1.2, §2.1, §2.4, §4.1, §7.4 · `aidlc-docs/inception/plans/execution-plan.md` NFR Design rationale · `aidlc-docs/aidlc-state.md` SECURITY-01…15, RESILIENCY-01…15, PBT-01…10, the eight closed resiliency decision points · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/security/baseline/security-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/resiliency/baseline/resiliency-baseline.md`.

**The execution-plan rationale this stage is executing.** `execution-plan.md` line 209 records NFR Design as **EXECUTE** — *"It is where the NFR patterns are written into the design and where the enabled extension baselines are given their concrete form — the security controls, the structured-logging and correlation-ID scheme, the fail-closed error handling (SECURITY-15), and the health-check and backup-restore designs."* At this unit the **security controls** half resolves to SECURITY-13's integrity pattern, and the **fail-closed** half to the transaction's own rollback.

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

Every question below was generated against the workflow's **five MANDATORY categories**. **No category is skipped** — each carries a stated reason where its answer is "no approved source states one". **No question is left unanswered** and **no answer invents a pattern, a target or a threshold**.

### 3.1 Resilience Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 1 | What fault-tolerance approach does this unit carry? | **Every check inside the transaction, and rollback is the whole answer.** T-2 opens, takes the explicit `SELECT … FOR UPDATE` row lock on the balance, runs the sufficiency and overlap checks, writes the decision fields and increments `used_days` — and **any failure rolls the whole transaction back**. **Rejection is explicitly not a transaction**, so it writes no balance and cannot leave one inconsistent. This is a correctness property of T-2, not an availability target | `services.md` §5.2 · `tech-stack-decisions.md` §3 · `unit-of-work.md` §6.3.5 · `nfr-requirements.md` §7, §11.2 |
| 2 | Is there a retry strategy? | **The deadlock-retry count is an open parameter, not a decision.** No approved source fixes a retry count, a backoff curve or an interval. **The reconnection mechanism is an open parameter carried from U-1**, and D-P1-34's three scenarios are scenarios, not a retry policy | D-P1-34 · RESILIENCY-10 · `nfr-requirements.md` §7, §10 · `u-1-…-nfr-design-plan.md` Q2 |
| 3 | Are timeouts configured on the unit's external calls? | **The obligation is fixed; every value is open.** RESILIENCY-10 requires explicit timeouts — no unbounded waits — and this unit is where the **lock-wait timeout, deadlock-retry count and statement timeout** sit as open parameters, alongside U-1's pool size and connection ceiling. **No value is invented** | RESILIENCY-10 · `nfr-requirements.md` §7, §10 |
| 4 | Is a circuit breaker required? | **SHOULD, with no target and no dependency to attach one to at this unit.** The unit's only external dependency is PostgreSQL, reached in-process through U-1. **No approved source specifies a circuit breaker, and none is invented** | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| 5 | Are bulkheads required? | **SHOULD, and the connection pool is the only pool.** The pool is U-1's and its size is an open parameter. **No per-transaction isolation or worker pool is specified by any approved source** | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| 6 | What is the graceful-degradation behaviour? | **The approval does not degrade — it rolls back.** A failed check inside T-2 rolls the transaction back and **C-15 answers the refusal**, with no stack trace, no database message and no internal detail. **No partial approval, no deferred increment and no queued retry is invented** | RESILIENCY-10 · SECURITY-15 · NFR-07 · `component-methods.md` §1.1, §1.2 · `services.md` §5.2 |
| 7 | What failure-recovery expectation does the unit carry? | **None with an objective.** D-P1-26 records no RTO, no RPO, best-effort recovery and no HA, multi-region or automated failover. Rollback is **manual by design** per D-P1-29 — Git reversion for code, tested reversal scripts where reversal is technically safe, a backup-and-restore runbook for destructive changes | D-P1-26 · D-P1-29 · `aidlc-state.md` *Rollback Procedure (D-P1-29, D-P1-35)* |
| 8 | Does the unit carry a health check? | **No — the probes are U-1's.** RESILIENCY-06's shallow and deep probes bind at U-1; **no health-endpoint path is fixed by any approved source**, and none is invented here | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §4, §10 |
| 9 | Is there a resiliency testing approach, and must it be re-asked here? | **No — asked and answered at Requirements Analysis, and this stage references it rather than re-asking it.** Q33 → **D-P1-34** fixes a limited set of project-appropriate resiliency test scenarios as design-time guidance: restarting a stopped application container, handling temporary database unavailability, verifying reconnection. No production DR schedule, chaos infrastructure, automated failover, recovery guarantee or Operations-phase commitment | D-P1-34 · D-P1-04 · RESILIENCY-14 · `requirement-verification-questions.md` Q33 |
| 10 | Is there an incident-response process, and must it be re-asked here? | **No — asked and answered.** Q32 → **D-P1-33** fixes a lightweight incident response and COE process for project and demo issues only, seven stages in order. Per **D-P1-35** it is recorded **in `aidlc-state.md` only**. RESILIENCY-15's clarifying question was discharged at Requirements Analysis | D-P1-33 · D-P1-35 · RESILIENCY-15 |

### 3.2 Scalability Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 11 | What scaling mechanism does the unit carry? | **None.** D-P1-31 fixes one instance of each Compose service with no cluster, scheduler or service discovery. RESILIENCY-09 is **Guidance**, expressed as container resource limits and documented upstream limits. **No auto-scaling is configured because there is no cluster** | D-P1-31 · RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 |
| 12 | What are the load boundaries? | **The design load is ~120 employees and 8 managers.** No growth pattern, scaling trigger or capacity plan is defined by any approved source, and none is invented | D-P1-23 · `requirements.md` §6.3 · `nfr-requirements.md` §2 |
| 13 | What bounds a single read's result size? | **Paging, structurally.** The team list is `PagedResult<T>` — `{ items, page, pageSize, total }`. **The default `pageSize` and its maximum are not fixed by any approved source**, and none is invented | SRS §2.1 · FR-12 · `nfr-requirements.md` §2, §10 |
| 14 | What bounds the unit's team read structurally? | **The team resolution is one level deep.** `resolveTeam` reads `directReports` and `subordinateManagers` as one query on `manager_id` — the subordinate managers' own teams are **not** traversed. The read is bounded by the approved design rather than by a number | `component-methods.md` §3 · `components.md` C-2 · `unit-of-work.md` §6.3.3 row 9 |
| 15 | Are scaling limits documented at this unit? | **The obligation is recorded; the numbers are open and are U-1's.** RESILIENCY-09 requires minimum and maximum capacity limits and service-quota awareness with an 80% alarm threshold; the practical expression is container resource limits and documented upstream limits | RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 · `nfr-requirements.md` §11.2 |

### 3.3 Performance Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 16 | What optimization strategy does the unit carry? | **The row lock, and nothing more.** The balance read inside T-2 is preceded by an explicit `SELECT … FOR UPDATE`, which is the approved concurrency mechanism. **No cache, no materialised view, no read replica and no query-plan directive is specified by any approved source**, and none is invented | SRS §1.2 reason 1 · `services.md` §5.2 · `nfr-requirements.md` §3 |
| 17 | What latency target applies? | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| 18 | What throughput requirement applies? | **None defined.** Same source and same prohibition | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| 19 | Is the transaction isolation level a performance pattern here? | **No — it is an open parameter, and the row lock is the approved mechanism.** The isolation level was carried forward from the Functional Design; **the mechanism the approved T-2 order fixes is the explicit `SELECT … FOR UPDATE` row lock, not the isolation level** | SRS §1.2 reason 1 · `services.md` §5.2 · `nfr-requirements.md` §3, §10 |
| 20 | Does the unit carry an index strategy? | **No approved source names an index.** SRS §1.2 reason 5 names only the paged-list implementation. **The index strategy is an open parameter carried from U-6** | SRS §1.2 reason 5 · FR-12 · `u-6-…-nfr-requirements.md` §3, §10 |
| 21 | Which sort fields does the team list accept? | **An open parameter.** SRS §2.1 requires sortability; **no approved source names a field**. SRS §2.4 fixes only that pending rows come first — **the order of the non-pending rows behind that is not fixed by any approved source**, and none is invented | SRS §2.1, §2.4 · `nfr-requirements.md` §3, §10 |

### 3.4 Security Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 22 | What is the security implementation approach? | **Allocation, not invention.** The unit carries **SECURITY-06** (least-privilege access policies), **SECURITY-08** (application-level access control) and **SECURITY-13** (software and data integrity verification) **in full**, and SECURITY-05 **in part** — the primary 422 surface is U-4's | `nfr-requirements.md` §5, §11.1 · `aidlc-state.md` SECURITY-06, SECURITY-08, SECURITY-13 |
| 23 | What is the access-control pattern at this unit? | **The role guard plus the object-level decider rule.** The manager sees only their own team, and **a manager may not decide their own request** — `assertDecidableBy` refuses with **409, not 403**, because the actor has the role but may not decide *this* one. The role check itself is U-3's guard | SECURITY-06, SECURITY-08 · INV-5 · `component-methods.md` §13 · `nfr-requirements.md` §5.1 |
| 24 | What is the integrity-verification pattern? | **SECURITY-13, fully scoped here.** The decision fields — who decided, when, and the reason — are written **inside T-2**, so a decision and its balance movement either both land or neither does. D-P1-24 scopes SECURITY-13 to exactly this surface. **No additional integrity control is invented** | SECURITY-13 · D-P1-24 · `services.md` §5.2 · `nfr-requirements.md` §5.3 |
| 25 | What is the concurrency pattern? | **The row lock, inside the transaction.** The explicit `SELECT … FOR UPDATE` on the balance is the approved mechanism that makes concurrent approvals serialise on the same row, so the balance cannot go below zero. **The isolation level, lock-wait timeout, deadlock-retry count and statement timeout remain open parameters**, and none is invented | SRS §1.2 reason 1 · INV-3 · `services.md` §5.2 · `nfr-requirements.md` §3, §7, §10 |
| 26 | What is the write-safety pattern? | **One write, from one place.** `LeaveBalanceRepository.incrementUsedDays` is called from **exactly one place** — S-5's `approve`. **The exact call count per approval is not stated explicitly by any approved source**; it is derived from the approved signature and the split row's not-null `balance_id`. **The total movement is fixed by INV-8 either way**, so no count is invented | `services.md` §5.2 · INV-8 · `nfr-requirements.md` §7, §10 |
| 27 | What threat model applies to the unit? | **No misuse scenario of its own.** The two named scenarios — credential stuffing and cross-tenant enumeration — are U-3's. This unit's exposure is the **self-approval path**, answered by `assertDecidableBy`'s 409, and the **concurrent-approval path**, answered by the row lock | SECURITY-11 · SRS §2.1, §2.2 · INV-5 · `u-3-…-nfr-requirements.md` §5.5 |
| 28 | Does the unit carry a logging pattern? | **No — the sink is U-1's.** NFR-09 binds project-wide and SECURITY-03's centralized log service is U-1's boundary. **No log line is invented at this unit** | NFR-09 · SECURITY-03 · `nfr-requirements.md` §11.1 · `u-1-…-nfr-requirements.md` §5.4 |
| 29 | Is distributed tracing required? | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded as **N/A — the architecture is not multi-service** | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| 30 | What is the error pattern? | **A typed domain error raised by a rule, mapped at the boundary.** U-2's rules raise `ConflictError` for the sufficiency, overlap and decidability refusals; **C-15 chooses the status**. **`DomainError`'s status mapping is an open parameter** carried from U-2 — Open Item 27 item 2 | `component-methods.md` conventions 2 and 3, §1.2 · `nfr-requirements.md` §7 · `u-2-…-nfr-requirements.md` §7, §10 |
| 31 | Are there compliance constraints that bind the pattern? | **No external compliance regime is named by any approved source.** The binding constraints are the mentor's own rules plus SECURITY-10's supply-chain obligations, which bind at the dependency-file level | NFR-05, NFR-22, NFR-29 · SECURITY-10 · `nfr-requirements.md` §8, §11.1 |

### 3.5 Logical Components

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 32 | Which logical components does this unit's design already name? | **None of its own.** The unit's structural choice is **every check inside the transaction**, and the transaction is a code-level construct, not an infrastructure component. The connection pool the row lock runs through is **U-1's**. **No queue, cache, probe or sink is named at this unit**, and none is introduced | `tech-stack-decisions.md` §3 · `services.md` §5.2 · `u-1-…-nfr-design-plan.md` Q32 |
| 33 | Is a queue required? | **No.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. Every mutating endpoint in the SRS is a synchronous `POST`, and **the approval is synchronous inside T-2** — there is no deferred increment to queue | SRS §2.1–§2.5 · `services.md` §5.2 · `nfr-requirements.md` §2 |
| 34 | Is a cache required? | **No.** No approved source specifies a cache at any layer. The balance is read under a row lock precisely because a cached copy would be wrong | SRS §1.2 reason 1 · `nfr-requirements.md` §3 |
| 35 | Is a circuit breaker a logical component here? | **Not as a component.** RESILIENCY-10's clause is a SHOULD and the unit's only external dependency is PostgreSQL, reached in-process through U-1 | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| 36 | Is a bulkhead a logical component here? | **Not as a separate component.** The connection pool is U-1's and is the only pool in the system; its size is an open parameter | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| 37 | Is a session store, token denylist or refresh-token mechanism required? | **No.** No approved source specifies one, and the unit holds no session state | SRS §2.2 notes · `services.md` §5.4 · `u-3-…-nfr-requirements.md` §4, §10 |
| 38 | Is a backup component required? | **No — RESILIENCY-12 binds at U-1's store.** The unit writes through U-1's repositories and holds no data of its own. RESILIENCY-13's restore runbook and failback are also U-1's | RESILIENCY-12, RESILIENCY-13 · `u-1-…-nfr-requirements.md` §11.2 |
| 39 | Is a secrets manager a logical component? | **Not named, and not applicable.** The unit handles no credential; the discipline binds at U-1 and U-3 | SECURITY-12 · D-P1-19 · `nfr-requirements.md` §11.1 |
| 40 | Is an observability stack a logical component? | **No — the obligations are U-1's.** RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at U-1 | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| 41 | What integration patterns connect this unit to the rest of the system? | **In-process and synchronous, with one network hop to the store.** S-5 calls U-1's repositories and U-2's rules directly; T-2 wraps the write; every failure returns through **C-15**. **No message bus, no event stream, no webhook and no server-initiated push exists** — the API never calls `web/` | `component-dependency.md` §6.1, §10, §11 · `components.md` C-6, C-15 · `services.md` §5.2 |
| 42 | What is the unit's one structural obligation, stated as a pattern? | **Every check inside the transaction, and one write from one place.** The sufficiency check, the overlap re-check and the decidability check all run **inside T-2**, after the row lock is taken — so no approval can commit with a check that was evaluated against stale state. And `incrementUsedDays` is called from exactly one place, so no second path can move the balance | `tech-stack-decisions.md` §3 · `services.md` §5.2 · `nfr-requirements.md` §1, §7 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `aidlc-docs/construction/u-5-manager-decisions/nfr-design/nfr-design-patterns.md` | The resilience, scalability, performance and security patterns this unit carries — each read from an approved source and cited, with the positions the stage must not invent and the three extension-compliance tables |
| `aidlc-docs/construction/u-5-manager-decisions/nfr-design/logical-components.md` | The recorded **absence** of logical components at this unit, the integration pattern that does exist, the components this stage explicitly does **not** introduce, and every open parameter carried forward |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Any performance target** | D-P1-23 records that none is defined. This stage must not invent one |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined. This stage must not invent one |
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
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes patterns and logical components, never new rules |
