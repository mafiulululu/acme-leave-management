# Infrastructure Design Plan — U-4 Employee Leave

**Stage:** Construction — Infrastructure Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/infrastructure-design.md`
**Authorized by:** the user's Infrastructure Design authorization of 2026-12-15 — *"Proceed with Construction — Infrastructure Design for the project"*.
**Unit slug:** `u-4-employee-leave` — a **directory-placement choice only**, identical to the one the three previous plans used.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The employee's own leave surface — their requests **and** their balances — including the two transactions that write a request |
| **Owns** | **C-4** Leave Requests (employee) · **C-5** Balances (employee) |
| **Services** | **S-3** `EmployeeRequestsService` · **S-4** `EmployeeBalancesService` |
| **Transactions** | **T-1** Submission · **T-3** Cancellation |
| **Depends on** | U-1, U-2, U-3 |
| **Gate F baseline** | 23 stories · 106 acceptance criteria · 106 numbered checkpoints — **the largest in the project** — `unit-of-work-story-map.md` §2, U-4 |
| **Unit boundary conditions** | 14 — `unit-of-work.md` §6.3.4 |
| **The logical components this unit maps** | **One** — the **validation pipe**, the boundary component that validates every request body before it reaches a rule or a repository, and that owns the **422 contract** — `u-4-…-nfr-design/logical-components.md` §1 |

**Step 1 sources read.** `aidlc-docs/construction/u-4-employee-leave/nfr-design/logical-components.md` and `nfr-design-patterns.md` (in full) · `aidlc-docs/construction/u-4-employee-leave/nfr-requirements/nfr-requirements.md` and `tech-stack-decisions.md` · `aidlc-docs/construction/u-4-employee-leave/functional-design/business-logic-model.md`, `business-rules.md`, `domain-entities.md` · `aidlc-docs/inception/requirements/srs.md` §1.1–§1.4, §7.1–§7.4 · `aidlc-docs/inception/application-design/component-dependency.md` §10, §11 · `aidlc-docs/inception/application-design/unit-of-work.md` §3.4, §5.3, §5.5, §6.3.4 · `aidlc-docs/inception/plans/execution-plan.md` Infrastructure Design rationale · `aidlc-docs/aidlc-state.md` SECURITY-01…15, RESILIENCY-01…15, the Rollback Procedure, the Incident Response and COE Process, and Open Items 25–29 · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/security/baseline/security-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/resiliency/baseline/resiliency-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/testing/property-based/property-based-testing.md`.

**The execution-plan rationale this stage is executing.** `execution-plan.md` records Infrastructure Design as **EXECUTE** — *"Per-unit, and there is real infrastructure to design even though it is a local Compose topology: the three-container Compose file, the migration strategy, the PostgreSQL volume and backup/restore design (RESILIENCY-12, RESILIENCY-13), the narrow port exposure (SECURITY-07), the health checks (RESILIENCY-06), and the CI/CD validation pipeline (D-P1-28, D-P1-30). It is not skipped, because the alternative would be to leave the container topology, the persistence model and the pipeline implicit."* At this unit the stage's own deliverable is the **boundary component's infrastructure position** — where the validation pipe runs, what it answers, and which of its two numeric obligations remain open.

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

**Every category is evaluated. None is skipped.** Each answer is read from an approved source or records the reason the unit has no surface of its own. **No infrastructure choice, configuration value, product name, version or numeric target is invented.**

### 3.1 Deployment Environment

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 1 | What is the deployment target? | **Docker Compose, local demo only.** Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope. **This unit is deployed as part of the `api` container** — C-4, C-5, S-3 and S-4 are `api/` components, compiled into the same image | D-P1-31 · D-P1-01 · SRS §1.1, §7.1 · `component-dependency.md` §10 · `unit-of-work.md` §5.3 |
| 2 | Is any cloud provider selected? | **No, and none may be.** The workflow's Step 2 asks the stage to map logical components to actual services — a cloud provider, or on-premise — and **no approved source names a cloud provider**. The environment is a developer machine running Compose | D-P1-31 · D-P1-32 · `infrastructure-design.md` Step 2 |
| 3 | Is there a regional topology? | **N/A project-wide** — RESILIENCY-08, no cloud region, cluster or production environment exists | RESILIENCY-08 · D-P1-32 · `aidlc-state.md` RESILIENCY-08 |
| 4 | Does this unit add an environment? | **No.** One environment exists — the local demo environment. No staging, no production, no preview environment is named by any approved source. D-P1-28's pipeline is **validation only** and deploys nowhere | D-P1-31 · D-P1-28 · D-P1-25 |
| 5 | Is the start command fixed? | **Yes — `docker compose up`, and the Dockerfile and compose file must build.** The unit adds no start command, no entrypoint and no compose service of its own | NFR-04 · SRS §7.1 · mentor Build line 4 |
| 6 | Does the unit read environment configuration? | **No.** The unit handles no credential, no key and no token. The `.env.example`-committed / `.env`-never-committed discipline binds at U-1 and U-3 | SECURITY-12 · D-P1-19 · NFR-05 · `nfr-requirements.md` §11.1 |

### 3.2 Compute Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 7 | Does this unit add a container? | **No — and no fourth container may be introduced.** The unit is in-process inside `api`. **`e2e/` is not a container** | D-P1-31 · `component-dependency.md` §10, §11 constraint 9 |
| 8 | How many instances of the `api` container run? | **One.** D-P1-31 fixes one instance of each Compose service. No replica count and no horizontal scale-out is specified by any approved source | D-P1-31 · RESILIENCY-09 |
| 9 | Is auto-scaling configured? | **No — and its absence is a recorded position, not a gap.** RESILIENCY-09 says the practical expression is container resource limits and documented upstream limits, and that *"No auto-scaling is configured, because there is no cluster and one instance of each service."* **RESILIENCY-09 is Guidance**, answered by Q30 → D-P1-31 | RESILIENCY-09 · D-P1-31 · `aidlc-state.md` RESILIENCY-09 |
| 10 | Is a resource limit fixed for this unit? | **No per-unit limit, and none is invented.** A unit is an **ownership boundary, not a runtime boundary** — U-4, U-5, U-6 and U-7 all run in the same `api` process. Container resource limits are a **project-level open parameter**; no approved source fixes a CPU or memory value | `unit-of-work.md` §5.5 · RESILIENCY-09 · `nfr-requirements.md` §2, §10 |
| 11 | Is there a sizing or capacity target? | **No.** D-P1-23 records that **no performance target is defined** — no response-time, page-load, throughput or concurrent-user target. The scope of roughly 120 employees and 8 managers is a **scope statement, not a capacity target** | D-P1-23 · `nfr-requirements.md` §2 · `aidlc-state.md` Open Item 8 |
| 12 | Is a base image or runtime version pinned? | **The obligation is fixed; the tag is not.** SECURITY-09 requires current, supported runtime and framework versions, and SECURITY-10 requires **pinned tool versions and verified base images — no `latest` tags in production Dockerfiles or CI configurations**. **No approved source names a base image or a version**, so the image and its tag are an **open parameter** carried at project level | SECURITY-09, SECURITY-10 · `nfr-requirements.md` §5, §10 |
| 13 | Is a container registry used? | **No.** D-P1-31 places **container registries out of scope**. Images are built locally by Compose from the project's own Dockerfiles | D-P1-31 |
| 14 | Does the unit add a process, worker or thread? | **No.** No approved source specifies a worker, a thread pool or a background process anywhere in the system. T-1 and T-3 are in-process transaction boundaries opened by the service method, and the preview takes **no transaction at all** | SRS §2.1–§2.5 · `component-dependency.md` §6.5, §11 constraint 10 · `business-logic-model.md` §4.2, §5, §6 · `nfr-design/logical-components.md` §3 |

### 3.3 Storage Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 15 | Which database does this unit reach? | **PostgreSQL, through U-1's repositories only.** The six repositories, the connection pool and the migration runner are all **U-1's**. The five reasons for the choice are SRS §1.2's and are not re-opened | D-P1-01 · NFR-02 · SRS §1.1, §1.2, §1.3 · `nfr-design/logical-components.md` §1, §3 |
| 16 | Does the unit open its own database connection? | **No.** The **`api` container is the only one that opens a database connection**, and inside it the connection is U-1's pool. No file in this unit holds a connection string, a driver or a credential | SRS §1.1 · `component-dependency.md` §11 constraint 4 · `nfr-design/logical-components.md` §3 |
| 17 | What does the unit write? | **Exactly three accessors, in two transactions.** `LeaveRequestRepository.insert` and `LeaveRequestYearSplitRepository.insertMany` inside **T-1**; `LeaveRequestRepository.updateStatus` inside **T-3**. **The unit never writes `used_days`** — the only write in the system is in U-5 | `business-logic-model.md` §5, §6 · `business-rules.md` §1 rows 3, 5, 14 · `unit-of-work.md` §3.4 |
| 18 | Is a volume, backup or restore relevant here? | **No.** RESILIENCY-12 and RESILIENCY-13 bind at U-1's store. The unit writes through U-1's repositories and holds no data of its own | RESILIENCY-12, RESILIENCY-13 · `nfr-design/logical-components.md` §3 · `nfr-requirements.md` §11.2 |
| 19 | Is encryption at rest or in transit relevant here? | **No — the unit moves no data of its own.** SECURITY-01's obligations bind at the store, which is U-1's, and SRS §1.4 fixes that connections must use TLS | SECURITY-01 · SRS §1.4 · `nfr-design/logical-components.md` §3 |
| 20 | Is a cache provisioned? | **No.** No approved source specifies a cache at any layer. The unit's structural choice is **one shared calculation path** — `preview` and `submit` call the same `domain/` functions — not a cache | `nfr-design/logical-components.md` §3 · `nfr-design-patterns.md` §4 · `tech-stack-decisions.md` §3 |
| 21 | Is any object storage, file store or document store provisioned? | **No.** D-P1-15 fixes that **no PDF is stored**, SRS §3.7 excludes the attachment or document store explicitly, and **this unit contains no letter component** — U-7 depends on U-4, and the dependency never runs the other way | D-P1-15 · SRS §3.6, §3.7 · `unit-of-work.md` §3.4 |
| 22 | Is there an RPO or a data-loss window? | **No.** D-P1-26 records **no RTO, no RPO, no guaranteed recovery objective, best-effort recovery**. The absence is recorded rather than filled | D-P1-26 · `aidlc-state.md` Open Item 9 |
| 23 | Is the index strategy fixed? | **No — an open parameter carried from U-6.** SRS §1.2 reason 5 names only the paged-list implementation; **no approved source names an index** | SRS §1.2 reason 5 · FR-12 · `nfr-design-patterns.md` §4, §6 · `aidlc-state.md` Open Item 28 item 10 |

### 3.4 Messaging Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 24 | Does this unit enqueue, publish or consume? | **No.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. Every mutating endpoint on the approved surface is a synchronous `POST` — **there is no `PUT`, `PATCH` or `DELETE` anywhere in the system** | SRS §2.1–§2.5 · `component-dependency.md` §6.1, §10, §11 · `tech-stack-decisions.md` §4 · `nfr-design/logical-components.md` §3 |
| 25 | Is there an event stream, webhook or server-initiated push? | **No.** The API never calls `web/`. The system is synchronous request-response end to end | `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §2 |
| 26 | Is there a background worker or scheduled job? | **No.** No approved source specifies one. The preview is a synchronous read that creates nothing, takes no transaction and has no side effect to defer | SRS §2.1–§2.5 · `business-logic-model.md` §4.2 · `business-rules.md` §1 row 7 · `nfr-design/logical-components.md` §3 |
| 27 | Is there a dead-letter queue or retry queue? | **No — there is no queue to dead-letter into.** D-P1-34 fixes the **scenarios**, not the mechanism; the reconnection mechanism is an **open parameter carried from U-1** | D-P1-34 · RESILIENCY-10 · `nfr-design-patterns.md` §2 |
| 28 | Is there a rate limit or debounce on the preview endpoint? | **No approved source places one, and none is invented.** The rate limit in this project is **application-level, on the sign-in endpoint**, and it is U-3's. **No approved source fixes a rate, a window or a threshold** | `nfr-requirements.md` §3, §10 · `nfr-design-patterns.md` §4, §6 · SECURITY-11 · SRS §2.1 |

### 3.5 Networking Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 29 | What is the network topology this unit runs on? | **One Docker Compose network.** The `api` container reaches PostgreSQL **by service name** over the Compose network; `web` reaches `api` the same way. **No approved source names the network or fixes a subnet** | SRS §1.1 · D-P1-31 · `component-dependency.md` §10 |
| 30 | Does this unit publish a port? | **No.** The only published ports are `web`'s — for the browser and for `e2e/` — and `api`'s, for `web/` and for `e2e/`. The unit is in-process inside `api` and publishes nothing of its own. **The published `web` port number is a deployment value with no approved value** | SECURITY-07 · `component-dependency.md` §10 · `aidlc-state.md` Open Item 29 |
| 31 | Is any inbound rule open to `0.0.0.0/0`? | **No, on the database.** SECURITY-07 requires deny-by-default and forbids an inbound `0.0.0.0/0` rule except for public-facing load balancers on 80/443 — and **no load balancer exists**, so that exception has no surface here | SECURITY-07 · `component-dependency.md` §11 constraint 5 · `aidlc-state.md` SECURITY-02 |
| 32 | Is a load balancer, API gateway or CDN introduced? | **No — and SECURITY-02 is N/A project-wide.** No load balancer, API gateway or CDN exists in this project, so the access-logging obligation on network intermediaries has no surface | SECURITY-02 · `aidlc-state.md` SECURITY-02 · `nfr-design/logical-components.md` §3 |
| 33 | Is there a firewall, security group or network ACL? | **No cloud firewall exists, and none is invented.** SECURITY-07's verification items name cloud constructs, and **there is no cloud**. The equivalent posture is the Compose port-exposure discipline: only the ports the demo needs are published, and the database is never published to `0.0.0.0/0` | SECURITY-07 · D-P1-31, D-P1-32 · `component-dependency.md` §10 |
| 34 | Is TLS terminated anywhere? | **No termination point exists.** There is no load balancer and no gateway to terminate TLS at. SECURITY-01's TLS obligation applies to the **database connection**, which is U-1's, and the browser-to-`web` path's transport is a **deployment value with no approved value** | SECURITY-01 · SECURITY-02 · SRS §1.4 |
| 35 | What is the CORS posture this unit's endpoints answer under? | **Closed — the web container's origin only, never `SameSite=None`, never `*` on an authenticated endpoint.** The policy is fixed; **the literal origin is a deployment value with no approved value** | SECURITY-08 · `component-dependency.md` §11 constraint 6 · `aidlc-state.md` Open Item 29 |
| 36 | Does `web/` hold a database credential for this unit's reads? | **No.** The `web` container holds no connection string, driver or credential, so there are none to leak. **The working-day rule is backend-only** and there is **no shared package between `api/` and `web/`**, so the browser cannot compute the figure this unit returns | SECURITY-07 · `component-dependency.md` §11 constraints 3, 4 · `unit-of-work.md` §6.3.4 row 13 · `nfr-requirements.md` §5.4 |
| 37 | Is there a timeout or retry relevant to this unit? | **The obligation is U-1's; the value is open there.** The unit reaches the database only through U-1's repositories, so RESILIENCY-10's explicit-timeout obligation binds at U-1 with the pool size, statement timeout and connection ceiling all open | RESILIENCY-10 · `nfr-design-patterns.md` §2 · `aidlc-state.md` Open Item 28 item 1 |

### 3.6 Monitoring Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 38 | Does this unit log? | **No — the sink is U-1's.** SECURITY-03's centralized log service and SECURITY-14's append-only or tamper-evident retention are U-1's boundary; NFR-09 binds project-wide. **No log line is invented at this unit**, and no personal datum is written to one | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-requirements.md` §11.1 · `nfr-design/logical-components.md` §3 |
| 39 | Does it emit metrics or traces? | **No.** RESILIENCY-05's metrics and dashboard are project-level with no unit-specific surface, and **distributed tracing is N/A — the architecture is not multi-service**. The correlation ID is a log field, not a trace | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 · `nfr-design-patterns.md` §5 |
| 40 | Does it expose a health probe? | **No.** RESILIENCY-06's shallow and deep probes are U-1's. The unit has no process of its own to probe, and **no health-endpoint path is fixed by any approved source** | RESILIENCY-06 · `nfr-design/logical-components.md` §3 · `nfr-requirements.md` §11.2 |
| 41 | Is there an alarm at this unit? | **No.** RESILIENCY-07 is **Applicable at project level** with no unit-specific surface. **No alarm channel or threshold is fixed by any approved source** | RESILIENCY-07 · `nfr-requirements.md` §11.2 · `aidlc-state.md` RESILIENCY-07 |
| 42 | What is the request body size limit? | **An open parameter.** SECURITY-05 requires **a request body size limit** and **field-length ceilings**; **no approved source fixes either value**. The obligation binds; the number does not. No value is invented | SECURITY-05 · `nfr-requirements.md` §5.1, §10 · `nfr-design/logical-components.md` §1 · `tech-stack-decisions.md` §2, §6 · `aidlc-state.md` Open Item 28 item 8 |
| 43 | Does the validation pipe run at an edge or in-process? | **In-process, inside the `api` container, at the boundary** — before the body reaches a rule or a repository. No gateway exists to validate at, and NFR-07 and SECURITY-05 both make **the server the validator**. No client-side rule is invented | `nfr-design/logical-components.md` §1, §2 · `tech-stack-decisions.md` §2 · SECURITY-02 · NFR-07 · SECURITY-05 |

### 3.7 Shared Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 44 | Does this unit use shared infrastructure? | **Yes — and it contributes none.** It runs inside the `api` container, compiled into the same image, and reaches the store only through U-1's repositories when a caller invokes it | D-P1-31 · `component-dependency.md` §2, §10 · `nfr-design/logical-components.md` §3 |
| 45 | Is a `shared-infrastructure.md` artefact required? | **Yes — and it is written once, not by this unit.** The workflow's Step 6 says *"If shared infrastructure: Create `aidlc-docs/construction/shared-infrastructure.md`"*. The topology, the network, the volume, the pipeline and the resource-isolation position are shared by all nine units and are written once there rather than nine times. **This unit authors the two unit-level artefacts only** | `infrastructure-design.md` Step 6 · D-P1-31 |
| 46 | Is multi-tenancy relevant? | **No.** The system serves **one company** — Acme Textiles. There is no tenant concept, no tenant identifier and no per-tenant isolation | `brd.md` · `prd.md` §3 · SRS §3 |
| 47 | What is the resource-isolation strategy? | **Container boundaries, not per-unit quotas.** A unit is an **ownership boundary, not a runtime boundary**. **No per-unit resource quota, cgroup or namespace is specified by any approved source**, and none is invented | `unit-of-work.md` §5.5 · `component-dependency.md` §2 · D-P1-31 |
| 48 | Does the CI pipeline exercise this unit? | **Yes — GitHub Actions, validation only.** It runs on pushes and pull requests and performs **install dependencies → lint checks → automated tests → build the API and Web applications**. It **does** run the Playwright `e2e/` suite, with the workflow providing the required test database and application environment. **No automatic production deployment, no deployment credentials, no production infrastructure** | D-P1-28 · D-P1-30 · SRS §7.1 · `aidlc-state.md` Open Item 10 |
| 49 | Does the pipeline need a database service? | **Yes — because D-P1-30 says the Playwright suite runs in CI, and the workflow must provide the test database and the application environment.** That is a **CI service container**, not a fourth application container; the three-container topology is unchanged | D-P1-30 · D-P1-31 · `u-9-…-nfr-design/logical-components.md` §3 |
| 50 | Does this unit carry a coverage obligation in the pipeline? | **Yes.** With **106** acceptance criteria this unit carries the largest share of the coverage obligation in the project, measured against the mentor's **API 80% / web 65%** thresholds | NFR-17 · `nfr-requirements.md` §8 · mentor Test rule 8 |
| 51 | Is a dependency scanner or SBOM tool configured in the pipeline? | **The obligation is fixed; the tool is not.** SECURITY-10 requires **a dependency vulnerability scanner** and **an SBOM for production deployments**. **No approved source names either**, and the SBOM clause's *"for production deployments"* has no production deployment here | SECURITY-10 · NFR-22 · `aidlc-state.md` Open Item 28 item 4 |
| 52 | Does the pipeline deploy? | **No.** D-P1-28 fixes the pipeline as **limited to validation of the project code**. There is no deployment step, no environment secret and no production infrastructure | D-P1-28 · D-P1-25, D-P1-31 |
| 53 | Is a secrets manager used? | **Not named.** SECURITY-12 requires the discipline — credentials come from **local environment configuration**, never committed — and **no secrets-manager product is named by any approved source**. The unit itself handles no credential | SECURITY-12 · D-P1-19 · NFR-05 · `nfr-design/logical-components.md` §3 |
| 54 | Is the test runner for this unit's own tests fixed? | **No — Jest or Vitest remains a Construction-stage implementation detail.** The property-based testing framework is **`fast-check`**, selected at NFR Requirements and recorded in this unit's `tech-stack-decisions.md`; **this stage references it and does not re-decide it** | `tech-stack-decisions.md` §5, §6 · `execution-plan.md` · PBT-09 |

### 3.8 The question this stage did not ask, and why

**No clarification file was created.** Every unresolved item above is an **open parameter whose obligation is already fixed by an approved source** — the obligation binds, the value does not. **None blocks the design**: each can be recorded as an open parameter and carried forward, which is exactly what the authorization requires. Asking for values the sources do not fix would be inventing a decision surface the user did not ask for.

**The positions this stage carries rather than re-asks.**

| Not re-asked | Why |
|---|---|
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| **The `fast-check` selection (PBT-09)** | Selected at NFR Requirements and recorded in this unit's `tech-stack-decisions.md` §5.1. Infrastructure Design is not a PBT stage, so the selection is **referenced, not re-decided** |
| **The stack (D-P1-01)** | Fixed at Requirements Analysis and **not re-opened** at this stage |
| **The unit map and the three-container topology** | Fixed by the approved Units Generation map and by D-P1-31; this stage maps components onto it and does not redraw it |

---

## 4. Artefacts generated

| Artefact | Path |
|----------|------|
| The unit's infrastructure design | `aidlc-docs/construction/u-4-employee-leave/infrastructure-design/infrastructure-design.md` |
| The unit's deployment architecture | `aidlc-docs/construction/u-4-employee-leave/infrastructure-design/deployment-architecture.md` |
| The shared infrastructure | `aidlc-docs/construction/shared-infrastructure.md` — **one document for all nine units, authored once; not authored by this unit** |

---

**End of `u-4-employee-leave-infrastructure-design-plan.md`.**
