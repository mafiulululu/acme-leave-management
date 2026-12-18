# Deployment Architecture — U-2 Pure Domain Rules

**Stage:** Construction — Infrastructure Design
**Unit:** U-2 Pure Domain Rules
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-2-pure-domain-rules-infrastructure-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-2-pure-domain-rules/infrastructure-design/infrastructure-design.md`
**Owns:** **C-9** Working-Day Engine · **C-10** Balance Engine · **C-11** Overlap Engine · **C-12** Lifecycle Rules
**Services:** *(none)* · **Transactions:** *(none)* · **Depends on:** *(nothing)*

> This document records **where this unit deploys and what it reaches**. It creates **no requirement, no decision and no target**. The topology below is read from approved artefacts and closed decisions, and cited. Where an approved source is silent, the silence is recorded rather than filled. The shared topology itself is written once, for all nine units, in `aidlc-docs/construction/shared-infrastructure.md`.

---

## 1. Where this unit deploys

**Inside the `api` container — as five files, and nowhere else.**

| | |
|---|---|
| **The container** | **`api`** — the NestJS application, the `domain/` package, the six repositories and the in-process renderer |
| **What this unit contributes to it** | **Five files under `domain/`** — `working-days.ts` · `year-split.ts` · `balance-rules.ts` · `overlap-rules.ts` · `lifecycle-rules.ts`. All are compiled into the same `api` image |
| **The container count** | **Three — `web`, `api` and PostgreSQL — and no fourth.** `e2e/` is not a container. This unit adds none |
| **The environment** | **The local demo environment only**, started by `docker compose up`. Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope |
| **The logical components' place** | **There are none.** The unit maps **no** logical component — no queue, no cache, no pool, no probe, no sink. `nfr-design/logical-components.md` §1 records the absence with its reason |
| **How the unit is reached** | **By a function call, and nothing else.** The services import the rule modules and call them directly. There is no interface, no adapter and no indirection layer |
| **How the unit reaches the store** | **It does not.** No file under `domain/` may import the framework, the database or a repository. The unit reaches PostgreSQL only **through U-1's repositories, when a caller invokes it** |
| **What the unit holds** | **Nothing.** No state, no connection, no configuration, no secret, no environment variable, no clock of its own |
| **Where a failure becomes a response** | **C-15, in U-1.** The rules return a **value** or a **typed domain error** and never choose a status code |

**Sources.** D-P1-31 · D-P1-01 · SRS §1.1, §7.1 · `component-dependency.md` §2, §10, §11 constraints 2, 7, 9 · `unit-of-work.md` §3.2, §5.3, §5.5 · `nfr-design/logical-components.md` §1, §2, §3 · `nfr-requirements.md` §5, §7, §8, §11 · `components.md` C-9…C-12 · `component-methods.md` conventions 2 and 3 · D-1, D-3 · NFR-15.

---

## 2. The deployment topology

```
                        the developer machine  (the host)
  +--------------------------------------------------------------------+
  |                                                                    |
  |   published ports                                                  |
  |                                                                    |
  |     web        ->  the browser's port, and the port e2e/ drives    |
  |     api        ->  for web/ and for e2e/                           |
  |     PostgreSQL ->  never open to 0.0.0.0/0                         |
  |                                                                    |
  +--------------------------------------------------------------------+
            |                                        |
            v                                        v
  +-----------------------+              +--------------------------------+
  |  web  container       |              |  api  container                |
  |                       |              |                                |
  |  Next.js              |              |  NestJS + domain/ + the six    |
  |  W-1 ... W-5          |              |  repositories + the renderer   |
  |                       |              |                                |
  |  holds no database    |              |  S-1 ... S-7  (the callers)    |
  |  credential           |              |        |                       |
  |                       |              |        |  a function call      |
  |  x  no working-day    |              |        v                       |
  |     function          |              |  >>> U-2 runs here <<<         |
  |                       |              |                                |
  |  x  no year-split     |              |  +--------------------------+  |
  |                       |              |  |  domain/                 |  |
  |  x  no balance rule   |              |  |                          |  |
  |                       |              |  |  working-days.ts   C-9   |  |
  |  x  no overlap rule   |              |  |  year-split.ts     C-9   |  |
  |                       |              |  |  balance-rules.ts  C-10  |  |
  |  x  no lifecycle rule |              |  |  overlap-rules.ts  C-11  |  |
  |                       |              |  |  lifecycle-rules.ts C-12 |  |
  |  x  no shared package |              |  |                          |  |
  |     with api/         |              |  |  pure functions over      | |
  |                       |              |  |  in-memory values         | |
  |                       |              |  |                          |  |
  |                       |              |  |  no I/O  -  no state      | |
  |                       |              |  |  no connection            | |
  |                       |              |  +--------------------------+  |
  |                       |              |        |                       |
  |                       |              |        v                       |
  |                       |              |  a value, or a typed error     |
  |                       |              |        |                       |
  |                       |              |        v                       |
  |                       |              |  every failure -> C-15 -> the  |
  |                       |              |  response                      |
  |                       |              |                                |
  |                       |              |  x  no pool   (U-1's)          |
  |                       |              |  x  no sink   (U-1's)          |
  |                       |              |  x  no probe  (U-1's)          |
  |                       |              |  x  no runner (U-1's)          |
  +-----------------------+              +--------------------------------+
            |                                        |
            +------------------+---------------------+
                               |
                               v
              the Docker Compose network, by service name
                               |
                               v
                    +---------------------------------+
                    |  PostgreSQL  container          |
                    |                                 |
                    |  the only container with a      |
                    |  database                       |
                    |                                 |
                    |  x  never open to 0.0.0.0/0     |
                    |  x  not reachable from web/     |
                    |  x  not reachable from e2e/     |
                    |                                 |
                    |  x  NEVER reached from domain/  |
                    +---------------------------------+
```

**An `x` marks a path that does not exist and may not be introduced.** The three `x` marks on PostgreSQL are the three network constraints the Construction stage inherits — the database is never published to `0.0.0.0/0`, `web/` holds no database credential, and `e2e/` may not reach past the authorization layer — **plus this unit's own: `domain/` may never reach the database at all.** The six `x` marks inside `web` are **this unit's defining constraint** — the working-day rule, the year split, the balance rule, the overlap rule and the lifecycle rule are **backend-only**, and there is **no shared package between `api/` and `web/`**. The four `x` marks at the foot of `api` are the four logical components this unit does **not** own — the pool, the sink, the probe and the migration runner are all U-1's.

| Integration fact | Position | Source |
|---|---|---|
| **How many containers** | **Three — `web`, `api` and PostgreSQL — and no fourth.** `e2e/` is not a container; it runs from the host or a test runner against the published `web` port | D-P1-31 · D-P1-01 · `component-dependency.md` §10, §11 constraint 9 |
| **Where this unit runs** | **Inside the `api` container.** `domain/` sits **inside** `api/`, not beside it, and the five files are compiled into the same image. **No fourth container may be introduced** | D-P1-31 · `component-dependency.md` §10, §11 constraint 9 · `unit-of-work.md` §5.3, §5.5 |
| **Where the five rule files run** | **In-process inside `api`, as an imported module.** There is no interface, no adapter and no indirection layer — the services call the rules **directly** | `component-dependency.md` §11 · `components.md` C-9…C-12 · `services.md` §4, §5 |
| **What comes back from a rule** | **A value, or a typed domain error** — `ValidationError`, `ConflictError` or `DomainError`. **The rules never choose a status code** | `component-methods.md` conventions 2 and 3 · `nfr-requirements.md` §5, §7 |
| **Where a failure becomes a response** | **C-15 — one place, in U-1.** The typed error travels to C-15 and C-15 decides the status | `components.md` C-15 · `component-methods.md` §1.1, §1.2 · SECURITY-15 |
| **How this unit reaches the store** | **It does not, and it may not.** No file under `domain/` may import the framework, the database or a repository. **The unit reaches PostgreSQL only through U-1's repositories, when a caller invokes it** | `component-dependency.md` §11 constraint 2 · D-1, D-3 · `unit-of-work.md` §5.5 |
| **Why the browser cannot run these rules** | **There is no shared package between `api/` and `web/`.** The working-day rule is **backend-only**, so the browser never computes a figure the API did not send | `application-design.md` §6.10 · `component-dependency.md` §11 constraint 8 · `unit-of-work.md` §6.3.2 |
| **What this unit holds** | **Nothing.** No state, no connection, no configuration, no secret, no environment variable, no clock of its own | `component-dependency.md` §11 constraint 2 · `components.md` C-9…C-12 · `nfr-design/logical-components.md` §2 |
| **What the two checkpoints here need** | **A test runner, and nothing else.** **QA-090** `qa_e03_s8_exactly_four_statuses` and **QA-150** `qa_e04_s10_decider_never_equals_owner` — the register's two `*(model)*` rows — run **in this unit**, **with no database and no network**. They do not run in U-9 | `unit-of-work.md` §6.2, §6.3.2 · `qa-checkpoints.md` §2 · NFR-15 · `component-dependency.md` §11 constraint 7 |
| **Why the absence of infrastructure is structural** | Constraint 2 forbids a `domain/` file importing the framework, the database or a repository. **A module that may import nothing external cannot hold a component that requires one.** This is what makes NFR-15's *"away from the database and the network"* **structurally true** here rather than merely intended | `component-dependency.md` §11 constraint 2 · NFR-15 · `nfr-design/logical-components.md` §1 |
| **The network** | **The unit contributes nothing to it.** One Docker Compose network exists, reached by service name, and the unit never touches it | SRS §1.1 · D-P1-31 · `component-dependency.md` §10 |
| **The database port** | **Never open to `0.0.0.0/0`.** Published to the host only if the local demo needs it | SECURITY-07 · SRS §1.1 · `component-dependency.md` §10, §11 constraint 5 |
| **The published port numbers** | **Deployment values with no approved value.** Neither the `web` port number nor the `api` port number is fixed by any approved source | D-P1-31 · `component-dependency.md` §10 |
| **The start command** | **`docker compose up`, and the Dockerfile and compose file must build.** The unit contributes nothing to it | NFR-04 · SRS §7.1 |
| **What does not exist** | **No message bus, no event stream, no webhook and no server-initiated push.** The system is synchronous request-response end to end | `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §2 |
| **What the CI pipeline runs** | **Install → lint → tests → build**, plus the Playwright `e2e/` suite, with the workflow providing the test database and the application environment. **This unit's tests need neither** — they run with no database and no network | D-P1-28 · D-P1-30 · NFR-15 · `aidlc-state.md` Open Item 10 |

---

## 3. What this unit adds to the topology

| Added | What it is | Where it runs |
|---|---|---|
| **`domain/working-days.ts`** | **C-9** Working-Day Engine — the working-day count | In-process inside `api` |
| **`domain/year-split.ts`** | **C-9** Working-Day Engine — the year split | In-process inside `api` |
| **`domain/balance-rules.ts`** | **C-10** Balance Engine — the balance arithmetic | In-process inside `api` |
| **`domain/overlap-rules.ts`** | **C-11** Overlap Engine — the overlap rule | In-process inside `api` |
| **`domain/lifecycle-rules.ts`** | **C-12** Lifecycle Rules — the lifecycle rule | In-process inside `api` |
| **Its share of the coverage obligation** | 1 story, 5 acceptance criteria and 5 checkpoints, measured against the mentor's **API 80% / web 65%** thresholds | In the CI pipeline's test step — **with no database and no network** |

**That is the whole of it.** The unit adds **no container, no port, no volume, no network, no queue, no cache, no worker, no store, no probe, no sink and no configuration value.** It is five TypeScript files compiled into an image that already exists, and it is reached by a function call.

**Sources.** `unit-of-work.md` §3.2, §5.3, §5.6 · `components.md` C-9…C-12 · `component-methods.md` conventions 2 and 3 · `business-logic-model.md` §1, §7 · `tech-stack-decisions.md` §1, §2, §4 · `nfr-design/logical-components.md` §1, §2 · NFR-15, NFR-17 · `nfr-requirements.md` §8.

---

## 4. What this unit does not add

| Not added | Why |
|---|---|
| **A fourth container** | D-P1-31 fixes three, and `component-dependency.md` §11 constraint 9 forbids a fourth. The unit is five files inside `api/` |
| **A published port** | The only published ports are `web`'s and `api`'s. The unit is in-process inside `api` |
| **A database connection, driver or credential** | **Constraint 2 forbids a `domain/` file importing the framework, the database or a repository.** The `api` container is the only one that opens a database connection, and inside it the connection is U-1's pool |
| **A process, a worker, a thread pool or a scheduler** | No approved source specifies a worker, a thread pool or a background process anywhere in the system. **A pure function has nothing to schedule** |
| **A per-unit resource limit** | A unit is an **ownership boundary, not a runtime boundary** — U-2 and U-7 share `domain/`, and U-4 … U-7 share the `api` process. Container resource limits are a project-level open parameter |
| **A queue, broker, worker or scheduled job** | No approved source specifies one anywhere in the system, and **a pure function has nothing to enqueue** |
| **A cache** | No approved source specifies a cache at any layer. **The year-split's stability is a property (PBT-04), not a cache** |
| **A circuit breaker or a bulkhead** | **There is no dependency to break and no pool to isolate.** RESILIENCY-10's clauses are SHOULDs for critical external dependencies, and the unit has none |
| **A session store, token denylist or refresh-token mechanism** | No approved source specifies one at any unit, and **a pure rule module has no session concept** |
| **A log line, a metric or a trace** | The rules produce no text and carry no observability surface. **The log sink is U-1's**, and no log line is invented here |
| **A health probe** | The unit exposes no process and no dependency. RESILIENCY-06's shallow and deep probes are U-1's |
| **A migration runner or a schema** | NFR-03's migrations and D-P1-29's reversal scripts bind at U-1's store. **The unit holds no schema** |
| **A volume, a backup or a restore procedure** | The unit holds no data of its own. RESILIENCY-12 and RESILIENCY-13 bind at U-1's store |
| **An encryption configuration** | **The unit moves no data.** SECURITY-01's obligations bind at the store, which is U-1's |
| **A secrets manager or a credential** | SECURITY-12's secrets discipline binds at U-1 and U-3, which hold credentials. **The unit handles none** |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one, and the unit emits no metric, no log and no trace |
| **An object, file or document store** | D-P1-15 fixes that no PDF is stored and SRS §3.7 excludes the attachment or document store. The rules produce values, not documents |
| **A shared package with `web/`** | **There is no shared package between `api/` and `web/`.** The working-day rule is backend-only, and constraint 8 forbids `e2e/` importing `api/` internals |
| **A fixture store or test-data service** | The unit's tests run **with no database and no network**, so no fixture store is needed and none is specified by any approved source |
| **A deployment step** | D-P1-28 fixes the pipeline as validation only. There is no deployment step, no environment secret and no production infrastructure |

---

## 5. What this document does not decide

| Not decided | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **A maximum request duration** | D-P1-13 records that none is specified |
| **A complexity bound or a cache for the year-split** | No approved source states one |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **A cloud provider, a region or a cloud service** | No approved source names one; D-P1-31 and D-P1-32 fix a local Compose environment |
| **A container resource limit value, a base image or a version tag** | RESILIENCY-09, SECURITY-09 and SECURITY-10 require the discipline; no approved source fixes the value |
| **The published `web` and `api` port numbers, and the network name and subnet** | Deployment values with no approved value |
| **Which statuses block an overlap** | **Open Item 27 item 7** — no approved source enumerates them; **the user's call** |
| **`DomainError`'s status mapping** | `component-methods.md` §1.2's typed-error table does not list it — **Open Item 27 item 2** |
| **The PBT generator definitions** | PBT-07 binds at Code Generation |
| **The PBT-01 "Testable Properties" section** | The approved Functional Design artefacts are preserved unchanged by the user's authorization; the gap is **reported**, not filled |
| **The test-runner choice** | Construction-stage implementation detail. The PBT framework is `fast-check`, selected at NFR Requirements; **this stage references it and does not re-decide it** |
| **The `fast-check` version** | No dependency file is written at this stage |
| **A log line, a metric or a trace from `domain/`** | The unit produces no text and carries no observability surface |
| **A queue, a cache, a circuit breaker, a bulkhead, a pool, a probe, a sink or a session store** | No approved source specifies any of them, **and the unit has no dependency to attach one to** |
| **The file paths of the five `domain/` files** | `components.md` names the five modules; **no approved document fixes their exact file paths** — the layout is Construction's |
| **Coverage for `POST /api/auth/logout`** | **Open Item 25.** No story, criterion or checkpoint is created, and this document does not fill the gap |
| **Whether the Gate F endpoint-coverage tables in `stories.md` §10 and `qa-checkpoints.md` §5 are amended from sixteen to seventeen** | `application-design.md` §8.3 reports them as affected and left unmodified — **the user's call** |
| **The shared topology's single authoritative statement** | It is written once, for all nine units, in `aidlc-docs/construction/shared-infrastructure.md`. This document states the unit's place in it and does not restate it |
| **Production readiness** | D-P1-25 — completion is an acceptance state, not an operational state |
| **Change management** | D-P1-27 — exempt, N/A |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage maps components onto a topology; it never creates a rule |

---

**End of `deployment-architecture.md` for U-2.**
