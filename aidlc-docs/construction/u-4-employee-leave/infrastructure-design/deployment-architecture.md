# Deployment Architecture — U-4 Employee Leave

**Stage:** Construction — Infrastructure Design
**Unit:** U-4 Employee Leave
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-4-employee-leave-infrastructure-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-4-employee-leave/infrastructure-design/infrastructure-design.md`
**Owns:** **C-4** Leave Requests (employee) · **C-5** Balances (employee) · **S-3** `EmployeeRequestsService` · **S-4** `EmployeeBalancesService`
**Transactions:** **T-1** Submission · **T-3** Cancellation · **Depends on:** U-1, U-2, U-3

> This document records **where this unit deploys and what it reaches**. It creates **no requirement, no decision and no target**. The topology below is read from approved artefacts and closed decisions, and cited. Where an approved source is silent, the silence is recorded rather than filled. The shared topology itself is written once, for all nine units, in `aidlc-docs/construction/shared-infrastructure.md`.

---

## 1. Where this unit deploys

**Inside the `api` container — and nowhere else.**

| | |
|---|---|
| **The container** | **`api`** — the NestJS application, the `domain/` package, the six repositories and the in-process renderer |
| **What this unit contributes to it** | **C-4** and **C-5**'s boundary and service modules, **S-3** and **S-4**, and the two transaction boundaries **T-1** and **T-3**. All are compiled into the same `api` image |
| **The container count** | **Three — `web`, `api` and PostgreSQL — and no fourth.** `e2e/` is not a container. This unit adds none |
| **The environment** | **The local demo environment only**, started by `docker compose up`. Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope |
| **The logical component's place** | The **validation pipe** runs **in-process inside `api`, at the boundary** — before a request body reaches a rule or a repository. There is no gateway and no edge to validate at |
| **How the unit is reached** | Through the **`api` container's published port**, exactly as every other API unit is. The unit publishes no port of its own |
| **How the unit reaches the store** | **Only through U-1's repositories.** The unit opens no database connection, holds no connection string and holds no credential |

**Sources.** D-P1-31 · D-P1-01 · SRS §1.1, §7.1 · `component-dependency.md` §10, §11 constraints 4, 9 · `unit-of-work.md` §3.4, §5.3, §5.5 · `nfr-design/logical-components.md` §1, §2 · `nfr-requirements.md` §5.4, §11.1.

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
  +-----------------------+            +--------------------------------+
  |  web  container       |            |  api  container                |
  |                       |            |                                |
  |  Next.js              |   HTTP     |  NestJS + domain/ + the six    |
  |  W-1 ... W-5          |  /api ---> |  repositories + the renderer   |
  |                       |            |                                |
  |  holds no database    |            |  >>> U-4 runs here <<<         |
  |  credential           |            |                                |
  |                       |            |  the validation pipe, at the   |
  |  x  no working-day    |            |  boundary, before any rule     |
  |     function          |            |  or repository                 |
  |                       |            |                                |
  |  x  no database       |            |  S-3 EmployeeRequestsService   |
  |     connection        |            |  S-4 EmployeeBalancesService   |
  |                       |            |                                |
  +-----------------------+            |  T-1 Submission                |
            |                          |  T-3 Cancellation              |
            |                          |                                |
            |                          |  every failure -> C-15 -> the  |
            |                          |  response                      |
            |                          |                                |
            |                          |  x  no code path here writes   |
            |                          |     used_days                  |
            |                          +--------------------------------+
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
                    +---------------------------------+
```

**An `x` marks a path that does not exist and may not be introduced.** The three `x` marks on PostgreSQL are the three network constraints the Construction stage inherits — the database is never published to `0.0.0.0/0`, `web/` holds no database credential, and `e2e/` may not reach past the authorization layer. The `x` inside `web` is the backend-only working-day rule. The `x` inside `api` is the one write this unit must never make.

| Integration fact | Position | Source |
|---|---|---|
| **How many containers** | **Three — `web`, `api` and PostgreSQL — and no fourth.** `e2e/` is not a container; it runs from the host or a test runner against the published `web` port | D-P1-31 · D-P1-01 · `component-dependency.md` §10, §11 constraint 9 |
| **Where this unit runs** | **Inside the `api` container.** C-4, C-5, S-3 and S-4 are `api/` components compiled into the same image. **No fourth container may be introduced** | D-P1-31 · `component-dependency.md` §10, §11 constraint 9 · `unit-of-work.md` §5.3 |
| **Where the validation pipe runs** | **In-process inside `api`, at the boundary** — before the body reaches a rule or a repository. That is what makes the **422 contract** this unit's. **No client-side rule is invented** | `nfr-design/logical-components.md` §1, §2 · `tech-stack-decisions.md` §2 · NFR-07 · SECURITY-05 |
| **How the browser reaches this unit** | **`web/` calls `api` over HTTP on the internal service name.** The API never calls `web/`; there is no callback, no webhook and no server-initiated push | `component-dependency.md` §6.1, §10, §11 |
| **How this unit reaches the store** | **Through U-1's repositories only.** The `api` container is the only one that opens a database connection, and inside it the connection is U-1's pool. **This unit opens none of its own** | SRS §1.1 · `component-dependency.md` §11 constraint 4 · `nfr-design/logical-components.md` §1, §3 |
| **What wraps the writes** | **T-1 Submission** and **T-3 Cancellation** — a failed check rolls the whole transaction back. T-1 encloses the overlap test, the per-year sufficiency test, the request insert and the split-row inserts, and nothing else; **no balance row is touched** | `services.md` §5.1, §5.3 · `component-dependency.md` §11 constraint 10 · `unit-of-work.md` §6.3.4 rows 1, 3, 5 |
| **What this unit may never write** | **`used_days`.** U-4 reads the balance in `preview`, `submit` and `listOwn`; the only write in the system is in U-5 | `business-rules.md` §1 row 14 · `unit-of-work.md` §3.4, §6.3.4 row 14 · SR-03 |
| **Where a failure becomes a response** | **C-15 — one place, in U-1.** No service chooses a status code; the boundary and C-15 do | `components.md` C-15 · `component-methods.md` §1.2, §1.3 · `business-logic-model.md` §8 |
| **The guard** | **U-3's** — the ownership guard, consumed here. It is applied twice: at the route boundary and inside the service immediately before a write. A record the caller may not see answers **404, not 403** | SECURITY-08 · SRS §2.1, §2.3 · `component-methods.md` §3 · `business-rules.md` §5.2, §5.3 |
| **The database port** | **Never open to `0.0.0.0/0`.** Published to the host only if the local demo needs it | SECURITY-07 · SRS §1.1 · `component-dependency.md` §10, §11 constraint 5 |
| **The network** | **One Docker Compose network**, reached **by service name**. No approved source names the network or fixes a subnet | SRS §1.1 · D-P1-31 · `component-dependency.md` §10 |
| **The published port numbers** | **Deployment values with no approved value.** The `web` port number is carried as an open parameter; no approved source fixes it | `aidlc-state.md` Open Item 29 · D-P1-31 |
| **What does not exist** | **No message bus, no event stream, no webhook and no server-initiated push.** The system is synchronous request-response end to end | `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §2, §3 |
| **What the CI pipeline runs** | **Install → lint → tests → build**, plus the Playwright `e2e/` suite, with the workflow providing the test database and the application environment. **Validation only — no deployment, no deployment credentials, no production infrastructure.** The CI database is a **CI service container**, not a fourth application container | D-P1-28 · D-P1-30 · SRS §7.1 · `aidlc-state.md` Open Item 10 |

---

## 3. What this unit adds to the topology

| Added | What it is | Where it runs |
|---|---|---|
| **C-4 and C-5's boundary and service modules** | The employee's own leave requests and the employee's own balances — **six endpoints** | In-process inside `api` |
| **S-3 `EmployeeRequestsService`** | `listOwn`, `getOwn`, `preview`, `submit`, `cancel` | In-process inside `api` |
| **S-4 `EmployeeBalancesService`** | `listOwn` | In-process inside `api` |
| **The validation pipe** | The boundary component that validates every request body before it reaches a rule or a repository, and that owns the **422 contract** — the payload is `{ code, message, field? }` | In-process inside `api`, at the boundary |
| **T-1 Submission** | The overlap test, the per-year sufficiency test, the request insert and the split-row inserts — and nothing else | An in-process transaction boundary opened by `submit` |
| **T-3 Cancellation** | The pending check and the status write — and nothing else | An in-process transaction boundary opened by `cancel` |
| **Its share of the coverage obligation** | With **106** acceptance criteria, the largest share in the project, measured against the mentor's **API 80% / web 65%** thresholds | In the CI pipeline's test step |

**That is the whole of it.** The unit adds **no container, no port, no volume, no network, no queue, no cache, no worker and no configuration value.** It is TypeScript compiled into an image that already exists.

**Sources.** `unit-of-work.md` §3.4, §5.3 · `business-logic-model.md` §1, §5, §6 · `tech-stack-decisions.md` §2, §4 · `nfr-design/logical-components.md` §1 · NFR-17 · `nfr-requirements.md` §8.

---

## 4. What this unit does not add

| Not added | Why |
|---|---|
| **A fourth container** | D-P1-31 fixes three, and `component-dependency.md` §11 constraint 9 forbids a fourth. `e2e/` is not a container |
| **A published port** | The only published ports are `web`'s and `api`'s. The unit is in-process inside `api` |
| **A database connection, driver or credential** | The `api` container is the only one that opens a database connection, and inside it the connection is U-1's pool |
| **A queue, broker, worker or scheduled job** | No approved source specifies one anywhere in the system. Every mutating endpoint on the approved surface is a synchronous `POST` |
| **A cache** | No approved source specifies a cache at any layer. The unit's structural choice is one shared calculation path, not a cache |
| **A circuit breaker or a separate bulkhead** | RESILIENCY-10's clauses are SHOULDs, and the unit's only external dependency is PostgreSQL, reached in-process through U-1. No approved source specifies either |
| **A session store, token denylist or refresh-token mechanism** | No approved source specifies one, and the unit holds no session state. Logout revokes nothing |
| **A log sink, a health probe or an alarm** | All three are U-1's. **No log line is invented at this unit** |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one |
| **A secrets-manager product** | The unit handles no credential, and no product is named by any approved source |
| **An object, file or document store** | D-P1-15 fixes that no PDF is stored, SRS §3.7 excludes the attachment or document store, and **this unit contains no letter component** — U-7 depends on U-4, and the dependency never runs the other way |
| **Auto-scaling, HA, multi-region or failover** | D-P1-26 records no HA, no multi-region and no automated failover; D-P1-31 fixes one instance of each service; D-P1-32 records that regional topology does not apply |
| **A fixture store or test-data service** | D-P1-30 records that the workflow must provide the test database and the application environment; no fixture store, snapshot mechanism or test-data service is specified by any approved source |
| **A deployment step** | D-P1-28 fixes the pipeline as validation only. There is no deployment step, no environment secret and no production infrastructure |

---

## 5. What this document does not decide

| Not decided | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **A cloud provider, a region or a cloud service** | No approved source names one; D-P1-31 and D-P1-32 fix a local Compose environment |
| **The published `web` port number, the network name and subnet, and the CORS origin value** | Deployment values with no approved value |
| **The request body size limit and field-length ceilings** | SECURITY-05 requires both; no approved value |
| **The default `pageSize` and its maximum** | No approved value |
| **Which sort fields the lists accept** | SRS §2.1 requires sortability; no approved source names a field |
| **A rate limit or debounce on the preview endpoint** | No approved source places one |
| **The index strategy** | Carried from U-6 — no approved source names an index |
| **What the endpoint answers when a touched year has no balance row** | INV-2 makes it a seed precondition and SR-06 gives no runtime insert path; **no refusal is invented** |
| **Why `preview` reads `LeaveRequestRepository.listByEmployee`** | `services.md` §4.3 lists the read but no `Calls` row explains it |
| **`DomainError`'s status mapping** | Carried from U-2 — Open Item 27 item 2 |
| **Which statuses block an overlap** | Carried from U-2 — Open Item 27 item 7; **the user's call** |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **The file paths of C-4, C-5, S-3 and S-4 inside `api/`** | `unit-of-work.md` §5.3 records that no approved document fixes them; the file layout is Construction's |
| **The test-runner choice** | Construction-stage implementation detail. The PBT framework is `fast-check`, selected at NFR Requirements; **this stage references it and does not re-decide it** |
| **The shared topology's single authoritative statement** | It is written once, for all nine units, in `aidlc-docs/construction/shared-infrastructure.md`. This document states the unit's place in it and does not restate it |
| **Production readiness** | D-P1-25 — completion is an acceptance state, not an operational state |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage maps components onto a topology; it never creates a rule |

---

**End of `deployment-architecture.md` for U-4.**
