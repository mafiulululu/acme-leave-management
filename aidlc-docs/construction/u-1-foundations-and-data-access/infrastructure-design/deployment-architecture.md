# Deployment Architecture — U-1 Foundations and Data Access

**Stage:** Construction — Infrastructure Design
**Unit:** U-1 Foundations and Data Access
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-1-foundations-and-data-access-infrastructure-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-1-foundations-and-data-access/infrastructure-design/infrastructure-design.md`
**Owns:** **C-14** Repositories *(persistence)* — six repositories · **C-15** Error Handling *(cross-cutting)*
**Services:** *(none)* · **Transactions:** *(none)* · **Depends on:** *(nothing)*

> This document records **where this unit deploys and what it reaches**. It creates **no requirement, no decision and no target**. The topology below is read from approved artefacts and closed decisions, and cited. Where an approved source is silent, the silence is recorded rather than filled. The shared topology itself is written once, for all nine units, in `aidlc-docs/construction/shared-infrastructure.md`.

---

## 1. Where this unit deploys

**Inside the `api` container — and it is the only unit whose components reach the store directly.**

| | |
|---|---|
| **The container** | **`api`** — the NestJS application, the `domain/` package, the six repositories and the in-process renderer |
| **What this unit contributes to it** | **C-14**'s six repositories and their entity mapping · **C-15**, the single global error handler · the **connection pool** · the **migration runner** · the **health probe** · the **log sink**. All are compiled into the same `api` image |
| **The container count** | **Three — `web`, `api` and PostgreSQL — and no fourth.** `e2e/` is not a container. This unit adds none |
| **The environment** | **The local demo environment only**, started by `docker compose up`. Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope |
| **The four logical components' place** | **All four in-process inside `api`.** None is a separate service, none is a sidecar, and **none is a fourth container** |
| **How the unit is reached** | Through the **`api` container's published port**, exactly as every other API unit is. The unit publishes no port of its own |
| **How the unit reaches the store** | **Directly, over the Compose network by service name, through the pool it owns.** Every other unit reaches PostgreSQL only through this unit's repositories |
| **What the unit holds** | **The whole of the system's persisted state.** The six entities — User · LeaveType · LeaveRequest · LeaveBalance · LeaveRequestYearSplit · LeaveTemplate — all with `uuid` primary keys. **No session table, no token denylist, no refresh-token mechanism** |
| **The one place a failure becomes a response** | **C-15, in this unit.** No service chooses a status code; the boundary and C-15 do |

**Sources.** D-P1-31 · D-P1-01 · SRS §1.1, §3, §7.1 · `component-dependency.md` §10, §11 constraints 1, 4, 5, 9 · `unit-of-work.md` §3.1, §5.3, §5.5 · `nfr-design/logical-components.md` §1, §2, §3 · `nfr-requirements.md` §2, §4, §5, §11 · `components.md` C-14, C-15 · NFR-02, NFR-03, NFR-09.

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
  |  holds no database    |              |  >>> U-1 runs here <<<         |
  |  credential           |              |                                |
  |                       |              |  C-14 Repositories             |
  |  x  no working-day    |              |  C-15 Error Handling           |
  |     function          |              |                                |
  |                       |              |  +--------------------------+  |
  |  x  no database       |              |  |  connection pool         |  |
  |     connection        |              |  |  migration runner        |  |
  |                       |              |  |  health probe            |  |
  |  x  the credential    |              |  |  log sink                |  |
  |     never reaches the |              |  +--------------------------+  |
  |     browser           |              |                                |
  |                       |              |  the pool is the only pool     |
  |  x  no log sink       |              |  in the system                 |
  |                       |              |                                |
  |  x  no health probe   |              |  every failure -> C-15 -> the  |
  |                       |              |  response                      |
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
                    |  the volume holds the only      |
                    |  copy of the data               |
                    |                                 |
                    |  name, mount path and driver    |
                    |  are open parameters            |
                    |                                 |
                    |  x  never open to 0.0.0.0/0     |
                    |  x  not reachable from web/     |
                    |  x  not reachable from e2e/     |
                    |                                 |
                    |  x  no session table            |
                    |  x  no token denylist           |
                    |  x  no refresh-token mechanism  |
                    +---------------------------------+
```

**An `x` marks a path that does not exist and may not be introduced.** The three `x` marks on PostgreSQL are the three network constraints the Construction stage inherits — the database is never published to `0.0.0.0/0`, `web/` holds no database credential, and `e2e/` may not reach past the authorization layer. The four `x` marks inside `web` are the backend-only working-day rule, the absence of a database connection, the fact that the credential never leaves the server boundary, and the fact that the log sink and the health probe are not the browser's. The three `x` marks inside PostgreSQL are **this unit's defining absences** — there is no session table, no token denylist and no refresh-token mechanism, so logout revokes nothing.

| Integration fact | Position | Source |
|---|---|---|
| **How many containers** | **Three — `web`, `api` and PostgreSQL — and no fourth.** `e2e/` is not a container; it runs from the host or a test runner against the published `web` port | D-P1-31 · D-P1-01 · `component-dependency.md` §10, §11 constraint 9 |
| **Where this unit runs** | **Inside the `api` container.** C-14 and C-15 are `api/` components compiled into the same image, and all four logical components are in-process there. **No fourth container may be introduced** | D-P1-31 · `component-dependency.md` §10, §11 constraint 9 · `unit-of-work.md` §5.3 |
| **Where the connection pool runs** | **In-process inside `api`.** It is the `api` container's pool of PostgreSQL connections, and **it is the only pool in the system**. Its size, statement timeout and connection ceiling are open parameters | `nfr-design/logical-components.md` §1 · RESILIENCY-10 · `nfr-requirements.md` §2, §10 |
| **Where the migration runner runs** | **In-process inside `api`.** It applies NFR-03's migrations with reversal scripts where reversal is technically safe, and loads invented seed data so the app can be tried at once. **It is invoked, not scheduled** — no cron, scheduler or worker process exists | NFR-03 · D-P1-29 · mentor Build line 3 · `nfr-design/logical-components.md` §1 |
| **Where the health probe runs** | **In-process inside `api`.** RESILIENCY-06's **shallow** check confirms the process runs and its **deep** check verifies PostgreSQL connectivity. **Load-balancer integration is N/A** and **synthetic monitoring is N/A**. **No health-endpoint path is fixed by any approved source** | RESILIENCY-06 · SECURITY-02 · D-P1-31 · `nfr-design/logical-components.md` §1, §4 |
| **Where the log sink runs** | **In-process inside `api`, as the single log boundary.** SECURITY-03's structured, correlated, secret-free logging and SECURITY-14's append-only or tamper-evident 90-day minimum retention bind here. **Every other unit contributes the events; this unit carries them** | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-design/logical-components.md` §1, §4 |
| **How this unit reaches the store** | **Directly, over the Compose network by service name, through the pool it owns.** The `api` container is the only one that opens a database connection, and inside it the connection is this unit's pool | SRS §1.1 · `component-dependency.md` §11 constraint 4 · `nfr-design/logical-components.md` §1, §2 |
| **How every other unit reaches the store** | **Only through this unit's repositories.** Constraint 1 forbids an `api/` module importing another module's repository, so U-3 … U-7 hold no connection string, no driver and no credential | `component-dependency.md` §11 constraints 1, 4 · `components.md` C-14 · `services.md` §4, §5 |
| **What this unit persists** | **The whole of the system's state** — the six entities, all with `uuid` primary keys. **No session table, no token denylist and no refresh-token mechanism**: SRS §3.7 keeps the session or token table not modelled, and constraint 12 forbids introducing one for the logout. **Logout revokes nothing**, and a token captured before logout stays valid until its normal expiry | SRS §3, §2.2 notes, §3.7 · `components.md` §6.1 · `component-dependency.md` §11 constraint 12 · `services.md` §5.4 |
| **The transaction boundary** | **This unit opens none.** The three transaction boundaries are T-1, T-2 and T-3, and constraint 10 fixes that they are the only places a transaction may open. This unit supplies the connection they run on | `component-dependency.md` §7.2, §11 constraint 10 · `unit-of-work.md` §6.3.1 |
| **The volume** | **Required, with its shape open.** A container that holds the only copy of the data must persist it beyond the container's life. **No approved source names a volume, a mount path or a driver** | NFR-03 · D-P1-29 · RESILIENCY-12, RESILIENCY-13 · SRS §1.4 |
| **Encryption** | **At rest and in transit, both fixed as obligations.** SECURITY-01 requires an encryption configuration block on every storage resource and TLS 1.2+ for all data movement in and out of the store; SRS §1.4 fixes that connections must use TLS. **No approved source names a key service, a certificate source or a volume-encryption mechanism** | SECURITY-01 · SRS §1.4 · `nfr-design/nfr-design-patterns.md` §5 |
| **Backup and restore** | **The practice is required; the numbers are not.** RESILIENCY-12 requires automated PostgreSQL backups, a retention policy, encrypted backups and a documented validation process through test restores; RESILIENCY-13 requires a restore runbook and failback from backup. **No schedule, retention period or validation cadence is fixed by any approved source.** Cross-region replication is **not applicable** — there is no second region | RESILIENCY-12, RESILIENCY-13 · D-P1-26 · D-P1-29 · D-P1-32 · `nfr-requirements.md` §4, §10 |
| **The RPO** | **None defined.** D-P1-26 records no RTO, no RPO, no guaranteed recovery objective and best-effort recovery. RESILIENCY-12's *"according to the defined RPO"* therefore has **no defined RPO to be according to**, and that absence is recorded rather than filled | D-P1-26 · RESILIENCY-02, RESILIENCY-12 · `aidlc-state.md` Open Item 9 |
| **Where a failure becomes a response** | **C-15 — one place, in this unit.** The single global handler answers the generic failure with no stack trace, no database message and no internal detail, and releases resources. **No service chooses a status code** | `components.md` C-15 · `component-methods.md` §1.1, §1.2 · SECURITY-15 · NFR-07 |
| **The database port** | **Never open to `0.0.0.0/0`.** Published to the host only if the local demo needs it | SECURITY-07 · SRS §1.1 · `component-dependency.md` §10, §11 constraint 5 |
| **The network** | **One Docker Compose network**, reached **by service name**. No approved source names the network or fixes a subnet | SRS §1.1 · D-P1-31 · `component-dependency.md` §10 |
| **The published port numbers** | **Deployment values with no approved value.** Neither the `web` port number nor the `api` port number is fixed by any approved source | D-P1-31 · `component-dependency.md` §10 |
| **The start command** | **`docker compose up`, and the Dockerfile and compose file must build.** One command starts the whole stack, and the database is reachable the moment it does | NFR-04 · SRS §7.1 · mentor Build line 4 |
| **What does not exist** | **No message bus, no event stream, no webhook and no server-initiated push.** The system is synchronous request-response end to end | `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §3 |
| **What the CI pipeline runs** | **Install → lint → tests → build**, plus the Playwright `e2e/` suite, with the workflow providing the test database and the application environment. **Validation only — no deployment, no deployment credentials, no production infrastructure.** The CI database is a **CI service container**, not a fourth application container | D-P1-28 · D-P1-30 · SRS §7.1 · `aidlc-state.md` Open Item 10 |

---

## 3. What this unit adds to the topology

| Added | What it is | Where it runs |
|---|---|---|
| **C-14 Repositories** | Six repositories and the entity mapping over the six `uuid`-keyed entities | In-process inside `api` |
| **C-15 Error Handling** | The single global handler — the one place a failure becomes a response | In-process inside `api` |
| **The connection pool** | The `api` container's pool of PostgreSQL connections — **the only pool in the system** | In-process inside `api` |
| **The migration runner** | Applies NFR-03's migrations with reversal scripts where reversal is technically safe, and loads the invented seed data. **Invoked, not scheduled** | In-process inside `api` |
| **The health probe** | RESILIENCY-06's shallow and deep checks. **No path is fixed by any approved source** | In-process inside `api` |
| **The log sink** | SECURITY-03's centralized log service with SECURITY-14's append-only or tamper-evident retention. **The single log boundary for all nine units** | In-process inside `api` |
| **The store's persistence posture** | The volume, the encryption obligations, the backup practice and the restore runbook | At the PostgreSQL container |
| **Its share of the coverage obligation** | 5 stories, 20 acceptance criteria and 20 checkpoints, measured against the mentor's **API 80% / web 65%** thresholds | In the CI pipeline's test step |

**That is the whole of it.** The unit adds **no container, no port, no network, no queue, no cache, no worker and no configuration value.** It is TypeScript compiled into an image that already exists, plus the persistence posture the store needs.

**Sources.** `unit-of-work.md` §3.1, §5.3, §5.6 · `components.md` C-14, C-15 · `component-methods.md` §1.1, §1.2 · `nfr-design/logical-components.md` §1, §2 · `nfr-requirements.md` §2, §4, §5, §8, §11 · `tech-stack-decisions.md` §2 · NFR-02, NFR-03, NFR-09, NFR-17 · D-P1-29, D-P1-31 · SECURITY-01, SECURITY-03, SECURITY-14 · RESILIENCY-06, RESILIENCY-10, RESILIENCY-12, RESILIENCY-13.

---

## 4. What this unit does not add

| Not added | Why |
|---|---|
| **A fourth container** | D-P1-31 fixes three, and `component-dependency.md` §11 constraint 9 forbids a fourth. `e2e/` is not a container |
| **A published port** | The only published ports are `web`'s and `api`'s. The unit is in-process inside `api` |
| **A second database connection or a second pool** | The `api` container is the only one that opens a database connection, and inside it the connection is this unit's pool. **The pool is the only pool in the system** |
| **A session store, token denylist or refresh-token mechanism** | **No approved source specifies one, and constraint 12 forbids introducing one for the logout.** SRS §3.7 keeps the session or token table not modelled. Logout revokes nothing, and a token captured before logout stays valid until its normal expiry |
| **A queue, broker, worker or scheduled job** | No approved source specifies one anywhere in the system. Every mutating endpoint on the approved surface is a synchronous `POST`, and **the migration runner is invoked, not scheduled** |
| **A cache** | No approved source specifies a cache at any layer — no Redis, no in-memory cache and no HTTP cache directive. No sharding, partitioning or read-replica strategy is specified or implied |
| **A circuit breaker or a separate bulkhead** | RESILIENCY-10's clauses are SHOULDs, and the unit's only external dependency is PostgreSQL, reached in-process. The pool is the only pool, so there is nothing to isolate it from |
| **An object, file or document store** | D-P1-15 fixes that no PDF is stored, and SRS §3.7 excludes the attachment or document store explicitly |
| **An observability platform, dashboard tool or alarm channel** | RESILIENCY-05, RESILIENCY-07 and SECURITY-14 fix the **obligations**; **no approved source names a product, a tool or a channel** |
| **A resiliency assessment tool** | RESILIENCY-07's verification allows the tooling to be configured **or documented as a future improvement**. No approved source names one, and the local Compose topology has no cloud-native equivalent |
| **A secrets-manager product** | SECURITY-12 requires the discipline — credentials come from local environment configuration, never committed — and no product is named by any approved source |
| **A fixture store or test-data service** | D-P1-30 records that the workflow must provide the test database and the application environment; no fixture store, snapshot mechanism or test-data service is specified by any approved source |
| **A load balancer, API gateway or CDN** | **SECURITY-02 is N/A project-wide.** Load-balancer health-check integration is N/A for the same reason |
| **Auto-scaling, HA, multi-region or failover** | D-P1-26 records no HA, no multi-region and no automated failover; D-P1-31 fixes one instance of each service; D-P1-32 records that regional topology does not apply |
| **A deployment step** | D-P1-28 fixes the pipeline as validation only. There is no deployment step, no environment secret and no production infrastructure |

---

## 5. What this document does not decide

| Not decided | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **A cloud provider, a region or a cloud service** | No approved source names one; D-P1-31 and D-P1-32 fix a local Compose environment |
| **The connection-pool size, statement timeout and connection ceiling** | RESILIENCY-10 requires the timeout; no approved value exists |
| **The migration files and their application** | NFR-03 requires migrations; **creation and application remain under the user's control** |
| **The seed's creation and application** | The seed's **shapes** are this unit's; its creation and application remain under the user's control |
| **The volume's name, mount path and driver** | No approved source names a volume, a mount path or a driver |
| **The encryption-at-rest mechanism, key service or certificate source** | SECURITY-01 requires the obligation; no approved source names a mechanism |
| **The backup schedule, retention period and validation cadence** | RESILIENCY-12 requires the practice; no approved source fixes the numbers |
| **The restore runbook's executable content** | Written when the migrations are authored; D-P1-29 requires the runbook, not a script |
| **A retry, backoff or reconnection policy** | D-P1-34 fixes the scenarios, not the mechanism |
| **The log destination, retention period and alert channel** | SECURITY-03 and SECURITY-14 require the practice; no approved source fixes the values |
| **The health-endpoint path** | RESILIENCY-06 requires the endpoint; no approved source fixes the path |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one |
| **The published `web` and `api` port numbers, and the network name and subnet** | Deployment values with no approved value |
| **The CORS origin value** | The **policy** is fixed and is U-3's — only the web container's origin, never `SameSite=None` — but the literal origin is a deployment value, and no approved source assigns the unit that writes it |
| **A container resource limit value, a base image or a version tag** | RESILIENCY-09, SECURITY-09 and SECURITY-10 require the discipline; no approved source fixes the value |
| **The environment variable names for the initial passwords** | D-P1-19 fixes the source — local environment configuration — and no approved source names a variable |
| **The hashing algorithm and its work factor** | SECURITY-12 requires adaptive hashing; no approved value |
| **The breached-password list and the brute-force mechanism** | SECURITY-12 requires both; no approved source names a source or a mechanism |
| **Whether MFA applies to any role** | SECURITY-12 requires MFA support for administrative accounts; no approved source states whether this project has an administrative tier |
| **The index strategy** | SRS §1.2 reason 5 names the paged-list implementation; no approved source names an index |
| **The default `pageSize` and its maximum** | No approved value |
| **The dependency vulnerability scanner and SBOM tool** | SECURITY-10 requires one; no approved source names it |
| **The test-runner choice** | Construction-stage implementation detail. The PBT framework is `fast-check`, selected at NFR Requirements; **this stage references it and does not re-decide it** |
| **Coverage for `POST /api/auth/logout`** | **Open Item 25.** No story, criterion or checkpoint is created, and this document does not fill the gap |
| **Whether the Gate F endpoint-coverage tables in `stories.md` §10 and `qa-checkpoints.md` §5 are amended from sixteen to seventeen** | `application-design.md` §8.3 reports them as affected and left unmodified — **the user's call** |
| **The shared topology's single authoritative statement** | It is written once, for all nine units, in `aidlc-docs/construction/shared-infrastructure.md`. This document states the unit's place in it and does not restate it |
| **Production readiness** | D-P1-25 — completion is an acceptance state, not an operational state |
| **Change management** | D-P1-27 — exempt, N/A |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage maps components onto a topology; it never creates a rule |

---

**End of `deployment-architecture.md` for U-1.**
