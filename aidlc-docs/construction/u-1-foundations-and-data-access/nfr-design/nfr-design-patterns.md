# NFR Design Patterns — U-1 Foundations and Data Access

**Stage:** Construction — NFR Design
**Unit:** U-1 Foundations and Data Access
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-1-foundations-and-data-access-nfr-design-plan.md`
**Owns:** **C-14** Repositories *(persistence)* — six repositories, 21 accessors per §18 / 24 rows per §15 · **C-15** Error Handling *(cross-cutting)*
**Services:** *(none)* · **Transactions:** *(none)* — `component-dependency.md` constraint 10 · **Depends on:** *(nothing)*

> This document writes **patterns and references**, never **new rules**. Every pattern below is read from an approved artefact, a closed decision, or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.
>
> **The governing workflow** is `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-design.md`. Its five question categories are the section order below.

---

## 1. What this document is

NFR Requirements allocated this unit's obligations. **NFR Design gives them their pattern** — the concrete shape each takes in the design — without inventing a single value the approved sources do not carry.

| | |
|---|---|
| **The NFR design weight this unit carries** | **Storage and failure.** It is where the timeout and connection patterns land, where the health-check and backup-restore designs are given form, where the fail-closed error boundary is given its pattern, and where the logical components — connection pool, migration runner, health probe, log sink — are named |
| **Gate F baseline** | 5 stories · 20 acceptance criteria · 20 numbered checkpoints |
| **Unit boundary conditions** | 12 — `unit-of-work.md` §6.3.1 |
| **Extension rules it carries** | SECURITY-01, -03, -07, -09, -10, -12 *(in part)*, -14, -15 · RESILIENCY-06, -10, -12, -13 · PBT-09 |
| **The execution-plan rationale it executes** | `execution-plan.md` line 209 — *"the security controls, the structured-logging and correlation-ID scheme, the fail-closed error handling (SECURITY-15), and the health-check and backup-restore designs (RESILIENCY-05, RESILIENCY-06, RESILIENCY-12, RESILIENCY-13)"*. **This unit is where most of that sentence lands.** |

**The eight resiliency decision points are closed.** `requirement-verification-questions.md` line 1329 records *"all eight resiliency decision points are closed."* Q26–Q33 became **D-P1-26 … D-P1-34**; the rollback procedure and the COE process are recorded in `aidlc-state.md` per **D-P1-35**. **This stage references them. It does not re-ask them.**

---

## 2. Resilience Patterns

| Pattern | Position | Source |
|---|---|---|
| **Fault tolerance** | **Fail closed, with no partial result.** A repository does not translate a database constraint violation into a typed domain error — the violation surfaces as an unhandled error and **C-15 answers the generic failure**. This is safe because **no runtime insert path can reach a unique violation**. The unit owns no fallback path, no degraded read and no queued retry | SECURITY-15 · `components.md` C-14, C-15 · `u-1-…-functional-design/business-rules.md` §2.3 · `nfr-requirements.md` §7 |
| **Retry strategy** | **No approved source states one, and none is invented.** The three named local resiliency scenarios — restarting a stopped application container, handling temporary database unavailability, verifying reconnection — are **scenarios**, not a retry policy. **The reconnection mechanism is an open parameter**; no backoff curve, retry count or interval is stated anywhere | D-P1-34 · RESILIENCY-10 · RESILIENCY-14 |
| **Timeouts** | **The obligation is fixed; the value is not.** RESILIENCY-10 requires *explicit timeouts on database and external calls — no unbounded waits*. **No timeout value is fixed by any approved source**, so the **connection-pool size, statement timeout and connection ceiling remain open parameters** | RESILIENCY-10 · `nfr-requirements.md` §2, §4, §10 |
| **Circuit breaker** | **SHOULD, and the approved topology gives it no target.** The unit's **only** external dependency is PostgreSQL, reached in-process over the Compose network. **No approved source specifies a circuit breaker, and none is invented** — recorded as applicable-in-principle with no configuration | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| **Bulkheads** | **SHOULD, and the connection pool is the only pool in the unit.** Its **size is an open parameter**. No thread pool, worker pool or per-dependency isolation is specified by any approved source | RESILIENCY-10 · `nfr-requirements.md` §2, §10 |
| **Graceful degradation** | **The read or write fails, C-15 answers the generic failure** with no stack trace, no database message and no internal detail, and the global handler releases resources. **No degraded read, cached answer or stale-while-revalidate path is invented** | RESILIENCY-10 · SECURITY-15 · NFR-07 · `component-methods.md` §1.1, §1.2 |
| **Failure recovery** | **No objective.** D-P1-26 records no RTO, no RPO, best-effort recovery, a single PostgreSQL via Docker Compose and no HA, multi-region or automated failover. RESILIENCY-13's **restore runbook and failback from backup** are **Applicable** with **no target**. Rollback is **manual by design** | D-P1-26 · D-P1-29 · RESILIENCY-13 · `aidlc-state.md` *Rollback Procedure (D-P1-29, D-P1-35)* |
| **Health checks** | **Two probes, no path fixed.** RESILIENCY-06 is **Applicable**: a **shallow** probe on `api/` confirming the process is running, and a **deep** probe verifying PostgreSQL connectivity. **Load-balancer integration is N/A** — no load balancer, API gateway or CDN exists. **Synthetic monitoring is N/A** — no public-facing endpoint exists. **No health-endpoint path is fixed by any approved source** | RESILIENCY-06 · SECURITY-02 · D-P1-31 · `nfr-requirements.md` §4, §10 |
| **Resiliency testing** | **Referenced, not re-asked.** Q33 → **D-P1-34** fixes a limited set of project-appropriate scenarios as design-time guidance. No production DR schedule, chaos infrastructure, automated failover, recovery guarantee or Operations-phase commitment. Scenarios not executable locally must be **documented as not applicable or not executable** | D-P1-34 · D-P1-04 · RESILIENCY-14 · `requirement-verification-questions.md` Q33 |
| **Incident response** | **Referenced, not re-asked.** Q32 → **D-P1-33** fixes a lightweight incident response and COE process for **project and demo issues only**, seven stages in order. Per **D-P1-35** it lives **in `aidlc-state.md` only** — no separate document, no additional folder, no unapproved deliverable | D-P1-33 · D-P1-35 · RESILIENCY-15 · `aidlc-state.md` *Incident Response And Correction Of Errors (COE) Process* |

---

## 3. Scalability Patterns

| Pattern | Position | Source |
|---|---|---|
| **Scaling mechanism** | **None, and the approved topology has no mechanism to carry one.** D-P1-31 fixes **one instance of each Compose service** with no cluster, no scheduler and no service discovery. RESILIENCY-09 is **Guidance** — *"the practical expression is container resource limits and documented upstream limits"*. **No auto-scaling is configured, because there is no cluster.** No replica count, no load balancer, no rolling update | D-P1-31 · RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 |
| **Load boundaries** | **~120 employees and 8 managers.** No growth pattern, scaling trigger or capacity plan is defined by any approved source. **No sharding, partitioning or read-replica strategy is specified or implied** | D-P1-23 · `requirements.md` §6.3 · `unit-of-work.md` §3.1 · `component-methods.md` §15 |
| **Scaling limits** | **The obligation is recorded; the numbers are open.** RESILIENCY-09 requires minimum and maximum capacity limits and service-quota awareness with an 80% alarm threshold. **No container memory or CPU limit and no upstream quota is fixed by any approved source** | RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 |
| **Result-size bound** | **Paging, structurally.** Every list response is `PagedResult<T>` — `{ items, page, pageSize, total }` — and the balance read inside T-2 is preceded by an explicit `SELECT … FOR UPDATE` row lock. **The default `pageSize` and its maximum are not fixed by any approved source** | SRS §2.1 · FR-12 · `services.md` §5.2 · `nfr-requirements.md` §3 |
| **Connection ceiling** | **Not fixed — an open parameter.** The approved sources specify the connection **posture** — the `api` container reaches the database over the Compose network **by service name**, and the database port is **never open to `0.0.0.0/0`** — but no pool size, statement timeout or connection ceiling is stated | SRS §1.1 · SECURITY-07 · D-P1-31 · `nfr-requirements.md` §2, §10 |

---

## 4. Performance Patterns

| Pattern | Position | Source |
|---|---|---|
| **Optimization strategy** | **None beyond what the approved design already fixes.** Lists are **paged** and the balance read inside T-2 takes an explicit row lock. **No cache, no materialised view, no read replica and no query-plan directive is specified by any approved source** | SRS §2.1 · `services.md` §5.2 · `nfr-requirements.md` §3 |
| **Latency target** | **None.** D-P1-23 records that **no response-time, page-load, throughput or concurrent-user target is defined**. Quality is assessed against the functional requirements and the mentor-mandated thresholds — **API 80%, web 65%**; complexity **≤ 15**; under **5%** duplication. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 · NFR-17, NFR-19 |
| **Throughput target** | **None defined.** Same source and same prohibition | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **Isolation level** | **An open parameter; the row lock is the approved mechanism.** The mechanism the approved T-2 order fixes is the explicit `SELECT … FOR UPDATE` row lock, **not** the isolation level | SRS §1.2 reason 1 · `services.md` §5.2 · `nfr-requirements.md` §3, §10 |
| **Index strategy** | **No approved source names an index.** SRS §1.2 reason 5 records that PostgreSQL's indexed `LIMIT`/`OFFSET` with `ORDER BY` and `WHERE` is the direct implementation of the paged-list requirement; **no index, no full-text configuration and no search index is named**. Carried from U-6 | SRS §1.2 reason 5 · FR-12 · `u-6-…-nfr-requirements.md` §3, §10 |

---

## 5. Security Patterns

| Pattern | Position | Source |
|---|---|---|
| **Implementation approach** | **Allocation, not invention.** The unit carries **SECURITY-01**, **SECURITY-03**, **SECURITY-07**, **SECURITY-09**, **SECURITY-10**, **SECURITY-12 in part**, **SECURITY-14** and **SECURITY-15** | `nfr-requirements.md` §5, §11.1 · `aidlc-state.md` SECURITY-01…15 |
| **Encryption** | **Both halves bind here, because the unit owns the PostgreSQL store.** Encryption in transit **must use TLS**; SECURITY-01 also requires **encryption at rest** — no storage resource without an encryption configuration block, and no unencrypted connection string | SECURITY-01 · SRS §1.4 · `aidlc-state.md` SECURITY-01 |
| **Structured logging and correlation** | **Structured, correlated, and secret-free.** Logs carry **timestamp, correlation ID, level and message**; they **never** hold passwords, tokens or personal data. SECURITY-03 requires output to a **centralized log service**; SECURITY-14 requires **append-only or tamper-evident storage**, **90 days minimum retention**, and alerting for repeated authentication failures, privilege escalation and authorization failures. **No approved source fixes a retention period, a log destination or an alert channel** | NFR-09 · SECURITY-03, SECURITY-14 · SRS §2.1 · `nfr-requirements.md` §5.4, §10 |
| **Distributed tracing** | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded as **N/A — the architecture is not multi-service**. The `api/` container is one service | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| **Error boundary — fail closed** | **One global handler, fail closed.** C-15 answers a typed domain error with its fixed status, the validation pipe's **422**, and a **generic failure** carrying `{ code, message, field? }` with **no stack trace, no database message and no internal detail**. The global handler **releases resources**. **The generic failure's literal status code is a recorded derivation, not an approved mapping** | NFR-07 · SECURITY-09, SECURITY-15 · `component-methods.md` §1.1, §1.2 · SRS §2.1 · `u-1-…-functional-design/business-rules.md` §3.3 |
| **Credential storage** | **Adaptive hashing, breached-password check, environment-sourced initial passwords.** Passwords stored **only as secure hashes, never in plain text**, minimum length **8**; initial passwords read from **local environment configuration**, never committed and never exposed in the README; `.env.example` committed with every setting and `.env` never. **The hashing algorithm and its work factor are not fixed by any approved source** | D-P1-19 · SRS §1.4, §3.1 · SECURITY-12 · NFR-05, NFR-10 · `nfr-requirements.md` §5.2, §10 |
| **Network posture** | **Deny by default, narrowly opened.** Docker Compose service ports opened **narrowly**; **no `0.0.0.0/0` on the database**; the `api` container reaches `db` **by service name** over the Compose network. No private-subnet or NAT-gateway clause applies — there is no cloud network | SECURITY-07 · D-P1-31 · SRS §1.1 · `nfr-requirements.md` §5.3 |
| **Supply chain** | **Pinned, scanned, inventoried.** Exact versions or lock files; the **lock file committed**; packages with **no known high or critical security holes**; **no unused dependencies**; official or verified registries only; an **SBOM for production deployments**; **no `latest` tags** in production Dockerfiles or CI configurations. **The dependency vulnerability scanner and the SBOM tool are not named by any approved source** | NFR-22 · SECURITY-10 · `nfr-requirements.md` §5.6, §10 |
| **Threat model** | **Two named misuse scenarios, both owned by U-3** — credential stuffing against sign-in, countered by rate limiting and by the identical 401 for a bad credential and for an inactive account; and cross-tenant record enumeration, countered by the 404-not-403 rule. **This unit's contribution is the store**: the credentials it holds, the TLS it requires, and the error boundary that never leaks a database message | SECURITY-11 · SRS §2.1, §2.2 · `component-methods.md` §3 · `u-3-…-nfr-requirements.md` §5.5 |
| **Compliance constraints** | **No external compliance regime is named.** The binding constraints are the mentor's own rules — no secrets committed, old commits scanned too, `.dockerignore` beside each Dockerfile covering `.git` and `.env`, every line read before commit, no AI tool as co-author — plus SECURITY-10's SBOM and scanner obligations | NFR-05, NFR-10, NFR-22, NFR-29 · SECURITY-10 · `nfr-requirements.md` §5.2, §5.6, §8 |
| **Integrity verification** | **SECURITY-13 is not this unit's** — the request record's decision fields are U-5's, fully scoped by D-P1-24. This unit's integrity surface is the store's own constraints: foreign keys, unique constraints and `NOT NULL` enforced by PostgreSQL rather than only by the application | D-P1-24 · SRS §1.2 reason 2 · `nfr-requirements.md` §11.1 |

---

## 6. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **The connection-pool size, statement timeout or connection ceiling** | RESILIENCY-10 requires the timeout; no approved value exists |
| **The backup schedule, retention period and validation cadence** | RESILIENCY-12 requires the practice; no approved source fixes the numbers |
| **The log destination, retention period and alert channel** | SECURITY-03 and SECURITY-14 require the practice; no approved source fixes the values |
| **The health-endpoint path** | RESILIENCY-06 requires the endpoint; no approved source fixes the path |
| **The generic failure's literal status code** | A recorded derivation, not an approved mapping |
| **The hashing algorithm and its work factor** | SECURITY-12 requires only that it be adaptive; no approved value |
| **The transaction isolation level** | The row lock, not the isolation level, is the approved mechanism |
| **The dependency vulnerability scanner and the SBOM tool** | SECURITY-10 requires both; no approved source names either |
| **A circuit breaker, a cache, a queue or a session store** | No approved source specifies any of them |
| **A retry, backoff or reconnection policy** | D-P1-34 fixes the scenarios, not the mechanism |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one |
| **A secrets-manager product** | SECURITY-12 requires the discipline; no approved source names a product |
| **The index strategy** | SRS §1.2 reason 5 names the paged-list implementation; no approved source names an index |
| **The migration files and their application** | Creation and application remain under the user's control |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| **The test-runner choice** | Construction-stage implementation detail |
| **The §18 accessor-count figure (21 vs the 24 rows §15 lists)** | A correction to an approved Gate H artefact is **the user's decision** |

---

## 7. Extension compliance

### 7.1 Security Compliance

| Rule | Status at this unit |
|---|---|
| **SECURITY-01** Encryption at rest and in transit | **Applicable — pattern allocated in §5** |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| **SECURITY-03** Application-level logging | **Applicable — pattern allocated in §5** |
| SECURITY-04 HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| SECURITY-05 Input validation | **Not this unit's** — U-4 owns the 422 contract |
| SECURITY-06 Least-privilege access policies | **Not this unit's** — U-3's role boundary |
| **SECURITY-07** Restrictive network configuration | **Applicable — pattern allocated in §5** |
| SECURITY-08 Application-level access control | **Not this unit's** — the guards are U-3's |
| **SECURITY-09** Security hardening and misconfiguration prevention | **Applicable — pattern allocated in §5** |
| **SECURITY-10** Software supply chain security | **Applicable — pattern allocated in §5** |
| SECURITY-11 Secure design principles | **Not this unit's** — the sign-in boundary is U-3's |
| **SECURITY-12** Authentication and credential management | **Applicable in part** — the storage half binds here; the policy half is U-3's |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — the decision fields are U-5's (D-P1-24) |
| **SECURITY-14** Alerting and monitoring | **Applicable — pattern allocated in §5** |
| **SECURITY-15** Exception handling and fail-safe defaults | **Applicable — pattern allocated in §5** |

**No security rule is non-compliant at this unit.**

### 7.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| **RESILIENCY-06** Health checks | **Applicable — pattern allocated in §2** |
| **RESILIENCY-10** Dependency isolation and circuit breaking | **Applicable — patterns allocated in §2** |
| **RESILIENCY-12** Data backup and replication | **Applicable — practice required, schedule open** |
| **RESILIENCY-13** Failover and recovery procedures | **Applicable — restore runbook and failback, no target** |
| RESILIENCY-02, -03, -04, -09, -11, -14, -15 | **Guidance** — answered by Q26–Q33, steering design only, no certified target |
| RESILIENCY-08 Multi-zone and multi-region topology | **N/A** — no cloud region, cluster or production environment (D-P1-32) |
| RESILIENCY-01, -05, -07 | **Applicable** — project-level; no unit-specific surface at this unit |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 7.3 PBT Compliance

**NFR Design is not a PBT stage.** Per `property-based-testing.md`, the PBT obligations bind at Functional Design (PBT-01), NFR Requirements (PBT-09), Code Generation (PBT-01…PBT-10) and Build and Test (PBT-08).

| Rule | Status at this unit |
|---|---|
| **PBT-09** Framework selection | **Compliant — referenced, not re-decided.** `fast-check` was selected and recorded in this unit's `tech-stack-decisions.md` at NFR Requirements. **This stage does not re-open the selection** |
| PBT-01, -02, -03, -04, -05, -06, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See U-2's `nfr-requirements.md` §8.1.

---

**End of `nfr-design-patterns.md` for U-1.**
