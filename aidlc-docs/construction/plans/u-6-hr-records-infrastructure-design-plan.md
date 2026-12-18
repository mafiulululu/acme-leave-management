# Infrastructure Design Plan — U-6 HR Records

**Stage:** Construction — Infrastructure Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/infrastructure-design.md`
**Authorized by:** the user's Infrastructure Design authorization of 2026-12-15 — *"Proceed with Construction — Infrastructure Design for the project"*.
**Unit slug:** `u-6-hr-records` — a **directory-placement choice only**, identical to the one the Functional Design, NFR Requirements and NFR Design plans used.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The HR officer's read surface over every employee's leave records — the only surface in the system authorised to read **every** employee's records |
| **Owns** | **C-7** HR Records · **S-6** `HrService` — **C-7 only**; C-5 and S-4 are in U-4 |
| **Services** | **S-6** `HrService` — three read methods, no write method |
| **Transactions** | *(none)* — a query service, reads only · `services.md` §4.6's **Transaction** row is **None** |
| **Depends on** | U-1 (the repositories and the connection pool) · U-2 (`BalanceEngine.remaining`) · U-3 (the role guard and the shared OpenAPI document) |
| **Gate F baseline** | 2 stories · 9 acceptance criteria · 9 numbered checkpoints — `unit-of-work-story-map.md` §2, U-6 |
| **Unit boundary conditions** | 6 — `unit-of-work.md` §6.3.6 |
| **The logical components this unit maps** | **None of its own.** `u-6-…-nfr-design/logical-components.md` §1 records that the unit names **no logical component** — the unit's structural choice is **read-only**, and read-only is a **code-level property**, not an infrastructure component. **The connection pool the query runs through is U-1's** |

**The absence that is a design fact.** The unit holds **no write accessor at all**. There is **no `HrService.approve` and no `HrService.reject`** — D-P1-39 grants HR no approval authority, PRD §3 authorises exactly three roles, and **QA-208 proves the HR officer has no write route**. SECURITY-06 requires read and write to be separated, and this unit satisfies that **structurally**: there is nothing to mis-authorise. **No infrastructure component is created at this unit**, and none is invented.

**Step 1 sources read.** `aidlc-docs/construction/u-6-hr-records/nfr-design/logical-components.md` and `nfr-design-patterns.md` (in full) · `aidlc-docs/construction/u-6-hr-records/nfr-requirements/nfr-requirements.md` and `tech-stack-decisions.md` · `aidlc-docs/construction/u-6-hr-records/functional-design/business-logic-model.md`, `business-rules.md`, `domain-entities.md` · `aidlc-docs/inception/requirements/srs.md` §1.1–§1.4, §2.1, §2.5, §7.1–§7.4 · `aidlc-docs/inception/application-design/component-dependency.md` §2, §6.1, §10, §11 · `aidlc-docs/inception/application-design/unit-of-work.md` §6.3.6 · `aidlc-docs/inception/plans/execution-plan.md` Infrastructure Design rationale · `aidlc-docs/aidlc-state.md` SECURITY-01…15, RESILIENCY-01…15, PBT-01…10, the Rollback Procedure, the Incident Response and COE Process, Open Items 25–29 and the eight closed resiliency decision points · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/security/baseline/security-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/resiliency/baseline/resiliency-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/testing/property-based/property-based-testing.md` lines 254–260.

**The execution-plan rationale this stage is executing.** `execution-plan.md` records Infrastructure Design as **EXECUTE** — *"Per-unit, and there is real infrastructure to design even though it is a local Compose topology: the three-container Compose file, the migration strategy, the PostgreSQL volume and backup/restore design (RESILIENCY-12, RESILIENCY-13), the narrow port exposure (SECURITY-07), the health checks (RESILIENCY-06), and the CI/CD validation pipeline (D-P1-28, D-P1-30). It is not skipped, because the alternative would be to leave the container topology, the persistence model and the pipeline implicit."* At this unit that rationale resolves to **two positions**: the unit **runs inside the `api` container** and **introduces no infrastructure of its own**.

**The one scoping question the authorization raised, and how it was answered.** The authorization says *"for the project"*, not *"for all nine units"*. `core-workflow.md` marks Infrastructure Design **CONDITIONAL, per-unit** and `depth-levels.md` requires all of a stage's artefacts when it executes. **All nine units were executed in one continuous execution**, each plan recording `- [x] **Steps 7–9** — held at the nine-unit boundary`. **Surfaced so the user can correct it.**

---

## 2. Steps

- [x] **Step 1** — Analyze the Functional Design and NFR Design artefacts; identify the logical components needing infrastructure
- [x] **Step 2** — Create this plan
- [x] **Step 3** — Generate context-appropriate questions (§3), evaluating **all seven MANDATORY categories**
- [x] **Step 4** — Store this plan
- [x] **Step 5** — Collect and analyze answers (§3)
- [x] **Step 6** — Generate the two mandatory artefacts (§4). **The shared-infrastructure artefact is written once, for all nine units, by a separate execution** — it is not created here
- [x] **Steps 7–9** — completion message, explicit approval, audit/state recording. **Completed 2026-12-16.** The single completion report was issued once, after U-9; the user explicitly approved Infrastructure Design Gate Step 8 — Option 1, Continue to Next Stage — on 2026-12-16 (`audit.md` Entry 87); the approval is recorded in `aidlc-docs/audit.md` and `aidlc-docs/aidlc-state.md`.

---

## 3. Questions and answers

**Every category is evaluated. None is skipped.** Each answer is read from an approved source, or records the reason the unit has no surface of its own, or records an open parameter with no approved value. **No infrastructure choice, configuration value, product name, version or numeric target is invented.**

### 3.1 Deployment Environment

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 1 | What is the deployment target? | **Docker Compose, for the local demo environment only.** The frontend, backend API and PostgreSQL each run in a **separate container**, orchestrated by Docker Compose. **Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope.** **This unit is deployed as part of the `api` container** — C-7 and S-6 are `api/` code, compiled into the same image as every other unit | D-P1-31 · D-P1-01 · SRS §1.1, §7.1 · `component-dependency.md` §10 · `components.md` §3 |
| 2 | Is any cloud provider selected? | **No — and none may be selected.** The workflow's Step 2 says *"Focus on mapping to actual services (AWS, Azure, GCP, on-premise)"*, and **no approved source names a cloud provider**. The environment is **on-premise in the literal sense — a developer machine running Compose**. No AWS, Azure or GCP service is named by any approved document, and none is invented | D-P1-31 · D-P1-32 · RESILIENCY-08 · `aidlc-state.md` RESILIENCY-08 |
| 3 | Is there a regional or multi-zone topology? | **N/A project-wide.** RESILIENCY-08 is **N/A** — no cloud region, cluster or production environment exists (D-P1-25, D-P1-26, D-P1-31, D-P1-32). The multi-zone baseline applies *to production*; the local Compose topology provides the equivalent static-stability property | RESILIENCY-08 · D-P1-32 · `aidlc-state.md` RESILIENCY-08 |
| 4 | How many environments exist? | **One — the local demo environment.** No staging, no production and no preview environment is named by any approved source. D-P1-28's pipeline is **validation only** and deploys nowhere | D-P1-31 · D-P1-28 · D-P1-25 |
| 5 | Does this unit add an environment of its own? | **No.** It has no Dockerfile, no compose service, no process and no environment of its own. **No fourth container may be introduced** | D-P1-31 · `component-dependency.md` §11 constraint 9 · `unit-of-work.md` §5.3 |
| 6 | Does the unit read environment configuration? | **No.** The unit handles **no credential and no configuration value** — it reads records through U-1's repositories and computes nothing except by delegating to `BalanceEngine.remaining`. The environment discipline (`.env.example` committed, `.env` never) binds at U-1 and U-3 | SECURITY-12 · NFR-05 · D-P1-19 · `nfr-requirements.md` §11.1 · `tech-stack-decisions.md` §1 |
| 7 | Is the start command fixed? | **Yes — `docker compose up`, and the Dockerfile and compose file must build.** One command starts the whole stack; this unit starts with it, inside `api` | NFR-04 · SRS §7.1 · mentor Build line 4 |

### 3.2 Compute Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 8 | Does this unit add a container? | **No — and no fourth container may be introduced.** The unit is **in-process inside `api`** | D-P1-31 · `component-dependency.md` §11 constraint 9 |
| 9 | How many instances run? | **One of each service.** D-P1-31 fixes the multi-container style and records that there is one instance of each service. No replica count and no horizontal scale-out | D-P1-31 · RESILIENCY-09 |
| 10 | Does it add a process, worker or thread? | **No.** No approved source specifies a worker, a thread pool or a background process anywhere in the system. The unit's three methods run on the request's own thread | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §3 |
| 11 | Is auto-scaling configured? | **No — and its absence is a recorded position, not a gap.** RESILIENCY-09 says *"No auto-scaling is configured, because there is no cluster and one instance of each service."* **RESILIENCY-09 is Guidance**, answered by Q30 → D-P1-31 | RESILIENCY-09 · D-P1-31 · `aidlc-state.md` RESILIENCY-09 |
| 12 | Is there a resource limit for this unit? | **No per-unit limit, and none is invented.** A unit is an **ownership boundary, not a runtime boundary** — U-4, U-5, U-6 and U-7 all run in the same `api` process. Container resource limits are a **project-level open parameter**: RESILIENCY-09 fixes the obligation, **no approved source fixes a CPU or memory value** | `unit-of-work.md` §5.5 · RESILIENCY-09 · `nfr-requirements.md` §2, §10 |
| 13 | Is there a sizing or capacity target? | **No.** D-P1-23 records that **no performance target is defined** — no response-time, page-load, throughput or concurrent-user target. The scope is roughly 120 employees and 8 managers, which is a **scope statement, not a capacity target** | D-P1-23 · `requirements.md` §6 · `aidlc-state.md` Open Item 8 |
| 14 | What bounds the size of one read? | **Paging, structurally — and the numbers are open.** Every list answer is `PagedResult<T>` — `{ items, page, pageSize, total }`. **The default `pageSize` and its maximum are not fixed by any approved source**, and none is invented | SRS §2.1, §2.5 · FR-12 · `component-methods.md` §8 · `nfr-requirements.md` §2, §10 |
| 15 | Is a base image or runtime version pinned? | **The obligation is fixed; the tag is not.** SECURITY-09 requires current, supported runtime and framework versions, and SECURITY-10 requires **pinned tool versions and verified base images — no `latest` tags**. **No approved source names a base image or a version**, so the image and its tag are an **open parameter**. This unit names none of its own — it shares `api`'s | SECURITY-09, SECURITY-10 · `nfr-requirements.md` §5, §10 |
| 16 | Is a container registry used? | **No.** D-P1-31 places **container registries out of scope**. Images are built locally by Compose from the project's own Dockerfiles | D-P1-31 |
| 17 | Does the unit's test execution need a runtime? | **A test runner, and nothing else.** The runner choice — Jest or Vitest — is a **Construction-stage implementation detail**, and the PBT framework is `fast-check`. **This unit has no PBT surface of its own**: it computes nothing except by delegating to `BalanceEngine.remaining`, whose property surface is U-2's | `tech-stack-decisions.md` §5.5, §6 · NFR-15 · PBT-09 |

### 3.3 Storage Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 18 | Which database does this unit read? | **PostgreSQL**, reached **only through U-1's repositories** — `LeaveRequestRepository.listAll` and `findById`, `LeaveBalanceRepository.listAll`, and `LeaveRequestYearSplitRepository.listByRequest`. **Exactly these four accessors**, and no write accessor | D-P1-01 · SRS §1.1, §1.2, §7.1 · `services.md` §4.6 · `domain-entities.md` §6 |
| 19 | Does this unit open a database connection of its own? | **No.** The **connection pool is U-1's** and is the only pool in the system. **The `api` container is the only one that opens a database connection**; this unit reaches the store only through U-1's repositories | `u-1-…-nfr-design/logical-components.md` §1 · `component-dependency.md` §11 constraint 4 · SRS §1.1 |
| 20 | Does this unit persist anything? | **No.** It holds **no state of its own**: it observes values it cannot move. **U-6 calls no write accessor** — `LeaveBalanceRepository.incrementUsedDays` is called from exactly one place in the system, S-5's `approve`, and this unit is not it. INV-8 is **observed**, never written | `services.md:248` · `unit-of-work.md` §3.6 · INV-8 · `domain-entities.md` §6 |
| 21 | Does the unit own a transaction? | **No — and none may be opened here.** `services.md` §4.6's **Transaction** row for S-6 is **None**. There are exactly three transaction boundaries in the system — T-1, T-2 and T-3 — and **none of them is here** | `services.md` §4.6, §5 · `component-dependency.md` §11 constraint 10 · `business-rules.md` §2 |
| 22 | Is a volume, backup or restore relevant here? | **No.** RESILIENCY-12 and RESILIENCY-13 bind at **U-1's store**. The unit holds no data of its own, so there is nothing of its own to back up and nothing to restore | RESILIENCY-12, RESILIENCY-13 · `nfr-design/logical-components.md` §3 |
| 23 | Is encryption at rest or in transit relevant here? | **No — the unit moves no data of its own.** SECURITY-01's obligations bind at **the store**, which is U-1's. The unit's reads travel over U-1's pool and U-1's TLS obligation | SECURITY-01 · SRS §1.4 · `nfr-design/logical-components.md` §3 |
| 24 | Is any object storage, file store or document store provisioned? | **No.** D-P1-15 fixes that **no PDF is stored**, and the HR officer's access does not extend to employees' letters — a letter requested as `HR_OFFICER` answers **404**, delivered by **U-7's** `LettersService.getLetter`. **U-6 holds no letter component and no store** | D-P1-15 · SR-16 · BR-16 · SRS §2.3, §2.5 · `unit-of-work.md` §6.3.6 row 3 |
| 25 | Is a cache provisioned? | **No.** No approved source specifies a cache at any layer — no Redis, no in-memory cache, no HTTP cache directive. **The unit reads live, paged results**, and no cached or stale-while-revalidate answer is invented | `nfr-design/logical-components.md` §3 · `nfr-design-patterns.md` §4, §6 · SRS §1.2 reason 5 |
| 26 | Is a search index or full-text configuration provisioned? | **No — and its absence is an unresolved approved-source conflict.** E-06-S10's AC-1 and QA-228/QA-229 require a search surface, but the approved query carries **no name field** and `components.md` §7.1 SR-20 records that **no separate search surface was added**. **No search index is named by any approved source, and none is invented** — Open Item 27 item 5 | E-06-S10 · QA-228, QA-229 · `components.md` §7.1 SR-20 · `nfr-requirements.md` §8.1, §10 |
| 27 | Is an index strategy fixed? | **No — an open parameter originating at this unit.** SRS §1.2 reason 5 records that PostgreSQL's indexed `LIMIT`/`OFFSET` with `ORDER BY` and `WHERE` is the direct implementation of the paged-list requirement; **no approved source names an index**, and none is invented | SRS §1.2 reason 5 · FR-12 · `nfr-requirements.md` §3, §10 · `aidlc-state.md` Open Item 28 item 10 |

### 3.4 Messaging Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 28 | Does this unit enqueue, publish or consume? | **No.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system, and a **read-only query service has nothing to enqueue**. The system is **synchronous request-response end to end** | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §3 · `nfr-requirements.md` §2 |
| 29 | Is there an event stream, webhook or server-initiated push? | **No.** **The API never calls `web/`.** There is no callback, no webhook, no event stream and no server-initiated push | `component-dependency.md` §6.1, §10, §11 · `nfr-design-patterns.md` §6 |
| 30 | Is there a background worker or scheduled job? | **No.** No approved source specifies one, and this unit has nothing to schedule — all three of its endpoints answer on the request's own thread | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §3 |
| 31 | Is there a dead-letter queue or retry queue? | **No — there is no queue to dead-letter into.** No retry, backoff or reconnection policy is specified by any approved source; D-P1-34 fixes the **scenarios**, not the mechanism, and the reconnection mechanism is an open parameter carried from U-1 | D-P1-34 · RESILIENCY-10 · `nfr-design-patterns.md` §2 |

### 3.5 Networking Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 32 | What is the network topology? | **One Docker Compose network.** The `api` container reaches PostgreSQL **by service name** over the Compose network; `web` reaches `api` the same way. **No approved source names the network or fixes a subnet** | SRS §1.1 · D-P1-31 · `component-dependency.md` §10 |
| 33 | Which ports are published? | **`web`'s port for the local demo, and `api`'s port for `web/` and for `e2e/`.** The **PostgreSQL port is published only if the local demo needs it — never open to `0.0.0.0/0`** | SRS §1.1 · SECURITY-07 · D-P1-31 · `component-dependency.md` §10, §11 constraint 5 |
| 34 | Does this unit publish a port? | **No.** It adds no listener of its own; its three routes are served on `api`'s existing port. **No port number is named by any approved source** | SECURITY-07 · `component-dependency.md` §10 |
| 35 | Is any inbound rule open to `0.0.0.0/0`? | **No, on the database.** SECURITY-07 requires deny-by-default and forbids an inbound `0.0.0.0/0` rule except for public-facing load balancers on 80/443 — and **no load balancer exists**, so that exception has no surface here | SECURITY-07 · `component-dependency.md` §11 constraint 5 · `aidlc-state.md` SECURITY-02 |
| 36 | Is a load balancer, API gateway or CDN introduced? | **No — and SECURITY-02 is N/A project-wide.** No load balancer, API gateway or CDN exists in this project, so the access-logging obligation on network intermediaries has no surface | SECURITY-02 · `aidlc-state.md` SECURITY-02 · `nfr-design/logical-components.md` §3 |
| 37 | Is there a firewall, security group or network ACL? | **No cloud firewall exists, and none is invented.** SECURITY-07's verification items name security groups, network ACLs, route tables, private subnets and NAT gateways — **all cloud constructs, and there is no cloud**. The equivalent posture is the Compose port-exposure discipline | SECURITY-07 · D-P1-31, D-P1-32 · `component-dependency.md` §10 |
| 38 | Is TLS terminated anywhere? | **No termination point exists.** There is no load balancer and no gateway to terminate TLS at. SECURITY-01's TLS obligation applies to **the database connection**, which is U-1's; the browser-to-`web` path's transport is a **deployment value with no approved value** | SECURITY-01 · SECURITY-02 · SRS §1.4 · `nfr-design-patterns.md` §5 |
| 39 | What is the CORS posture? | **Closed — the web container's origin only, never `SameSite=None`, never `*` on an authenticated endpoint.** The policy is fixed; **the literal origin is a deployment value with no approved value**, and this unit declares no origin of its own | SECURITY-08 · `component-dependency.md` §11 constraint 6 · `nfr-design-patterns.md` §5 |
| 40 | Does `web/` hold a database credential? | **No.** The `web` container holds no connection string, driver or credential, so there are none to leak. **The `api` container is the only one that opens a database connection**, and this unit's reads travel through it | SECURITY-07 · `component-dependency.md` §11 constraints 3, 4 |
| 41 | What authorises this unit's routes at the network boundary? | **Nothing at the network boundary — the role guard, inside `api`.** The guard is **U-3's**: it authenticates first (**401**), then checks the role (**403**), and a route with no declared role is refused — **deny by default**. The required role is `HR_OFFICER` on all three endpoints | SECURITY-06, SECURITY-08 · `components.md` C-1, C-2 · `component-methods.md` §3 · `business-rules.md` §3.3 |
| 42 | Is there a rate limiter at the network edge? | **No edge exists.** The rate limit is **application-level, on the sign-in endpoint**, and it is U-3's. **No approved source fixes a rate, a window or a threshold** | SECURITY-11 · SRS §2.1 · `nfr-requirements.md` §11.1 |

### 3.6 Monitoring Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 43 | Does this unit log? | **No — the sink is U-1's.** SECURITY-03's centralized log service and SECURITY-14's append-only or tamper-evident retention are **U-1's boundary**; NFR-09 binds project-wide. **No log line is invented at this unit**, and no personal datum is written to one | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-design/logical-components.md` §3 · `nfr-requirements.md` §11.1 |
| 44 | Is a metrics platform configured? | **The obligation is fixed; the platform is not.** RESILIENCY-05 requires **metrics, structured logs and a dashboard definition** for the three Compose services. **No approved source names an observability platform, a dashboard tool or a metric**, and none is invented. The unit emits no metric of its own | RESILIENCY-05 · `nfr-design/logical-components.md` §3 |
| 45 | Is distributed tracing configured? | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded **N/A — the architecture is not multi-service**. The correlation ID is the substitute, and it is a log field, not a trace | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 · `nfr-design-patterns.md` §5 |
| 46 | Does it expose a health probe? | **No.** RESILIENCY-06's **shallow** and **deep** probes are **U-1's**; the unit has no process of its own to probe. **No health-endpoint path is fixed by any approved source** | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §4, §10 · `nfr-design/logical-components.md` §3 |
| 47 | Are resiliency alarms configured at this unit? | **The obligation is fixed; the channel is not.** RESILIENCY-07 requires alarms for **database backup failure and error-rate degradation**, and is **Applicable at project level with no unit-specific surface**. **No alarm channel or threshold is fixed by any approved source** | RESILIENCY-07 · `nfr-requirements.md` §11.2 · `aidlc-state.md` RESILIENCY-07 |
| 48 | Is there a resiliency assessment tool? | **Not configured, and recorded as a future improvement.** RESILIENCY-07's verification allows *"resiliency assessment tooling is configured **or documented as a future improvement**"*. No approved source names one; the local Compose topology has no cloud-native equivalent | RESILIENCY-07 · D-P1-31, D-P1-32 |
| 49 | Where does a failure in this unit become a response? | **C-15 — one place, in U-1.** A refused read answers through it with **no stack trace, no database message and no internal detail**. The unit itself chooses no status code: the boundary and C-15 do | SECURITY-15 · NFR-07 · `components.md` C-15 · `component-methods.md` §1.1, §1.2 · `business-logic-model.md` §8 |
| 50 | Is there a timeout or retry relevant to this unit? | **No surface of its own.** The unit makes no external call beyond the store, reached in-process through U-1. RESILIENCY-10's explicit-timeout obligation binds at **U-1**, where the pool size, statement timeout and connection ceiling are all open | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 · `nfr-design-patterns.md` §2 |

### 3.7 Shared Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 51 | Does this unit use shared infrastructure? | **Yes — and it contributes none.** All nine units run inside **three containers that no unit owns exclusively**: `web`, `api` and PostgreSQL. This unit runs inside `api`, compiled into the same image, and reaches the store only through **U-1's** repositories and **U-1's** connection pool | D-P1-31 · `component-dependency.md` §2, §10 · `nfr-design/logical-components.md` §1, §3 |
| 52 | Is a `shared-infrastructure.md` artefact required? | **Yes — and it is written once, not here.** The workflow's Step 6 says *"If shared infrastructure: Create `aidlc-docs/construction/shared-infrastructure.md`"*. The topology, the network, the volume, the pipeline and the resource-isolation position are shared by all nine units and are written once there rather than nine times. **This unit's plan does not create it** | `infrastructure-design.md` Step 6 · D-P1-31 |
| 53 | Is there multi-tenancy? | **No.** The system serves **one company** — Acme Textiles. There is no tenant concept, no tenant identifier and no per-tenant isolation. **SECURITY-06's least-privilege obligation is answered by the role guard, not by a tenant boundary** | `brd.md` · `prd.md` §3 · SRS §3 · SECURITY-06 |
| 54 | What is the resource-isolation strategy? | **Container boundaries, not per-unit quotas.** A unit is an **ownership boundary, not a runtime boundary** — U-4, U-5, U-6 and U-7 all run in the same `api` process. **No per-unit resource quota, cgroup or namespace is specified by any approved source**, and none is invented | `unit-of-work.md` §5.5 · `component-dependency.md` §2 · D-P1-31 |
| 55 | Is there a CI/CD pipeline? | **Yes — GitHub Actions, validation only.** It runs on pushes and pull requests and performs **install dependencies → lint checks → automated tests → build the API and Web applications**. It **does** run the Playwright `e2e/` suite, with the workflow providing the required test database and application environment. **No automatic production deployment, no deployment credentials, no production infrastructure** | D-P1-28 · D-P1-30 · SRS §7.1 · `aidlc-state.md` Open Item 10 |
| 56 | Does this unit's code run in the pipeline? | **Yes.** Its API tests run in the pipeline's install → lint → test → build sequence. The Playwright suite exercises its three `GET` endpoints through the browser, which is why the workflow must provide the test database and the application environment | D-P1-28 · D-P1-30 · NFR-15 · `nfr-requirements.md` §8 |
| 57 | Does the pipeline need a database service? | **Yes — because D-P1-30 says the Playwright suite runs in CI, and the workflow must provide the test database and the application environment.** That is a **CI service container**, not a fourth application container; the three-container topology is unchanged | D-P1-30 · D-P1-31 · `u-9-…-nfr-design/logical-components.md` §3 |
| 58 | Is a fixture store or test-data service provisioned for this unit? | **No.** D-P1-30's obligation is to **provide the environment**, not to introduce a fixture store, a snapshot mechanism or a test-data service. **No approved source specifies any of them** | D-P1-28 · D-P1-30 · `u-9-…-nfr-design/logical-components.md` §3 |
| 59 | Does the pipeline deploy? | **No.** D-P1-28 fixes the pipeline as **limited to validation of the project code**. There is no deployment step, no environment secret and no production infrastructure | D-P1-28 · D-P1-25, D-P1-31 |
| 60 | Is a dependency scanner or SBOM tool configured in the pipeline? | **The obligation is fixed; the tool is not.** SECURITY-10 requires **a dependency vulnerability scanner** and **an SBOM for production deployments**. **No approved source names either**, and the SBOM clause's *"for production deployments"* has no production deployment here | SECURITY-10 · NFR-22 · `nfr-requirements.md` §5.6, §10 · `aidlc-state.md` Open Item 28 item 4 |
| 61 | Is a secrets manager used? | **Not named, and not applicable at this unit.** SECURITY-12 requires the discipline — credentials come from **local environment configuration**, never committed — and **no secrets-manager product is named by any approved source**. The unit handles no credential at all | SECURITY-12 · D-P1-19 · NFR-05 · `nfr-design/logical-components.md` §3 |
| 62 | What does this unit contribute to the shared OpenAPI document? | **Its own endpoint contracts, and nothing else.** It adds the paths, methods, access rules, status codes and payload schemas for `GET /api/hr/leave-requests`, `GET /api/hr/leave-requests/:id` and `GET /api/hr/balances` to the shared document authored by **U-3** under D-UG-01. **The file path is not fixed by any approved decision** | D-UG-01 · NFR-01 · `unit-of-work-dependency.md` §3.3 · `tech-stack-decisions.md` §4 |

### 3.8 The question this stage did not ask, and why

**No clarification file was created.** Every unresolved item above is an **open parameter whose obligation is already fixed by an approved source** — the obligation binds, the value does not. **None blocks the design**: each can be recorded as an open parameter and carried forward, which is exactly what the authorization's second instruction requires. The unit's own open parameters are three — the **default `pageSize` and its maximum**, the **sort fields and default order**, and the **index strategy** — and each originates in an approved source that names the obligation and fixes no value.

**The eight resiliency decision points were not re-asked.** Q26–Q33 are **closed at Requirements Analysis** as D-P1-26 … D-P1-34. This stage references them; it does not reopen them. **RESILIENCY-02's propagation obligation is discharged by propagating the absence** — D-P1-26 selected no RTO/RPO target, so what propagates to this stage is the recorded absence of targets.

| Not re-asked | Position |
|---|---|
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |

**The E-06-S10 search-surface gap was not asked as an infrastructure question.** It is an **unresolved approved-source conflict** (Open Item 27 item 5), not an infrastructure choice: no approved source names a search index, and **the search parameter, its matching rule and the column it matches are the user's call**, not this stage's. The stage records the absence and invents nothing.

---

## 4. Artefacts generated

| Artefact | Path |
|----------|------|
| The unit's infrastructure design | `aidlc-docs/construction/u-6-hr-records/infrastructure-design/infrastructure-design.md` |
| The unit's deployment architecture | `aidlc-docs/construction/u-6-hr-records/infrastructure-design/deployment-architecture.md` |
| The shared infrastructure | `aidlc-docs/construction/shared-infrastructure.md` — **one document for all nine units, written by a separate execution; not created here** |

---

**End of `u-6-hr-records-infrastructure-design-plan.md`.**
