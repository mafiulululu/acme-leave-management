# Infrastructure Design Plan — U-8 Web

**Stage:** Construction — Infrastructure Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/infrastructure-design.md`
**Authorized by:** the user's Infrastructure Design authorization of 2026-12-15 — *"Proceed with Construction — Infrastructure Design for the project"*.
**Unit slug:** `u-8-web` — a **directory-placement choice only**, identical to the one the three previous plans used.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The five `web/` components — **the only unit with UI, and the only unit that owns a container.** It holds no leave logic of its own: no working-day count, no balance projection, no team widening, no decision |
| **Owns** | **W-1** Auth screens · **W-2** Employee shell · **W-3** Manager shell · **W-4** HR shell · **W-5** Shared UI |
| **Services** | *(none)* — `web/` has no service layer; it calls the API over HTTP |
| **Transactions** | *(none)* |
| **Depends on** | **The API's HTTP contract — not on a unit.** Under **D-UG-01** the initial shared OpenAPI document is authored by **U-3**; U-4, U-5, U-6 and U-7 add their own endpoint contracts; **U-8 consumes it**. Transitively, the API's units — U-1 … U-7 — as a published contract |
| **Gate F baseline** | 1 story · 4 acceptance criteria · 4 numbered checkpoints — `unit-of-work-story-map.md` §2, U-8 (E-06-S9) |
| **Unit boundary conditions** | 10 — `unit-of-work.md` §6.3.8 |
| **The logical components this unit maps** | **One — and it is a code-level boundary rather than infrastructure.** The **`useApiMutation` hook**, W-5's only write path, alongside the two sibling method shapes that make the client's boundary explicit: `apiClient.request<T>(path, options?)` — **the single way out** · `useApiQuery<T>(path, deps)` — **the only read path** · `useApiMutation<TInput, TOutput>(path, method: 'POST')` — **the only write path, typed `'POST'` because every mutating endpoint in the SRS is a `POST`** — sign in, sign out, preview, submit, cancel, approve, reject — **and there is no `PUT`, `PATCH` or `DELETE` on the approved surface**. `u-8-…-nfr-design/logical-components.md` §1 |

**Step 1 sources read.** `aidlc-docs/construction/u-8-web/nfr-design/logical-components.md` and `nfr-design-patterns.md` (in full) · `aidlc-docs/construction/u-8-web/nfr-requirements/nfr-requirements.md` and `tech-stack-decisions.md` · `aidlc-docs/construction/u-8-web/functional-design/business-logic-model.md`, `business-rules.md`, `domain-entities.md`, `frontend-components.md` · `aidlc-docs/inception/requirements/srs.md` §1.1–§1.4, §2.2, §7.1–§7.4 · `aidlc-docs/inception/application-design/component-dependency.md` §10, §11 · `aidlc-docs/inception/application-design/unit-of-work.md` §3.8, §5.3, §5.5, §6.3.8 · `aidlc-docs/inception/application-design/unit-of-work-dependency.md` §2, §3.3 · `aidlc-docs/inception/plans/execution-plan.md` Infrastructure Design rationale · `aidlc-docs/aidlc-state.md` SECURITY-01…15, RESILIENCY-01…15, the Rollback Procedure, the Incident Response and COE Process, Open Items 25–29 and the eight closed resiliency decision points · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/security/baseline/security-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/resiliency/baseline/resiliency-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/testing/property-based/property-based-testing.md`.

**The execution-plan rationale this stage is executing.** `execution-plan.md` records Infrastructure Design as **EXECUTE** — *"Per-unit, and there is real infrastructure to design even though it is a local Compose topology: the three-container Compose file, the migration strategy, the PostgreSQL volume and backup/restore design (RESILIENCY-12, RESILIENCY-13), the narrow port exposure (SECURITY-07), the health checks (RESILIENCY-06), and the CI/CD validation pipeline (D-P1-28, D-P1-30). It is not skipped, because the alternative would be to leave the container topology, the persistence model and the pipeline implicit."*

**The one scoping question the authorization raised, and how it was answered.** The authorization says *"for the project"*, not *"for all nine units"*. `core-workflow.md` marks Infrastructure Design **CONDITIONAL, per-unit** and `depth-levels.md` requires all of a stage's artefacts when it executes. **All nine units were executed in one continuous execution**, each plan recording `- [x] **Steps 7–9** — held at the nine-unit boundary`. **Surfaced so the user can correct it.** It is a scope reading, not an approved fact.

---

## 2. Steps

- [x] **Step 1** — Analyze the Functional Design and NFR Design artefacts; identify the logical components needing infrastructure
- [x] **Step 2** — Create this plan
- [x] **Step 3** — Generate context-appropriate questions (§3), evaluating **all seven MANDATORY categories**
- [x] **Step 4** — Store this plan
- [x] **Step 5** — Collect and analyze answers (§3 — every answer is read from an approved source, or is recorded as an open parameter with no approved value)
- [x] **Step 6** — Generate the two mandatory artefacts (§4). **The `shared-infrastructure.md` artefact is written once for all nine units, not by this unit**
- [x] **Steps 7–9** — completion message, explicit approval, audit/state recording. **Completed 2026-12-16.** The single completion report was issued once, after U-9; the user explicitly approved Infrastructure Design Gate Step 8 — Option 1, Continue to Next Stage — on 2026-12-16 (`audit.md` Entry 87); the approval is recorded in `aidlc-docs/audit.md` and `aidlc-docs/aidlc-state.md`.

---

## 3. Questions and answers

**Every category is evaluated. None is skipped.** Each answer is read from an approved source, or records the reason the unit has no surface of its own, or records an open parameter with the reason no approved source fixes it. **No infrastructure choice, configuration value, product name, version or numeric target is invented.**

### 3.1 Deployment Environment

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 1 | What is the deployment target? | **Docker Compose, for the local demo environment only.** The frontend, backend API and PostgreSQL each run in a **separate container**, orchestrated by Docker Compose. **Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope.** No production deployment commitment is introduced. **U-8 is the `web` container itself** — the only unit that owns a container | D-P1-31 · D-P1-01 · SRS §1.1, §7.1 · `unit-of-work.md` §5.1 |
| 2 | Is any cloud provider selected? | **No — and none may be selected.** The workflow's Step 2 says *"Focus on mapping to actual services (AWS, Azure, GCP, on-premise)"*, and **no approved source names a cloud provider**. The environment is a developer machine running Compose | D-P1-31 · D-P1-32 · RESILIENCY-08 · `aidlc-state.md` RESILIENCY-08 |
| 3 | Is there a regional or multi-zone topology? | **N/A.** RESILIENCY-08 is **N/A project-wide** — no cloud region, cluster or production environment exists | RESILIENCY-08 · D-P1-32 · D-P1-25, D-P1-26, D-P1-31 |
| 4 | How many environments exist? | **One — the local demo environment.** No staging, no production, no preview environment is named by any approved source. D-P1-28's pipeline is **validation only** and deploys nowhere | D-P1-31 · D-P1-28 · D-P1-25 |
| 5 | Does this unit add an environment of its own? | **No.** It is one of the three containers the project already fixes. `e2e/` is **not** a container, and this unit introduces no fourth | D-P1-01, D-P1-31 · `component-dependency.md` §10, §11 constraint 9 |
| 6 | Is the start command fixed? | **Yes — `docker compose up`, and the Dockerfile and compose file must build.** One command starts the whole stack, and `web` is started by it | NFR-04 · SRS §7.1 · mentor Build line 4 |
| 7 | What is the environment-configuration discipline? | **`.env.example` is committed with every setting; `.env`, a password, a key or a token are never committed — old commits are scanned too.** The `web` container holds **no database credential** to configure in the first place | NFR-05 · D-P1-19 · SECURITY-12 · SRS §1.4, §7.1 · `unit-of-work.md` §6.3.8 row 5 |

### 3.2 Compute Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 8 | How many containers, and what runs in each? | **Exactly three — `web`, `api` and PostgreSQL — and no fourth.** The `web` container runs the Next.js application — **W-1 … W-5, this unit's whole component set** — and holds no leave logic of its own. **`e2e/` is not a container** | D-P1-31 · D-P1-01 · `component-dependency.md` §10, §11 constraint 9 · `unit-of-work.md` §3.8 |
| 9 | How many instances of each service run? | **One of each.** D-P1-31 fixes the multi-container style and records that there is one instance of each service. No replica count, no horizontal scale-out | D-P1-31 · RESILIENCY-09 |
| 10 | Is auto-scaling configured? | **No — and its absence is a recorded position, not a gap.** RESILIENCY-09's practical expression is container resource limits and documented upstream limits. **No auto-scaling is configured, because there is no cluster and one instance of each service** | RESILIENCY-09 · D-P1-31 · `aidlc-state.md` RESILIENCY-09 |
| 11 | Are container resource limits fixed? | **The obligation is fixed; the values are not.** RESILIENCY-09's practical expression is a CPU and memory ceiling per container. **No approved source fixes a CPU or memory value**, so the `web` container's limits are an **open parameter**. No value is invented | RESILIENCY-09 · `nfr-requirements.md` §2, §10 |
| 12 | Is there a sizing or capacity target? | **No.** D-P1-23 records that **no performance target is defined** — no response-time, page-load, throughput or concurrent-user target. The scope is roughly 120 employees and 8 managers, which is a **scope statement, not a capacity target**. **No client bundle budget, no render budget and no concurrent-user target exists** | D-P1-23 · `requirements.md` §6 · `aidlc-state.md` Open Item 8, Open Item 28 item 12 |
| 13 | Is a base image or runtime version pinned? | **The obligation is fixed; the tag is not.** SECURITY-09 requires current, supported runtime and framework versions, and SECURITY-10 requires **pinned tool versions and verified base images — no `latest` tags in production Dockerfiles or CI configurations**. **No approved source names a base image or a version**, so the image and its tag are an **open parameter** | SECURITY-09, SECURITY-10 · D-P1-01 · `nfr-requirements.md` §5.6, §10 |
| 14 | Is a container registry used? | **No.** D-P1-31 places **container registries out of scope**. The `web` image is built locally by Compose from the project's own Dockerfile | D-P1-31 |
| 15 | Does this unit add a process, worker or thread? | **No.** No approved source specifies a worker, a thread pool or a background process anywhere in the system. `web/` holds no service layer, no repository and no transaction | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §1, §3 · `tech-stack-decisions.md` §1 |

### 3.3 Storage Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 16 | Does this unit persist anything? | **No.** `web/` holds no state of its own — **no client cache of a business figure, no computed balance, no derived team**. It holds only what the approved method shapes imply: a `QueryResult<T>` for a read, a `MutationResult<TInput, TOutput>` for a write, and the form's own input values. **The six repositories and the connection pool are U-1's** | `component-methods.md` §17 · `unit-of-work.md` §6.3.8 row 1 · `nfr-design/logical-components.md` §2 |
| 17 | Does the `web` container hold a database credential? | **No — and it may not.** No connection string, driver or credential appears anywhere under `web/`, so there are none to leak. **The `api` container is the only one that opens a database connection** | D-3 · SECURITY-07 · `component-dependency.md` §11 constraints 3, 4 · `unit-of-work.md` §6.3.8 row 5 · `nfr-requirements.md` §5.4 |
| 18 | Which database does this unit reach? | **None.** `web/` reaches `api` over HTTP only, on the internal service name over the Compose network. PostgreSQL is the API's store, reached through the Node.js ORM layer of the NestJS API in `api/` | D-3 · `component-dependency.md` §6.1, §10 · `tech-stack-decisions.md` §1 · SRS §1.1 |
| 19 | Is a volume, backup or restore relevant here? | **No.** RESILIENCY-12 and RESILIENCY-13 bind at U-1's store. This unit holds no data of its own | RESILIENCY-12, RESILIENCY-13 · `nfr-design/logical-components.md` §3 |
| 20 | Is encryption at rest or in transit relevant here? | **No — the unit stores nothing.** SECURITY-01's storage and TLS obligations bind at the store, which is U-1's. The browser-to-`web` path's transport is a **deployment value with no approved value** | SECURITY-01 · SRS §1.4 · `nfr-design/nfr-design-patterns.md` §5 |
| 21 | Is any object storage, file store or document store provisioned here? | **No.** D-P1-15 fixes that **no PDF is stored**; the letter is the response body of the request that asked for it, and the web part treats it as a download, not as a stored artefact | D-P1-15 · SRS §2.3 · `nfr-design/logical-components.md` §3 |
| 22 | Is a cache provisioned? | **No — at every layer.** No approved source specifies a client cache, a service worker, a CDN or an HTTP cache directive. **`web/` holds no cache of a business figure**, and that absence is what makes the single-place 401 routing the unit's only owned failure path | SECURITY-02 · `unit-of-work.md` §6.3.8 row 1 · `nfr-requirements.md` §3, §4, §11.2 |
| 23 | Is a session store, token denylist or refresh-token mechanism provisioned? | **No.** No approved source specifies one, and the credential lives in an `HttpOnly` cookie the script cannot read. `POST /api/auth/logout` clears the browser's cookie and **revokes nothing** — no session table, no denylist, no new persistence | SRS §2.2 notes · `component-dependency.md` §11 constraint 12 · `nfr-design/logical-components.md` §3 |

### 3.4 Messaging Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 24 | Is a message broker, queue or event bus provisioned? | **No.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system, and the client has nothing to enqueue. The system is **synchronous request-response end to end** | SRS §2.1–§2.5 · `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §3 |
| 25 | Is there an event stream, webhook or server-initiated push? | **No.** **The API never calls `web/`** — no callback, no webhook, no server-initiated push | `component-dependency.md` §6.1, §10, §11 · `nfr-design/nfr-design-patterns.md` §6 |
| 26 | Is there a background worker or scheduled job? | **No.** No approved source specifies one. `web/` holds no service layer and schedules nothing | SRS §2.1–§2.5 · `tech-stack-decisions.md` §1 |
| 27 | Is there a dead-letter queue or retry queue? | **No — there is no queue to dead-letter into.** No client retry, backoff or reconnection policy is specified by any approved source; D-P1-34 fixes the **scenarios**, not the mechanism | D-P1-34 · RESILIENCY-10 · `nfr-design/nfr-design-patterns.md` §2 |
| 28 | Does the client hold a circuit breaker or a bulkhead? | **No.** RESILIENCY-10's circuit-breaker clause is a SHOULD and `web/`'s only external dependency is the API over HTTP. `web/` has **no pool of any kind**, so there is no bulkhead to isolate; the connection pool is the API's and is U-1's | RESILIENCY-10 · `nfr-design/logical-components.md` §3 · `nfr-requirements.md` §7 |

### 3.5 Networking Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 29 | What is the network topology? | **One Docker Compose network.** `web` reaches `api` **by service name** over that network; the `api` container reaches PostgreSQL the same way. No approved source names the network or fixes a subnet | SRS §1.1 · D-P1-31 · `component-dependency.md` §6.1, §10 |
| 30 | Which ports are published? | **`web`'s port for the local demo, and `api`'s port for `web/` and for `e2e/`.** The **PostgreSQL port is published only if the local demo needs it — never open to `0.0.0.0/0`**. **The published `web` port number is an open parameter** — no approved source fixes it | SRS §1.1 · SECURITY-07 · D-P1-31 · `component-dependency.md` §10, §11 constraint 5 · `aidlc-state.md` Open Item 29 |
| 31 | Is any inbound rule open to `0.0.0.0/0`? | **No, on the database.** SECURITY-07 requires deny-by-default and forbids an inbound `0.0.0.0/0` rule except for public-facing load balancers on 80/443 — and **no load balancer exists**, so that exception has no surface here | SECURITY-07 · `component-dependency.md` §11 constraint 5 · `aidlc-state.md` SECURITY-02 |
| 32 | Is a load balancer, API gateway or CDN introduced? | **No — and SECURITY-02 is N/A project-wide.** No load balancer, API gateway or CDN exists in this project, so the access-logging obligation on network intermediaries has no surface | SECURITY-02 · `aidlc-state.md` SECURITY-02 · `nfr-design/logical-components.md` §3 |
| 33 | Is there a firewall, security group or network ACL? | **No cloud firewall exists, and none is invented.** SECURITY-07's verification items name security groups, network ACLs, route tables, private subnets and NAT gateways — **all cloud constructs, and there is no cloud**. The equivalent posture is the Compose port-exposure discipline above: only the ports the demo needs are published, and the database is never published to `0.0.0.0/0` | SECURITY-07 · D-P1-31, D-P1-32 · `component-dependency.md` §10 |
| 34 | Is TLS terminated anywhere? | **No termination point exists.** There is no load balancer and no gateway to terminate TLS at. SECURITY-01's TLS obligation applies to the **database connection**, which is U-1's; the browser-to-`web` path's transport is a **deployment value with no approved value** | SECURITY-01 · SECURITY-02 · SRS §1.4 · `nfr-design/nfr-design-patterns.md` §5 |
| 35 | What is the CORS posture? | **Closed — the web container's origin only, never `SameSite=None`, never `*` on an authenticated endpoint.** The policy is fixed; **the literal origin is a deployment value with no approved value** | SECURITY-08 · `component-dependency.md` §11 constraint 6 · `nfr-design/nfr-design-patterns.md` §5 · `aidlc-state.md` Open Item 29 |
| 36 | How does the credential cross the network? | **In an `HttpOnly` cookie the browser attaches on a same-origin request.** No code under `web/` reads `document.cookie` or `localStorage` for the credential, and **no `Authorization` header is assembled anywhere in `web/`** — `RequestOptions` has no such option | `component-methods.md` §17 · `unit-of-work.md` §6.3.8 row 4 · `u-8-…-functional-design/domain-entities.md` §2 · `nfr-requirements.md` §5.2 |
| 37 | What HTTP security headers does this unit carry? | **SECURITY-04's six obligations, in full — the HTML-serving endpoints are `web/`'s.** `Content-Security-Policy` with at minimum `default-src 'self'` · `Strict-Transport-Security: max-age=31536000; includeSubDomains` · `X-Content-Type-Options: nosniff` · `X-Frame-Options: DENY` or `SAMEORIGIN` · `Referrer-Policy: strict-origin-when-cross-origin` · **no `unsafe-inline` or `unsafe-eval` without a documented justification**. **The approved SRS carries no header statement**, so these are the rule's own verification criteria — **no value is invented beyond what the rule itself states** | SECURITY-04 · `aidlc-state.md` SECURITY-04 · `nfr-requirements.md` §5.1, §11.1 |
| 38 | Is there a client request timeout? | **The obligation is fixed; no value exists.** RESILIENCY-10 requires explicit timeouts — no unbounded waits — on the unit's external calls, and `web/`'s external call is the HTTP call to the API. **No approved source fixes a client request timeout**, and none is invented | RESILIENCY-10 · `nfr-requirements.md` §7, §10 · `aidlc-state.md` Open Item 29 |
| 39 | Is there a rate limiter at the network edge? | **No edge exists.** The rate limit is **application-level, on the sign-in endpoint**, and it is U-3's. **No approved source fixes a rate, a window or a threshold** | SECURITY-11 · SRS §2.1 · `nfr-design/nfr-design-patterns.md` §5 |

### 3.6 Monitoring Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 40 | What is the logging infrastructure? | **None at this unit — the sink is U-1's.** SECURITY-03's centralized log service and SECURITY-14's append-only or tamper-evident retention are U-1's boundary, and NFR-09 binds project-wide. **No client log sink, no beacon and no error-reporting service is specified by any approved source**, and none is invented | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-requirements.md` §11.1 |
| 41 | Is a metrics platform configured? | **The obligation is fixed; the platform is not.** RESILIENCY-05 requires **metrics, structured logs and a dashboard definition** for the three Compose services. **No approved source names an observability platform, a dashboard tool or a metric**, and none is invented here | RESILIENCY-05 · `nfr-design/nfr-design-patterns.md` §6 |
| 42 | Is distributed tracing configured? | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded **N/A — the architecture is not multi-service**. The correlation ID is the substitute, and it is a log field, not a trace | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 · `nfr-design/nfr-design-patterns.md` §5 |
| 43 | What are the health checks? | **None of this unit's own.** RESILIENCY-06's shallow and deep probes bind at the `api/` process and PostgreSQL. **Load-balancer integration is N/A** (no load balancer) and **synthetic monitoring is N/A** (no public-facing endpoint). **No health-endpoint path is fixed by any approved source**, and none is invented for `web/` | RESILIENCY-06 · SECURITY-02 · D-P1-31 · `nfr-design/logical-components.md` §3 |
| 44 | Are resiliency alarms configured? | **The obligation is fixed; the channel is not.** RESILIENCY-07 requires alarms for **database backup failure and error-rate degradation**, and is **Applicable at project level** with no unit-specific surface. **No alarm channel or threshold is fixed by any approved source** | RESILIENCY-07 · `nfr-requirements.md` §11.2 · `aidlc-state.md` RESILIENCY-07 |
| 45 | Is there a resiliency assessment tool? | **Not configured, and recorded as a future improvement.** RESILIENCY-07's verification allows *"resiliency assessment tooling is configured **or documented as a future improvement**"*. No approved source names one; the local Compose topology has no cloud-native equivalent | RESILIENCY-07 · D-P1-31, D-P1-32 |
| 46 | What does this unit emit for observability? | **The `data-testid` attributes U-9's browser-level checkpoints depend on.** Four rules are fixed by `code-generation.md`: `data-testid` on interactive elements — buttons, inputs, links, forms; naming `{component}-{element-role}`; **no dynamic or auto-generated ids** that change between renders; and **values stable across code changes**, changed only when the element's purpose changes. **The naming rule is fixed; the individual strings are a Code Generation detail** | `code-generation.md` Automation Friendly Code Rules · `unit-of-work.md` §3.8, §6.3.8 row 9 · `nfr-requirements.md` §8, §10 |

### 3.7 Shared Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 47 | Is there shared infrastructure across units? | **Yes — and this unit is one of the three containers all nine units run inside.** The connection pool, migration runner, health probe and log sink are **U-1's components inside the `api` container**; `web` is its own container and reaches `api` over HTTP only, by service name on the Compose network | D-P1-31 · `component-dependency.md` §10 · `nfr-design/logical-components.md` §1 |
| 48 | Is a `shared-infrastructure.md` artefact required? | **Yes — and it is written once, not by this unit.** The workflow's Step 6 says *"If shared infrastructure: Create `aidlc-docs/construction/shared-infrastructure.md`"*. The topology, the network, the volume, the pipeline and the resource-isolation position are shared by all nine units and are written once there rather than nine times | `infrastructure-design.md` Step 6 · D-P1-31 |
| 49 | Is there multi-tenancy? | **No.** The system serves **one company** — Acme Textiles. There is no tenant concept, no tenant identifier and no per-tenant isolation. Multi-tenancy is a **shared-infrastructure strategy the workflow asks about, and this project has none** | `brd.md` · `prd.md` §3 · SRS §3 |
| 50 | What is the resource-isolation strategy? | **Container boundaries, not per-unit quotas.** A unit is an **ownership boundary, not a runtime boundary** — U-2 and U-7 both live in `api/`'s `domain/`, and U-4, U-5, U-6 and U-7 all run in the same `api` process. **No per-unit resource quota, cgroup or namespace is specified by any approved source**, and none is invented | `unit-of-work.md` §5.5 · `component-dependency.md` §2 · D-P1-31 |
| 51 | Is there a CI/CD pipeline? | **Yes — GitHub Actions, validation only.** It runs on pushes and pull requests and performs **install dependencies → lint checks → automated tests → build the API and Web applications**. It **does** run the Playwright `e2e/` suite, with the workflow providing the required test database and application environment. **No automatic production deployment, no deployment credentials, no production infrastructure** | D-P1-28 · D-P1-30 · SRS §7.1 · `aidlc-state.md` Open Item 10 |
| 52 | Does the pipeline need a database service? | **Yes — because D-P1-30 says the Playwright suite runs in CI, and the workflow must provide the test database and the application environment.** That is a **CI service container**, not a fourth application container; the three-container topology is unchanged | D-P1-30 · D-P1-31 |
| 53 | Does this unit's code run in the pipeline? | **Yes — the `web` build and the web 65% coverage threshold bind here.** The coverage report is written for each part, and before hand-in every test passes and the linter reports no errors | NFR-17 · SRS §7.2 · mentor Test rule 8 · `nfr-requirements.md` §8 |
| 54 | Is a dependency scanner or SBOM tool configured in the pipeline? | **The obligation is fixed; the tool is not.** SECURITY-10 requires **a dependency vulnerability scanner** and **an SBOM for production deployments**. **No approved source names either**, and the SBOM clause's *"for production deployments"* has no production deployment here | SECURITY-10 · NFR-22 · `nfr-requirements.md` §5.6, §10 |
| 55 | Does the pipeline deploy? | **No.** D-P1-28 fixes the pipeline as **limited to validation of the project code**. There is no deployment step, no environment secret and no production infrastructure | D-P1-28 · D-P1-25, D-P1-31 |
| 56 | Is a secrets manager used? | **Not named.** SECURITY-12 requires the discipline — credentials come from **local environment configuration**, never committed — and **no secrets-manager product is named by any approved source**. This unit holds no credential to manage: the `web` container holds no database credential and never handles one | SECURITY-12 · D-P1-19 · NFR-05 · `nfr-design/logical-components.md` §3 |
| 57 | Is change management in scope? | **Exempt — N/A.** D-P1-27 records no CAB, no change gate and no change-management documentation; the rationale is documented. This stage creates none | D-P1-27 · RESILIENCY-03 · `aidlc-state.md` Open Item 6 |
| 58 | Is production readiness claimed? | **No.** D-P1-25 records that completion is an acceptance state, not an operational state. **This stage claims nothing about it** | D-P1-25 · SRS §7.4 |

### 3.8 The question this stage did not ask, and why

**No clarification file was created.** The user's authorization says *"Ask me only when an unresolved decision is essential to complete the Infrastructure Design."* Every unresolved item above is an **open parameter whose obligation is already fixed by an approved source** — the obligation binds, the value does not. **None blocks the design**: each can be recorded as an open parameter and carried forward, which is exactly what the authorization's second instruction requires. Asking for values the sources do not fix would be inventing a decision surface the user did not ask for.

**The eight resiliency decision points were not re-asked.** Q26–Q33 are **closed at Requirements Analysis** as D-P1-26 … D-P1-34. This stage references them; it does not reopen them.

**The PBT framework selection was not re-decided.** **Infrastructure Design is not a PBT stage** — `property-based-testing.md`'s enforcement table binds PBT at Functional Design, NFR Requirements, Code Generation and Build and Test. PBT-09's `fast-check` selection is **referenced, not re-decided**.

---

## 4. Artefacts generated

| Artefact | Path |
|----------|------|
| The unit's infrastructure design | `aidlc-docs/construction/u-8-web/infrastructure-design/infrastructure-design.md` |
| The unit's deployment architecture | `aidlc-docs/construction/u-8-web/infrastructure-design/deployment-architecture.md` |
| The shared infrastructure | `aidlc-docs/construction/shared-infrastructure.md` — **one document for all nine units**, because the topology is shared. **Written once; this unit does not write it** |

---

**End of `u-8-web-infrastructure-design-plan.md`.**
