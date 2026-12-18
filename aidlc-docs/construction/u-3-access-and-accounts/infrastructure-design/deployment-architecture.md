# Deployment Architecture — U-3 Access and Accounts

**Stage:** Construction — Infrastructure Design
**Unit:** U-3 Access and Accounts
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-3-access-and-accounts-infrastructure-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-3-access-and-accounts/infrastructure-design/infrastructure-design.md`
**Owns:** **C-1** Auth · **C-2** Identity & Access · **C-3** Leave Types · **S-1** `AuthService` · **S-2** `LeaveTypesService`
**Owns the document:** the initial shared OpenAPI document — D-UG-01
**Transactions:** *(none)* · **Depends on:** U-1, U-2

> This document records **where this unit deploys and what it reaches**. It creates **no requirement, no decision and no target**. The topology below is read from approved artefacts and closed decisions, and cited. Where an approved source is silent, the silence is recorded rather than filled. The shared topology itself is written once, for all nine units, in `aidlc-docs/construction/shared-infrastructure.md`.

---

## 1. Where this unit deploys

**Inside the `api` container — and nowhere else.**

| | |
|---|---|
| **The container** | **`api`** — the NestJS application, the `domain/` package, the six repositories and the in-process renderer |
| **What this unit contributes to it** | **C-1**, **C-2** and **C-3**'s boundary and service modules, **S-1** and **S-2**, and the two guard files `common/guards/role.guard.ts` and `common/guards/ownership.guard.ts`. All are compiled into the same `api` image |
| **The container count** | **Three — `web`, `api` and PostgreSQL — and no fourth.** `e2e/` is not a container. This unit adds none |
| **The environment** | **The local demo environment only**, started by `docker compose up`. Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope |
| **The logical component's place** | The **shared OpenAPI document** is **not deployed at all** — it is a **committed repository file**, authored by this unit under D-UG-01. **No documentation server, no Swagger UI route and no API-docs endpoint exists** |
| **How the unit is reached** | Through the **`api` container's published port**, exactly as every other API unit is. The unit publishes no port of its own |
| **How the unit reaches the store** | **Only through U-1's repositories.** The unit opens no database connection, holds no connection string and holds no credential |
| **What the unit holds** | **No state of its own.** No session table, no token denylist, no refresh-token mechanism. **Logout revokes nothing** |

**Sources.** D-P1-31 · D-P1-01 · SRS §1.1, §7.1 · `component-dependency.md` §10, §11 constraints 4, 9, 12 · `unit-of-work.md` §3.3, §5.3, §5.5 · `nfr-design/logical-components.md` §1, §2, §3 · `nfr-requirements.md` §4, §5.4, §11.1 · NFR-01 · D-UG-01.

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
  |  holds no database    |              |  >>> U-3 runs here <<<         |
  |  credential           |              |                                |
  |                       |              |  C-1 Auth                      |
  |  x  no working-day    |              |  C-2 Identity and Access       |
  |     function          |              |  C-3 Leave Types               |
  |                       |              |                                |
  |  x  no database       |              |  S-1 AuthService               |
  |     connection        |              |  S-2 LeaveTypesService         |
  |                       |              |                                |
  |  x  the credential    |              |  common/guards/role.guard.ts   |
  |     never reaches the |              |  common/guards/ownership.guard |
  |     browser           |              |                                |
  |                       |              |  POST /api/auth/login          |
  +-----------------------+              |  POST /api/auth/logout         |
                                         |  GET  /api/leave-types         |
                                         |                                |
                                         |  x  no session table           |
                                         |  x  no token denylist          |
                                         |  x  no refresh-token mechanism |
                                         |  x  logout revokes nothing     |
                                         |                                |
                                         |  every failure -> C-15 -> the  |
                                         |  response                      |
                                         +--------------------------------+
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

  the unit's one logical component -- not a runtime component
  +---------------------------------+
  |  the shared OpenAPI document    |
  |  committed to the repository    |
  |  authored by U-3 under D-UG-01  |
  |                                 |
  |  x  no documentation server     |
  |  x  no Swagger UI route         |
  |  x  no API-docs endpoint        |
  |                                 |
  |  the file path is an open       |
  |  parameter                      |
  +---------------------------------+
```

**An `x` marks a path that does not exist and may not be introduced.** The three `x` marks on PostgreSQL are the three network constraints the Construction stage inherits — the database is never published to `0.0.0.0/0`, `web/` holds no database credential, and `e2e/` may not reach past the authorization layer. The three `x` marks inside `web` are the backend-only working-day rule, the absence of a database connection, and the fact that the credential never leaves the server boundary. The four `x` marks inside `api` are **this unit's defining absences** — there is no session table, no token denylist, no refresh-token mechanism, and logout revokes nothing. The three `x` marks on the OpenAPI document are the absence of any documentation server, Swagger UI route or API-docs endpoint.

| Integration fact | Position | Source |
|---|---|---|
| **How many containers** | **Three — `web`, `api` and PostgreSQL — and no fourth.** `e2e/` is not a container; it runs from the host or a test runner against the published `web` port | D-P1-31 · D-P1-01 · `component-dependency.md` §10, §11 constraint 9 |
| **Where this unit runs** | **Inside the `api` container.** C-1, C-2, C-3, S-1 and S-2 are `api/` components compiled into the same image, and `common/guards/` sits inside `api/`, not beside it. **No fourth container may be introduced** | D-P1-31 · `component-dependency.md` §10, §11 constraint 9 · `unit-of-work.md` §5.3 |
| **Where the guards run** | **In-process inside `api`, as request middleware on every route.** `common/guards/role.guard.ts` and `common/guards/ownership.guard.ts` add no process, no pool, no sidecar and no runtime component of any kind. The guard order is fixed: **authenticate first (401), then check the role (403)** | `components.md` C-1, C-2 · `component-methods.md` §3 · NFR-06 · SECURITY-06, SECURITY-08 |
| **Where the OpenAPI document runs** | **Nowhere — it is a committed file.** NFR-01 fixes that it is committed, named `openapi` / `swagger` / `api-docs` (`.yaml`, `.yml` or `.json`), at most four folders deep, and matches every endpoint. **No documentation server, Swagger UI route or API-docs endpoint is specified by any approved source**, and none is introduced | NFR-01 · D-UG-01 · SRS §2.7, §7.1 · `nfr-design/logical-components.md` §1 |
| **Who else touches that document** | **U-4, U-5, U-6 and U-7 add or update their own endpoint contracts; U-8 consumes it.** The web part depends on the API's HTTP contract, not on a unit | D-UG-01 · `unit-of-work-dependency.md` §3.3 · `unit-of-work.md` §3.8 |
| **How the browser reaches this unit** | **`web/` calls `api` over HTTP on the internal service name.** The API never calls `web/`; there is no callback, no webhook and no server-initiated push | `component-dependency.md` §6.1, §10, §11 |
| **How this unit reaches the store** | **Through U-1's repositories only** — `UserRepository.findByEmail`, `findDirectReports`, `findSubordinateManagers` and `LeaveTypeRepository.listAll`. The `api` container is the only one that opens a database connection, and inside it the connection is U-1's pool. **This unit opens none of its own** | SRS §1.1 · `component-dependency.md` §11 constraint 4 · `services.md` §4.1, §4.2 · `nfr-design/logical-components.md` §1, §3 |
| **What this unit persists** | **Nothing.** Sign-in is a query followed by a token issue; logout reads nothing beyond the guard's credential check and writes nothing; the leave-type list is a read. **No transaction is opened anywhere in this unit** | `services.md` §4.1, §4.2, §5.4 · `component-dependency.md` §7.2 |
| **What does not exist at this unit** | **No session table, no token denylist, no refresh-token mechanism and no server-side revocation.** SRS §3.7 keeps the session or token table not modelled, and constraint 12 forbids introducing one for the logout. **A token captured before logout stays valid until its normal expiry** | SRS §2.2 notes, §3.7 · `components.md` §6.1 · `component-dependency.md` §11 constraint 12 · `services.md` §5.4 · `tech-stack-decisions.md` §2 |
| **The credential's transport** | **An `HttpOnly` cookie, set by the API before returning.** The attributes are `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api`, and `Max-Age` equal to the token's own expiry. The clearing cookie repeats the same **name**, **`Path`** and **`Domain`** as creation — a mismatch creates a second cookie and the logout silently fails | `component-methods.md` §2.1, §2.2, §2.3 · `component-dependency.md` §11 constraint 11 · `unit-of-work.md` §6.3.3 |
| **CSRF and CORS** | **No CSRF token, and its absence is deliberate** — `SameSite=Strict` means a cross-site request carries no cookie and answers 401. The CORS policy is closed: only the web container's origin, never `SameSite=None`, never `*` on an authenticated endpoint | `components.md` §6.2 · `component-dependency.md` §11 constraint 6 · SECURITY-08 |
| **Where a failure becomes a response** | **C-15 — one place, in U-1.** No service chooses a status code; the boundary and C-15 do. The two sign-in refusals — a bad credential and an inactive account — answer the **identical 401**, so the endpoint does not confirm whether an account exists | `components.md` C-15 · `component-methods.md` §1.2, §2.2 · D-P1-41 · `business-logic-model.md` §2.1 |
| **The object-level refusal** | **404, never 403.** `resolveOwner` and `assertOwns` raise the same `NotFoundError` for "does not exist" and for "may not see it", so the two are indistinguishable to the caller | NFR-13 · SR-14 · SRS §2.1 · `component-methods.md` §3 · SECURITY-08 |
| **The database port** | **Never open to `0.0.0.0/0`.** Published to the host only if the local demo needs it | SECURITY-07 · SRS §1.1 · `component-dependency.md` §10, §11 constraint 5 |
| **The network** | **One Docker Compose network**, reached **by service name**. No approved source names the network or fixes a subnet | SRS §1.1 · D-P1-31 · `component-dependency.md` §10 |
| **The published port numbers** | **Deployment values with no approved value.** Neither the `web` port number nor the `api` port number is fixed by any approved source | D-P1-31 · `component-dependency.md` §10 |
| **What does not exist** | **No message bus, no event stream, no webhook and no server-initiated push.** The system is synchronous request-response end to end | `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §2, §3 |
| **What the CI pipeline runs** | **Install → lint → tests → build**, plus the Playwright `e2e/` suite, with the workflow providing the test database and the application environment. **Validation only — no deployment, no deployment credentials, no production infrastructure.** The CI database is a **CI service container**, not a fourth application container | D-P1-28 · D-P1-30 · SRS §7.1 · `aidlc-state.md` Open Item 10 |

---

## 3. What this unit adds to the topology

| Added | What it is | Where it runs |
|---|---|---|
| **C-1 Auth** | Signs in, issues the credential and clears it — `POST /api/auth/login` and `POST /api/auth/logout` | In-process inside `api` |
| **C-2 Identity & Access** | The role guard, the ownership guard, the team resolution and the service-layer ownership check | In-process inside `api`, as request middleware on every route |
| **C-3 Leave Types** | Lists the three fixed types — `GET /api/leave-types` | In-process inside `api` |
| **S-1 `AuthService`** | `signIn`, `logout` | In-process inside `api` |
| **S-2 `LeaveTypesService`** | `list` | In-process inside `api` |
| **The two guard files** | `common/guards/role.guard.ts` · `common/guards/ownership.guard.ts` — **the only two file paths this unit has that are fixed** | In-process inside `api` |
| **The shared OpenAPI document** | The initial shared document, authored here under **D-UG-01**; U-4, U-5, U-6 and U-7 add to it and U-8 consumes it | **Nowhere at run time** — a committed repository file. **The file path is an open parameter** |
| **Its share of the coverage obligation** | 4 stories, 19 acceptance criteria and 24 checkpoint rows, measured against the mentor's **API 80% / web 65%** thresholds | In the CI pipeline's test step |

**That is the whole of it.** The unit adds **no container, no port, no volume, no network, no queue, no cache, no worker, no store and no configuration value.** It is TypeScript compiled into an image that already exists, plus one committed document.

**Sources.** `unit-of-work.md` §3.3, §5.3, §5.6 · `components.md` C-1, C-2, C-3 · `services.md` §4.1, §4.2 · `business-logic-model.md` §1, §2, §3 · `tech-stack-decisions.md` §1, §3 · `nfr-design/logical-components.md` §1 · NFR-01 · NFR-17 · D-UG-01 · `nfr-requirements.md` §8.

---

## 4. What this unit does not add

| Not added | Why |
|---|---|
| **A fourth container** | D-P1-31 fixes three, and `component-dependency.md` §11 constraint 9 forbids a fourth. `e2e/` is not a container |
| **A published port** | The only published ports are `web`'s and `api`'s. The unit is in-process inside `api` |
| **A database connection, driver or credential** | The `api` container is the only one that opens a database connection, and inside it the connection is U-1's pool |
| **A session store, token denylist or refresh-token mechanism** | **No approved source specifies one, and constraint 12 forbids introducing one for the logout.** SRS §3.7 keeps the session or token table not modelled. Logout revokes nothing, and a token captured before logout stays valid until its normal expiry |
| **A CSRF token** | `components.md` §6.2 records its absence as **deliberate**. The mitigation is `SameSite=Strict` |
| **A rate-limiter counter store** | SECURITY-11 requires rate limiting on sign-in, and the approved design places it at the application boundary on the route. **No approved source names a counter store, a product or a distributed limiter** |
| **A queue, broker, worker or scheduled job** | No approved source specifies one anywhere in the system. Every mutating endpoint on the approved surface is a synchronous `POST` |
| **A cache** | No approved source specifies a cache at any layer — no Redis, no in-memory cache, no token cache and no HTTP cache directive. The access checks are per-request and in-process |
| **A circuit breaker or a separate bulkhead** | RESILIENCY-10's clauses are SHOULDs, and the unit's only external dependency is PostgreSQL, reached in-process through U-1. No approved source specifies either |
| **A documentation server, Swagger UI route or API-docs endpoint** | NFR-01 fixes that the OpenAPI file is **committed**; no approved source specifies a server, a route or an endpoint for serving it |
| **A log sink, a health probe or an alarm** | All three are U-1's. **No log line is invented at this unit** — it contributes the security events, not the infrastructure |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one |
| **A secrets-manager product** | SECURITY-12 requires the discipline — credentials come from local environment configuration, never committed — and no product is named by any approved source |
| **An object, file or document store** | D-P1-15 fixes that no PDF is stored, SRS §3.7 excludes the attachment or document store, and the OpenAPI document is a committed repository file rather than a stored object |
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
| **The published `web` and `api` port numbers, the network name and subnet, and the CORS origin value** | Deployment values with no approved value |
| **The environment variable names for the initial passwords** | D-P1-19 fixes the source — local environment configuration — and no approved source names a variable |
| **The token's lifetime** | No approved value; the design fixes only that the cookie's `Max-Age` equals the token's expiry |
| **The cookie's name and its `Domain`** | No approved source fixes either; the design fixes only that the clearing cookie repeats the same name, `Path` and `Domain` as creation |
| **The JWT issuer, audience and signing algorithm** | SECURITY-08 requires server-side validation of all four; no approved source fixes the values |
| **The rate-limit threshold, window and refusal code** | SECURITY-11 requires rate limiting; no approved source fixes the numbers |
| **The hashing algorithm and its work factor** | SECURITY-12 requires adaptive hashing; no approved value |
| **The breached-password list and the brute-force mechanism** | SECURITY-12 requires both; no approved source names a source or a mechanism |
| **Whether MFA applies to any role** | SECURITY-12 requires MFA support for administrative accounts; no approved source states whether this project has an administrative tier |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; no approved decision fixes the path |
| **The default `pageSize` and its maximum** | No approved value |
| **The index strategy** | Carried from U-6 — no approved source names an index |
| **The JWT library, the hashing library, the rate-limiting library** | No approved source names one; the obligations are recorded, the libraries are not chosen |
| **The file paths of C-1, C-2, C-3, S-1 and S-2 inside `api/`** | `unit-of-work.md` §5.3 records that no approved document fixes them; the file layout is Construction's. **The two guard file paths are the exception and are fixed** |
| **Coverage for `POST /api/auth/logout`** | **Open Item 25.** No story, criterion or checkpoint is created, and this document does not fill the gap |
| **Whether the Gate F endpoint-coverage tables in `stories.md` §10 and `qa-checkpoints.md` §5 are amended from sixteen to seventeen** | `application-design.md` §8.3 reports them as affected and left unmodified — **the user's call** |
| **The test-runner choice** | Construction-stage implementation detail. The PBT framework is `fast-check`, selected at NFR Requirements; **this stage references it and does not re-decide it** |
| **The shared topology's single authoritative statement** | It is written once, for all nine units, in `aidlc-docs/construction/shared-infrastructure.md`. This document states the unit's place in it and does not restate it |
| **Production readiness** | D-P1-25 — completion is an acceptance state, not an operational state |
| **Change management** | D-P1-27 — exempt, N/A |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage maps components onto a topology; it never creates a rule |

---

**End of `deployment-architecture.md` for U-3.**
