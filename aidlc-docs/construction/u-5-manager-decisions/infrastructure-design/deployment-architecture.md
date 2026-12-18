# Deployment Architecture — U-5 Manager Decisions

**Stage:** Construction — Infrastructure Design
**Unit:** U-5 Manager Decisions
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-5-manager-decisions-infrastructure-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-5-manager-decisions/infrastructure-design/infrastructure-design.md`
**Owns:** **C-6** Manager Decisions · **S-5** `ManagerService`
**Transactions:** **T-2** Approval — **rejection is explicitly not a transaction** · **Depends on:** U-1, U-2, U-3

> This document records **where this unit deploys and what it adds to the topology**. It creates no requirement, no decision and no target. The topology below is **read from D-P1-31 and `component-dependency.md` §10**; where an approved source is silent — a port number, a network name, a volume name — the silence is recorded rather than filled. **No cloud provider is named, because no approved source names one.**

---

## 1. Where this unit deploys

| | |
|---|---|
| **Deployment target** | **Docker Compose, for the local demo environment only.** The frontend, backend API and PostgreSQL each run in a **separate container**. Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope |
| **This unit's place in it** | **Inside the `api` container, in-process.** C-6's boundary and S-5's service module live in `api/`; the unit is TypeScript compiled into the `api` image |
| **What it adds to the topology** | **Nothing.** No container, no process, no port, no network, no volume, no queue, no cache and no store |
| **The one thing it owns that the topology must carry** | **T-2** — the approval transaction, opened by `ManagerService.approve` and ending on commit or rollback before the response is shaped. **A transaction is a code-level construct, not an infrastructure component** |
| **The one write it owns alone** | `LeaveBalanceRepository.incrementUsedDays` — called from **exactly one place in the system**, S-5's `approve`. **U-1 owns the accessor; U-5 owns the call** |
| **Cloud provider** | **None, and none may be named.** No approved source names AWS, Azure or GCP. The environment is a developer machine running Compose |
| **Regional topology** | **N/A project-wide** — RESILIENCY-08. No cloud region, cluster or production environment exists |
| **Environments** | **One — the local demo environment.** No staging, production or preview environment is named by any approved source |
| **Start command** | **`docker compose up`, and the Dockerfile and compose file must build.** One command starts the whole stack |
| **Production readiness** | **Not claimed.** Completion is an acceptance state, not an operational state |

**Sources.** D-P1-31 · D-P1-01 · D-P1-25, D-P1-26, D-P1-32 · NFR-04 · SRS §1.1, §7.1 · `component-dependency.md` §10, §11 · `unit-of-work.md` §5.3 · `services.md` §5.2, §5.4 · `nfr-design/logical-components.md` §1, §2.

---

## 2. The deployment topology

**Three containers — `web`, `api` and PostgreSQL — and no fourth.** `e2e/` is **not** a container. The unit's place is marked; the `x` lines mark what it may not reach.

```
+----------------------------------------------------------------------------+
| the developer's machine  --  the host                                      |
|                                                                            |
|  published port: web            published port: api                        |
|           |                              |                                 |
|           v                              v                                 |
|  +------------------+             +----------------------------------+     |
|  | web              |             | api                              |     |
|  | Next.js          |  HTTP /api  | NestJS                           |     |
|  | W-1 .. W-5       |------------>| domain/   C-9 .. C-13            |     |
|  | no database      |             | persistence/   C-14              |     |
|  | credential       |             | C-15 error handling              |     |
|  +------------------+             |                                  |     |
|                                   |                                  |     |
|                                   | +------------------------------+ |     |
|                                   | | U-5 -- C-6 boundary / S-5    | |     |
|                                   | | T-2 -- every check inside    | |     |
|                                   | | 1 pending  2 self-approval   | |     |
|                                   | | 3 SELECT .. FOR UPDATE       | |     |
|                                   | |   the row lock               | |     |
|                                   | | 4 latest balance read        | |     |
|                                   | | 5 sufficiency  6 overlap     | |     |
|                                   | | 7 decision write             | |     |
|                                   | | 8 used_days increments       | |     |
|                                   | | 9 commit                     | |     |
|                                   | | any failure -> ROLLBACK      | |     |
|                                   | | reject opens no transaction  | |     |
|                                   | +------------------------------+ |     |
|                                   |                                  |     |
|                                   |                                  |     |
|                                   +----------------------------------+     |
|                                     |  U-1's connection pool               |
|                                     |  (U-1's component, not U-5's)        |
|                                     |  Compose network, by service name    |
|                                     v                                      |
|                                     +------------------------------+       |
|                                     | PostgreSQL                   |       |
|                                     | never open to 0.0.0.0/0      |       |
|                                     +------------------------------+       |
|                                                                            |
|  e2e/ Playwright -- not a container; drives web's published port           |
|  x  U-5 may not reach the host's published ports                           |
|  x  U-5 may not open a database connection of its own                      |
|  x  U-5 may not reach web/, and web/ may not reach the database            |
+----------------------------------------------------------------------------+
```

| Integration fact | Position | Source |
|---|---|---|
| **Where the unit runs** | **Inside the `api` container, in-process.** C-6's boundary and S-5's service module are `api/` code compiled into the `api` image. The unit has no Dockerfile, no compose service and no environment of its own | `unit-of-work.md` §5.3 · `component-dependency.md` §10 · D-P1-31 |
| **How many containers** | **Three — `web`, `api` and PostgreSQL — and no fourth.** `e2e/` is **not** a container; it drives `web`'s published port from the host or from a test runner | D-P1-31 · `component-dependency.md` §10, §11 constraint 9 |
| **How the unit reaches the store** | **Only through U-1's repositories and U-1's connection pool.** The `api` container reaches PostgreSQL **by service name** over the Compose network. **The unit opens no connection of its own** | SRS §1.1 · `component-dependency.md` §11 constraint 4 · `u-1-…-nfr-design/logical-components.md` §1, §2 |
| **What wraps the write** | **T-2 Approval** — the row lock, both checks, the decision write and the balance increment all sit inside it, and **any failure rolls the whole transaction back**. **A transaction is a code-level construct, not an infrastructure component** | `services.md` §5.2 · `component-dependency.md` §6.5 · `nfr-design/logical-components.md` §1 |
| **What serialises concurrent approvals** | The explicit **`SELECT … FOR UPDATE` row lock** on the balance, taken as T-2's step 3, before the step-4 read. Concurrent approvals queue on the same row, so the balance cannot go below zero. **It is a statement, not a component** | SRS §1.2 reason 1 · INV-3 · `services.md` §5.2 · `component-methods.md` §15 |
| **The one write, from one place** | `LeaveBalanceRepository.incrementUsedDays` is called from **exactly one place** — S-5's `approve`. No other code path in the system writes `used_days` | `services.md:248` · `unit-of-work.md` §6.3.5 row 14 · INV-8 · SR-03 |
| **The published ports** | **`web`'s port for the local demo, and `api`'s port for `web/` and for `e2e/`.** **This unit publishes none.** The PostgreSQL port is published only if the local demo needs it — **never open to `0.0.0.0/0`** | SRS §1.1 · SECURITY-07 · D-P1-31 · `component-dependency.md` §10, §11 constraint 5 |
| **The database credential** | **Held by `api` only.** The `web` container holds no connection string, driver or credential, so there are none to leak. **The `api` container is the only one that opens a database connection** | SECURITY-07 · `component-dependency.md` §11 constraints 3, 4 · D-3 |
| **Where a failure becomes a response** | **C-15 — one place, in U-1.** A refused decision answers through it with no stack trace, no database message and no internal detail | `components.md` C-15 · `component-methods.md` §1.1, §1.2 · SECURITY-15 |
| **The guard** | **U-3's** role guard, consumed here. The object-level rule is this unit's own: `assertDecidableBy` refuses a manager deciding their own request with **409, not 403** | SECURITY-06, SECURITY-08 · INV-5 · `component-methods.md` §13 |
| **What does not exist** | **No message bus, no event stream, no webhook and no server-initiated push.** The API never calls `web/`. The system is synchronous request-response end to end | `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §2, §3 |
| **What rejection does not do** | **Rejection is explicitly not a transaction.** It writes the decision fields and **no balance**, so it cannot leave a balance inconsistent | `services.md` §5.4 · `unit-of-work.md` §6.3.5 row 13 |
| **What the CI pipeline provides** | The **test database and the application environment** for the Playwright `e2e/` suite. That is a **CI service container**, not a fourth application container; the three-container topology is unchanged. **The pipeline deploys nowhere** | D-P1-28 · D-P1-30 · D-P1-31 |

---

## 3. What this unit adds to the topology

**Nothing. The unit's contribution is code, not infrastructure.**

| Added? | What |
|---|---|
| **No container** | The unit is in-process inside `api`. The topology stays at **three containers and no fourth** |
| **No process, worker or thread** | No approved source specifies a worker, a thread pool or a background process anywhere in the system. T-2 runs inside the request that opens it |
| **No port** | The only published ports are `web`'s and `api`'s, and the database is never open to `0.0.0.0/0` |
| **No network** | The one Compose network already exists; the unit adds nothing to it and makes no hop of its own |
| **No volume, bucket or file store** | The unit persists nothing of its own. It writes through U-1's repositories |
| **No queue, cache, breaker, bulkhead or session store** | No approved source specifies any of them |
| **No log sink, health probe, metric or trace** | All four are U-1's. **No log line is invented at this unit** |
| **No secret or credential** | The unit handles none. The discipline binds at U-1 and U-3 |
| **No connection** | The connection is **U-1's pool**; the `api` container is the only one that opens a database connection |

**What it does own is code-level, and the topology already carries it.** T-2 is opened by `ManagerService.approve`, scoped to one method call, and ends on commit or rollback before the response is shaped. The explicit `SELECT … FOR UPDATE` is a **statement** taken through **U-1's pool**; `LeaveBalanceRepository.findForUpdate` is a **named method** rather than an option on a general read, so the lock cannot be reached by accident. **No infrastructure component is introduced to hold any of it.**

---

## 4. What this unit does not add

| Not added | Why | Source |
|---|---|---|
| **A fourth container** | D-P1-31 fixes three containers and no fourth; `e2e/` is not a container | D-P1-31 · `component-dependency.md` §11 constraint 9 |
| **A cloud provider, region, cluster, scheduler or registry** | No approved source names AWS, Azure or GCP. RESILIENCY-08 is **N/A project-wide**; Kubernetes, clusters, registries and production infrastructure are out of scope | D-P1-31 · D-P1-32 · RESILIENCY-08 |
| **A load balancer, API gateway or CDN** | **SECURITY-02 is N/A project-wide** — none exists in this project | SECURITY-02 · `aidlc-state.md` SECURITY-02 |
| **A firewall, security group or network ACL** | All cloud constructs, and there is no cloud. The equivalent posture is the Compose port-exposure discipline, which is U-1's | SECURITY-07 · D-P1-31, D-P1-32 |
| **Auto-scaling, HA, multi-region or failover** | D-P1-26 records no HA, multi-region or automated failover; D-P1-31 records one instance of each service and no cluster | D-P1-26 · D-P1-31 · RESILIENCY-09 |
| **A deployment step, deployment credential or production environment** | D-P1-28 fixes the pipeline as validation only; D-P1-25 records that production readiness is not claimed | D-P1-28 · D-P1-25 |
| **A change-management gate** | D-P1-27 — **exempt, N/A**. No CAB, no change gate, no change-management documentation | D-P1-27 |
| **An on-call rotation, PagerDuty or production alerting** | D-P1-33 scopes the incident response and COE process to **project and demo issues only** | D-P1-33 · D-P1-35 · RESILIENCY-15 |
| **A separate audit-log table** | D-P1-24 fixes that the request record carries the decider identity, the decision timestamp and the comment, with **no separate audit-log table and no time-based deletion or retention workflow** | SECURITY-13 · D-P1-24 · SRS §3.3 |
| **A stored PDF or document store** | D-P1-15 fixes that no PDF is stored; the manager's comment is on the request row and is never in the letter | D-P1-15 · SRS §3.3, §3.6 |
| **A queue, cache, circuit breaker, bulkhead or session store** | No approved source specifies any of them | `nfr-design/logical-components.md` §3 |
| **A secrets-manager product** | SECURITY-12 requires the discipline; no approved source names a product | SECURITY-12 · D-P1-19 · NFR-05 |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one; the obligations are U-1's | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 |
| **Distributed tracing** | **N/A** — the architecture is not multi-service | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| **A fixture store or test-data store** | No approved source specifies one; the pipeline provides the test database for the `e2e/` suite | `unit-of-work.md` §5.4 · D-P1-30 |

---

## 5. What this document does not decide

| Not decided | Why |
|---|---|
| **A cloud provider** | No approved source names AWS, Azure or GCP; the environment is a developer machine running Compose |
| **The published port numbers** | No approved source fixes a port number for `web`, `api` or PostgreSQL |
| **The Compose network's name or subnet** | No approved source names the network or fixes a subnet |
| **The PostgreSQL volume's name, mount path or driver** | No approved source names a volume, a mount path or a driver — a U-1 open parameter |
| **A base image, a runtime version or an image tag** | SECURITY-09 and SECURITY-10 fix the obligation; no approved source names a value |
| **A CPU or memory limit** | RESILIENCY-09 fixes the obligation; no approved source fixes a value |
| **The transaction isolation level** | No approved value; the row lock, not the isolation level, is the approved mechanism |
| **The lock-wait timeout, deadlock-retry count and statement timeout** | RESILIENCY-10 requires explicit timeouts; no approved source fixes any value. Carried as Open Item 28 item 9 |
| **The exact call count of `incrementUsedDays` per approval** | Derived from the approved signature and the split row's not-null `balance_id`; no approved source states the count explicitly. **The total movement is fixed by INV-8 either way** |
| **The default `pageSize` and its maximum** | No approved value |
| **Which sort fields the team list accepts** | SRS §2.1 requires sortability; no approved source names a field |
| **The order of the non-pending rows behind "pending first"** | SRS §2.4 fixes pending first; no approved source fixes what orders the rest |
| **The team list row's employee identity** | Open Item 27 item 6 — no approved source states it |
| **Which statuses block the overlap re-check** | Carried from U-2 — Open Item 27 item 7; **the user's call** |
| **What the endpoint answers when a touched year has no balance row** | Carried from U-4 — no refusal is invented |
| **`DomainError`'s status mapping** | Carried from U-2 — Open Item 27 item 2 |
| **The index strategy** | Carried from U-6 — no approved source names an index |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **The CORS origin value** | **The policy is U-3's; the value is unassigned.** SECURITY-08 fixes the policy, not the literal origin, and no approved source fixes the value |
| **The test-runner choice** | Construction-stage implementation detail |
| **The `fast-check` version** | No dependency file is written at this stage; PBT-09's selection is referenced, not re-decided |
| **The health-endpoint path, log destination, retention period, alert channel, backup schedule or validation cadence** | All U-1's open parameters — the obligations are fixed, the values are not |
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| **Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint** | This stage maps components to infrastructure; it never writes new rules |

---

**End of `deployment-architecture.md` for U-5.**
