# Deployment Architecture — U-9 End-to-End

**Stage:** Construction — Infrastructure Design
**Unit:** U-9 End-to-End
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-9-end-to-end-infrastructure-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-9-end-to-end/infrastructure-design/infrastructure-design.md`
**Owns:** **No component.** `components.md` §4 records `e2e/` as **not a component** — it is the Playwright test suite, not a component of the running system
**Services:** *(none)* · **Transactions:** *(none)* · **Depends on:** **U-1 … U-8, running.** U-9 runs against the assembled stack, as a client

> This document records **where this unit runs and what it reaches**. It creates no requirement, no decision and no target. Every position below is read from an approved artefact, a closed decision or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.

---

## 1. Where this unit runs

| | |
|---|---|
| **The deployment target of the project** | **Docker Compose, for the local demo environment only.** `web`, `api` and PostgreSQL each run in a separate container. **Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope** | D-P1-31 · D-P1-01 · SRS §1.1, §7.1 |
| **Where U-9 runs** | **Outside the stack — from the host or a test runner, against the published `web` port.** **U-9 is not a container.** D-P1-01 and D-P1-31 fix exactly three — `web`, `api`, PostgreSQL — and `e2e/` is not one of them | D-P1-01, D-P1-31 · `components.md` §4 · `component-dependency.md` §10 · `unit-of-work.md` §6.3.9 row 6 |
| **What runs** | **The Playwright runner** — the unit's one logical component, and a **test tool rather than a runtime component**. The suite is fixed as **Playwright and nothing else is named** | D-P1-01 · `nfr-design/logical-components.md` §1 · `tech-stack-decisions.md` §1 |
| **When it runs** | **Wave 4 of the approved build order** — after U-7, which needs U-4. It **requires the running stack** and cannot start before U-1 … U-8 are complete | D-UG-02 · `unit-of-work.md` §6.3.9 row 3 · `business-logic-model.md` §7 |
| **In CI** | **The pipeline does run the Playwright e2e suite, and the workflow must provide the required test database and application environment.** That is a **CI service, not a fourth application container** — the three-container topology is unchanged | D-P1-28 · D-P1-30 · D-P1-31 |
| **What it owns** | **Execution** — the **253** API-level and the **6** browser-level checkpoints, **261** in total, and **no component, service or transaction of its own** | `unit-of-work.md` §6.2, §6.3.9 row 1 · `business-logic-model.md` §3 |

---

## 2. The deployment topology

```
  +--------------------------------------------------------------------+
  |  HOST OR TEST RUNNER                                               |
  |  e2e/ is NOT a container -- it owns no component, no service,      |
  |  no transaction and no state of its own                            |
  |                                                                    |
  |   +------------------------------------------------------------+   |
  |   |  THE PLAYWRIGHT RUNNER                                     |   |
  |   |  the unit's one logical component -- a test tool,          |   |
  |   |  not a runtime component.  Fixed as Playwright by D-P1-01. |   |
  |   |                                                            |   |
  |   |  253 API-level checkpoints      --> the HTTP contract      |   |
  |   |    6 browser-level checkpoints  --> drive web/             |   |
  |   |                                                            |   |
  |   |  x  api/ internals           never imported                |   |
  |   |  x  PostgreSQL direct        never reached                 |   |
  |   |  x  any test-only endpoint   none exists                   |   |
  |   |                                                            |   |
  |   |  every refusal asserts the STATUS and the BODY             |   |
  |   +------------------------------------------------------------+   |
  +--------------------------------------------------------------------+

                              |
                              |  HTTP only, against the published web port
                              |  the port NUMBER is an open parameter
                              v

  +--------------------------------------------------------------------+
  |  CONTAINER 1 -- web                                                |
  |  the Next.js application.  The browser reaches the stack here.     |
  |  Holds no database credential and no leave logic.                  |
  +--------------------------------------------------------------------+

                              |
                              |  HTTP /api over the Compose network
                              v

  +--------------------------------------------------------------------+
  |  CONTAINER 2 -- api                                                |
  |  NestJS, the domain/ package, the six repositories and the         |
  |  in-process renderer, behind U-3's guard.                          |
  +--------------------------------------------------------------------+

                              |
                              |  SQL over the Compose network, by service name
                              v

  +--------------------------------------------------------------------+
  |  CONTAINER 3 -- PostgreSQL                                         |
  |  never published to 0.0.0.0/0 -- and x from e2e/.                  |
  |  The api container is the only one that opens a connection.        |
  +--------------------------------------------------------------------+
```

| Integration fact | Position | Source |
|---|---|---|
| **What the suite runs against** | **The assembled stack, as a client.** **253** API-level checkpoints call the HTTP contract and **6** browser-level checkpoints drive `web/` through Playwright — **261** in total, and **no component, service or transaction of its own** | `unit-of-work.md` §6.2, §6.3.9 row 1 · `business-logic-model.md` §3 · `components.md` §4 |
| **The black-box constraint** | The `e2e/` dependency matrix marks **`api/` internals with ✗ and PostgreSQL with ✗**. The suite reaches the stack **only through the browser**, and the browser reaches it through `web/`. **Nothing in `e2e/` short-circuits that path** | `component-dependency.md` §5, §10, §11 constraints 4 and 8 · D-4 · `unit-of-work.md` §6.3.9 rows 4, 5 |
| **Why the constraint matters** | **No checkpoint can prove an authorization rule by calling past it** — every refusal it observes is the one a real user would receive. A helper that reached into `api/` would break constraint 8, which is why the suite's independence is a maintainability property as well as a security one | `unit-of-work.md` §6.3.9 rows 4, 5 · `component-dependency.md` §11 constraint 8 |
| **What a refusal test asserts** | **The status code and the body — both, on every refusal.** The API's error payload is `{ code, message, field? }`, so a bad-input test checks the status **and** the reason `code`, and a 422 checks the `field` too | NFR-15 · mentor Test rule 3 · NFR-07 · UX-02 · `component-methods.md` §1.1 · SRS §2.1 |
| **How the several 409s are told apart** | **By the reason `code` in the body** — already decided, self-approval, cancel after a decision, overlap and insufficient balance all answer 409. **This is precisely why a refusal test must assert the body and not the status alone.** The suite does **not** map a `code` to a status; that mapping is the API's, done once in C-15 | `component-methods.md` §1.1, §1.2, §16 · `components.md` C-15 · SRS §2.1 |
| **Does the suite duplicate any computation?** | **No, structurally.** The working-day rule is backend-only, there is **no shared package between `api/` and `web/`**, and constraint 8 forbids importing `api/` internals — so **a checkpoint asserts the figure the API returned; it never recomputes one** | `application-design.md` §6.10 · `component-dependency.md` §11 constraint 8 · `unit-of-work.md` §6.3.9 row 5 |
| **The `data-testid` dependency** | **U-9 consumes the attributes and fixes none of them.** The obligation is carried by **U-8**, which owns the UI; `code-generation.md` fixes the four rules. The six checkpoints that depend on them are **QA-116 and QA-223 … QA-227** | `code-generation.md` Automation Friendly Code Rules · `unit-of-work.md` §3.8, §6.3.8 row 9 · `u-8-…-functional-design/frontend-components.md` §7 |
| **The credential the suite uses** | **The seed's, from the environment.** QA-245 proves the initial passwords come from environment only and QA-244 proves no plain-text password is in the seed or the repository. **No approved source states the mechanism beyond that** — an open parameter | QA-244, QA-245 · FR-08 · D-P1-19 · NFR-05 · `unit-of-work.md` §6.3.1 |
| **What the suite needs from the seed** | A **runnable dataset**: the three leave types; one HR officer, eight managers and the demo employees; the fixed `manager_id` tree rooted at exactly one top manager; the opening balance rows at **Annual 10, Sick 10, Casual 5**; and the `en`/`bn` template set. **By D-P1-39 the demo seed contains no leave request from the top manager.** **The seed's shapes are U-1's; its creation and application remain under the user's control** | D-P1-07, D-P1-14, D-P1-19, D-P1-20, D-P1-21, D-P1-39 · SR-06, SR-11, SR-17 · `unit-of-work.md` §6.3.1 |
| **The database posture** | **PostgreSQL is never published to `0.0.0.0/0`, and the suite may not reach it at all.** The `api` container is the only one that opens a database connection, and the `web` container holds no database credential | SECURITY-07 · SRS §1.1 · `component-dependency.md` §10, §11 constraints 3, 4 and 5 |
| **What does not exist** | **No message bus, no event stream and no webhook.** The suite calls outward only | `component-dependency.md` §6.1, §10, §11 |

---

## 3. What this unit adds to the topology

| Added | Position | Source |
|---|---|---|
| **A test runner outside the stack** | **The Playwright runner**, running from the host or a test runner. It is the unit's one logical component, and it is **a test tool rather than a runtime component** | D-P1-01 · `nfr-design/logical-components.md` §1 · `component-dependency.md` §10 |
| **An outbound HTTP client** | **One path: outward, against the published `web` port.** The port number itself is an **open parameter** — a deployment value no approved source fixes | `component-dependency.md` §5, §10 · `nfr-requirements.md` §6, §10 |
| **Execution of 261 checkpoints** | **253** API-level and **6** browser-level, and **no component, service or transaction of its own** | `unit-of-work.md` §6.2, §6.3.9 row 1 |
| **A CI obligation, not a CI component** | D-P1-30 records that the pipeline **does** run the suite and that **the workflow must provide the test database and the application environment**. **Supplying the environment is CI's obligation, not a component of this unit** | D-P1-28 · D-P1-30 |

**Nothing else is added.** The unit contributes no container, no service, no port, no volume, no store, no queue, no cache, no probe and no sink.

---

## 4. What this unit does not add

| Not added | Why | Source |
|---|---|---|
| **A fourth container** | **U-9 is not a container.** D-P1-01 and D-P1-31 fix three — `web`, `api`, PostgreSQL — and `e2e/` is not one of them. `component-dependency.md` §11 constraint 9 forbids introducing a fourth | D-P1-01, D-P1-31 · `component-dependency.md` §10, §11 constraint 9 |
| **A test-only endpoint or internal access path** | The `e2e/` dependency matrix marks `api/` internals and PostgreSQL with ✗. **No internal access, no direct database read, no import from `api/` internals and no test-only endpoint exists** | `component-dependency.md` §5, §11 constraints 4 and 8 · `unit-of-work.md` §6.3.9 rows 4, 5 |
| **A test database or fixture store** | **Supplying the environment is CI's obligation.** **No fixture store, no snapshot mechanism and no test-data service is specified by any approved source** | D-P1-28 · D-P1-30 |
| **A queue, broker, worker or event stream** | No approved source specifies one anywhere in the system | SRS §2.1–§2.5 · `component-dependency.md` §6.1, §10, §11 |
| **A cache** | No approved source specifies a cache at any layer, and **a test suite that cached a response would stop testing the system** | `nfr-requirements.md` §3 |
| **A circuit breaker or a bulkhead** | A test suite has no dependency to break and holds no pool. **The suite's worker count is an open parameter, not a bulkhead** | RESILIENCY-10 · `nfr-requirements.md` §3, §10 |
| **A connection pool** | U-1's, and it belongs to the `api/` process. The suite holds none | `u-1-…-nfr-design/logical-components.md` §1 · `component-dependency.md` §5 |
| **A health probe** | RESILIENCY-06's shallow and deep probes are U-1's. **No health-endpoint path is fixed by any approved source**, and **no suite-level readiness policy is stated** | RESILIENCY-06 · SRS §7.2 |
| **A log sink** | SECURITY-03's centralized log service and SECURITY-14's append-only retention are U-1's. **QA-246 is the `*(runtime)*` row that proves it** | SECURITY-03, SECURITY-14 · NFR-09 · QA-246 |
| **A session store, token denylist or refresh-token mechanism** | No approved source specifies one, and the suite holds no session state of its own | SRS §2.2 notes · SRS §3.7 · `component-dependency.md` §11 constraint 12 |
| **A secrets manager** | **Not named.** The suite obtains its credential from the environment per QA-245; no secrets-manager product is named by any approved source | SECURITY-12 · D-P1-19 · QA-245 |
| **An observability platform, dashboard or alarm** | RESILIENCY-05, RESILIENCY-07 and SECURITY-14 are allocated at U-1, and **no platform, tool or channel is named by any approved source** | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 |
| **A load balancer, API gateway or CDN** | **SECURITY-02 is N/A project-wide** — none exists in this project | SECURITY-02 · `aidlc-state.md` SECURITY-02 |
| **Auto-scaling, HA, multi-region or failover** | D-P1-26 records no HA, multi-region or automated failover; D-P1-31 records one instance of each Compose service and no cluster; RESILIENCY-08 is N/A project-wide | D-P1-26 · D-P1-31, D-P1-32 · RESILIENCY-08, RESILIENCY-09 |
| **A deployment step or deployment credentials** | D-P1-28 fixes the pipeline as **validation only** | D-P1-28 |

---

## 5. What this document does not decide

| Not decided | Why |
|---|---|
| **The published `web` port number** | A deployment value; no approved source fixes it |
| **The Playwright spec file layout** | `unit-of-work.md` §5.3 records it as Construction's work |
| **The suite's run-time budget, worker count and per-test timeout** | No approved source states one |
| **A readiness, health-check, wait or retry policy for the stack** | SRS §7.2 requires config that starts the app; no approved source states a wait policy |
| **How the suite obtains a credential at run time** | QA-245 fixes that the initial passwords come from the environment; no approved source states the mechanism beyond that |
| **The individual `data-testid` strings** | The **rule** is fixed by `code-generation.md`; the values are U-8's and a Code Generation detail |
| **The dependency vulnerability scanner and SBOM tool** | SECURITY-10 requires one; no approved source names it — carried from U-1 |
| **The default `pageSize` and its maximum** | No approved value; the suite asserts against whatever the API returned |
| **The index strategy** | Carried from U-6 — the suite owns no query |
| **The test-runner choice for the unit tests** | Construction-stage implementation detail. The `e2e/` suite itself is fixed as **Playwright** by D-P1-01 |
| **The seed's creation and application** | The seed's **shapes** are U-1's; its creation and application remain under the user's control |
| **A `code`-to-status mapping inside the suite** | The mapping is the API's, done once in C-15. The suite asserts the status **and** the body; it does not map a `code` to a status |
| **Coverage for `POST /api/auth/logout`** | **Open Item 25.** No story, criterion or checkpoint is created, and U-9 does not fill the gap |
| **Whether the Gate F endpoint-coverage tables in `stories.md` §10 and `qa-checkpoints.md` §5 are amended from sixteen to seventeen** | `application-design.md` §8.3 reports them as affected and left unmodified — **the user's call** |
| **The SR/INV numbering conflict** | `unit-of-work.md` §7.2 reports the design layer's divergence from the SRS and leaves it to the user. **U-9 uses the SRS's numbering only** |
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **Any cloud provider, region or zone** | No approved source names AWS, Azure or GCP; D-P1-32 records that regional topology does not apply |
| **Production readiness** | D-P1-25 — completion is an acceptance state, not an operational state |
| **Change management** | D-P1-27 — exempt, N/A |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This document records where the unit runs and creates nothing |

---

**End of `deployment-architecture.md` for U-9.**
