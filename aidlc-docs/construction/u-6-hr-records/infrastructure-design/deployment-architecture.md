# Deployment Architecture — U-6 HR Records

**Stage:** Construction — Infrastructure Design
**Unit:** U-6 HR Records
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-6-hr-records-infrastructure-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-6-hr-records/infrastructure-design/infrastructure-design.md`
**Owns:** **C-7** HR Records · **S-6** `HrService` — **C-7 only**; C-5 and S-4 are in U-4
**Transactions:** *(none)* — a query service, reads only · **Depends on:** U-1, U-2, U-3

> This document records **where this unit deploys and what it adds to the topology**. It creates **no requirement, no decision and no target**. Every position is read from an approved artefact, a closed decision or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an **open parameter** rather than filled. **No cloud provider, no product name, no version and no numeric target is named here**, because no approved source names one.

---

## 1. Where this unit deploys

| | |
|---|---|
| **The deployment target** | **Docker Compose, for the local demo environment only.** The frontend, backend API and PostgreSQL each run in a **separate container**, orchestrated by Docker Compose. **Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope** |
| **The cloud provider** | **None — and none may be named.** No approved source names AWS, Azure or GCP. The environment is a **developer machine running Compose** |
| **Where this unit sits** | **Inside the `api` container.** C-7 and S-6 are `api/` code, compiled into the same image as every other unit. The unit adds **no Dockerfile, no compose service, no process, no port and no environment of its own** |
| **What it is not** | **Not a container.** `e2e/` is not a container either; it is a client of the running stack |
| **How many containers exist** | **Exactly three — `web`, `api` and PostgreSQL — and no fourth** |
| **The pool its query runs through** | **U-1's connection pool** — the only pool in the system. This unit reaches the database only through **U-1's repositories** |
| **What it adds** | **Nothing to the topology.** Its whole infrastructure contribution is **three `GET` routes served on `api`'s existing port** |

**Sources.** D-P1-31 · D-P1-01 · D-P1-32 · SRS §1.1, §7.1 · `component-dependency.md` §10, §11 constraint 9 · `unit-of-work.md` §5.3 · `u-1-…-nfr-design/logical-components.md` §1 · `u-6-…-nfr-design/logical-components.md` §1.

---

## 2. The deployment topology

**The whole topology, with this unit's place marked and what it may not reach crossed out.**

```
  the developer's machine  --  the host
  +-------------------------------------------------------------------------+
  |                                                                         |
  | browser                   e2e/  (a client, NOT a container)             |
  |    |                       |                                            |
  |    v                       v                                            |
  | published ports                                                         |
  |    web's port  --  for the local demo                                   |
  |    api's port  --  for web/ and for e2e/                                |
  |    x  the PostgreSQL port is never published to 0.0.0.0/0               |
  |                                                                         |
  +-------------------------------------------------------------------------+

                |                                       |
                v                                       v

  +----------------------------+       +--------------------------------------+
  | web container              |       | api container                        |
  |                            |       |                                      |
  | Next.js                    |       | NestJS  --  boundary + services      |
  | W-1 ... W-5                |       | domain/       C-9 ... C-13           |
  |                            |       | persistence/  C-14                   |
  | x  no database credential  |       |                                      |
  | x  no direct SQL           |       |   +--------------------------------+ |
  |                            | ----> |   | U-6  HR Records                | |
  | calls api over HTTP only,  |       |   | C-7  +  S-6  HrService         | |
  | by service name            |       |   | 3 x GET  --  reads only        | |
  |                            |       |   | x  no write accessor           | |
  | x  U-6 does not run here   |       |   | x  no transaction              | |
  |                            |       |   | x  no pool of its own          | |
  +----------------------------+       |   +--------------------------------+ |
                                       |                                      |
                                       |   |  the request path, in process    |
                                       |   v                                  |
                                       | U-3 role guard  --  401, then 403    |
                                       |   v                                  |
                                       | U-1 repositories  (C-14)             |
                                       |   v                                  |
                                       | U-1 connection pool                  |
                                       |   |                                  |
                                       +--------------------------------------+

                                                        |
                                                        v
                                   the Docker Compose network, by service name
                                                        |
                                                        v
                                     +---------------------------------------+
                                     | PostgreSQL                            |
                                     | the only container with a database    |
                                     |                                       |
                                     | x  never published to 0.0.0.0/0       |
                                     | x  U-6 opens no connection of its own |
                                     +---------------------------------------+

  x  no fourth container        x  no cluster, registry or orchestrator
  x  no queue, broker or worker x  no cache, breaker, bulkhead or session store
  x  no search index            x  no observability platform or alarm channel
  x  no cloud region, zone or provider
```

| Integration fact | Position | Source |
|---|---|---|
| **The topology** | **Three containers — `web`, `api` and PostgreSQL — and no fourth.** `e2e/` is **not** a container; it runs against the published `web` port, from the host or from a test runner | D-P1-31 · D-P1-01 · `component-dependency.md` §10, §11 constraint 9 |
| **Where this unit runs** | **Inside `api`.** C-7 and S-6 are `api/` code compiled into the same image. The unit introduces **no pool, no queue, no cache, no breaker, no probe and no sink of its own** | `unit-of-work.md` §5.3 · `u-6-…-nfr-design/logical-components.md` §1, §3 · `components.md` §3 |
| **How `web` reaches `api`** | **HTTP over the Compose network, by the internal service name.** The API never calls `web/` — no callback, no webhook, no server-initiated push | `component-dependency.md` §6.1, §10, §11 |
| **How `api` reaches PostgreSQL** | **Over the Compose network, by service name.** **The `api` container is the only one that opens a database connection**, and the connection pool it uses is **U-1's** | SRS §1.1 · D-P1-31 · `component-dependency.md` §10, §11 constraint 4 · `u-1-…-nfr-design/logical-components.md` §1 |
| **The published ports** | **`web`'s port for the local demo, and `api`'s port for `web/` and for `e2e/`.** The **PostgreSQL port is published only if the local demo needs it — never open to `0.0.0.0/0`**. **No port number is named by any approved source** | SRS §1.1 · SECURITY-07 · D-P1-31 · `component-dependency.md` §10, §11 constraint 5 |
| **What `web` may not hold** | **No database credential.** The `web` container holds no connection string, driver or credential, so there are none to leak | SECURITY-07 · `component-dependency.md` §11 constraint 3 |
| **What authorises this unit's routes** | **U-3's role guard, inside `api`.** It authenticates first (**401**), then checks the role (**403**); a route with no declared role is refused — **deny by default**. The required role is **`HR_OFFICER`** on all three endpoints, and the check is **server-side**, never in the client | SECURITY-06, SECURITY-08 · `components.md` C-1, C-2 · `component-methods.md` §3 · `business-rules.md` §3.3 |
| **What the unit may not reach** | **No store of its own.** It reaches the database only through **U-1's four approved accessors** — `LeaveRequestRepository.listAll` and `findById`, `LeaveBalanceRepository.listAll`, and `LeaveRequestYearSplitRepository.listByRequest` — and **calls no write accessor** | `services.md` §4.6 · `domain-entities.md` §6 · `services.md:248` |
| **What wraps the work** | **Nothing — the unit owns no transaction.** A query either returns its paged result or fails. There are exactly **three** transaction boundaries in the system — T-1, T-2 and T-3 — and **none of them is here** | `services.md` §4.6, §5 · `component-dependency.md` §11 constraint 10 · `business-rules.md` §2 |
| **Where a failure becomes a response** | **C-15 — one place, in U-1.** A refused read answers through it with **no stack trace, no database message and no internal detail**, and resources are released. **No service chooses a status code**: the boundary and C-15 do | SECURITY-15 · NFR-07 · `components.md` C-15 · `component-methods.md` §1.1, §1.2 |
| **What does not exist** | **No message bus, no event stream, no webhook and no server-initiated push.** The system is **synchronous request-response end to end** | `component-dependency.md` §6.1, §10, §11 · `u-6-…-nfr-design/logical-components.md` §3 |
| **What the unit cannot do** | **It cannot write.** There is no `HrService.approve` and no `HrService.reject`, and no code path in this unit writes `used_days`. **QA-208 proves the HR officer has no write route** | D-P1-39 · PRD §3 · QA-208 · `services.md` §4.6 · `nfr-requirements.md` §5.1 |

---

## 3. What this unit adds to the topology

**Nothing but three routes on a port that already exists.**

| Added | What it is | Source |
|---|---|---|
| **Three `GET` routes** | `GET /api/hr/leave-requests`, `GET /api/hr/leave-requests/:id` and `GET /api/hr/balances`, served on **`api`'s existing port**. **All three are `GET`** — the unit contributes no mutating contract | SRS §2.5 · `tech-stack-decisions.md` §4 · `domain-entities.md` §8 |
| **Its own endpoint contracts** | The paths, methods, access rules, status codes and payload schemas for those three endpoints, added to the **shared OpenAPI document authored by U-3** under D-UG-01. **The file path is not fixed by any approved decision** | D-UG-01 · NFR-01 · `unit-of-work-dependency.md` §3.3 |
| **Nothing else** | **No container, no service, no port, no volume, no pool, no queue, no cache, no probe, no sink, no index and no configuration value.** The unit is **in-process inside `api`** | D-P1-31 · `u-6-…-nfr-design/logical-components.md` §1, §3 · `unit-of-work.md` §5.3 |

**The one thing it adds that is structural rather than physical.** The **read-only shape** — the unit holds no write accessor at all — is what satisfies SECURITY-06's requirement that read and write be separated **by construction** rather than by configuration. It is a property of the code inside `api`, not a component of the topology.

---

## 4. What this unit does not add

| Not added | Why | Source |
|---|---|---|
| **A fourth container** | The topology is exactly three, and **no fourth may be introduced**. `e2e/` is not a container | D-P1-31 · `component-dependency.md` §11 constraint 9 |
| **A port of its own** | Its three routes are served on `api`'s existing port. **No port number is named by any approved source** | SECURITY-07 · `component-dependency.md` §10 |
| **A connection pool** | **U-1's** — the only pool in the system. Its size, statement timeout and connection ceiling are open parameters there | `u-1-…-nfr-design/logical-components.md` §1 · `u-1-…-nfr-requirements.md` §2, §10 |
| **A migration, a volume, a backup or a restore path** | **U-1's.** The unit holds no data of its own, so there is nothing of its own to persist, back up or restore | NFR-03 · RESILIENCY-12, RESILIENCY-13 · `u-6-…-nfr-design/logical-components.md` §3 |
| **A transaction boundary** | `services.md` §4.6's **Transaction** row for S-6 is **None**, and the three transaction boundaries are the only places a transaction may open | `services.md` §4.6, §5 · `component-dependency.md` §11 constraint 10 |
| **A queue, broker, worker or event stream** | No approved source specifies one anywhere in the system, and a read-only query service has nothing to enqueue | SRS §2.1–§2.5 · `u-6-…-nfr-design/logical-components.md` §3 |
| **A cache** | No approved source specifies a cache at any layer. The unit reads **live, paged results**; no cached, degraded or stale answer is invented | SRS §1.2 reason 5 · `u-6-…-nfr-design-patterns.md` §2, §4 |
| **A circuit breaker or a bulkhead** | RESILIENCY-10's clauses are **SHOULD**s; the unit's only external dependency is PostgreSQL, reached **in-process through U-1** | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| **A session store, token denylist or refresh-token mechanism** | No approved source specifies one, and the unit holds **no session state** | SRS §2.2 notes, §3.7 · `services.md` §5.4 · `component-dependency.md` §11 constraint 12 |
| **A health probe or a log sink** | **U-1's.** RESILIENCY-06's shallow and deep probes and SECURITY-03's centralized log service bind there; the unit has no process of its own to probe and **no log line is invented here** | RESILIENCY-06 · SECURITY-03, SECURITY-14 · `u-6-…-nfr-design/logical-components.md` §3 |
| **An observability platform, dashboard tool or alarm channel** | RESILIENCY-05 and RESILIENCY-07 fix the obligations; **no approved source names a platform, a tool or a channel** | RESILIENCY-05, RESILIENCY-07 · `nfr-requirements.md` §11.1, §11.2 |
| **Distributed tracing** | **N/A** — RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"*, and the architecture is not multi-service | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| **A load balancer, API gateway or CDN** | **SECURITY-02 is N/A project-wide** — none exists in this project | SECURITY-02 · `aidlc-state.md` SECURITY-02 |
| **A secrets manager** | **Not named, and not applicable.** The unit handles no credential, and no secrets-manager product is named by any approved source | SECURITY-12 · D-P1-19 · `u-6-…-nfr-design/logical-components.md` §3 |
| **A fixture store or test-data service** | Supplying the environment is **CI's obligation** under D-P1-30, not a component. No fixture store, snapshot mechanism or test-data service is specified | D-P1-28 · D-P1-30 · `u-9-…-nfr-design/logical-components.md` §3 |
| **A search index or full-text configuration** | **No — and its absence is an unresolved approved-source conflict.** E-06-S10's AC-1 and QA-228/QA-229 require a search surface, but the approved query carries **no name field** and `components.md` §7.1 SR-20 records that **no separate search surface was added**. Open Item 27 item 5 | E-06-S10 · QA-228, QA-229 · `components.md` §7.1 SR-20 · `nfr-requirements.md` §8.1, §10 |
| **An index strategy** | **An open parameter originating at this unit.** SRS §1.2 reason 5 names the paged-list implementation; **no approved source names an index**, and none is invented | SRS §1.2 reason 5 · FR-12 · `nfr-requirements.md` §3, §10 · `aidlc-state.md` Open Item 28 item 10 |
| **A cloud provider, region, zone, cluster, registry or orchestrator** | **None may be named.** D-P1-31 places registries, Kubernetes, clusters and production infrastructure out of scope, and D-P1-32 records no regional topology | D-P1-31 · D-P1-32 · RESILIENCY-08 |
| **A deployment step, a deployment credential or production infrastructure** | The pipeline is **validation only** and deploys nowhere. **Production readiness is not claimed** | D-P1-28 · D-P1-25 · SRS §7.1, §7.4 |

---

## 5. What this document does not decide

| Not decided | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **A cloud provider, region, zone or cloud service name** | No approved source names AWS, Azure or GCP; D-P1-32 records no regional topology |
| **A base image, a runtime version or an image tag** | SECURITY-09 and SECURITY-10 fix the obligation; no approved source names a value |
| **A CPU or memory limit, or a per-unit quota** | RESILIENCY-09 fixes the obligation; no approved source fixes a value, and a unit is not a runtime boundary |
| **A port number, a subnet or a network name** | No approved source fixes one |
| **The default `pageSize` and its maximum** | No approved value |
| **Which sort fields the HR lists accept, and the default order** | SRS §2.1 requires sortability; no approved source names a field |
| **The index strategy** | SRS §1.2 reason 5 names the paged-list implementation; no approved source names an index |
| **The search parameter, its matching rule and the column it matches** | E-06-S10 and QA-228/QA-229 require a search, but the approved query carries no name field and `components.md` §7.1 SR-20 records that no separate search surface was added — Open Item 27 item 5; **the user's call** |
| **Whether the HR list row carries the employee's identity** | The approved summary shapes carry no employee id, yet SRS §2.5 requires an every-employee list filterable by employee — Open Item 27 item 6 |
| **The story assignment behind QA-231** | E-06-S10's AC-4 is checkpointed against a **manager** endpoint owned by U-5, while the story is assigned to U-6 under the AC-1-surface rule. **The assignment is approved and unchanged** |
| **`DomainError`'s status mapping** | Carried from U-2 — Open Item 27 item 2 |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; no approved decision fixes the path |
| **The connection-pool size, statement timeout and connection ceiling** | U-1's open parameters; this unit introduces no pool of its own |
| **The backup schedule, retention period and validation cadence** | U-1's open parameters; RESILIENCY-12 requires the practice, no approved source fixes the numbers |
| **The log destination, retention period and alert channel** | U-1's open parameters; SECURITY-03 and SECURITY-14 require the practice, no approved source fixes the values |
| **The health-endpoint path** | RESILIENCY-06 requires the endpoint; no approved source fixes the path |
| **A retry, backoff or reconnection policy** | D-P1-34 fixes the scenarios, not the mechanism |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one; the obligations are U-1's |
| **A secrets-manager product, a dependency scanner or an SBOM tool** | SECURITY-10 and SECURITY-12 require the practice; no approved source names a product |
| **A queue, a cache, a circuit breaker, a bulkhead, a session store, a fixture store or a search index** | No approved source specifies any of them |
| **A fourth container, a registry, a cluster or an orchestrator** | D-P1-31 fixes three containers and places registries, clusters and production infrastructure out of scope |
| **Production readiness** | Not claimed — D-P1-25. Completion is an acceptance state, not an operational state |
| **Change management** | Exempt — N/A, per D-P1-27 |
| **The test-runner choice** | Construction-stage implementation detail |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage records deployment topology; it never creates a rule |

---

**End of `deployment-architecture.md` for U-6.**
