# Infrastructure Design Plan — U-3 Access and Accounts

**Stage:** Construction — Infrastructure Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/infrastructure-design.md`
**Authorized by:** the user's Infrastructure Design authorization of 2026-12-15 — *"Proceed with Construction — Infrastructure Design for the project"*.
**Unit slug:** `u-3-access-and-accounts` — a **directory-placement choice only**, identical to the one this unit's Functional Design, NFR Requirements and NFR Design plans used.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The access boundary: who is calling, may they see this thing, and what are the three fixed leave types |
| **Owns** | **C-1** Auth · **C-2** Identity & Access · **C-3** Leave Types |
| **Services** | **S-1** `AuthService` — `signIn`, `logout` · **S-2** `LeaveTypesService` — `list` |
| **Transactions** | *(none)* — `services.md` §5.4 records logout explicitly as **not** a transaction: *"It writes nothing — no session row, no revocation row, no audit row. There is no state to make atomic"* |
| **Depends on** | **U-1, U-2** — `unit-of-work.md` §3.3. **The unit introduces no infrastructure dependency of its own**: it reaches the store only through U-1's repositories and the rules only through U-2's modules |
| **Gate F baseline** | 4 stories · 19 acceptance criteria · 19 numbered checkpoints **plus the 5 §6 inactive-account rows QA-192a…QA-192e = 24 checkpoint rows** — `unit-of-work-story-map.md` §2, §4.3, U-3 |
| **Unit boundary conditions** | 16 — `unit-of-work.md` §6.3.3 |
| **The logical components this unit maps** | **One** — the **shared OpenAPI document** this unit authors under **D-UG-01**. It is a **deliverable, not a runtime component**. **NFR-01** fixes its name, depth and content; **D-UG-01** fixes the authoring unit; **the file path is an open parameter** — `u-3-…-nfr-design/logical-components.md` §1 |

**Step 1 sources read.** `aidlc-docs/construction/u-3-access-and-accounts/nfr-design/logical-components.md` and `nfr-design-patterns.md` (in full) · `aidlc-docs/construction/u-3-access-and-accounts/nfr-requirements/nfr-requirements.md` and `tech-stack-decisions.md` · `aidlc-docs/construction/u-3-access-and-accounts/functional-design/business-logic-model.md`, `business-rules.md`, `domain-entities.md` · `aidlc-docs/inception/requirements/srs.md` §1.1–§1.4, §7.1–§7.4 · `aidlc-docs/inception/application-design/component-dependency.md` §10, §11 · `aidlc-docs/inception/application-design/components.md` C-1, C-2, C-3, §5, §6 · `aidlc-docs/inception/application-design/services.md` §4.1, §4.2, §5.4 · `aidlc-docs/inception/application-design/unit-of-work.md` §3.3, §5.3, §5.5, §5.6, §6.3.3 · `aidlc-docs/inception/application-design/unit-of-work-dependency.md` §3.3, §4.3 · `aidlc-docs/inception/application-design/unit-of-work-story-map.md` §2, §4.3 · `aidlc-docs/inception/plans/execution-plan.md` Infrastructure Design rationale · `aidlc-docs/aidlc-state.md` SECURITY-01…15, RESILIENCY-01…15, the Rollback Procedure, the Incident Response and COE Process, Open Items 25–29 and the eight closed resiliency decision points · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/security/baseline/security-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/resiliency/baseline/resiliency-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/testing/property-based/property-based-testing.md`.

**The execution-plan rationale this stage is executing.** `execution-plan.md` records Infrastructure Design as **EXECUTE** — *"Per-unit, and there is real infrastructure to design even though it is a local Compose topology: the three-container Compose file, the migration strategy, the PostgreSQL volume and backup/restore design (RESILIENCY-12, RESILIENCY-13), the narrow port exposure (SECURITY-07), the health checks (RESILIENCY-06), and the CI/CD validation pipeline (D-P1-28, D-P1-30). It is not skipped, because the alternative would be to leave the container topology, the persistence model and the pipeline implicit."* **At this unit the pipeline half is the only half with a surface of its own** — the Compose file, the migration strategy, the volume, the backup/restore design and the health checks are all U-1's, and the narrow port exposure binds at the shared topology rather than at this unit.

**The one scoping question the authorization raised, and how it was answered.** The authorization says *"for the project"*, not *"for all nine units"*. `core-workflow.md` marks Infrastructure Design **CONDITIONAL, per-unit** and `depth-levels.md` requires all of a stage's artefacts when it executes. **All nine units were executed in one continuous execution**, each plan recording `- [x] **Steps 7–9** — held at the nine-unit boundary`. **Surfaced so the user can correct it.**

---

## 2. Steps

- [x] **Step 1** — Analyze the Functional Design and NFR Design artefacts; identify the logical components needing infrastructure
- [x] **Step 2** — Create this plan
- [x] **Step 3** — Generate context-appropriate questions (§3), evaluating **all seven MANDATORY categories**
- [x] **Step 4** — Store this plan
- [x] **Step 5** — Collect and analyze answers (§3 — every answer is read from an approved source, or is recorded as an open parameter with no approved value)
- [x] **Step 6** — Generate the two mandatory artefacts (§4). The shared-infrastructure artefact is written **once, for all nine units**, and is not created by this unit
- [x] **Steps 7–9** — completion message, explicit approval, audit/state recording. **Completed 2026-12-16.** The single completion report was issued once, after U-9; the user explicitly approved Infrastructure Design Gate Step 8 — Option 1, Continue to Next Stage — on 2026-12-16 (`audit.md` Entry 87); the approval is recorded in `aidlc-docs/audit.md` and `aidlc-docs/aidlc-state.md`.

---

## 3. Questions and answers

Every question below was generated against the workflow's **seven categories**. **No category is skipped** — each carries a stated reason where its answer is "no approved source states one". **No question is left unanswered** and **no answer invents an infrastructure choice, a configuration value or a numeric target**: each is either read from an approved artefact or a closed decision, or recorded as an open parameter with no approved value.

### 3.1 Deployment Environment

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 1 | What is the deployment target? | **Docker Compose, for the local demo environment only.** The frontend, backend API and PostgreSQL each run in a **separate container**, orchestrated by Docker Compose. **Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope.** This unit deploys **inside the `api` container** — C-1, C-2, C-3, S-1 and S-2 are all `api/` components, and `common/guards/` sits inside `api/`, not beside it | D-P1-31 · D-P1-01 · SRS §1.1, §7.1 · `component-dependency.md` §10 · `unit-of-work.md` §5.3 |
| 2 | Is any cloud provider selected? | **No — and none may be selected.** The workflow's Step 2 says *"Focus on mapping to actual services (AWS, Azure, GCP, on-premise)"*, and **no approved source names a cloud provider**. The environment is **on-premise in the literal sense — a developer machine running Compose**. No AWS, Azure or GCP service is named by any approved document, and none is invented | D-P1-31 · D-P1-32 · RESILIENCY-08 · `aidlc-state.md` RESILIENCY-08 |
| 3 | Is there a regional or multi-zone topology? | **N/A.** RESILIENCY-08 is **N/A project-wide** — no cloud region, cluster or production environment exists. The multi-zone baseline applies *to production*; the local Compose topology provides the equivalent static-stability property. The user's Q31 answer is **D-P1-32** | RESILIENCY-08 · D-P1-32 · D-P1-25, D-P1-26, D-P1-31 |
| 4 | How many environments exist? | **One — the local demo environment.** No staging, no production and no preview environment is named by any approved source. D-P1-28's pipeline is **validation only** and deploys nowhere | D-P1-31 · D-P1-28 · D-P1-25 |
| 5 | Is the start command fixed? | **Yes — `docker compose up`, and the Dockerfile and compose file must build.** One command starts the whole stack, and this unit's three endpoints are reachable the moment it does | NFR-04 · SRS §7.1 · mentor Build line 4 |
| 6 | Does this unit add an environment? | **No.** It has no Dockerfile, no compose service, no `.env` of its own and no environment of its own | D-P1-31 · `unit-of-work.md` §5.3 |
| 7 | What environment configuration does this unit read? | **The initial passwords, and nothing else is named.** D-P1-19 fixes that initial passwords come from **local environment configuration**, never committed and never exposed in the README; NFR-05 fixes that `.env.example` is committed with every setting and `.env`, a password, a key or a token never are — old commits are scanned too. **No approved source names a variable**, so the variable names are an **open parameter** | D-P1-19 · NFR-05 · SECURITY-12 · SRS §1.4, §3.1, §7.1 |

### 3.2 Compute Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 8 | How many containers, and what runs in each? | **Exactly three — `web`, `api` and PostgreSQL — and no fourth.** The `api` container runs the NestJS application, the `domain/` package, the six repositories, the in-process renderer **and this unit's C-1, C-2, C-3, S-1 and S-2**. **`e2e/` is not a container** | D-P1-31 · D-P1-01 · `component-dependency.md` §10, §11 constraint 9 |
| 9 | Does this unit add a container? | **No — and no fourth container may be introduced.** The unit is in-process inside `api` | D-P1-31 · `component-dependency.md` §11 constraint 9 |
| 10 | How many instances of each service run? | **One of each.** D-P1-31 fixes the multi-container style and records one instance of each service. No replica count, no horizontal scale-out | D-P1-31 · RESILIENCY-09 |
| 11 | Is auto-scaling configured? | **No — and its absence is a recorded position, not a gap.** RESILIENCY-09 says *"For a single-factory workload the practical expression is container resource limits and documented upstream limits. No auto-scaling is configured, because there is no cluster and one instance of each service."* **RESILIENCY-09 is Guidance**, answered by Q30 → D-P1-31 | RESILIENCY-09 · D-P1-31 · `aidlc-state.md` RESILIENCY-09 |
| 12 | Are container resource limits fixed? | **The obligation is fixed; the values are not.** RESILIENCY-09's practical expression is **container resource limits** — a CPU and memory ceiling per container. **No approved source fixes a CPU or memory value**, so the limits are an **open parameter**. No value is invented | RESILIENCY-09 · `u-1-…-nfr-requirements.md` §2, §10 |
| 13 | Is there a sizing or capacity target? | **No.** D-P1-23 records that **no performance target is defined** — no response-time, page-load, throughput or concurrent-user target. The scope is roughly 120 employees and 8 managers, which is a **scope statement, not a capacity target**. This unit's own bound is structural: the team resolution is **one level deep**, a single query on `manager_id` and not a recursive traversal | D-P1-23 · `requirements.md` §6.3 · `nfr-design-patterns.md` §3 |
| 14 | Is a base image or runtime version pinned? | **The obligation is fixed; the tag is not.** SECURITY-09 requires current, supported runtime and framework versions, and SECURITY-10 requires **pinned tool versions and verified base images — no `latest` tags in production Dockerfiles or CI configurations**. **No approved source names a base image or a version**, so the image and its tag are an **open parameter** | SECURITY-09, SECURITY-10 · `nfr-requirements.md` §8 |
| 15 | Is a container registry used? | **No.** D-P1-31 places **container registries out of scope**. Images are built locally by Compose from the project's own Dockerfiles | D-P1-31 |
| 16 | Does the unit add a process, worker or thread? | **No.** No approved source specifies a worker, a thread pool or a background process anywhere in the system, and the unit's three endpoints are synchronous | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §3 |
| 17 | Do the two guard files need a runtime component? | **No.** `common/guards/role.guard.ts` and `common/guards/ownership.guard.ts` are **in-process request middleware inside the `api` process**. They add no process, no pool, no sidecar and no runtime component of any kind, and their file paths are the only two this unit has that are fixed | `components.md` C-2 · `unit-of-work.md` §5.3 · `tech-stack-decisions.md` §1 |
| 18 | Is there a per-unit resource limit? | **No, and none is invented.** A unit is an **ownership boundary, not a runtime boundary** — this unit's guards run on every route of the same `api` process that U-1's repositories and U-2's rules run in. Container resource limits are a **project-level open parameter** | `unit-of-work.md` §5.5 · RESILIENCY-09 |
| 19 | Does the OpenAPI document need a runtime? | **No — it is a committed file, not a served endpoint.** NFR-01 fixes that it is committed, named `openapi` / `swagger` / `api-docs` (`.yaml`, `.yml` or `.json`), **at most four folders deep**, and matches every endpoint. **No approved source specifies a documentation server, a Swagger UI route or an API-docs endpoint**, and none is introduced. **Its file path is an open parameter** | NFR-01 · D-UG-01 · SRS §2.7, §7.1 · `nfr-design/logical-components.md` §1 |

### 3.3 Storage Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 20 | Does this unit persist anything? | **No.** The unit holds no state of its own. Sign-in is a query with a token issue; logout writes nothing; the leave-type list is a read. **The six repositories and the connection pool are U-1's** | `services.md` §4.1, §4.2, §5.4 · `u-1-…-nfr-design/logical-components.md` §1 |
| 21 | Does it open a database connection? | **No — the `api` container is the only one that opens a database connection, and inside it the pool is U-1's.** This unit reaches the store only through `UserRepository.findByEmail`, `findDirectReports`, `findSubordinateManagers` and `LeaveTypeRepository.listAll` | `component-dependency.md` §11 constraint 4 · `services.md` §4.1, §4.2 · `u-1-…-nfr-design/logical-components.md` §1 |
| 22 | Is a session table, token denylist or revocation store provisioned? | **No — ABSENT, and the absence is a recorded design fact.** There is **no session table, no token denylist and no refresh-token mechanism**; SRS §3.7 keeps the session/token table **not modelled**, and constraint 12 forbids introducing one for the logout. **Logout revokes nothing** — a token captured before logout stays valid until its normal expiry. No approved source specifies a session store | SRS §2.2 notes, §3.7 · `components.md` §6.1 · `component-dependency.md` §11 constraint 12 · `services.md` §5.4 · `nfr-design/logical-components.md` §3 |
| 23 | Does the logout write anything? | **No.** It reads nothing beyond the guard's credential check, writes no row, opens no transaction and adds no persistence of any kind | `services.md` §4.1, §5.4 · `component-dependency.md` §7.2 |
| 24 | Is the password hash stored by this unit? | **No — the credential-storage half of SECURITY-12 is U-1's.** This unit verifies the credential against `password_hash`; the storage, the adaptive-hashing obligation and the breached-password check bind at U-1. **The hashing algorithm, its work factor, the breached-password list and the brute-force mechanism are open parameters** | SRS §1.4, §3.1 · D-P1-19 · SECURITY-12 · `nfr-requirements.md` §5.1, §10 |
| 25 | Is a volume, backup or restore relevant here? | **No.** RESILIENCY-12 and RESILIENCY-13 bind at U-1's store. The unit holds no data of its own, and **there is no session state to lose** — which is what keeps the unit free of an availability obligation of its own | RESILIENCY-12, RESILIENCY-13 · `nfr-requirements.md` §4 · `tech-stack-decisions.md` §2 |
| 26 | Is encryption at rest or in transit relevant here? | **No — the unit moves no data of its own.** SECURITY-01's obligations bind at the store, which is U-1's | SECURITY-01 · `u-1-…-nfr-design/logical-components.md` §3 |
| 27 | Is any object storage, file store or document store provisioned? | **No.** D-P1-15 fixes that **no PDF is stored**, SRS §3.7 excludes the attachment or document store explicitly, and no approved source specifies object storage. The leave-type list is a response body, not a file | D-P1-15 · SRS §3.6, §3.7 · `nfr-design/logical-components.md` §3 |
| 28 | Is a cache provisioned? | **No.** No approved source specifies a cache at any layer — no Redis, no in-memory cache, no token cache and no HTTP cache directive. **The access checks are per-request and in-process**, which is what makes the deny-by-default guard the whole of the access control | `nfr-requirements.md` §3 · `nfr-design-patterns.md` §4 · `nfr-design/logical-components.md` §3 |

### 3.4 Messaging Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 29 | Does this unit enqueue, publish or consume? | **No.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system, and the unit has nothing to enqueue. **Every mutating endpoint in the SRS is a synchronous `POST`** | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §3 |
| 30 | Is there an event stream, webhook or server-initiated push? | **No.** The API never calls `web/`. There is no webhook, no event stream and no server-initiated push | `component-dependency.md` §6.1, §10, §11 · `nfr-design-patterns.md` §2 |
| 31 | Is there a background worker or scheduled job? | **No.** No approved source specifies one, and no cron, scheduler or worker process exists | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §3 |
| 32 | Is there a dead-letter queue or retry queue? | **No — there is no queue to dead-letter into.** No retry, backoff or reconnection policy is specified by any approved source; D-P1-34 fixes the **scenarios**, not the mechanism | D-P1-34 · RESILIENCY-10 · `nfr-design-patterns.md` §2 |
| 33 | Does the sign-in rate limiter need a shared store? | **No store is introduced.** SECURITY-11 requires rate limiting on the sign-in endpoint, and the approved design places it at the application boundary on the route. **No approved source names a counter store, a product or a distributed limiter**, and none is invented. **The threshold, the window and the refusal code are open parameters** | SECURITY-11 · SRS §2.1 · `nfr-requirements.md` §5.5, §10 · `unit-of-work.md` §6.3.3 row 14 |

### 3.5 Networking Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 34 | What is the network topology? | **One Docker Compose network.** The `api` container reaches PostgreSQL **by service name** over the Compose network; `web` reaches `api` the same way. **No approved source names the network or fixes a subnet**, so both are **open parameters** | SRS §1.1 · D-P1-31 · `component-dependency.md` §10 |
| 35 | Which ports are published? | **`web`'s port for the local demo, and `api`'s port for `web/` and for `e2e/`.** The **PostgreSQL port is published only if the local demo needs it — never open to `0.0.0.0/0`**. **No approved source fixes a port number**, so the two published port numbers are **open parameters** | SRS §1.1 · SECURITY-07 · D-P1-31 · `component-dependency.md` §10, §11 constraint 5 |
| 36 | Is any inbound rule open to `0.0.0.0/0`? | **No, on the database.** SECURITY-07 requires deny-by-default and forbids an inbound `0.0.0.0/0` rule except for public-facing load balancers on 80/443 — and **no load balancer exists**, so that exception has no surface here | SECURITY-07 · `component-dependency.md` §11 constraint 5 · `aidlc-state.md` SECURITY-02 |
| 37 | Is a load balancer, API gateway or CDN introduced? | **No — and SECURITY-02 is N/A project-wide.** No load balancer, API gateway or CDN exists in this project, so the access-logging obligation on network intermediaries has no surface | SECURITY-02 · `aidlc-state.md` SECURITY-02 · `nfr-design/logical-components.md` §3 |
| 38 | Is there a firewall, security group or network ACL? | **No cloud firewall exists, and none is invented.** SECURITY-07's verification items name security groups, network ACLs, route tables, private subnets and NAT gateways — **all cloud constructs, and there is no cloud**. The equivalent posture is the Compose port-exposure discipline above | SECURITY-07 · D-P1-31, D-P1-32 · `component-dependency.md` §10 |
| 39 | Is TLS terminated anywhere? | **No termination point exists.** There is no load balancer and no gateway to terminate TLS at. SECURITY-01's TLS obligation applies to the **database connection**, and the browser-to-`web` path's transport is a **deployment value with no approved value** | SECURITY-01 · SECURITY-02 · SRS §1.4 |
| 40 | What is the CORS posture? | **Closed — the web container's origin only, never `SameSite=None`, never `*` on an authenticated endpoint.** The policy is fixed; **the literal origin is a deployment value with no approved value** | SECURITY-08 · `component-dependency.md` §11 constraint 6 · `nfr-requirements.md` §5.3, §10 |
| 41 | What does the credential's transport require? | **The attributes are fixed; three values are not.** The cookie is `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api`, and its `Max-Age` **equals the token's own expiry**, so the browser discards it exactly when the API would refuse the token. **The cookie's name, its `Domain` and the token's lifetime are open parameters** — no approved source fixes any of the three | `component-methods.md` §2.1, §2.2 · `components.md` C-1 responsibility 4 · `nfr-requirements.md` §5.2, §10 |
| 42 | Does this unit publish a port? | **No.** The only published ports are `web`'s and `api`'s, and the unit adds neither | SECURITY-07 · `component-dependency.md` §10 |
| 43 | Is there a timeout or retry relevant to this unit? | **No.** The unit's only external dependency is the database, reached in-process through U-1's repositories, so RESILIENCY-10's explicit-timeout obligation binds at U-1 with the pool size, statement timeout and connection ceiling all open there. **No circuit breaker and no bulkhead are introduced** — RESILIENCY-10's clauses are SHOULDs, and no approved source specifies either | RESILIENCY-10 · `nfr-design-patterns.md` §2 · `u-1-…-nfr-requirements.md` §2, §10 |
| 44 | Does `web/` hold a database credential? | **No.** The `web` container holds no connection string, driver or credential, so there are none to leak. **The `api` container is the only one that opens a database connection** | SECURITY-07 · `component-dependency.md` §11 constraints 3, 4 |

### 3.6 Monitoring Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 45 | What is the logging infrastructure? | **The log sink is U-1's, and this unit owns none.** SECURITY-03 requires **structured logging routed to a centralized log service** — timestamp, correlation ID, level, message — and **never passwords, tokens or personal data**. SECURITY-14 requires **append-only or tamper-evident storage, a minimum 90-day retention and alerting**. **The log destination, the retention period and the alert channel are open parameters at U-1** | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-design/logical-components.md` §3 |
| 46 | What does this unit contribute to logging? | **The events, not the infrastructure.** SECURITY-14 names **repeated authentication failures, privilege escalation and authorization failures** as the high-value security events. This unit's boundary is where they are produced; **U-1's sink is where they are carried**. **No log line, no log destination and no alert channel is invented here** | SECURITY-14 · `nfr-design-patterns.md` §5 · `nfr-requirements.md` §11.1 |
| 47 | Is a metrics platform configured? | **The obligation is fixed; the platform is not.** RESILIENCY-05 requires **metrics, structured logs and a dashboard definition** for the three Compose services. **No approved source names an observability platform, a dashboard tool or a metric**, and none is invented | RESILIENCY-05 · `nfr-design-patterns.md` §2 |
| 48 | Is distributed tracing configured? | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded **N/A — the architecture is not multi-service**. The correlation ID is the substitute, and it is a log field, not a trace | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| 49 | Does it expose a health probe? | **No.** RESILIENCY-06's shallow and deep probes are U-1's, and the unit has no process of its own to probe. **No health-endpoint path is fixed by any approved source** | RESILIENCY-06 · `nfr-design/logical-components.md` §3 |
| 50 | Are resiliency alarms configured? | **The obligation is fixed; the channel is not.** RESILIENCY-07 requires alarms for **database backup failure and error-rate degradation** and is **Applicable at project level** with no unit-specific surface. SECURITY-14's repeated-authentication-failure alert obligation is **satisfied through U-1's log boundary**. **No alarm channel or threshold is fixed by any approved source** | RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| 51 | Is there a resiliency assessment tool? | **Not configured, and recorded as a future improvement.** RESILIENCY-07's verification allows *"resiliency assessment tooling is configured **or documented as a future improvement**"*. No approved source names one; the local Compose topology has no cloud-native equivalent | RESILIENCY-07 · D-P1-31, D-P1-32 |

### 3.7 Shared Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 52 | Is there shared infrastructure across units? | **Yes — and this unit contributes none of it.** All nine units run inside **three containers that no unit owns exclusively**. This unit runs inside `api`, reaches the store only through U-1's repositories, and adds no container, no port, no volume and no service | D-P1-31 · `component-dependency.md` §10 · `nfr-design/logical-components.md` §1 |
| 53 | Is a `shared-infrastructure.md` artefact required? | **Yes — and it is written once, not by this unit.** The workflow's Step 6 says *"If shared infrastructure: Create `aidlc-docs/construction/shared-infrastructure.md`"*. The topology, the network, the volume, the pipeline and the resource-isolation position are shared by all nine units and are written once there rather than nine times. **This unit's plan records the dependency and creates no second copy** | `infrastructure-design.md` Step 6 · D-P1-31 |
| 54 | Is there multi-tenancy? | **No.** The system serves **one company** — Acme Textiles. There is no tenant concept, no tenant identifier and no per-tenant isolation. Multi-tenancy is a **shared-infrastructure strategy the workflow asks about, and this project has none** | `brd.md` · `prd.md` §3 · SRS §3 |
| 55 | What is the resource-isolation strategy? | **Container boundaries, not per-unit quotas.** A unit is an **ownership boundary, not a runtime boundary** — this unit's guards run on every route of the same `api` process that U-1's repositories and U-2's rules run in. **No per-unit resource quota, cgroup or namespace is specified by any approved source**, and none is invented | `unit-of-work.md` §5.5 · `component-dependency.md` §2 · D-P1-31 |
| 56 | Is there a CI/CD pipeline? | **Yes — GitHub Actions, validation only.** It runs on pushes and pull requests and performs **install dependencies → lint checks → automated tests → build the API and Web applications**. It **does** run the Playwright `e2e/` suite, with the workflow providing the required test database and application environment. **No automatic production deployment, no deployment credentials, no production infrastructure** | D-P1-28 · D-P1-30 · SRS §7.1 · `aidlc-state.md` Open Item 10 |
| 57 | Does the pipeline need a database service? | **Yes — because D-P1-30 says the Playwright suite runs in CI, and the workflow must provide the test database and the application environment.** That is a **CI service container**, not a fourth application container; the three-container topology is unchanged. **No fixture store, no snapshot mechanism and no test-data service is specified by any approved source** | D-P1-30 · D-P1-31 · `u-9-…-nfr-design/logical-components.md` §3 |
| 58 | Does the pipeline deploy? | **No.** D-P1-28 fixes the pipeline as **limited to validation of the project code**. There is no deployment step, no environment secret and no production infrastructure | D-P1-28 · D-P1-25, D-P1-31 |
| 59 | Is a secrets manager used? | **Not named — ABSENT.** SECURITY-12 requires the discipline — credentials come from **local environment configuration**, never committed — and **no secrets-manager product is named by any approved source**. `.env.example` is committed; `.env` never is | SECURITY-12 · D-P1-19 · NFR-05 · `nfr-design/logical-components.md` §3 |
| 60 | Is a dependency scanner or SBOM tool configured in the pipeline? | **The obligation is fixed; the tool is not.** SECURITY-10 requires **a dependency vulnerability scanner** and **an SBOM for production deployments**. **No approved source names either**, and the SBOM clause's *"for production deployments"* has no production deployment here | SECURITY-10 · NFR-22 · `nfr-requirements.md` §8 |
| 61 | Does the shared OpenAPI document need shared infrastructure? | **No.** It is a **document artefact — not a component, not a service, not a transaction** — committed to the repository, authored by this unit under D-UG-01, added to by U-4, U-5, U-6 and U-7, and consumed by U-8. It adds no container, no port, no volume, no service and no endpoint. **Its file path is an open parameter** | D-UG-01 · NFR-01 · `unit-of-work.md` §3.3, §5.6 · `unit-of-work-dependency.md` §3.3 |

### 3.8 The question this stage did not ask, and why

**No clarification file was created.** The user's authorization says *"Ask me only when an unresolved decision is essential to complete the Infrastructure Design."* Every unresolved item above is an **open parameter whose obligation is already fixed by an approved source** — the obligation binds, the value does not. **None blocks the design**: each can be recorded as an open parameter and carried forward, which is exactly what the authorization's second instruction requires. Asking for the values the sources do not fix would be inventing a decision surface the user did not ask for.

**The eight resiliency decision points were not re-asked.** This stage references them; it does not reopen them.

| Closed decision | Position |
|---|---|
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| **The stack and the container topology** | Fixed at Requirements Analysis by **D-P1-01** and **D-P1-31**. Not re-opened here |
| **The OpenAPI document's authoring unit** | **D-UG-01.** This unit owns the initial shared document. Recorded, not derived |
| **The logout coverage gap** | **Open Item 25** — carried forward and deliberately visible. No story, criterion or checkpoint is created |

---

## 4. Artefacts generated

| Artefact | Path |
|----------|------|
| The unit's infrastructure design | `aidlc-docs/construction/u-3-access-and-accounts/infrastructure-design/infrastructure-design.md` |
| The unit's deployment architecture | `aidlc-docs/construction/u-3-access-and-accounts/infrastructure-design/deployment-architecture.md` |
| The shared infrastructure | `aidlc-docs/construction/shared-infrastructure.md` — **one document for all nine units**, written once. **Not created by this unit** |

---

**End of `u-3-access-and-accounts-infrastructure-design-plan.md`.**
