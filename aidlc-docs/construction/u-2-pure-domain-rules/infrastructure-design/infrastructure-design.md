# Infrastructure Design — U-2 Pure Domain Rules

**Stage:** Construction — Infrastructure Design
**Unit:** U-2 Pure Domain Rules
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-2-pure-domain-rules-infrastructure-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-2-pure-domain-rules/infrastructure-design/deployment-architecture.md`
**Owns:** **C-9** Working-Day Engine · **C-10** Balance Engine · **C-11** Overlap Engine · **C-12** Lifecycle Rules
**Services:** *(none)* · **Transactions:** *(none)* · **Depends on:** *(nothing)*

> This document **maps this unit's approved logical components to infrastructure**. It creates **no requirement, no decision and no target**. Every position below is read from an approved artefact, a closed decision or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.

---

## 1. What this document is

NFR Design named **no** logical component at this unit — and that is a design fact, not an omission. Infrastructure Design therefore records **the place this unit occupies and the infrastructure it may not touch**, rather than mapping components that do not exist.

| | |
|---|---|
| **The logical components this unit maps** | **None.** `u-2-…-nfr-design/logical-components.md` §1 records that the unit names **no** logical component — no queue, no cache, no pool, no probe, no sink |
| **What the unit actually is** | **Five pure TypeScript files under `domain/`** — `working-days.ts` · `year-split.ts` · `balance-rules.ts` · `overlap-rules.ts` · `lifecycle-rules.ts` |
| **Where it runs** | **In-process inside the `api` container.** `domain/` sits **inside** `api/`, not beside it. No fourth container, no separate service, no edge |
| **What this unit adds to the topology** | **Nothing at all.** It is five files compiled into an image that already exists, and it is reached by a function call |
| **Gate F baseline** | 1 story · 5 acceptance criteria · 5 numbered checkpoints — **QA-090** and **QA-150** execute here |
| **Unit boundary conditions** | 15 — `unit-of-work.md` §6.3.2 |
| **Why the absence is structural** | `component-dependency.md` §11 constraint 2 **forbids a file under `domain/` importing the framework, the database or a repository**. A module that may import nothing external cannot hold a component that requires one. This is what makes NFR-15's *"unit tests run away from the database and the network"* **structurally true** here rather than merely intended |
| **The governing workflow** | `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/infrastructure-design.md` — its seven categories are the section order below |

**The three-container topology is fixed and is not redrawn here.** `web`, `api` and PostgreSQL, and no fourth; `e2e/` is not a container (D-P1-31 · `component-dependency.md` §10, §11 constraint 9). The shared topology is written once, for all nine units, in `aidlc-docs/construction/shared-infrastructure.md`.

---

## 2. Deployment Environment

| Aspect | Position | Source |
|---|---|---|
| **Deployment target** | **Docker Compose, for the local demo environment only.** Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope. **This unit is deployed as part of the `api` container** — `domain/` sits inside `api/`, not beside it, and D-1 requires that `domain/` depend on nothing | D-P1-31 · D-P1-01 · `component-dependency.md` §2 · `unit-of-work.md` §5.5 |
| **Cloud provider** | **None — and none may be named.** The workflow's Step 2 asks the stage to map components to actual services, and **no approved source names AWS, Azure or GCP**. The environment is a developer machine running Compose | D-P1-31 · D-P1-32 · RESILIENCY-08 |
| **Regional or multi-zone topology** | **N/A project-wide** — RESILIENCY-08, no cloud region | RESILIENCY-08 · D-P1-32 |
| **Environments** | **The unit adds none.** It is five TypeScript files compiled into the `api` image. It has no Dockerfile, no compose service and no environment of its own | D-P1-31 · `unit-of-work.md` §5.3 |
| **Does the unit read environment configuration?** | **No.** A pure rule module reads **no configuration, no secret and no environment variable**. The `domain/` files import nothing from the framework, the database or a repository, so no variable can be read here | `component-dependency.md` §11 constraint 2 · `unit-of-work.md` §5.5 · D-1, D-3 |
| **The start command** | **`docker compose up`**, which starts the stack this unit is compiled into. The unit contributes nothing to it | NFR-04 · SRS §7.1 |
| **Production readiness** | **Not claimed.** Completion is an acceptance state, not an operational state | D-P1-25 · SRS §7.4 |
| **Change management** | **Exempt — N/A.** No CAB, no change gate | D-P1-27 · SRS §7.4 |

---

## 3. Compute Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Containers** | **Exactly three — `web`, `api` and PostgreSQL — and no fourth may be introduced.** This unit adds none; it is in-process inside `api`. **`e2e/` is not a container** | D-P1-31 · D-P1-01 · `component-dependency.md` §10, §11 constraint 9 |
| **Processes, workers, threads** | **None added.** No approved source specifies a worker, a thread pool or a background process anywhere in the system. A pure function has nothing to schedule | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §3 |
| **Resource limits** | **No per-unit limit, and none is invented.** A unit is an **ownership boundary, not a runtime boundary** — U-2 and U-7 share `domain/`, and U-4 … U-7 share the `api` process. Container resource limits are a **project-level open parameter** whose obligation RESILIENCY-09 fixes and whose value no approved source states | `unit-of-work.md` §5.5 · RESILIENCY-09 · `nfr-requirements.md` §2, §10 |
| **Sizing / capacity target** | **None.** D-P1-23 records that no performance target is defined. The unit's own bound is **structural**: the rules operate over in-memory values, and D-P1-13 records that no maximum request duration is specified | D-P1-23 · D-P1-13 · `nfr-design/logical-components.md` §4 |
| **Does the unit's test execution need a runtime?** | **A test runner, and nothing else.** The unit tests run **away from the database and the network** — NFR-15 and mentor Test rule 2. **The runner choice — Jest or Vitest — is a Construction-stage implementation detail**, and the PBT framework is `fast-check`, selected at NFR Requirements | NFR-15 · `component-dependency.md` §11 constraint 7 · `tech-stack-decisions.md` §4 |
| **Base image and runtime version** | **The obligation is fixed; the tag is not.** SECURITY-09 requires current, supported runtime and framework versions; SECURITY-10 requires pinned tool versions and verified base images, with no `latest` tags. **No approved source names a base image or a version**, and the unit has no Dockerfile of its own | SECURITY-09, SECURITY-10 · `nfr-requirements.md` §8 |
| **Container registry** | **None.** D-P1-31 places container registries out of scope. The unit has no image of its own to register | D-P1-31 |
| **What the two checkpoints here need** | **Nothing beyond the runner.** **QA-090** `qa_e03_s8_exactly_four_statuses` and **QA-150** `qa_e04_s10_decider_never_equals_owner` — the register's two `*(model)*` rows — run **in this unit**, **with no database and no network**. They do not run in U-9 | `unit-of-work.md` §6.2, §6.3.2 · `qa-checkpoints.md` §2 · `nfr-requirements.md` §8 |

---

## 4. Storage Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Does this unit persist anything?** | **No.** A pure rule module holds no state, opens no connection and has no failure mode of its own. **The six repositories and the connection pool are U-1's** | `nfr-requirements.md` §11.2 · `nfr-design/logical-components.md` §1, §3 |
| **Does it need the database at run time?** | **No — and it may not reach it.** No file under `domain/` may import the framework, the database or a repository. The unit's own tests run **with no database and no network** | `component-dependency.md` §11 constraints 2, 7 · NFR-15 |
| **Volume, backup, restore** | **Not relevant here.** RESILIENCY-12 and RESILIENCY-13 bind at U-1's store. The unit holds no data of its own | RESILIENCY-12, RESILIENCY-13 · `nfr-design/logical-components.md` §3 |
| **Encryption at rest or in transit** | **Not relevant here — the unit moves no data.** SECURITY-01's obligations bind at the store, which is U-1's | SECURITY-01 · `nfr-design/logical-components.md` §3 |
| **Cache** | **None, and a cache would contradict the unit.** No approved source specifies a cache at any layer. The year-split's stability is a **property** (PBT-04), not a cache | PBT-04 · `business-logic-model.md` §7 · `nfr-requirements.md` §3 |
| **Session store / token denylist / revocation store** | **None.** No approved source specifies one at any unit, and a pure rule module has no session concept | SRS §2.2 notes · `services.md` §5.4 · `u-3-…-nfr-requirements.md` §4, §10 |
| **Object / file / document store** | **None.** D-P1-15 fixes that no PDF is stored and SRS §3.7 excludes the attachment or document store explicitly. The rules produce values, not documents | D-P1-15 · SRS §3.6, §3.7 · `nfr-design/logical-components.md` §3 |
| **Index strategy** | **Not this unit's.** Carried from U-6 — SRS §1.2 reason 5 names only the paged-list implementation; no approved source names an index | SRS §1.2 reason 5 · `nfr-design/logical-components.md` §4 |

---

## 5. Messaging Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Queue / message broker / event bus** | **None.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. **A pure function has nothing to enqueue** | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §3 |
| **Event stream, webhook, server-initiated push** | **None.** The system is synchronous request-response end to end, and the API never calls `web/` | `component-dependency.md` §6.1, §10, §11 |
| **Background worker / scheduled job** | **None.** No approved source specifies one. The rules are called **synchronously** by the services | SRS §2.1–§2.5 · `components.md` C-9…C-12 |
| **Dead-letter queue / retry queue** | **None — there is no queue to dead-letter into.** D-P1-34 fixes the **scenarios**, not the mechanism | D-P1-34 · RESILIENCY-10 |
| **Circuit breaker** | **None — there is no dependency to break.** RESILIENCY-10's clause is a SHOULD for critical external dependencies and the unit has none | RESILIENCY-10 · `component-dependency.md` §11 constraint 2 |
| **Bulkhead** | **None.** The unit shares no mutable resource and holds no pool. The connection pool is U-1's | RESILIENCY-10 · `nfr-requirements.md` §4 |

---

## 6. Networking Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Does this unit open a network connection?** | **No — and it may not.** No file under `domain/` may import the framework, the database or a repository, so **no socket, no client and no connection string can exist here** | `component-dependency.md` §11 constraint 2 · `unit-of-work.md` §5.5 |
| **Does it publish a port?** | **No.** The only published ports are `web`'s and `api`'s, and the database is never open to `0.0.0.0/0`. The unit is in-process inside `api` | SECURITY-07 · `component-dependency.md` §10 |
| **The network** | **The unit contributes nothing to it.** One Docker Compose network exists, reached by service name, and the unit never touches it | SRS §1.1 · D-P1-31 · `component-dependency.md` §10 |
| **Timeout or retry** | **None.** A pure function makes no external call, so RESILIENCY-10's timeout obligation has **no surface here**. The obligation binds at U-1's pool and at the units that call outward | RESILIENCY-10 · `nfr-requirements.md` §11.2 |
| **Load balancer / API gateway / CDN** | **None — and SECURITY-02 is N/A project-wide.** No load balancer, API gateway or CDN exists in this project | SECURITY-02 · `aidlc-state.md` SECURITY-02 |
| **Where a failure becomes a response** | **C-15 — one place, in U-1.** The rules return a **value** or a **typed domain error** — `ValidationError`, `ConflictError` or `DomainError` — and **never choose a status code** | `component-methods.md` conventions 2 and 3 · `components.md` C-15 · `nfr-requirements.md` §5, §7 |

---

## 7. Monitoring Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Does this unit log?** | **No — the sink is U-1's.** SECURITY-03's centralized log service is U-1's boundary. The rules produce no text and carry no observability surface. **No log line is invented at this unit** | SECURITY-03 · NFR-09 · `nfr-design/logical-components.md` §3 |
| **Does it emit metrics or traces?** | **No.** RESILIENCY-05's metrics and dashboard are project-level with no unit-specific surface, and distributed tracing is **N/A — the architecture is not multi-service** | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| **Does it expose a health probe?** | **No.** RESILIENCY-06's shallow and deep probes are U-1's. The unit has no process to probe and no dependency to verify | RESILIENCY-06 · `nfr-design/logical-components.md` §3 |
| **Is there an alarm at this unit?** | **No.** RESILIENCY-07 is project-level with no unit-specific surface | RESILIENCY-07 · `nfr-requirements.md` §11.2 |
| **Security-event alerting** | **Not this unit's.** SECURITY-14's repeated-authentication-failure, privilege-escalation and authorization-failure events are produced at U-3's boundary and carried by U-1's sink. The rules raise typed errors and nothing else | SECURITY-14 · `nfr-design/logical-components.md` §3 |
| **Incident response and COE** | **Referenced, not re-asked.** Q32 → D-P1-33 fixes a lightweight incident response and COE process for project and demo issues only. Per D-P1-35 it lives **in `aidlc-state.md` only** | D-P1-33 · D-P1-35 · RESILIENCY-15 |
| **Rollback** | **Referenced, not re-asked.** Q29 → D-P1-29 fixes a documented manual rollback. Per D-P1-35 it lives in `aidlc-state.md` only. **The unit holds no data and runs no migration**, so it has no rollback surface of its own | D-P1-29 · D-P1-35 |

---

## 8. Shared Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Is there shared infrastructure?** | **Yes — and this unit contributes none of it.** It runs inside the `api` container, compiled into the same image, and reaches the store only through U-1's repositories when a caller invokes it | D-P1-31 · `component-dependency.md` §2, §10 |
| **The shared artefact** | `aidlc-docs/construction/shared-infrastructure.md` — **one document for all nine units**, because the topology, the network, the volume, the pipeline and the resource-isolation position are shared. **This unit does not author it** | `infrastructure-design.md` Step 6 · D-P1-31 |
| **Multi-tenancy** | **None.** One company, no tenant concept | `brd.md` · `prd.md` §3 |
| **Resource isolation** | **No per-unit isolation, and none is invented.** A unit is an ownership boundary, not a runtime boundary — U-2 and U-7 share `domain/` inside the same `api` process | `unit-of-work.md` §5.5 |
| **CI/CD pipeline** | **Yes — its unit tests run in the pipeline's install → lint → test → build sequence, with no database and no network.** The Playwright `e2e/` suite also runs, with the workflow providing the test database and the application environment | D-P1-28 · D-P1-30 · NFR-15 |
| **What this unit contributes to the pipeline** | **Its own tests and its share of the coverage obligation** — 1 story, 5 acceptance criteria and 5 checkpoints, measured against the mentor's **API 80% / web 65%** thresholds. **Its tests need no database and no network**, which is what makes them the cheapest step in the sequence | NFR-15 · NFR-17 · `component-dependency.md` §11 constraint 7 · mentor Test rule 8 |
| **Secrets manager** | **Not applicable here.** SECURITY-12's secrets discipline binds at U-1 and U-3, which hold credentials. **The unit handles none** | SECURITY-12 · D-P1-19 |
| **Test runner** | **Not chosen at this stage.** Jest or Vitest remains a Construction-stage implementation detail. The property-based testing framework is **`fast-check`**, selected at NFR Requirements; **this stage references it and does not re-decide it** | `tech-stack-decisions.md` §4 · `execution-plan.md` · PBT-09 |

---

## 9. The infrastructure this stage does not introduce

**Each row states what the workflow's categories ask about, and why this unit has none.**

| Component | Introduced? | Why |
|---|---|---|
| **A fourth container** | **No — and none may be introduced** | D-P1-31 fixes three containers, and `component-dependency.md` §11 constraint 9 forbids a fourth. The unit is five files inside `api/` |
| **Queue / message broker / background worker** | **No** | No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system, and **a pure function has nothing to enqueue** |
| **Cache** | **No** | No approved source specifies a cache at any layer. **The year-split's stability is a property (PBT-04), not a cache** |
| **Circuit breaker** | **No** | **There is no dependency to break.** RESILIENCY-10's clause is a SHOULD for critical external dependencies and the unit has none |
| **Bulkhead** | **No** | The unit shares no mutable resource and holds no pool. The connection pool is U-1's |
| **Connection pool** | **No** | The unit opens no connection. The pool is U-1's, and its size is an open parameter there |
| **Migration runner** | **No** | NFR-03's migrations and D-P1-29's reversal scripts bind at U-1's store. **The unit holds no schema** |
| **Health probe** | **No** | The unit exposes no process and no dependency. RESILIENCY-06's shallow and deep probes are U-1's |
| **Log sink** | **No** | The rules produce no log line — they carry no text and produce no screen. SECURITY-03's centralized log service is U-1's boundary |
| **Session store / token denylist / refresh-token mechanism** | **No** | No approved source specifies one at any unit, and a pure rule module has no session concept |
| **Backup component** | **No** | RESILIENCY-12's automated PostgreSQL backup, retention, encryption and test-restore validation bind at U-1's store. The unit holds no data |
| **Secrets manager** | **Not named, and not applicable** | SECURITY-12's secrets discipline binds at U-1 and U-3, which hold credentials. The unit handles none |
| **Observability platform** | **No** | RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are project-level obligations allocated at U-1. **The unit emits no metric, no log and no trace** |
| **Fixture store / test-data service** | **No** | The unit's tests run **with no database and no network**, so no fixture store is needed and none is specified by any approved source |
| **Load balancer / API gateway / CDN** | **No — and SECURITY-02 is N/A project-wide** | No load balancer, API gateway or CDN exists in this project |
| **Container registry / cluster / orchestrator** | **No** | D-P1-31 places container registries, clusters and Kubernetes out of scope |
| **Auto-scaling / HA / multi-region / failover** | **No** | D-P1-26 records no HA, no multi-region and no automated failover; D-P1-31 fixes one instance of each Compose service; D-P1-32 records that regional topology does not apply |

**Sources for this section.** `nfr-design/logical-components.md` §1, §3 · `nfr-design/nfr-design-patterns.md` §2, §4, §6 · `nfr-requirements.md` §2, §3, §4, §5, §11 · `tech-stack-decisions.md` §1, §2, §4 · `components.md` C-9…C-12 · `business-logic-model.md` §7 · SRS §2.1–§2.5, §3.6, §3.7 · `component-dependency.md` §2, §6.1, §10, §11 constraints 2, 7, 9 · D-P1-15, D-P1-25, D-P1-26, D-P1-27, D-P1-28, D-P1-29, D-P1-30, D-P1-31, D-P1-32, D-P1-34 · SECURITY-01, SECURITY-02, SECURITY-03, SECURITY-12, SECURITY-14 · RESILIENCY-05, RESILIENCY-06, RESILIENCY-07, RESILIENCY-10, RESILIENCY-12 · PBT-04 · `aidlc-state.md` SECURITY-02, RESILIENCY-08.

---

## 10. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **A maximum request duration** | D-P1-13 records that none is specified |
| **A complexity bound or a cache for the year-split** | No approved source states one |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **A cloud provider, a region or a cloud service** | No approved source names one; D-P1-31 and D-P1-32 fix a local Compose environment |
| **A container resource limit value, a base image or a version tag** | RESILIENCY-09, SECURITY-09 and SECURITY-10 require the discipline; no approved source fixes the value |
| **A log line, a metric or a trace from `domain/`** | The unit produces no text and carries no observability surface |
| **A queue, a cache, a circuit breaker, a bulkhead, a pool, a probe, a sink or a session store** | No approved source specifies any of them, **and the unit has no dependency to attach one to** |
| **An object, file or document store** | D-P1-15 fixes that no PDF is stored and SRS §3.7 excludes the attachment or document store |
| **Which statuses block an overlap** | **Open Item 27 item 7** — no approved source enumerates them; **the user's call** |
| **`DomainError`'s status mapping** | `component-methods.md` §1.2's typed-error table does not list it — **Open Item 27 item 2** |
| **The PBT generator definitions** | PBT-07 binds at Code Generation |
| **The PBT-01 "Testable Properties" section** | The approved Functional Design artefacts are preserved unchanged by the user's authorization; the gap is **reported**, not filled |
| **The test-runner choice** | Construction-stage implementation detail |
| **The `fast-check` version** | No dependency file is written at this stage |
| **The published `web` and `api` port numbers, and the network name and subnet** | Deployment values with no approved value |
| **Coverage for `POST /api/auth/logout`** | **Open Item 25.** No story, criterion or checkpoint is created, and this stage does not fill the gap |
| **Whether the Gate F endpoint-coverage tables are amended from sixteen to seventeen** | `application-design.md` §8.3 reports them as affected and left unmodified — **the user's call** |
| **Production readiness** | D-P1-25 — completion is an acceptance state, not an operational state |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |

---

## 11. Extension compliance

### 11.1 Security Compliance

| Rule | Status at this unit |
|---|---|
| SECURITY-01 Encryption at rest and in transit | **Not this unit's** — U-1's store. **The unit moves no data of its own** |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 Application-level logging | **Not this unit's** — U-1's boundary; NFR-09 binds project-wide. **No log line is invented here** — the rules produce no text |
| SECURITY-04 HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| SECURITY-05 Input validation | **Not this unit's primary surface** — U-4 owns the 422 contract. The rules return typed errors and never choose a status code |
| SECURITY-06 Least-privilege access policies | **Not this unit's** — U-3's guards. **The unit's contribution is structural**: constraint 2 forbids a `domain/` file importing the framework, the database or a repository, so a rule can never reach past its caller |
| SECURITY-07 Restrictive network configuration | **Not this unit's** — U-1's Compose posture. **The unit opens no connection and publishes no port** |
| SECURITY-08 Application-level access control | **Not this unit's** — U-3's ownership guard. The rules hold no credential and no identity |
| SECURITY-09 Security hardening | **N/A at this stage — not a blocking finding.** Every verification criterion names an artifact Infrastructure Design does not produce and is not authorized to produce. **This is N/A at Infrastructure Design only** — `core-workflow.md` lines 45–46 and `security-baseline.md` line 15. **The rule is not compliant and not resolved.** **The obligations remain allocated and unverified** — U-1's error boundary is the design-time half; the unit's contribution is that it holds no state and no dependency, so there is nothing to harden. **The rule's other sub-requirements — no default credentials, minimal installation, directory listing, patch management — remain unaddressed project-wide and are recorded at `shared-infrastructure.md` §13.1**. **Verification is mandatory at Code Generation (Generation) and Build and Test; a failure there is a blocking security finding** |
| SECURITY-10 Software supply chain | **N/A at this stage — not a blocking finding.** Every verification criterion names an artifact Infrastructure Design does not produce and is not authorized to produce: a committed lock file, a CI/CD or build-instruction scanning step, a dependency inventory, a Dockerfile and a CI configuration. **This is N/A at Infrastructure Design only** — `core-workflow.md` lines 45–46 and `security-baseline.md` line 15. **The rule is not compliant and not resolved.** **The obligations remain allocated and unverified:** NFR-22 requires the lock file committed and packages with no known high or critical holes; SECURITY-10 requires pinned versions, a vulnerability scanner, an SBOM for production deployments, no unused dependencies, official or verified registries only, and no `latest` tags. **No `package.json`, lock file, `Dockerfile` or CI configuration exists**, so no verification criterion can be met and the dependency file is Code Generation's. **The scanner, the SBOM tool and the base image are open parameters**. **Verification is mandatory at Code Generation (Generation) and Build and Test; a failure there is a blocking security finding** |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in rate limiting. **The unit's contribution is the absence of a queue, a cache and a worker**, so no asynchronous surface exists to widen |
| SECURITY-12 Authentication and credential management | **Not this unit's** — U-1 and U-3 hold the credentials. **The unit handles none** |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields (D-P1-24). The rules compute figures and hold no verifiable artifact |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary. The rules raise typed errors, not security events |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15. **The rules never choose a status code**; a typed domain error travels to C-15 and C-15 decides |

**SECURITY-09 and SECURITY-10 are N/A at Infrastructure Design, and neither is compliant.** Every verification criterion of both rules names an artifact this stage does not produce and is not authorized to produce. Under `core-workflow.md` lines 45–46 a rule not applicable to the current stage is marked N/A and *"(this is not a blocking finding)"*; `security-baseline.md` line 15 says the same of N/A. **This is a stage-applicability determination, not a resolution, not a deferral and not a waiver: both rules' obligations remain allocated and unverified, and neither is marked compliant.** **No other rule is non-compliant at this unit.** **Verification of both rules is mandatory at Code Generation (Generation) and Build and Test, and a failure at either stage is a blocking security finding under `security-baseline.md` §Default Enforcement.**

### 11.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 Critical workload identification | **Project-level** — the classification of `api/`, `web/` and PostgreSQL is shared infrastructure, written once |
| RESILIENCY-02 Availability and recovery targets | **Guidance** — answered by Q26 → D-P1-26. **No RTO, no RPO, no guaranteed recovery objective, best-effort recovery.** No target is invented. The unit holds **no state to lose** |
| RESILIENCY-03 Change management process | **Guidance** — answered by Q27 → D-P1-27. **Exempt — N/A**; no CAB, no change gate |
| RESILIENCY-04 Automated deployment and rollback | **Guidance** — answered by Q28 → D-P1-28, Q29 → D-P1-29, Q30 → D-P1-31. **No automated deployment and no automated rollback.** The unit runs no migration and holds no data, so it has no rollback surface |
| RESILIENCY-05 Monitoring and alerting | **Project-level, no unit-specific surface.** The unit emits no metric, no log and no trace. Distributed tracing is **N/A — the architecture is not multi-service** |
| RESILIENCY-06 Health checks | **U-1's** — the shallow and deep probes bind there. **The unit has no process to probe and no dependency to verify** |
| RESILIENCY-07 Resiliency monitoring | **Project-level, no unit-specific surface.** No alarm channel or threshold is fixed by any approved source |
| RESILIENCY-08 Multi-zone and multi-region topology | **N/A project-wide** — no cloud region, cluster or production environment exists (D-P1-25, D-P1-26, D-P1-31, D-P1-32) |
| RESILIENCY-09 Auto-scaling and capacity management | **Guidance** — answered by Q30 → D-P1-31. **No auto-scaling is configured**; the practical expression is container resource limits, whose values are open. **No per-unit quota is specified, and none is invented** |
| RESILIENCY-10 Dependency isolation and circuit breaking | **No surface at this unit.** A pure function makes no external call, so there is no dependency to isolate and none to break. **The obligation binds at U-1's pool** |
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
| **PBT-09** Framework selection | **Compliant — referenced, not re-decided.** `fast-check` was selected and recorded in this unit's `tech-stack-decisions.md` §4. **This stage does not re-open the selection** |
| **PBT-03, -04, -05, -06, -07** | **Applicable at this unit, and they bind at Code Generation — not here.** The property surface is the five properties recorded in `business-logic-model.md` §7 |
| PBT-01, -02, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading, and no component is marked "No PBT properties identified". The property surface exists under a different heading — this unit's `business-logic-model.md` §7, *The property-based surface* — and the full finding with its five-property table is in this unit's `nfr-design-patterns.md` §7.4. **The two tables disagree: §7 carries three rows, §7.4 carries five, adds an overlap-detection property §7 does not have, and reassigns the split-sum property's category from `PBT-01 / PBT-04` to `PBT-01, PBT-03`. Both are preserved unchanged, and which is authoritative is not decided** — see `shared-infrastructure.md` §13.3 and `aidlc-state.md` Open Item 31. **Neither table cites the seven property-category names PBT-01's second criterion requires** — both cite PBT rule IDs. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report.

---

**End of `infrastructure-design.md` for U-2.**
