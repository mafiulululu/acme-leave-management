# Infrastructure Design — U-3 Access and Accounts

**Stage:** Construction — Infrastructure Design
**Unit:** U-3 Access and Accounts
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-3-access-and-accounts-infrastructure-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-3-access-and-accounts/infrastructure-design/deployment-architecture.md`
**Owns:** **C-1** Auth · **C-2** Identity & Access · **C-3** Leave Types · **S-1** `AuthService` · **S-2** `LeaveTypesService`
**Owns the document:** the initial shared OpenAPI document — D-UG-01
**Transactions:** *(none)* · **Depends on:** U-1, U-2

> This document **maps this unit's approved logical components to infrastructure**. It creates **no requirement, no decision and no target**. Every position below is read from an approved artefact, a closed decision or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.

---

## 1. What this document is

NFR Design named **one** logical component at this unit — and it is a **deliverable rather than a runtime component**. Infrastructure Design gives it its **place** — where it runs, what it answers, what it reaches and what it may not reach — and records the infrastructure this unit uses but does not own.

| | |
|---|---|
| **The logical components this unit maps** | **One** — the **shared OpenAPI document** this unit authors under **D-UG-01**; U-4, U-5, U-6 and U-7 add their own endpoint contracts to it and U-8 consumes it. **NFR-01** fixes its name, depth and content; **D-UG-01** fixes the authoring unit; **the file path is an open parameter** — `nfr-design/logical-components.md` §1 |
| **Where it runs** | **In-process inside the `api` container.** No fourth container, no separate service, no edge |
| **What this unit adds to the topology** | **Nothing.** It is TypeScript compiled into the `api` image and reached through the same published `api` port every other API unit uses |
| **Gate F baseline** | 4 stories · 19 acceptance criteria · 19 numbered checkpoints **plus the 5 §6 inactive-account rows QA-192a…QA-192e = 24 checkpoint rows** |
| **Unit boundary conditions** | 16 — `unit-of-work.md` §6.3.3 |
| **What the absence of state means here** | The unit holds **no state of its own** — no session table, no token denylist, no refresh-token mechanism — which is what leaves it with **no availability obligation of its own** |
| **The governing workflow** | `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/infrastructure-design.md` — its seven categories are the section order below |

**The three-container topology is fixed and is not redrawn here.** `web`, `api` and PostgreSQL, and no fourth; `e2e/` is not a container (D-P1-31 · `component-dependency.md` §10, §11 constraint 9). The shared topology is written once, for all nine units, in `aidlc-docs/construction/shared-infrastructure.md`.

---

## 2. Deployment Environment

| Aspect | Position | Source |
|---|---|---|
| **Deployment target** | **Docker Compose, for the local demo environment only.** The frontend, backend API and PostgreSQL each run in a separate container, orchestrated by Docker Compose. **Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope.** No production deployment commitment is introduced | D-P1-31 · D-P1-01 · SRS §1.1, §7.1 |
| **Cloud provider** | **None — and none may be named.** The workflow's Step 2 asks the stage to map components to actual services, and **no approved source names AWS, Azure or GCP**. The environment is a developer machine running Compose | D-P1-31 · D-P1-32 · `infrastructure-design.md` Step 2 |
| **Regional or multi-zone topology** | **N/A project-wide.** RESILIENCY-08 is recorded N/A — no cloud region, cluster or production environment exists. The multi-zone baseline applies to production; the local Compose topology provides the equivalent static-stability property | RESILIENCY-08 · D-P1-32 · `aidlc-state.md` RESILIENCY-08 |
| **Environments** | **One — the local demo environment.** No staging, no production and no preview environment is named by any approved source. D-P1-28's pipeline is validation only and deploys nowhere | D-P1-31 · D-P1-28 · D-P1-25 |
| **Where this unit deploys** | **Inside the `api` container.** C-1, C-2, C-3, S-1 and S-2 are `api/` components, and `common/guards/` sits inside `api/`, not beside it. The unit is compiled into the same image and started by the same `docker compose up` | D-P1-31 · `component-dependency.md` §10 · `unit-of-work.md` §5.3 · NFR-04 · SRS §7.1 |
| **Environment configuration** | **The initial passwords, and nothing else is named.** D-P1-19 fixes that initial passwords come from **local environment configuration**, never committed and never exposed in the README; NFR-05 fixes that `.env.example` is committed with every setting and `.env`, a password, a key or a token never are — old commits are scanned too. **No approved source names a variable, so the variable names are an open parameter** | D-P1-19 · NFR-05 · SECURITY-12 · SRS §1.4, §3.1, §7.1 |
| **The start command** | **`docker compose up`, and the Dockerfile and compose file must build.** One command starts the whole stack, and this unit's three endpoints are reachable the moment it does | NFR-04 · SRS §7.1 · mentor Build line 4 |
| **Production readiness** | **Not claimed.** Completion is an acceptance state, not an operational state | D-P1-25 · SRS §7.4 |
| **Change management** | **Exempt — N/A.** No CAB, no change gate; the rationale is documented | D-P1-27 · SRS §7.4 |

---

## 3. Compute Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Containers** | **Exactly three — `web`, `api` and PostgreSQL — and no fourth.** This unit adds none. **`e2e/` is not a container** | D-P1-31 · D-P1-01 · `component-dependency.md` §10, §11 constraint 9 |
| **Instances** | **One of each service.** D-P1-31 records one instance of each Compose service. No replica count and no horizontal scale-out is specified by any approved source | D-P1-31 · RESILIENCY-09 |
| **Auto-scaling** | **None, and its absence is a recorded position.** RESILIENCY-09's practical expression is container resource limits and documented upstream limits, and no auto-scaling is configured because there is no cluster and one instance of each service | RESILIENCY-09 · D-P1-31 · `aidlc-state.md` RESILIENCY-09 |
| **Resource limits** | **The obligation is fixed; the values are not.** RESILIENCY-09's practical expression is a CPU and memory ceiling per container. **No approved source fixes a CPU or memory value**, so the limits are an **open parameter** at project level. **No per-unit quota is specified, and none is invented** — a unit is an ownership boundary, not a runtime boundary | RESILIENCY-09 · `unit-of-work.md` §5.5 · `nfr-requirements.md` §2, §10 |
| **Sizing / capacity target** | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. The scope of roughly 120 employees and 8 managers is a scope statement, not a capacity target. This unit's own bound is **structural**: the team resolution is **one level deep**, a single query on `manager_id` and not a recursive traversal | D-P1-23 · `nfr-requirements.md` §2 · `nfr-design-patterns.md` §3 · `component-methods.md` §3 |
| **Base image and runtime version** | **The obligation is fixed; the tag is not.** SECURITY-09 requires current, supported runtime and framework versions; SECURITY-10 requires pinned tool versions and verified base images, with no `latest` tags in production Dockerfiles or CI configurations. **No approved source names a base image or a version** | SECURITY-09, SECURITY-10 · `nfr-requirements.md` §8 |
| **Container registry** | **None.** D-P1-31 places container registries out of scope. Images are built locally by Compose from the project's own Dockerfiles | D-P1-31 |
| **Processes, workers, threads** | **None added.** No approved source specifies a worker, a thread pool or a background process anywhere in the system, and this unit's three endpoints are synchronous | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §3 |
| **Where the two guards run** | **In-process inside `api`, as request middleware.** `common/guards/role.guard.ts` and `common/guards/ownership.guard.ts` add no process, no pool, no sidecar and no runtime component of any kind. **Their file paths are the only two this unit has that are fixed** | `components.md` C-2 · `unit-of-work.md` §5.3 · `tech-stack-decisions.md` §1 |
| **Where the OpenAPI document runs** | **Nowhere — it is a committed file, not a served endpoint.** NFR-01 fixes that it is committed, named `openapi` / `swagger` / `api-docs` (`.yaml`, `.yml` or `.json`), at most four folders deep, and matches every endpoint. **No approved source specifies a documentation server, a Swagger UI route or an API-docs endpoint**, and none is introduced. **Its file path is an open parameter** | NFR-01 · D-UG-01 · SRS §2.7, §7.1 · `nfr-design/logical-components.md` §1, §4 |

---

## 4. Storage Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Database** | **PostgreSQL**, reached through the Node.js ORM layer of the NestJS API in `api/`, running as a container in the Docker Compose topology. The five reasons are SRS §1.2's and are not re-opened | D-P1-01 · NFR-02 · SRS §1.1, §1.2, §1.3 |
| **Who owns the connection** | **U-1.** The six repositories, the connection pool and the migration runner are all U-1's. **The `api` container is the only one that opens a database connection**, and inside it the connection is U-1's pool. No file in this unit holds a connection string, a driver or a credential | SRS §1.1 · `component-dependency.md` §11 constraint 4 · `nfr-design/logical-components.md` §1, §3 |
| **What this unit persists** | **Nothing.** Sign-in is a query followed by a token issue; logout writes nothing; the leave-type list is a read. The unit reaches the store only through `UserRepository.findByEmail`, `findDirectReports`, `findSubordinateManagers` and `LeaveTypeRepository.listAll` | `services.md` §4.1, §4.2, §5.4 · `nfr-design/logical-components.md` §1, §3 |
| **Session store / token denylist / revocation store** | **None — ABSENT, and the absence is a recorded design fact.** There is **no session table, no token denylist and no refresh-token mechanism**; SRS §3.7 keeps the session or token table **not modelled**, and constraint 12 forbids introducing one for the logout. **Logout revokes nothing** — a token captured before logout stays valid until its normal expiry | SRS §2.2 notes, §3.7 · `components.md` §6.1 · `component-dependency.md` §11 constraint 12 · `services.md` §5.4 · `tech-stack-decisions.md` §2 |
| **What the logout writes** | **Nothing.** It reads nothing beyond the guard's credential check, writes no row, opens no transaction and adds no persistence of any kind | `services.md` §4.1, §5.4 · `component-dependency.md` §7.2 |
| **Password-hash storage** | **U-1's half of SECURITY-12.** This unit verifies the credential against `password_hash`; the storage, the adaptive-hashing obligation and the breached-password check bind at U-1. **The hashing algorithm, its work factor, the breached-password list and the brute-force mechanism are open parameters** | SRS §1.4, §3.1 · D-P1-19 · SECURITY-12 · `nfr-requirements.md` §5.1, §10 |
| **Volume, backup, restore** | **U-1's.** RESILIENCY-12 and RESILIENCY-13 bind at U-1's store; the unit holds no data of its own. **There is no session state to lose**, which is what keeps the unit free of an availability obligation of its own | RESILIENCY-12, RESILIENCY-13 · `nfr-design/logical-components.md` §3 · `nfr-requirements.md` §4 · `tech-stack-decisions.md` §2 |
| **Encryption at rest and in transit** | **U-1's.** SECURITY-01's obligations bind at the store, and SRS §1.4 fixes that connections must use TLS. The unit moves no data of its own. **No approved source names a key service, a certificate source or a volume-encryption mechanism**, and none is invented | SECURITY-01 · SRS §1.4 · `nfr-design/logical-components.md` §3 |
| **RPO / data-loss window** | **None defined.** D-P1-26 records no RTO, no RPO, no guaranteed recovery objective and best-effort recovery. The absence is recorded rather than filled | D-P1-26 · `nfr-requirements.md` §4 |
| **Cache** | **None.** No approved source specifies a cache at any layer — no Redis, no in-memory cache, no token cache and no HTTP cache directive. **The access checks are per-request and in-process**, which is what makes the deny-by-default guard the whole of the access control | `nfr-requirements.md` §3 · `nfr-design-patterns.md` §4 · `nfr-design/logical-components.md` §3 |
| **Object / file / document store** | **None.** D-P1-15 fixes that no PDF is stored, SRS §3.7 excludes the attachment or document store explicitly, and no approved source specifies object storage. **The OpenAPI document is a committed repository file, not a stored object** | D-P1-15 · SRS §3.6, §3.7 · `nfr-design/logical-components.md` §3 |
| **Index strategy** | **An open parameter carried from U-6.** SRS §1.2 reason 5 names only the paged-list implementation; no approved source names an index | SRS §1.2 reason 5 · FR-12 · `nfr-design-patterns.md` §4, §6 |
| **Result-size bound** | **Paging, structurally.** Every list response is `PagedResult<T>` — `{ items, page, pageSize, total }`. **The default `pageSize` and its maximum are open parameters** | SRS §2.1 · FR-12 · `nfr-requirements.md` §2, §10 |

---

## 5. Messaging Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Queue / message broker / event bus** | **None.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. **Every mutating endpoint on the approved surface is a synchronous `POST`** — there is no `PUT`, `PATCH` or `DELETE` anywhere in the system | SRS §2.1–§2.5 · `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §3 |
| **Event stream, webhook, server-initiated push** | **None.** The API never calls `web/`. There is no webhook, no event stream and no server-initiated push; the system is synchronous request-response end to end | `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §2 |
| **Background worker / scheduled job** | **None.** No approved source specifies one. Sign-in issues the credential in the request that asked for it; logout clears it in the request that asked for it | SRS §2.1–§2.5 · `business-logic-model.md` §2, §3 |
| **Dead-letter queue / retry queue** | **None — there is no queue to dead-letter into.** D-P1-34 fixes the **scenarios**, not the mechanism; the reconnection mechanism is an open parameter carried from U-1 | D-P1-34 · RESILIENCY-10 · `nfr-design-patterns.md` §2 |
| **The rate limiter's store** | **No store is introduced.** SECURITY-11 requires rate limiting on the sign-in endpoint, and the approved design places it at the application boundary on the route. **No approved source names a counter store, a product or a distributed limiter**, and none is invented. **The threshold, the window and the refusal code are open parameters** | SECURITY-11 · SRS §2.1 · `nfr-requirements.md` §5.5, §10 · `unit-of-work.md` §6.3.3 row 14 |
| **Circuit breaker** | **None — not as a component.** RESILIENCY-10's circuit-breaker clause is a SHOULD and the unit's only external dependency is PostgreSQL, reached in-process through U-1. **No approved source specifies a circuit breaker** | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 · `nfr-design/logical-components.md` §3 |
| **Bulkhead** | **None — not as a separate component.** The connection pool is U-1's and is the only pool in the system; **its size is an open parameter** | RESILIENCY-10 · `nfr-design/logical-components.md` §3 · `u-1-…-nfr-requirements.md` §2, §10 |

---

## 6. Networking Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Topology** | **One Docker Compose network.** The `api` container reaches PostgreSQL **by service name** over the Compose network; `web` reaches `api` the same way. **No approved source names the network or fixes a subnet** | SRS §1.1 · D-P1-31 · `component-dependency.md` §10 |
| **Published ports** | **`web`'s port for the browser and for `e2e/`, and `api`'s port for `web/` and for `e2e/`.** This unit publishes nothing of its own — it is in-process inside `api`. **Neither published port number is fixed by any approved source**, so both are **open parameters** | SRS §1.1 · SECURITY-07 · D-P1-31 · `component-dependency.md` §10 |
| **The database port** | **Never published to `0.0.0.0/0`.** Published to the host only if the local demo needs it. **PostgreSQL is never open to `0.0.0.0/0`** | SECURITY-07 · SRS §1.1 · `component-dependency.md` §10, §11 constraint 5 |
| **Inbound `0.0.0.0/0`** | **No, on the database.** SECURITY-07 requires deny-by-default and forbids an inbound `0.0.0.0/0` rule except for public-facing load balancers on 80/443 — and **no load balancer exists**, so that exception has no surface here | SECURITY-07 · `component-dependency.md` §11 constraint 5 · `aidlc-state.md` SECURITY-02 |
| **Load balancer / API gateway / CDN** | **None — and SECURITY-02 is N/A project-wide.** No load balancer, API gateway or CDN exists in this project, so the access-logging obligation on network intermediaries has no surface | SECURITY-02 · `aidlc-state.md` SECURITY-02 · `nfr-design/logical-components.md` §3 |
| **Firewall / security group / network ACL** | **No cloud firewall exists, and none is invented.** SECURITY-07's verification items name security groups, network ACLs, route tables, private subnets and NAT gateways — all cloud constructs, and there is no cloud. The equivalent posture is the Compose port-exposure discipline above | SECURITY-07 · D-P1-31, D-P1-32 · `component-dependency.md` §10 |
| **TLS termination** | **No termination point exists.** There is no load balancer and no gateway to terminate TLS at. SECURITY-01's TLS obligation applies to the **database connection**, which is U-1's; the browser-to-`web` path's transport is a **deployment value with no approved value** | SECURITY-01 · SECURITY-02 · SRS §1.4 |
| **CORS** | **Closed — the web container's origin only, never `SameSite=None`, never `*` on an authenticated endpoint.** The policy is fixed; **the literal origin is a deployment value with no approved value** | SECURITY-08 · `component-dependency.md` §11 constraint 6 · `nfr-requirements.md` §5.3, §10 |
| **CSRF** | **No CSRF token, and its absence is deliberate.** The mitigation is `SameSite=Strict` — a cross-site request does not carry the cookie at all, so it is unauthenticated and answers 401 | `components.md` §6.2 · `component-dependency.md` §11 constraint 6 · `nfr-requirements.md` §5.3 |
| **The credential's transport** | **The attributes are fixed; three values are not.** The cookie is `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api`, and its `Max-Age` **equals the token's own expiry**, so the browser discards it exactly when the API would refuse the token. **The cookie's name, its `Domain` and the token's lifetime are open parameters** | `component-methods.md` §2.1, §2.2 · `components.md` C-1 responsibility 4 · `nfr-requirements.md` §5.2, §10 |
| **The clearing cookie** | **The same three constants as creation.** It repeats the **name**, **`Path`** (`/api`) and **`Domain`**, with `Max-Age=0`, a past `Expires`, an empty value, and `HttpOnly`, `Secure`, `SameSite=Strict` preserved. A `Path` or `Domain` mismatch creates a **second** cookie and the logout silently fails | `component-methods.md` §2.1 · `component-dependency.md` §11 constraint 11 · `unit-of-work.md` §6.3.3 |
| **Credentials in `web/`** | **None.** The `web` container holds no connection string, driver or credential, so there are none to leak. **The `api` container is the only one that opens a database connection**, and the credential never leaves the server boundary | SECURITY-07 · `component-dependency.md` §11 constraints 3, 4 · `nfr-design-patterns.md` §5 |
| **Timeouts and retries** | **The obligation is U-1's; the value is open there.** RESILIENCY-10's explicit-timeout obligation binds at U-1's pool, with the pool size, statement timeout and connection ceiling all open. **No circuit breaker and no separate bulkhead is introduced at this unit** | RESILIENCY-10 · `nfr-design-patterns.md` §2 · `u-1-…-nfr-requirements.md` §2, §10 |
| **Where a failure becomes a response** | **C-15 — one place, in U-1.** No service chooses a status code; the boundary and C-15 do | `components.md` C-15 · `component-methods.md` §1.2, §1.3 · `business-logic-model.md` §8 |

---

## 7. Monitoring Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Logging** | **U-1's log sink.** SECURITY-03 requires structured logging — timestamp, correlation ID, level, message, and never passwords, tokens or personal data — routed to a centralized log service; SECURITY-14 requires append-only or tamper-evident storage, a minimum 90-day retention and alerting. **No log line is invented at this unit** | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-requirements.md` §11.1 · `nfr-design/logical-components.md` §3 |
| **What this unit contributes to logging** | **The events, not the infrastructure.** SECURITY-14 names **repeated authentication failures, privilege escalation and authorization failures** as the high-value security events. This unit's boundary is where they are produced; **U-1's sink is where they are carried**. No log destination and no alert channel is invented here | SECURITY-14 · `nfr-design-patterns.md` §5 · `nfr-requirements.md` §11.1 |
| **Log destination, retention, alert channel** | **Open parameters at U-1.** No approved source names a product or a value | `nfr-design/logical-components.md` §3, §4 · `u-1-…-nfr-requirements.md` §5.4, §10 |
| **Metrics and dashboards** | **Project-level, with no unit-specific surface.** RESILIENCY-05 requires metrics, structured logs and a dashboard definition for the three Compose services. **No approved source names an observability platform, a dashboard tool or a metric** | RESILIENCY-05 · `nfr-design-patterns.md` §6 · `nfr-requirements.md` §11.2 |
| **Distributed tracing** | **N/A — the architecture is not multi-service.** RESILIENCY-05's tracing obligation applies to distributed systems with multiple services. The correlation ID is the substitute, and it is a log field, not a trace | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 · `nfr-design-patterns.md` §5 |
| **Health probes** | **U-1's.** RESILIENCY-06's shallow probe on `api/` and deep probe verifying PostgreSQL connectivity bind at U-1. **No health-endpoint path is fixed by any approved source.** The unit has no process of its own to probe | RESILIENCY-06 · `nfr-design/logical-components.md` §3 · `nfr-requirements.md` §11.2 |
| **Alarms** | **Project-level, with no unit-specific surface.** RESILIENCY-07 requires alarms for database backup failure and error-rate degradation. SECURITY-14's repeated-authentication-failure alert obligation is **satisfied through U-1's log boundary**. **No alarm channel or threshold is fixed by any approved source** | RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| **Resiliency assessment tooling** | **Not configured, and recorded as a future improvement.** RESILIENCY-07's verification allows the tooling to be configured **or documented as a future improvement**. No approved source names one, and the local Compose topology has no cloud-native equivalent | RESILIENCY-07 · D-P1-31, D-P1-32 |
| **Incident response and COE** | **Referenced, not re-asked.** Q32 → D-P1-33 fixes a lightweight incident response and COE process for project and demo issues only, seven stages in order. Per D-P1-35 it lives **in `aidlc-state.md` only**. No production on-call, no PagerDuty, no formal production alerting, no production-readiness commitment | D-P1-33 · D-P1-35 · RESILIENCY-15 · `aidlc-state.md` *Incident Response And Correction Of Errors (COE) Process* |
| **Rollback** | **Referenced, not re-asked.** Q29 → D-P1-29 fixes a documented manual rollback — Git reversion for code, tested reversal scripts for safe migrations, and a backup-and-restore runbook for destructive changes. **No automated deployment rollback**, because production deployment is outside the approved scope. Per D-P1-35 it lives in `aidlc-state.md` only | D-P1-29 · D-P1-35 · `aidlc-state.md` *Rollback Procedure (D-P1-29, D-P1-35)* |

---

## 8. Shared Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Is there shared infrastructure?** | **Yes — and it is the whole of the infrastructure.** All nine units run inside **three containers that no unit owns exclusively**. This unit contributes none of it | D-P1-31 · `component-dependency.md` §10 · `nfr-design/logical-components.md` §3 |
| **The shared artefact** | `aidlc-docs/construction/shared-infrastructure.md` — **one document for all nine units**, because the topology, the network, the volume, the pipeline and the resource-isolation position are shared. **This unit does not author it** | `infrastructure-design.md` Step 6 · D-P1-31 |
| **Multi-tenancy** | **None.** The system serves **one company** — Acme Textiles. There is no tenant concept, no tenant identifier and no per-tenant isolation | `brd.md` · `prd.md` §3 · SRS §3 |
| **Resource isolation** | **Container boundaries, not per-unit quotas.** A unit is an **ownership boundary, not a runtime boundary** — this unit's guards run on every route of the same `api` process that U-1's repositories and U-2's rules run in. **No per-unit resource quota, cgroup or namespace is specified by any approved source**, and none is invented | `unit-of-work.md` §5.5 · `component-dependency.md` §2 · D-P1-31 |
| **CI/CD pipeline** | **GitHub Actions, validation only.** It runs on pushes and pull requests and performs **install dependencies → lint checks → automated tests → build the API and Web applications**. It **does** run the Playwright `e2e/` suite, with the workflow providing the required test database and application environment. **No automatic production deployment, no deployment credentials, no production infrastructure** | D-P1-28 · D-P1-30 · SRS §7.1 · `aidlc-state.md` Open Item 10 |
| **The CI database service** | **A CI service container, not a fourth application container.** D-P1-30 requires the workflow to provide the test database and the application environment; the three-container topology is unchanged | D-P1-30 · D-P1-31 |
| **What this unit contributes to the pipeline** | **Its own tests and its share of the coverage obligation** — 4 stories, 19 acceptance criteria and 24 checkpoint rows, measured against the mentor's **API 80% / web 65%** thresholds | NFR-17 · `nfr-requirements.md` §8 · mentor Test rule 8 |
| **Dependency scanner and SBOM** | **The obligation is fixed; the tool is not.** SECURITY-10 requires a dependency vulnerability scanner and an SBOM for production deployments. **No approved source names either**, and the SBOM clause has no production deployment here | SECURITY-10 · NFR-22 · `nfr-requirements.md` §8 |
| **Secrets manager** | **Not named.** SECURITY-12 requires the discipline — credentials come from local environment configuration, never committed — and **no secrets-manager product is named by any approved source**. `.env.example` is committed; `.env` never is | SECURITY-12 · D-P1-19 · NFR-05 · `nfr-design/logical-components.md` §3 |
| **Test runner** | **Not chosen at this stage.** Jest or Vitest remains a Construction-stage implementation detail. The property-based testing framework is **`fast-check`**, selected at NFR Requirements; **this stage references it and does not re-decide it** | `tech-stack-decisions.md` §5, §6 · `execution-plan.md` · PBT-09 |

---

## 9. The infrastructure this stage does not introduce

**Each row states what the workflow's categories ask about, and why this unit has none.**

| Component | Introduced? | Why |
|---|---|---|
| **A fourth container** | **No — and none may be introduced** | D-P1-31 fixes three containers, and `component-dependency.md` §11 constraint 9 forbids a fourth. `e2e/` is not a container, and this unit runs in-process inside `api` |
| **Session store / token denylist / refresh-token mechanism** | **No — and the absence is a recorded design fact** | There is **no session table, no token denylist and no refresh-token mechanism**; SRS §3.7 keeps the session or token table not modelled, and constraint 12 forbids introducing one for the logout. **Logout revokes nothing**, and a token captured before logout stays valid until its normal expiry |
| **Queue / message broker / background worker** | **No** | No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. Every mutating endpoint on the approved surface is a synchronous `POST` |
| **Cache** | **No** | No approved source specifies a cache at any layer — no Redis, no in-memory cache, no token cache and no HTTP cache directive. The access checks are per-request and in-process |
| **Circuit breaker** | **No — not as a component** | RESILIENCY-10's clause is a SHOULD and the unit's only external dependency is PostgreSQL, reached in-process through U-1 |
| **Bulkhead** | **No — not as a separate component** | The connection pool is U-1's and is the only pool in the system; its size is an open parameter |
| **Connection pool** | **No** | U-1's. This unit reaches the database only through U-1's repositories |
| **Migration runner** | **No** | U-1's. NFR-03's migrations are applied by U-1's runner; creation and application remain under the user's control |
| **Health probe** | **No** | RESILIENCY-06's shallow and deep probes are U-1's. The unit has no process of its own to probe |
| **Log sink** | **No** | SECURITY-03's centralized log service and SECURITY-14's append-only retention are U-1's. **This unit contributes the events — repeated authentication failures, privilege escalation, authorization failures — not the infrastructure** |
| **Backup component** | **No** | RESILIENCY-12 binds at U-1's store. The unit holds no data of its own |
| **Secrets manager** | **Not named** | SECURITY-12 requires the discipline and forbids hardcoded credentials; the approved position is that initial passwords come from local environment configuration. **No secrets-manager product is named by any approved source** |
| **Observability platform** | **No** | RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at U-1. **No platform, dashboard tool or alarm channel is named by any approved source** |
| **Fixture store / test-data service** | **No** | D-P1-30 records that the workflow must provide the test database and the application environment. **No fixture store, snapshot mechanism or test-data service is specified by any approved source** |
| **Documentation server / Swagger UI route** | **No** | NFR-01 fixes that the OpenAPI file is **committed**; **no approved source specifies a documentation server, a Swagger UI route or an API-docs endpoint**, and none is introduced |
| **Load balancer / API gateway / CDN** | **No — and SECURITY-02 is N/A project-wide** | No load balancer, API gateway or CDN exists in this project |
| **Container registry / cluster / orchestrator** | **No** | D-P1-31 places container registries, clusters and Kubernetes out of scope |
| **Auto-scaling / HA / multi-region / failover** | **No** | D-P1-26 records no HA, no multi-region and no automated failover; D-P1-31 fixes one instance of each Compose service; D-P1-32 records that regional topology does not apply |

**Sources for this section.** `nfr-design/logical-components.md` §3 · `nfr-design-patterns.md` §2, §4, §5, §6 · `nfr-requirements.md` §2, §3, §5, §10, §11 · `tech-stack-decisions.md` §1, §2, §3 · SRS §2.1–§2.5, §3.6, §3.7, §7.4 · `component-dependency.md` §6.1, §10, §11 · `services.md` §5.4 · D-P1-15, D-P1-25, D-P1-26, D-P1-27, D-P1-28, D-P1-30, D-P1-31, D-P1-32 · SECURITY-02, SECURITY-03, SECURITY-12, SECURITY-14 · RESILIENCY-05, RESILIENCY-06, RESILIENCY-07, RESILIENCY-10, RESILIENCY-12 · `aidlc-state.md` SECURITY-02, RESILIENCY-08.

---

## 10. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **A cloud provider, a region or a cloud service** | No approved source names one; D-P1-31 and D-P1-32 fix a local Compose environment |
| **A container resource limit value, a base image or a version tag** | RESILIENCY-09, SECURITY-09 and SECURITY-10 require the discipline; no approved source fixes the value |
| **The environment variable names for the initial passwords** | D-P1-19 fixes the source — local environment configuration — and no approved source names a variable |
| **The token's lifetime** | No approved value; the design fixes only that the cookie's `Max-Age` equals the token's expiry |
| **The cookie's name and its `Domain`** | No approved source fixes either; the design fixes only that the clearing cookie repeats the same name, `Path` and `Domain` as creation |
| **The JWT issuer, audience and signing algorithm** | SECURITY-08 requires server-side validation of all four; no approved source fixes the values |
| **The rate-limit threshold, window and refusal code** | SECURITY-11 requires rate limiting; no approved source fixes the numbers |
| **The hashing algorithm and its work factor** | SECURITY-12 requires adaptive hashing; no approved value |
| **The breached-password list and the brute-force mechanism** | SECURITY-12 requires both; no approved source names a source or a mechanism |
| **Whether MFA applies to any role** | SECURITY-12 requires MFA support for administrative accounts; no approved source states whether this project has an administrative tier |
| **The CORS origin value** | The **policy** is this unit's — only the web container's origin, never `SameSite=None` — but the literal origin is a deployment value, and no approved source assigns the unit that writes it |
| **The published `web` and `api` port numbers, and the network name and subnet** | Deployment values with no approved value |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; no approved decision fixes the path |
| **The default `pageSize` and its maximum** | No approved value |
| **The index strategy** | Carried from U-6 — no approved source names an index |
| **The JWT library, the hashing library, the rate-limiting library** | No approved source names one; the obligations are recorded, the libraries are not chosen |
| **A session store, token denylist or refresh-token mechanism** | No approved source specifies one; the absence is a recorded Gate H design fact |
| **A queue, a cache, a circuit breaker or a bulkhead** | No approved source specifies any of them |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one; the obligations are U-1's |
| **A secrets-manager product** | SECURITY-12 requires the discipline; no approved source names a product |
| **The log destination, retention period and alert channel** | Carried from U-1 — no approved source names a product or a value |
| **The dependency vulnerability scanner and SBOM tool** | SECURITY-10 requires one; no approved source names it — carried from U-1 |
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
| SECURITY-01 Encryption at rest and in transit | **Not this unit's** — U-1's store. The unit moves no data of its own |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 Application-level logging | **Not this unit's** — U-1's boundary; NFR-09 binds project-wide. **No log line is invented here** |
| SECURITY-04 HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| SECURITY-05 Input validation | **Not this unit's primary surface** — U-4 owns the 422 contract; this unit's inputs are the sign-in body |
| **SECURITY-06** Least-privilege access policies | **Applicable — allocated at NFR Requirements §5.4 and patterned at NFR Design §5.** The role guard authenticates first (401) then checks the role (403); a route with no declared role is refused — **deny by default** |
| SECURITY-07 Restrictive network configuration | **Not this unit's** — U-1's Compose posture. The unit publishes no port and opens no connection of its own |
| **SECURITY-08** Application-level access control | **Applicable — allocated at NFR Requirements §5.2, §5.3, §5.4 and patterned at NFR Design §5.** The token is validated server-side on every request; the ownership guard answers **404, never 403**; the CORS policy is closed |
| SECURITY-09 Security hardening | **N/A at this stage — not a blocking finding.** Every verification criterion names an artifact Infrastructure Design does not produce and is not authorized to produce. **This is N/A at Infrastructure Design only** — `core-workflow.md` lines 45–46 and `security-baseline.md` line 15. **The rule is not compliant and not resolved.** **The obligations remain allocated and unverified** — the design-time half is U-1's error boundary. **The rule's other sub-requirements — no default credentials, minimal installation, directory listing, patch management — remain unaddressed project-wide and are recorded at `shared-infrastructure.md` §13.1**. **Verification is mandatory at Code Generation (Generation) and Build and Test; a failure there is a blocking security finding** |
| SECURITY-10 Software supply chain | **N/A at this stage — not a blocking finding.** Every verification criterion names an artifact Infrastructure Design does not produce and is not authorized to produce: a committed lock file, a CI/CD or build-instruction scanning step, a dependency inventory, a Dockerfile and a CI configuration. **This is N/A at Infrastructure Design only** — `core-workflow.md` lines 45–46 and `security-baseline.md` line 15. **The rule is not compliant and not resolved.** **The obligations remain allocated and unverified:** NFR-22 requires the lock file committed and packages with no known high or critical holes; SECURITY-10 requires pinned versions, a vulnerability scanner, an SBOM for production deployments, no unused dependencies, official or verified registries only, and no `latest` tags. **No `package.json`, lock file, `Dockerfile` or CI configuration exists**, so no verification criterion can be met and the dependency file is Code Generation's. **The scanner, the SBOM tool and the base image are open parameters**. **Verification is mandatory at Code Generation (Generation) and Build and Test; a failure there is a blocking security finding** |
| **SECURITY-11** Secure design principles | **Applicable — allocated at NFR Requirements §5.5 and patterned at NFR Design §5.** Rate limiting on sign-in, and the two named misuse scenarios answered |
| **SECURITY-12** Authentication and credential management | **Applicable — allocated at NFR Requirements §5.1 and patterned at NFR Design §5.** The **storage** half — the hash, the adaptive-hashing obligation and the breached-password check — is U-1's |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields (D-P1-24). The unit's own integrity surface is the identity it asserts, which is SECURITY-08's validation above |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary; the repeated-authentication-failure alert obligation is satisfied through U-1's logging |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15. The unit never chooses a status code |

**SECURITY-09 and SECURITY-10 are N/A at Infrastructure Design, and neither is compliant.** Every verification criterion of both rules names an artifact this stage does not produce and is not authorized to produce. Under `core-workflow.md` lines 45–46 a rule not applicable to the current stage is marked N/A and *"(this is not a blocking finding)"*; `security-baseline.md` line 15 says the same of N/A. **This is a stage-applicability determination, not a resolution, not a deferral and not a waiver: both rules' obligations remain allocated and unverified, and neither is marked compliant.** **No other rule is non-compliant at this unit.** **Verification of both rules is mandatory at Code Generation (Generation) and Build and Test, and a failure at either stage is a blocking security finding under `security-baseline.md` §Default Enforcement.**

### 11.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 Critical workload identification | **Project-level** — the classification of `api/`, `web/` and PostgreSQL is shared infrastructure, written once |
| RESILIENCY-02 Availability and recovery targets | **Guidance** — answered by Q26 → D-P1-26. **No RTO, no RPO, no guaranteed recovery objective, best-effort recovery.** No target is invented. The unit holds **no session state to lose** |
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
| **PBT-09** Framework selection | **Compliant — referenced, not re-decided.** `fast-check` was selected and recorded in this unit's `tech-stack-decisions.md` §4.1. **This stage does not re-open the selection** |
| PBT-01, -02, -03, -04, -05, -06, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See U-2's `nfr-requirements.md` §8.1. **Two property tables exist and disagree, and which is authoritative is not decided** — both are preserved unchanged; see `shared-infrastructure.md` §13.3 and `aidlc-state.md` Open Item 31.

---

**End of `infrastructure-design.md` for U-3.**
