# Infrastructure Design — U-4 Employee Leave

**Stage:** Construction — Infrastructure Design
**Unit:** U-4 Employee Leave
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-4-employee-leave-infrastructure-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-4-employee-leave/infrastructure-design/deployment-architecture.md`
**Owns:** **C-4** Leave Requests (employee) · **C-5** Balances (employee) · **S-3** `EmployeeRequestsService` · **S-4** `EmployeeBalancesService`
**Transactions:** **T-1** Submission · **T-3** Cancellation · **Depends on:** U-1, U-2, U-3

> This document **maps this unit's approved logical components to infrastructure**. It creates **no requirement, no decision and no target**. Every position below is read from an approved artefact, a closed decision or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.

---

## 1. What this document is

NFR Design named **one** logical component at this unit. Infrastructure Design gives it its **place** — where it runs, what it answers, what it reaches and what it may not reach — and records the infrastructure this unit uses but does not own.

| | |
|---|---|
| **The logical components this unit maps** | **One** — the **validation pipe**: the boundary component that validates every request body before it reaches a rule or a repository, and that owns the **422 contract** — `nfr-design/logical-components.md` §1 |
| **Where it runs** | **In-process inside the `api` container.** No fourth container, no separate service, no edge |
| **What this unit adds to the topology** | **Nothing.** It is compiled into the `api` image and reached through the same published `api` port every other API unit uses |
| **Gate F baseline** | 23 stories · 106 acceptance criteria · 106 numbered checkpoints — **the largest in the project** |
| **Unit boundary conditions** | 14 — `unit-of-work.md` §6.3.4 |
| **The one write it must never make** | `used_days`. U-4 **reads** the balance in `preview`, `submit` and `listOwn`; the only write in the system is in U-5 |
| **The governing workflow** | `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/infrastructure-design.md` — its seven categories are the section order below |

**The three-container topology is fixed and is not redrawn here.** `web`, `api` and PostgreSQL, and no fourth; `e2e/` is not a container (D-P1-31 · `component-dependency.md` §10, §11 constraint 9). The shared topology is written once, for all nine units, in `aidlc-docs/construction/shared-infrastructure.md`.

---

## 2. Deployment Environment

| Aspect | Position | Source |
|---|---|---|
| **Deployment target** | **Docker Compose, for the local demo environment only.** The frontend, backend API and PostgreSQL each run in a separate container. **Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope.** No production deployment commitment is introduced | D-P1-31 · D-P1-01 · SRS §1.1, §7.1 |
| **Cloud provider** | **None — and none may be named.** The workflow's Step 2 asks the stage to map components to actual services, and **no approved source names a cloud provider**. The environment is a developer machine running Compose | D-P1-31 · D-P1-32 · `infrastructure-design.md` Step 2 |
| **Regional or multi-zone topology** | **N/A project-wide.** RESILIENCY-08 is recorded N/A — no cloud region, cluster or production environment exists | RESILIENCY-08 · D-P1-32 · `aidlc-state.md` RESILIENCY-08 |
| **Environments** | **One — the local demo environment.** No staging, no production, no preview environment is named by any approved source. D-P1-28's pipeline is validation only and deploys nowhere | D-P1-31 · D-P1-28 · D-P1-25 |
| **Where this unit deploys** | **Inside the `api` container.** C-4, C-5, S-3 and S-4 are `api/` components; the unit is compiled into the same image and started by the same `docker compose up` | D-P1-31 · `unit-of-work.md` §5.3 · NFR-04 · SRS §7.1 |
| **Environment configuration** | **The unit reads none.** The `.env.example`-committed / `.env`-never-committed discipline binds at U-1 and U-3; this unit handles no credential, key or token | SECURITY-12 · D-P1-19 · NFR-05 · `nfr-requirements.md` §11.1 |
| **Production readiness** | **Not claimed.** Completion is an acceptance state, not an operational state | D-P1-25 · SRS §7.4 |
| **Change management** | **Exempt — N/A.** No CAB, no change gate; the rationale is documented | D-P1-27 · SRS §7.4 |

---

## 3. Compute Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Containers** | **Exactly three — `web`, `api` and PostgreSQL — and no fourth.** This unit adds none. **`e2e/` is not a container** | D-P1-31 · D-P1-01 · `component-dependency.md` §10, §11 constraint 9 |
| **Instances** | **One of each service.** No replica count and no horizontal scale-out is specified by any approved source | D-P1-31 · RESILIENCY-09 |
| **Auto-scaling** | **None, and its absence is a recorded position.** RESILIENCY-09's practical expression is container resource limits and documented upstream limits, and no auto-scaling is configured because there is no cluster and one instance of each service | RESILIENCY-09 · D-P1-31 · `aidlc-state.md` RESILIENCY-09 |
| **Resource limits** | **The obligation is fixed; the values are not.** RESILIENCY-09's practical expression is a CPU and memory ceiling per container. **No approved source fixes a CPU or memory value**, so the limits are an **open parameter** at project level. **No per-unit quota is specified, and none is invented** — a unit is an ownership boundary, not a runtime boundary | RESILIENCY-09 · `unit-of-work.md` §5.5 · `nfr-requirements.md` §2, §10 |
| **Sizing / capacity target** | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. The scope of roughly 120 employees and 8 managers is a scope statement, not a capacity target | D-P1-23 · `nfr-requirements.md` §2 · `aidlc-state.md` Open Item 8 |
| **Base image and runtime version** | **The obligation is fixed; the tag is not.** SECURITY-09 requires current, supported runtime and framework versions; SECURITY-10 requires pinned tool versions and verified base images, with no `latest` tags in production Dockerfiles or CI configurations. **No approved source names a base image or a version** | SECURITY-09, SECURITY-10 · `nfr-requirements.md` §5, §10 |
| **Container registry** | **None.** D-P1-31 places container registries out of scope. Images are built locally by Compose from the project's own Dockerfiles | D-P1-31 |
| **Processes, workers, threads** | **None added.** No approved source specifies a worker, a thread pool or a background process anywhere in the system. **T-1** and **T-3** are in-process transaction boundaries opened by the service method, and the preview takes **no transaction at all** | SRS §2.1–§2.5 · `component-dependency.md` §6.5, §11 constraint 10 · `business-logic-model.md` §4.2, §5, §6 |
| **Where the validation pipe runs** | **In-process inside `api`, at the boundary** — before the request body reaches a rule or a repository. There is no gateway and no edge to validate at | `nfr-design/logical-components.md` §1, §2 · `tech-stack-decisions.md` §2 · SECURITY-02 · NFR-07 |

---

## 4. Storage Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Database** | **PostgreSQL**, reached through the Node.js ORM layer of the NestJS API in `api/`, running as a container in the Docker Compose topology. The five reasons are SRS §1.2's and are not re-opened | D-P1-01 · NFR-02 · SRS §1.1, §1.2, §1.3 |
| **Who owns the connection** | **U-1.** The six repositories, the connection pool and the migration runner are all U-1's. **The `api` container is the only one that opens a database connection**, and inside it the connection is U-1's pool. No file in this unit holds a connection string, a driver or a credential | SRS §1.1 · `component-dependency.md` §11 constraint 4 · `nfr-design/logical-components.md` §1, §3 |
| **Schema** | **Migrations, with invented seed data loaded so the app can be tried at once** — NFR-03's obligation, and U-1's migration runner. Creation and application of the migration files remain under the user's control | NFR-03 · mentor Build line 3 · `unit-of-work.md` §5.3 · `nfr-design/logical-components.md` §1 |
| **What this unit writes** | **Exactly three accessors, in two transactions.** `LeaveRequestRepository.insert` and `LeaveRequestYearSplitRepository.insertMany` inside **T-1**; `LeaveRequestRepository.updateStatus` inside **T-3**. **The unit never writes `used_days`** | `business-logic-model.md` §5, §6 · `business-rules.md` §1 rows 3, 5, 14 · `unit-of-work.md` §3.4 |
| **Volume, backup, restore** | **U-1's.** RESILIENCY-12 and RESILIENCY-13 bind at U-1's store; the unit writes through U-1's repositories and holds no data of its own | RESILIENCY-12, RESILIENCY-13 · `nfr-design/logical-components.md` §3 · `nfr-requirements.md` §11.2 |
| **Encryption at rest and in transit** | **U-1's.** SECURITY-01's obligations bind at the store, and SRS §1.4 fixes that connections must use TLS. **No approved source names a key service, a certificate source or a volume-encryption mechanism**, and none is invented | SECURITY-01 · SRS §1.4 · `nfr-design/logical-components.md` §3 |
| **RPO / data-loss window** | **None defined.** D-P1-26 records no RTO, no RPO, no guaranteed recovery objective and best-effort recovery. The absence is recorded rather than filled | D-P1-26 · `aidlc-state.md` Open Item 9 |
| **Cache** | **None.** No approved source specifies a cache at any layer. The unit's structural choice is **one shared calculation path** — `preview` and `submit` call the same `domain/` functions — not a cache | `nfr-design/logical-components.md` §3 · `nfr-design-patterns.md` §4 · `tech-stack-decisions.md` §3 |
| **Object / file / document store** | **None.** D-P1-15 fixes that no PDF is stored, SRS §3.7 excludes the attachment or document store explicitly, and **this unit contains no letter component** — U-7 depends on U-4, and the dependency never runs the other way | D-P1-15 · SRS §3.6, §3.7 · `unit-of-work.md` §3.4 |
| **Index strategy** | **An open parameter carried from U-6.** SRS §1.2 reason 5 names only the paged-list implementation; no approved source names an index | SRS §1.2 reason 5 · FR-12 · `nfr-design-patterns.md` §4, §6 · `aidlc-state.md` Open Item 28 item 10 |
| **Result-size bound** | **Paging, structurally.** Every list response is `PagedResult<T>` — `{ items, page, pageSize, total }`. **The default `pageSize` and its maximum are open parameters** | SRS §2.1 · FR-12 · `nfr-requirements.md` §2, §10 |

---

## 5. Messaging Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Queue / message broker / event bus** | **None.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. **Every mutating endpoint on the approved surface is a synchronous `POST`** — there is no `PUT`, `PATCH` or `DELETE` anywhere in the system | SRS §2.1–§2.5 · `component-dependency.md` §6.1, §10, §11 · `tech-stack-decisions.md` §4 · `nfr-design/logical-components.md` §3 |
| **Event stream, webhook, server-initiated push** | **None.** The API never calls `web/`. There is no webhook, no event stream and no server-initiated push; the system is synchronous request-response end to end | `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §2 |
| **Background worker / scheduled job** | **None.** No approved source specifies one. The preview is a synchronous read that creates nothing, takes no transaction and has no side effect to defer | SRS §2.1–§2.5 · `business-logic-model.md` §4.2 · `business-rules.md` §1 row 7 |
| **Dead-letter queue / retry queue** | **None — there is no queue to dead-letter into.** D-P1-34 fixes the **scenarios**, not the mechanism; the reconnection mechanism is an open parameter carried from U-1 | D-P1-34 · RESILIENCY-10 · `nfr-design-patterns.md` §2 |
| **Rate limit or debounce on the preview endpoint** | **None specified, and none invented.** The rate limit in this project is **application-level, on the sign-in endpoint**, and it is U-3's. **No approved source fixes a rate, a window or a threshold** | `nfr-requirements.md` §3, §10 · `nfr-design-patterns.md` §4, §6 · SECURITY-11 · SRS §2.1 |
| **Circuit breaker** | **None — not as a component.** RESILIENCY-10's circuit-breaker clause is a SHOULD and the unit's only external dependency is PostgreSQL, reached in-process through U-1. **No approved source specifies a circuit breaker** | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 · `nfr-design/logical-components.md` §3 |
| **Bulkhead** | **None — not as a separate component.** The connection pool is U-1's and is the only pool in the system; **its size is an open parameter** | RESILIENCY-10 · `nfr-design/logical-components.md` §3 · `aidlc-state.md` Open Item 28 item 1 |

---

## 6. Networking Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Topology** | **One Docker Compose network.** The `api` container reaches PostgreSQL **by service name** over the Compose network; `web` reaches `api` the same way. **No approved source names the network or fixes a subnet** | SRS §1.1 · D-P1-31 · `component-dependency.md` §10 |
| **Published ports** | **`web`'s port for the browser and for `e2e/`, and `api`'s port for `web/` and for `e2e/`.** This unit publishes nothing of its own — it is in-process inside `api`. **The published `web` port number is a deployment value with no approved value** | SRS §1.1 · SECURITY-07 · D-P1-31 · `component-dependency.md` §10 · `aidlc-state.md` Open Item 29 |
| **The database port** | **Never published to `0.0.0.0/0`.** Published to the host only if the local demo needs it. **PostgreSQL is never open to `0.0.0.0/0`** | SECURITY-07 · SRS §1.1 · `component-dependency.md` §10, §11 constraint 5 |
| **Inbound `0.0.0.0/0`** | **No, on the database.** SECURITY-07 requires deny-by-default and forbids an inbound `0.0.0.0/0` rule except for public-facing load balancers on 80/443 — and **no load balancer exists**, so that exception has no surface here | SECURITY-07 · `component-dependency.md` §11 constraint 5 · `aidlc-state.md` SECURITY-02 |
| **Load balancer / API gateway / CDN** | **None — and SECURITY-02 is N/A project-wide.** No load balancer, API gateway or CDN exists in this project, so the access-logging obligation on network intermediaries has no surface | SECURITY-02 · `aidlc-state.md` SECURITY-02 · `nfr-design/logical-components.md` §3 |
| **Firewall / security group / network ACL** | **No cloud firewall exists, and none is invented.** SECURITY-07's verification items name cloud constructs, and there is no cloud. The equivalent posture is the Compose port-exposure discipline above | SECURITY-07 · D-P1-31, D-P1-32 · `component-dependency.md` §10 |
| **TLS termination** | **No termination point exists.** There is no load balancer and no gateway to terminate TLS at. SECURITY-01's TLS obligation applies to the **database connection**, which is U-1's; the browser-to-`web` path's transport is a **deployment value with no approved value** | SECURITY-01 · SECURITY-02 · SRS §1.4 |
| **CORS** | **Closed — the web container's origin only, never `SameSite=None`, never `*` on an authenticated endpoint.** The policy is fixed; **the literal origin is a deployment value with no approved value** | SECURITY-08 · `component-dependency.md` §11 constraint 6 · `aidlc-state.md` Open Item 29 |
| **Credentials in `web/`** | **None.** The `web` container holds no connection string, driver or credential, so there are none to leak. **The working-day rule is backend-only** and there is **no shared package between `api/` and `web/`** | SECURITY-07 · `component-dependency.md` §11 constraints 3, 4 · `unit-of-work.md` §6.3.4 row 13 · `nfr-requirements.md` §5.4 |
| **Timeouts and retries** | **The obligation is U-1's; the value is open there.** RESILIENCY-10's explicit-timeout obligation binds at U-1's pool, with the pool size, statement timeout and connection ceiling all open | RESILIENCY-10 · `nfr-design-patterns.md` §2 · `aidlc-state.md` Open Item 28 item 1 |
| **The request-body surface this unit owns** | **The 422 contract, at the boundary.** A malformed body or a missing field answers **422 naming the bad field**; `end_date` before `start_date` answers **422 naming `end_date`**. The payload is `{ code, message, field? }`, and the optional `field` is what lets UX-02 put the error beside the field that caused it | `tech-stack-decisions.md` §2 · NFR-07 · SECURITY-05 · SRS §2.1, §2.3 · UX-02 · `component-methods.md` §1.1 |
| **The request body size limit** | **An open parameter.** SECURITY-05 requires **a request body size limit** and **field-length ceilings**; **no approved source fixes either value**. The obligation binds; the number does not | SECURITY-05 · `nfr-requirements.md` §5.1, §10 · `nfr-design/logical-components.md` §1, §4 · `tech-stack-decisions.md` §2, §6 · `aidlc-state.md` Open Item 28 item 8 |
| **Where a failure becomes a response** | **C-15 — one place, in U-1.** No service chooses a status code; the boundary and C-15 do | `components.md` C-15 · `component-methods.md` §1.2, §1.3 · `business-logic-model.md` §8 |

---

## 7. Monitoring Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Logging** | **U-1's log sink.** SECURITY-03 requires structured logging — timestamp, correlation ID, level, message, and never passwords, tokens or personal data — routed to a centralized log service; SECURITY-14 requires append-only or tamper-evident storage, a minimum 90-day retention and alerting. **No log line is invented at this unit**, and no personal datum is written to one | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-requirements.md` §11.1 · `nfr-design/logical-components.md` §3 |
| **Log destination, retention, alert channel** | **Open parameters at U-1.** No approved source names a product or a value | `nfr-design/logical-components.md` §3, §4 · `aidlc-state.md` Open Item 28 item 3 |
| **Metrics and dashboards** | **Project-level, with no unit-specific surface.** RESILIENCY-05 requires metrics, structured logs and a dashboard definition for the three Compose services. **No approved source names an observability platform, a dashboard tool or a metric** | RESILIENCY-05 · `nfr-design-patterns.md` §6 · `nfr-requirements.md` §11.2 |
| **Distributed tracing** | **N/A — the architecture is not multi-service.** RESILIENCY-05's tracing obligation applies to distributed systems with multiple services. The correlation ID is the substitute, and it is a log field, not a trace | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 · `nfr-design-patterns.md` §5 |
| **Health probes** | **U-1's.** RESILIENCY-06's shallow probe on `api/` and deep probe verifying PostgreSQL connectivity bind at U-1. **No health-endpoint path is fixed by any approved source.** The unit has no process of its own to probe | RESILIENCY-06 · `nfr-design/logical-components.md` §3 · `nfr-requirements.md` §11.2 |
| **Alarms** | **Project-level, with no unit-specific surface.** RESILIENCY-07 requires alarms for database backup failure and error-rate degradation. **No alarm channel or threshold is fixed by any approved source** | RESILIENCY-07 · `nfr-requirements.md` §11.2 · `aidlc-state.md` RESILIENCY-07 |
| **Incident response and COE** | **Referenced, not re-asked.** Q32 → D-P1-33 fixes a lightweight incident response and COE process for project and demo issues only, seven stages in order. Per D-P1-35 it lives **in `aidlc-state.md` only**. No production on-call, no PagerDuty, no formal production alerting, no production-readiness commitment | D-P1-33 · D-P1-35 · RESILIENCY-15 · `aidlc-state.md` *Incident Response And Correction Of Errors (COE) Process* |
| **Rollback** | **Referenced, not re-asked.** Q29 → D-P1-29 fixes a documented manual rollback — Git reversion for code, tested reversal scripts for safe migrations, and a backup-and-restore runbook for destructive changes. **No automated deployment rollback**, because production deployment is outside the approved scope. Per D-P1-35 it lives in `aidlc-state.md` only | D-P1-29 · D-P1-35 · `aidlc-state.md` *Rollback Procedure (D-P1-29, D-P1-35)* |

---

## 8. Shared Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Is there shared infrastructure?** | **Yes — and it is the whole of the infrastructure.** All nine units run inside **three containers that no unit owns exclusively**. This unit contributes none of it | D-P1-31 · `component-dependency.md` §10 · `nfr-design/logical-components.md` §3 |
| **The shared artefact** | `aidlc-docs/construction/shared-infrastructure.md` — **one document for all nine units**, because the topology, the network, the volume, the pipeline and the resource-isolation position are shared. **This unit does not author it** | `infrastructure-design.md` Step 6 · D-P1-31 |
| **Multi-tenancy** | **None.** The system serves **one company** — Acme Textiles. There is no tenant concept, no tenant identifier and no per-tenant isolation | `brd.md` · `prd.md` §3 · SRS §3 |
| **Resource isolation** | **Container boundaries, not per-unit quotas.** A unit is an **ownership boundary, not a runtime boundary** — U-4, U-5, U-6 and U-7 all run in the same `api` process. **No per-unit resource quota, cgroup or namespace is specified by any approved source**, and none is invented | `unit-of-work.md` §5.5 · `component-dependency.md` §2 · D-P1-31 |
| **CI/CD pipeline** | **GitHub Actions, validation only.** It runs on pushes and pull requests and performs **install dependencies → lint checks → automated tests → build the API and Web applications**. It **does** run the Playwright `e2e/` suite, with the workflow providing the required test database and application environment. **No automatic production deployment, no deployment credentials, no production infrastructure** | D-P1-28 · D-P1-30 · SRS §7.1 · `aidlc-state.md` Open Item 10 |
| **The CI database service** | **A CI service container, not a fourth application container.** D-P1-30 requires the workflow to provide the test database and the application environment; the three-container topology is unchanged | D-P1-30 · D-P1-31 |
| **What this unit contributes to the pipeline** | **Its own tests and its share of the coverage obligation.** With **106** acceptance criteria this unit carries the largest share in the project, measured against the mentor's **API 80% / web 65%** thresholds | NFR-17 · `nfr-requirements.md` §8 · mentor Test rule 8 |
| **Dependency scanner and SBOM** | **The obligation is fixed; the tool is not.** SECURITY-10 requires a dependency vulnerability scanner and an SBOM for production deployments. **No approved source names either**, and the SBOM clause has no production deployment here | SECURITY-10 · NFR-22 · `aidlc-state.md` Open Item 28 item 4 |
| **Secrets manager** | **Not named.** SECURITY-12 requires the discipline — credentials come from local environment configuration, never committed — and **no secrets-manager product is named by any approved source**. The unit handles no credential | SECURITY-12 · D-P1-19 · NFR-05 · `nfr-design/logical-components.md` §3 |
| **Test runner** | **Not chosen at this stage.** Jest or Vitest remains a Construction-stage implementation detail. The property-based testing framework is **`fast-check`**, selected at NFR Requirements; **this stage references it and does not re-decide it** | `tech-stack-decisions.md` §5, §6 · `execution-plan.md` · PBT-09 |

---

## 9. The infrastructure this stage does not introduce

**Each row states what the workflow's categories ask about, and why this unit has none.**

| Component | Introduced? | Why |
|---|---|---|
| **Queue / message broker / background worker** | **No** | No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. Every mutating endpoint on the approved surface is a synchronous `POST`, and the letter is rendered per request, returned and discarded |
| **Cache** | **No** | No approved source specifies a cache at any layer. The unit's structural choice is **one shared calculation path**, not a cache |
| **Circuit breaker** | **No — not as a component** | RESILIENCY-10's clause is a SHOULD and the unit's only external dependency is PostgreSQL, reached in-process through U-1 |
| **Bulkhead** | **No — not as a separate component** | The connection pool is U-1's and is the only pool in the system; its size is an open parameter |
| **Connection pool** | **No** | U-1's. This unit reaches the database only through U-1's repositories |
| **Migration runner** | **No** | U-1's. NFR-03's migrations are applied by U-1's runner; creation and application remain under the user's control |
| **Health probe** | **No** | RESILIENCY-06's shallow and deep probes are U-1's. The unit has no process of its own to probe |
| **Log sink** | **No** | SECURITY-03's centralized log service and SECURITY-14's append-only retention are U-1's. **No log line is invented at this unit** |
| **Session store / token denylist / refresh-token mechanism** | **No** | No approved source specifies one, and the unit holds no session state. There is no session table, no token denylist and no refresh-token mechanism; logout revokes nothing |
| **Backup component** | **No** | RESILIENCY-12 binds at U-1's store. The unit writes through U-1's repositories and holds no data of its own |
| **Secrets manager** | **Not named, and not applicable** | The unit handles no credential; the discipline binds at U-1 and U-3, and no product is named by any approved source |
| **Observability platform** | **No** | RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at U-1. **No platform is named by any approved source** |
| **Fixture store / test-data service** | **No** | D-P1-30 records that the workflow must provide the test database and the application environment. **No fixture store, snapshot mechanism or test-data service is specified by any approved source** |
| **Load balancer / API gateway / CDN** | **No — and SECURITY-02 is N/A project-wide** | No load balancer, API gateway or CDN exists in this project |
| **Container registry / cluster / orchestrator** | **No** | D-P1-31 places container registries, clusters and Kubernetes out of scope |
| **Auto-scaling / HA / multi-region / failover** | **No** | D-P1-26 records no HA, no multi-region and no automated failover; D-P1-31 fixes one instance of each Compose service; D-P1-32 records that regional topology does not apply |
| **A fourth container** | **No — and none may be introduced** | D-P1-31 fixes three containers, and `component-dependency.md` §11 constraint 9 forbids a fourth. `e2e/` is not a container |

**Sources for this section.** `nfr-design/logical-components.md` §3 · `nfr-design-patterns.md` §2, §4, §5, §6 · `nfr-requirements.md` §3, §5, §10, §11 · `tech-stack-decisions.md` §2, §3, §6 · SRS §2.1–§2.5, §3.6, §3.7, §7.4 · `component-dependency.md` §6.1, §10, §11 · D-P1-15, D-P1-25, D-P1-26, D-P1-27, D-P1-28, D-P1-30, D-P1-31, D-P1-32 · SECURITY-02, SECURITY-03, SECURITY-05, SECURITY-12, SECURITY-14 · RESILIENCY-05, RESILIENCY-06, RESILIENCY-07, RESILIENCY-10, RESILIENCY-12 · `aidlc-state.md` SECURITY-02, RESILIENCY-08.

---

## 10. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **A cloud provider, a region or a cloud service** | No approved source names one; D-P1-31 and D-P1-32 fix a local Compose environment |
| **A container resource limit value, a base image or a version tag** | RESILIENCY-09, SECURITY-09 and SECURITY-10 require the discipline; no approved source fixes the value |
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
| **The published `web` port number, the network name and the CORS origin value** | Deployment values with no approved value |
| **The validation library, the ORM, the migration tool** | No approved source names one beyond the NestJS data layer and the approved validation pipe |
| **A queue, a cache, a circuit breaker, a bulkhead or a session store** | No approved source specifies any of them |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one; the obligations are U-1's |
| **The test-runner choice** | Construction-stage implementation detail |
| **The `fast-check` version** | No dependency file is written at this stage |
| **Production readiness** | D-P1-25 — completion is an acceptance state, not an operational state |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |

---

## 11. Extension compliance

### 11.1 Security Compliance

| Rule | Status at this unit |
|---|---|
| SECURITY-01 Encryption | **Not this unit's** — U-1's store. The unit moves no data of its own |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 Application-level logging | **Not this unit's** — U-1's boundary; NFR-09 binds project-wide. **No log line is invented here** |
| SECURITY-04 HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| **SECURITY-05** Input validation on all API parameters | **Applicable — the validation pipe is this unit's logical component.** Type, length and format validation, sanitization, parameterized queries and request body size limits are required; **the body-size limit and field-length ceilings are open parameters** |
| SECURITY-06 Least-privilege access policies | **Not this unit's** — U-3's role boundary; this unit consumes it |
| SECURITY-07 Restrictive network configuration | **Not this unit's** — U-1's Compose posture. The unit publishes no port and opens no connection of its own |
| **SECURITY-08** Application-level access control | **Applicable — consumed, not owned.** The ownership guard is U-3's; this unit applies it at the route boundary and re-checks ownership inside the service immediately before a write |
| SECURITY-09 Security hardening | **N/A at this stage — not a blocking finding.** Every verification criterion names an artifact Infrastructure Design does not produce and is not authorized to produce. **This is N/A at Infrastructure Design only** — `core-workflow.md` lines 45–46 and `security-baseline.md` line 15. **The rule is not compliant and not resolved.** **The obligations remain allocated and unverified** — the design-time half is U-1's error boundary. **The rule's other sub-requirements — no default credentials, minimal installation, directory listing, patch management — remain unaddressed project-wide and are recorded at `shared-infrastructure.md` §13.1**. **Verification is mandatory at Code Generation (Generation) and Build and Test; a failure there is a blocking security finding** |
| SECURITY-10 Software supply chain | **N/A at this stage — not a blocking finding.** Every verification criterion names an artifact Infrastructure Design does not produce and is not authorized to produce: a committed lock file, a CI/CD or build-instruction scanning step, a dependency inventory, a Dockerfile and a CI configuration. **This is N/A at Infrastructure Design only** — `core-workflow.md` lines 45–46 and `security-baseline.md` line 15. **The rule is not compliant and not resolved.** **The obligations remain allocated and unverified:** NFR-22 requires the lock file committed and packages with no known high or critical holes; SECURITY-10 requires pinned versions, a vulnerability scanner, an SBOM for production deployments, no unused dependencies, official or verified registries only, and no `latest` tags. **No `package.json`, lock file, `Dockerfile` or CI configuration exists**, so no verification criterion can be met and the dependency file is Code Generation's. **The scanner, the SBOM tool and the base image are open parameters**. **Verification is mandatory at Code Generation (Generation) and Build and Test; a failure there is a blocking security finding** |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in boundary. The unit's own exposure is answered by the ownership guard and the 404-not-403 rule it consumes |
| SECURITY-12 Authentication and credential management | **Not this unit's** — U-3's, with U-1's storage half. The unit handles no credential |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields (D-P1-24). The unit's own integrity surface is the transaction's rollback |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15. The unit never chooses a status code |

**SECURITY-09 and SECURITY-10 are N/A at Infrastructure Design, and neither is compliant.** Every verification criterion of both rules names an artifact this stage does not produce and is not authorized to produce. Under `core-workflow.md` lines 45–46 a rule not applicable to the current stage is marked N/A and *"(this is not a blocking finding)"*; `security-baseline.md` line 15 says the same of N/A. **This is a stage-applicability determination, not a resolution, not a deferral and not a waiver: both rules' obligations remain allocated and unverified, and neither is marked compliant.** **No other rule is non-compliant at this unit.** **Verification of both rules is mandatory at Code Generation (Generation) and Build and Test, and a failure at either stage is a blocking security finding under `security-baseline.md` §Default Enforcement.**

### 11.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 Critical workload identification | **Project-level** — the classification of `api/`, `web/` and PostgreSQL is shared infrastructure, written once |
| RESILIENCY-02 Availability and recovery targets | **Guidance** — answered by Q26 → D-P1-26. **No RTO, no RPO, no guaranteed recovery objective, best-effort recovery.** No target is invented |
| RESILIENCY-03 Change management process | **Guidance** — answered by Q27 → D-P1-27. **Exempt — N/A**; no CAB, no change gate |
| RESILIENCY-04 Automated deployment and rollback | **Guidance** — answered by Q28 → D-P1-28, Q29 → D-P1-29, Q30 → D-P1-31. **No automated deployment and no automated rollback** |
| RESILIENCY-05 Monitoring and alerting | **Project-level, no unit-specific surface.** Distributed tracing is **N/A — the architecture is not multi-service** |
| RESILIENCY-06 Health checks | **U-1's** — the shallow and deep probes bind there. **No health-endpoint path is fixed by any approved source** |
| RESILIENCY-07 Resiliency monitoring | **Project-level, no unit-specific surface.** No alarm channel or threshold is fixed by any approved source |
| RESILIENCY-08 Multi-zone and multi-region topology | **N/A project-wide** — no cloud region, cluster or production environment exists (D-P1-25, D-P1-26, D-P1-31, D-P1-32) |
| RESILIENCY-09 Auto-scaling and capacity management | **Guidance** — answered by Q30 → D-P1-31. **No auto-scaling is configured**; the practical expression is container resource limits, whose values are open |
| RESILIENCY-10 Dependency isolation and circuit breaking | **The obligation is U-1's; the values are open there.** No circuit breaker and no separate bulkhead is introduced at this unit |
| RESILIENCY-11 DR strategy selection | **Guidance** — driven by the Q26 answer, D-P1-26. **No DR strategy beyond best-effort practice** |
| RESILIENCY-12 Data backup and replication | **U-1's store.** The unit holds no data of its own. Cross-region replication is **not applicable** — there is no second region (D-P1-32) |
| RESILIENCY-13 Failover and recovery procedures | **U-1's restore runbook.** **No failover** — D-P1-26 records no automated failover |
| RESILIENCY-14 Chaos engineering and DR testing | **Guidance** — answered by Q33 → D-P1-34. Limited design-time scenarios; no DR schedule, chaos infrastructure or recovery guarantee |
| RESILIENCY-15 Incident response and correction of errors | **Guidance** — answered by Q32 → D-P1-33. A lightweight process for project and demo issues only, recorded in `aidlc-state.md` only |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 11.3 PBT Compliance

**Infrastructure Design is not a PBT stage.** Per `property-based-testing.md`, the PBT obligations bind at Functional Design (PBT-01), NFR Requirements (PBT-09), Code Generation (PBT-01…PBT-10) and Build and Test (PBT-08).

| Rule | Status at this unit |
|---|---|
| **PBT-09** Framework selection | **Compliant — referenced, not re-decided.** `fast-check` was selected and recorded in this unit's `tech-stack-decisions.md` §5.1. **This stage does not re-open the selection** |
| PBT-01, -02, -03, -04, -05, -06, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See U-2's `nfr-requirements.md` §8.1. **Two property tables exist and disagree, and which is authoritative is not decided** — both are preserved unchanged; see `shared-infrastructure.md` §13.3 and `aidlc-state.md` Open Item 31.

---

**End of `infrastructure-design.md` for U-4.**
