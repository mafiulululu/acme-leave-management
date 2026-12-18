# Infrastructure Design Plan — U-2 Pure Domain Rules

**Stage:** Construction — Infrastructure Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/infrastructure-design.md`
**Authorized by:** the user's Infrastructure Design authorization of 2026-12-15 — *"Proceed with Construction — Infrastructure Design for the project"*.
**Unit slug:** `u-2-pure-domain-rules` — a **directory-placement choice only**, identical to the one the three previous plans used.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The business rules, as pure functions: the working-day count, the year split, the balance arithmetic, the overlap rule and the lifecycle rule |
| **Owns** | **C-9** Working-Day Engine · **C-10** Balance Engine · **C-11** Overlap Engine · **C-12** Lifecycle Rules |
| **Services** | *(none)* |
| **Transactions** | *(none)* |
| **Depends on** | *(nothing)* |
| **Gate F baseline** | 1 story · 5 acceptance criteria · 5 numbered checkpoints — QA-090 and QA-150 execute here |
| **Unit boundary conditions** | 15 — `unit-of-work.md` §6.3.2 |
| **The logical components this unit maps** | **None.** `u-2-…-nfr-design/logical-components.md` §1 records that the unit names **no logical component** — five pure files under `domain/` |

**Step 1 sources read.** `u-2-…/nfr-design/nfr-design-patterns.md` and `logical-components.md` · `u-2-…/nfr-requirements/nfr-requirements.md` and `tech-stack-decisions.md` · `u-2-…/functional-design/business-logic-model.md`, `business-rules.md`, `domain-entities.md` · `srs.md` §1.1–§1.4, §7.1–§7.4 · `component-dependency.md` §2, §10, §11 · `execution-plan.md` Infrastructure Design rationale · `aidlc-state.md` SECURITY-01…15, RESILIENCY-01…15, the eight closed resiliency decision points · the Security and Resiliency baselines.

**The execution-plan rationale this stage is executing.** `execution-plan.md` records Infrastructure Design as **EXECUTE** — *"the three-container Compose file, the migration strategy, the PostgreSQL volume and backup/restore design (RESILIENCY-12, RESILIENCY-13), the narrow port exposure (SECURITY-07), the health checks (RESILIENCY-06), and the CI/CD validation pipeline (D-P1-28, D-P1-30)."*

**The one scoping question the authorization raised, and how it was answered.** The authorization says *"for the project"*, not *"for all nine units"*. `core-workflow.md` marks Infrastructure Design **CONDITIONAL, per-unit** and `depth-levels.md` requires all of a stage's artefacts when it executes. **All nine units were executed in one continuous execution**, each plan recording `- [x] **Steps 7–9** — held at the nine-unit boundary`. **Surfaced so the user can correct it.**

---

## 2. Steps

- [x] **Step 1** — Analyze the Functional Design and NFR Design artefacts; identify the logical components needing infrastructure
- [x] **Step 2** — Create this plan
- [x] **Step 3** — Generate context-appropriate questions (§3), evaluating **all seven MANDATORY categories**
- [x] **Step 4** — Store this plan
- [x] **Step 5** — Collect and analyze answers (§3)
- [x] **Step 6** — Generate the two mandatory artefacts (§4) and the shared-infrastructure artefact
- [x] **Steps 7–9** — completion message, explicit approval, audit/state recording. **Completed 2026-12-16.** The single completion report was issued once, after U-9; the user explicitly approved Infrastructure Design Gate Step 8 — Option 1, Continue to Next Stage — on 2026-12-16 (`audit.md` Entry 87); the approval is recorded in `aidlc-docs/audit.md` and `aidlc-docs/aidlc-state.md`.

---

## 3. Questions and answers

**Every category is evaluated. None is skipped.** Each answer is read from an approved source or records the reason the unit has no surface of its own. **No infrastructure choice, configuration value or numeric target is invented.**

### 3.1 Deployment Environment

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 1 | What is the deployment target? | **Docker Compose, local demo only.** Kubernetes, clusters, registries and production infrastructure are out of scope. **This unit is deployed as part of the `api` container** — `domain/` sits inside `api/`, not beside it, and D-1 requires that `domain/` depend on nothing | D-P1-31 · D-P1-01 · `component-dependency.md` §2 · `unit-of-work.md` §5.5 |
| 2 | Is a cloud provider selected? | **No, and none may be.** No approved source names AWS, Azure or GCP. The environment is a developer machine running Compose | D-P1-31 · D-P1-32 |
| 3 | Is there a regional topology? | **N/A project-wide** — RESILIENCY-08, no cloud region (D-P1-32) | RESILIENCY-08 · D-P1-32 |
| 4 | Does this unit add an environment? | **No.** It is five TypeScript files compiled into the `api` image. It has no Dockerfile, no compose service and no environment of its own | D-P1-31 · `unit-of-work.md` §5.3 |
| 5 | Does the unit read environment configuration? | **No.** A pure rule module reads no configuration, no secret and no environment variable. The `domain/` files import nothing from the framework, the database or a repository | `component-dependency.md` §11 constraint 2 · `unit-of-work.md` §5.5 · D-1, D-3 |

### 3.2 Compute Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 6 | Does this unit add a container? | **No — and no fourth container may be introduced.** The unit is in-process inside `api` | D-P1-31 · `component-dependency.md` §11 constraint 9 |
| 7 | Does it add a process, worker or thread? | **No.** No approved source specifies a worker, a thread pool or a background process anywhere in the system | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §3 |
| 8 | Is there a resource limit for this unit? | **No per-unit limit, and none is invented.** A unit is an **ownership boundary, not a runtime boundary** — U-2 and U-7 share `domain/`, and U-4…U-7 share the `api` process. Container resource limits are a **project-level open parameter** | `unit-of-work.md` §5.5 · RESILIENCY-09 |
| 9 | Is there a sizing target? | **No.** D-P1-23 records that no performance target is defined | D-P1-23 |
| 10 | Does the unit's test execution need a runtime? | **A test runner, and nothing else.** The unit tests run **away from the database and the network** — NFR-15 and mentor Test rule 2. **The runner choice — Jest or Vitest — is a Construction-stage implementation detail**, and the PBT framework is `fast-check` | NFR-15 · `component-dependency.md` §11 constraint 7 · `tech-stack-decisions.md` §4 |

### 3.3 Storage Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 11 | Does this unit persist anything? | **No.** A pure rule module holds no state, opens no connection and has no failure mode of its own. **The six repositories and the connection pool are U-1's** | `nfr-requirements.md` §11.2 · `nfr-design/logical-components.md` §1, §3 |
| 12 | Does it need the database at run time? | **No — and it may not reach it.** No file under `domain/` may import the framework, the database or a repository. The unit's own tests run **with no database and no network** | `component-dependency.md` §11 constraints 2, 7 · NFR-15 |
| 13 | Is a volume, backup or restore relevant here? | **No.** RESILIENCY-12 and RESILIENCY-13 bind at U-1's store. The unit holds no data of its own | RESILIENCY-12, RESILIENCY-13 · `nfr-design/logical-components.md` §3 |
| 14 | Is encryption at rest or in transit relevant here? | **No — the unit moves no data.** SECURITY-01's obligations bind at the store, which is U-1's | SECURITY-01 · `nfr-design/logical-components.md` §3 |

### 3.4 Messaging Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 15 | Does this unit enqueue, publish or consume? | **No.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. A pure function has nothing to enqueue | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §3 |
| 16 | Is there an event stream, webhook or push? | **No.** The system is synchronous request-response end to end | `component-dependency.md` §6.1, §10, §11 |

### 3.5 Networking Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 17 | Does this unit open a network connection? | **No — and it may not.** No file under `domain/` may import the framework, the database or a repository, so no socket, no client and no connection string can exist here | `component-dependency.md` §11 constraint 2 · `unit-of-work.md` §5.5 |
| 18 | Does it publish a port? | **No.** The only published ports are `web`'s and `api`'s, and the database is never open to `0.0.0.0/0` | SECURITY-07 · `component-dependency.md` §10 |
| 19 | Is there a timeout or retry relevant to this unit? | **No.** A pure function makes no external call, so RESILIENCY-10's timeout obligation has no surface here. The obligation binds at U-1's pool and at the units that call outward | RESILIENCY-10 · `nfr-requirements.md` §11.2 |

### 3.6 Monitoring Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 20 | Does this unit log? | **No — the sink is U-1's.** SECURITY-03's centralized log service is U-1's boundary. **No log line is invented at this unit** | SECURITY-03 · `nfr-design/logical-components.md` §3 |
| 21 | Does it emit metrics or traces? | **No.** RESILIENCY-05's metrics and dashboard are project-level with no unit-specific surface, and distributed tracing is **N/A — the architecture is not multi-service** | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| 22 | Does it expose a health probe? | **No.** RESILIENCY-06's shallow and deep probes are U-1's. The unit has no process to probe | RESILIENCY-06 · `nfr-design/logical-components.md` §3 |
| 23 | Is there an alarm at this unit? | **No.** RESILIENCY-07 is project-level with no unit-specific surface | RESILIENCY-07 · `nfr-requirements.md` §11.2 |

### 3.7 Shared Infrastructure

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 24 | Does this unit use shared infrastructure? | **Yes — and it contributes none.** It runs inside the `api` container, compiled into the same image, and reaches the store only through U-1's repositories when a caller invokes it | D-P1-31 · `component-dependency.md` §2, §10 |
| 25 | Is multi-tenancy relevant? | **No.** One company, no tenant concept | `brd.md` · `prd.md` §3 |
| 26 | Is there a resource-isolation strategy for this unit? | **No per-unit isolation, and none is invented.** A unit is an ownership boundary, not a runtime boundary | `unit-of-work.md` §5.5 |
| 27 | Does the CI pipeline exercise this unit? | **Yes — its unit tests run in the pipeline's install → lint → test → build sequence, with no database and no network.** The Playwright `e2e/` suite also runs, with the workflow providing the test database and the application environment | D-P1-28 · D-P1-30 · NFR-15 |

### 3.8 The question this stage did not ask, and why

**No clarification file was created.** Every unresolved item is an open parameter whose obligation is already fixed by an approved source, and none blocks the design. **The eight resiliency decision points Q26–Q33 were not re-asked** — they are closed as D-P1-26 … D-P1-34 and this stage references them.

---

## 4. Artefacts generated

| Artefact | Path |
|----------|------|
| The unit's infrastructure design | `aidlc-docs/construction/u-2-pure-domain-rules/infrastructure-design/infrastructure-design.md` |
| The unit's deployment architecture | `aidlc-docs/construction/u-2-pure-domain-rules/infrastructure-design/deployment-architecture.md` |
| The shared infrastructure | `aidlc-docs/construction/shared-infrastructure.md` — **one document for all nine units** |

---

**End of `u-2-pure-domain-rules-infrastructure-design-plan.md`.**
