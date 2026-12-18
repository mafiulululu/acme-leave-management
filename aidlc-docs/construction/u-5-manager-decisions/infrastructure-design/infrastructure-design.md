# Infrastructure Design — U-5 Manager Decisions

**Stage:** Construction — Infrastructure Design
**Unit:** U-5 Manager Decisions
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-5-manager-decisions-infrastructure-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-5-manager-decisions/infrastructure-design/deployment-architecture.md`
**Owns:** **C-6** Manager Decisions · **S-5** `ManagerService`
**Transactions:** **T-2** Approval — **rejection is explicitly not a transaction** · **Depends on:** U-1, U-2, U-3

> This document **maps the unit's approved logical components to infrastructure**. It creates no requirement, no decision and no target. Where the workflow's categories — queues, caches, circuit breakers, brokers, observability platforms — have no approved source at this unit, that is recorded as **ABSENT with its cited reason**, never filled. **No infrastructure choice, configuration value, product name, version or numeric target is invented anywhere in this document.**

---

## 1. What this document is

| | |
|---|---|
| **What it maps** | The unit's approved design to the local Compose topology. The unit names **no logical component of its own**, so what is mapped is the **transaction boundary** it owns and the **one write** it owns alone |
| **The logical components this unit maps** | **None of its own.** `nfr-design/logical-components.md` §1 records that the unit's structural choice is **every check inside the transaction**, and the transaction is a **code-level construct, not an infrastructure component** |
| **The concurrency mechanism** | The explicit **`SELECT … FOR UPDATE` row lock taken inside T-2** — a **statement, not a component**. It is acquired through **U-1's connection pool**, and the balance row it locks is written through **U-1's `LeaveBalanceRepository.incrementUsedDays`** |
| **The one write it owns alone** | `LeaveBalanceRepository.incrementUsedDays` — called from **exactly one place in the system**, S-5's `approve`. **U-1 owns the accessor; U-5 owns the call** |
| **Gate F baseline** | 13 stories · 62 acceptance criteria · 62 numbered checkpoints — `unit-of-work-story-map.md` §2, U-5 |
| **Unit boundary conditions** | 14 — `unit-of-work.md` §6.3.5 |
| **Extension rules it carries** | SECURITY-06, -08, -13 · PBT-06, PBT-09 |
| **The deployment target** | **Docker Compose, for the local demo environment only.** **Three containers — `web`, `api` and PostgreSQL — and no fourth.** `e2e/` is **not** a container. This unit runs **inside the `api` container** |
| **The execution-plan rationale it executes** | `execution-plan.md` — *"Per-unit, and there is real infrastructure to design even though it is a local Compose topology: the three-container Compose file, the migration strategy, the PostgreSQL volume and backup/restore design (RESILIENCY-12, RESILIENCY-13), the narrow port exposure (SECURITY-07), the health checks (RESILIENCY-06), and the CI/CD validation pipeline (D-P1-28, D-P1-30)."* |

**The eight resiliency decision points are closed.** `requirement-verification-questions.md` line 1329 records *"all eight resiliency decision points are closed."* Q26–Q33 became **D-P1-26 … D-P1-34**. **This stage references them. It does not re-ask them.**

---

## 2. Deployment Environment

| Aspect | Position | Source |
|---|---|---|
| **Deployment target** | **Docker Compose, for the local demo environment only.** The frontend, backend API and PostgreSQL each run in a **separate container**, orchestrated by Docker Compose. **Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope** | D-P1-31 · D-P1-01 · SRS §1.1, §7.1 |
| **Cloud provider** | **None, and none may be named.** The workflow's Step 2 says *"Focus on mapping to actual services (AWS, Azure, GCP, on-premise)"*, and **no approved source names a cloud provider**. The environment is **on-premise in the literal sense — a developer machine running Compose** | D-P1-31 · D-P1-32 · RESILIENCY-08 |
| **Regional or multi-zone topology** | **N/A project-wide** — RESILIENCY-08. No cloud region, cluster or production environment exists. The multi-zone baseline applies *to production*; the local Compose topology provides the equivalent static-stability property | RESILIENCY-08 · D-P1-32 · D-P1-25, D-P1-26, D-P1-31 |
| **Environments** | **One — the local demo environment.** No staging, production or preview environment is named by any approved source. D-P1-28's pipeline is **validation only** and deploys nowhere | D-P1-31 · D-P1-28 · D-P1-25 |
| **Where this unit deploys** | **Inside the `api` container.** C-6's boundary and S-5's service module live in `api/`; the unit is TypeScript compiled into the `api` image. It has **no Dockerfile, no compose service and no environment of its own** | `unit-of-work.md` §5.3 · `component-dependency.md` §10 · D-P1-31 |
| **Start command** | **`docker compose up`, and the Dockerfile and compose file must build.** One command starts the whole stack, and this unit is inside the `api` container that command starts | NFR-04 · SRS §7.1 · mentor Build line 4 |
| **Environment configuration** | **`.env.example` is committed with every setting; `.env`, a password, a key or a token are never committed — old commits are scanned too.** The initial passwords come from **local environment configuration**. **This unit reads no environment variable and handles no credential** — the discipline binds at U-1 and U-3 | NFR-05 · D-P1-19 · SECURITY-12 · SRS §1.4, §7.1 · `nfr-requirements.md` §11.1 |
| **Production readiness** | **Not claimed.** Completion is an acceptance state, not an operational state. No production deployment, no on-call, no production alerting, no production-readiness commitment | D-P1-25 · D-P1-26, D-P1-27, D-P1-28, D-P1-31, D-P1-32, D-P1-33 |
| **Change management** | **Exempt — N/A.** No CAB, no change gate, no change-management documentation. **The rollback procedure still exists** — recorded in `aidlc-state.md` only, per D-P1-35 — and it is manual by design per D-P1-29 | D-P1-27 · D-P1-29 · D-P1-35 · `aidlc-state.md` *Rollback Procedure (D-P1-29, D-P1-35)* |

---

## 3. Compute Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Container count** | **Exactly three — `web`, `api` and PostgreSQL — and no fourth.** **`e2e/` is not a container.** This unit adds none | D-P1-31 · `component-dependency.md` §10, §11 constraint 9 · SRS §1.1 |
| **Instances** | **One of each.** D-P1-31 fixes the multi-container style and records that there is one instance of each service. No replica count, no horizontal scale-out | D-P1-31 · RESILIENCY-09 |
| **What this unit adds** | **No container, no process, no worker, no thread.** The unit is **in-process inside `api`**. T-2 runs inside the request that opens it — one method call, ending on commit or rollback before the response is shaped | `component-dependency.md` §6.5 · `services.md` §5.2 · `nfr-design/logical-components.md` §3 |
| **Auto-scaling** | **ABSENT — and its absence is a recorded position, not a gap.** RESILIENCY-09 records that no auto-scaling is configured, because there is no cluster and one instance of each service. **RESILIENCY-09 is Guidance**, answered by Q30 → D-P1-31 | RESILIENCY-09 · D-P1-31 · `aidlc-state.md` RESILIENCY-09 |
| **Resource limits** | **The obligation is fixed; the values are not, and they are not this unit's.** RESILIENCY-09's practical expression is **container resource limits** — a CPU and memory ceiling per container. **No approved source fixes a CPU or memory value.** A unit is an **ownership boundary, not a runtime boundary**: U-4, U-5, U-6 and U-7 all run in the same `api` process, so **no per-unit quota, cgroup or namespace exists and none is invented** | RESILIENCY-09 · `unit-of-work.md` §5.5 · `nfr-requirements.md` §11.2 |
| **Sizing, capacity or performance target** | **None.** D-P1-23 records that **no response-time, page-load, throughput or concurrent-user target is defined**, and SRS §7.4 fixes the same. The scope is roughly 120 employees and 8 managers, which is a **scope statement, not a capacity target**. **This stage must not invent one** | D-P1-23 · SRS §5.1, §7.4 · `nfr-requirements.md` §2, §3 · `aidlc-state.md` Open Item 8 |
| **Base image and runtime version** | **No separate image exists at this unit.** The unit is compiled into the `api` image, so the obligation is project-level: SECURITY-09 requires current, supported runtime and framework versions and SECURITY-10 forbids `latest` tags. **No approved source names a base image or a version** | SECURITY-09, SECURITY-10 · `nfr-requirements.md` §11.1 |
| **Container registry** | **ABSENT.** D-P1-31 places container registries out of scope. Images are built locally by Compose from the project's own Dockerfiles | D-P1-31 |
| **Test runtime** | **A test runner, and nothing else.** The unit's own tests live beside its code in `api/`. **The runner choice — Jest or Vitest — is a Construction-stage implementation detail**; the property-based testing framework is `fast-check`, which this stage **references and does not re-decide** | `unit-of-work.md` §5.4 · `tech-stack-decisions.md` §5 · PBT-09 |

---

## 4. Storage Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Database** | **PostgreSQL**, reached through the Node.js ORM layer of the NestJS API in `api/`, running as a container in the Docker Compose topology. The five reasons are SRS §1.2's and are not re-opened. **This unit opens no connection of its own** — the `api` container is the only one that opens a database connection, and the connection is **U-1's pool** | D-P1-01 · NFR-02 · SRS §1.1, §1.2, §1.3 · `component-dependency.md` §11 constraint 4 |
| **What this unit persists** | **Nothing of its own.** It holds no state and stores nothing. It **writes through U-1's repositories** — `LeaveRequestRepository.updateDecision` and `LeaveBalanceRepository.incrementUsedDays` | `nfr-requirements.md` §11.2 · `nfr-design/logical-components.md` §1, §3 |
| **The one write it owns alone** | **`LeaveBalanceRepository.incrementUsedDays` — called from exactly one place in the system, S-5's `approve`.** `used_days` changes **only** on the transition to `APPROVED`, by exactly the sum of that request's split rows, and never below zero | `services.md:248` · `unit-of-work.md` §6.3.5 row 14 · INV-8 · SR-03 · D-P1-09 |
| **Is a transaction an infrastructure component?** | **No — it is a code-level construct.** T-2 is **opened by the service method**, scoped to **one method call**, and ends on commit or rollback before the response is shaped. **No infrastructure component is introduced to hold it.** Rejection is **explicitly not a transaction** — one row write, nothing to make atomic | `component-dependency.md` §6.5 · `services.md` §5.2, §5.4 · `nfr-design/logical-components.md` §1 |
| **The row lock — what it is and what it is not** | The explicit **`SELECT … FOR UPDATE` taken inside T-2** is a **statement, not a component**. It is `LeaveBalanceRepository.findForUpdate`, a **named method** rather than an option on a general read, so the lock cannot be reached by accident. It is acquired through **U-1's connection pool**, which is U-1's component | SRS §1.2 reason 1 · `services.md` §5.2 · `component-methods.md` §15 · `nfr-design/logical-components.md` §1 |
| **Transaction isolation level** | **OPEN PARAMETER — no approved source fixes it.** The approved mechanism is the **row lock**, not the isolation level. The design uses PostgreSQL's default isolation together with the explicit `SELECT … FOR UPDATE` at T-2 step 3. **No value is invented here** | `nfr-requirements.md` §3, §7, §10 · `business-logic-model.md` §4.8 · `tech-stack-decisions.md` §2, §6 |
| **Lock-wait timeout, deadlock-retry count, statement timeout** | **OPEN PARAMETERS — every one of them.** RESILIENCY-10 is **Applicable** and requires **explicit timeouts on database and external calls — no unbounded waits**. **No approved source fixes any value.** Carried as **Open Item 28 item 9**, which names this unit. **The mechanism the approved T-2 order fixes is the row lock, not a timing bound** | RESILIENCY-10 · `nfr-requirements.md` §3, §7, §10 · `nfr-design-patterns.md` §2, §6 · `aidlc-state.md` Open Item 28 item 9 |
| **Volume, backup and restore** | **Not this unit's.** RESILIENCY-12 and RESILIENCY-13 bind at **U-1's store**. The unit writes through U-1's repositories and holds no data of its own. **No schedule, retention period or validation cadence is fixed by any approved source**, and RESILIENCY-12's cross-region replication clause is **not applicable** — there is no second region | RESILIENCY-12, RESILIENCY-13 · D-P1-26, D-P1-32 · `u-1-…-nfr-design/logical-components.md` §1 |
| **RPO or data-loss window** | **None.** D-P1-26 records **no RTO, no RPO, no guaranteed recovery objective, best-effort recovery**. RESILIENCY-12's *"according to the defined RPO"* therefore has **no defined RPO to be according to**, and that absence is recorded rather than filled | D-P1-26 · RESILIENCY-02, RESILIENCY-12 · `aidlc-state.md` Open Item 9 |
| **Encryption at rest and in transit** | **The obligations bind at the store, which is U-1's.** SECURITY-01 requires that no storage resource is defined without an encryption configuration block, that database instances have storage encryption enabled, and **TLS 1.2+ for all data movement in and out of the store**. This unit defines no storage resource. **No key service, customer-managed key, certificate source or TLS configuration is named by any approved source** | SECURITY-01 · SRS §1.4 |
| **Object storage, file store, document store** | **ABSENT.** D-P1-15 fixes that **no PDF is stored**, and no approved source specifies object storage for this unit. The manager's comment is stored **on the request row** in `manager_comment` and is **never in the letter** | D-P1-15 · SRS §3.3, §3.6 · `business-rules.md` §3.4 |
| **Cache** | **ABSENT.** No approved source specifies a cache at any layer — no Redis, no in-memory cache, no HTTP cache directive. **The unit's concurrency answer is the row lock, not a cache, and a cache would be actively wrong for a balance that must be read under lock** | `nfr-design/logical-components.md` §3 · `nfr-design-patterns.md` §4 · SRS §1.2 reason 1 |
| **Index strategy** | **No approved source names an index.** SRS §1.2 reason 5 names only the paged-list implementation. **Carried from U-6**, and none is invented here | SRS §1.2 reason 5 · FR-12 · `nfr-design-patterns.md` §4, §6 · `aidlc-state.md` Open Item 28 item 10 |
| **Session store / token denylist / refresh-token mechanism** | **ABSENT.** No approved source specifies one, and the unit holds no session state. There is **no session table, no token denylist and no revocation store** | SRS §2.2 notes · `services.md` §5.4 · `nfr-design/logical-components.md` §3 |

---

## 5. Messaging Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Queue, message broker or event bus** | **ABSENT.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. **Every mutating endpoint in the SRS is a synchronous `POST`** — the decision is taken and answered in the request | SRS §2.1–§2.5 · D-P1-15 · `nfr-requirements.md` §2 · `nfr-design/logical-components.md` §3 |
| **Event stream, webhook or server-initiated push** | **ABSENT.** **The API never calls `web/`.** There is no webhook, no event stream and no server-initiated push. The system is **synchronous request-response end to end** | `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §2, §3 |
| **Background worker or scheduled job** | **ABSENT.** No approved source specifies one. T-2 is opened by the service method **inside the request**, never scheduled, and no cron, scheduler or worker process exists | SRS §2.1–§2.5 · `services.md` §5.2 · `component-dependency.md` §6.5 |
| **Dead-letter queue or retry queue** | **ABSENT — there is no queue to dead-letter into.** No retry, backoff or reconnection policy is specified by any approved source; **D-P1-34 fixes the scenarios, not the mechanism**, and the **deadlock-retry count is an open parameter, not a queue** | D-P1-34 · RESILIENCY-10 · `nfr-design-patterns.md` §2, §6 |
| **Graceful degradation** | **The approval does not degrade — it rolls back.** A failed check inside T-2 rolls the whole transaction back and **C-15 answers the refusal**, with no stack trace, no database message and no internal detail. **No partial approval, no deferred increment and no queued retry is invented.** RESILIENCY-10's graceful-degradation obligation is satisfied by rollback, not by a fallback path | RESILIENCY-10 · SECURITY-15 · NFR-07 · `component-methods.md` §1.1, §1.2 · `services.md` §5.2 |
| **Circuit breaker** | **ABSENT — not as a component.** RESILIENCY-10's circuit-breaker clause is a **SHOULD** for critical external dependencies, and this unit's only external dependency is PostgreSQL, reached in-process through U-1. **No approved source specifies a circuit breaker** | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| **Bulkhead** | **ABSENT — not as a separate component.** The connection pool is **U-1's** and is the only pool in the system; **no per-transaction isolation or worker pool is specified**, and the pool's size is an open parameter | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |

---

## 6. Networking Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Network topology** | **One Docker Compose network.** The `api` container reaches PostgreSQL **by service name** over the Compose network; `web` reaches `api` the same way. **This unit adds nothing to it** — the one network hop is made by **U-1's connection pool**. No approved source names the network or fixes a subnet | SRS §1.1 · D-P1-31 · `component-dependency.md` §10 · `u-1-…-nfr-design/logical-components.md` §2 |
| **Published ports** | **`web`'s port for the local demo, and `api`'s port for `web/` and for `e2e/`.** **This unit publishes none.** The **PostgreSQL port is published only if the local demo needs it — never open to `0.0.0.0/0`** | SRS §1.1 · SECURITY-07 · D-P1-31 · `component-dependency.md` §10, §11 constraint 5 |
| **Inbound rule open to `0.0.0.0/0`** | **None, on the database.** SECURITY-07 requires deny-by-default and forbids an inbound `0.0.0.0/0` rule except for public-facing load balancers on 80/443 — and **no load balancer exists**, so that exception has no surface here | SECURITY-07 · `component-dependency.md` §11 constraint 5 · `aidlc-state.md` SECURITY-02 |
| **Load balancer, API gateway or CDN** | **ABSENT — and SECURITY-02 is N/A project-wide.** No load balancer, API gateway or CDN exists in this project, so the access-logging obligation on network intermediaries has no surface | SECURITY-02 · `aidlc-state.md` SECURITY-02 · `nfr-design/logical-components.md` §3 |
| **Firewall, security group or network ACL** | **ABSENT, and none is invented.** SECURITY-07's verification items name security groups, network ACLs, route tables, private subnets and NAT gateways — **all cloud constructs, and there is no cloud**. The equivalent posture is the Compose port-exposure discipline, which is U-1's | SECURITY-07 · D-P1-31, D-P1-32 · `component-dependency.md` §10 |
| **TLS termination** | **No termination point exists.** There is no load balancer and no gateway to terminate TLS at. SECURITY-01's TLS obligation applies to the **database connection**, which is U-1's; the browser-to-`web` path's transport is a **deployment value with no approved value** | SECURITY-01 · SECURITY-02 · SRS §1.4 |
| **Database credential in `web/`** | **None.** The `web` container holds no connection string, driver or credential, so there are none to leak. **The `api` container is the only one that opens a database connection**, and this unit runs inside it | SECURITY-07 · `component-dependency.md` §11 constraints 3, 4 · D-3 |
| **Rate limiter at the network edge** | **ABSENT — no edge exists.** The rate limit is **application-level, on the sign-in endpoint**, and it is U-3's. **No approved source fixes a rate, a window or a threshold**, and none is invented for the four manager endpoints | SECURITY-11 · SRS §2.1 · `u-3-…-nfr-requirements.md` §5, §10 |
| **Timeouts and retries at this unit** | **The obligation is fixed; every value is open.** RESILIENCY-10 requires **explicit timeouts — no unbounded waits** — and this unit is where the **lock-wait timeout, deadlock-retry count and statement timeout** sit as open parameters, alongside U-1's pool size and connection ceiling. **No value is invented** | RESILIENCY-10 · `nfr-requirements.md` §7, §10 · `nfr-design-patterns.md` §2, §6 |

---

## 7. Monitoring Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Logging** | **The sink is U-1's — no log line is invented at this unit.** SECURITY-03 requires **structured logging routed to a centralized log service** — timestamp, correlation ID, level, message, and **never passwords, tokens or personal data**. SECURITY-14 requires **append-only or tamper-evident storage, a minimum 90-day retention, and alerting** for repeated authentication failures, privilege escalation and authorization failures. **NFR-09 binds project-wide.** The log destination, retention period and alert channel are U-1's open parameters | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-design/logical-components.md` §3 · `nfr-requirements.md` §11.1 |
| **Metrics** | **The obligation is project-level with no unit-specific surface.** RESILIENCY-05 requires **metrics, structured logs and a dashboard definition** for the three Compose services. **No approved source names an observability platform, a dashboard tool or a metric**, and none is invented | RESILIENCY-05 · `nfr-design-patterns.md` §5 |
| **Distributed tracing** | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded **N/A — the architecture is not multi-service**. The correlation ID is the substitute, and it is a log field, not a trace | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| **Health checks** | **The probes are U-1's — this unit exposes none.** RESILIENCY-06 is **Applicable**: a **shallow** health endpoint on `api/` confirming the process is running, and a **deep** health check verifying PostgreSQL connectivity. Load-balancer integration is **N/A** (no load balancer) and synthetic monitoring is **N/A** (no public-facing endpoint). **No health-endpoint path is fixed by any approved source** | RESILIENCY-06 · SECURITY-02 · D-P1-31 · `u-1-…-nfr-design/logical-components.md` §1 |
| **Resiliency alarms** | **The obligation is project-level; the channel is not fixed.** RESILIENCY-07 requires alarms for **database backup failure and error-rate degradation** and is **Applicable at project level** with no unit-specific surface. SECURITY-14's security-event alerting is allocated at U-1. **No alarm channel or threshold is fixed by any approved source** | RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 · `aidlc-state.md` RESILIENCY-07 |
| **Observability platform or resiliency assessment tool** | **Not named, and none is invented.** RESILIENCY-05 requires metrics, logs and a dashboard definition; RESILIENCY-07's verification allows *"resiliency assessment tooling is configured **or documented as a future improvement**"*. **No approved source names an observability platform, a dashboard tool, a metric or an assessment tool** | RESILIENCY-05, RESILIENCY-07 · D-P1-31, D-P1-32 |
| **Audit trail for a decision** | **The request record — no separate store.** SECURITY-13 is **Applicable — fully scoped** by D-P1-24: the request record carries the **decider identity, the decision timestamp and the comment**. **D-P1-24 fixes that there is no separate audit-log table and no time-based deletion or retention workflow.** The decision fields are written **inside T-2**, so a decision and its balance movement either both land or neither does | SECURITY-13 · D-P1-24 · SRS §3.3 · `nfr-requirements.md` §5.3 |
| **Incident response** | **Referenced, not re-asked.** Q32 → **D-P1-33** fixes a lightweight incident response and COE process for **project and demo issues only**, seven stages in order. Per **D-P1-35** it lives **in `aidlc-state.md` only**. No production on-call, no PagerDuty, no production alerting, no production-readiness commitment | D-P1-33 · D-P1-35 · RESILIENCY-15 · `aidlc-state.md` *Incident Response And Correction Of Errors (COE) Process* |
| **Resiliency testing** | **Referenced, not re-asked.** Q33 → **D-P1-34** fixes a limited set of project-appropriate scenarios as design-time guidance — restarting a stopped application container, handling temporary database unavailability, verifying reconnection after the database returns. **No DR schedule, chaos infrastructure, automated failover, recovery guarantee or Operations-phase commitment** | D-P1-34 · D-P1-04 · RESILIENCY-14 · `aidlc-state.md` RESILIENCY-14 |

---

## 8. Shared Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Does this unit use shared infrastructure?** | **Yes — and it contributes none.** All nine units run inside **three containers that no unit owns exclusively**. This unit runs in the `api` process, reaches the store **only through U-1's repositories and pool**, calls **U-2's rules** and consumes **U-3's role guard** | D-P1-31 · `component-dependency.md` §2, §10 · `unit-of-work.md` §5.5 |
| **The shared artefact** | `aidlc-docs/construction/shared-infrastructure.md` — **one document for all nine units**, because the topology, the network, the volume, the pipeline and the resource-isolation position are shared. **This unit does not author it** | `infrastructure-design.md` Step 6 · D-P1-31 |
| **Multi-tenancy** | **None.** The system serves **one company** — Acme Textiles. There is no tenant concept, no tenant identifier and no per-tenant isolation. Multi-tenancy is a **shared-infrastructure strategy the workflow asks about, and this project has none** | `brd.md` · `prd.md` §3 · SRS §3 |
| **Resource isolation** | **Container boundaries, not per-unit quotas.** A unit is an **ownership boundary, not a runtime boundary** — U-2 and U-7 both live in `api/`'s `domain/`, and U-4, U-5, U-6 and U-7 all run in the same `api` process. **No per-unit resource quota, cgroup or namespace is specified by any approved source**, and none is invented | `unit-of-work.md` §5.5 · `component-dependency.md` §2 · D-P1-31 |
| **CI/CD pipeline** | **GitHub Actions, validation only.** It runs on pushes and pull requests and performs **install dependencies → lint checks → automated tests → build the API and Web applications**. It **does** run the Playwright `e2e/` suite, with the workflow providing the required test database and application environment. This unit's own tests run in that sequence | D-P1-28 · D-P1-30 · SRS §7.1 · `aidlc-state.md` Open Item 10 |
| **The pipeline's database service** | **A CI service container, not a fourth application container.** D-P1-30 requires the workflow to provide the test database and the application environment. **The three-container topology is unchanged** | D-P1-30 · D-P1-31 |
| **Does the pipeline deploy?** | **No.** D-P1-28 fixes the pipeline as **limited to validation of the project code**. There is no deployment step, no environment secret, no deployment credential and no production infrastructure | D-P1-28 · D-P1-25, D-P1-31 |
| **Dependency scanner and SBOM** | **The obligation is fixed; the tool is not.** SECURITY-10 requires **a dependency vulnerability scanner** and **an SBOM for production deployments**; NFR-22 requires packages with no known high or critical security holes and the lock file committed. **No approved source names either**, and the SBOM clause's *"for production deployments"* has no production deployment here | SECURITY-10 · NFR-22 · `aidlc-state.md` Open Item 28 item 4 |
| **Secrets manager** | **Not named, and not applicable at this unit.** SECURITY-12 requires the discipline — credentials come from **local environment configuration**, never committed — and **no secrets-manager product is named by any approved source**. The unit handles no credential | SECURITY-12 · D-P1-19 · NFR-05 · `nfr-design/logical-components.md` §3 |
| **The shared OpenAPI document** | Under **D-UG-01** U-3 authors the initial shared document and **U-4, U-5, U-6 and U-7 add or update their own endpoint contracts** in it. This unit contributes the paths, methods, access rules, status codes and payload schemas for its **four** endpoints. **The document's file path is not fixed by any approved decision**, and none is invented | D-UG-01 · NFR-01 · `unit-of-work-dependency.md` §3.3 · `tech-stack-decisions.md` §4, §6 |

---

## 9. The infrastructure this stage does not introduce

**Each row states what the workflow's categories ask about, and why this unit introduces none of it. Nothing here is a gap; each absence is a cited position.**

| Component | Introduced? | Why |
|---|---|---|
| **Queue / message broker / background worker** | **No** | No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. Every mutating endpoint in the SRS is a synchronous `POST` — the decision is taken and answered in the request — SRS §2.1–§2.5 · D-P1-15 · `nfr-design/logical-components.md` §3 |
| **Cache** | **No** | No approved source specifies a cache at any layer. The unit's concurrency answer is the **row lock**, not a cache — and a cache would be actively wrong for a balance that must be read under lock — SRS §1.2 reason 1 · `nfr-design/logical-components.md` §3 |
| **Circuit breaker** | **No — not as a component** | RESILIENCY-10's clause is a **SHOULD** and the unit's only external dependency is PostgreSQL, reached in-process through U-1 — RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| **Bulkhead** | **No — not as a separate component** | The connection pool is **U-1's** and is the only pool in the system; its size is an open parameter. **No per-transaction isolation or worker pool is specified** — RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| **Connection pool** | **No** | **U-1's.** The row lock is acquired through it, but the pool is not this unit's component — `u-1-…-nfr-design/logical-components.md` §1 |
| **Migration runner** | **No** | **U-1's.** The unit's schema needs are read from U-1's repositories; no migration is authored here — NFR-03 · `u-1-…-nfr-design/logical-components.md` §1 |
| **Health probe** | **No** | RESILIENCY-06's shallow and deep probes are **U-1's**. The unit has no process to probe — RESILIENCY-06 · `u-1-…-nfr-requirements.md` §4, §10 |
| **Log sink** | **No** | SECURITY-03's centralized log service and SECURITY-14's append-only retention are **U-1's**. **No log line is invented at this unit** — SECURITY-03, SECURITY-14 · NFR-09 · `nfr-requirements.md` §11.1 |
| **Session store / token denylist / refresh-token mechanism** | **No** | No approved source specifies one, and the unit holds no session state — SRS §2.2 notes · `services.md` §5.4 · `nfr-design/logical-components.md` §3 |
| **Backup component** | **No** | RESILIENCY-12 binds at **U-1's store**. The unit writes through U-1's repositories and holds no data of its own — RESILIENCY-12 · `u-1-…-nfr-requirements.md` §11.2 |
| **Secrets manager** | **Not named, and not applicable** | The unit handles no credential; the discipline binds at U-1 and U-3 — SECURITY-12 · D-P1-19 · `nfr-requirements.md` §11.1 |
| **Observability stack / monitoring platform** | **No** | RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at **U-1**. **No approved source names a platform** — RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| **Distributed tracing** | **No — N/A** | RESILIENCY-05's tracing obligation applies to multi-service systems; **the architecture is not multi-service** — RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| **Load balancer / API gateway / CDN** | **No — and SECURITY-02 is N/A project-wide** | No load balancer, API gateway or CDN exists in this project — SECURITY-02 · `aidlc-state.md` SECURITY-02 |
| **Container registry** | **No** | D-P1-31 places container registries out of scope — D-P1-31 |
| **A fourth container** | **No** | The topology is **three containers and no fourth**; `e2e/` is not a container — D-P1-31 · `component-dependency.md` §11 constraint 9 |
| **A cloud provider, region, cluster or scheduler** | **No** | **No approved source names AWS, Azure or GCP.** RESILIENCY-08 is **N/A project-wide**; Kubernetes, clusters and production infrastructure are out of scope — D-P1-31 · D-P1-32 · RESILIENCY-08 |
| **Auto-scaling, HA, multi-region or failover** | **No** | D-P1-26 records no HA, multi-region or automated failover; D-P1-31 records one instance of each service and no cluster — D-P1-26 · D-P1-31 · RESILIENCY-09 |
| **A fixture store or test-data store** | **No** | No approved source specifies one. The unit's own tests live beside its code in `api/`; the pipeline provides the test database for the `e2e/` suite — `unit-of-work.md` §5.4 · D-P1-30 |
| **A deployment step, deployment credential or production environment** | **No** | D-P1-28 fixes the pipeline as validation only; D-P1-25 records that production readiness is not claimed — D-P1-28 · D-P1-25 |

---

## 10. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined — no response-time, page-load, throughput or concurrent-user target |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined — best-effort recovery, no guaranteed recovery objective |
| **A cloud provider, region, cluster or registry** | No approved source names AWS, Azure or GCP; D-P1-31 places Kubernetes, clusters and registries out of scope; D-P1-32 records that regional topology is N/A |
| **A fourth container** | D-P1-31 fixes three containers and no fourth; `component-dependency.md` §11 constraint 9 |
| **The transaction isolation level** | No approved value; the row lock, not the isolation level, is the approved mechanism |
| **The lock-wait timeout, deadlock-retry count and statement timeout** | RESILIENCY-10 requires explicit timeouts; no approved source fixes any value. Carried as Open Item 28 item 9 |
| **The exact call count of `incrementUsedDays` per approval** | Derived from the approved signature and the split row's not-null `balance_id`; no approved source states the count explicitly. **The total movement is fixed by INV-8 either way** |
| **The default `pageSize` and its maximum** | No approved value |
| **Which sort fields the team list accepts** | SRS §2.1 requires sortability; no approved source names a field |
| **The order of the non-pending rows behind "pending first"** | SRS §2.4 fixes pending first; no approved source fixes what orders the rest |
| **The team list row's employee identity** | Open Item 27 item 6 — no approved source states it |
| **Which statuses block the overlap re-check** | Carried from U-2 — Open Item 27 item 7; **the user's call** |
| **What the endpoint answers when a touched year has no balance row** | Carried from U-4 — no refusal is invented |
| **`DomainError`'s status mapping** | Carried from U-2 — Open Item 27 item 2 |
| **The index strategy** | Carried from U-6 — no approved source names an index |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **A base image, a runtime version or an image tag** | SECURITY-09 and SECURITY-10 fix the obligation; no approved source names a value |
| **A CPU or memory limit** | RESILIENCY-09 fixes the obligation; no approved source fixes a value |
| **The test-runner choice** | Construction-stage implementation detail |
| **The `fast-check` version** | No dependency file is written at this stage; PBT-09's selection is referenced, not re-decided |
| **A queue, a cache, a circuit breaker, a bulkhead or a session store** | No approved source specifies any of them |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one; the obligations are U-1's |
| **A secrets-manager product** | SECURITY-12 requires the discipline; no approved source names a product |
| **A log destination, retention period or alert channel** | U-1's open parameters; SECURITY-03 and SECURITY-14 require the practice, not the values |
| **A backup schedule, retention period or validation cadence** | U-1's open parameters; RESILIENCY-12 requires the practice, not the numbers |
| **A health-endpoint path** | U-1's open parameter; RESILIENCY-06 requires the endpoint, not the path |
| **A CORS origin value** | **The policy is U-3's; the value is unassigned.** SECURITY-08 fixes the policy, not the literal origin, and no approved source fixes the value |
| **A published port number** | No approved source fixes one |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| **A requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint** | This stage maps components to infrastructure; it never writes new rules |

---

## 11. Extension compliance

### 11.1 Security Compliance

| Rule | Subject | Status at this unit |
|---|---|---|
| SECURITY-01 | Encryption at rest and in transit | **Not this unit's** — U-1's store. The unit defines no storage resource |
| SECURITY-02 | Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 | Application-level logging | **Not this unit's** — U-1's boundary; NFR-09 binds project-wide. **No log line is invented here** |
| SECURITY-04 | HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| SECURITY-05 | Input validation | **Applicable in part** — every input is validated on the server; the primary 422 surface is U-4's |
| **SECURITY-06** | Least-privilege access policies | **Applicable** — the manager sees only their own team, and `assertDecidableBy` refuses a manager deciding their own request |
| SECURITY-07 | Restrictive network configuration | **Not this unit's** — U-1's Compose posture. The unit publishes no port and opens no connection |
| **SECURITY-08** | Application-level access control | **Applicable** — the role guard plus the object-level decider rule; another team's request answers 404 |
| SECURITY-09 | Security hardening | **N/A at this stage — not a blocking finding.** Every verification criterion names an artifact Infrastructure Design does not produce and is not authorized to produce. **This is N/A at Infrastructure Design only** — `core-workflow.md` lines 45–46 and `security-baseline.md` line 15. **The rule is not compliant and not resolved.** **The obligations remain allocated and unverified** — the design-time half is U-1's error boundary. **The rule's other sub-requirements — no default credentials, minimal installation, directory listing, patch management — remain unaddressed project-wide and are recorded at `shared-infrastructure.md` §13.1**. **Verification is mandatory at Code Generation (Generation) and Build and Test; a failure there is a blocking security finding** |
| SECURITY-10 | Software supply chain | **N/A at this stage — not a blocking finding.** Every verification criterion names an artifact Infrastructure Design does not produce and is not authorized to produce: a committed lock file, a CI/CD or build-instruction scanning step, a dependency inventory, a Dockerfile and a CI configuration. **This is N/A at Infrastructure Design only** — `core-workflow.md` lines 45–46 and `security-baseline.md` line 15. **The rule is not compliant and not resolved.** **The obligations remain allocated and unverified:** pinned versions, the lock file committed, no high or critical holes, no unused dependencies, official or verified registries only, no `latest` tags. **No `package.json`, lock file, `Dockerfile` or CI configuration exists**, so no verification criterion can be met and the dependency file is Code Generation's. **Verification is mandatory at Code Generation (Generation) and Build and Test; a failure there is a blocking security finding** |
| SECURITY-11 | Secure design principles | **Not this unit's** — U-3's sign-in boundary. No edge rate limiter exists |
| SECURITY-12 | Authentication and credential management | **Not this unit's** — U-3's, with U-1's storage half. The unit handles no credential |
| **SECURITY-13** | Software and data integrity verification | **Applicable — fully scoped** — the decision fields are written inside T-2, so a decision and its balance movement either both land or neither does |
| SECURITY-14 | Alerting and monitoring | **Not this unit's** — U-1's log boundary |
| SECURITY-15 | Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15, which answers this unit's refusals with no stack trace and no internal detail |

**SECURITY-09 and SECURITY-10 are N/A at Infrastructure Design, and neither is compliant.** Every verification criterion of both rules names an artifact this stage does not produce and is not authorized to produce. Under `core-workflow.md` lines 45–46 a rule not applicable to the current stage is marked N/A and *"(this is not a blocking finding)"*; `security-baseline.md` line 15 says the same of N/A. **This is a stage-applicability determination, not a resolution, not a deferral and not a waiver: both rules' obligations remain allocated and unverified, and neither is marked compliant.** **No other rule is non-compliant at this unit** — three rules, SECURITY-06, SECURITY-08 and SECURITY-13, are allocated here in full. **Verification of both rules is mandatory at Code Generation (Generation) and Build and Test, and a failure at either stage is a blocking security finding under `security-baseline.md` §Default Enforcement.**

### 11.2 Resiliency Compliance

| Rule | Subject | Status at this unit |
|---|---|---|
| RESILIENCY-01 | Critical workload identification | **No rule-level surface at this unit.** The unit runs inside the `api` container, whose classification is U-1's |
| RESILIENCY-02 | Availability and recovery targets | **Guidance** — answered by Q26 → D-P1-26. **No availability, RTO or RPO target is defined**, and none is invented |
| RESILIENCY-03 | Change management process | **Guidance** — answered by Q27 → D-P1-27. **Exempt — N/A**; no CAB, no change gate |
| RESILIENCY-04 | Automated deployment and rollback | **Guidance** — answered by Q28 → D-P1-28, Q29 → D-P1-29, Q30 → D-P1-31. **Validation-only pipeline; manual rollback by design** |
| RESILIENCY-05 | Monitoring and alerting | **Project-level with no unit-specific surface.** **Distributed tracing is N/A — the architecture is not multi-service** |
| RESILIENCY-06 | Health checks | **Not this unit's** — U-1's shallow and deep probes |
| RESILIENCY-07 | Resiliency monitoring | **Project-level with no unit-specific surface** — no alarm channel or threshold is fixed |
| RESILIENCY-08 | Multi-zone and multi-region topology | **N/A project-wide** — no cloud region, cluster or production environment exists (D-P1-32) |
| RESILIENCY-09 | Auto-scaling and capacity management | **Guidance** — answered by Q30 → D-P1-31. **No auto-scaling is configured**; no per-unit quota exists |
| **RESILIENCY-10** | Dependency isolation and circuit breaking | **Applicable, and this is where its timeout obligation lands.** Explicit timeouts are required; the **lock-wait timeout, deadlock-retry count and statement timeout are open parameters**. The unit's graceful degradation is **rollback, not a fallback path** |
| RESILIENCY-11 | DR strategy selection | **Guidance** — driven by the Q26 answer → D-P1-26 |
| RESILIENCY-12 | Data backup and replication | **Not this unit's** — U-1's store. **No RPO is defined**, so *"according to the defined RPO"* has nothing to be according to |
| RESILIENCY-13 | Failover and recovery procedures | **Not this unit's** — U-1's restore runbook and failback |
| RESILIENCY-14 | Chaos engineering and DR testing | **Guidance** — answered by Q33 → D-P1-34. **Referenced, not re-asked** |
| RESILIENCY-15 | Incident response and correction of errors | **Guidance** — answered by Q32 → D-P1-33. **Referenced, not re-asked** |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 11.3 PBT Compliance

**Infrastructure Design is not a PBT stage.** The extension's own enforcement table (`property-based-testing.md`, lines 254–260) binds PBT-09 at **NFR Requirements**, PBT-01 at **Functional Design**, PBT-01 through PBT-10 at **Code Generation (Planning)**, PBT-02 through PBT-08 and PBT-10 at **Code Generation (Generation)**, and PBT-08 at **Build and Test**. **Infrastructure Design appears in none of those rows.** No PBT rule's verification criteria are evaluated against this stage's artefacts.

| Rule | Status at this unit |
|---|---|
| **PBT-09** Framework selection | **Compliant — referenced, not re-decided.** `fast-check` was selected and recorded in this unit's `tech-stack-decisions.md` §5. **This stage does not re-open the selection**, and it writes no dependency file, so the `fast-check` version is not decided here |
| **PBT-06** Stateful property testing | **Applicable to the unit, but not this stage's.** The leave-request lifecycle is a state machine and the balance is mutable state. Binds at Code Generation (Generation) |
| **PBT-03** Invariant properties | **Applicable to the unit, but not this stage's.** INV-3 — the balance never negative after a valid transaction. Binds at Code Generation (Generation) |
| PBT-01, -02, -04, -05, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See U-2's `nfr-requirements.md` §8.1. **Two property tables exist and disagree, and which is authoritative is not decided** — both are preserved unchanged; see `shared-infrastructure.md` §13.3 and `aidlc-state.md` Open Item 31.

---

**End of `infrastructure-design.md` for U-5.**
