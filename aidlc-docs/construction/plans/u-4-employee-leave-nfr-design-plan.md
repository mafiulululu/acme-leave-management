# NFR Design Plan — U-4 Employee Leave

**Stage:** Construction — NFR Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-design.md`
**Authorized by:** the user's NFR Design authorization of 2026-12-15 — all nine units, one continuous execution, no per-unit approval stop.
**Unit slug:** `u-4-employee-leave`. The workflow's `{unit-name}` placeholder is not fixed by any approved document; this slug is a **directory-placement choice only**, identical to the one the Functional Design and NFR Requirements plans used.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The employee's own leave surface: submit, preview, list and cancel, plus the balance read |
| **Owns** | **C-4** Leave Requests (employee) · **C-5** Balances (employee) · **S-3** `EmployeeRequestsService` · **S-4** `EmployeeBalancesService` |
| **Transactions** | **T-1** Submission · **T-3** Cancellation |
| **Depends on** | U-1, U-2, U-3 |
| **Gate F baseline** | 23 stories · 106 acceptance criteria · 106 numbered checkpoints — **the largest in the project** |
| **Unit boundary conditions** | 14 — `unit-of-work.md` §6.3.4 |
| **The NFR design weight this unit carries** | **Input validation and request shaping.** It owns the 422 contract and the request-body surface, so it is where SECURITY-05's body-size and field-length obligations land as open parameters, and where the paged-list and sort obligations live. It is also the unit that carries the **one write it must never make** |
| **The one write it must never make** | `used_days`. U-4 **reads** the balance in `preview`, `submit` and `listOwn`; the only write in the system is in U-5 |

**Step 1 sources read.** `aidlc-docs/construction/u-4-employee-leave/nfr-requirements/nfr-requirements.md` (all 221 lines) and `tech-stack-decisions.md` (all 127 lines) · `aidlc-docs/construction/u-4-employee-leave/functional-design/business-logic-model.md`, `business-rules.md` · `aidlc-docs/inception/requirements/requirements.md` §6.1–§6.4 · `aidlc-docs/inception/requirements/srs.md` §2.1, §2.3, §7.4 · `aidlc-docs/inception/plans/execution-plan.md` NFR Design rationale · `aidlc-docs/aidlc-state.md` SECURITY-01…15, RESILIENCY-01…15, PBT-01…10, the eight closed resiliency decision points · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/security/baseline/security-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/resiliency/baseline/resiliency-baseline.md`.

**The execution-plan rationale this stage is executing.** `execution-plan.md` line 209 records NFR Design as **EXECUTE** — *"It is where the NFR patterns are written into the design and where the enabled extension baselines are given their concrete form — the security controls, the structured-logging and correlation-ID scheme, the fail-closed error handling (SECURITY-15), and the health-check and backup-restore designs."* At this unit the **security controls** half resolves to SECURITY-05's validation pattern, with its two numeric obligations left open.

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
| 1 | What fault-tolerance approach does this unit carry? | **Fail closed, with no partial result — the transaction's own rollback.** T-1 and T-3 are the unit's two transactions: a submission that fails any check rolls back whole, and a cancellation that fails rolls back whole. The unit **never writes `used_days`**, so it has no balance state to leave inconsistent. Every failure returns through **C-15** | `services.md` §4.3, §4.5 · `components.md` C-4, C-5 · `unit-of-work.md` §6.3.4 · `nfr-requirements.md` §7 |
| 2 | Is there a retry strategy? | **No approved source states one, and none is invented.** The three named local resiliency scenarios are scenarios, not a retry policy; the reconnection mechanism is an open parameter carried from U-1 | D-P1-34 · RESILIENCY-10 · `u-1-…-nfr-design-plan.md` Q2 |
| 3 | Are timeouts configured on the unit's external calls? | **The obligation is U-1's; the value is open there.** The unit reaches the database only through U-1's repositories, so RESILIENCY-10's explicit-timeout obligation binds at U-1 with the pool size, statement timeout and connection ceiling all open | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| 4 | Is a circuit breaker required? | **SHOULD, with no target and no dependency to attach one to at this unit.** The unit's only external dependency is PostgreSQL, reached in-process through U-1. **No approved source specifies a circuit breaker, and none is invented** | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| 5 | Are bulkheads required? | **SHOULD, and the connection pool is the only pool.** The pool is U-1's and its size is an open parameter. **No thread pool, worker pool or per-dependency isolation is specified** | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| 6 | What is the graceful-degradation behaviour? | **The request fails and C-15 answers the generic failure.** There is no degraded read, no cached answer and no stale-while-revalidate path. The preview does not degrade either — it reports what the balance *would* be, or it fails. **None is invented** | RESILIENCY-10 · SECURITY-15 · NFR-07 · `component-methods.md` §1.1, §1.2 · `u-2-…-nfr-requirements.md` §4 |
| 7 | What failure-recovery expectation does the unit carry? | **None with an objective.** D-P1-26 records no RTO, no RPO, best-effort recovery, a single PostgreSQL via Docker Compose and no HA, multi-region or automated failover. Rollback is **manual by design** per D-P1-29 | D-P1-26 · D-P1-29 · `aidlc-state.md` *Rollback Procedure (D-P1-29, D-P1-35)* |
| 8 | Does the unit carry a health check? | **No — the probes are U-1's.** RESILIENCY-06's shallow and deep probes bind at U-1; **no health-endpoint path is fixed by any approved source**, and none is invented here | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §4, §10 |
| 9 | Is there a resiliency testing approach, and must it be re-asked here? | **No — asked and answered at Requirements Analysis, and this stage references it rather than re-asking it.** Q33 → **D-P1-34** fixes a limited set of project-appropriate resiliency test scenarios as design-time guidance. No production DR schedule, chaos infrastructure, automated failover, recovery guarantee or Operations-phase commitment | D-P1-34 · D-P1-04 · RESILIENCY-14 · `requirement-verification-questions.md` Q33 |
| 10 | Is there an incident-response process, and must it be re-asked here? | **No — asked and answered.** Q32 → **D-P1-33** fixes a lightweight incident response and COE process for project and demo issues only, seven stages in order. Per **D-P1-35** it is recorded **in `aidlc-state.md` only**. RESILIENCY-15's clarifying question was discharged at Requirements Analysis | D-P1-33 · D-P1-35 · RESILIENCY-15 |

### 3.2 Scalability Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 11 | What scaling mechanism does the unit carry? | **None.** D-P1-31 fixes one instance of each Compose service with no cluster, scheduler or service discovery. RESILIENCY-09 is **Guidance**, expressed as container resource limits and documented upstream limits. **No auto-scaling is configured because there is no cluster** | D-P1-31 · RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 |
| 12 | What are the load boundaries? | **The design load is ~120 employees and 8 managers.** No growth pattern, scaling trigger or capacity plan is defined by any approved source, and none is invented | D-P1-23 · `requirements.md` §6.3 · `nfr-requirements.md` §2 |
| 13 | What bounds a single read's result size? | **Paging, structurally.** Every list response is `PagedResult<T>` — `{ items, page, pageSize, total }`. **The default `pageSize` and its maximum are not fixed by any approved source**, and none is invented | SRS §2.1 · FR-12 · `nfr-requirements.md` §3, §10 |
| 14 | What bounds the unit's own work? | **The approved calculation shape, not a number.** The unit's structural choice is **one calculation, not two** — `preview` and `submit` share the same projection path rather than each computing independently. **No complexity bound is stated by any approved source**, and none is invented | `tech-stack-decisions.md` §3 · `services.md` §4.3 · `nfr-requirements.md` §3 |
| 15 | Are scaling limits documented at this unit? | **The obligation is recorded; the numbers are open and are U-1's.** RESILIENCY-09 requires minimum and maximum capacity limits and service-quota awareness with an 80% alarm threshold; the practical expression is container resource limits and documented upstream limits | RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 · `nfr-requirements.md` §11.2 |

### 3.3 Performance Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 16 | What optimization strategy does the unit carry? | **The single-calculation shape, and nothing more.** `preview` and `submit` share one projection path, and the lists are paged. **No cache, no materialised view, no read replica and no query-plan directive is specified by any approved source**, and none is invented | `tech-stack-decisions.md` §3 · SRS §2.1 · `nfr-requirements.md` §3 |
| 17 | What latency target applies? | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| 18 | What throughput requirement applies? | **None defined.** Same source and same prohibition | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| 19 | Is a debounce or rate limit a performance pattern on the preview endpoint? | **No approved source places one, and none is invented.** The preview endpoint is a read with no stated throttle. **No rate limit, no debounce and no throttle is specified**, and this stage does not add one | `services.md` §4.3 · `nfr-requirements.md` §3, §10 |
| 20 | Does the unit carry an index strategy? | **No approved source names an index.** SRS §1.2 reason 5 names only the paged-list implementation. **The index strategy is an open parameter carried from U-6** | SRS §1.2 reason 5 · FR-12 · `u-6-…-nfr-requirements.md` §3, §10 |
| 21 | Which sort fields do the lists accept? | **An open parameter.** SRS §2.1 requires sortability; **no approved source names a field**, and none is invented | SRS §2.1 · `nfr-requirements.md` §3, §10 |

### 3.4 Security Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 22 | What is the security implementation approach? | **Allocation, not invention.** The unit carries **SECURITY-05** (input validation on all API parameters) and **SECURITY-08** (application-level access control) **in full**. The guard itself is U-3's; this unit **consumes** it | `nfr-requirements.md` §5, §11.1 · `aidlc-state.md` SECURITY-05, SECURITY-08 |
| 23 | What is the input-validation pattern? | **The server is the validator, and the 422 contract is this unit's.** A validation failure answers **422** with a `field`; the body is validated at the boundary before it reaches a rule or a repository. **No client-side rule is invented** — NFR-07 and SECURITY-05 make the server the validator | SECURITY-05 · NFR-07 · `component-methods.md` §1.1 · `tech-stack-decisions.md` §2 · `nfr-requirements.md` §5.1, §5.2 |
| 24 | What are the request-body limits? | **The obligation is fixed; the numbers are open.** SECURITY-05 requires a **request body size limit** and **field-length ceilings**. **No approved source fixes either value**, and none is invented | SECURITY-05 · `nfr-requirements.md` §5.2, §10 |
| 25 | What is the access-control pattern at this unit? | **The ownership guard, consumed from U-3.** An employee reads and writes only their own requests and their own balance; a record the caller may not see answers **404, not 403**. The decision is **server-side**, never in the client | SECURITY-08 · SRS §2.1, §2.3 · `component-methods.md` §3, §4 · `nfr-requirements.md` §5.3 |
| 26 | What threat model applies to the unit? | **No misuse scenario of its own.** The two named scenarios — credential stuffing and cross-tenant enumeration — are U-3's, and this unit's exposure is answered by the ownership guard and the 404-not-403 rule it consumes | SECURITY-11 · SRS §2.1, §2.2 · `u-3-…-nfr-requirements.md` §5.5 |
| 27 | Does the unit carry a logging pattern? | **No — the sink is U-1's.** NFR-09 binds project-wide and SECURITY-03's centralized log service is U-1's boundary. **No log line is invented at this unit**, and no personal datum is written to one | NFR-09 · SECURITY-03 · `nfr-requirements.md` §11.1 · `u-1-…-nfr-requirements.md` §5.4 |
| 28 | Is distributed tracing required? | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded as **N/A — the architecture is not multi-service** | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| 29 | What is the error pattern? | **A typed domain error raised by a rule, mapped at the boundary.** U-2's rules raise `ValidationError`, `ConflictError` or `DomainError`; **C-15 chooses the status**. The unit never chooses one. **`DomainError`'s status mapping is an open parameter** carried from U-2 — Open Item 27 item 2 | `component-methods.md` conventions 2 and 3, §1.2 · `nfr-requirements.md` §7 · `u-2-…-nfr-requirements.md` §7, §10 |
| 30 | Are there compliance constraints that bind the pattern? | **No external compliance regime is named by any approved source.** The binding constraints are the mentor's own rules plus SECURITY-10's supply-chain obligations, which bind at the dependency-file level | NFR-05, NFR-22, NFR-29 · SECURITY-10 · `nfr-requirements.md` §8, §11.1 |
| 31 | Does the unit carry an integrity-verification pattern? | **No.** SECURITY-13 is fully scoped to U-5's decision fields by D-P1-24. The unit's own integrity surface is the transaction's rollback — T-1 and T-3 either complete or leave nothing behind | D-P1-24 · `services.md` §4.3, §4.5 · `nfr-requirements.md` §11.1 |

### 3.5 Logical Components

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 32 | Which logical components does this unit's design already name? | **One — the validation pipe, and it is a boundary component rather than infrastructure.** `tech-stack-decisions.md` §2 records the validation pipe as the unit's structural choice and states what it must do. **No queue, cache, pool, probe or sink is named at this unit.** The pool, migration runner, health probe and log sink are all U-1's | `tech-stack-decisions.md` §2 · `nfr-requirements.md` §5.1 · `u-1-…-nfr-design-plan.md` Q32 |
| 33 | Is a queue required? | **No.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. Every mutating endpoint in the SRS is a synchronous `POST`, and the letter is rendered per request, returned and discarded | SRS §2.1–§2.5 · D-P1-15 · `u-7-…-nfr-requirements.md` §2 |
| 34 | Is a cache required? | **No.** No approved source specifies a cache at any layer. The unit's structural choice is one shared calculation path, **not a cache** | `tech-stack-decisions.md` §3 · `nfr-requirements.md` §3 |
| 35 | Is a circuit breaker a logical component here? | **Not as a component.** RESILIENCY-10's clause is a SHOULD and the unit's only external dependency is PostgreSQL, reached in-process through U-1 | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| 36 | Is a bulkhead a logical component here? | **Not as a separate component.** The connection pool is U-1's and is the only pool in the system; its size is an open parameter | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| 37 | Is a session store, token denylist or refresh-token mechanism required? | **No.** No approved source specifies one, and the unit holds no session state | SRS §2.2 notes · `services.md` §5.4 · `u-3-…-nfr-requirements.md` §4, §10 |
| 38 | Is a backup component required? | **No — RESILIENCY-12 binds at U-1's store.** The unit writes through U-1's repositories and holds no data of its own | RESILIENCY-12 · `u-1-…-nfr-requirements.md` §11.2 |
| 39 | Is a secrets manager a logical component? | **Not named, and not applicable.** The unit handles no credential; the discipline binds at U-1 and U-3 | SECURITY-12 · D-P1-19 · `nfr-requirements.md` §11.1 |
| 40 | Is an observability stack a logical component? | **No — the obligations are U-1's.** RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at U-1 | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| 41 | What integration patterns connect this unit to the rest of the system? | **In-process and synchronous, with one network hop to the store.** S-3 and S-4 call U-1's repositories and U-2's rules directly; T-1 and T-3 wrap the writes; every failure returns through **C-15**. **No message bus, no event stream, no webhook and no server-initiated push exists** — the API never calls `web/` | `component-dependency.md` §6.1, §10, §11 · `components.md` C-4, C-5, C-15 · `services.md` §4.3, §4.4, §4.5 |
| 42 | What is the unit's one structural obligation, stated as a pattern? | **One calculation, not two — and never the balance write.** `preview` and `submit` share the same projection path so the employee is never shown a figure the submission would contradict, and **no code path in this unit writes `used_days`**. The only write in the system is U-5's `incrementUsedDays`, called from exactly one place | `tech-stack-decisions.md` §3 · `services.md` §4.3, §5.2 · `nfr-requirements.md` §1, §7 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `aidlc-docs/construction/u-4-employee-leave/nfr-design/nfr-design-patterns.md` | The resilience, scalability, performance and security patterns this unit carries — each read from an approved source and cited, with the positions the stage must not invent and the three extension-compliance tables |
| `aidlc-docs/construction/u-4-employee-leave/nfr-design/logical-components.md` | The one boundary component the approved design names at this unit, its integration patterns, the components this stage explicitly does **not** introduce, and every open parameter carried forward |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Any performance target** | D-P1-23 records that none is defined. This stage must not invent one |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined. This stage must not invent one |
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
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes patterns and logical components, never new rules |
