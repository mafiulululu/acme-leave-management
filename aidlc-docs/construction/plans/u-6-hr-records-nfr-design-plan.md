# NFR Design Plan — U-6 HR Records

**Stage:** Construction — NFR Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-design.md`
**Authorized by:** the user's NFR Design authorization of 2026-12-15 — all nine units, one continuous execution, no per-unit approval stop.
**Unit slug:** `u-6-hr-records`. The workflow's `{unit-name}` placeholder is not fixed by any approved document; this slug is a **directory-placement choice only**, identical to the one the Functional Design and NFR Requirements plans used.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The HR officer's read surface over every employee's leave records |
| **Owns** | **C-7** HR Records · **S-6** `HrService` — **C-7 only**; C-5 and S-4 are in U-4 |
| **Transactions** | *(none)* — a query service, reads only |
| **Depends on** | U-1, U-2, U-3 |
| **Gate F baseline** | 2 stories · 9 acceptance criteria · 9 numbered checkpoints |
| **Unit boundary conditions** | 6 — `unit-of-work.md` §6.3.6 |
| **The NFR design weight this unit carries** | **Read-scope and data exposure.** It is the only surface authorised to read **every** employee's records, so it is where the least-privilege pattern, the query-driven filter model and the E-06-S10 search-surface gap land. It is also the unit whose read shape makes the index strategy an open parameter |
| **The absence that is a design fact** | There is no `HrService.approve` and no `HrService.reject`. D-P1-39 grants HR no approval authority, and PRD §3 authorises exactly three roles |

**Step 1 sources read.** `aidlc-docs/construction/u-6-hr-records/nfr-requirements/nfr-requirements.md` (all 227 lines) and `tech-stack-decisions.md` (all 129 lines) · `aidlc-docs/construction/u-6-hr-records/functional-design/business-logic-model.md`, `business-rules.md` · `aidlc-docs/inception/requirements/requirements.md` §6.1–§6.4 · `aidlc-docs/inception/requirements/srs.md` §1.2, §2.1, §2.5, §3.6, §7.4 · `aidlc-docs/inception/plans/execution-plan.md` NFR Design rationale · `aidlc-docs/aidlc-state.md` SECURITY-01…15, RESILIENCY-01…15, PBT-01…10, the eight closed resiliency decision points · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/security/baseline/security-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/resiliency/baseline/resiliency-baseline.md`.

**The execution-plan rationale this stage is executing.** `execution-plan.md` line 209 records NFR Design as **EXECUTE** — *"It is where the NFR patterns are written into the design and where the enabled extension baselines are given their concrete form — the security controls, the structured-logging and correlation-ID scheme, the fail-closed error handling (SECURITY-15), and the health-check and backup-restore designs."* At this unit the **security controls** half resolves to the least-privilege read pattern — the narrowest surface that can still read every employee — and the query-driven filter model that makes it bounded.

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
| 1 | What fault-tolerance approach does this unit carry? | **Fail closed, with no partial result — and a read has nothing to roll back.** The unit owns no transaction: a query either returns its paged result or fails, and **C-15 answers the generic failure**. A read surface holds no state of its own, so there is no partial state to leave behind | `services.md` §4.6 · `components.md` C-7 · `unit-of-work.md` §6.3.6 · `nfr-requirements.md` §4, §11.2 |
| 2 | Is there a retry strategy? | **No approved source states one, and none is invented.** D-P1-34's three named local resiliency scenarios are scenarios, not a retry policy; the reconnection mechanism is an open parameter carried from U-1 | D-P1-34 · RESILIENCY-10 · `u-1-…-nfr-design-plan.md` Q2 |
| 3 | Are timeouts configured on the unit's external calls? | **The obligation is U-1's; the value is open there.** The unit reaches the database only through U-1's repositories, so RESILIENCY-10's explicit-timeout obligation binds at U-1 with the pool size, statement timeout and connection ceiling all open | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| 4 | Is a circuit breaker required? | **SHOULD, with no target and no dependency to attach one to at this unit.** The unit's only external dependency is PostgreSQL, reached in-process through U-1. **No approved source specifies a circuit breaker, and none is invented** | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| 5 | Are bulkheads required? | **SHOULD, and the connection pool is the only pool.** The pool is U-1's and its size is an open parameter | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| 6 | What is the graceful-degradation behaviour? | **The read fails and C-15 answers the generic failure.** **No degraded read, no cached answer and no stale-while-revalidate path is invented** — a read surface with no state of its own has nothing to serve stale | RESILIENCY-10 · SECURITY-15 · NFR-07 · `component-methods.md` §1.1, §1.2 · `nfr-requirements.md` §11.2 |
| 7 | What failure-recovery expectation does the unit carry? | **None.** D-P1-26 records no RTO, no RPO, best-effort recovery and no HA, multi-region or automated failover. The unit holds no state to recover | D-P1-26 · `components.md` C-7 · `nfr-requirements.md` §4 |
| 8 | Does the unit carry a health check? | **No — the probes are U-1's.** RESILIENCY-06's shallow and deep probes bind at U-1; **no health-endpoint path is fixed by any approved source**, and none is invented here | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §4, §10 |
| 9 | Is there a resiliency testing approach, and must it be re-asked here? | **No — asked and answered at Requirements Analysis, and this stage references it rather than re-asking it.** Q33 → **D-P1-34** fixes a limited set of project-appropriate resiliency test scenarios as design-time guidance. No production DR schedule, chaos infrastructure, automated failover, recovery guarantee or Operations-phase commitment | D-P1-34 · D-P1-04 · RESILIENCY-14 · `requirement-verification-questions.md` Q33 |
| 10 | Is there an incident-response process, and must it be re-asked here? | **No — asked and answered.** Q32 → **D-P1-33** fixes a lightweight incident response and COE process for project and demo issues only, seven stages in order. Per **D-P1-35** it is recorded **in `aidlc-state.md` only**. RESILIENCY-15's clarifying question was discharged at Requirements Analysis | D-P1-33 · D-P1-35 · RESILIENCY-15 |

### 3.2 Scalability Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 11 | What scaling mechanism does the unit carry? | **None.** D-P1-31 fixes one instance of each Compose service with no cluster, scheduler or service discovery. RESILIENCY-09 is **Guidance**, expressed as container resource limits and documented upstream limits | D-P1-31 · RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 |
| 12 | What are the load boundaries? | **The design load is ~120 employees and 8 managers.** No growth pattern, scaling trigger or capacity plan is defined by any approved source, and none is invented | D-P1-23 · `requirements.md` §6.3 · `nfr-requirements.md` §2 |
| 13 | What bounds a single read's result size? | **Paging, structurally.** Every list response is `PagedResult<T>` — `{ items, page, pageSize, total }`. **The default `pageSize` and its maximum are not fixed by any approved source**, and none is invented | SRS §2.1 · FR-12 · `nfr-requirements.md` §2, §10 |
| 14 | What bounds the unit's own work structurally? | **The query-driven filter model.** The unit does not widen a team or resolve a hierarchy — it takes the filters the query carries and reads. The read is bounded by the approved query shape rather than by a number, and the filter model **differs from the employee's own**, which is a structural choice rather than an omission | `tech-stack-decisions.md` §3 · `services.md` §4.6 · `nfr-requirements.md` §2 |
| 15 | Are scaling limits documented at this unit? | **The obligation is recorded; the numbers are open and are U-1's.** RESILIENCY-09 requires minimum and maximum capacity limits and service-quota awareness with an 80% alarm threshold; the practical expression is container resource limits and documented upstream limits | RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 · `nfr-requirements.md` §11.2 |

### 3.3 Performance Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 16 | What optimization strategy does the unit carry? | **Paged lists, and nothing more.** **No cache, no materialised view, no read replica and no query-plan directive is specified by any approved source**, and none is invented | SRS §1.2 reason 5 · SRS §2.1 · `nfr-requirements.md` §3 |
| 17 | What latency target applies? | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| 18 | What throughput requirement applies? | **None defined.** Same source and same prohibition | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| 19 | Does the unit carry an index strategy? | **No approved source names an index.** SRS §1.2 reason 5 records that PostgreSQL's indexed `LIMIT`/`OFFSET` with `ORDER BY` and `WHERE` is the direct implementation of the paged-list requirement; **no index, no full-text configuration and no search index is named**. The index strategy is an open parameter **carried from this unit into U-1** | SRS §1.2 reason 5 · FR-12 · `nfr-requirements.md` §3, §10 · `u-1-…-nfr-design-plan.md` Q20 |
| 20 | Which sort fields do the HR lists accept? | **An open parameter.** SRS §2.1 requires sortability; **no approved source names a field, and no default order is fixed**, and none is invented | SRS §2.1 · `nfr-requirements.md` §3, §10 |
| 21 | Is the search surface a performance pattern? | **No — it is an unresolved approved-source conflict, not a pattern.** E-06-S10's AC-1 requires a search field and QA-228/QA-229 register the surface as `GET /api/hr/leave-requests`, but **the approved query carries no name field** and `components.md` §7.1 SR-20 records that **no separate search surface was added**. Open Item 27 item 5 — **the user's call**. This stage neither invents the parameter, the matching rule nor the matched column | E-06-S10 · QA-228, QA-229 · `components.md` §7.1 SR-20 · SRS §2.5 · `nfr-requirements.md` §8.1, §10 |

### 3.4 Security Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 22 | What is the security implementation approach? | **Allocation, not invention.** The unit carries **SECURITY-06** (least-privilege access policies) and **SECURITY-08** (application-level access control) **in full**. The guard itself is U-3's; this unit is its widest authorised read | `nfr-requirements.md` §5, §11.1 · `aidlc-state.md` SECURITY-06, SECURITY-08 |
| 23 | What is the least-privilege pattern at this unit? | **Read-only, and read-only by construction.** There is **no `HrService.approve` and no `HrService.reject`** — D-P1-39 grants HR no approval authority and PRD §3 authorises exactly three roles. **QA-208 proves the HR officer has no write route.** The unit's privilege is the narrowest that can still read every employee | SECURITY-06 · D-P1-39 · PRD §3 · QA-208 · `nfr-requirements.md` §1, §5.1 |
| 24 | What is the access-control pattern at this unit? | **The role guard, and the object-level 404 rule where a record is out of scope.** The decision is **server-side**, never in the client. The HR list is the one surface authorised to read across employees, so the guard is the whole of the unit's authorisation surface | SECURITY-08 · SRS §2.1, §2.5 · `component-methods.md` §3 · `nfr-requirements.md` §5.2 |
| 25 | What is the data-exposure pattern? | **The approved summary shapes, and nothing wider.** The list returns the summary the approved design fixes. **Whether the HR list row carries the employee's identity is an unresolved approved-source gap** — the approved summary shapes carry no employee id, yet SRS §2.5 requires an every-employee list filterable by employee. Open Item 27 item 6 — **no field is invented** | SRS §2.5 · `component-methods.md` §7 · `nfr-requirements.md` §5.5, §10 |
| 26 | What threat model applies to the unit? | **The widest read in the system, answered by the role guard.** The two named misuse scenarios — credential stuffing and cross-tenant enumeration — are U-3's. This unit's exposure is the **breadth of its own read**, which is why the least-privilege pattern above is the answer and why no write route exists | SECURITY-06, SECURITY-11 · D-P1-39 · QA-208 · `u-3-…-nfr-requirements.md` §5.5 |
| 27 | Does the unit carry a logging pattern? | **No — the sink is U-1's.** NFR-09 binds project-wide and SECURITY-03's centralized log service is U-1's boundary. **No log line is invented at this unit**, and no personal datum is written to one | NFR-09 · SECURITY-03 · `nfr-requirements.md` §11.1 · `u-1-…-nfr-requirements.md` §5.4 |
| 28 | Is distributed tracing required? | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded as **N/A — the architecture is not multi-service** | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| 29 | What is the error pattern? | **A typed domain error raised by a rule, mapped at the boundary.** U-2's rules raise `ValidationError`, `ConflictError` or `DomainError`; **C-15 chooses the status**. **`DomainError`'s status mapping is an open parameter** carried from U-2 — Open Item 27 item 2 | `component-methods.md` conventions 2 and 3, §1.2 · `nfr-requirements.md` §7 · `u-2-…-nfr-requirements.md` §7, §10 |
| 30 | Are there compliance constraints that bind the pattern? | **No external compliance regime is named by any approved source.** The binding constraints are the mentor's own rules plus SECURITY-10's supply-chain obligations, which bind at the dependency-file level | NFR-05, NFR-22, NFR-29 · SECURITY-10 · `nfr-requirements.md` §8, §11.1 |
| 31 | Does the unit carry an integrity-verification pattern? | **No.** SECURITY-13 is fully scoped to U-5's decision fields by D-P1-24. A read surface writes nothing, so it has no integrity surface of its own | D-P1-24 · `nfr-requirements.md` §11.1 |

### 3.5 Logical Components

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 32 | Which logical components does this unit's design already name? | **None of its own.** The unit's structural choice is **read-only**, and read-only is a code-level property, not an infrastructure component. The connection pool the query runs through is **U-1's**. **No queue, cache, probe or sink is named at this unit**, and none is introduced | `tech-stack-decisions.md` §2 · `services.md` §4.6 · `u-1-…-nfr-design-plan.md` Q32 |
| 33 | Is a queue required? | **No.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system, and a read-only query service has nothing to enqueue | SRS §2.1–§2.5 · `nfr-requirements.md` §2 |
| 34 | Is a cache required? | **No.** No approved source specifies a cache at any layer. The unit reads live, paged results | SRS §1.2 reason 5 · `nfr-requirements.md` §3 |
| 35 | Is a circuit breaker a logical component here? | **Not as a component.** RESILIENCY-10's clause is a SHOULD and the unit's only external dependency is PostgreSQL, reached in-process through U-1 | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| 36 | Is a bulkhead a logical component here? | **Not as a separate component.** The connection pool is U-1's and is the only pool in the system; its size is an open parameter | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| 37 | Is a session store, token denylist or refresh-token mechanism required? | **No.** No approved source specifies one, and the unit holds no session state | SRS §2.2 notes · `services.md` §5.4 · `u-3-…-nfr-requirements.md` §4, §10 |
| 38 | Is a backup component required? | **No — RESILIENCY-12 binds at U-1's store.** The unit holds no data of its own | RESILIENCY-12 · `u-1-…-nfr-requirements.md` §11.2 |
| 39 | Is a secrets manager a logical component? | **Not named, and not applicable.** The unit handles no credential; the discipline binds at U-1 and U-3 | SECURITY-12 · D-P1-19 · `nfr-requirements.md` §11.1 |
| 40 | Is an observability stack a logical component? | **No — the obligations are U-1's.** RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at U-1 | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| 41 | What integration patterns connect this unit to the rest of the system? | **In-process and synchronous, with one network hop to the store.** S-6 calls U-1's repositories directly; the unit owns no transaction; every failure returns through **C-15**. **No message bus, no event stream, no webhook and no server-initiated push exists** — the API never calls `web/` | `component-dependency.md` §6.1, §10, §11 · `components.md` C-7, C-15 · `services.md` §4.6 |
| 42 | What is the unit's one structural obligation, stated as a pattern? | **Read-only is a structural choice, not an omission.** The absence of `HrService.approve` and `HrService.reject` is what makes the widest read in the system also the safest: the unit can read every employee and can write nothing. **QA-208 is the checkpoint that proves it** | `tech-stack-decisions.md` §2 · D-P1-39 · PRD §3 · QA-208 · `nfr-requirements.md` §1, §5.1 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `aidlc-docs/construction/u-6-hr-records/nfr-design/nfr-design-patterns.md` | The resilience, scalability, performance and security patterns this unit carries — each read from an approved source and cited, with the positions the stage must not invent and the three extension-compliance tables |
| `aidlc-docs/construction/u-6-hr-records/nfr-design/logical-components.md` | The recorded **absence** of logical components at this unit, the integration pattern that does exist, the components this stage explicitly does **not** introduce, and every open parameter carried forward |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Any performance target** | D-P1-23 records that none is defined. This stage must not invent one |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined. This stage must not invent one |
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
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes patterns and logical components, never new rules |
