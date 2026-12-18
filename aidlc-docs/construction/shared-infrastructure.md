# Shared Infrastructure

**Stage:** Construction — Infrastructure Design
**Scope:** **All nine units — U-1 … U-9**
**Date:** 2026-12-15
**Created under:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/infrastructure-design.md` Step 6 — *"If shared infrastructure: Create `aidlc-docs/construction/shared-infrastructure.md`"*
**Referenced by:** every unit's `infrastructure-design.md` §8 and `deployment-architecture.md` §5

> This document is **the single authoritative statement of the infrastructure the nine units share**. It creates **no requirement, no decision and no target**. Every position below is read from an approved artefact, a closed decision or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled. **No unit's own artefacts duplicate this document** — each states its place in the topology and nothing more.

---

## 1. Why this document exists

The nine units are **ownership boundaries, not runtime boundaries**. There are exactly **three containers**, and no unit owns one exclusively. Every unit runs inside `api` or inside `web`, reaches the store through **U-1's** repositories, is logged by **U-1's** sink, is probed by **U-1's** probes and is validated by **one** pipeline.

Writing the topology nine times would create nine drift surfaces for a fact that is one fact. It is therefore written **once, here**.

| | |
|---|---|
| **What is shared** | The three-container Compose topology · the one network · the PostgreSQL volume and its persistence posture · the CI validation pipeline · the resource-isolation position · the multi-tenancy position |
| **What is not shared** | Each unit's own logical components, its own open parameters and its own boundary conditions — those stay in the unit's two artefacts |
| **Who authored it** | The Infrastructure Design stage, under the user's authorization of 2026-12-15 |
| **What it does not do** | It does not restate a unit's design, and it creates no rule, no entity, no endpoint, no story, no criterion and no checkpoint |

---

## 2. The deployment target

| Aspect | Position | Source |
|---|---|---|
| **Deployment target** | **Docker Compose, for the local demo environment only.** The frontend, backend API and PostgreSQL each run in a **separate container**, orchestrated by Docker Compose | D-P1-31 · D-P1-01 · SRS §1.1, §7.1 |
| **What is out of scope** | **Kubernetes, container clusters, container registries and production deployment infrastructure.** No production deployment commitment is introduced | D-P1-31 |
| **Cloud provider** | **None — and none may be named.** The workflow's Step 2 asks the stage to map components to actual services, and **no approved source names AWS, Azure or GCP**. The environment is **on-premise in the literal sense — a developer machine running Compose** | D-P1-31 · D-P1-32 · RESILIENCY-08 |
| **Regional or multi-zone topology** | **N/A project-wide.** RESILIENCY-08 is recorded N/A — no cloud region, cluster or production environment exists. The multi-zone baseline applies to production; the local Compose topology provides the equivalent static-stability property | RESILIENCY-08 · D-P1-32 · `aidlc-state.md` RESILIENCY-08 |
| **Environments** | **One — the local demo environment.** No staging, no production and no preview environment is named by any approved source | D-P1-31 · D-P1-28 · D-P1-25 |
| **The start command** | **`docker compose up`, and the Dockerfile and compose file must build.** One command starts the whole stack | NFR-04 · SRS §7.1 · mentor Build line 4 |
| **Environment configuration** | **`.env.example` is committed with every setting; `.env`, a password, a key or a token are never committed — old commits are scanned too.** The initial passwords come from **local environment configuration**, never exposed in the README. **No approved source names a variable, so the variable names are an open parameter** | NFR-05 · D-P1-19 · SECURITY-12 · SRS §1.4, §3.1, §7.1 |
| **Production readiness** | **Not claimed.** Completion is an acceptance state, not an operational state | D-P1-25 · SRS §7.4 |
| **Change management** | **Exempt — N/A.** No CAB, no change gate; the rationale is documented | D-P1-27 · SRS §7.4 |

---

## 3. The three containers

**Exactly three, and no fourth. This is a fixed constraint, not a starting point.**

| # | Container | What runs in it | Which units live there | What it publishes | What it reaches |
|---|---|---|---|---|---|
| 1 | **`web`** | The Next.js application — W-1 … W-5 | **U-8** | **The browser's port, for the local demo.** The port number is an open parameter | **`api` over the internal network, by service name, over HTTP only.** Never PostgreSQL |
| 2 | **`api`** | The NestJS application, the `domain/` package, the six repositories and the in-process renderer | **U-1, U-2, U-3, U-4, U-5, U-6, U-7** | **The API's port, for `web/` and for `e2e/`.** The port number is an open parameter | **PostgreSQL over the internal network, by service name.** It is the **only** container that opens a database connection |
| 3 | **PostgreSQL** | The database | *(none — no unit lives in it)* | **Nothing to `0.0.0.0/0`.** Published to the host only if the local demo needs it | **Nothing** |

**`e2e/` is not a container.** It runs from the host or a test runner against the **published `web` port**, and it may not reach past the authorization layer.

| Aspect | Position | Source |
|---|---|---|
| **The container count** | **Three — `web`, `api` and PostgreSQL — and no fourth may be introduced** | D-P1-31 · D-P1-01 · `component-dependency.md` §10, §11 constraint 9 |
| **Instances** | **One of each service.** No replica count and no horizontal scale-out is specified by any approved source | D-P1-31 · RESILIENCY-09 |
| **Auto-scaling** | **None, and its absence is a recorded position.** There is no cluster and one instance of each service | RESILIENCY-09 · D-P1-31 · `aidlc-state.md` RESILIENCY-09 |
| **Resource limits** | **The obligation is fixed; the values are not.** RESILIENCY-09's practical expression is a CPU and memory ceiling per container. **No approved source fixes a CPU or memory value**, so the limits are an **open parameter at project level** | RESILIENCY-09 · `nfr-requirements.md` §2, §10 |
| **Sizing / capacity target** | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. The scope of roughly 120 employees and 8 managers is a **scope statement, not a capacity target** | D-P1-23 · `requirements.md` §6 · `aidlc-state.md` Open Item 8 |
| **Base image and runtime version** | **The obligation is fixed; the tag is not.** SECURITY-09 requires current, supported runtime and framework versions; SECURITY-10 requires pinned tool versions and verified base images, with no `latest` tags in production Dockerfiles or CI configurations. **No approved source names a base image or a version** | SECURITY-09, SECURITY-10 · `nfr-requirements.md` §8 |
| **Container registry** | **None.** D-P1-31 places container registries out of scope. Images are built locally by Compose from the project's own Dockerfiles | D-P1-31 |
| **Processes, workers, threads** | **None added anywhere.** No approved source specifies a worker, a thread pool or a background process in the whole system. **U-1's migration runner is invoked, not scheduled** | SRS §2.1–§2.5 · NFR-03 · `u-1-…-nfr-design/logical-components.md` §1, §3 |
| **What `web` holds** | **No database credential, driver or connection string.** The credential never reaches the browser, and the `HttpOnly` cookie cannot be read by script | SECURITY-07 · `component-dependency.md` §11 constraints 3, 4 · `u-8-…-nfr-design/logical-components.md` §2 |
| **What `api` holds** | **The only database connection in the system**, and inside it the connection is **U-1's pool**. No `api/` module may import another module's repository | SRS §1.1 · `component-dependency.md` §11 constraints 1, 4 |

---

## 4. The topology

```
                        the developer machine  (the host)
  +--------------------------------------------------------------------+
  |                                                                    |
  |   docker compose up   --   one command starts the whole stack      |
  |                                                                    |
  |   published ports                                                  |
  |                                                                    |
  |     web        ->  the browser's port, and the port e2e/ drives    |
  |     api        ->  for web/ and for e2e/                           |
  |     PostgreSQL ->  never open to 0.0.0.0/0                         |
  |                                                                    |
  |   the port NUMBERS are open parameters                             |
  |                                                                    |
  +--------------------------------------------------------------------+
            |                                        |
            v                                        v
  +-----------------------+              +--------------------------------+
  |  CONTAINER 1          |              |  CONTAINER 2                   |
  |  web                  |              |  api                           |
  |                       |              |                                |
  |  Next.js              |              |  NestJS                        |
  |  W-1 ... W-5          |              |  domain/                       |
  |                       |              |  the six repositories          |
  |  >>> U-8 <<<          |              |  the in-process renderer       |
  |                       |              |                                |
  |  x  no database       |              |  >>> U-1 <<<  pool, runner,    |
  |     credential        |              |                probe, sink     |
  |                       |              |  >>> U-2 <<<  five domain/     |
  |  x  no database       |              |                files           |
  |     connection        |              |  >>> U-3 <<<  guards, C-1..C-3 |
  |                       |              |  >>> U-4 <<<  validation pipe  |
  |  x  no working-day    |              |  >>> U-5 <<<  the row lock     |
  |     function          |              |  >>> U-6 <<<  read-only        |
  |                       |              |  >>> U-7 <<<  the renderer     |
  |  x  no shared package |              |                                |
  |     with api/         |              |  every failure -> C-15 -> the  |
  |                       |              |  response                      |
  |  x  no client cache   |              |                                |
  |     of a figure       |              |  x  no session table           |
  |                       |              |  x  no token denylist          |
  |  x  the credential    |              |  x  no refresh-token mechanism |
  |     never reaches the |              |                                |
  |     browser           |              |  the only container that opens |
  |                       |              |  a database connection         |
  +-----------------------+              +--------------------------------+
            |                                        |
            |  HTTP only, by service name            |
            +------------------+---------------------+
                               |
                               v
              the Docker Compose network, by service name
                               |
                               v
                    +---------------------------------+
                    |  CONTAINER 3                    |
                    |  PostgreSQL                     |
                    |                                 |
                    |  the only container with a      |
                    |  database                       |
                    |                                 |
                    |  the volume holds the only      |
                    |  copy of the data               |
                    |                                 |
                    |  name, mount path and driver    |
                    |  are open parameters            |
                    |                                 |
                    |  x  never open to 0.0.0.0/0     |
                    |  x  not reachable from web/     |
                    |  x  not reachable from e2e/     |
                    |  x  not reachable from domain/  |
                    +---------------------------------+

  NOT a container  --  runs from the host or a test runner
  +---------------------------------+
  |  e2e/   --   >>> U-9 <<<        |
  |                                 |
  |  Playwright, against the        |
  |  published web port             |
  |                                 |
  |  x  no api/ internals           |
  |  x  no direct database read     |
  |  x  no test-only endpoint       |
  |                                 |
  |  every refusal asserts the      |
  |  STATUS and the BODY            |
  +---------------------------------+
```

**An `x` marks a path that does not exist and may not be introduced.** The four `x` marks on PostgreSQL are the four constraints the Construction stage inherits — the database is never published to `0.0.0.0/0`, `web/` holds no database credential, `e2e/` may not reach past the authorization layer, and **no file under `domain/` may import the database at all**. The `x` marks inside `web` are the backend-only working-day rule, the absence of a database connection, the absence of a shared package with `api/`, the absence of any client cache of a business figure, and the fact that the credential never leaves the server boundary. The three `x` marks inside `api` are the recorded absence of a session table, a token denylist and a refresh-token mechanism — **logout revokes nothing**. The three `x` marks inside `e2e/` are the black-box contract: no `api/` internals, no direct database read and no test-only endpoint.

---

## 5. The network

| Aspect | Position | Source |
|---|---|---|
| **How many networks** | **One Docker Compose network.** `api` reaches PostgreSQL **by service name** over it; `web` reaches `api` the same way | SRS §1.1 · D-P1-31 · `component-dependency.md` §10 |
| **The network's name and subnet** | **Open parameters.** No approved source names the network or fixes a subnet | D-P1-31 · `component-dependency.md` §10 |
| **Published ports** | **`web`'s port for the browser and for `e2e/`, and `api`'s port for `web/` and for `e2e/`.** Both port numbers are **open parameters** — deployment values no approved source fixes | SRS §1.1 · SECURITY-07 · D-P1-31 · `component-dependency.md` §10 |
| **The database port** | **Never published to `0.0.0.0/0`.** Published to the host only if the local demo needs it | SECURITY-07 · SRS §1.1 · `component-dependency.md` §10, §11 constraint 5 |
| **Inbound `0.0.0.0/0`** | **No, on the database.** SECURITY-07 requires deny-by-default and forbids an inbound `0.0.0.0/0` rule except for public-facing load balancers on 80/443 — and **no load balancer exists**, so that exception has no surface | SECURITY-07 · `component-dependency.md` §11 constraint 5 · `aidlc-state.md` SECURITY-02 |
| **Load balancer / API gateway / CDN** | **None — and SECURITY-02 is N/A project-wide.** No load balancer, API gateway or CDN exists, so the access-logging obligation on network intermediaries has no surface. **Load-balancer health-check integration is N/A** for the same reason | SECURITY-02 · RESILIENCY-06 · `aidlc-state.md` SECURITY-02 |
| **Firewall / security group / network ACL** | **No cloud firewall exists, and none is invented.** SECURITY-07's verification items name security groups, network ACLs, route tables, private subnets and NAT gateways — all cloud constructs, and there is no cloud. The equivalent posture is the Compose port-exposure discipline above | SECURITY-07 · D-P1-31, D-P1-32 · `component-dependency.md` §10 |
| **TLS termination** | **No termination point exists.** There is no load balancer and no gateway to terminate TLS at. SECURITY-01's TLS obligation applies to the **database connection**; the browser-to-`web` path's transport is a **deployment value with no approved value** | SECURITY-01 · SECURITY-02 · SRS §1.4 |
| **CORS** | **Closed — the web container's origin only, never `SameSite=None`, never `*` on an authenticated endpoint.** The policy is fixed and U-3 enforces it; **the literal origin is a deployment value with no approved value** | SECURITY-08 · `component-dependency.md` §11 constraint 6 · `u-3-…-nfr-requirements.md` §5.3, §10 |
| **The API's direction** | **Outward only, and only to PostgreSQL.** The API never calls `web/`. There is no webhook, no event stream and no server-initiated push; the system is synchronous request-response end to end | `component-dependency.md` §6.1, §10, §11 |
| **Rate limiting at the network edge** | **No edge exists.** The rate limit is **application-level, on the sign-in endpoint**, and it is U-3's. **No approved source fixes a rate, a window or a threshold** | SECURITY-11 · SRS §2.1 · `u-3-…-nfr-requirements.md` §5, §10 |

---

## 6. The PostgreSQL volume and the persistence posture

| Aspect | Position | Source |
|---|---|---|
| **The database** | **PostgreSQL**, reached through the Node.js ORM layer of the NestJS API in `api/`, running as a container in the Compose topology. The five reasons are SRS §1.2's and are not re-opened | D-P1-01 · NFR-02 · SRS §1.1, §1.2, §1.3 |
| **The volume** | **The persistence requirement is fixed; the volume's shape is not.** A container that holds the only copy of the data must persist it beyond the container's life — that is what makes NFR-03's migrations and D-P1-29's backup-and-restore runbook meaningful. **No approved source names a volume, a mount path or a driver**, so all three are **open parameters** | NFR-03 · D-P1-29 · RESILIENCY-12, RESILIENCY-13 · SRS §1.4 |
| **Schema creation** | **Migrations, with invented seed data loaded so the app can be tried at once.** **U-1's migration runner** applies them; **creation and application remain under the user's control** | NFR-03 · mentor Build line 3 · `u-1-…-nfr-design/logical-components.md` §1 |
| **Encryption at rest** | **The obligation is fixed; the mechanism is not.** SECURITY-01 requires that no storage resource is defined without an encryption configuration block and that database instances have storage encryption enabled. **No approved source names a key service, a customer-managed key or a volume-encryption mechanism** | SECURITY-01 · SRS §1.4 |
| **Encryption in transit** | **Yes — connections must use TLS.** SRS §1.4 fixes it; SECURITY-01 requires TLS 1.2+ for all data movement in and out of the store and that no database connection string uses an unencrypted protocol. **No approved source names a certificate source or a TLS configuration** | SECURITY-01 · SRS §1.4 |
| **Backup** | **The practice is required; the numbers are not.** RESILIENCY-12 is **Applicable** — automated PostgreSQL backups, a retention policy, encrypted backups at rest and a documented validation process through test restores. **No schedule, retention period or validation cadence is fixed by any approved source.** Cross-region replication is **not applicable** — there is no second region | RESILIENCY-12 · D-P1-26 · D-P1-32 · `u-1-…-nfr-requirements.md` §4, §10 |
| **Restore and failback** | **A runbook, not a script.** RESILIENCY-13 requires a restore runbook and failback from backup; D-P1-29 requires a backup-and-restore recovery procedure for destructive or non-reversible data changes instead of claiming every migration can be reversed. **The executable content is written when the migrations are authored** | RESILIENCY-13 · D-P1-29 · `aidlc-state.md` *Rollback Procedure (D-P1-29, D-P1-35)* |
| **RPO / data-loss window** | **None defined.** D-P1-26 records no RTO, no RPO, no guaranteed recovery objective and best-effort recovery. RESILIENCY-12's *"according to the defined RPO"* therefore has **no defined RPO to be according to**, and that absence is recorded rather than filled | D-P1-26 · RESILIENCY-02, RESILIENCY-12 · `aidlc-state.md` Open Item 9 |
| **What is stored** | **The six entities** — User · LeaveType · LeaveRequest · LeaveBalance · LeaveRequestYearSplit · LeaveTemplate — all with `uuid` primary keys. **No session table, no token denylist, no refresh-token mechanism, no attachment or document store** | SRS §3, §3.6, §3.7 · `component-dependency.md` §11 constraint 12 · D-P1-15 |
| **Read replica / sharding / partitioning** | **None.** No sharding, partitioning or read-replica strategy is specified or implied | `u-1-…-nfr-requirements.md` §2 · SRS §1.2 |
| **Object / file / document store** | **None.** D-P1-15 fixes that no PDF is stored and SRS §3.7 excludes the attachment or document store explicitly. The letter exists only as the response body of the request that asked for it | D-P1-15 · SRS §3.6, §3.7 · `u-7-…-nfr-design/logical-components.md` §3 |
| **Cache** | **None, at any layer.** No Redis, no in-memory cache, no HTTP cache directive | `u-1-…-nfr-design/logical-components.md` §3 · `u-1-…-nfr-design/nfr-design-patterns.md` §6 |
| **Index strategy** | **An open parameter carried from U-6.** SRS §1.2 reason 5 names only the paged-list implementation; no approved source names an index | SRS §1.2 reason 5 · FR-12 |

---

## 7. The CI validation pipeline

| Aspect | Position | Source |
|---|---|---|
| **The platform** | **GitHub Actions.** It runs on pushes and pull requests | D-P1-28 · SRS §7.1 |
| **What it does** | **Install dependencies → lint checks → automated tests → build the API and Web applications.** That is the whole of it | D-P1-28 · SRS §7.1 |
| **What it does not do** | **No automatic production deployment, no deployment credentials, no production infrastructure.** D-P1-28 fixes the pipeline as **limited to validation of the project code** | D-P1-28 · D-P1-25 · D-P1-31 |
| **The e2e suite** | **It runs.** D-P1-30 requires the Playwright `e2e/` suite to run in CI, with **the workflow providing the required test database and application environment** | D-P1-30 · `requirement-verification-questions.md` Q28, Q29 |
| **The CI database** | **A CI service container, not a fourth application container.** The three-container topology is unchanged | D-P1-30 · D-P1-31 |
| **Is the CI runtime a performance concern?** | **No, and it does not touch D-P1-23.** A browser install plus a database service is materially slower than lint-and-test alone. That is a consequence of D-P1-30, not a product performance problem | D-P1-30 · D-P1-23 |
| **The coverage obligation** | **API 80% · web 65%.** Every unit contributes its own tests to the pipeline's test step. **U-2's tests need no database and no network**, which makes them the cheapest step in the sequence | NFR-15 · NFR-17 · `component-dependency.md` §11 constraint 7 · mentor Test rule 8 |
| **Dependency scanner and SBOM** | **The obligation is fixed; the tool is not.** SECURITY-10 requires a dependency vulnerability scanner and an SBOM for production deployments. **No approved source names either**, and the SBOM clause's *"for production deployments"* has no production deployment here | SECURITY-10 · NFR-22 · `u-1-…-nfr-requirements.md` §5.6, §10 |
| **The lock file** | **The obligation is fixed; no lock file exists.** NFR-22 requires it committed and requires packages with no known high or critical vulnerabilities. **No `package.json` or lock file exists anywhere in the workspace**, so this is an allocated obligation and not an observed fact. The dependency file is Code Generation's | NFR-22 · SECURITY-10 |
| **Secrets in the pipeline** | **None.** SECURITY-12 forbids hardcoded credentials, and D-P1-28 records that the pipeline carries **no deployment credentials** | SECURITY-12 · D-P1-28 |
| **The test runner** | **Not chosen at this stage.** Jest or Vitest remains a Construction-stage implementation detail. **The `e2e/` suite itself is fixed as Playwright** by D-P1-01. The PBT framework is **`fast-check`**, selected at NFR Requirements; **this stage references it and does not re-decide it** | D-P1-01 · `u-9-…-nfr-design/logical-components.md` §1 · PBT-09 |

---

## 8. Resource isolation and multi-tenancy

| Aspect | Position | Source |
|---|---|---|
| **What a unit is** | **An ownership boundary, not a runtime boundary.** U-2 and U-7 share `domain/`; U-4, U-5, U-6 and U-7 share the `api` process; U-1's pool serves every API unit | `unit-of-work.md` §5.5 · `component-dependency.md` §2 |
| **The isolation strategy** | **Container boundaries, not per-unit quotas.** **No per-unit resource quota, cgroup or namespace is specified by any approved source**, and none is invented | `unit-of-work.md` §5.5 · D-P1-31 |
| **Multi-tenancy** | **None.** The system serves **one company** — Acme Textiles. There is no tenant concept, no tenant identifier and no per-tenant isolation. Multi-tenancy is a shared-infrastructure strategy the workflow asks about, and this project has none | `brd.md` · `prd.md` §3 · SRS §3 |
| **The only pool** | **U-1's connection pool, inside `api`.** There is no thread pool, no worker pool and no per-dependency isolation anywhere in the system. **Its size is an open parameter** | `u-1-…-nfr-design/logical-components.md` §1, §3 · RESILIENCY-10 |
| **Secrets manager** | **Not named.** SECURITY-12 requires the discipline — credentials come from local environment configuration, never committed — and **no secrets-manager product is named by any approved source** | SECURITY-12 · D-P1-19 · NFR-05 |

---

## 9. Monitoring and observability — the shared boundary

| Aspect | Position | Source |
|---|---|---|
| **The log sink** | **U-1's.** SECURITY-03 requires structured logging routed to a centralized log service — timestamp, correlation ID, level, message, and never passwords, tokens or personal data. SECURITY-14 requires append-only or tamper-evident storage, a minimum 90-day retention and alerting | SECURITY-03, SECURITY-14 · NFR-09 · `u-1-…-nfr-design/logical-components.md` §1 |
| **Who produces the events** | **U-3's boundary.** SECURITY-14 names repeated authentication failures, privilege escalation and authorization failures as the high-value security events. **U-3 produces them; U-1 carries them.** No other unit invents a log line | SECURITY-14 · `u-3-…-nfr-design/nfr-design-patterns.md` §5 |
| **The log destination, retention period and alert channel** | **Open parameters.** No approved source names a product or a value | `u-1-…-nfr-design/logical-components.md` §4 |
| **Metrics and dashboards** | **The obligation is fixed; the platform is not.** RESILIENCY-05 requires metrics, structured logs and a dashboard definition for the three Compose services. **No approved source names an observability platform, a dashboard tool or a metric** | RESILIENCY-05 · `u-1-…-nfr-design/nfr-design-patterns.md` §6 |
| **Distributed tracing** | **N/A — the architecture is not multi-service.** RESILIENCY-05's tracing obligation applies to distributed systems with multiple services. The correlation ID is the substitute, and it is a log field, not a trace | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| **Health probes** | **U-1's, and there are two.** RESILIENCY-06 is **Applicable**: a **shallow** check confirming the `api/` process runs and a **deep** check verifying PostgreSQL connectivity. **Load-balancer integration is N/A** and **synthetic monitoring is N/A**. **No health-endpoint path is fixed by any approved source** | RESILIENCY-06 · SECURITY-02 · D-P1-31 · `u-1-…-nfr-design/logical-components.md` §1, §4 |
| **Alarms** | **The obligation is fixed; the channel is not.** RESILIENCY-07 requires alarms for database backup failure and error-rate degradation. **No alarm channel or threshold is fixed by any approved source** | RESILIENCY-07 · `aidlc-state.md` RESILIENCY-07 |
| **Resiliency assessment tooling** | **Not configured, and recorded as a future improvement.** RESILIENCY-07's verification allows the tooling to be configured **or documented as a future improvement**. No approved source names one | RESILIENCY-07 · D-P1-31, D-P1-32 |
| **Incident response and COE** | **Referenced, not re-asked.** Q32 → D-P1-33 fixes a lightweight incident response and COE process for project and demo issues only, seven stages in order. Per D-P1-35 it lives **in `aidlc-state.md` only** | D-P1-33 · D-P1-35 · RESILIENCY-15 |
| **Rollback** | **Referenced, not re-asked.** Q29 → D-P1-29 fixes a documented manual rollback — Git reversion for code, tested reversal scripts for safe migrations, and a backup-and-restore runbook for destructive changes. **No automated deployment rollback.** Per D-P1-35 it lives in `aidlc-state.md` only | D-P1-29 · D-P1-35 |

---

## 10. The shared infrastructure this stage does not introduce

**Each row states what the workflow's categories ask about, and why this project has none.**

| Component | Introduced? | Why |
|---|---|---|
| **A fourth container** | **No — and none may be introduced** | D-P1-31 fixes three, and `component-dependency.md` §11 constraint 9 forbids a fourth. `e2e/` is not a container |
| **Queue / message broker / background worker** | **No** | No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. Every mutating endpoint on the approved surface is a synchronous `POST` — there is no `PUT`, `PATCH` or `DELETE` |
| **Event stream / webhook / server-initiated push** | **No** | The API never calls `web/`. The system is synchronous request-response end to end |
| **Dead-letter queue / retry queue** | **No — there is no queue to dead-letter into** | D-P1-34 fixes the **scenarios**, not the mechanism |
| **Cache** | **No** | No approved source specifies a cache at any layer — no Redis, no in-memory cache, no token cache, no HTTP cache directive |
| **Circuit breaker** | **No — not as a component** | RESILIENCY-10's clause is a SHOULD for critical external dependencies, and the system's only external dependency is PostgreSQL, reached in-process. The pattern is recorded as applicable-in-principle with no configuration |
| **Bulkhead** | **No — not as a separate component** | **U-1's connection pool is the only pool in the system**, and RESILIENCY-10's bulkhead clause is satisfied or not by that pool's configuration — whose size is an open parameter |
| **Session store / token denylist / refresh-token mechanism** | **No — and the absence is a recorded design fact** | SRS §3.7 keeps the session or token table not modelled, and constraint 12 forbids introducing one for the logout. **Logout revokes nothing**, and a token captured before logout stays valid until its normal expiry |
| **Object / file / document store** | **No** | D-P1-15 fixes that no PDF is stored, and SRS §3.7 excludes the attachment or document store explicitly |
| **Secrets manager** | **Not named** | SECURITY-12 requires the discipline and forbids hardcoded credentials; the approved position is that initial passwords come from local environment configuration. **No product is named by any approved source** |
| **Observability platform** | **No** | RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are U-1's obligations — but **no platform, dashboard tool or alarm channel is named by any approved source** |
| **Fixture store / test-data service** | **No** | D-P1-30 records that the workflow must provide the test database and the application environment. **No fixture store, snapshot mechanism or test-data service is specified by any approved source** |
| **Load balancer / API gateway / CDN** | **No — and SECURITY-02 is N/A project-wide** | No load balancer, API gateway or CDN exists in this project |
| **Container registry / cluster / orchestrator** | **No** | D-P1-31 places container registries, clusters and Kubernetes out of scope |
| **Auto-scaling / HA / multi-region / failover** | **No** | D-P1-26 records no HA, no multi-region and no automated failover; D-P1-31 fixes one instance of each Compose service; D-P1-32 records that regional topology does not apply |
| **A deployment step** | **No** | D-P1-28 fixes the pipeline as validation only. There is no deployment step, no environment secret and no production infrastructure |
| **Multi-tenancy** | **No** | One company, no tenant concept, no tenant identifier, no per-tenant isolation |

---

## 11. The open parameters this document carries

**Every one is an obligation whose value no approved source fixes. None is invented, and none blocks the design.**

| Open parameter | Obligation that fixes it | Where it binds |
|---|---|---|
| **The published `web` and `api` port numbers** | The ports must be published; no approved source fixes the numbers | Deployment |
| **The network name and subnet** | One Compose network is required; no approved source names it | Deployment |
| **The CORS origin value** | SECURITY-08 fixes the **policy** — only the web container's origin, never `SameSite=None` — and `unit-of-work.md` §6.3.3 row 15 assigns that policy to **U-3**. **No approved source fixes the literal origin, and none assigns the unit that writes it** — `aidlc-state.md` Open Item 31 | U-3 owns the policy; the value is unassigned |
| **The container CPU and memory limits** | RESILIENCY-09's practical expression; no approved source fixes a value | Project-level |
| **The base image and runtime version tag** | SECURITY-09 and SECURITY-10 require current, supported, pinned versions; no approved source names one | Project-level |
| **The environment variable names for the initial passwords** | D-P1-19 fixes the source — local environment configuration — and no approved source names a variable | U-1, U-3 |
| **The PostgreSQL volume's name, mount path and driver** | The data must persist beyond the container's life; no approved source names a volume | U-1 |
| **The encryption-at-rest mechanism, key service and certificate source** | SECURITY-01 requires the obligation; no approved source names a mechanism | U-1 |
| **The backup schedule, retention period and validation cadence** | RESILIENCY-12 requires the practice; no approved source fixes the numbers | U-1 |
| **The restore runbook's executable content** | RESILIENCY-13 and D-P1-29 require the runbook; it is written when the migrations are authored | U-1 |
| **The connection-pool size, statement timeout and connection ceiling** | RESILIENCY-10 requires the timeout; no approved value exists | U-1 |
| **A retry, backoff or reconnection policy** | D-P1-34 fixes the **scenarios**, not the mechanism | U-1 |
| **The log destination, retention period and alert channel** | SECURITY-03 and SECURITY-14 require the practice; no approved source fixes the values | U-1 |
| **The health-endpoint path** | RESILIENCY-06 requires the endpoint; no approved source fixes the path | U-1 |
| **An observability platform, dashboard tool or alarm channel** | RESILIENCY-05, RESILIENCY-07 and SECURITY-14 require the obligations; no approved source names one | U-1 |
| **The dependency vulnerability scanner and SBOM tool** | SECURITY-10 requires one; no approved source names it | Project-level |
| **A secrets-manager product** | SECURITY-12 requires the discipline; no approved source names a product | U-1, U-3 |
| **The index strategy** | SRS §1.2 reason 5 names the paged-list implementation; no approved source names an index | U-6 |
| **The default `pageSize` and its maximum** | Paging is structural; no approved value | U-6, U-8, U-9 |
| **The test-runner choice** | Construction-stage implementation detail | All units |
| **The `fast-check` version** | No dependency file is written at this stage | All units |
| **The migration files, the seed's creation and their application** | NFR-03 requires migrations; **creation and application remain under the user's control** | U-1 |
| **Coverage for `POST /api/auth/logout`** | **Open Item 25** — no story, criterion or checkpoint exists, and this stage does not fill the gap | U-9 |
| **Whether the Gate F endpoint-coverage tables are amended from sixteen to seventeen** | `application-design.md` §8.3 reports them as affected and left unmodified — **the user's call** | — |

---

## 12. What this document does not decide

| Not decided | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **A cloud provider, a region or a cloud service** | No approved source names one; D-P1-31 and D-P1-32 fix a local Compose environment |
| **Production readiness** | D-P1-25 — completion is an acceptance state, not an operational state |
| **Change management** | D-P1-27 — exempt, N/A |
| **Any unit's own design** | Each unit's logical components, boundary conditions and open parameters stay in its own two artefacts |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage maps components onto a topology; it never creates a rule |

---

## 13. Extension compliance — the shared surface

### 13.1 Security Compliance

| Rule | Status on the shared surface |
|---|---|
| **SECURITY-01** Encryption at rest and in transit | **Applicable — U-1's store.** No storage resource is defined without an encryption configuration block; the database connection requires TLS 1.2+ and no unencrypted protocol. **The mechanism, key service and certificate source are open parameters** |
| SECURITY-02 Access logging on network intermediaries | **N/A project-wide** — no load balancer, API gateway or CDN exists |
| **SECURITY-03** Application-level logging | **Applicable — U-1's sink.** Structured, correlated, secret-free logging routed to a centralized log service. **No other unit invents a log line** |
| SECURITY-04 HTTP security headers | **U-8's** — the HTML-serving endpoints are `web/`'s |
| SECURITY-05 Input validation | **U-4's** — the validation pipe owns the 422 contract |
| **SECURITY-06** Least-privilege access policies | **Applicable — U-3's guards.** The `api` container is the only one that opens a database connection, and no `api/` module may import another module's repository |
| **SECURITY-07** Restrictive network configuration | **Applicable — U-1's Compose posture.** Deny-by-default; only the ports the demo needs are published; **PostgreSQL is never open to `0.0.0.0/0`**; `web/` holds no database credential |
| **SECURITY-08** Application-level access control | **Applicable — U-3's.** The CORS policy is closed; the credential never leaves the server boundary |
| **SECURITY-09** Security hardening | **N/A at this stage — not a blocking finding.** Every verification criterion names an artifact Infrastructure Design does not produce and is not authorized to produce: configuration files, environment variables, IaC templates, deployed sample applications, directory-listing configuration and runtime, framework and OS-image versions. **This is N/A at Infrastructure Design only** — `core-workflow.md` lines 45–46 (*"Rules that are not applicable to the current stage should be marked as N/A in the compliance summary (this is not a blocking finding)"*) and `security-baseline.md` line 15 (*"If a SECURITY rule is not applicable to the current project… mark it as N/A in the compliance summary — this is not a blocking finding"*). **The rule is not compliant and not resolved.** **The obligations remain allocated and unverified** — U-1's error boundary is the design-time half. **Allocated and addressed at design:** error handling — the generic failure answers with no stack trace, no internal path, no framework version and no database detail (C-15). **Allocated and unaddressed:** no default credentials · minimal installation with no sample application or documentation endpoint · directory listing disabled · patch management. **No runtime, framework, base image or OS image exists.** **The base image and runtime version tag are open parameters**, and whether the seed passwords constitute default credentials is **an open question** — `aidlc-state.md` Open Item 31. **Verification is mandatory at Code Generation (Generation) and Build and Test; a failure there is a blocking security finding** |
| **SECURITY-10** Software supply chain | **N/A at this stage — not a blocking finding.** Every verification criterion names an artifact Infrastructure Design does not produce and is not authorized to produce: a committed lock file, a vulnerability-scanning step in CI/CD or build instructions, a dependency inventory, a Dockerfile and a CI configuration. **This is N/A at Infrastructure Design only** — `core-workflow.md` lines 45–46 and `security-baseline.md` line 15. **The rule is not compliant and not resolved.** **The obligations remain allocated and unverified:** pinned tool versions, verified base images, no `latest` tags, a committed lock file, no high or critical vulnerabilities, no unused dependencies, official or verified registries only, and an SBOM for production deployments. **No `package.json`, lock file, `Dockerfile` or CI configuration exists**, so no verification criterion can be met. **The scanner, the SBOM tool and the base image are open parameters**. **Verification is mandatory at Code Generation (Generation) and Build and Test; a failure there is a blocking security finding** |
| **SECURITY-11** Secure design principles | **Applicable — U-3's sign-in rate limiting.** No queue, cache or worker exists anywhere to widen the surface |
| **SECURITY-12** Authentication and credential management | **Applicable — U-1's storage half and U-3's verification half.** **The algorithm, work factor, breached-password list, brute-force mechanism and MFA applicability are open parameters** |
| SECURITY-13 Software and data integrity verification | **U-5's** — the decision fields (D-P1-24) |
| **SECURITY-14** Alerting and monitoring | **Applicable — U-1's log boundary.** Append-only or tamper-evident storage, a minimum 90-day retention, and alerting for repeated authentication failures, privilege escalation and authorization failures. **The destination, retention period and alert channel are open parameters** |
| **SECURITY-15** Exception handling and fail-safe defaults | **Applicable — U-1's C-15.** One global handler, one place a failure becomes a response, no stack trace and no database message, and resources released |

**SECURITY-09 and SECURITY-10 are N/A at Infrastructure Design on the shared surface and therefore at all nine units, and neither is compliant.** Every verification criterion of both rules names an artifact this stage does not produce and is not authorized to produce — a lock file, a Dockerfile, a CI configuration, configuration files, environment variables, IaC templates, deployed sample applications, directory-listing configuration, and runtime, framework and OS-image versions. Under `core-workflow.md` lines 45–46 a rule not applicable to the current stage is marked N/A and *"(this is not a blocking finding)"*; `security-baseline.md` line 15 says the same of N/A. **This is a stage-applicability determination, not a resolution, not a deferral and not a waiver: both rules' obligations remain allocated and unverified, and neither is marked compliant.** **No other rule is non-compliant on the shared surface.** **Verification of both rules is mandatory at Code Generation (Generation) and Build and Test, and a failure at either stage is a blocking security finding under `security-baseline.md` §Default Enforcement.**

### 13.2 Resiliency Compliance

| Rule | Status on the shared surface |
|---|---|
| RESILIENCY-01 Critical workload identification | **Project-level.** The three Compose services — `api`, `web` and PostgreSQL — are the critical workloads, and the classification is written here once |
| RESILIENCY-02 Availability and recovery targets | **Guidance** — answered by Q26 → D-P1-26. **No RTO, no RPO, no guaranteed recovery objective, best-effort recovery.** What propagates to Infrastructure Design is **the recorded absence of targets**, not a value. **No target is invented** |
| RESILIENCY-03 Change management process | **Guidance** — answered by Q27 → D-P1-27. **Exempt — N/A**; no CAB, no change gate |
| RESILIENCY-04 Automated deployment and rollback | **Guidance** — answered by Q28 → D-P1-28, Q29 → D-P1-29, Q30 → D-P1-31. **No automated deployment and no automated rollback** |
| **RESILIENCY-05** Monitoring and alerting | **Applicable — project-level.** Metrics, structured logs and a dashboard definition for the three Compose services; **no platform, dashboard tool or metric is named.** Distributed tracing is **N/A — the architecture is not multi-service** |
| **RESILIENCY-06** Health checks | **Applicable — U-1 owns both probes.** Shallow and deep; **load-balancer integration is N/A** and **synthetic monitoring is N/A**. **No health-endpoint path is fixed by any approved source** |
| **RESILIENCY-07** Resiliency monitoring | **Applicable — project-level.** Alarms for database backup failure and error-rate degradation; **no channel or threshold is fixed.** The resiliency assessment tooling is **documented as a future improvement** |
| RESILIENCY-08 Multi-zone and multi-region topology | **N/A project-wide** — no cloud region, cluster or production environment exists (D-P1-25, D-P1-26, D-P1-31, D-P1-32) |
| RESILIENCY-09 Auto-scaling and capacity management | **Guidance** — answered by Q30 → D-P1-31. **No auto-scaling is configured**; the practical expression is container resource limits, whose values are open |
| **RESILIENCY-10** Dependency isolation and circuit breaking | **Applicable — U-1's pool.** The explicit-timeout obligation binds there, with the pool size, statement timeout and connection ceiling all open. **No circuit breaker and no separate bulkhead is introduced** |
| RESILIENCY-11 DR strategy selection | **Guidance** — driven by the Q26 answer, D-P1-26. **No DR strategy beyond best-effort practice** |
| **RESILIENCY-12** Data backup and replication | **Applicable — U-1's store.** Automated PostgreSQL backups, a retention policy, encrypted backups at rest and a documented validation process through test restores. **No schedule, retention period or validation cadence is fixed.** Cross-region replication is **not applicable** — there is no second region (D-P1-32) |
| **RESILIENCY-13** Failover and recovery procedures | **Applicable — U-1's restore runbook.** A restore runbook and failback from backup are required. **No failover** — D-P1-26 records no automated failover |
| RESILIENCY-14 Chaos engineering and DR testing | **Guidance** — answered by Q33 → D-P1-34. Limited design-time scenarios — restarting a stopped application container, handling temporary database unavailability, verifying reconnection; no DR schedule, chaos infrastructure or recovery guarantee |
| RESILIENCY-15 Incident response and correction of errors | **Guidance** — answered by Q32 → D-P1-33. A lightweight process for project and demo issues only, recorded in `aidlc-state.md` only |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 13.3 PBT Compliance

**Infrastructure Design is not a PBT stage.** Per `property-based-testing.md`, the PBT obligations bind at Functional Design (PBT-01), NFR Requirements (PBT-09), Code Generation (PBT-01…PBT-10) and Build and Test (PBT-08).

| Rule | Status on the shared surface |
|---|---|
| **PBT-09** Framework selection | **Compliant — referenced, not re-decided.** `fast-check` was selected and recorded in all nine units' `tech-stack-decisions.md`. **This stage does not re-open the selection** |
| PBT-01, -02, -03, -04, -05, -06, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**PBT-01 is reported, not fixed — and three of its four verification criteria are unmet.** No artefact in the nine units carries the required "Testable Properties" heading, and no component is marked "No PBT properties identified". **Two property tables exist and they disagree.** U-2's `functional-design/business-logic-model.md` §7, *The property-based surface*, carries **three** rows; U-2's `nfr-design/nfr-design-patterns.md` §7.4 carries **five**, **adds an overlap-detection property §7 does not have**, and **reassigns the split-sum property's category** from `PBT-01 / PBT-04` to `PBT-01, PBT-03`. **Both tables are preserved unchanged. Which is authoritative is not decided, and no reconciliation mechanism is decided** — `aidlc-state.md` Open Item 31.

**Neither table satisfies PBT-01's second verification criterion.** The rule requires each identified property to reference one of the seven property-category names — Round-trip · Invariant · Idempotence · Commutativity · Oracle · Induction · Easy verification. Both tables' category column cites **PBT rule IDs** instead. That gap is independent of the heading and is not fixed here.

**PBT-01 binds at Code Generation (Planning)**, where its fourth criterion requires the unit plan to reference the property list — and there is currently **no single authoritative list** to reference. The approved Functional Design artefacts are preserved unchanged, so **no artefact is modified**; the gap is carried into the stage report for the user's decision.

---

**End of `shared-infrastructure.md`.**
