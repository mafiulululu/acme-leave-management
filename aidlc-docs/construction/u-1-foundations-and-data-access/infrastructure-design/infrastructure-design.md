# Infrastructure Design — U-1 Foundations and Data Access

**Stage:** Construction — Infrastructure Design
**Unit:** U-1 Foundations and Data Access
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-1-foundations-and-data-access-infrastructure-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-1-foundations-and-data-access/infrastructure-design/deployment-architecture.md`
**Owns:** **C-14** Repositories *(persistence)* — six repositories · **C-15** Error Handling *(cross-cutting)*
**Services:** *(none)* · **Transactions:** *(none)* — `component-dependency.md` §11 constraint 10 · **Depends on:** *(nothing)*

> This document **maps this unit's approved logical components to infrastructure**. It creates **no requirement, no decision and no target**. Every position below is read from an approved artefact, a closed decision or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.

---

## 1. What this document is

NFR Design named **four** logical components at this unit, and this unit is **the one that owns the persistence infrastructure of the whole system**. Infrastructure Design gives the four their **place** — where they run, what they answer, what they reach and what they may not reach — and records the infrastructure this unit provides to every other unit.

| | |
|---|---|
| **The logical components this unit maps** | **Four** — the **connection pool** · the **migration runner** · the **health probe** · the **log sink** — `u-1-…-nfr-design/logical-components.md` §1 |
| **Where they run** | **All four in-process inside the `api` container.** None is a separate service, none is a sidecar, and no fourth container is introduced |
| **What this unit adds to the topology** | **The store's persistence posture** — the PostgreSQL volume, the migration strategy, the backup-and-restore design, the encryption obligations, the two health probes and the centralized log boundary — and **the one place a failure becomes a response** |
| **Gate F baseline** | 5 stories · 20 acceptance criteria · 20 numbered checkpoints — `unit-of-work-story-map.md` §2, U-1 |
| **Unit boundary conditions** | 12 — `unit-of-work.md` §6.3.1 |
| **What every other unit reaches through this one** | **The store.** The six repositories, the pool and the migration runner are this unit's, and U-3 … U-7 reach PostgreSQL only through them. The `api` container is the **only** container that opens a database connection |
| **The governing workflow** | `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/infrastructure-design.md` — its seven categories are the section order below |

**The three-container topology is fixed and is not redrawn here.** `web`, `api` and PostgreSQL, and no fourth; `e2e/` is not a container (D-P1-31 · `component-dependency.md` §10, §11 constraint 9). The shared topology is written once, for all nine units, in `aidlc-docs/construction/shared-infrastructure.md`.

---

## 2. Deployment Environment

| Aspect | Position | Source |
|---|---|---|
| **Deployment target** | **Docker Compose, for the local demo environment only.** The frontend, backend API and PostgreSQL each run in a separate container, orchestrated by Docker Compose. **Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope.** No production deployment commitment is introduced | D-P1-31 · D-P1-01 · SRS §1.1, §7.1 |
| **Cloud provider** | **None — and none may be named.** The workflow's Step 2 asks the stage to map components to actual services, and **no approved source names AWS, Azure or GCP**. The environment is **on-premise in the literal sense — a developer machine running Compose** | D-P1-31 · D-P1-32 · RESILIENCY-08 |
| **Regional or multi-zone topology** | **N/A project-wide.** RESILIENCY-08 is recorded N/A — no cloud region, cluster or production environment exists. The multi-zone baseline applies to production; the local Compose topology provides the equivalent static-stability property | RESILIENCY-08 · D-P1-32 · `aidlc-state.md` RESILIENCY-08 |
| **Environments** | **One — the local demo environment.** No staging, no production and no preview environment is named by any approved source. D-P1-28's pipeline is validation only and deploys nowhere | D-P1-31 · D-P1-28 · D-P1-25 |
| **Where this unit deploys** | **Inside the `api` container.** C-14 and C-15 are `api/` components, and the four logical components are in-process there. The unit is compiled into the same image and started by the same `docker compose up` | D-P1-31 · `component-dependency.md` §10 · `unit-of-work.md` §5.3 · NFR-04 |
| **Environment configuration** | **`.env.example` is committed with every setting; `.env`, a password, a key or a token are never committed — old commits are scanned too.** The initial passwords come from **local environment configuration**, never exposed in the README. **No approved source names a variable, so the variable names are an open parameter** | NFR-05 · D-P1-19 · SECURITY-12 · SRS §1.4, §3.1, §7.1 |
| **The start command** | **`docker compose up`, and the Dockerfile and compose file must build.** One command starts the whole stack, and the database is reachable the moment it does | NFR-04 · SRS §7.1 · mentor Build line 4 |
| **Production readiness** | **Not claimed.** Completion is an acceptance state, not an operational state | D-P1-25 · SRS §7.4 |
| **Change management** | **Exempt — N/A.** No CAB, no change gate; the rationale is documented | D-P1-27 · SRS §7.4 |

---

## 3. Compute Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Containers** | **Exactly three — `web`, `api` and PostgreSQL — and no fourth.** This unit adds none of its own; it runs inside `api`. **`e2e/` is not a container** | D-P1-31 · D-P1-01 · `component-dependency.md` §10, §11 constraint 9 |
| **Instances** | **One of each service.** D-P1-31 records one instance of each Compose service. No replica count and no horizontal scale-out is specified by any approved source | D-P1-31 · RESILIENCY-09 |
| **Auto-scaling** | **None, and its absence is a recorded position.** RESILIENCY-09's practical expression is container resource limits and documented upstream limits, and no auto-scaling is configured because there is no cluster and one instance of each service. **RESILIENCY-09 is Guidance**, answered by Q30 → D-P1-31 | RESILIENCY-09 · D-P1-31 · `aidlc-state.md` RESILIENCY-09 |
| **Resource limits** | **The obligation is fixed; the values are not.** RESILIENCY-09's practical expression is a CPU and memory ceiling per container. **No approved source fixes a CPU or memory value**, so the limits are an **open parameter** at project level. **No per-unit quota is specified, and none is invented** — a unit is an ownership boundary, not a runtime boundary | RESILIENCY-09 · `unit-of-work.md` §5.5 · `nfr-requirements.md` §2, §10 |
| **Sizing / capacity target** | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. The scope of roughly 120 employees and 8 managers is a scope statement, not a capacity target | D-P1-23 · `requirements.md` §6 · `aidlc-state.md` Open Item 8 |
| **Base image and runtime version** | **The obligation is fixed; the tag is not.** SECURITY-09 requires current, supported runtime and framework versions; SECURITY-10 requires pinned tool versions and verified base images, with no `latest` tags in production Dockerfiles or CI configurations. **No approved source names a base image or a version** | SECURITY-09, SECURITY-10 · `nfr-requirements.md` §5, §8, §10 |
| **Container registry** | **None.** D-P1-31 places container registries out of scope. Images are built locally by Compose from the project's own Dockerfiles | D-P1-31 |
| **Processes, workers, threads** | **None added.** No approved source specifies a worker, a thread pool or a background process anywhere in the system. **The migration runner is invoked, not scheduled** — no cron, no scheduler, no worker process exists | SRS §2.1–§2.5 · NFR-03 · `nfr-design/logical-components.md` §1, §3 |
| **Where the connection pool runs** | **In-process inside `api`.** It is the `api` container's pool of PostgreSQL connections, implied by the connection posture and by RESILIENCY-10's pool-isolation clause. **It is the only pool in the system.** Its size, statement timeout and connection ceiling are open parameters | `nfr-design/logical-components.md` §1 · RESILIENCY-10 · `nfr-requirements.md` §2, §10 |
| **Where the migration runner runs** | **In-process inside `api`.** It applies NFR-03's migrations, with reversal scripts where reversal is technically safe. **The migration files and their application are an open parameter — creation and application remain under the user's control** | NFR-03 · D-P1-29 · mentor Build line 3 · `nfr-design/logical-components.md` §1 |
| **Where the health probe runs** | **In-process inside `api`.** RESILIENCY-06's **shallow** check confirms the process is running and its **deep** check verifies PostgreSQL connectivity. **No health-endpoint path is fixed by any approved source** | RESILIENCY-06 · `nfr-design/logical-components.md` §1, §4 |
| **Where the log sink runs** | **In-process inside `api`, as the single log boundary.** SECURITY-03's centralized log service and SECURITY-14's append-only or tamper-evident retention bind here. **The log destination, the retention period and the alert channel are open parameters** | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-design/logical-components.md` §1, §4 |
| **Where a failure becomes a response** | **C-15 — one place, in this unit.** The single global handler answers the generic failure with no stack trace, no database message and no internal detail, and releases resources. **No service chooses a status code** | `components.md` C-15 · `component-methods.md` §1.1, §1.2 · SECURITY-15 · NFR-07 |

---

## 4. Storage Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Database** | **PostgreSQL**, reached through the Node.js ORM layer of the NestJS API in `api/`, running as a container in the Docker Compose topology. The five reasons are SRS §1.2's and are not re-opened | D-P1-01 · NFR-02 · SRS §1.1, §1.2, §1.3 |
| **Who owns the connection** | **This unit.** The six repositories, the connection pool and the migration runner are all this unit's. **The `api` container is the only one that opens a database connection**, and inside it the connection is this unit's pool. **No other unit holds a connection string, a driver or a credential** | SRS §1.1 · `component-dependency.md` §11 constraint 4 · `nfr-design/logical-components.md` §1, §3 |
| **Schema creation** | **Migrations, with invented seed data loaded so the app can be tried at once.** This is the migration runner component this unit owns. **Creation and application remain under the user's control** | NFR-03 · mentor Build line 3 · `nfr-design/logical-components.md` §1 |
| **Volume** | **The persistence requirement is fixed; the volume's shape is not.** A container that holds the only copy of the data must persist it beyond the container's life — that is what makes NFR-03's migrations and D-P1-29's backup-and-restore runbook meaningful. **No approved source names a volume, a mount path or a driver**, so all three are **open parameters** | NFR-03 · D-P1-29 · RESILIENCY-12, RESILIENCY-13 · SRS §1.4 |
| **Encryption at rest** | **The obligation is fixed; the mechanism is not.** SECURITY-01 requires that no storage resource is defined without an encryption configuration block and that database instances have storage encryption enabled. **No approved source names a key service, a customer-managed key or a volume-encryption mechanism**, and none is invented | SECURITY-01 · SRS §1.4 · `nfr-design/nfr-design-patterns.md` §5 |
| **Encryption in transit** | **Yes — connections must use TLS.** SRS §1.4 fixes it and SECURITY-01 requires TLS 1.2+ for all data movement in and out of the store and that no database connection string uses an unencrypted protocol. **No approved source names a certificate source or a TLS configuration**, so certificate provisioning is an **open parameter** | SECURITY-01 · SRS §1.4 |
| **Backup** | **The practice is required; the numbers are not.** RESILIENCY-12 is **Applicable** — automated PostgreSQL backups, a retention policy, encrypted backups at rest, and a documented validation process through test restores. **No schedule, retention period or validation cadence is fixed by any approved source.** Cross-region replication is **not applicable** — there is no second region | RESILIENCY-12 · D-P1-26 · D-P1-32 · `nfr-requirements.md` §4, §10 |
| **Restore and failback** | **A runbook, not a script.** RESILIENCY-13 requires a restore runbook and failback from backup; D-P1-29 requires a backup-and-restore recovery procedure for destructive or non-reversible data changes instead of claiming every migration can be reversed. **The executable content is written when the migrations are authored** | RESILIENCY-13 · D-P1-29 · `aidlc-state.md` *Rollback Procedure (D-P1-29, D-P1-35)* |
| **RPO / data-loss window** | **None defined.** D-P1-26 records no RTO, no RPO, no guaranteed recovery objective and best-effort recovery. RESILIENCY-12's *"according to the defined RPO"* therefore has **no defined RPO to be according to**, and that absence is recorded rather than filled | D-P1-26 · RESILIENCY-02, RESILIENCY-12 · `aidlc-state.md` Open Item 9 |
| **What this unit persists** | **Everything the system stores.** The six entities — User · LeaveType · LeaveRequest · LeaveBalance · LeaveRequestYearSplit · LeaveTemplate — all with `uuid` primary keys. **This unit writes no domain rule and computes no business figure**; it is persistence and the failure boundary | SRS §3 · `components.md` C-14 · `nfr-design/logical-components.md` §1 |
| **Session store / token denylist / revocation store** | **None — ABSENT, and the absence is a recorded design fact.** There is **no session table, no token denylist and no refresh-token mechanism**; SRS §3.7 keeps the session or token table **not modelled**, and constraint 12 forbids introducing one for the logout. **Logout revokes nothing** | SRS §2.2 notes, §3.7 · `component-dependency.md` §11 constraint 12 · `services.md` §5.4 · `nfr-design/logical-components.md` §3 |
| **Password-hash storage** | **This unit's half of SECURITY-12.** The storage, the adaptive-hashing obligation and the breached-password check bind here; U-3 verifies the credential against `password_hash`. **The hashing algorithm, its work factor, the breached-password list and the brute-force mechanism are open parameters** | SRS §1.4, §3.1 · D-P1-19 · SECURITY-12 · `nfr-requirements.md` §5.1, §10 |
| **Object / file / document store** | **None.** D-P1-15 fixes that no PDF is stored, SRS §3.7 excludes the attachment or document store explicitly, and no approved source specifies object storage. The letter exists only as the response body of the request that asked for it | D-P1-15 · SRS §3.6, §3.7 · `u-7-…-nfr-design/logical-components.md` §3 |
| **Cache** | **None.** No approved source specifies a cache at any layer — no Redis, no in-memory cache, no HTTP cache directive | `nfr-design/logical-components.md` §3 · `nfr-design/nfr-design-patterns.md` §6 |
| **Index strategy** | **An open parameter carried from U-6.** SRS §1.2 reason 5 names only the paged-list implementation; no approved source names an index | SRS §1.2 reason 5 · FR-12 · `nfr-design-patterns.md` §4, §6 |
| **Result-size bound** | **Paging, structurally.** Every list response is `PagedResult<T>` — `{ items, page, pageSize, total }`. **The default `pageSize` and its maximum are open parameters** | SRS §2.1 · FR-12 · `nfr-requirements.md` §2, §10 |
| **Read replica / sharding / partitioning** | **None.** `nfr-requirements.md` §2 records that no sharding, partitioning or read-replica strategy is specified or implied | `nfr-requirements.md` §2 · SRS §1.2 |

---

## 5. Messaging Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Queue / message broker / event bus** | **None.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. **Every mutating endpoint on the approved surface is a synchronous `POST`** — there is no `PUT`, `PATCH` or `DELETE` anywhere in the system | SRS §2.1–§2.5 · `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §3 |
| **Event stream, webhook, server-initiated push** | **None.** The API never calls `web/`. There is no webhook, no event stream and no server-initiated push; the system is synchronous request-response end to end | `component-dependency.md` §6.1, §10, §11 · `nfr-design/nfr-design-patterns.md` §6 |
| **Background worker / scheduled job** | **None.** No approved source specifies one. **The migration runner is invoked, not scheduled** — no cron, scheduler or worker process exists | SRS §2.1–§2.5 · NFR-03 · `nfr-design/logical-components.md` §1 |
| **Dead-letter queue / retry queue** | **None — there is no queue to dead-letter into.** No retry, backoff or reconnection policy is specified by any approved source; D-P1-34 fixes the **scenarios**, not the mechanism | D-P1-34 · RESILIENCY-10 · `nfr-design/nfr-design-patterns.md` §6 |
| **Circuit breaker** | **None — not as a component.** RESILIENCY-10's circuit-breaker clause is a SHOULD for critical external dependencies, and this unit's only external dependency is PostgreSQL, reached in-process. **No approved source specifies a circuit breaker**; the pattern is recorded as applicable-in-principle with no configuration | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 · `nfr-design/logical-components.md` §3 |
| **Bulkhead** | **None — not as a separate component.** **The connection pool is the only pool the unit has**, and RESILIENCY-10's bulkhead clause is satisfied or not by that pool's configuration — whose size is an open parameter. No thread pool, worker pool or per-dependency isolation is specified | RESILIENCY-10 · `nfr-design/logical-components.md` §3 · `nfr-requirements.md` §2, §10 |

---

## 6. Networking Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Topology** | **One Docker Compose network.** The `api` container reaches PostgreSQL **by service name** over the Compose network; `web` reaches `api` the same way. **No approved source names the network or fixes a subnet** | SRS §1.1 · D-P1-31 · `component-dependency.md` §10 |
| **Published ports** | **`web`'s port for the browser and for `e2e/`, and `api`'s port for `web/` and for `e2e/`.** This unit publishes nothing of its own — it is in-process inside `api`. **Neither published port number is fixed by any approved source**, so both are **open parameters** | SRS §1.1 · SECURITY-07 · D-P1-31 · `component-dependency.md` §10 |
| **The database port** | **Never published to `0.0.0.0/0`.** Published to the host only if the local demo needs it. **PostgreSQL is never open to `0.0.0.0/0`** | SECURITY-07 · SRS §1.1 · `component-dependency.md` §10, §11 constraint 5 |
| **Inbound `0.0.0.0/0`** | **No, on the database.** SECURITY-07 requires deny-by-default and forbids an inbound `0.0.0.0/0` rule except for public-facing load balancers on 80/443 — and **no load balancer exists**, so that exception has no surface here | SECURITY-07 · `component-dependency.md` §11 constraint 5 · `aidlc-state.md` SECURITY-02 |
| **Load balancer / API gateway / CDN** | **None — and SECURITY-02 is N/A project-wide.** No load balancer, API gateway or CDN exists in this project, so the access-logging obligation on network intermediaries has no surface. **Load-balancer health-check integration is N/A** for the same reason | SECURITY-02 · RESILIENCY-06 · `aidlc-state.md` SECURITY-02 |
| **Firewall / security group / network ACL** | **No cloud firewall exists, and none is invented.** SECURITY-07's verification items name security groups, network ACLs, route tables, private subnets and NAT gateways — all cloud constructs, and there is no cloud. The equivalent posture is the Compose port-exposure discipline above | SECURITY-07 · D-P1-31, D-P1-32 · `component-dependency.md` §10 |
| **TLS termination** | **No termination point exists.** There is no load balancer and no gateway to terminate TLS at. SECURITY-01's TLS obligation applies to the **database connection**, which is this unit's; the browser-to-`web` path's transport is a **deployment value with no approved value** | SECURITY-01 · SECURITY-02 · SRS §1.4 · `nfr-design/nfr-design-patterns.md` §5 |
| **CORS** | **Closed — the web container's origin only, never `SameSite=None`, never `*` on an authenticated endpoint.** The policy is fixed and is U-3's to enforce; **the literal origin is a deployment value with no approved value** | SECURITY-08 · `component-dependency.md` §11 constraint 6 · `nfr-design/nfr-design-patterns.md` §5, §6 |
| **Credentials in `web/`** | **None.** The `web` container holds no connection string, driver or credential, so there are none to leak. **The `api` container is the only one that opens a database connection**, and the credential never leaves the server boundary | SECURITY-07 · `component-dependency.md` §11 constraints 3, 4 · `u-8-…-nfr-design/logical-components.md` §2 |
| **Timeouts and retries** | **The obligation is this unit's; the values are open here.** RESILIENCY-10's explicit-timeout obligation binds at this unit's pool, with the **pool size, statement timeout and connection ceiling all open parameters**. **No circuit breaker and no separate bulkhead is introduced** | RESILIENCY-10 · `nfr-design/nfr-design-patterns.md` §2 · `nfr-requirements.md` §2, §10 |
| **Rate limiting at the network edge** | **No edge exists.** The rate limit is **application-level, on the sign-in endpoint**, and it is U-3's. **No approved source fixes a rate, a window or a threshold** | SECURITY-11 · SRS §2.1 · `u-3-…-nfr-requirements.md` §5, §10 |
| **Where a failure becomes a response** | **C-15 — one place, in this unit.** No service chooses a status code; the boundary and C-15 do | `components.md` C-15 · `component-methods.md` §1.2, §1.3 · SECURITY-15 |

---

## 7. Monitoring Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Logging** | **This unit's log sink.** SECURITY-03 requires structured logging — timestamp, correlation ID, level, message, and never passwords, tokens or personal data — routed to a centralized log service; SECURITY-14 requires append-only or tamper-evident storage, a minimum 90-day retention and alerting. **The log destination, the retention period and the alert channel are open parameters** — no approved source names a product or a value | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-design/logical-components.md` §1, §4 |
| **What the other units contribute** | **The events, not the infrastructure.** SECURITY-14 names **repeated authentication failures, privilege escalation and authorization failures** as the high-value security events. U-3's boundary is where they are produced; **this unit's sink is where they are carried**. No log line is invented at any other unit | SECURITY-14 · `u-3-…-nfr-design/nfr-design-patterns.md` §5 · `nfr-requirements.md` §11.1 |
| **Metrics and dashboards** | **The obligation is fixed; the platform is not.** RESILIENCY-05 requires metrics, structured logs and a dashboard definition for the three Compose services. **No approved source names an observability platform, a dashboard tool or a metric**, and none is invented | RESILIENCY-05 · `nfr-design/nfr-design-patterns.md` §6 · `nfr-requirements.md` §11.2 |
| **Distributed tracing** | **N/A — the architecture is not multi-service.** RESILIENCY-05's tracing obligation applies to distributed systems with multiple services. The correlation ID is the substitute, and it is a log field, not a trace | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 · `nfr-design/nfr-design-patterns.md` §5 |
| **Health probes** | **Two probes, no path fixed — and this unit owns both.** RESILIENCY-06 is **Applicable**: a **shallow** health endpoint on `api/` confirming the process is running, and a **deep** health check verifying PostgreSQL connectivity. **Load-balancer integration is N/A** (no load balancer) and **synthetic monitoring is N/A** (no public-facing endpoint). **No health-endpoint path is fixed by any approved source** | RESILIENCY-06 · SECURITY-02 · D-P1-31 · `nfr-design/logical-components.md` §1, §4 |
| **Alarms** | **The obligation is fixed; the channel is not.** RESILIENCY-07 requires alarms for **database backup failure and error-rate degradation**. RESILIENCY-07 is **Applicable at project level** with no unit-specific surface. **No alarm channel or threshold is fixed by any approved source** | RESILIENCY-07 · `nfr-requirements.md` §11.2 · `aidlc-state.md` RESILIENCY-07 |
| **Resiliency assessment tooling** | **Not configured, and recorded as a future improvement.** RESILIENCY-07's verification allows the tooling to be configured **or documented as a future improvement**. No approved source names one, and the local Compose topology has no cloud-native equivalent | RESILIENCY-07 · D-P1-31, D-P1-32 |
| **Incident response and COE** | **Referenced, not re-asked.** Q32 → D-P1-33 fixes a lightweight incident response and COE process for project and demo issues only, seven stages in order. Per D-P1-35 it lives **in `aidlc-state.md` only**. No production on-call, no PagerDuty, no formal production alerting, no production-readiness commitment | D-P1-33 · D-P1-35 · RESILIENCY-15 · `aidlc-state.md` *Incident Response And Correction Of Errors (COE) Process* |
| **Rollback** | **Referenced, not re-asked.** Q29 → D-P1-29 fixes a documented manual rollback — Git reversion for code, tested reversal scripts for safe migrations, and a backup-and-restore runbook for destructive changes. **No automated deployment rollback**, because production deployment is outside the approved scope. Per D-P1-35 it lives in `aidlc-state.md` only | D-P1-29 · D-P1-35 · `aidlc-state.md` *Rollback Procedure (D-P1-29, D-P1-35)* |

---

## 8. Shared Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Is there shared infrastructure?** | **Yes — and it is the whole of the infrastructure.** All nine units run inside **three containers that no unit owns exclusively**. **This unit contributes the most of it**: the pool, the migration runner, the probes, the sink and the store's persistence posture are all reached by every other unit | D-P1-31 · `component-dependency.md` §10 · `nfr-design/logical-components.md` §1, §3 |
| **The shared artefact** | `aidlc-docs/construction/shared-infrastructure.md` — **one document for all nine units**, because the topology, the network, the volume, the pipeline and the resource-isolation position are shared. **This unit does not author it either** | `infrastructure-design.md` Step 6 · D-P1-31 |
| **Multi-tenancy** | **None.** The system serves **one company** — Acme Textiles. There is no tenant concept, no tenant identifier and no per-tenant isolation | `brd.md` · `prd.md` §3 · SRS §3 |
| **Resource isolation** | **Container boundaries, not per-unit quotas.** A unit is an **ownership boundary, not a runtime boundary** — U-2 and U-7 both live in `api/`'s `domain/`, and U-3 … U-7 all run in the same `api` process this unit's pool serves. **No per-unit resource quota, cgroup or namespace is specified by any approved source**, and none is invented | `unit-of-work.md` §5.5 · `component-dependency.md` §2 · D-P1-31 |
| **CI/CD pipeline** | **GitHub Actions, validation only.** It runs on pushes and pull requests and performs **install dependencies → lint checks → automated tests → build the API and Web applications**. It **does** run the Playwright `e2e/` suite, with the workflow providing the required test database and application environment. **No automatic production deployment, no deployment credentials, no production infrastructure** | D-P1-28 · D-P1-30 · SRS §7.1 · `aidlc-state.md` Open Item 10 |
| **The CI database service** | **A CI service container, not a fourth application container.** D-P1-30 requires the workflow to provide the test database and the application environment; the three-container topology is unchanged | D-P1-30 · D-P1-31 |
| **Is the CI runtime a performance concern?** | **No, and it does not touch D-P1-23.** A browser install plus a database service is materially slower than lint-and-test alone. That is a consequence of D-P1-30, not a product performance problem, and **the mentor's API 80% / web 65% coverage thresholds are unaffected** | D-P1-30 · D-P1-23 · NFR-17 |
| **What this unit contributes to the pipeline** | **Its own tests and its share of the coverage obligation** — 5 stories, 20 acceptance criteria and 20 checkpoints, measured against the mentor's **API 80% / web 65%** thresholds. **Its migration runner is invoked, never scheduled** | NFR-17 · `nfr-requirements.md` §8 · mentor Test rule 8 · NFR-03 |
| **Dependency scanner and SBOM** | **The obligation is fixed; the tool is not.** SECURITY-10 requires a dependency vulnerability scanner and an SBOM for production deployments. **No approved source names either**, and the SBOM clause has no production deployment here | SECURITY-10 · NFR-22 · `nfr-requirements.md` §5.6, §8, §10 |
| **Secrets manager** | **Not named.** SECURITY-12 requires the discipline — credentials come from local environment configuration, never committed — and **no secrets-manager product is named by any approved source**. `.env.example` is committed; `.env` never is | SECURITY-12 · D-P1-19 · NFR-05 · `nfr-design/logical-components.md` §3 |
| **Test runner** | **Not chosen at this stage.** Jest or Vitest remains a Construction-stage implementation detail. The property-based testing framework is **`fast-check`**, selected at NFR Requirements; **this stage references it and does not re-decide it** | `tech-stack-decisions.md` §4 · `execution-plan.md` · PBT-09 |

---

## 9. The infrastructure this stage does not introduce

**Each row states what the workflow's categories ask about, and why this unit has none.**

| Component | Introduced? | Why |
|---|---|---|
| **A fourth container** | **No — and none may be introduced** | D-P1-31 fixes three containers, and `component-dependency.md` §11 constraint 9 forbids a fourth. `e2e/` is not a container, and this unit runs in-process inside `api` |
| **Queue / message broker / background worker** | **No** | No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. Every mutating endpoint on the approved surface is a synchronous `POST`, and the migration runner is **invoked, not scheduled** |
| **Cache** | **No** | No approved source specifies a cache at any layer — no Redis, no in-memory cache and no HTTP cache directive. No sharding, partitioning or read-replica strategy is specified or implied |
| **Circuit breaker** | **No — not as a component** | RESILIENCY-10's clause is a SHOULD for critical external dependencies, and the unit's only external dependency is PostgreSQL, reached in-process. The pattern is recorded as applicable-in-principle with no configuration |
| **Bulkhead** | **No — not as a separate component** | The **connection pool is the only pool the unit has**, and RESILIENCY-10's bulkhead clause is satisfied or not by that pool's configuration — whose size is an open parameter. No thread pool, worker pool or per-dependency isolation is specified |
| **Session store / token denylist / refresh-token mechanism** | **No — and the absence is a recorded design fact** | There is **no session table, no token denylist and no refresh-token mechanism**; SRS §3.7 keeps the session or token table not modelled, and constraint 12 forbids introducing one for the logout. **Logout revokes nothing** |
| **Object, file or document store** | **No** | D-P1-15 fixes that no PDF is stored, SRS §3.7 excludes the attachment or document store explicitly, and no approved source specifies object storage |
| **Secrets manager** | **Not named** | SECURITY-12 requires the discipline and forbids hardcoded credentials; the approved position is that initial passwords come from local environment configuration. **No secrets-manager product is named by any approved source** |
| **Observability platform** | **No** | RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are this unit's **obligations** — but **no platform, dashboard tool or alarm channel is named by any approved source** |
| **Resiliency assessment tooling** | **No — documented as a future improvement** | RESILIENCY-07's verification allows the tooling to be configured **or documented as a future improvement**. No approved source names one, and the local Compose topology has no cloud-native equivalent |
| **Fixture store / test-data service** | **No** | D-P1-30 records that the workflow must provide the test database and the application environment. **No fixture store, snapshot mechanism or test-data service is specified by any approved source** |
| **Load balancer / API gateway / CDN** | **No — and SECURITY-02 is N/A project-wide** | No load balancer, API gateway or CDN exists in this project |
| **Container registry / cluster / orchestrator** | **No** | D-P1-31 places container registries, clusters and Kubernetes out of scope |
| **Auto-scaling / HA / multi-region / failover** | **No** | D-P1-26 records no HA, no multi-region and no automated failover; D-P1-31 fixes one instance of each Compose service; D-P1-32 records that regional topology does not apply |

**Sources for this section.** `nfr-design/logical-components.md` §1, §3 · `nfr-design/nfr-design-patterns.md` §2, §4, §5, §6 · `nfr-requirements.md` §2, §3, §4, §5, §10, §11 · `tech-stack-decisions.md` §2, §4 · SRS §2.1–§2.5, §3.6, §3.7, §7.4 · `component-dependency.md` §6.1, §10, §11 · `services.md` §5.4 · D-P1-15, D-P1-25, D-P1-26, D-P1-27, D-P1-28, D-P1-29, D-P1-30, D-P1-31, D-P1-32, D-P1-34 · SECURITY-01, SECURITY-02, SECURITY-03, SECURITY-10, SECURITY-12, SECURITY-14 · RESILIENCY-05, RESILIENCY-06, RESILIENCY-07, RESILIENCY-10, RESILIENCY-12, RESILIENCY-13 · `aidlc-state.md` SECURITY-02, RESILIENCY-08.

---

## 10. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **A cloud provider, a region or a cloud service** | No approved source names one; D-P1-31 and D-P1-32 fix a local Compose environment |
| **A container resource limit value, a base image or a version tag** | RESILIENCY-09, SECURITY-09 and SECURITY-10 require the discipline; no approved source fixes the value |
| **The environment variable names for the initial passwords** | D-P1-19 fixes the source — local environment configuration — and no approved source names a variable |
| **The connection-pool size, statement timeout and connection ceiling** | RESILIENCY-10 requires the timeout; no approved value exists |
| **The migration files and their application** | NFR-03 requires migrations; creation and application remain **under the user's control** |
| **The volume's name, mount path and driver** | No approved source names a volume, a mount path or a driver |
| **The encryption-at-rest mechanism, key service or certificate source** | SECURITY-01 requires the obligation; no approved source names a mechanism |
| **The backup schedule, retention period and validation cadence** | RESILIENCY-12 requires the practice; no approved source fixes the numbers |
| **The restore runbook's executable content** | Written when the migrations are authored; D-P1-29 requires the runbook, not a script |
| **A retry, backoff or reconnection policy** | D-P1-34 fixes the scenarios, not the mechanism |
| **The log destination, retention period and alert channel** | SECURITY-03 and SECURITY-14 require the practice; no approved source fixes the values |
| **The health-endpoint path** | RESILIENCY-06 requires the endpoint; no approved source fixes the path |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one |
| **The published `web` and `api` port numbers, and the network name and subnet** | Deployment values with no approved value |
| **The CORS origin value** | The **policy** is fixed and is **U-3's** — only the web container's origin, never `SameSite=None` — but the literal origin is a deployment value, and no approved source assigns the unit that writes it |
| **The hashing algorithm and its work factor** | SECURITY-12 requires adaptive hashing; no approved value |
| **The breached-password list and the brute-force mechanism** | SECURITY-12 requires both; no approved source names a source or a mechanism |
| **Whether MFA applies to any role** | SECURITY-12 requires MFA support for administrative accounts; no approved source states whether this project has an administrative tier |
| **The index strategy** | SRS §1.2 reason 5 names the paged-list implementation; no approved source names an index |
| **The default `pageSize` and its maximum** | No approved value |
| **A session store, token denylist or refresh-token mechanism** | No approved source specifies one; the absence is a recorded Gate H design fact |
| **A queue, a cache, a circuit breaker, a bulkhead, a sharding strategy or a read replica** | No approved source specifies any of them |
| **A secrets-manager product** | SECURITY-12 requires the discipline; no approved source names a product |
| **The dependency vulnerability scanner and SBOM tool** | SECURITY-10 requires one; no approved source names it |
| **The test-runner choice** | Construction-stage implementation detail |
| **The `fast-check` version** | No dependency file is written at this stage |
| **Coverage for `POST /api/auth/logout`** | **Open Item 25.** No story, criterion or checkpoint is created, and this stage does not fill the gap |
| **Whether the Gate F endpoint-coverage tables are amended from sixteen to seventeen** | `application-design.md` §8.3 reports them as affected and left unmodified — **the user's call** |
| **Production readiness** | D-P1-25 — completion is an acceptance state, not an operational state |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |

---

## 11. Extension compliance

### 11.1 Security Compliance

| Rule | Status at this unit |
|---|---|
| **SECURITY-01** Encryption at rest and in transit | **Applicable — allocated at NFR Requirements §5 and patterned at NFR Design §5.** No storage resource is defined without an encryption configuration block; the database connection requires TLS 1.2+ and no unencrypted protocol. **The mechanism, the key service and the certificate source are open parameters** |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| **SECURITY-03** Application-level logging | **Applicable — allocated at NFR Requirements §5.4 and patterned at NFR Design §5.** Structured logging routed to a centralized log service: timestamp, correlation ID, level, message, and never passwords, tokens or personal data. **The log sink is this unit's component** |
| SECURITY-04 HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| SECURITY-05 Input validation | **Not this unit's primary surface** — U-4 owns the 422 contract. This unit's surface is the persistence boundary |
| **SECURITY-06** Least-privilege access policies | **Applicable — allocated at NFR Requirements §5.4 and patterned at NFR Design §5.** The `api` container is the only one that opens a database connection, and no `api/` module may import another module's repository |
| **SECURITY-07** Restrictive network configuration | **Applicable — allocated at NFR Requirements §5 and patterned at NFR Design §5.** Deny-by-default; only the ports the demo needs are published; **PostgreSQL is never open to `0.0.0.0/0`**; `web/` holds no database credential |
| **SECURITY-08** Application-level access control | **Applicable — allocated at NFR Requirements §5.2, §5.3, §5.4 and patterned at NFR Design §5.** The CORS policy is closed; the credential never leaves the server boundary |
| **SECURITY-09** Security hardening | **N/A at this stage — not a blocking finding.** Every verification criterion names an artifact Infrastructure Design does not produce and is not authorized to produce: configuration files, environment variables, IaC templates, deployed sample applications, directory-listing configuration and runtime, framework and OS-image versions. **This is N/A at Infrastructure Design only** — `core-workflow.md` lines 45–46 (*"Rules that are not applicable to the current stage should be marked as N/A in the compliance summary (this is not a blocking finding)"*) and `security-baseline.md` line 15 (*"If a SECURITY rule is not applicable to the current project… mark it as N/A in the compliance summary — this is not a blocking finding"*). **The rule is not compliant and not resolved.** **The obligations remain allocated and unverified:** allocated at NFR Requirements §5 and patterned at NFR Design §5. **Allocated and addressed at design:** error handling — the generic failure answers with no stack trace, no internal path, no framework version and no database detail (C-15). **Allocated and unaddressed:** no default credentials · minimal installation with no sample application or documentation endpoint · directory listing disabled · patch management. **No runtime, framework, base image or OS image exists.** **The base image and version are open parameters**, and whether the seed passwords constitute default credentials is **an open question** — `aidlc-state.md` Open Item 31. **Verification is mandatory at Code Generation (Generation) and Build and Test; a failure there is a blocking security finding** |
| **SECURITY-10** Software supply chain | **N/A at this stage — not a blocking finding.** Every verification criterion names an artifact Infrastructure Design does not produce and is not authorized to produce: a committed lock file, a vulnerability-scanning step in CI/CD or build instructions, a dependency inventory, a Dockerfile and a CI configuration. **This is N/A at Infrastructure Design only** — `core-workflow.md` lines 45–46 and `security-baseline.md` line 15. **The rule is not compliant and not resolved.** **The obligations remain allocated and unverified:** pinned tool versions, verified base images, no `latest` tags, a committed lock file, no high or critical vulnerabilities, no unused dependencies, official or verified registries only, and an SBOM for production deployments. **No `package.json`, lock file, `Dockerfile` or CI configuration exists**, so no verification criterion can be met. **The dependency scanner, the SBOM tool and the base image are open parameters**. **Verification is mandatory at Code Generation (Generation) and Build and Test; a failure there is a blocking security finding** |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in rate limiting. This unit's contribution is that no queue, cache or worker exists to widen the surface |
| **SECURITY-12** Authentication and credential management | **Applicable — allocated at NFR Requirements §5.1 and patterned at NFR Design §5.** The **storage** half — the hash, the adaptive-hashing obligation and the breached-password check — is this unit's. **The algorithm, work factor, breached-password list, brute-force mechanism and MFA applicability are open parameters** |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields (D-P1-24) |
| **SECURITY-14** Alerting and monitoring | **Applicable — allocated at NFR Requirements §5 and patterned at NFR Design §5.** Append-only or tamper-evident log storage, a minimum 90-day retention, and alerting for repeated authentication failures, privilege escalation and authorization failures. **The destination, retention period and alert channel are open parameters** |
| **SECURITY-15** Exception handling and fail-safe defaults | **Applicable — allocated at NFR Requirements §5 and patterned at NFR Design §5.** **C-15 is this unit's component**: one global handler, one place a failure becomes a response, no stack trace and no database message, and resources released |

**SECURITY-09 and SECURITY-10 are N/A at Infrastructure Design, and neither is compliant.** Every verification criterion of both rules names an artifact this stage does not produce and is not authorized to produce — a lock file, a Dockerfile, a CI configuration, configuration files, environment variables, IaC templates, deployed sample applications, directory-listing configuration, and runtime, framework and OS-image versions. Under `core-workflow.md` lines 45–46 a rule not applicable to the current stage is marked N/A and *"(this is not a blocking finding)"*; `security-baseline.md` line 15 says the same of N/A. **This is a stage-applicability determination, not a resolution, not a deferral and not a waiver: both rules' obligations remain allocated and unverified, and neither is marked compliant.** **No other rule is non-compliant at this unit.** **Verification of both rules is mandatory at Code Generation (Generation) and Build and Test, and a failure at either stage is a blocking security finding under `security-baseline.md` §Default Enforcement.**

### 11.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 Critical workload identification | **Project-level** — the classification of `api/`, `web/` and PostgreSQL is shared infrastructure, written once in `shared-infrastructure.md` |
| RESILIENCY-02 Availability and recovery targets | **Guidance** — answered by Q26 → D-P1-26. **No RTO, no RPO, no guaranteed recovery objective, best-effort recovery.** RESILIENCY-12's *"according to the defined RPO"* therefore has **no defined RPO to be according to**, and that absence is recorded rather than filled. **No target is invented** |
| RESILIENCY-03 Change management process | **Guidance** — answered by Q27 → D-P1-27. **Exempt — N/A**; no CAB, no change gate |
| RESILIENCY-04 Automated deployment and rollback | **Guidance** — answered by Q28 → D-P1-28, Q29 → D-P1-29, Q30 → D-P1-31. **No automated deployment and no automated rollback.** The rollback is a documented manual procedure recorded in `aidlc-state.md` only |
| **RESILIENCY-05** Monitoring and alerting | **Applicable — project-level.** Metrics, structured logs and a dashboard definition for the three Compose services are required; **no platform, dashboard tool or metric is named by any approved source.** Distributed tracing is **N/A — the architecture is not multi-service** |
| **RESILIENCY-06** Health checks | **Applicable — this unit owns both probes.** A shallow check confirming the `api/` process runs and a deep check verifying PostgreSQL connectivity. **Load-balancer integration is N/A** and **synthetic monitoring is N/A**. **No health-endpoint path is fixed by any approved source** |
| **RESILIENCY-07** Resiliency monitoring | **Applicable — project-level.** Alarms for database backup failure and error-rate degradation are required; **no channel or threshold is fixed by any approved source.** The resiliency assessment tooling is **documented as a future improvement** |
| RESILIENCY-08 Multi-zone and multi-region topology | **N/A project-wide** — no cloud region, cluster or production environment exists (D-P1-25, D-P1-26, D-P1-31, D-P1-32) |
| RESILIENCY-09 Auto-scaling and capacity management | **Guidance** — answered by Q30 → D-P1-31. **No auto-scaling is configured**; the practical expression is container resource limits, whose values are open |
| **RESILIENCY-10** Dependency isolation and circuit breaking | **Applicable — the pool is this unit's.** The explicit-timeout obligation binds at this unit's pool, with the pool size, statement timeout and connection ceiling all open. **No circuit breaker and no separate bulkhead is introduced** |
| RESILIENCY-11 DR strategy selection | **Guidance** — driven by the Q26 answer, D-P1-26. **No DR strategy beyond best-effort practice** |
| **RESILIENCY-12** Data backup and replication | **Applicable — this unit's store.** Automated PostgreSQL backups, a retention policy, encrypted backups at rest and a documented validation process through test restores. **No schedule, retention period or validation cadence is fixed by any approved source.** Cross-region replication is **not applicable** — there is no second region (D-P1-32) |
| **RESILIENCY-13** Failover and recovery procedures | **Applicable — this unit's restore runbook.** A restore runbook and failback from backup are required. **No failover** — D-P1-26 records no automated failover |
| RESILIENCY-14 Chaos engineering and DR testing | **Guidance** — answered by Q33 → D-P1-34. Limited design-time scenarios — restarting a stopped application container, handling temporary database unavailability, verifying reconnection; no DR schedule, chaos infrastructure or recovery guarantee |
| RESILIENCY-15 Incident response and correction of errors | **Guidance** — answered by Q32 → D-P1-33. A lightweight process for project and demo issues only, recorded in `aidlc-state.md` only |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 11.3 PBT Compliance

**Infrastructure Design is not a PBT stage.** Per `property-based-testing.md`, the PBT obligations bind at Functional Design (PBT-01), NFR Requirements (PBT-09), Code Generation (PBT-01…PBT-10) and Build and Test (PBT-08).

| Rule | Status at this unit |
|---|---|
| **PBT-09** Framework selection | **Compliant — referenced, not re-decided.** `fast-check` was selected and recorded in this unit's `tech-stack-decisions.md` §4. **This stage does not re-open the selection** |
| PBT-01, -02, -03, -04, -05, -06, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See U-2's `nfr-requirements.md` §8.1. **Two property tables exist and disagree, and which is authoritative is not decided** — both are preserved unchanged; see `shared-infrastructure.md` §13.3 and `aidlc-state.md` Open Item 31.

---

**End of `infrastructure-design.md` for U-1.**
