# Infrastructure Design Plan — U-9 End-to-End

**Stage:** Construction — Infrastructure Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/infrastructure-design.md`
**Authorized by:** the user's Infrastructure Design authorization of 2026-12-15 — *"Proceed with Construction — Infrastructure Design for the project"*.
**Unit slug:** `u-9-end-to-end` — a **directory-placement choice only**, identical to the one the three previous plans used.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | **Execution, not coverage.** The unit runs the approved checkpoints against the assembled stack, as a black-box client — it decides nothing about what they are |
| **Owns** | **No component.** `components.md` §4 records `e2e/` as **not a component** — it is the Playwright test suite, not a component of the running system |
| **Services** | *(none)* |
| **Transactions** | *(none)* |
| **Depends on** | **U-1 … U-8, running.** U-9 runs against the assembled stack, as a client |
| **Gate F baseline** | **0 stories · 0 acceptance criteria · 0 numbered checkpoints** — it owns **Execution** of the **261**: the **253** API-level and the **6** browser-level checkpoints — `unit-of-work.md` §6.2, §6.3.9 · `unit-of-work-story-map.md` §1.6, §3 |
| **Unit boundary conditions** | 10 — `unit-of-work.md` §6.3.9 |
| **The logical components this unit maps** | **One — and it is a test tool rather than a runtime component:** the **Playwright runner**. The suite is fixed as **Playwright** by D-P1-01 — `u-9-…-nfr-design/logical-components.md` §1 |

**Step 1 sources read.** `aidlc-docs/construction/u-9-end-to-end/nfr-design/logical-components.md` and `nfr-design-patterns.md` (in full) · `aidlc-docs/construction/u-9-end-to-end/nfr-requirements/nfr-requirements.md` and `tech-stack-decisions.md` · `aidlc-docs/construction/u-9-end-to-end/functional-design/business-logic-model.md`, `business-rules.md`, `domain-entities.md` · `aidlc-docs/inception/application-design/component-dependency.md` §5, §10, §11 constraints 4, 8 and 9 · `aidlc-docs/inception/application-design/components.md` §4 · `aidlc-docs/inception/application-design/unit-of-work.md` §5.3, §5.5, §6.2, §6.3.9 · `aidlc-docs/inception/requirements/srs.md` §1.1–§1.4, §7.1–§7.4 · `aidlc-docs/inception/plans/execution-plan.md` Infrastructure Design rationale · `aidlc-docs/aidlc-state.md` SECURITY-01…15, RESILIENCY-01…15, the Rollback Procedure, the Incident Response and COE Process, and Open Items 25–29 · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/security/baseline/security-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/resiliency/baseline/resiliency-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/testing/property-based/property-based-testing.md`.

**The execution-plan rationale this stage is executing.** `execution-plan.md` records Infrastructure Design as **EXECUTE** — *"the three-container Compose file, the migration strategy, the PostgreSQL volume and backup/restore design (RESILIENCY-12, RESILIENCY-13), the narrow port exposure (SECURITY-07), the health checks (RESILIENCY-06), and the CI/CD validation pipeline (D-P1-28, D-P1-30)."* At this unit **every one of those surfaces binds elsewhere** — the suite is not a container and owns no infrastructure of its own — so the unit's own infrastructure is the **one thing it does run**: the Playwright runner, outside the stack, against the published `web` port.

**The one scoping question the authorization raised, and how it was answered.** The authorization says *"for the project"*, not *"for all nine units"*. `core-workflow.md` marks Infrastructure Design **CONDITIONAL, per-unit** and `depth-levels.md` requires all of a stage's artefacts when it executes. **All nine units were executed in one continuous execution**, each plan recording `- [x] **Steps 7–9** — held at the nine-unit boundary`. **Surfaced so the user can correct it.**

---

## 2. Steps

- [x] **Step 1** — Analyze the Functional Design and NFR Design artefacts; identify the logical components needing infrastructure
- [x] **Step 2** — Create this plan
- [x] **Step 3** — Generate context-appropriate questions (§3), evaluating **all seven MANDATORY categories**
- [x] **Step 4** — Store this plan
- [x] **Step 5** — Collect and analyze answers (§3)
- [x] **Step 6** — Generate the two mandatory artefacts (§4). The shared-infrastructure artefact is **written once for all nine units and is not created by this unit**
- [x] **Steps 7–9** — completion message, explicit approval, audit/state recording. **Completed 2026-12-16.** The single completion report was issued once, after U-9; the user explicitly approved Infrastructure Design Gate Step 8 — Option 1, Continue to Next Stage — on 2026-12-16 (`audit.md` Entry 87); the approval is recorded in `aidlc-docs/audit.md` and `aidlc-docs/aidlc-state.md`.

---

## 3. Questions and answers

**Every category is evaluated. None is skipped.** Each answer is read from an approved source or records the reason the unit has no surface of its own. **No infrastructure choice, configuration value, product name, version or numeric target is invented.**

### 3.1 Deployment Environment

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 1 | What is the deployment target? | **Docker Compose, local demo only.** Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope. **U-9 is not a container** — D-P1-01 and D-P1-31 fix exactly three (`web`, `api`, PostgreSQL) and `e2e/` is not one of them. The suite runs **from the host or a test runner against the published `web` port** | D-P1-31 · D-P1-01 · SRS §1.1, §7.1 · `components.md` §4 · `unit-of-work.md` §6.3.9 row 6 |
| 2 | Is any cloud provider selected? | **No — and none may be selected.** The workflow's Step 2 says *"Focus on mapping to actual services (AWS, Azure, GCP, on-premise)"*, and **no approved source names a cloud provider**. The environment is on-premise in the literal sense — a developer machine running Compose | D-P1-31 · D-P1-32 · RESILIENCY-08 |
| 3 | Is there a regional or multi-zone topology? | **N/A project-wide.** RESILIENCY-08 — no cloud region, cluster or production environment exists | RESILIENCY-08 · D-P1-32 · D-P1-25, D-P1-26, D-P1-31 |
| 4 | How many environments exist? | **One deployment environment — the local demo environment.** The CI run is a **per-run, ephemeral test environment** that the workflow stands up for the suite; it is **not a second deployment environment** and it deploys nothing | D-P1-31 · D-P1-28 · D-P1-30 · D-P1-25 |
| 5 | Does this unit add an environment? | **No.** `e2e/` has no Dockerfile, no compose service and no environment of its own. It appears in no compose file as a service | D-P1-01, D-P1-31 · `unit-of-work.md` §6.3.9 row 6 · `business-rules.md` §8.2 |
| 6 | Is the start command fixed? | **Yes — `docker compose up`, and the Dockerfile and compose file must build.** The suite's own obligation is **config that starts the app it tests**; the UI tests run in a real browser, in their own folder, listed as a part in `SUBMISSION.md` | NFR-04 · SRS §7.1, §7.2 · NFR-15 · mentor Test rule 4 |
| 7 | What is the environment-configuration discipline? | **`.env.example` is committed with every setting; `.env`, a password, a key or a token are never committed — old commits are scanned too.** The credential the suite uses is **the seed's, from the environment**; QA-245 proves the initial passwords come from environment only and QA-244 proves no plain-text password is in the seed or the repository. **No approved source states the mechanism beyond that** — it is an open parameter | NFR-05 · D-P1-19 · SECURITY-12 · QA-244, QA-245 · SRS §1.4, §7.1 · `nfr-requirements.md` §5.4, §10 |

### 3.2 Compute Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 8 | Does this unit add a container? | **No — and no fourth container may be introduced.** `component-dependency.md` §11 constraint 9 is explicit. The suite runs from the host or a test runner | D-P1-01, D-P1-31 · `component-dependency.md` §10, §11 constraint 9 · `unit-of-work.md` §6.3.9 row 6 |
| 9 | What runtime does the suite need? | **Playwright, and nothing else is named.** The suite is fixed as Playwright by D-P1-01; the Playwright browser is one of the project's three external dependencies, at test time only | D-P1-01 · `component-dependency.md` §9 · `tech-stack-decisions.md` §1 |
| 10 | Does it add a process, worker or thread of its own? | **No.** No approved source specifies a worker, a thread pool or a background process anywhere in the system. The **Playwright runner** is the unit's one logical component, and it is a **test tool rather than a runtime component** | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §1 |
| 11 | Is the suite's worker count fixed? | **No — it is an open parameter.** No approved source states the suite's **run-time budget, worker count or per-test timeout**, and none is invented. **The worker count is not a bulkhead** | `nfr-requirements.md` §2, §3, §10 · `nfr-design/nfr-design-patterns.md` §3, §4 |
| 12 | Is auto-scaling, HA, multi-region or failover configured? | **No — and the absence is a recorded position, not a gap.** There is no cluster and one instance of each Compose service | D-P1-26 · D-P1-31, D-P1-32 · RESILIENCY-08, RESILIENCY-09 |
| 13 | Is there a sizing or capacity target? | **No.** D-P1-23 records that **no performance target is defined** — no response-time, page-load, throughput or concurrent-user target. The ~120 employees and 8 managers is a **scope statement, not a capacity target** | D-P1-23 · SRS §7.4 · `nfr-requirements.md` §2, §3 |
| 14 | Are container resource limits fixed? | **The obligation is fixed; the values are not.** RESILIENCY-09's practical expression is container resource limits — and they are a **project-level open parameter**. No value is invented here | RESILIENCY-09 · `nfr-design/nfr-design-patterns.md` §3 |
| 15 | Is a base image or runtime version pinned? | **The obligation is fixed; the tag is not.** SECURITY-09 requires current, supported versions and SECURITY-10 requires pinned tool versions with no `latest` tags. **No approved source names a base image, a Playwright version or a tag** — an open parameter | SECURITY-09, SECURITY-10 · `nfr-requirements.md` §5.6, §10 |
| 16 | Is a container registry used? | **No.** D-P1-31 places container registries out of scope, and the suite is not built into an image at all | D-P1-31 · `components.md` §4 |
| 17 | Where does the suite's code live? | **`e2e/`, and the spec file layout is not fixed.** `unit-of-work.md` §5.3 records the Playwright spec file layout as **Construction's work** — an open parameter, not a value this stage invents | `unit-of-work.md` §5.3 · `tech-stack-decisions.md` §1, §6 |

### 3.3 Storage Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 18 | Does this unit persist anything? | **No.** The suite holds no state of its own, opens no connection and has no store. **The connection pool, the migration runner and the six repositories are U-1's** | `components.md` §4 · `u-1-…-nfr-design/logical-components.md` §1 |
| 19 | Does it need the database at run time? | **No — and it may not reach it.** The `e2e/` dependency matrix marks **PostgreSQL with ✗**; the only database client in the system is the `api` container | `component-dependency.md` §5, §11 constraint 4 · `business-rules.md` §8.1 |
| 20 | Is a test database or fixture store provisioned? | **No — and supplying the environment is CI's obligation, not a component of this unit.** D-P1-30 records that the Playwright e2e suite **does** run in CI and that **the workflow must provide the test database and the application environment**. **No fixture store, no snapshot mechanism and no test-data service is specified by any approved source** | D-P1-28 · D-P1-30 · `nfr-requirements.md` §2, §8 · `nfr-design/logical-components.md` §3 |
| 21 | What data does the suite need? | **A runnable seed dataset — it does not create it.** The three leave types; one HR officer, eight managers and the demo employees; the fixed `manager_id` tree rooted at exactly one top manager; the opening balances at Annual 10, Sick 10, Casual 5; and the `en`/`bn` template set. **By D-P1-39 the demo seed holds no leave request from the top manager.** **The seed's shapes are U-1's; its creation and application remain under the user's control** | D-P1-07, D-P1-14, D-P1-19, D-P1-20, D-P1-21, D-P1-39 · SR-06, SR-11, SR-17 · `unit-of-work.md` §6.3.1 |
| 22 | Is a volume, backup or restore relevant here? | **No.** RESILIENCY-12 and RESILIENCY-13 bind at U-1's store. The suite holds no data of its own | RESILIENCY-12, RESILIENCY-13 · `nfr-design/logical-components.md` §3 |
| 23 | Is encryption at rest or in transit relevant here? | **No — the unit moves no data of its own.** SECURITY-01's obligations bind at the store and on the database connection, which are U-1's | SECURITY-01 · SRS §1.4 |
| 24 | Is a cache provisioned? | **No.** No approved source specifies a cache at any layer, and **a test suite that cached a response would stop testing the system** | `nfr-requirements.md` §3 · `nfr-design/logical-components.md` §3 |
| 25 | Is object storage or a file store provisioned? | **No.** D-P1-15 fixes that no PDF is stored and SRS §3.7 excludes the attachment or document store. The letter exists only as the response body of the request that asked for it | D-P1-15 · SRS §3.6, §3.7 |
| 26 | Is a session store, token denylist or refresh-token mechanism provisioned? | **No.** No approved source specifies one, and the suite holds no session state of its own | SRS §2.2 notes · SRS §3.7 · `component-dependency.md` §11 constraint 12 |
| 27 | Does the suite hold a full result set? | **No.** It is a black-box client: it asserts against whatever the API returned and pages through nothing of its own. **The default `pageSize` and its maximum are not fixed by any approved source** — open parameters | SRS §2.1 · FR-12 · `component-methods.md` §1 convention 6 · `nfr-requirements.md` §2, §10 |
| 28 | Does the suite duplicate any computation? | **No, structurally.** The working-day rule is backend-only, there is **no shared package between `api/` and `web/`**, and constraint 8 forbids importing `api/` internals — so **a checkpoint asserts the figure the API returned and never recomputes one** | `application-design.md` §6.10 · `component-dependency.md` §11 constraint 8 · `unit-of-work.md` §6.3.9 row 5 |

### 3.4 Messaging Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 29 | Does this unit enqueue, publish or consume? | **No.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system, and the suite has nothing to enqueue. It calls outward only | SRS §2.1–§2.5 · `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §3 |
| 30 | Is there an event stream, webhook or server-initiated push? | **No.** The API never calls `web/`, and the suite receives nothing the stack pushes | `component-dependency.md` §6.1, §10, §11 |
| 31 | Is there a background worker or scheduled job? | **No.** No approved source specifies one, and the suite is invoked, not scheduled | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §1 |
| 32 | Is there a dead-letter queue or retry queue? | **No — there is no queue to dead-letter into.** A **readiness, health-check, wait or retry policy for the stack is an open parameter**: SRS §7.2 requires config that starts the app, and no approved source states a wait policy, a retry count or a backoff | SRS §7.2 · NFR-15 · mentor Test rule 4 · `nfr-requirements.md` §4, §10 |
| 33 | Does the suite have a circuit breaker or a bulkhead? | **No.** A test suite has no dependency to break and holds no pool. RESILIENCY-10's clause is a SHOULD for critical external dependencies of the *running system*, not of its test suite. **The suite's worker count is an open parameter, not a bulkhead** | RESILIENCY-10 · `components.md` §4 · `nfr-requirements.md` §3, §10 |
| 34 | Is there a graceful-degradation or tolerant-assertion policy? | **No — and none should exist.** A checkpoint either passes or fails. **No tolerant assertion, no retry-until-green and no soft skip is invented**; a suite that degrades proves nothing | NFR-24 · mentor Test rule 8 · `nfr-requirements.md` §4, §8 |

### 3.5 Networking Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 35 | What network path does the suite use? | **Outward HTTP only, against the published `web` port, from the host or a test runner.** The suite reaches the stack **only through the browser**, and the browser reaches it through `web/`. **Nothing in `e2e/` short-circuits that path** | `component-dependency.md` §5, §10 · D-4 · `unit-of-work.md` §6.3.9 rows 4, 6 |
| 36 | Which port number does it target? | **An open parameter.** The **published `web` port number** is a deployment value no approved source fixes, and none is invented | `component-dependency.md` §10 · `nfr-requirements.md` §6, §10 |
| 37 | May the suite reach `api/` internals or PostgreSQL? | **No — both are marked ✗ in the `e2e/` dependency matrix.** No test-only endpoint, no internal access path, no direct database read and no import from `api/` internals exists. This is the unit's defining constraint, and it is why every refusal it observes is the one a real user would receive | `component-dependency.md` §5, §10, §11 constraints 4 and 8 · `unit-of-work.md` §6.3.9 rows 4, 5 · `nfr-requirements.md` §5.1 |
| 38 | Is the PostgreSQL port published to `0.0.0.0/0`? | **Never — and the suite may not reach it at all.** SECURITY-07 forbids an inbound `0.0.0.0/0` rule on the database; the exception for public-facing load balancers has no surface, because no load balancer exists | SECURITY-07 · SRS §1.1 · `component-dependency.md` §11 constraint 5 |
| 39 | Is a load balancer, API gateway or CDN introduced? | **No — and SECURITY-02 is N/A project-wide.** No load balancer, API gateway or CDN exists in this project, so the access-logging obligation on network intermediaries has no surface | SECURITY-02 · `aidlc-state.md` SECURITY-02 |
| 40 | Is there a firewall, security group or network ACL? | **No cloud construct exists, and none is invented.** SECURITY-07's verification items name cloud constructs and there is no cloud. The equivalent posture is the Compose port-exposure discipline — only the ports the demo needs are published | SECURITY-07 · D-P1-31, D-P1-32 · `component-dependency.md` §10 |
| 41 | Is TLS terminated anywhere? | **No termination point exists.** There is no load balancer and no gateway. SECURITY-01's TLS obligation applies to the database connection; the browser-to-`web` transport is a **deployment value with no approved value** | SECURITY-01 · SECURITY-02 · SRS §1.4 |
| 42 | What is the CORS posture? | **Closed — the web container's origin only, never `SameSite=None`, never `*` on an authenticated endpoint.** The policy is fixed; **the literal origin is a deployment value with no approved value**, and it is U-8's | SECURITY-08 · `component-dependency.md` §11 constraint 6 |
| 43 | Does the suite hold a database credential? | **No — and neither does `web/`.** The `api` container is the only one that opens a database connection, so there is no connection string, driver or credential here to leak | SECURITY-07 · `component-dependency.md` §11 constraints 3, 4 |
| 44 | Is there a rate limiter at the network edge? | **No edge exists.** The rate limit is application-level, on the sign-in endpoint, and it is U-3's. **No approved source fixes a rate, a window or a threshold** | SECURITY-11 · SRS §2.1 |

### 3.6 Monitoring Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 45 | Does this unit log? | **No — the sink is U-1's.** SECURITY-03's centralized log service and SECURITY-14's append-only retention are U-1's boundary. **QA-246 is the `*(runtime)*` row that proves it**, and no component owns logging, so none is cited | SECURITY-03, SECURITY-14 · NFR-09 · QA-246 · `nfr-requirements.md` §5.5, §11.1 |
| 46 | Does it emit metrics or traces? | **No.** RESILIENCY-05's metrics and dashboard are project-level with no unit-specific surface, and **distributed tracing is N/A — the architecture is not multi-service** | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| 47 | Does it expose a health probe? | **No — the probes are U-1's.** RESILIENCY-06's shallow and deep probes bind at the `api/` process and PostgreSQL. **No health-endpoint path is fixed by any approved source**, and **no suite-level readiness policy is stated** — that gap is recorded as an open parameter | RESILIENCY-06 · SRS §7.2 · `nfr-requirements.md` §4, §10 |
| 48 | Is there an alarm at this unit? | **No.** RESILIENCY-07 is project-level with no unit-specific surface, and **no alarm channel or threshold is fixed by any approved source** | RESILIENCY-07 · `nfr-requirements.md` §11.2 |
| 49 | Is an observability platform configured? | **No.** No approved source names an observability platform, a dashboard tool or a metric, and none is invented. The obligations are U-1's | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `nfr-design/logical-components.md` §3 |
| 50 | Does the suite write a coverage report? | **The floor is measured here, not set here.** **API 80%, web 65%**, with the report written for each part. **No coverage tool is named by any approved source**, and none is invented | NFR-17 · D-P1-23 · SRS §7.2 · mentor Test rule 8 · `unit-of-work.md` §6.3.9 row 9 |

### 3.7 Shared Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 51 | Does this unit use shared infrastructure? | **Yes — and it contributes none.** All nine units run inside **three containers that no unit owns exclusively**: `web`, `api` and PostgreSQL. The suite runs **outside** them, against the published port, and adds nothing to the topology | D-P1-31 · `component-dependency.md` §10 · `components.md` §4 |
| 52 | Is a `shared-infrastructure.md` artefact required? | **Yes — and it is written once, not by this unit.** The workflow's Step 6 says *"If shared infrastructure: Create `aidlc-docs/construction/shared-infrastructure.md`"*. The topology, the network, the volume, the pipeline and the resource-isolation position are shared by all nine units | `infrastructure-design.md` Step 6 · D-P1-31 |
| 53 | Is there multi-tenancy? | **No.** The system serves one company — Acme Textiles. There is no tenant concept, no tenant identifier and no per-tenant isolation | `brd.md` · `prd.md` §3 · SRS §3 |
| 54 | What is the resource-isolation strategy? | **Container boundaries, not per-unit quotas.** A unit is an ownership boundary, not a runtime boundary. **No per-unit resource quota, cgroup or namespace is specified by any approved source**, and none is invented | `unit-of-work.md` §5.5 · `component-dependency.md` §2 · D-P1-31 |
| 55 | Does the CI pipeline exercise this unit? | **Yes.** D-P1-30 records that the pipeline **does** run the Playwright e2e suite, and that **the workflow must provide the required test database and application environment**. That is a **CI service, not a fourth application container** — the three-container topology is unchanged | D-P1-28 · D-P1-30 · D-P1-31 |
| 56 | Does the pipeline deploy? | **No.** D-P1-28 fixes the pipeline as **validation only** — install → lint → tests → build. There is no deployment step, no environment secret and no production infrastructure | D-P1-28 · D-P1-25, D-P1-31 |
| 57 | Is a dependency scanner or SBOM tool configured in the pipeline? | **The obligation is fixed; the tool is not.** SECURITY-10 requires a dependency vulnerability scanner and an SBOM for production deployments. **No approved source names either** — carried from U-1 — and the SBOM clause's *"for production deployments"* has no production deployment here | SECURITY-10 · NFR-22 · `nfr-requirements.md` §5.6, §10 |
| 58 | Is a secrets manager used? | **Not named.** SECURITY-12 requires the discipline — credentials come from local environment configuration, never committed — and **no secrets-manager product is named by any approved source**. The suite obtains its credential from the environment per QA-245 | SECURITY-12 · D-P1-19 · NFR-05 · QA-245 |
| 59 | Is the CI runtime a performance concern? | **No, and it does not touch D-P1-23.** A browser install plus a database service is materially slower than lint-and-test alone. That is a consequence of D-P1-30, not a product performance problem, and the mentor's coverage thresholds are unaffected | D-P1-30 · D-P1-23 · NFR-17 |

### 3.8 The question this stage did not ask, and why

**No clarification file was created.** Every unresolved item above is an open parameter whose obligation is already fixed by an approved source, and none blocks the design. The obligations bind; the values do not. Asking for values the sources do not fix would be inventing a decision surface the user did not ask for.

**The eight resiliency decision points were not re-asked.** Q26–Q33 are closed at Requirements Analysis as D-P1-26 … D-P1-34. This stage references them; it does not reopen them.

| | |
|---|---|
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |

**No checkpoint was created for `POST /api/auth/logout`.** Open Item 25 stands — the endpoint has no Gate F story, criterion or checkpoint, and U-9 does not fill the gap. Creating one would be a new Gate F artefact.

---

## 4. Artefacts generated

| Artefact | Path |
|----------|------|
| The unit's infrastructure design | `aidlc-docs/construction/u-9-end-to-end/infrastructure-design/infrastructure-design.md` |
| The unit's deployment architecture | `aidlc-docs/construction/u-9-end-to-end/infrastructure-design/deployment-architecture.md` |
| The shared infrastructure | `aidlc-docs/construction/shared-infrastructure.md` — **one document for all nine units, written once; not created by this unit** |

---

**End of `u-9-end-to-end-infrastructure-design-plan.md`.**
