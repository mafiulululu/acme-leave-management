# Infrastructure Design Plan — U-1 Foundations and Data Access

**Stage:** Construction — Infrastructure Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/infrastructure-design.md`
**Authorized by:** the user's Infrastructure Design authorization of 2026-12-15 — *"Proceed with Construction — Infrastructure Design for the project"*.
**Unit slug:** `u-1-foundations-and-data-access`. The workflow's `{unit-name}` placeholder is not fixed by any approved document; this slug is a **directory-placement choice only**, identical to the one the Functional Design, NFR Requirements and NFR Design plans used.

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
| **The logical components this unit maps** | **Four** — connection pool · migration runner · health probe · log sink — `u-1-…-nfr-design/logical-components.md` §1 |

**Step 1 sources read.** `aidlc-docs/construction/u-1-foundations-and-data-access/nfr-design/nfr-design-patterns.md` and `logical-components.md` (in full) · `aidlc-docs/construction/u-1-foundations-and-data-access/nfr-requirements/nfr-requirements.md` and `tech-stack-decisions.md` · `aidlc-docs/construction/u-1-foundations-and-data-access/functional-design/business-logic-model.md`, `business-rules.md`, `domain-entities.md` · `aidlc-docs/inception/requirements/srs.md` §1.1–§1.4, §7.1–§7.4 · `aidlc-docs/inception/application-design/component-dependency.md` §10, §11 · `aidlc-docs/inception/plans/execution-plan.md` Infrastructure Design rationale · `aidlc-docs/aidlc-state.md` SECURITY-01…15, RESILIENCY-01…15, the Rollback Procedure, the Incident Response and COE Process, and the eight closed resiliency decision points · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/security/baseline/security-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/resiliency/baseline/resiliency-baseline.md`.

**The execution-plan rationale this stage is executing.** `execution-plan.md` records Infrastructure Design as **EXECUTE** — *"Per-unit, and there is real infrastructure to design even though it is a local Compose topology: the three-container Compose file, the migration strategy, the PostgreSQL volume and backup/restore design (RESILIENCY-12, RESILIENCY-13), the narrow port exposure (SECURITY-07), the health checks (RESILIENCY-06), and the CI/CD validation pipeline (D-P1-28, D-P1-30). It is not skipped, because the alternative would be to leave the container topology, the persistence model and the pipeline implicit."*

**The one scoping question the authorization raised, and how it was answered.** The authorization says *"Infrastructure Design **for the project**"* — not *"for all nine units"*, as the three previous authorizations said. `core-workflow.md` marks Infrastructure Design **CONDITIONAL, per-unit**, and `depth-levels.md` states that when a stage executes, **all** its defined artefacts are created. **All nine units were therefore executed in one continuous execution**, each plan recording `- [x] **Steps 7–9** — held at the nine-unit boundary`. **This is surfaced so the user can correct it.** It is a scope reading, not an approved fact.

---

## 2. Steps

- [x] **Step 1** — Analyze the Functional Design and NFR Design artefacts; identify the logical components needing infrastructure
- [x] **Step 2** — Create this plan
- [x] **Step 3** — Generate context-appropriate questions (§3 below), evaluating **all seven MANDATORY categories**
- [x] **Step 4** — Store this plan
- [x] **Step 5** — Collect and analyze answers (§3 — every answer is read from an approved source, or is recorded as an open parameter with no approved value)
- [x] **Step 6** — Generate the two mandatory artefacts (§4) and the shared-infrastructure artefact
- [x] **Steps 7–9** — completion message, explicit approval, audit/state recording. **Completed 2026-12-16.** The single completion report was issued once, after U-9; the user explicitly approved Infrastructure Design Gate Step 8 — Option 1, Continue to Next Stage — on 2026-12-16 (`audit.md` Entry 87); the approval is recorded in `aidlc-docs/audit.md` and `aidlc-docs/aidlc-state.md`.

---

## 3. Questions and answers

Every question below was generated against the workflow's **seven categories**. **No category is skipped** — each carries a stated reason where its answer is "no approved source states one". **No question is left unanswered** and **no answer invents an infrastructure choice, a configuration value or a numeric target**: each is either read from an approved artefact or a closed decision, or recorded as an open parameter with no approved value.

### 3.1 Deployment Environment

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 1 | What is the deployment target? | **Docker Compose, for the local demo environment only.** The frontend, backend API and PostgreSQL each run in a **separate container**, orchestrated by Docker Compose. **Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope.** No production deployment commitment is introduced | D-P1-31 · D-P1-01 · SRS §1.1, §7.1 |
| 2 | Is any cloud provider selected? | **No — and none may be selected.** The workflow's Step 2 says *"Focus on mapping to actual services (AWS, Azure, GCP, on-premise)"*, and **no approved source names a cloud provider**. The environment is **on-premise in the literal sense — a developer machine running Compose**. No AWS, Azure or GCP service is named by any approved document, and none is invented | D-P1-31 · D-P1-32 · RESILIENCY-08 · `aidlc-state.md` RESILIENCY-08 |
| 3 | Is there a regional or multi-zone topology? | **N/A.** RESILIENCY-08 is **N/A project-wide** — no cloud region, cluster or production environment exists. The multi-zone baseline applies *to production*; the local Compose topology provides the equivalent static-stability property. The user's Q31 answer is **D-P1-32** | RESILIENCY-08 · D-P1-32 · D-P1-25, D-P1-26, D-P1-31 |
| 4 | How many environments exist? | **One — the local demo environment.** No staging, no production, no preview environment is named by any approved source. D-P1-28's pipeline is **validation only** and deploys nowhere | D-P1-31 · D-P1-28 · D-P1-25 |
| 5 | Is the start command fixed? | **Yes — `docker compose up`, and the Dockerfile and compose file must build.** One command starts the whole stack | NFR-04 · SRS §7.1 · mentor Build line 4 |
| 6 | What is the environment-configuration discipline? | **`.env.example` is committed with every setting; `.env`, a password, a key or a token are never committed — old commits are scanned too.** The initial passwords come from **local environment configuration** | NFR-05 · D-P1-19 · SECURITY-12 · SRS §1.4, §7.1 |

### 3.2 Compute Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 7 | How many containers, and what runs in each? | **Exactly three — `web`, `api` and PostgreSQL — and no fourth.** The `api` container runs the NestJS application, the `domain/` package, the six repositories and the in-process renderer. **`e2e/` is not a container** | D-P1-31 · D-P1-01 · `component-dependency.md` §10, §11 constraint 9 |
| 8 | How many instances of each service run? | **One of each.** D-P1-31 fixes the multi-container style and records that there is one instance of each service. No replica count, no horizontal scale-out | D-P1-31 · RESILIENCY-09 |
| 9 | Is auto-scaling configured? | **No — and its absence is a recorded position, not a gap.** RESILIENCY-09 says *"For a single-factory workload the practical expression is container resource limits and documented upstream limits. No auto-scaling is configured, because there is no cluster and one instance of each service."* **RESILIENCY-09 is Guidance**, answered by Q30 → D-P1-31 | RESILIENCY-09 · D-P1-31 · `aidlc-state.md` RESILIENCY-09 |
| 10 | Are container resource limits fixed? | **The obligation is fixed; the values are not.** RESILIENCY-09's practical expression is **container resource limits** — a CPU and memory ceiling per container. **No approved source fixes a CPU or memory value**, so the limits are an **open parameter**. No value is invented | RESILIENCY-09 · `nfr-requirements.md` §2, §10 |
| 11 | Is there a sizing or capacity target? | **No.** D-P1-23 records that **no performance target is defined** — no response-time, page-load, throughput or concurrent-user target. The scope is roughly 120 employees and 8 managers, which is a **scope statement, not a capacity target** | D-P1-23 · `requirements.md` §6 · `aidlc-state.md` Open Item 8 |
| 12 | Is a base image or runtime version pinned? | **The obligation is fixed; the tag is not.** SECURITY-09 requires current, supported runtime and framework versions, and SECURITY-10 requires **pinned tool versions and verified base images — no `latest` tags in production Dockerfiles or CI configurations**. **No approved source names a base image or a version**, so the image and its tag are an **open parameter** | SECURITY-09, SECURITY-10 · `nfr-requirements.md` §5, §10 |
| 13 | Is a container registry used? | **No.** D-P1-31 places **container registries out of scope**. Images are built locally by Compose from the project's own Dockerfiles | D-P1-31 |

### 3.3 Storage Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 14 | Which database? | **PostgreSQL**, reached through the Node.js ORM layer of the NestJS API in `api/`, running as a container in the Docker Compose topology. The five reasons are SRS §1.2's and are not re-opened | D-P1-01 · NFR-02 · SRS §1.1, §1.2, §1.3 |
| 15 | Is the schema created by migrations? | **Yes — migrations, with invented seed data loaded so the app can be tried at once.** This is the **migration runner** component this unit owns | NFR-03 · mentor Build line 3 · `nfr-design/logical-components.md` §1 |
| 16 | Is a PostgreSQL volume defined? | **The persistence requirement is fixed; the volume's shape is not.** A container that holds the only copy of the data must persist it beyond the container's life — that is what makes NFR-03's migrations and D-P1-29's backup-and-restore runbook meaningful. **No approved source names a volume, a mount path or a driver**, so the volume's name, mount path and driver are **open parameters** | NFR-03 · D-P1-29 · RESILIENCY-12, RESILIENCY-13 · SRS §1.4 |
| 17 | Is encryption at rest configured? | **The obligation is fixed; the mechanism is not.** SECURITY-01 requires that **no storage resource is defined without an encryption configuration block** and that database instances have storage encryption enabled. **No approved source names a key service, a customer-managed key or a volume-encryption mechanism**, and none is invented | SECURITY-01 · SRS §1.4 · `nfr-design/nfr-design-patterns.md` §5 |
| 18 | Is encryption in transit enforced? | **Yes — connections must use TLS.** SRS §1.4 fixes it and SECURITY-01 requires **TLS 1.2+ for all data movement in and out of the store** and that **no database connection string uses an unencrypted protocol**. **No approved source names a certificate source or a TLS configuration**, so the certificate provisioning is an **open parameter** | SECURITY-01 · SRS §1.4 |
| 19 | Is there a backup mechanism? | **The practice is required; the numbers are not.** RESILIENCY-12 is **Applicable** — automated PostgreSQL backups, a retention policy, encrypted backups and a documented validation process. **No schedule, retention period or validation cadence is fixed by any approved source**, and RESILIENCY-12's cross-region replication clause is **not applicable** — there is no second region (D-P1-32) | RESILIENCY-12 · D-P1-26 · D-P1-32 · `nfr-requirements.md` §4, §10 |
| 20 | Is there a restore and failback procedure? | **Yes — a runbook, not a script.** RESILIENCY-13 requires a restore runbook and failback from backup; D-P1-29 requires a **backup-and-restore recovery procedure for destructive or non-reversible data changes** instead of claiming every migration can be reversed. **The executable content is written when the migrations are authored** — creation and application remain under the user's control | RESILIENCY-13 · D-P1-29 · `aidlc-state.md` *Rollback Procedure (D-P1-29, D-P1-35)* |
| 21 | Is there an RPO or a data-loss window? | **No.** D-P1-26 records **no RTO, no RPO, no guaranteed recovery objective, best-effort recovery**. RESILIENCY-12's *"according to the defined RPO"* therefore has **no defined RPO to be according to**, and that absence is recorded rather than filled | D-P1-26 · RESILIENCY-02, RESILIENCY-12 · `aidlc-state.md` Open Item 9 |
| 22 | Is any object storage, file store or document store provisioned? | **No.** D-P1-15 fixes that **no PDF is stored**, SRS §3.7 excludes the attachment or document store explicitly, and no approved source specifies object storage. The letter exists only as the response body of the request that asked for it | D-P1-15 · SRS §3.6, §3.7 · `u-7-…-nfr-design/logical-components.md` §3 |
| 23 | Is a cache provisioned? | **No.** No approved source specifies a cache at any layer — no Redis, no in-memory cache, no HTTP cache directive | `nfr-design/logical-components.md` §3 · `nfr-design/nfr-design-patterns.md` §6 |

### 3.4 Messaging Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 24 | Is a message broker, queue or event bus provisioned? | **No.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system, and this unit has nothing to enqueue. The system is **synchronous request-response end to end** | SRS §2.1–§2.5 · `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §3 |
| 25 | Is there an event stream, webhook or server-initiated push? | **No.** The API never calls `web/`. There is no webhook, no event stream and no server-initiated push | `component-dependency.md` §6.1, §10, §11 · `nfr-design/nfr-design-patterns.md` §6 |
| 26 | Is there a background worker or scheduled job? | **No.** No approved source specifies one. The migration runner is **invoked**, not scheduled, and no cron, scheduler or worker process exists | SRS §2.1–§2.5 · NFR-03 · `nfr-design/logical-components.md` §1 |
| 27 | Is there a dead-letter queue or retry queue? | **No — there is no queue to dead-letter into.** No retry, backoff or reconnection policy is specified by any approved source; D-P1-34 fixes the **scenarios**, not the mechanism | D-P1-34 · RESILIENCY-10 · `nfr-design/nfr-design-patterns.md` §6 |

### 3.5 Networking Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 28 | What is the network topology? | **One Docker Compose network.** The `api` container reaches PostgreSQL **by service name** over the Compose network; `web` reaches `api` the same way. No approved source names the network or fixes a subnet | SRS §1.1 · D-P1-31 · `component-dependency.md` §10 |
| 29 | Which ports are published? | **`web`'s port for the local demo, and `api`'s port for `web/` and for `e2e/`.** The **PostgreSQL port is published only if the local demo needs it — never open to `0.0.0.0/0`** | SRS §1.1 · SECURITY-07 · D-P1-31 · `component-dependency.md` §10, §11 constraint 5 |
| 30 | Is any inbound rule open to `0.0.0.0/0`? | **No, on the database.** SECURITY-07 requires deny-by-default and forbids an inbound `0.0.0.0/0` rule except for public-facing load balancers on 80/443 — and **no load balancer exists**, so that exception has no surface here | SECURITY-07 · `component-dependency.md` §11 constraint 5 · `aidlc-state.md` SECURITY-02 |
| 31 | Is a load balancer, API gateway or CDN introduced? | **No — and SECURITY-02 is N/A project-wide.** No load balancer, API gateway or CDN exists in this project, so the access-logging obligation on network intermediaries has no surface | SECURITY-02 · `aidlc-state.md` SECURITY-02 · `nfr-design/logical-components.md` §3 |
| 32 | Is there a firewall, security group or network ACL? | **No cloud firewall exists, and none is invented.** SECURITY-07's verification items name security groups, network ACLs, route tables, private subnets and NAT gateways — **all cloud constructs, and there is no cloud**. The equivalent posture is the Compose port-exposure discipline above: only the ports the demo needs are published, and the database is never published to `0.0.0.0/0` | SECURITY-07 · D-P1-31, D-P1-32 · `component-dependency.md` §10 |
| 33 | Is TLS terminated anywhere? | **No termination point exists.** There is no load balancer and no gateway to terminate TLS at. SECURITY-01's TLS obligation applies to the **database connection**, and the browser-to-`web` path's transport is a **deployment value with no approved value** | SECURITY-01 · SECURITY-02 · SRS §1.4 · `nfr-design/nfr-design-patterns.md` §5 |
| 34 | What is the CORS posture? | **Closed — the web container's origin only, never `SameSite=None`, never `*` on an authenticated endpoint.** The policy is fixed; **the literal origin is a deployment value with no approved value** | SECURITY-08 · `component-dependency.md` §11 constraint 6 · `nfr-design/nfr-design-patterns.md` §5, §6 |
| 35 | Does `web/` hold a database credential? | **No.** The `web` container holds no connection string, driver or credential, so there are none to leak. **The `api` container is the only one that opens a database connection** | SECURITY-07 · `component-dependency.md` §11 constraints 3, 4 · `u-8-…-nfr-design/logical-components.md` §2 |
| 36 | Is there a rate limiter at the network edge? | **No edge exists.** The rate limit is **application-level, on the sign-in endpoint**, and it is U-3's. **No approved source fixes a rate, a window or a threshold** | SECURITY-11 · SRS §2.1 · `u-3-…-nfr-requirements.md` §5, §10 |

### 3.6 Monitoring Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 37 | What is the logging infrastructure? | **The log sink is this unit's.** SECURITY-03 requires **structured logging routed to a centralized log service** — timestamp, correlation ID, level, message, and **never passwords, tokens or personal data**. SECURITY-14 requires **append-only or tamper-evident storage, a minimum 90-day retention, and alerting** for repeated authentication failures, privilege escalation and authorization failures. **The log destination, the retention period and the alert channel are open parameters** — no approved source names a product or a value | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-design/logical-components.md` §1, §4 |
| 38 | Is a metrics platform configured? | **The obligation is fixed; the platform is not.** RESILIENCY-05 requires **metrics, structured logs and a dashboard definition** for the three Compose services. **No approved source names an observability platform, a dashboard tool or a metric**, and none is invented | RESILIENCY-05 · `nfr-design/nfr-design-patterns.md` §6 |
| 39 | Is distributed tracing configured? | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded **N/A — the architecture is not multi-service**. The correlation ID is the substitute, and it is a log field, not a trace | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 · `nfr-design/nfr-design-patterns.md` §5 |
| 40 | What are the health checks? | **Two probes, no path fixed.** RESILIENCY-06 is **Applicable**: a **shallow** health endpoint on `api/` confirming the process is running, and a **deep** health check verifying PostgreSQL connectivity. **Load-balancer integration is N/A** (no load balancer) and **synthetic monitoring is N/A** (no public-facing endpoint). **No health-endpoint path is fixed by any approved source** | RESILIENCY-06 · SECURITY-02 · D-P1-31 · `nfr-design/logical-components.md` §1, §4 |
| 41 | Are resiliency alarms configured? | **The obligation is fixed; the channel is not.** RESILIENCY-07 requires alarms for **database backup failure and error-rate degradation**. RESILIENCY-07 is **Applicable at project level** with no unit-specific surface. **No alarm channel or threshold is fixed by any approved source** | RESILIENCY-07 · `nfr-requirements.md` §11.2 · `aidlc-state.md` RESILIENCY-07 |
| 42 | Is there a resiliency assessment tool? | **Not configured, and recorded as a future improvement.** RESILIENCY-07's verification allows *"resiliency assessment tooling is configured **or documented as a future improvement**"*. No approved source names one; the local Compose topology has no cloud-native equivalent | RESILIENCY-07 · D-P1-31, D-P1-32 |

### 3.7 Shared Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 43 | Is there shared infrastructure across units? | **Yes — and it is the whole of the infrastructure.** All nine units run inside **three containers that no unit owns exclusively**: `web`, `api` and PostgreSQL. The connection pool, migration runner, health probe and log sink are **U-1's components inside the `api` container**, and every other unit reaches the store through them | D-P1-31 · `component-dependency.md` §10 · `nfr-design/logical-components.md` §1 |
| 44 | Is a `shared-infrastructure.md` artefact required? | **Yes.** The workflow's Step 6 says *"If shared infrastructure: Create `aidlc-docs/construction/shared-infrastructure.md`"*. The topology, the network, the volume, the pipeline and the resource-isolation position are shared by all nine units and are written once there rather than nine times | `infrastructure-design.md` Step 6 · D-P1-31 |
| 45 | Is there multi-tenancy? | **No.** The system serves **one company** — Acme Textiles. There is no tenant concept, no tenant identifier and no per-tenant isolation. Multi-tenancy is a **shared-infrastructure strategy the workflow asks about, and this project has none** | `brd.md` · `prd.md` §3 · SRS §3 |
| 46 | What is the resource-isolation strategy? | **Container boundaries, not per-unit quotas.** A unit is an **ownership boundary, not a runtime boundary** — U-2 and U-7 both live in `api/`'s `domain/`, and U-4, U-5, U-6 and U-7 all run in the same `api` process. **No per-unit resource quota, cgroup or namespace is specified by any approved source**, and none is invented | `unit-of-work.md` §5.5 · `component-dependency.md` §2 · D-P1-31 |
| 47 | Is there a CI/CD pipeline? | **Yes — GitHub Actions, validation only.** It runs on pushes and pull requests and performs **install dependencies → lint checks → automated tests → build the API and Web applications**. It **does** run the Playwright `e2e/` suite, with the workflow providing the required test database and application environment. **No automatic production deployment, no deployment credentials, no production infrastructure** | D-P1-28 · D-P1-30 · SRS §7.1 · `aidlc-state.md` Open Item 10 |
| 48 | Does the pipeline need a database service? | **Yes — because D-P1-30 says the Playwright suite runs in CI, and the workflow must provide the test database and the application environment.** That is a **CI service container**, not a fourth application container; the three-container topology is unchanged | D-P1-30 · D-P1-31 · `u-9-…-nfr-design/logical-components.md` §3 |
| 49 | Is the CI runtime a performance concern? | **No, and it does not touch D-P1-23.** A browser install plus a database service is materially slower than lint-and-test alone. That is a consequence of D-P1-30, not a product performance problem, and **the mentor's API 80% / web 65% coverage thresholds are unaffected** | D-P1-30 · D-P1-23 · NFR-17 |
| 50 | Is a dependency scanner or SBOM tool configured in the pipeline? | **The obligation is fixed; the tool is not.** SECURITY-10 requires **a dependency vulnerability scanner** and **an SBOM for production deployments**. **No approved source names either**, and the SBOM clause's *"for production deployments"* has no production deployment here | SECURITY-10 · NFR-22 · `nfr-requirements.md` §5.6, §10 |
| 51 | Does the pipeline deploy? | **No.** D-P1-28 fixes the pipeline as **limited to validation of the project code**. There is no deployment step, no environment secret and no production infrastructure | D-P1-28 · D-P1-25, D-P1-31 |
| 52 | Is a secrets manager used? | **Not named.** SECURITY-12 requires the discipline — credentials come from **local environment configuration**, never committed — and **no secrets-manager product is named by any approved source**. `.env.example` is committed; `.env` never is | SECURITY-12 · D-P1-19 · NFR-05 · `nfr-design/nfr-design-patterns.md` §6 |

### 3.8 The question this stage did not ask, and why

**No clarification file was created.** The user's authorization says *"Ask me only when an unresolved decision is essential to complete the Infrastructure Design."* Every unresolved item above is an **open parameter whose obligation is already fixed by an approved source** — the obligation binds, the value does not. **None blocks the design**: each can be recorded as an open parameter and carried forward, which is exactly what the authorization's second instruction requires. Asking for forty values the sources do not fix would be inventing a decision surface the user did not ask for.

**The eight resiliency decision points were not re-asked.** Q26–Q33 are **closed at Requirements Analysis** as D-P1-26 … D-P1-34. This stage references them; it does not reopen them.

---

## 4. Artefacts generated

| Artefact | Path |
|----------|------|
| The unit's infrastructure design | `aidlc-docs/construction/u-1-foundations-and-data-access/infrastructure-design/infrastructure-design.md` |
| The unit's deployment architecture | `aidlc-docs/construction/u-1-foundations-and-data-access/infrastructure-design/deployment-architecture.md` |
| The shared infrastructure | `aidlc-docs/construction/shared-infrastructure.md` — **one document for all nine units**, because the topology is shared |

---

**End of `u-1-foundations-and-data-access-infrastructure-design-plan.md`.**
