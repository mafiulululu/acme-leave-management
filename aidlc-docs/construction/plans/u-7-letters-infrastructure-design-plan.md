# Infrastructure Design Plan — U-7 Letters

**Stage:** Construction — Infrastructure Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/infrastructure-design.md`
**Authorized by:** the user's Infrastructure Design authorization of 2026-12-15 — *"Proceed with Construction — Infrastructure Design for the project"*.
**Unit slug:** `u-7-letters` — a **directory-placement choice only**, identical to the one the three previous plans used.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The leave letter — its content, its template resolution and its in-process rendering. It is the only route in the system that returns a non-JSON body, and the project's only in-process third-party integration |
| **Owns** | **C-8** Letters · **C-13** Letter Rendering *(domain rule + integration)* — **wholly, and not split** |
| **Services** | **S-7** `LettersService` — `getLetter`, one endpoint |
| **Transactions** | *(none)* — the unit owns no transaction: rendering is **stateless**, read-only, and no PDF is stored (D-P1-15) |
| **Depends on** | U-1, U-2, U-3, **U-4** |
| **Gate F baseline** | 9 stories · 36 acceptance criteria · 36 numbered checkpoints — `unit-of-work-story-map.md` §2, U-7 |
| **Unit boundary conditions** | 13 — `unit-of-work.md` §6.3.7 |
| **The logical components this unit maps** | **One** — the **in-process renderer**, `LetterRenderer.render(body, locale)`, which turns a body into bytes and **holds nothing between calls**. `u-7-…-nfr-design/logical-components.md` §1 |

**Step 1 sources read.** `aidlc-docs/construction/u-7-letters/nfr-design/logical-components.md` and `nfr-design-patterns.md` (in full) · `aidlc-docs/construction/u-7-letters/nfr-requirements/nfr-requirements.md` and `tech-stack-decisions.md` · `aidlc-docs/construction/u-7-letters/functional-design/business-logic-model.md`, `business-rules.md`, `domain-entities.md` · `aidlc-docs/inception/requirements/srs.md` §1.1–§1.4, §2.3, §2.5, §2.6, §3.6, §3.7, §7.1–§7.4 · `aidlc-docs/inception/application-design/component-dependency.md` §9, §10, §11 · `aidlc-docs/inception/application-design/unit-of-work.md` §3.7, §5.3, §5.5, §6.3.7 · `aidlc-docs/inception/plans/execution-plan.md` Infrastructure Design rationale · `aidlc-docs/aidlc-state.md` SECURITY-01…15, RESILIENCY-01…15, the Rollback Procedure, the Incident Response and COE Process, Open Items 25–29, and the eight closed resiliency decision points · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/security/baseline/security-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/resiliency/baseline/resiliency-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/testing/property-based/property-based-testing.md`.

**The execution-plan rationale this stage is executing.** `execution-plan.md` records Infrastructure Design as **EXECUTE** — *"Per-unit, and there is real infrastructure to design even though it is a local Compose topology: the three-container Compose file, the migration strategy, the PostgreSQL volume and backup/restore design (RESILIENCY-12, RESILIENCY-13), the narrow port exposure (SECURITY-07), the health checks (RESILIENCY-06), and the CI/CD validation pipeline (D-P1-28, D-P1-30). It is not skipped, because the alternative would be to leave the container topology, the persistence model and the pipeline implicit."* At this unit that rationale resolves to **one question**: where the renderer runs, and what it is allowed to reach. The answer is already fixed — **in-process, inside the `api` container, with no network hop and no fourth container**.

**The one scoping question the authorization raised, and how it was answered.** The authorization says *"for the project"*, not *"for all nine units"*. `core-workflow.md` marks Infrastructure Design **CONDITIONAL, per-unit** and `depth-levels.md` requires all of a stage's artefacts when it executes. **All nine units were executed in one continuous execution**, each plan recording `- [x] **Steps 7–9** — held at the nine-unit boundary`. **Surfaced so the user can correct it.**

---

## 2. Steps

- [x] **Step 1** — Analyze the Functional Design and NFR Design artefacts; identify the logical components needing infrastructure
- [x] **Step 2** — Create this plan
- [x] **Step 3** — Generate context-appropriate questions (§3), evaluating **all seven MANDATORY categories**
- [x] **Step 4** — Store this plan
- [x] **Step 5** — Collect and analyze answers (§3 — every answer is read from an approved source, or is recorded as an open parameter with no approved value)
- [x] **Step 6** — Generate the two mandatory artefacts (§4)
- [x] **Steps 7–9** — completion message, explicit approval, audit/state recording. **Completed 2026-12-16.** The single completion report was issued once, after U-9; the user explicitly approved Infrastructure Design Gate Step 8 — Option 1, Continue to Next Stage — on 2026-12-16 (`audit.md` Entry 87); the approval is recorded in `aidlc-docs/audit.md` and `aidlc-docs/aidlc-state.md`.

---

## 3. Questions and answers

**Every category is evaluated. None is skipped.** Each answer is read from an approved source, or records the reason the unit has no surface of its own, or records an open parameter with no approved value. **No infrastructure choice, configuration value, product name, version or numeric target is invented.**

### 3.1 Deployment Environment

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 1 | What is the deployment target? | **Docker Compose, local demo environment only.** The frontend, backend API and PostgreSQL each run in a **separate container**. **Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope.** This unit is deployed **as part of the `api` container** — `domain/letter-rules.ts` sits inside `api/`, not beside it | D-P1-31 · D-P1-01 · SRS §1.1, §7.1 · `unit-of-work.md` §5.5 · `component-dependency.md` §10 |
| 2 | Is any cloud provider selected? | **No — and none may be selected.** The workflow's Step 2 says *"Focus on mapping to actual services (AWS, Azure, GCP, on-premise)"*, and **no approved source names a cloud provider**. The environment is **on-premise in the literal sense — a developer machine running Compose**. No AWS, Azure or GCP service is named by any approved document, and none is invented | D-P1-31 · D-P1-32 · RESILIENCY-08 · `aidlc-state.md` RESILIENCY-08 |
| 3 | Is there a regional or multi-zone topology? | **N/A.** RESILIENCY-08 is **N/A project-wide** — no cloud region, cluster or production environment exists. The multi-zone baseline applies *to production*; the local Compose topology provides the equivalent static-stability property. Q31's answer is **D-P1-32** | RESILIENCY-08 · D-P1-32 · D-P1-25, D-P1-26, D-P1-31 |
| 4 | How many environments exist? | **One — the local demo environment.** No staging, no production and no preview environment is named by any approved source. D-P1-28's pipeline is **validation only** and deploys nowhere | D-P1-31 · D-P1-28 · D-P1-25 |
| 5 | Does this unit add an environment, a Dockerfile or a compose service of its own? | **No.** It is TypeScript compiled into the `api` image. `domain/letter-rules.ts` is the one file path an approved source fixes; **C-8's and S-7's file paths are not fixed by any approved document**, and none is invented here | D-P1-31 · `unit-of-work.md` §5.3 · `component-dependency.md` §11 constraint 9 |
| 6 | Is the start command fixed? | **Yes — `docker compose up`, and the Dockerfile and compose file must build.** One command starts the whole stack, and this unit contributes nothing to it | NFR-04 · SRS §7.1 · mentor Build line 4 |
| 7 | What is the environment-configuration discipline, and does this unit read any of it? | **`.env.example` is committed with every setting; `.env`, a password, a key or a token are never committed — old commits are scanned too.** **No approved source states that this unit reads an environment variable, a secret or a configuration value**, and none is invented: the renderer is in-process and stateless, and the bilingual obligation is met by the template set rather than by configuration | NFR-05 · D-P1-19 · SECURITY-12 · SRS §1.4, §7.1 · `tech-stack-decisions.md` §3 |

### 3.2 Compute Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 8 | Does this unit add a container? | **No — and no fourth container may be introduced.** The renderer runs **inside the `api` container**: no network hop, no separate renderer process, no fourth container, so D-P1-31's three-container shape is intact | D-P1-31 · `component-dependency.md` §9, §10, §11 constraint 9 · `unit-of-work.md` §6.3.7 row 9 |
| 9 | Does it add a process, worker or thread? | **No.** No approved source specifies a worker, a thread pool, a render-worker pool or a background process anywhere in the system, and none is invented | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §3 · `nfr-design-patterns.md` §4 |
| 10 | Is there a resource limit for this unit? | **No per-unit limit, and none is invented.** A unit is an **ownership boundary, not a runtime boundary** — U-2 and U-7 both live in `api/`'s `domain/`, and U-4…U-7 share the `api` process. Container resource limits are a **project-level open parameter** | `unit-of-work.md` §5.5 · `component-dependency.md` §2 · RESILIENCY-09 |
| 11 | Is there a sizing or capacity target? | **No.** D-P1-23 records that **no performance target is defined** — no response-time, page-load, throughput or concurrent-user target. The scope of roughly 120 employees and 8 managers is a **scope statement, not a capacity target**. **No generation rate, concurrency ceiling or document-size limit is defined either** | D-P1-23 · `nfr-requirements.md` §2 · `aidlc-state.md` Open Item 8 |
| 12 | Is a base image or runtime version pinned? | **The obligation is fixed; the tag is not.** SECURITY-09 requires current, supported runtime and framework versions, and SECURITY-10 requires **pinned tool versions and verified base images — no `latest` tags in production Dockerfiles or CI configurations**. **No approved source names a base image or a version**, so the image and its tag are an **open parameter** | SECURITY-09, SECURITY-10 · `nfr-requirements.md` §5.5 · SRS §7.1 |
| 13 | Is a container registry used? | **No.** D-P1-31 places **container registries out of scope**. Images are built locally by Compose from the project's own Dockerfiles | D-P1-31 |
| 14 | What compute shape does the renderer itself require? | **The topology is fixed; the library is not named, so no shape is stated.** `LetterRenderer.render(body, locale)` runs **in-process** and **holds nothing between calls** — that is a **topology fact, not a target**. **No approved source names a PDF rendering library**, so no render budget, memory ceiling, worker count or render timeout can be stated, and none is invented | `tech-stack-decisions.md` §2 · `component-methods.md` §14 · `nfr-requirements.md` §3, §6, §10 · `nfr-design/logical-components.md` §1 |
| 15 | Does the unit's test execution need a runtime? | **A test runner, and nothing else.** The `domain/` unit tests run **away from the database and the network**. The runner choice — Jest or Vitest — is a **Construction-stage implementation detail**, and the PBT framework is `fast-check`, referenced and not re-decided here | NFR-15 · `component-dependency.md` §11 constraint 7 · `tech-stack-decisions.md` §5 |

### 3.3 Storage Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 16 | Does this unit persist anything? | **No.** The letter is rendered **per request, returned and discarded**. **No PDF is stored** (D-P1-15), and SRS §3.7 excludes the attachment or document store explicitly. The unit holds no state of its own | D-P1-15 · SRS §3.6, §3.7 · `services.md` §4.7, §5.4 · `nfr-requirements.md` §2 |
| 17 | Is a letter store, document store or object storage provisioned? | **No — ABSENT, and the absence is a recorded decision.** The letter exists only as the response body of the request that asked for it. No bucket, no blob, no volume, no filesystem path and no letter table is named by any approved source | D-P1-15 · SRS §3.7, §4 REL-9 · `nfr-design/logical-components.md` §3 |
| 18 | Does the unit reach the database, and how? | **Read-only, through U-1's repositories.** S-7 calls `LeaveRequestRepository.findById`, `LeaveBalanceRepository.find`, `LeaveTemplateRepository.findForType` and `LeaveTemplateRepository.findGeneric`. **The `api` container is the only one that opens a database connection.** The unit is read-only and has **no code path that writes `used_days`** | `services.md` §4.7 · `component-dependency.md` §11 constraint 4 · `unit-of-work.md` §6.3.7 row 10 · `nfr-design/logical-components.md` §2 |
| 19 | Does the unit own a table, a migration or a schema of its own? | **No.** The migration runner is **U-1's**, and the unit owns no migration. The unit reads the `LeaveTemplate` row through U-1's `LeaveTemplateRepository`. **No approved source assigns a schema-owning unit to that table, and none is invented here** | NFR-03 · `u-1-…-nfr-design/logical-components.md` §1 · SRS §3.6 · `domain-entities.md` §6, §7 |
| 20 | Is a volume, backup or restore relevant here? | **No — there is nothing here to back up.** RESILIENCY-12 and RESILIENCY-13 bind at U-1's store. The unit stores no document and holds no data of its own | RESILIENCY-12, RESILIENCY-13 · D-P1-15 · `nfr-design/logical-components.md` §3 |
| 21 | Is encryption at rest or in transit relevant here? | **The obligations bind at the store, which is U-1's.** SECURITY-01 requires storage encryption and **TLS 1.2+ for all data movement in and out of the store**. The letter's bytes travel in the response body over the connection that **already exists** between `web/` and `api`; **no new transport, certificate source or TLS configuration is introduced at this unit** | SECURITY-01 · SRS §1.4 · `component-dependency.md` §6.1 |
| 22 | Is a cache provisioned? | **No — ABSENT.** No approved source specifies a cache at any layer: **no template cache, no rendered-document cache, no HTTP cache directive**. Rendering is stateless and holds nothing between calls | `nfr-design/logical-components.md` §3 · `nfr-design-patterns.md` §4 · `nfr-requirements.md` §3 |
| 23 | Is a fixture store or a template **file** store introduced? | **No.** The template set is carried as the `LeaveTemplate` row's `body` column, not as a file. **The template files' own layout is an open parameter — no approved source names it**, and none is invented. The invented seed data is loaded by **U-1's** migration runner, not by this unit | SRS §3.6 · `nfr-design/logical-components.md` §4 · NFR-03 · `u-1-…-nfr-design/logical-components.md` §1 |
| 24 | Is there anything here that could grow? | **No growth surface.** No PDF is stored, the template holds only placeholders, and SRS §3.7 excludes the attachment or document store explicitly | D-P1-15 · SRS §3.6, §3.7 · `nfr-requirements.md` §2 |

### 3.4 Messaging Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 25 | Does this unit enqueue, publish or consume? | **No — ABSENT.** No approved source specifies a queue, message broker, worker or asynchronous job anywhere in the system, and this unit has nothing to enqueue. The system is **synchronous request-response end to end** | SRS §2.1–§2.5 · `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §3 |
| 26 | Is there an event stream, webhook or server-initiated push? | **No.** The API never calls `web/`. There is no callback, no webhook, no event stream and no server-initiated push | `component-dependency.md` §6.1, §10, §11 · `nfr-design-patterns.md` §2 |
| 27 | Is there a background worker, batch or scheduled job? | **No.** The letter is rendered **per request** — there is no letter store, no batch and no queue. No cron, scheduler or worker process is specified by any approved source | D-P1-15 · SRS §3.7 · `tech-stack-decisions.md` §2 · `nfr-requirements.md` §2 |
| 28 | Is there a dead-letter queue or retry queue? | **No — there is no queue to dead-letter into.** **No render retry is specified** by any approved source, and none is invented; D-P1-34 fixes the **scenarios**, not the mechanism | D-P1-34 · RESILIENCY-10 · `nfr-design-patterns.md` §2 |
| 29 | Does the letter's delivery change the messaging posture? | **No.** The bytes are returned in the HTTP response body and discarded. There is no asynchronous delivery, no notification and no email — the notification or email table is **not modelled** at all | D-P1-15 · SRS §3.7 · `component-dependency.md` §6.4, §7.5 |

### 3.5 Networking Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 30 | What is the network topology? | **One Docker Compose network.** The `api` container reaches PostgreSQL **by service name** over the Compose network; `web` reaches `api` the same way. **No approved source names the network or fixes a subnet**, and none is invented | SRS §1.1 · D-P1-31 · `component-dependency.md` §10 |
| 31 | Does the renderer open a network connection? | **No — and that is the unit's defining topology fact.** The renderer is **in-process**: no network hop, no separate renderer process and no outbound call. The unit's **only** network dependency is PostgreSQL, reached through U-1's repositories | `component-dependency.md` §6.4, §9, §11 · `tech-stack-decisions.md` §2 · `unit-of-work.md` §6.3.7 row 9 |
| 32 | Does this unit publish a port? | **No.** The only published ports are `web`'s and `api`'s, and the database is never open to `0.0.0.0/0` | SECURITY-07 · `component-dependency.md` §10, §11 constraint 5 |
| 33 | Is any inbound rule open to `0.0.0.0/0`? | **No, on the database.** SECURITY-07 requires deny-by-default and forbids an inbound `0.0.0.0/0` rule except for public-facing load balancers on 80/443 — and **no load balancer exists**, so that exception has no surface here | SECURITY-07 · `component-dependency.md` §11 constraint 5 · `aidlc-state.md` SECURITY-02 |
| 34 | Is a load balancer, API gateway or CDN introduced? | **No — and SECURITY-02 is N/A project-wide.** No load balancer, API gateway or CDN exists in this project, so the access-logging obligation on network intermediaries has no surface | SECURITY-02 · `aidlc-state.md` SECURITY-02 · `nfr-design/logical-components.md` §3 |
| 35 | Is there a firewall, security group or network ACL? | **No cloud firewall exists, and none is invented.** SECURITY-07's verification items name security groups, network ACLs, route tables, private subnets and NAT gateways — **all cloud constructs, and there is no cloud**. The equivalent posture is the Compose port-exposure discipline: only the ports the demo needs are published, and the database is never published to `0.0.0.0/0` | SECURITY-07 · D-P1-31, D-P1-32 · `component-dependency.md` §10 |
| 36 | Is TLS terminated anywhere? | **No termination point exists.** There is no load balancer and no gateway to terminate TLS at. SECURITY-01's TLS obligation applies to the **database connection**, and the browser-to-`web` path's transport is a **deployment value with no approved value** | SECURITY-01 · SECURITY-02 · SRS §1.4 |
| 37 | What is the CORS posture? | **Closed — the web container's origin only, never `SameSite=None`, never `*` on an authenticated endpoint.** The policy is fixed; **the literal origin is a deployment value with no approved value** | SECURITY-08 · `component-dependency.md` §11 constraint 6 · `aidlc-state.md` Open Item 29 |
| 38 | Does `web/` hold a database credential? | **No.** The `web` container holds no connection string, driver or credential, so there are none to leak. **The `api` container is the only one that opens a database connection** | SECURITY-07 · `component-dependency.md` §11 constraints 3, 4 |
| 39 | Is there a rate limiter at the network edge? | **No edge exists.** The rate limit is **application-level, on the sign-in endpoint**, and it is U-3's. **No approved source fixes a rate, a window or a threshold** | SECURITY-11 · SRS §2.1 · `u-3-…-nfr-requirements.md` §5, §10 |
| 40 | Does the letter's non-JSON body change the network posture? | **No.** `LetterPdf: { bytes: Uint8Array, contentType: 'application/pdf', locale }` is returned in the response body over the connection that already exists. **No new route, port, intermediary, protocol or content negotiation is introduced.** It is the only non-JSON body in the system, which is a contract fact rather than a network fact | `component-methods.md` §9, §14 · SRS §2.3 · `unit-of-work.md` §6.3.7 row 11 · `component-dependency.md` §6.1 |
| 41 | Is a response-size limit, a timeout or a retry relevant to the letter path? | **No approved source states one, and none is invented.** The render is in-process, so **no network timeout applies to it**; RESILIENCY-10's explicit-timeout obligation binds at U-1's pool, where the pool size, statement timeout and connection ceiling are open. **No document-size limit is defined** | RESILIENCY-10 · `nfr-design-patterns.md` §2 · `nfr-requirements.md` §2, §3 |

### 3.6 Monitoring Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 42 | Does this unit log? | **No — the sink is U-1's.** SECURITY-03's centralized log service and SECURITY-14's append-only retention are U-1's boundary. **No log line is invented at this unit**, and the letter's personal data is never written to one | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-design/logical-components.md` §3 |
| 43 | Does it emit metrics or traces? | **No.** RESILIENCY-05's metrics and dashboard are project-level with no unit-specific surface, and **distributed tracing is N/A — the architecture is not multi-service** | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 · `nfr-design-patterns.md` §5 |
| 44 | Does it expose a health probe? | **No.** RESILIENCY-06's shallow and deep probes are U-1's. The renderer is in-process and exposes no probe of its own, and **no health-endpoint path is fixed by any approved source** | RESILIENCY-06 · `nfr-design/logical-components.md` §3 · `u-1-…-nfr-design/logical-components.md` §1 |
| 45 | Is there an alarm at this unit? | **No.** RESILIENCY-07 is **Applicable at project level** with no unit-specific surface, and **no alarm channel or threshold is fixed by any approved source** | RESILIENCY-07 · `nfr-requirements.md` §11.2 · `aidlc-state.md` RESILIENCY-07 |
| 46 | Is a metrics or observability platform configured? | **The obligation is fixed; the platform is not.** RESILIENCY-05 requires **metrics, structured logs and a dashboard definition** for the three Compose services. **No approved source names an observability platform, a dashboard tool or a metric**, and none is invented | RESILIENCY-05 · `nfr-design/logical-components.md` §3, §4 |
| 47 | Is there a resiliency assessment tool? | **Not configured, and recorded as a future improvement.** RESILIENCY-07's verification allows *"resiliency assessment tooling is configured **or documented as a future improvement**"*. No approved source names one; the local Compose topology has no cloud-native equivalent | RESILIENCY-07 · D-P1-31, D-P1-32 |

### 3.7 Shared Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 48 | Does this unit use shared infrastructure? | **Yes — and it contributes none.** It runs inside the `api` container, compiled into the same image, and reaches the store only through U-1's repositories | D-P1-31 · `component-dependency.md` §2, §10 · `unit-of-work.md` §5.5 |
| 49 | Is a shared-infrastructure artefact required? | **The topology, the network, the volume, the pipeline and the resource-isolation position are shared by all nine units and are written once, in a single `shared-infrastructure.md` — which is not this unit's artefact to generate** | `infrastructure-design.md` Step 6 · D-P1-31 |
| 50 | Is there multi-tenancy? | **No.** The system serves **one company** — Acme Textiles. There is no tenant concept, no tenant identifier and no per-tenant isolation | `brd.md` · `prd.md` §3 · SRS §3 |
| 51 | What is the resource-isolation strategy? | **Container boundaries, not per-unit quotas.** A unit is an **ownership boundary, not a runtime boundary** — U-2 and U-7 both live in `api/`'s `domain/`, and U-4…U-7 all run in the same `api` process. **No per-unit resource quota, cgroup or namespace is specified by any approved source**, and none is invented | `unit-of-work.md` §5.5 · `component-dependency.md` §2 · D-P1-31 |
| 52 | Is there a CI/CD pipeline? | **Yes — GitHub Actions, validation only.** It runs on pushes and pull requests and performs **install dependencies → lint checks → automated tests → build the API and Web applications**. It **does** run the Playwright `e2e/` suite, with the workflow providing the required test database and application environment. **No automatic production deployment, no deployment credentials, no production infrastructure** | D-P1-28 · D-P1-30 · SRS §7.1 · `aidlc-state.md` Open Item 10 |
| 53 | Does the pipeline need a database service? | **Yes — because D-P1-30 says the Playwright suite runs in CI, and the workflow must provide the test database and the application environment.** That is a **CI service container**, not a fourth application container; the three-container topology is unchanged | D-P1-30 · D-P1-31 |
| 54 | Does the pipeline exercise this unit? | **Yes — twice over.** Its unit tests run in the pipeline's install → lint → test → build sequence, **with no database and no network**, and the letter path is reachable by the Playwright suite against the running stack | D-P1-28 · D-P1-30 · NFR-15 · `component-dependency.md` §11 constraint 7 |
| 55 | Is a dependency scanner or SBOM tool configured in the pipeline? | **The obligation is fixed; the tool is not.** SECURITY-10 requires **a dependency vulnerability scanner** and **an SBOM for production deployments**. **No approved source names either**, and the SBOM clause's *"for production deployments"* has no production deployment here. **The rendering library is the dependency that makes this obligation concrete at this unit — and the library itself is not named** | SECURITY-10 · NFR-22 · `nfr-requirements.md` §5.5, §10 · `aidlc-state.md` Open Item 28 item 4 |
| 56 | Does the pipeline deploy? | **No.** D-P1-28 fixes the pipeline as **limited to validation of the project code**. There is no deployment step, no environment secret and no production infrastructure | D-P1-28 · D-P1-25, D-P1-31 |
| 57 | Is a secrets manager used? | **Not named, and not applicable at this unit.** SECURITY-12 requires the discipline — credentials come from **local environment configuration**, never committed — and **no secrets-manager product is named by any approved source**. The unit handles no credential | SECURITY-12 · D-P1-19 · NFR-05 · `nfr-design/logical-components.md` §3 |

### 3.8 The question this stage did not ask, and why

**No clarification file was created.** The user's authorization says *"Ask me only when an unresolved decision is essential to complete the Infrastructure Design."* Every unresolved item above is an **open parameter whose obligation is already fixed by an approved source** — the obligation binds, the value does not. **None blocks the design**: each can be recorded as an open parameter and carried forward, which is exactly what the authorization's second instruction requires. Asking for a rendering library, a template layout, a default locale and a set of container values the sources do not fix would be inventing a decision surface the user did not ask for.

**The eight resiliency decision points were not re-asked.** Q26–Q33 are **closed at Requirements Analysis** as D-P1-26 … D-P1-34. This stage references them; it does not reopen them.

**The four approved-source contradictions were not resolved.** Open Item 27 items 1, 2, 3 and 4 are carried forward unchanged. None of them is an infrastructure question — they are entitlement, error-mapping, read-contract and call-contract questions, and this stage resolves none of them.

| Not re-asked here | Position |
|---|---|
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| **Open Item 27 items 1, 2, 3 and 4** | **Carried forward unchanged, and not resolved here.** None is an infrastructure question |

---

## 4. Artefacts generated

| Artefact | Path |
|----------|------|
| The unit's infrastructure design | `aidlc-docs/construction/u-7-letters/infrastructure-design/infrastructure-design.md` |
| The unit's deployment architecture | `aidlc-docs/construction/u-7-letters/infrastructure-design/deployment-architecture.md` |
| The shared infrastructure | `aidlc-docs/construction/shared-infrastructure.md` — **one document for all nine units, written once; not generated by this unit** |

---

**End of `u-7-letters-infrastructure-design-plan.md`.**
