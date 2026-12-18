# Infrastructure Design — U-6 HR Records

**Stage:** Construction — Infrastructure Design
**Unit:** U-6 HR Records
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-6-hr-records-infrastructure-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-6-hr-records/infrastructure-design/deployment-architecture.md`
**Owns:** **C-7** HR Records · **S-6** `HrService` — **C-7 only**; C-5 and S-4 are in U-4
**Transactions:** *(none)* — a query service, reads only · **Depends on:** U-1, U-2, U-3

> This document **maps the approved logical components to infrastructure**. It creates **no requirement, no decision and no target**. Every position below is read from an approved artefact, a closed decision or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an **open parameter** rather than filled — and where the workflow's own examples — queues, caches, circuit breakers, registries, clusters — have no approved source at this unit, that is stated with its reason rather than filled.
>
> **The governing workflow** is `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/infrastructure-design.md`. Its **seven MANDATORY categories** are the section order below, from §2 to §8.

---

## 1. What this document is

Infrastructure Design's Step 1 asks for the **logical components needing infrastructure**. At this unit the approved NFR Design answer is **none of its own** — and that is a recorded design fact rather than an omission.

| | |
|---|---|
| **What NFR Design named at this unit** | **None of its own.** `u-6-…-nfr-design/logical-components.md` §1 records that the unit names **no logical component** |
| **Why the absence is a design fact** | The unit's structural choice is **read-only**, and **read-only is a code-level property, not an infrastructure component**. The security mechanism the approved design names is read-only **by construction** — the unit holds **no write accessor at all** |
| **The absence that fixes the shape** | There is **no `HrService.approve` and no `HrService.reject`**. D-P1-39 grants HR no approval authority, PRD §3 authorises exactly three roles, and **QA-208 proves the HR officer has no write route** |
| **What the unit does map to** | **One container — `api`.** C-7 and S-6 are `api/` code, compiled into the same image as every other unit. The unit introduces **no pool, no queue, no cache, no breaker, no probe and no sink of its own** |
| **The pool its query runs through** | **U-1's connection pool** — the only pool in the system. This unit reaches the database only through **U-1's repositories** |
| **What is fixed** | **The three-container topology, and no fourth** (D-P1-31) · **PostgreSQL, reached through U-1** (D-P1-01) · **the query-driven filter model** — `employeeId?`, `status?`, `year?`, `leaveTypeId?` · **paging as the structural bound** on the largest read scope in the system |
| **What is open** | **The default `pageSize` and its maximum** · **the sort fields and default order** · **the index strategy** — none is fixed by any approved source, and none is invented here |
| **The execution-plan rationale it executes** | `execution-plan.md` records Infrastructure Design as **EXECUTE** — *"there is real infrastructure to design even though it is a local Compose topology: the three-container Compose file, the migration strategy, the PostgreSQL volume and backup/restore design (RESILIENCY-12, RESILIENCY-13), the narrow port exposure (SECURITY-07), the health checks (RESILIENCY-06), and the CI/CD validation pipeline (D-P1-28, D-P1-30)."* At this unit that rationale resolves to **two positions**: the unit **runs inside the `api` container** and **introduces no infrastructure of its own** |

**The eight resiliency decision points are closed.** `requirement-verification-questions.md` records *"all eight resiliency decision points are closed."* Q26–Q33 became **D-P1-26 … D-P1-34**. **This stage references them. It does not re-ask them.**

**Sources.** `u-6-…-nfr-design/logical-components.md` §1–§4 · `u-6-…-nfr-design/nfr-design-patterns.md` §1–§7 · `u-6-…-nfr-requirements/nfr-requirements.md` §1–§11 · `u-6-…-nfr-requirements/tech-stack-decisions.md` §1–§6 · `u-6-…-functional-design/business-logic-model.md` · `business-rules.md` · `domain-entities.md` · `srs.md` §1.1–§1.4, §2.1, §2.5, §7.1–§7.4 · `component-dependency.md` §2, §6.1, §10, §11 · `unit-of-work.md` §3.6, §5.3, §5.5, §6.3.6 · `aidlc-state.md` SECURITY-01…15, RESILIENCY-01…15, PBT-01…10, the Rollback Procedure, the Incident Response and COE Process, Open Items 25–29.

---

## 2. Deployment Environment

| Aspect | Position | Source |
|---|---|---|
| **Deployment target** | **Docker Compose, for the local demo environment only.** The frontend, backend API and PostgreSQL each run in a **separate container**, orchestrated by Docker Compose. **Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope** | D-P1-31 · D-P1-01 · SRS §1.1, §7.1 |
| **Cloud provider** | **None — and none may be named.** The workflow's Step 2 says *"Focus on mapping to actual services (AWS, Azure, GCP, on-premise)"*, and **no approved source names AWS, Azure or GCP**. The environment is **on-premise in the literal sense — a developer machine running Compose**. No cloud service is named here, and none is invented | D-P1-31 · D-P1-32 · RESILIENCY-08 · `aidlc-state.md` RESILIENCY-08 |
| **Regional or multi-zone topology** | **N/A project-wide.** RESILIENCY-08 is **N/A** — no cloud region, cluster or production environment exists. The multi-zone baseline applies *to production*; the local Compose topology provides the equivalent static-stability property | RESILIENCY-08 · D-P1-25, D-P1-26, D-P1-31, D-P1-32 |
| **Environments** | **One — the local demo environment.** No staging, no production and no preview environment is named by any approved source. D-P1-28's pipeline is **validation only** and deploys nowhere | D-P1-31 · D-P1-28 · D-P1-25 |
| **Where this unit deploys** | **Inside the `api` container.** C-7 and S-6 are `api/` code compiled into the same image as every other unit. The unit adds **no Dockerfile, no compose service, no process and no environment of its own** | D-P1-31 · `component-dependency.md` §10 · `unit-of-work.md` §5.3 · `components.md` §3 |
| **Environment configuration** | **The unit reads none.** It handles **no credential and no configuration value** — it reads records through U-1's repositories and computes nothing except by delegating to `BalanceEngine.remaining`. The discipline — **`.env.example` committed with every setting; `.env`, a password, a key or a token never committed** — binds at U-1 and U-3 | SECURITY-12 · NFR-05 · D-P1-19 · `nfr-requirements.md` §11.1 · `tech-stack-decisions.md` §1 |
| **Start command** | **`docker compose up`, and the Dockerfile and compose file must build.** One command starts the whole stack; this unit starts with it, inside `api` | NFR-04 · SRS §7.1 · mentor Build line 4 |
| **Production readiness** | **Not claimed.** Completion is an acceptance state, not an operational state | D-P1-25 · SRS §7.4 |
| **Change management** | **Exempt — N/A.** No CAB, no change gate; the rationale is documented | D-P1-27 · SRS §7.4 |

---

## 3. Compute Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Containers** | **Exactly three — `web`, `api` and PostgreSQL — and no fourth.** The `api` container runs the NestJS application, the `domain/` package, the six repositories and the in-process renderer. **`e2e/` is not a container.** **This unit runs in `api`** | D-P1-31 · D-P1-01 · `component-dependency.md` §10, §11 constraint 9 |
| **Instances** | **One of each.** D-P1-31 fixes the multi-container style and records one instance of each service. No replica count, no horizontal scale-out | D-P1-31 · RESILIENCY-09 |
| **Processes, workers, threads** | **None added.** No approved source specifies a worker, a thread pool or a background process anywhere in the system. The unit's three methods run on the request's own thread | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §3 |
| **Auto-scaling** | **None — and the absence is a recorded position, not a gap.** RESILIENCY-09: *"No auto-scaling is configured, because there is no cluster and one instance of each service."* **RESILIENCY-09 is Guidance**, answered by Q30 → D-P1-31 | RESILIENCY-09 · D-P1-31 · `aidlc-state.md` RESILIENCY-09 |
| **Resource limits** | **The obligation is fixed; the values are not.** RESILIENCY-09's practical expression is **container resource limits** — a CPU and memory ceiling per container. **No approved source fixes a CPU or memory value**, and **no per-unit limit exists**: a unit is an **ownership boundary, not a runtime boundary**, and U-4, U-5, U-6 and U-7 share the `api` process. **Open parameter** | RESILIENCY-09 · `unit-of-work.md` §5.5 · `nfr-requirements.md` §2, §10 |
| **Sizing or capacity target** | **None.** D-P1-23 records that **no performance target is defined** — no response-time, page-load, throughput or concurrent-user target. The scope of roughly **120 employees and 8 managers** is a **scope statement, not a capacity target** | D-P1-23 · `requirements.md` §6 · `aidlc-state.md` Open Item 8 |
| **The bound on one read** | **Paging, structurally — and the numbers are open.** Every list answer is `PagedResult<T>` — `{ items, page, pageSize, total }`. **The default `pageSize` and its maximum are not fixed by any approved source**, and none is invented | SRS §2.1, §2.5 · FR-12 · `component-methods.md` §8 · `nfr-requirements.md` §2, §10 |
| **Base image and runtime version** | **The obligation is fixed; the tag is not.** SECURITY-09 requires current, supported runtime and framework versions; SECURITY-10 requires **pinned tool versions and verified base images — no `latest` tags**. **No approved source names a base image or a version**, so the image and its tag are an **open parameter**. This unit names none of its own — it shares `api`'s | SECURITY-09, SECURITY-10 · `nfr-requirements.md` §5, §10 |
| **Container registry** | **None.** D-P1-31 places **container registries out of scope**. Images are built locally by Compose from the project's own Dockerfiles | D-P1-31 |
| **Test runtime** | **A test runner, and nothing else.** The runner choice — Jest or Vitest — is a **Construction-stage implementation detail**; the PBT framework is **`fast-check`**. **This unit has no PBT surface of its own**: it computes nothing except by delegating to `BalanceEngine.remaining`, whose property surface is U-2's | `tech-stack-decisions.md` §5.5, §6 · NFR-15 · PBT-09 |

---

## 4. Storage Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **The database this unit reads** | **PostgreSQL**, reached **only through U-1's repositories**: `LeaveRequestRepository.listAll` and `findById`, `LeaveBalanceRepository.listAll`, and `LeaveRequestYearSplitRepository.listByRequest`. **Exactly these four accessors** — `services.md` §4.6's `Reads` row for S-6 names them, and its `Calls` row names exactly one, `BalanceEngine.remaining` | D-P1-01 · SRS §1.1, §1.2, §7.1 · `services.md` §4.6 · `domain-entities.md` §6 |
| **Connection** | **None of its own.** The **connection pool is U-1's** and is the only pool in the system. **The `api` container is the only one that opens a database connection**; this unit reaches the store only through U-1's repositories | `u-1-…-nfr-design/logical-components.md` §1 · `component-dependency.md` §11 constraint 4 · SRS §1.1 |
| **What the unit persists** | **Nothing.** It holds **no state of its own**: it observes values it cannot move. **U-6 calls no write accessor** — `LeaveBalanceRepository.incrementUsedDays` is called from exactly one place in the system, S-5's `approve`, and this unit is not it. **INV-8 is observed, never written** | `services.md:248` · `unit-of-work.md` §3.6 · INV-8 · `domain-entities.md` §6 |
| **Transactions** | **None — and none may be opened here.** `services.md` §4.6's **Transaction** row for S-6 is **None**. There are exactly **three** transaction boundaries in the system — T-1, T-2 and T-3 — and **none of them is here** | `services.md` §4.6, §5 · `component-dependency.md` §11 constraint 10 · `business-rules.md` §2 |
| **Schema** | **Migrations, with invented seed data loaded so the app can be tried at once.** The **migration runner is U-1's** component; this unit neither creates nor applies a migration | NFR-03 · SRS §1.1, §7.1 · `u-1-…-nfr-design/logical-components.md` §1 |
| **Volume** | **The persistence requirement is U-1's; this unit has no volume of its own.** A container holding the only copy of the data must persist it beyond the container's life. **No approved source names a volume, a mount path or a driver** — open parameters at U-1 | NFR-03 · D-P1-29 · RESILIENCY-12, RESILIENCY-13 · `nfr-design/logical-components.md` §3 |
| **Backup and restore** | **Not this unit's surface.** RESILIENCY-12 and RESILIENCY-13 bind at **U-1's store**; the unit holds no data of its own, so there is nothing of its own to back up and nothing to restore. **No schedule, retention period or validation cadence is fixed by any approved source** | RESILIENCY-12, RESILIENCY-13 · D-P1-26, D-P1-32 · `nfr-design/logical-components.md` §3 |
| **RPO / data-loss window** | **None defined.** D-P1-26 records **no RTO, no RPO, no guaranteed recovery objective, best-effort recovery**. RESILIENCY-12's *"according to the defined RPO"* therefore has **no defined RPO to be according to**, and that absence is recorded rather than filled | D-P1-26 · RESILIENCY-02, RESILIENCY-12 · `aidlc-state.md` Open Item 9 |
| **Encryption at rest** | **The obligation binds at the store, which is U-1's.** SECURITY-01 requires that **no storage resource is defined without an encryption configuration block**. **No approved source names a key service, a customer-managed key or a volume-encryption mechanism**, and none is invented | SECURITY-01 · SRS §1.4 · `nfr-design/logical-components.md` §3 |
| **Encryption in transit** | **The obligation binds at the connection, which is U-1's.** SRS §1.4 fixes that **connections must use TLS**, and SECURITY-01 requires **TLS 1.2+** and that **no database connection string uses an unencrypted protocol**. This unit moves no data of its own | SECURITY-01 · SRS §1.4 · `nfr-design/logical-components.md` §3 |
| **Object storage / file store / document store** | **None.** D-P1-15 fixes that **no PDF is stored**, and the HR officer's access does not extend to employees' letters — a letter requested as `HR_OFFICER` answers **404**, delivered by **U-7's** `LettersService.getLetter`. **U-6 holds no letter component and no store** | D-P1-15 · SR-16 · BR-16 · SRS §2.3, §2.5 · `unit-of-work.md` §6.3.6 row 3 |
| **Cache** | **None.** No approved source specifies a cache at any layer — no Redis, no in-memory cache, no HTTP cache directive. **The unit reads live, paged results**, and no cached, degraded or stale-while-revalidate answer is invented — a read surface with no state of its own has nothing stale to serve | `nfr-design/logical-components.md` §3 · `nfr-design-patterns.md` §2, §4 · SRS §1.2 reason 5 |
| **Search index / full-text configuration** | **None — and its absence is an unresolved approved-source conflict.** E-06-S10's AC-1 and QA-228/QA-229 require a search surface, but the approved query carries **no name field** and `components.md` §7.1 SR-20 records that **no separate search surface was added**. **No search index is named by any approved source, and none is invented** — Open Item 27 item 5 | E-06-S10 · QA-228, QA-229 · `components.md` §7.1 SR-20 · `nfr-requirements.md` §8.1, §10 |
| **Index strategy** | **An open parameter originating at this unit.** SRS §1.2 reason 5 records that PostgreSQL's indexed `LIMIT`/`OFFSET` with `ORDER BY` and `WHERE` is the direct implementation of the paged-list requirement; **no approved source names an index**, and none is invented. The parameter is carried into U-1 | SRS §1.2 reason 5 · FR-12 · `nfr-requirements.md` §3, §10 · `aidlc-state.md` Open Item 28 item 10 |

---

## 5. Messaging Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Message broker, queue or event bus** | **None.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system, and a **read-only query service has nothing to enqueue**. The system is **synchronous request-response end to end** | SRS §2.1–§2.5 · `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §3 |
| **Event stream, webhook or server-initiated push** | **None.** **The API never calls `web/`.** There is no callback, no webhook, no event stream and no server-initiated push | `component-dependency.md` §6.1, §10, §11 · `nfr-design-patterns.md` §6 |
| **Background worker or scheduled job** | **None.** No approved source specifies one, and this unit has nothing to schedule — all three of its endpoints answer on the request's own thread | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §3 |
| **Dead-letter queue or retry queue** | **None — there is no queue to dead-letter into.** No retry, backoff or reconnection policy is specified by any approved source; D-P1-34 fixes the **scenarios**, not the mechanism, and the reconnection mechanism is an open parameter carried from U-1 | D-P1-34 · RESILIENCY-10 · `nfr-design-patterns.md` §2 |
| **What the unit does instead** | **One in-process call path.** Controller → service → U-1's repository → the pool. Beyond the repositories the unit makes exactly one domain call, **`BalanceEngine.remaining`**, in-process | `component-dependency.md` §6.2 · `services.md` §4.6 · `business-logic-model.md` §3.2 |

---

## 6. Networking Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Topology** | **One Docker Compose network.** The `api` container reaches PostgreSQL **by service name** over the Compose network; `web` reaches `api` the same way. **No approved source names the network or fixes a subnet** | SRS §1.1 · D-P1-31 · `component-dependency.md` §10 |
| **Published ports** | **`web`'s port for the local demo, and `api`'s port for `web/` and for `e2e/`.** The **PostgreSQL port is published only if the local demo needs it — never open to `0.0.0.0/0`**. **No port number is named by any approved source** | SRS §1.1 · SECURITY-07 · D-P1-31 · `component-dependency.md` §10, §11 constraint 5 |
| **What this unit publishes** | **Nothing.** It adds no listener of its own; its three routes are served on `api`'s existing port | SECURITY-07 · `component-dependency.md` §10 |
| **Inbound `0.0.0.0/0`** | **None on the database.** SECURITY-07 requires deny-by-default and forbids an inbound `0.0.0.0/0` rule except for public-facing load balancers on 80/443 — and **no load balancer exists**, so that exception has no surface here | SECURITY-07 · `component-dependency.md` §11 constraint 5 · `aidlc-state.md` SECURITY-02 |
| **Load balancer, API gateway or CDN** | **None — and SECURITY-02 is N/A project-wide.** No load balancer, API gateway or CDN exists in this project, so the access-logging obligation on network intermediaries has no surface | SECURITY-02 · `aidlc-state.md` SECURITY-02 · `nfr-design/logical-components.md` §3 |
| **Firewall, security group or network ACL** | **No cloud firewall exists, and none is invented.** SECURITY-07's verification items name security groups, network ACLs, route tables, private subnets and NAT gateways — **all cloud constructs, and there is no cloud**. The equivalent posture is the Compose port-exposure discipline | SECURITY-07 · D-P1-31, D-P1-32 · `component-dependency.md` §10 |
| **TLS termination** | **No termination point exists.** There is no load balancer and no gateway to terminate TLS at. SECURITY-01's TLS obligation applies to **the database connection**, which is U-1's; the browser-to-`web` path's transport is a **deployment value with no approved value** | SECURITY-01 · SECURITY-02 · SRS §1.4 · `nfr-design-patterns.md` §5 |
| **CORS** | **Closed — the web container's origin only, never `SameSite=None`, never `*` on an authenticated endpoint.** The policy is fixed; **the literal origin is a deployment value with no approved value**. This unit declares no origin of its own | SECURITY-08 · `component-dependency.md` §11 constraint 6 · `nfr-design-patterns.md` §5 |
| **Database credential in `web/`** | **None.** The `web` container holds no connection string, driver or credential, so there are none to leak. **The `api` container is the only one that opens a database connection**, and this unit's reads travel through it | SECURITY-07 · `component-dependency.md` §11 constraints 3, 4 |
| **What authorises this unit's routes** | **Nothing at the network boundary — the role guard, inside `api`.** The guard is **U-3's**: it authenticates first (**401**), then checks the role (**403**); a route with no declared role is refused — **deny by default**. The required role is **`HR_OFFICER`** on all three endpoints, and the check is **server-side**, never in the client | SECURITY-06, SECURITY-08 · `components.md` C-1, C-2 · `component-methods.md` §3 · `business-rules.md` §3.3 |
| **Object-level check** | **Uniformly absent — and that is the approved authorization.** `getAnyRequest` calls **no `IdentityService.assertOwns`**, because **SR-16** grants the HR officer read access to every employee's records, so there is no ownership restriction for this role to enforce. **This is the only unit in the nine whose object-level check is uniformly absent** | SR-16 · SRS §2.5 · `component-methods.md` §8 · `services.md` §4.6 · `business-logic-model.md` §10 |
| **Rate limiting at the edge** | **No edge exists.** The rate limit is **application-level, on the sign-in endpoint**, and it is U-3's. **No approved source fixes a rate, a window or a threshold** | SECURITY-11 · SRS §2.1 · `nfr-requirements.md` §11.1 |

---

## 7. Monitoring Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Logging** | **The sink is U-1's.** SECURITY-03 requires **structured logging routed to a centralized log service** — timestamp, correlation ID, level, message, and **never passwords, tokens or personal data**; SECURITY-14 requires **append-only or tamper-evident storage, a minimum 90-day retention, and alerting**. NFR-09 binds project-wide. **No log line is invented at this unit**, and no personal datum is written to one. **The log destination, the retention period and the alert channel are open parameters at U-1** | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-design/logical-components.md` §3 · `nfr-requirements.md` §11.1 |
| **Metrics** | **The obligation is fixed; the platform is not.** RESILIENCY-05 requires **metrics, structured logs and a dashboard definition** for the three Compose services. **No approved source names an observability platform, a dashboard tool or a metric**, and none is invented. The unit emits no metric of its own | RESILIENCY-05 · `nfr-design/logical-components.md` §3 |
| **Distributed tracing** | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded **N/A — the architecture is not multi-service**. The correlation ID is the substitute, and it is a log field, not a trace | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 · `nfr-design-patterns.md` §5 |
| **Health checks** | **The probes are U-1's.** RESILIENCY-06 is **Applicable**: a **shallow** health endpoint on `api/` confirming the process is running, and a **deep** health check verifying PostgreSQL connectivity. **Load-balancer integration is N/A** (no load balancer) and **synthetic monitoring is N/A** (no public-facing endpoint). The unit has no process of its own to probe. **No health-endpoint path is fixed by any approved source** | RESILIENCY-06 · SECURITY-02 · `u-1-…-nfr-requirements.md` §4, §10 · `nfr-design/logical-components.md` §3 |
| **Resiliency alarms** | **The obligation is fixed; the channel is not.** RESILIENCY-07 requires alarms for **database backup failure and error-rate degradation**, and is **Applicable at project level with no unit-specific surface**. **No alarm channel or threshold is fixed by any approved source** | RESILIENCY-07 · `nfr-requirements.md` §11.2 · `aidlc-state.md` RESILIENCY-07 |
| **Resiliency assessment tooling** | **Not configured, and recorded as a future improvement.** RESILIENCY-07's verification allows *"resiliency assessment tooling is configured **or documented as a future improvement**"*. No approved source names one; the local Compose topology has no cloud-native equivalent | RESILIENCY-07 · D-P1-31, D-P1-32 |
| **Where a failure becomes a response** | **C-15 — one place, in U-1.** A refused read answers through it with **no stack trace, no database message and no internal detail**, and resources are released. **No service chooses a status code**: the boundary and C-15 do | SECURITY-15 · NFR-07 · `components.md` C-15 · `component-methods.md` §1.1, §1.2 · `business-logic-model.md` §8 |
| **Timeouts and retries** | **No surface of its own.** The unit makes no external call beyond the store, reached in-process through U-1. RESILIENCY-10's explicit-timeout obligation binds at **U-1**, where the **pool size, statement timeout and connection ceiling are all open parameters** | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 · `nfr-design-patterns.md` §2 |

---

## 8. Shared Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Does this unit use shared infrastructure?** | **Yes — and it contributes none.** All nine units run inside **three containers that no unit owns exclusively**: `web`, `api` and PostgreSQL. This unit runs inside `api`, compiled into the same image, and reaches the store only through **U-1's** repositories and **U-1's** connection pool | D-P1-31 · `component-dependency.md` §2, §10 · `nfr-design/logical-components.md` §1, §3 |
| **The shared artefact** | **`aidlc-docs/construction/shared-infrastructure.md` — one document for all nine units.** The workflow's Step 6 says *"If shared infrastructure: Create `aidlc-docs/construction/shared-infrastructure.md`"*. The topology, the network, the volume, the pipeline and the resource-isolation position are written once there rather than nine times. **This unit's artefacts do not duplicate it** | `infrastructure-design.md` Step 6 · D-P1-31 |
| **Multi-tenancy** | **None.** The system serves **one company** — Acme Textiles. There is no tenant concept, no tenant identifier and no per-tenant isolation. **SECURITY-06's least-privilege obligation is answered by the role guard, not by a tenant boundary** | `brd.md` · `prd.md` §3 · SRS §3 · SECURITY-06 |
| **Resource isolation** | **Container boundaries, not per-unit quotas.** A unit is an **ownership boundary, not a runtime boundary** — U-2 and U-7 both live in `api/`'s `domain/`, and U-4, U-5, U-6 and U-7 all run in the same `api` process. **No per-unit resource quota, cgroup or namespace is specified by any approved source**, and none is invented | `unit-of-work.md` §5.5 · `component-dependency.md` §2 · D-P1-31 |
| **CI/CD pipeline** | **GitHub Actions, validation only.** It runs on pushes and pull requests and performs **install dependencies → lint checks → automated tests → build the API and Web applications**. It **does** run the Playwright `e2e/` suite, with the workflow providing the required test database and application environment. **No automatic production deployment, no deployment credentials, no production infrastructure** | D-P1-28 · D-P1-30 · SRS §7.1 · `aidlc-state.md` Open Item 10 |
| **This unit in the pipeline** | **Its API tests run in the install → lint → test → build sequence**, and the Playwright suite exercises its three `GET` endpoints through the browser — which is why the workflow must provide the test database and the application environment | D-P1-28 · D-P1-30 · NFR-15 · `nfr-requirements.md` §8 |
| **Pipeline database service** | **Required, and it is a CI service container, not a fourth application container.** D-P1-30 says the Playwright suite runs in CI and that the workflow must provide the test database and the application environment. **The three-container topology is unchanged** | D-P1-30 · D-P1-31 · `u-9-…-nfr-design/logical-components.md` §3 |
| **Fixture store or test-data service** | **None.** D-P1-30's obligation is to **provide the environment**, not to introduce a fixture store, a snapshot mechanism or a test-data service. **No approved source specifies any of them** | D-P1-28 · D-P1-30 · `u-9-…-nfr-design/logical-components.md` §3 |
| **Does the pipeline deploy?** | **No.** D-P1-28 fixes the pipeline as **limited to validation of the project code**. There is no deployment step, no environment secret and no production infrastructure | D-P1-28 · D-P1-25, D-P1-31 |
| **Dependency scanner and SBOM** | **The obligation is fixed; the tool is not.** SECURITY-10 requires **a dependency vulnerability scanner** and **an SBOM for production deployments**. **No approved source names either**, and the SBOM clause's *"for production deployments"* has no production deployment here | SECURITY-10 · NFR-22 · `nfr-requirements.md` §5.6, §10 · `aidlc-state.md` Open Item 28 item 4 |
| **Secrets manager** | **Not named, and not applicable at this unit.** SECURITY-12 requires the discipline — credentials come from **local environment configuration**, never committed — and **no secrets-manager product is named by any approved source**. The unit handles no credential at all | SECURITY-12 · D-P1-19 · NFR-05 · `nfr-design/logical-components.md` §3 |
| **What this unit contributes to a shared artefact** | **Its own endpoint contracts.** It adds the paths, methods, access rules, status codes and payload schemas for `GET /api/hr/leave-requests`, `GET /api/hr/leave-requests/:id` and `GET /api/hr/balances` to the shared OpenAPI document authored by **U-3** under D-UG-01. **All three are `GET`** — the unit contributes no mutating contract. **The file path is not fixed by any approved decision** | D-UG-01 · NFR-01 · `unit-of-work-dependency.md` §3.3 · `tech-stack-decisions.md` §4 |

---

## 9. The infrastructure this stage does not introduce

**Each row states what the workflow's categories ask about, and why this unit has none.**

| Component | Introduced? | Why |
|---|---|---|
| **Queue / message broker / background worker** | **No** | No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system, and a **read-only query service has nothing to enqueue** | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §3 · `nfr-requirements.md` §2 |
| **Cache** | **No** | No approved source specifies a cache at any layer. The unit reads **live, paged results**; no cached, degraded or stale answer is invented | SRS §1.2 reason 5 · `nfr-design/logical-components.md` §3 · `nfr-design-patterns.md` §2, §4 |
| **Circuit breaker** | **No — not as a component** | RESILIENCY-10's clause is a **SHOULD** for critical external dependencies, and the unit's only external dependency is PostgreSQL, reached **in-process through U-1**. **No approved source specifies a circuit breaker** | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| **Bulkhead** | **No — not as a separate component** | The **connection pool is U-1's** and is the only pool in the system; its size is an open parameter. No thread pool, worker pool or per-dependency isolation is specified | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| **Connection pool** | **No** | **U-1's.** This unit reaches the database only through U-1's repositories | `u-1-…-nfr-design/logical-components.md` §1 |
| **Migration runner** | **No** | **U-1's.** This unit neither creates nor applies a migration | NFR-03 · `u-1-…-nfr-design/logical-components.md` §1 |
| **Health probe** | **No** | RESILIENCY-06's shallow and deep probes are **U-1's**; the unit has no process of its own to probe | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §4, §10 |
| **Log sink** | **No** | SECURITY-03's centralized log service and SECURITY-14's append-only retention are **U-1's**. **No log line is invented at this unit**, and no personal datum is written to one | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-requirements.md` §11.1 |
| **Session store / token denylist / refresh-token mechanism** | **No** | No approved source specifies one, and the unit holds **no session state**. There is no session table, no denylist and no refresh-token mechanism anywhere in the system | SRS §2.2 notes, §3.7 · `services.md` §5.4 · `component-dependency.md` §11 constraint 12 |
| **Backup component** | **No** | RESILIENCY-12 binds at **U-1's store**. The unit holds no data of its own | RESILIENCY-12 · `u-1-…-nfr-requirements.md` §11.2 |
| **Secrets manager** | **Not named, and not applicable** | The unit handles **no credential**; the discipline binds at U-1 and U-3, and no secrets-manager product is named by any approved source | SECURITY-12 · D-P1-19 · `nfr-requirements.md` §11.1 |
| **Observability stack** | **No** | RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at **U-1**. No platform, dashboard tool or alarm channel is named | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| **Distributed tracing** | **No — N/A** | RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"*, and the architecture is **not multi-service** | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| **Load balancer / API gateway / CDN** | **No — and SECURITY-02 is N/A project-wide** | No load balancer, API gateway or CDN exists in this project | SECURITY-02 · `aidlc-state.md` SECURITY-02 |
| **Fixture store / test-data service** | **No** | Supplying the environment is **CI's obligation** (D-P1-30), not a component. No fixture store, snapshot mechanism or test-data service is specified by any approved source | D-P1-28 · D-P1-30 · `u-9-…-nfr-design/logical-components.md` §3 |
| **Container registry / cluster / orchestrator** | **No** | D-P1-31 places **container registries, Kubernetes, clusters and production infrastructure out of scope**. Images are built locally by Compose | D-P1-31 |
| **Fourth container** | **No — and none may be introduced** | The topology is exactly **three containers** — `web`, `api` and PostgreSQL. `e2e/` is **not** a container | D-P1-31 · `component-dependency.md` §10, §11 constraint 9 |
| **Search index / full-text configuration** | **No — and its absence is an unresolved approved-source conflict** | E-06-S10's AC-1 and QA-228/QA-229 require a search surface, but the approved query carries **no name field** and `components.md` §7.1 SR-20 records that **no separate search surface was added**. **No search index is named by any approved source, and none is invented** — Open Item 27 item 5 | E-06-S10 · QA-228, QA-229 · `components.md` §7.1 SR-20 · `nfr-requirements.md` §8.1, §10 |
| **Object storage / file store / document store** | **No** | D-P1-15 fixes that **no PDF is stored**; the letter exists only as the response body of the request that asked for it, and **U-6 holds no letter component** | D-P1-15 · SRS §2.3, §2.5 · `unit-of-work.md` §6.3.6 row 3 |

---

## 10. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target** — no response-time, page-load, throughput or concurrent-user figure, and no unsupported SLA | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **A cloud provider, region, zone or cloud service name** | No approved source names AWS, Azure or GCP; D-P1-32 records no regional topology |
| **A base image, a runtime version or an image tag** | SECURITY-09 and SECURITY-10 fix the obligation; no approved source names a value |
| **A CPU or memory limit, or a per-unit quota** | RESILIENCY-09 fixes the obligation; no approved source fixes a value, and a unit is not a runtime boundary |
| **A port number, a subnet or a network name** | No approved source fixes one |
| **The default `pageSize` and its maximum** | No approved value |
| **Which sort fields the HR lists accept, and the default order** | SRS §2.1 requires sortability; no approved source names a field |
| **The index strategy** | SRS §1.2 reason 5 names the paged-list implementation; no approved source names an index |
| **The search parameter, its matching rule and the column it matches** | E-06-S10 and QA-228/QA-229 require a search, but the approved query carries no name field and `components.md` §7.1 SR-20 records that no separate search surface was added — Open Item 27 item 5; **the user's call** |
| **Whether the HR list row carries the employee's identity** | The approved summary shapes carry no employee id, yet SRS §2.5 requires an every-employee list filterable by employee — Open Item 27 item 6 |
| **The story assignment behind QA-231** | E-06-S10's AC-4 is checkpointed against a **manager** endpoint owned by U-5, while the story is assigned to U-6 under the AC-1-surface rule. **The assignment is approved and unchanged** |
| **`DomainError`'s status mapping** | Carried from U-2 — Open Item 27 item 2 |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; no approved decision fixes the path |
| **The connection-pool size, statement timeout and connection ceiling** | U-1's open parameters; this unit introduces no pool of its own |
| **The backup schedule, retention period and validation cadence** | U-1's open parameters; RESILIENCY-12 requires the practice, no approved source fixes the numbers |
| **The log destination, retention period and alert channel** | U-1's open parameters; SECURITY-03 and SECURITY-14 require the practice, no approved source fixes the values |
| **The health-endpoint path** | RESILIENCY-06 requires the endpoint; no approved source fixes the path |
| **A retry, backoff or reconnection policy** | D-P1-34 fixes the scenarios, not the mechanism |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one; the obligations are U-1's |
| **A secrets-manager product** | SECURITY-12 requires the discipline; no approved source names a product |
| **A dependency scanner or SBOM tool** | SECURITY-10 requires them; no approved source names either |
| **A queue, a cache, a circuit breaker, a bulkhead, a session store, a fixture store or a search index** | No approved source specifies any of them |
| **A fourth container, a registry, a cluster or an orchestrator** | D-P1-31 fixes three containers and places registries, clusters and production infrastructure out of scope |
| **Production readiness** | Not claimed — D-P1-25. Completion is an acceptance state, not an operational state |
| **The test-runner choice** | Construction-stage implementation detail |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage maps components to infrastructure; it never creates a rule |

---

## 11. Extension compliance

### 11.1 Security Compliance

| Rule | Status at this unit |
|---|---|
| SECURITY-01 Encryption | **Not this unit's** — U-1's store and U-1's connection. The unit moves no data of its own |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 Application-level logging | **Not this unit's** — U-1's boundary; NFR-09 binds project-wide. **No log line is invented here** |
| SECURITY-04 HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| SECURITY-05 Input validation | **Not this unit's primary surface** — U-4 owns the 422 contract; this unit's inputs are the query parameters |
| **SECURITY-06** Least-privilege access policies | **Applicable — and satisfied structurally.** The unit holds **no write accessor at all**, so read and write are separated by construction. There is no `HrService.approve` and no `HrService.reject` |
| SECURITY-07 Restrictive network configuration | **Not this unit's** — U-1's Compose posture. The database is never published to `0.0.0.0/0`, and this unit publishes no port |
| **SECURITY-08** Application-level access control | **Applicable.** U-3's role guard authenticates first (**401**), then checks the role (**403**); a route with no declared role is refused — **deny by default**. The required role is `HR_OFFICER` on all three endpoints, and the check is server-side |
| SECURITY-09 Security hardening | **N/A at this stage — not a blocking finding.** Every verification criterion names an artifact Infrastructure Design does not produce and is not authorized to produce. **This is N/A at Infrastructure Design only** — `core-workflow.md` lines 45–46 and `security-baseline.md` line 15. **The rule is not compliant and not resolved.** **The obligations remain allocated and unverified** — the design-time half is U-1's error boundary, and no stack trace reaches a response. **The rule's other sub-requirements — no default credentials, minimal installation, directory listing, patch management — remain unaddressed project-wide and are recorded at `shared-infrastructure.md` §13.1**. **Verification is mandatory at Code Generation (Generation) and Build and Test; a failure there is a blocking security finding** |
| SECURITY-10 Software supply chain | **N/A at this stage — not a blocking finding.** Every verification criterion names an artifact Infrastructure Design does not produce and is not authorized to produce: a committed lock file, a CI/CD or build-instruction scanning step, a dependency inventory, a Dockerfile and a CI configuration. **This is N/A at Infrastructure Design only** — `core-workflow.md` lines 45–46 and `security-baseline.md` line 15. **The rule is not compliant and not resolved.** **The obligations remain allocated and unverified:** pinned versions, the lock file committed, no high or critical holes, no unused dependencies, official or verified registries only, no `latest` tags. **No `package.json`, lock file, `Dockerfile` or CI configuration exists**, so no verification criterion can be met and the dependency file is Code Generation's. **No scanner or SBOM tool is named by any approved source**. **Verification is mandatory at Code Generation (Generation) and Build and Test; a failure there is a blocking security finding** |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in boundary; the rate limit is on the sign-in endpoint |
| SECURITY-12 Authentication and credential management | **Not this unit's** — U-3's, with U-1's storage half. The unit handles no credential |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields (D-P1-24). A read surface writes nothing, so it has no integrity surface of its own |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15 answers every failure this unit's reads can produce |

**SECURITY-09 and SECURITY-10 are N/A at Infrastructure Design, and neither is compliant.** Every verification criterion of both rules names an artifact this stage does not produce and is not authorized to produce. Under `core-workflow.md` lines 45–46 a rule not applicable to the current stage is marked N/A and *"(this is not a blocking finding)"*; `security-baseline.md` line 15 says the same of N/A. **This is a stage-applicability determination, not a resolution, not a deferral and not a waiver: both rules' obligations remain allocated and unverified, and neither is marked compliant.** **No other rule is non-compliant at this unit** — SECURITY-06 and SECURITY-08 are carried here, and both are satisfied by positions already fixed by approved sources rather than by anything this stage introduces. **Verification of both rules is mandatory at Code Generation (Generation) and Build and Test, and a failure at either stage is a blocking security finding under `security-baseline.md` §Default Enforcement.**

### 11.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 Critical workload identification | **Not this unit's surface** — the classification is project-level, across `api/`, `web/` and PostgreSQL |
| RESILIENCY-02 Availability and recovery targets | **Guidance** — answered by Q26 → D-P1-26. **No RTO, no RPO, no guaranteed recovery objective, best-effort recovery.** The absence propagates; it is not filled |
| RESILIENCY-03 Change management process | **Guidance** — answered by Q27 → D-P1-27. **Exempt — N/A**; no CAB, no change gate |
| RESILIENCY-04 Automated deployment and rollback | **Guidance** — answered by Q28 → D-P1-28, Q29 → D-P1-29, Q30 → D-P1-31. **Validation-only CI; manual rollback; Compose deployment** |
| RESILIENCY-05 Monitoring and alerting | **Not this unit's** — allocated at U-1. **Distributed tracing is N/A — the architecture is not multi-service** |
| RESILIENCY-06 Health checks | **Not this unit's** — U-1's shallow and deep probes. The unit has no process of its own to probe |
| RESILIENCY-07 Resiliency monitoring | **Applicable at project level with no unit-specific surface.** No alarm channel or threshold is fixed by any approved source |
| RESILIENCY-08 Multi-zone and multi-region topology | **N/A project-wide** — no cloud region, cluster or production environment exists (D-P1-25, D-P1-26, D-P1-31, D-P1-32) |
| RESILIENCY-09 Auto-scaling and capacity management | **Guidance** — answered by Q30 → D-P1-31. **No auto-scaling is configured**; container resource limits are the practical expression and their values are open |
| RESILIENCY-10 Dependency isolation and circuit breaking | **Not this unit's surface** — the unit's only external dependency is PostgreSQL, reached in-process through U-1. The timeout obligation binds at U-1, where the values are open. No circuit breaker and no bulkhead is introduced |
| RESILIENCY-11 DR strategy selection | **Guidance** — driven by the Q26 answer, which selected no target |
| RESILIENCY-12 Data backup and replication | **Not this unit's** — binds at U-1's store. The unit holds no data of its own |
| RESILIENCY-13 Failover and recovery procedures | **Not this unit's** — binds at U-1's store. The unit holds no state to recover |
| RESILIENCY-14 Chaos engineering and DR testing | **Guidance** — answered by Q33 → D-P1-34. A limited set of project-appropriate scenarios as design-time guidance; **no DR schedule, chaos infrastructure, automated failover or recovery guarantee** |
| RESILIENCY-15 Incident response and correction of errors | **Guidance** — answered by Q32 → D-P1-33. A lightweight process for **project and demo issues only**, recorded **in `aidlc-state.md` only** per D-P1-35. **No production on-call, no PagerDuty, no production alerting** |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 11.3 PBT Compliance

**Infrastructure Design is not a PBT stage.** Per `property-based-testing.md` lines 254–260, the PBT obligations bind at Functional Design (PBT-01), NFR Requirements (PBT-09), Code Generation (PBT-01…PBT-10) and Build and Test (PBT-08). Infrastructure Design appears nowhere in that table.

| Rule | Status at this unit |
|---|---|
| **PBT-09** Framework selection | **Compliant — referenced, not re-decided.** `fast-check` was selected and recorded in this unit's `tech-stack-decisions.md` §5. **This stage does not re-open the selection**, and the framework is not an infrastructure component |
| PBT-01, -02, -03, -04, -05, -06, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |
| **This unit's own PBT surface** | **None of its own.** The unit reads; it computes nothing except by delegating to `BalanceEngine.remaining`, whose property surface is **U-2's** |

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See U-2's `nfr-requirements.md` §8.1. **Two property tables exist and disagree, and which is authoritative is not decided** — both are preserved unchanged; see `shared-infrastructure.md` §13.3 and `aidlc-state.md` Open Item 31.

---

**End of `infrastructure-design.md` for U-6.**
