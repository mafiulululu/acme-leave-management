# Infrastructure Design — U-9 End-to-End

**Stage:** Construction — Infrastructure Design
**Unit:** U-9 End-to-End
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-9-end-to-end-infrastructure-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-9-end-to-end/infrastructure-design/deployment-architecture.md`
**Owns:** **No component.** `components.md` §4 records `e2e/` as **not a component** — it is the Playwright test suite, not a component of the running system
**Services:** *(none)* · **Transactions:** *(none)* · **Depends on:** **U-1 … U-8, running.** U-9 runs against the assembled stack, as a client

> This document **maps approved logical components to infrastructure**. It creates no requirement, no decision and no target. Every position below is read from an approved artefact, a closed decision or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.

---

## 1. What this document is

| | |
|---|---|
| **The one logical component this unit maps** | **The Playwright runner** — and it is **a test tool rather than a runtime component**. The suite is fixed as **Playwright** by D-P1-01 — `u-9-…-nfr-design/logical-components.md` §1 |
| **What this unit adds to the infrastructure** | **Nothing.** U-9 is **not a container**. D-P1-01 and D-P1-31 fix exactly three — `web`, `api`, PostgreSQL — and `e2e/` is not one of them. It runs from the host or a test runner against the **published `web` port** | D-P1-01, D-P1-31 · `components.md` §4 · `component-dependency.md` §10 · `unit-of-work.md` §6.3.9 row 6 |
| **What it actually owns** | **Execution** — the **253** API-level and the **6** browser-level checkpoints, **261** in total, and **no component, service or transaction of its own** | `unit-of-work.md` §6.2, §6.3.9 row 1 · `business-logic-model.md` §3 |
| **Gate F baseline** | **0 stories · 0 acceptance criteria · 0 numbered checkpoints** — a consequence of the approved map, not a gap | `unit-of-work.md` §6.3.9 · `unit-of-work-story-map.md` §1.6, §3 |
| **Unit boundary conditions** | 10 — `unit-of-work.md` §6.3.9 |
| **The defining constraint** | **The black-box contract.** The `e2e/` dependency matrix marks **`api/` internals with ✗ and PostgreSQL with ✗**. The suite reaches the stack **only through the browser**, and the browser reaches it through `web/`. **Nothing in `e2e/` short-circuits that path** | `component-dependency.md` §5, §10, §11 constraints 4 and 8 · D-4 · `unit-of-work.md` §6.3.9 rows 4, 5 |
| **Extension rules it carries** | SECURITY-08, -10 · PBT-09 |
| **Carries** | **Open Item 25** — the logout coverage gap. No checkpoint is created for `POST /api/auth/logout`, so the suite covers **sixteen of seventeen** endpoints |
| **Production readiness** | **Not claimed** — D-P1-25. Completion is an acceptance state, not an operational state |

---

## 2. Deployment Environment

| Question | Position | Source |
|---|---|---|
| **The deployment target** | **Docker Compose, for the local demo environment only.** The frontend, backend API and PostgreSQL each run in a separate container, orchestrated by Docker Compose. **Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope.** No production deployment commitment is introduced | D-P1-31 · D-P1-01 · SRS §1.1, §7.1 |
| **Is this unit deployed?** | **No — U-9 is not a container.** It runs **from the host or a test runner against the published `web` port**. `e2e/` appears in no compose file as a service, and **no fourth container may be introduced** | D-P1-01, D-P1-31 · `component-dependency.md` §10, §11 constraint 9 · `unit-of-work.md` §6.3.9 row 6 |
| **Cloud provider** | **None — and none may be selected.** No approved source names AWS, Azure or GCP. The environment is on-premise in the literal sense: a developer machine running Compose | D-P1-31 · D-P1-32 · RESILIENCY-08 |
| **Regional or multi-zone topology** | **N/A project-wide.** RESILIENCY-08 — no cloud region, cluster or production environment exists. No multi-region, no HA and no failover | RESILIENCY-08 · D-P1-26 · D-P1-32 |
| **Environments** | **One deployment environment — the local demo environment.** The CI run is a **per-run, ephemeral test environment** the workflow stands up for the suite; it is not a second deployment environment and it deploys nothing | D-P1-31 · D-P1-28 · D-P1-30 |
| **Start command** | **`docker compose up`, and the Dockerfile and compose file must build.** The suite's own obligation is **config that starts the app it tests**; the UI tests run in a real browser, in their own folder, listed as a part in `SUBMISSION.md` | NFR-04 · SRS §7.1, §7.2 · NFR-15 · mentor Test rule 4 |
| **Environment-configuration discipline** | **`.env.example` is committed with every setting; `.env`, a password, a key or a token are never committed — old commits are scanned too.** The credential the suite uses is **the seed's, from the environment**: QA-245 proves the initial passwords come from environment only and QA-244 proves no plain-text password is in the seed or the repository. **No approved source states the mechanism beyond that** — an open parameter | NFR-05 · D-P1-19 · SECURITY-12 · QA-244, QA-245 · SRS §1.4, §7.1 |

---

## 3. Compute Infrastructure

| Question | Position | Source |
|---|---|---|
| **What runs** | **The Playwright runner — and nothing else.** It is the unit's one logical component, and it is **a test tool rather than a runtime component**. The suite is fixed as **Playwright and nothing else is named**; the Playwright browser is one of the project's three external dependencies, at test time only | D-P1-01 · `component-dependency.md` §9 · `nfr-design/logical-components.md` §1 · `tech-stack-decisions.md` §1 |
| **Containers** | **Exactly three — `web`, `api` and PostgreSQL — and no fourth.** `e2e/` is not one of them | D-P1-01, D-P1-31 · `component-dependency.md` §10, §11 constraint 9 |
| **Instances** | **One of each Compose service.** No replica count, no horizontal scale-out, no auto-scaling, no HA and no failover | D-P1-31 · D-P1-26 · RESILIENCY-09 |
| **Processes, workers, threads** | **None of the suite's own beyond the runner.** No approved source specifies a worker, a thread pool or a background process anywhere in the system | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §1 |
| **The suite's worker count** | **An open parameter.** No approved source states the suite's **run-time budget, worker count or per-test timeout**, and none is invented. **The worker count is not a bulkhead** | `nfr-requirements.md` §2, §3, §10 · `nfr-design/nfr-design-patterns.md` §3, §4 |
| **Sizing or capacity target** | **No.** D-P1-23 records that **no performance target is defined** — no response-time, page-load, throughput or concurrent-user target, and no unsupported SLA. The ~120 employees and 8 managers is a scope statement, not a capacity target | D-P1-23 · SRS §7.4 |
| **Resource limits** | **The obligation is fixed; the values are not.** RESILIENCY-09's practical expression is container resource limits — a project-level open parameter. No CPU or memory value is invented here | RESILIENCY-09 · `nfr-design/nfr-design-patterns.md` §3 |
| **Base image, runtime version, Playwright version** | **The obligation is fixed; the values are not.** SECURITY-09 requires current, supported versions and SECURITY-10 requires pinned tool versions and verified base images with no `latest` tags. **No approved source names a base image, a version or a tag** — open parameters | SECURITY-09, SECURITY-10 · `nfr-requirements.md` §5.6, §10 |
| **Container registry** | **No.** D-P1-31 places container registries out of scope, and the suite is not built into an image at all | D-P1-31 · `components.md` §4 |
| **Where the suite's code lives** | **`e2e/`, and the spec file layout is not fixed.** `unit-of-work.md` §5.3 records the **Playwright spec file layout as Construction's work** — an open parameter, not a value this stage invents | `unit-of-work.md` §5.3 · `tech-stack-decisions.md` §1, §6 |

---

## 4. Storage Infrastructure

| Question | Position | Source |
|---|---|---|
| **Does this unit persist anything?** | **No.** The suite holds no state of its own, opens no connection and has no store. **The connection pool, the migration runner and the six repositories are U-1's** | `components.md` §4 · `u-1-…-nfr-design/logical-components.md` §1 |
| **Does it reach the database?** | **No — and it may not.** The `e2e/` dependency matrix marks **PostgreSQL with ✗**; the only database client in the system is the `api` container. No direct database read exists | `component-dependency.md` §5, §11 constraint 4 · `business-rules.md` §8.1 |
| **A test database or fixture store** | **No — and supplying the environment is CI's obligation, not a component of this unit.** D-P1-30 records that the Playwright e2e suite **does** run in CI and that **the workflow must provide the test database and the application environment**. **No fixture store, no snapshot mechanism and no test-data service is specified by any approved source** | D-P1-28 · D-P1-30 · `nfr-requirements.md` §2, §8 · `nfr-design/logical-components.md` §3 |
| **The dataset the suite requires** | **A runnable seed — the suite does not create it.** The three leave types; one HR officer, eight managers and the demo employees; the fixed `manager_id` tree rooted at exactly one top manager; the opening balances at **Annual 10, Sick 10, Casual 5**; and the `en`/`bn` template set. **By D-P1-39 the demo seed holds no leave request from the top manager.** **The seed's shapes are U-1's; its creation and application remain under the user's control** | D-P1-07, D-P1-14, D-P1-19, D-P1-20, D-P1-21, D-P1-39 · SR-06, SR-11, SR-17 · `unit-of-work.md` §6.3.1 |
| **Volume, backup, restore** | **Not relevant here.** RESILIENCY-12 and RESILIENCY-13 bind at U-1's store. The suite holds no data of its own. **No RTO and no RPO is defined** — D-P1-26 | RESILIENCY-12, RESILIENCY-13 · D-P1-26 |
| **Encryption at rest or in transit** | **Not relevant here — the unit moves no data of its own.** SECURITY-01's obligations bind at the store and on the database connection, which are U-1's | SECURITY-01 · SRS §1.4 |
| **A cache** | **No.** No approved source specifies a cache at any layer, and **a test suite that cached a response would stop testing the system** | `nfr-requirements.md` §3 · `nfr-design/logical-components.md` §3 |
| **Object storage or a file store** | **No.** D-P1-15 fixes that **no PDF is stored** and SRS §3.7 excludes the attachment or document store. The letter exists only as the response body of the request that asked for it | D-P1-15 · SRS §3.6, §3.7 |
| **A session store, token denylist or refresh-token mechanism** | **No.** No approved source specifies one, and the suite holds no session state of its own | SRS §2.2 notes · SRS §3.7 · `component-dependency.md` §11 constraint 12 |
| **Does the suite hold a full result set?** | **No.** It is a black-box client: it asserts against whatever the API returned and pages through nothing of its own. **The default `pageSize` and its maximum are not fixed by any approved source** — open parameters | SRS §2.1 · FR-12 · `component-methods.md` §1 convention 6 · `nfr-requirements.md` §2, §10 |
| **Does the suite duplicate any computation?** | **No, structurally.** The working-day rule is backend-only, there is **no shared package between `api/` and `web/`**, and constraint 8 forbids importing `api/` internals — so **a checkpoint asserts the figure the API returned and never recomputes one** | `application-design.md` §6.10 · `component-dependency.md` §11 constraint 8 · `unit-of-work.md` §6.3.9 row 5 |

---

## 5. Messaging Infrastructure

| Question | Position | Source |
|---|---|---|
| **A message broker, queue or event bus** | **No.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. The system is synchronous request-response end to end, and the suite has nothing to enqueue | SRS §2.1–§2.5 · `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §3 |
| **An event stream, webhook or server-initiated push** | **No.** The API never calls `web/`, and the suite receives nothing the stack pushes | `component-dependency.md` §6.1, §10, §11 |
| **A background worker or scheduled job** | **No.** No approved source specifies one. The suite is **invoked**, not scheduled | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §1 |
| **A dead-letter queue or retry queue** | **No — there is no queue to dead-letter into.** A **readiness, health-check, wait or retry policy for the stack is an open parameter**: SRS §7.2 requires config that starts the app, and **no approved source states a wait policy, a retry count or a backoff** | SRS §7.2 · NFR-15 · mentor Test rule 4 · `nfr-requirements.md` §4, §10 |
| **A circuit breaker** | **No.** A test suite has no dependency to break, and no approved source specifies one. RESILIENCY-10's clause is a SHOULD for critical external dependencies of the *running system*, not of its test suite | RESILIENCY-10 · `components.md` §4 |
| **A bulkhead** | **No.** U-9 holds no pool. **The suite's worker count is an open parameter**, not a bulkhead | `nfr-requirements.md` §3, §10 |
| **Graceful degradation or a tolerant assertion** | **No — and none should exist.** A checkpoint either passes or fails. **No tolerant assertion, no retry-until-green and no soft skip is invented**; a suite that degrades proves nothing | NFR-24 · mentor Test rule 8 · `nfr-requirements.md` §4, §8 |

---

## 6. Networking Infrastructure

| Question | Position | Source |
|---|---|---|
| **The network path** | **Outward HTTP only, from the host or a test runner, against the published `web` port.** The suite reaches the stack **only through the browser**, and the browser reaches it through `web/`. **Nothing in `e2e/` short-circuits that path** | `component-dependency.md` §5, §10 · D-4 · `unit-of-work.md` §6.3.9 rows 4, 6 |
| **The published `web` port number** | **An open parameter.** A deployment value no approved source fixes, and none is invented | `component-dependency.md` §10 · `nfr-requirements.md` §6, §10 |
| **May the suite reach `api/` internals or PostgreSQL?** | **No — both are marked ✗ in the `e2e/` dependency matrix.** **No test-only endpoint, no internal access path, no direct database read and no import from `api/` internals exists.** This is the unit's defining constraint, and it is why every refusal the suite observes is the one a real user would receive | `component-dependency.md` §5, §10, §11 constraints 4 and 8 · `unit-of-work.md` §6.3.9 rows 4, 5 · `nfr-requirements.md` §5.1 |
| **The Compose network** | **One Docker Compose network, reached by service name.** The `api` container reaches PostgreSQL by service name; `web` reaches `api` the same way. **The suite is not on that network as a participant** — it is a client outside it | SRS §1.1 · D-P1-31 · `component-dependency.md` §10 |
| **PostgreSQL published to `0.0.0.0/0`** | **Never — and the suite may not reach it at all.** SECURITY-07 forbids an inbound `0.0.0.0/0` rule on the database; the exception for public-facing load balancers has no surface here, because no load balancer exists | SECURITY-07 · SRS §1.1 · `component-dependency.md` §11 constraint 5 |
| **A load balancer, API gateway or CDN** | **No — and SECURITY-02 is N/A project-wide.** No load balancer, API gateway or CDN exists in this project, so the access-logging obligation on network intermediaries has no surface | SECURITY-02 · `aidlc-state.md` SECURITY-02 |
| **A firewall, security group or network ACL** | **No cloud construct exists, and none is invented.** SECURITY-07's verification items name cloud constructs and there is no cloud. The equivalent posture is the Compose port-exposure discipline — only the ports the demo needs are published | SECURITY-07 · D-P1-31, D-P1-32 · `component-dependency.md` §10 |
| **TLS termination** | **No termination point exists.** There is no load balancer and no gateway. SECURITY-01's TLS obligation applies to the **database connection**; the browser-to-`web` transport is a **deployment value with no approved value** | SECURITY-01 · SECURITY-02 · SRS §1.4 |
| **CORS posture** | **Closed — the web container's origin only, never `SameSite=None`, never `*` on an authenticated endpoint.** The policy is fixed; **the literal origin is a deployment value with no approved value**, and it is U-8's | SECURITY-08 · `component-dependency.md` §11 constraint 6 |
| **A database credential here?** | **No — and neither does `web/`.** The `api` container is the only one that opens a database connection, so there is no connection string, driver or credential here to leak | SECURITY-07 · `component-dependency.md` §11 constraints 3, 4 |
| **A rate limiter at the network edge** | **No edge exists.** The rate limit is application-level, on the sign-in endpoint, and it is U-3's. **No approved source fixes a rate, a window or a threshold** | SECURITY-11 · SRS §2.1 |

---

## 7. Monitoring Infrastructure

| Question | Position | Source |
|---|---|---|
| **Logging** | **No — the sink is U-1's.** SECURITY-03's centralized log service and SECURITY-14's append-only retention are U-1's boundary. **QA-246 is the `*(runtime)*` row that proves it**, and no component owns logging, so none is cited | SECURITY-03, SECURITY-14 · NFR-09 · QA-246 · `nfr-requirements.md` §5.5, §11.1 |
| **Metrics** | **No.** RESILIENCY-05's metrics and dashboard are project-level with no unit-specific surface, and **no observability platform, dashboard tool or metric is named by any approved source** | RESILIENCY-05 · `nfr-design/logical-components.md` §3 |
| **Distributed tracing** | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded as **N/A — the architecture is not multi-service** | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| **Health probes** | **No — the probes are U-1's.** RESILIENCY-06's shallow and deep probes bind at the `api/` process and PostgreSQL. **No health-endpoint path is fixed by any approved source**, and **no suite-level readiness policy is stated** — that gap is recorded as an open parameter | RESILIENCY-06 · SRS §7.2 · `nfr-requirements.md` §4, §10 |
| **Alarms** | **No.** RESILIENCY-07 is project-level with no unit-specific surface, and **no alarm channel or threshold is fixed by any approved source** | RESILIENCY-07 · `nfr-requirements.md` §11.2 |
| **Security-event alerting** | **Not this unit's** — SECURITY-14's alerting is allocated at U-1's log boundary | SECURITY-14 · `nfr-requirements.md` §11.1 |
| **What the suite does report** | **Coverage, and the pass/fail of each checkpoint.** The floor is **API 80%, web 65%**, with the report written for each part — **measured here, not set here**. **No coverage tool is named by any approved source**, and none is invented | NFR-17 · D-P1-23 · SRS §7.2 · mentor Test rule 8 · `unit-of-work.md` §6.3.9 row 9 |

---

## 8. Shared Infrastructure

| Question | Position | Source |
|---|---|---|
| **Does this unit use shared infrastructure?** | **Yes — and it contributes none.** All nine units run inside **three containers that no unit owns exclusively**: `web`, `api` and PostgreSQL. The suite runs **outside** them, against the published port, and adds nothing to the topology | D-P1-31 · `component-dependency.md` §10 · `components.md` §4 |
| **The shared artefact** | `aidlc-docs/construction/shared-infrastructure.md` — **one document for all nine units**, because the topology, the network, the volume, the pipeline and the resource-isolation position are shared. **It is written once and is not created by this unit** | `infrastructure-design.md` Step 6 · D-P1-31 |
| **Multi-tenancy** | **No.** The system serves one company — Acme Textiles. There is no tenant concept, no tenant identifier and no per-tenant isolation | `brd.md` · `prd.md` §3 · SRS §3 |
| **Resource isolation** | **Container boundaries, not per-unit quotas.** A unit is an ownership boundary, not a runtime boundary. **No per-unit resource quota, cgroup or namespace is specified by any approved source**, and none is invented | `unit-of-work.md` §5.5 · `component-dependency.md` §2 · D-P1-31 |
| **CI/CD pipeline** | **GitHub Actions, validation only** — install → lint → tests → build. **No automatic production deployment, no deployment credentials, no production infrastructure** | D-P1-28 · SRS §7.1 |
| **The pipeline and this unit** | **The pipeline does run the Playwright e2e suite, and the workflow must provide the test database and the application environment.** That is a **CI service, not a fourth application container** — the three-container topology is unchanged | D-P1-28 · D-P1-30 · D-P1-31 |
| **CI runtime** | **Not a performance concern, and it does not touch D-P1-23.** A browser install plus a database service is materially slower than lint-and-test alone. That is a consequence of D-P1-30, not a product performance problem, and the mentor's coverage thresholds are unaffected | D-P1-30 · D-P1-23 · NFR-17 |
| **Dependency scanner and SBOM tool** | **The obligation is fixed; the tool is not.** SECURITY-10 requires a dependency vulnerability scanner and an SBOM for production deployments. **No approved source names either** — carried from U-1 — and the SBOM clause's *"for production deployments"* has no production deployment here | SECURITY-10 · NFR-22 · `nfr-requirements.md` §5.6, §10 |
| **A secrets manager** | **Not named.** SECURITY-12 requires the discipline — credentials come from local environment configuration, never committed — and **no secrets-manager product is named by any approved source**. The suite obtains its credential from the environment per QA-245 | SECURITY-12 · D-P1-19 · NFR-05 · QA-245 |
| **The credential at run time** | **The seed's, from the environment.** QA-245 proves the initial passwords come from environment only and QA-244 proves no plain-text password is in the seed or the repository. **No approved source states the mechanism beyond that** — an open parameter | QA-244, QA-245 · FR-08 · D-P1-19 · NFR-05 · `nfr-requirements.md` §5.4, §10 |

---

## 9. The infrastructure this stage does not introduce

| Component | Introduced? | Why |
|---|---|---|
| **A fourth container** | **No — and the absence is a recorded design fact** | **U-9 is not a container.** D-P1-01 and D-P1-31 fix three — `web`, `api`, PostgreSQL — and `e2e/` is not one of them. It runs from the host or a test runner against the **published `web` port** | D-P1-01, D-P1-31 · `components.md` §4 · `component-dependency.md` §10, §11 constraint 9 |
| **Queue / message broker / background worker** | **No** | No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system, and the suite has nothing to enqueue | SRS §2.1–§2.5 · `nfr-requirements.md` §2 |
| **Cache** | **No** | No approved source specifies a cache at any layer, and **a test suite that cached a response would stop testing the system** | `nfr-requirements.md` §3 |
| **Test database or fixture store** | **No — and supplying the environment is CI's obligation, not a component of this unit** | D-P1-30 records that the Playwright e2e suite **does** run in CI and that **the workflow must provide the test database and the application environment**. **No fixture store, no snapshot mechanism and no test-data service is specified by any approved source** | D-P1-28 · D-P1-30 · `nfr-requirements.md` §2, §8 |
| **Circuit breaker** | **No** | A test suite has no dependency to break, and no approved source specifies one | RESILIENCY-10 · `components.md` §4 |
| **Bulkhead** | **No** | U-9 holds no pool. **The suite's worker count is an open parameter**, not a bulkhead | `nfr-requirements.md` §3, §10 |
| **Connection pool** | **No** | U-1's, and it belongs to the `api/` process. The suite holds none | `u-1-…-nfr-design/logical-components.md` §1 · `component-dependency.md` §5 |
| **Health probe** | **No** | RESILIENCY-06's shallow and deep probes are U-1's. **No health-endpoint path is fixed by any approved source**, and **no suite-level readiness policy is stated** — that gap is recorded as an open parameter | RESILIENCY-06 · SRS §7.2 · `nfr-requirements.md` §4, §10 |
| **Log sink** | **No** | SECURITY-03's centralized log service and SECURITY-14's append-only retention are U-1's. **QA-246 is the `*(runtime)*` row that proves it**, and no component owns logging, so none is cited | SECURITY-03, SECURITY-14 · NFR-09 · QA-246 |
| **Session store / token denylist / refresh-token mechanism** | **No** | No approved source specifies one, and the suite holds no session state of its own | SRS §2.2 notes · SRS §3.7 · `component-dependency.md` §11 constraint 12 |
| **Backup component** | **No** | RESILIENCY-12 binds at U-1's store. The suite holds no data of its own | RESILIENCY-12 |
| **Secrets manager** | **Not named** | The suite obtains its credential **from the environment** per QA-245. **No secrets-manager product is named by any approved source** | SECURITY-12 · D-P1-19 · QA-245 |
| **Observability stack** | **No** | RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at U-1. **No observability platform is named by any approved source** | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 |
| **Load balancer / API gateway / CDN** | **No — and SECURITY-02 is N/A project-wide** | No load balancer, API gateway or CDN exists in this project | SECURITY-02 · `aidlc-state.md` SECURITY-02 |
| **Auto-scaling, HA, multi-region or failover** | **No** | D-P1-26 records no HA, multi-region or automated failover; D-P1-31 records one instance of each Compose service and no cluster; RESILIENCY-08 is N/A project-wide | D-P1-26 · D-P1-31, D-P1-32 · RESILIENCY-08, RESILIENCY-09 |
| **A test-only endpoint or internal access path** | **No — and the absence is the unit's defining constraint** | The `e2e/` dependency matrix marks `api/` internals and PostgreSQL with ✗, so **no internal access, no direct database read and no test-only endpoint exists**. This is what makes every refusal the suite observes the one a real user would receive | `component-dependency.md` §5, §11 constraints 4 and 8 · `unit-of-work.md` §6.3.9 rows 4, 5 · `nfr-requirements.md` §5.1 |

---

## 10. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined — no response-time, page-load, throughput or concurrent-user target, and no unsupported SLA |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined — best-effort recovery, no guaranteed recovery objective |
| **Any cloud provider, region or zone** | No approved source names AWS, Azure or GCP; D-P1-32 records that regional topology does not apply |
| **Any production-readiness claim** | D-P1-25 — completion is an acceptance state, not an operational state |
| **Any change-management gate** | D-P1-27 — exempt, N/A; no CAB, no change gate |
| **Coverage for `POST /api/auth/logout`** | **Open Item 25.** No story, criterion or checkpoint is created, and U-9 does not fill the gap |
| **Whether the Gate F endpoint-coverage tables in `stories.md` §10 and `qa-checkpoints.md` §5 are amended from sixteen to seventeen** | `application-design.md` §8.3 reports them as affected and left unmodified — **the user's call** |
| **The SR/INV numbering conflict** | `unit-of-work.md` §7.2 reports the design layer's divergence from the SRS and leaves it to the user. **U-9 uses the SRS's numbering only** |
| **The suite's run-time budget, worker count and per-test timeout** | No approved source states one |
| **A readiness, health-check, wait or retry policy for the stack** | SRS §7.2 requires config that starts the app; no approved source states a wait policy |
| **How the suite obtains a credential at run time** | QA-245 fixes that the initial passwords come from the environment; no approved source states the mechanism beyond that |
| **The published `web` port number** | A deployment value; no approved source fixes it |
| **The Playwright spec file layout** | `unit-of-work.md` §5.3 records it as Construction's work |
| **The individual `data-testid` strings** | The **rule** is fixed by `code-generation.md`; the values are U-8's and a Code Generation detail |
| **The dependency vulnerability scanner and SBOM tool** | SECURITY-10 requires one; no approved source names it — carried from U-1 |
| **The default `pageSize` and its maximum** | No approved value; the suite asserts against whatever the API returned |
| **The index strategy** | Carried from U-6 — the suite owns no query |
| **The test-runner choice for the unit tests** | Construction-stage implementation detail. The `e2e/` suite itself is fixed as **Playwright** by D-P1-01 |
| **The seed's creation and application** | The seed's **shapes** are U-1's; its creation and application remain under the user's control |
| **A queue, a cache, a circuit breaker, a bulkhead, a session store or a fixture store** | No approved source specifies any of them |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one; the obligations are U-1's |
| **A `code`-to-status mapping inside the suite** | The mapping is the API's, done once in C-15. The suite asserts the status **and** the body — it does not map a `code` to a status | `component-methods.md` §1.1, §1.2, §16 · `components.md` C-15 |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage maps components to infrastructure and creates nothing |

---

## 11. Extension compliance

### 11.1 Security Compliance

| Rule | Status at this unit |
|---|---|
| SECURITY-01 Encryption | **Not this unit's** — U-1's store. The suite moves no data of its own |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 Application-level logging | **Not this unit's** — U-1's boundary. **QA-246 is the `*(runtime)*` row that proves it**, and no component owns logging, so none is cited |
| SECURITY-04 HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| SECURITY-05 Input validation | **Not this unit's primary surface** — U-4 owns the 422 contract. **This unit's contribution is the assertion**: a bad-input checkpoint checks the status **and** the reason `code`, and a 422 checks the `field` |
| SECURITY-06 Least-privilege access policies | **Not this unit's** — U-3's role boundary. **QA-208 proves the HR officer has no write route** |
| SECURITY-07 Restrictive network configuration | **Not this unit's** — U-1's Compose posture. **PostgreSQL is never published to `0.0.0.0/0`, and the suite may not reach it at all** |
| **SECURITY-08** Application-level access control | **Applicable — the assertion is this unit's.** The object-level 404 rule is evidenced by eight checkpoints — QA-068, QA-110, QA-121, QA-128, QA-157, QA-180, QA-181, QA-210 — and deny-by-default by the eight `*(no route)*` rows — QA-004, QA-196, QA-237, QA-238, QA-239, QA-240, QA-248, QA-250. **The guard itself is U-3's** |
| SECURITY-09 Security hardening | **N/A at this stage — not a blocking finding.** Every verification criterion names an artifact Infrastructure Design does not produce and is not authorized to produce. **This is N/A at Infrastructure Design only** — `core-workflow.md` lines 45–46 and `security-baseline.md` line 15. **The rule is not compliant and not resolved.** **The obligations remain allocated and unverified** — the design-time half is U-1's error boundary; the obligation to pin runtime versions binds project-wide and the values are open. **The rule's other sub-requirements — no default credentials, minimal installation, directory listing, patch management — remain unaddressed project-wide and are recorded at `shared-infrastructure.md` §13.1**. **Verification is mandatory at Code Generation (Generation) and Build and Test; a failure there is a blocking security finding** |
| **SECURITY-10** Software supply chain security | **N/A at this stage — not a blocking finding.** Every verification criterion names an artifact Infrastructure Design does not produce and is not authorized to produce: a committed lock file, a CI/CD or build-instruction scanning step, a dependency inventory, a Dockerfile and a CI configuration. **This is N/A at Infrastructure Design only** — `core-workflow.md` lines 45–46 and `security-baseline.md` line 15. **The rule is not compliant and not resolved.** **The obligations remain allocated and unverified** — the obligation binds at this unit's dependencies: pinned versions; the lock file committed; no known high or critical holes; official or verified registries only; no `latest` tags; no unused dependencies. **No `package.json`, lock file, `Dockerfile` or CI configuration exists**, so no verification criterion can be met — and the Playwright version, the base image and the test-runner choice are open parameters. **The scanner and SBOM tool are not named by any approved source** — carried from U-1. **Verification is mandatory at Code Generation (Generation) and Build and Test; a failure there is a blocking security finding** |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in boundary. No network edge exists here |
| SECURITY-12 Authentication and credential management | **Not this unit's** — U-3's, with U-1's storage half. **This unit's contribution is the environment-sourced credential** — QA-245 proves the initial passwords come from environment only and QA-244 proves no plain-text password is in the seed or the repository |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields (D-P1-24). **The suite asserts on the system's integrity; it does not enforce its own** |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15. **This unit's contribution is the assertion rule** — the status **and** the body, on every refusal |

**SECURITY-09 and SECURITY-10 are N/A at Infrastructure Design, and neither is compliant.** Every verification criterion of both rules names an artifact this stage does not produce and is not authorized to produce. Under `core-workflow.md` lines 45–46 a rule not applicable to the current stage is marked N/A and *"(this is not a blocking finding)"*; `security-baseline.md` line 15 says the same of N/A. **This is a stage-applicability determination, not a resolution, not a deferral and not a waiver: both rules' obligations remain allocated and unverified, and neither is marked compliant.** **No other rule is non-compliant at this unit.** **Verification of both rules is mandatory at Code Generation (Generation) and Build and Test, and a failure at either stage is a blocking security finding under `security-baseline.md` §Default Enforcement.**

### 11.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 Critical workload identification | **No rule-level surface at this unit.** The suite is not a workload; the classification of `api/`, `web` and PostgreSQL is U-1's |
| RESILIENCY-02 Availability and recovery targets | **Guidance** — answered by Q26 → D-P1-26. **No RTO, no RPO, no guaranteed recovery objective** |
| RESILIENCY-03 Change management process | **Guidance** — answered by Q27 → D-P1-27. **Exempt, N/A** — no CAB, no change gate |
| RESILIENCY-04 Automated deployment and rollback | **Guidance** — answered by Q28 → D-P1-28, Q29 → D-P1-29, Q30 → D-P1-31. **Validation only, no deployment**; the rollback procedure is documented in `aidlc-state.md` |
| RESILIENCY-05 Monitoring and alerting | **No rule-level surface at this unit** — project-level, allocated at U-1. **Distributed tracing is N/A — the architecture is not multi-service** |
| RESILIENCY-06 Health checks | **Not this unit's** — U-1's shallow and deep probes. **No suite-level readiness policy is stated** — an open parameter |
| RESILIENCY-07 Resiliency monitoring | **No rule-level surface at this unit** — project-level, allocated at U-1 |
| RESILIENCY-08 Multi-zone and multi-region topology | **N/A project-wide** — no cloud region, cluster or production environment exists |
| RESILIENCY-09 Auto-scaling and capacity management | **Guidance** — answered by Q30 → D-P1-31. **No auto-scaling is configured**, because there is no cluster and one instance of each service |
| RESILIENCY-10 Dependency isolation and circuit breaking | **No surface at this unit** — a test suite has no dependency to break. The obligation binds at U-1's pool and at the units that call outward |
| RESILIENCY-11 DR strategy selection | **Guidance** — driven by Q26 → D-P1-26 |
| RESILIENCY-12 Data backup and replication | **Not this unit's** — U-1's store. The suite holds no data of its own |
| RESILIENCY-13 Failover and recovery procedures | **Not this unit's** — U-1's store. **No HA, no multi-region, no automated failover** |
| RESILIENCY-14 Chaos engineering and DR testing | **Guidance** — answered by Q33 → D-P1-34. A limited set of design-time scenarios; **no DR schedule, no chaos infrastructure, no automated failover, no recovery guarantees** |
| RESILIENCY-15 Incident response and correction of errors | **Guidance** — answered by Q32 → D-P1-33. A lightweight incident response and COE process for **project and demo issues only**, recorded in `aidlc-state.md`; **no production on-call, no PagerDuty, no formal production alerting** |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 11.3 PBT Compliance

**Infrastructure Design is not a PBT stage.** Per `property-based-testing.md`, the PBT obligations bind at Functional Design (PBT-01), NFR Requirements (PBT-09), Code Generation (PBT-01…PBT-10) and Build and Test (PBT-08).

| Rule | Status at this unit |
|---|---|
| **PBT-09** Framework selection | **Compliant — referenced, not re-decided.** `fast-check` was selected and recorded in this unit's `tech-stack-decisions.md` §5. **This stage does not re-open the selection** |
| PBT-01, -02, -03, -04, -05, -06, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**This unit holds no property-based tests of its own — and that is a consequence of what U-9 is.** Its **261** checkpoints are example-based, each named after the acceptance criterion or rule it closes. **The property surface lives in the units:** PBT-02's round trip in U-7, PBT-03's balance invariant and PBT-04's stability in U-2, PBT-06's state-machine sequence in U-5.

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading, and no component is marked "No PBT properties identified". **Two property tables exist and they disagree** — U-2's `functional-design/business-logic-model.md` §7, *The property-based surface*, carries three rows; U-2's `nfr-design/nfr-design-patterns.md` §7.4 carries five, adds an overlap-detection property §7 does not, and reassigns the split-sum property's category. **Both tables are preserved unchanged, and which is authoritative is not decided.** **Neither table satisfies PBT-01's second verification criterion** — both cite PBT rule IDs where the rule requires one of the seven property-category names (Round-trip · Invariant · Idempotence · Commutativity · Oracle · Induction · Easy verification). **PBT-01 binds at Code Generation (Planning)**, where its fourth criterion requires the plan to reference the property list — and there is no single authoritative list. See `shared-infrastructure.md` §13.3 and `aidlc-state.md` Open Item 31.

---

**End of `infrastructure-design.md` for U-9.**
