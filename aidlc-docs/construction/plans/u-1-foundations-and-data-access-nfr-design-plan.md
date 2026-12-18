# NFR Design Plan — U-1 Foundations and Data Access

**Stage:** Construction — NFR Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-design.md`
**Authorized by:** the user's NFR Design authorization of 2026-12-15 — all nine units, one continuous execution, no per-unit approval stop.
**Unit slug:** `u-1-foundations-and-data-access`. The workflow's `{unit-name}` placeholder is not fixed by any approved document; this slug is a **directory-placement choice only**, identical to the one the Functional Design and NFR Requirements plans used.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The floor everything else stands on: the data access, the entity mapping, the migration shapes and the one place where a failure becomes a response |
| **Owns** | **C-14** Repositories *(persistence)* — six repositories, 21 accessors per §18 / 24 rows per §15 · **C-15** Error Handling *(cross-cutting)* |
| **Services** | *(none)* |
| **Transactions** | *(none)* — `component-dependency.md` constraint 10 |
| **Depends on** | *(nothing)* |
| **Gate F baseline** | 5 stories · 20 acceptance criteria · 20 numbered checkpoints — `unit-of-work-story-map.md` §2, U-1 |
| **Unit boundary conditions** | 12 — `unit-of-work.md` §6.3.1 |
| **The NFR design weight this unit carries** | **Storage and failure.** It is where the timeout and connection patterns land, where the health-check and backup-restore designs are given form, where the fail-closed error boundary is given its pattern, and where the logical components — connection pool, migration runner, health probe, log sink — are named |

**Step 1 sources read.** `aidlc-docs/construction/u-1-foundations-and-data-access/nfr-requirements/nfr-requirements.md` (all 250 lines) and `tech-stack-decisions.md` (all 110 lines) · `aidlc-docs/construction/u-1-foundations-and-data-access/functional-design/business-logic-model.md`, `business-rules.md`, `domain-entities.md` · `aidlc-docs/inception/requirements/requirements.md` §6.1–§6.4 · `aidlc-docs/inception/requirements/srs.md` §1.1–§1.4, §2.1, §7.1–§7.4 · `aidlc-docs/inception/plans/execution-plan.md` NFR Design rationale · `aidlc-docs/aidlc-state.md` SECURITY-01…15, RESILIENCY-01…15, PBT-01…10, the Rollback Procedure, the Incident Response and COE Process, and the eight closed resiliency decision points · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/security/baseline/security-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/resiliency/baseline/resiliency-baseline.md`.

**The execution-plan rationale this stage is executing.** `execution-plan.md` line 209 records NFR Design as **EXECUTE** — *"Per-unit, and it follows NFR Requirements. It is where the NFR patterns are written into the design and where the enabled extension baselines are given their concrete form — the security controls, the structured-logging and correlation-ID scheme, the fail-closed error handling (SECURITY-15), and the health-check and backup-restore designs (RESILIENCY-05, RESILIENCY-06, RESILIENCY-12, RESILIENCY-13)."*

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
| 1 | What fault-tolerance approach does this unit carry? | **Fail closed, with no partial result.** A repository does not translate a database constraint violation into a typed domain error — the violation surfaces as an unhandled error and **C-15 answers the generic failure**. This is safe because **no runtime insert path can reach a unique violation**. The unit owns no fallback path, no degraded read and no queued retry | SECURITY-15 · `components.md` C-14, C-15 · `u-1-…-functional-design/business-rules.md` §2.3 · `nfr-requirements.md` §7 |
| 2 | Is there a retry strategy? | **No approved source states one, and none is invented.** The three named local resiliency scenarios are *restarting a stopped application container*, *handling temporary database unavailability* and *verifying the application reconnects once the database becomes available* — **scenarios**, not a retry policy. **The reconnection mechanism is an open parameter**, and no backoff curve, retry count or interval is stated anywhere | D-P1-34 · RESILIENCY-10 · RESILIENCY-14 · `aidlc-state.md` RESILIENCY-14 |
| 3 | Are timeouts configured on the unit's external calls? | **The obligation is fixed; the value is not.** RESILIENCY-10 is **Applicable** and requires *explicit timeouts on database and external calls — no unbounded waits*. **No timeout value is fixed by any approved source**, so the **connection-pool size, statement timeout and connection ceiling remain open parameters** | RESILIENCY-10 · `nfr-requirements.md` §2, §4, §10 |
| 4 | Is a circuit breaker required? | **SHOULD, and the approved topology gives it no target.** RESILIENCY-10 says circuit breakers *SHOULD* be implemented for critical external dependencies, *"or documented as not applicable"*. The unit's **only** external dependency is PostgreSQL, reached in-process over the Compose network. **No approved source specifies a circuit breaker, and none is invented** — the pattern is recorded as applicable-in-principle with no configuration | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| 5 | Are bulkheads required? | **SHOULD, and the connection pool is the only pool in the unit.** RESILIENCY-10 says critical workloads *SHOULD* isolate dependency pools. The unit has exactly one — the database connection pool — and **its size is an open parameter**. No thread pool, worker pool or per-dependency isolation is specified by any approved source | RESILIENCY-10 · `nfr-requirements.md` §2, §10 |
| 6 | What is the graceful-degradation behaviour when PostgreSQL is unreachable? | **The obligation is fixed; the shape is the error boundary's.** RESILIENCY-10 requires degraded-mode behaviour to be defined. In this unit the degradation is: **the read or write fails, C-15 answers the generic failure with no stack trace, no database message and no internal detail, and the global handler releases resources.** **No approved source defines a degraded read, a cached answer or a stale-while-revalidate path**, and none is invented | RESILIENCY-10 · SECURITY-15 · NFR-07 · `component-methods.md` §1.1, §1.2 · `nfr-requirements.md` §5.5 |
| 7 | What failure-recovery expectation does the unit carry? | **None with an objective.** D-P1-26 records no RTO, no RPO, best-effort recovery, a single PostgreSQL via Docker Compose and no HA, multi-region or automated failover. RESILIENCY-13's **restore runbook and failback from backup** are **Applicable**; **no target is fixed**. The rollback procedure is **manual by design** — Git reversion for code, tested reversal scripts where reversal is technically safe, a backup-and-restore runbook for destructive changes | D-P1-26 · D-P1-29 · RESILIENCY-13 · `aidlc-state.md` *Rollback Procedure (D-P1-29, D-P1-35)* |
| 8 | What does the health-check design look like? | **Two probes, no path fixed.** RESILIENCY-06 is **Applicable**: a **shallow** health endpoint on `api/` confirming the process is running, and a **deep** health check verifying PostgreSQL connectivity. **Load-balancer integration is N/A** — no load balancer, API gateway or CDN exists. **Synthetic monitoring is N/A** — no public-facing endpoint exists. **No health-endpoint path is fixed by any approved source**, and none is invented | RESILIENCY-06 · SECURITY-02 · D-P1-31 · `nfr-requirements.md` §4, §10 |
| 9 | Is there a resiliency testing approach, and must it be re-asked here? | **No — it was asked and answered at Requirements Analysis, and this stage references it rather than re-asking it.** Q33 → **D-P1-34** fixes a **limited set of project-appropriate resiliency test scenarios as design-time guidance**: restarting a stopped application container, handling temporary database unavailability, verifying reconnection. **No production DR testing schedule, chaos infrastructure, automated failover, recovery guarantee or Operations-phase commitment.** Scenarios not executable locally must be **documented as not applicable or not executable**. D-P1-04 remains in effect | D-P1-34 · D-P1-04 · RESILIENCY-14 · `requirement-verification-questions.md` Q33 · `aidlc-state.md` RESILIENCY-14 |
| 10 | Is there an incident-response process, and must it be re-asked here? | **No — asked and answered.** Q32 → **D-P1-33** fixes a **lightweight incident response and COE process** for **project and demo issues only**, with seven stages in order, and **no production on-call, PagerDuty, formal production alerting or production-readiness commitment**. Per **D-P1-35** the process is recorded **in `aidlc-state.md` only** — no separate document, no additional folder, no unapproved deliverable. RESILIENCY-15's clarifying question was discharged at Requirements Analysis | D-P1-33 · D-P1-35 · RESILIENCY-15 · `aidlc-state.md` *Incident Response And Correction Of Errors (COE) Process* |

### 3.2 Scalability Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 11 | What scaling mechanism does the unit carry? | **None, and the approved topology has no mechanism to carry one.** D-P1-31 fixes **one instance of each Compose service** with no cluster, no scheduler and no service discovery. RESILIENCY-09 is recorded as **Guidance** — *"the practical expression is container resource limits and documented upstream limits"* — and **no auto-scaling is configured, because there is no cluster**. **No replica count, no load balancer and no rolling update exist** | D-P1-31 · RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 · `requirement-verification-questions.md` Q30 consequence 6 |
| 12 | What are the load boundaries? | **The design load is ~120 employees and 8 managers.** **No growth pattern, scaling trigger or capacity plan is defined by any approved source**, and none is invented. The unit's shape — six repositories, named accessors, paged list reads — is the approved design; **no sharding, partitioning or read-replica strategy is specified or implied** | D-P1-23 · `requirements.md` §6.3 · `unit-of-work.md` §3.1 · `component-methods.md` §15 |
| 13 | Are scaling limits documented? | **The obligation is recorded; the numbers are open.** RESILIENCY-09 requires minimum and maximum capacity limits and service-quota awareness with an 80% alarm threshold. For this project the practical expression is **container resource limits and documented upstream limits**. **No container memory or CPU limit and no upstream quota is fixed by any approved source**, and none is invented | RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 |
| 14 | What bounds a single read's result size? | **Paging, structurally.** Every list response is `PagedResult<T>` — `{ items, page, pageSize, total }` — and the balance read inside T-2 is preceded by an explicit `SELECT … FOR UPDATE` row lock. **The default `pageSize` and its maximum are not fixed by any approved source**, and none is invented | SRS §2.1 · FR-12 · `services.md` §5.2 · `nfr-requirements.md` §3 |
| 15 | Is there a connection ceiling? | **Not fixed — an open parameter.** The approved sources specify the connection **posture** — the `api` container reaches the database over the Compose network **by service name**, and the database port is **never open to `0.0.0.0/0`** — but no pool size, statement timeout or connection ceiling is stated | SRS §1.1 · SECURITY-07 · D-P1-31 · `nfr-requirements.md` §2, §10 |

### 3.3 Performance Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 16 | What optimization strategy does the unit carry? | **None beyond what the approved design already fixes.** Lists are **paged** and the balance read inside T-2 takes an explicit row lock. **No cache, no materialised view, no read replica and no query-plan directive is specified by any approved source**, and none is invented | SRS §2.1 · `services.md` §5.2 · `nfr-requirements.md` §3 |
| 17 | What latency target applies? | **None.** D-P1-23 records that **no response-time, page-load, throughput or concurrent-user target is defined**, and that quality is assessed against the functional requirements and the mentor-mandated coverage and code-quality thresholds — **API 80%, web 65%**; complexity **≤ 15**; under **5%** duplication. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 · NFR-17, NFR-19 |
| 18 | What throughput requirement applies? | **None defined.** Same source and same prohibition | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| 19 | Is the transaction isolation level a performance pattern here? | **No — it is an open parameter, and the row lock is the approved mechanism.** The isolation level was carried forward from the Functional Design; **the mechanism the approved T-2 order fixes is the explicit `SELECT … FOR UPDATE` row lock, not the isolation level** | SRS §1.2 reason 1 · `services.md` §5.2 · `u-1-…-functional-design-plan.md` Q6 · `nfr-requirements.md` §3, §10 |
| 20 | Does the unit carry an index strategy? | **No approved source names an index.** SRS §1.2 reason 5 records that PostgreSQL's indexed `LIMIT`/`OFFSET` with `ORDER BY` and `WHERE` is the direct implementation of the paged-list requirement; **no index, no full-text configuration and no search index is named**. The index strategy is an open parameter carried from U-6 | SRS §1.2 reason 5 · FR-12 · `u-6-…-nfr-requirements.md` §3, §10 |

### 3.4 Security Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 21 | What is the security implementation approach? | **Allocation, not invention.** The unit carries **SECURITY-01** (encryption at rest and in transit), **SECURITY-03** (application-level logging), **SECURITY-07** (restrictive network configuration), **SECURITY-09** (hardening and misconfiguration prevention), **SECURITY-10** (software supply chain), **SECURITY-12 in part** (the credential-storage half), **SECURITY-14** (alerting and monitoring) and **SECURITY-15** (exception handling and fail-safe defaults). Each obligation is recorded below and in the artefact | `nfr-requirements.md` §5, §11.1 · `aidlc-state.md` SECURITY-01…15 |
| 22 | What does the unit owe on encryption? | **Both halves bind here, because the unit owns the PostgreSQL store.** Encryption in transit **must use TLS**; SECURITY-01's verification also requires **encryption at rest** — no storage resource without an encryption configuration block, and no unencrypted connection string | SECURITY-01 · SRS §1.4 · `aidlc-state.md` SECURITY-01 |
| 23 | What is the logging pattern? | **Structured, correlated, and secret-free.** Logs carry **timestamp, correlation ID, level and message**; they **never** hold passwords, tokens or personal data; SECURITY-03 additionally requires output to a **centralized log service**; SECURITY-14 requires **append-only or tamper-evident storage**, a **retention period of 90 days minimum**, and alerting for repeated authentication failures, privilege escalation and authorization failures. **No approved source fixes a retention period, a log destination or an alert channel**, and none is invented | NFR-09 · SECURITY-03, SECURITY-14 · SRS §2.1 · `nfr-requirements.md` §5.4, §10 |
| 24 | Is distributed tracing required? | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded as **N/A — the architecture is not multi-service**. The `api/` container is one service | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| 25 | What is the error-boundary pattern? | **One global handler, fail closed.** C-15 answers a typed domain error with its fixed status, the validation pipe's **422**, and a **generic failure** carrying `{ code, message, field? }` with **no stack trace, no database message and no internal detail**. The global handler **releases resources** and answers the generic failure. **The generic failure's literal status code is a recorded derivation, not an approved mapping** — the SRS enumerates 401/403/404/409/422 for *specified* conditions and separately requires that an unhandled error fails closed | NFR-07 · SECURITY-09, SECURITY-15 · `component-methods.md` §1.1, §1.2 · SRS §2.1 · `u-1-…-functional-design/business-rules.md` §3.3 |
| 26 | What is the credential-storage pattern? | **Adaptive hashing, breached-password check, environment-sourced initial passwords.** Passwords stored **only as secure hashes, never in plain text**, minimum length **8**; initial passwords read from **local environment configuration**, never committed and never exposed in the README; `.env.example` committed with every setting and `.env` never; SECURITY-12 requires **adaptive hashing** and a **breached-password check**. **The hashing algorithm and its work factor are not fixed by any approved source**, and none is invented | D-P1-19 · SRS §1.4, §3.1 · SECURITY-12 · NFR-05, NFR-10 · `nfr-requirements.md` §5.2, §10 |
| 27 | What is the network posture pattern? | **Deny by default, narrowly opened.** Docker Compose service ports opened **narrowly**; **no `0.0.0.0/0` on the database**; the `api` container reaches `db` **by service name** over the Compose network. No private-subnet or NAT-gateway clause applies — there is no cloud network | SECURITY-07 · D-P1-31 · SRS §1.1 · `nfr-requirements.md` §5.3 |
| 28 | What is the supply-chain pattern? | **Pinned, scanned, inventoried.** Exact versions or lock files; the **lock file committed**; packages with **no known high or critical security holes**; **no unused dependencies**; official or verified registries only; an **SBOM for production deployments**; **no `latest` tags** in production Dockerfiles or CI configurations. **The dependency vulnerability scanner and the SBOM tool are not named by any approved source**, and none is invented | NFR-22 · SECURITY-10 · `nfr-requirements.md` §5.6, §10 |
| 29 | What threat model does the design address? | **The approved design carries two named misuse scenarios, both owned by U-3:** credential stuffing against sign-in — countered by rate limiting and by the identical 401 for bad credentials and for an inactive account — and cross-tenant record enumeration — countered by the 404-not-403 rule. **This unit's own contribution to the threat surface is the store**: the credentials it holds, the TLS it requires and the error boundary that never leaks a database message | SECURITY-11 · SRS §2.1, §2.2 · `component-methods.md` §3 · `u-3-…-nfr-requirements.md` §5.5 |
| 30 | Are there compliance constraints that bind the pattern? | **No external compliance regime is named by any approved source.** The binding constraints are the mentor's own rules — no secrets committed, old commits scanned too, `.dockerignore` beside each Dockerfile covering `.git` and `.env`, every line read before commit, no AI tool as co-author — plus SECURITY-10's SBOM and scanner obligations. **No regulatory framework is cited, and none is invented** | NFR-05, NFR-10, NFR-22, NFR-29 · SECURITY-10 · `nfr-requirements.md` §5.2, §5.6, §8 |
| 31 | Does the unit carry an integrity-verification pattern? | **SECURITY-13 is not this unit's** — the request record's decision fields are U-5's, fully scoped by D-P1-24. This unit's integrity surface is the store's own constraints: foreign keys, unique constraints and `NOT NULL` enforced by PostgreSQL rather than only by the application | D-P1-24 · SRS §1.2 reason 2 · `nfr-requirements.md` §11.1 |

### 3.5 Logical Components

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 32 | Which logical components does this unit's design already name? | **Four, each read from an approved source and none invented:** the **connection pool** (implied by the connection posture and RESILIENCY-10's pool-isolation clause, **size open**); the **migration runner** (NFR-03's migrations with reversal scripts per D-P1-29, **files under the user's control**); the **health probe** (RESILIENCY-06's shallow and deep checks, **path open**); and the **log sink** (SECURITY-03's centralized log service and SECURITY-14's append-only retention, **destination and retention open**) | RESILIENCY-06, RESILIENCY-10, RESILIENCY-12 · SECURITY-03, SECURITY-14 · NFR-03 · D-P1-29 · `nfr-requirements.md` §4, §5.4, §8 |
| 33 | Is a queue required? | **No.** No approved source specifies a queue, a message broker, a background worker or an asynchronous job anywhere in the system. Every mutating endpoint in the SRS is a synchronous `POST`, and the letter is rendered **per request, returned and discarded** — no letter store, no queue, no batch. **None is invented** | SRS §2.1–§2.5 · D-P1-15 · `u-7-…-nfr-requirements.md` §2 |
| 34 | Is a cache required? | **No.** No approved source specifies a cache at any layer. `nfr-requirements.md` §2 records that no sharding, partitioning or read-replica strategy is specified or implied, and U-3's records that **no caching layer, session store or token cache** is specified. **None is invented** | `nfr-requirements.md` §2 · `u-3-…-nfr-requirements.md` §3 · SRS §1.2 |
| 35 | Is a circuit breaker a logical component here? | **Not as a component.** RESILIENCY-10's circuit-breaker clause is a **SHOULD**, and the unit's only external dependency is PostgreSQL reached in-process. **No approved source specifies a circuit breaker, and none is invented.** The pattern is recorded as applicable-in-principle with no configuration | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| 36 | Is a bulkhead a logical component here? | **Not as a separate component.** The **connection pool** is the only pool the unit has, and RESILIENCY-10's bulkhead clause is satisfied or not by that pool's configuration — **whose size is an open parameter**. No thread pool, worker pool or per-dependency isolation is specified | RESILIENCY-10 · `nfr-requirements.md` §2, §10 |
| 37 | Is a session store, token denylist or refresh-token mechanism required? | **No.** No approved source specifies one. There is **no session table, no token denylist and no refresh-token mechanism**, so there is no session state to lose — and logout revokes nothing, which is a recorded design fact of the approved Gate H decision | SRS §2.2 notes · `services.md` §5.4 · `u-3-…-nfr-requirements.md` §4, §10 |
| 38 | Is a backup component required? | **The practice is required; the schedule is open.** RESILIENCY-12 is **Applicable** — automated PostgreSQL backups, a retention policy, encrypted backups at rest, and a documented validation process through test restores. **No schedule, retention period or validation cadence is fixed by any approved source**, and none is invented. **Cross-region replication is documented as not required** — there is no second region (D-P1-32) | RESILIENCY-12 · D-P1-26, D-P1-32 · `nfr-requirements.md` §4, §10 |
| 39 | Is a secrets manager a logical component? | **Not named.** SECURITY-12 says *"use a secrets manager"* and forbids hardcoded credentials. The approved project position is that initial passwords come from **local environment configuration**, `.env.example` is committed and `.env` never is. **No secrets-manager product is named by any approved source**, and none is invented | SECURITY-12 · D-P1-19 · NFR-05 · `nfr-requirements.md` §5.2 |
| 40 | Is an observability stack a logical component? | **The obligations are recorded; no product is named.** RESILIENCY-05 requires metrics, structured logs and a dashboard definition; RESILIENCY-07 requires alarms for **database backup failure** and **error-rate degradation**; SECURITY-14 requires security-event alerting and a monitoring dashboard or alarm configuration. **No observability platform, dashboard tool or alarm channel is named by any approved source**, and none is invented | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `aidlc-state.md` RESILIENCY-05, RESILIENCY-07 |
| 41 | What integration patterns connect these components? | **In-process and synchronous, with one network hop to the store.** The `api` container holds the pool, the migration runner, the health probe and the log sink; it reaches PostgreSQL **over the Compose network by service name**; and every failure returns through **C-15**, which is the single place a failure becomes a response. **No message bus, no event stream, no webhook and no server-initiated push exists** — the API never calls `web/` | D-P1-31 · SRS §1.1 · `component-dependency.md` §6.1, §10, §11 · `components.md` C-14, C-15 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `aidlc-docs/construction/u-1-foundations-and-data-access/nfr-design/nfr-design-patterns.md` | The resilience, scalability, performance and security patterns this unit carries — each read from an approved source and cited, with the positions the stage must not invent and the three extension-compliance tables |
| `aidlc-docs/construction/u-1-foundations-and-data-access/nfr-design/logical-components.md` | The logical components the approved design already names, their integration patterns, and the components this stage explicitly does **not** introduce — with every open parameter carried forward |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Any performance target** | D-P1-23 records that none is defined. This stage must not invent one |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined. This stage must not invent one |
| **The connection-pool size, statement timeout or connection ceiling** | RESILIENCY-10 requires the timeout; no approved value exists |
| **The backup schedule, retention period and validation cadence** | RESILIENCY-12 requires the practice; no approved source fixes the numbers |
| **The log destination, retention period and alert channel** | SECURITY-03 and SECURITY-14 require the practice; no approved source fixes the values |
| **The health-endpoint path** | RESILIENCY-06 requires the endpoint; no approved source fixes the path |
| **The generic failure's literal status code** | A recorded derivation, not an approved mapping |
| **The hashing algorithm and its work factor** | SECURITY-12 requires only that it be adaptive; no approved value |
| **The transaction isolation level** | Carried from the Functional Design — the row lock, not the isolation level, is the approved mechanism |
| **The dependency vulnerability scanner and the SBOM tool** | SECURITY-10 requires both; no approved source names either |
| **A circuit breaker, a cache, a queue or a session store** | No approved source specifies any of them |
| **A retry, backoff or reconnection policy** | D-P1-34 fixes the scenarios, not the mechanism |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one |
| **A secrets-manager product** | SECURITY-12 requires the discipline; no approved source names a product |
| **The index strategy** | Carried from U-6 — SRS §1.2 reason 5 names the paged-list implementation; no approved source names an index |
| **The migration files and their application** | Creation and application remain under the user's control |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| **The test-runner choice** | Construction-stage implementation detail |
| **The §18 accessor-count figure (21 vs the 24 rows §15 lists)** | A correction to an approved Gate H artefact is **the user's decision** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes patterns and logical components, never new rules |
