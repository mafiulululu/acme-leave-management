# Logical Components — U-9 End-to-End

**Stage:** Construction — NFR Design
**Unit:** U-9 End-to-End
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-9-end-to-end-nfr-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-9-end-to-end/nfr-design/nfr-design-patterns.md`

> This document records **the logical components this unit's approved design already names** and their integration patterns. It creates no requirement, no decision and no target. Where the workflow's examples — queues, caches, circuit breakers — have no approved source at this unit, that is stated with its reason rather than filled.

---

## 1. The components this unit's approved design names

**One — and it is a test tool rather than a runtime component.**

| # | Component | What it is | What is fixed | What is open |
|---|-----------|-----------|---------------|--------------|
| 1 | **The Playwright runner** | The `e2e/` suite, fixed as **Playwright** by D-P1-01. It runs against the assembled stack **as a black-box client**, from the host or a test runner, against the **published `web` port** | **The suite is Playwright and nothing else is named.** **U-9 is not a container** — D-P1-01 and D-P1-31 fix three (`web`, `api`, PostgreSQL) and `e2e/` is not one of them. **The black-box contract** — the suite may not reach past the authorization layer | **The Playwright spec file layout** — `unit-of-work.md` §5.3 records it as Construction's work. **The suite's run-time budget, worker count and per-test timeout** — no approved source states one. **The published `web` port number** — a deployment value |

**No other logical component is named at this unit.** No queue, no cache, no fixture store, no session store, no probe, no sink. The connection pool, migration runner, health probe and log sink are all **U-1's**, and U-9 holds no pool of any kind.

**Sources.** D-P1-01 · D-P1-31 · `components.md` §4 · `component-dependency.md` §5, §10, §11 constraints 4 and 8 · `tech-stack-decisions.md` §2, §3, §4 · `unit-of-work.md` §5.3, §6.3.9 · `nfr-requirements.md` §1, §6, §10 · `u-1-…-nfr-design/logical-components.md` §1.

---

## 2. How they connect

**Black-box HTTP and browser calls, outward only — and the suite may not reach past the authorization layer.**

```
  e2e/  —  NOT a container · holds no state · owns no component
  ┌──────────────────────────────────────────────────────────────────┐
  │                                                                  │
  │   Playwright runner                                              │
  │        │                                                         │
  │        ├── 253 API-level checkpoints  ──▶  the HTTP contract     │
  │        └──   6 browser-level checkpoints ──▶ drive web/          │
  │                                                 │                │
  │   ✗ api/ internals            ✗                 │                │
  │   ✗ PostgreSQL direct         ✗                 │                │
  │   ✗ no test-only endpoint     ✗                 │                │
  │                                                 │                │
  │   every refusal: assert the STATUS **and** the BODY             │
  │        422 ──▶ status + code + field                            │
  │        409 ──▶ the reason `code` distinguishes the five causes  │
  │        404 ──▶ another user's record, indistinguishable         │
  │        *(no route)* ──▶ a route that must not exist and does     │
  │                         is a FAILING checkpoint                  │
  └──────────────────────────┬───────────────────────────────────────┘
                             │  HTTP, against the published web port
                             ▼
  ┌──────────────────────────────────────────────────────────────────┐
  │  web  ──▶  api  ──▶  U-3 guard → S-1…S-7 → U-1 repositories      │
  │  the browser reaches the stack; the suite reaches only the       │
  │  browser's path. Nothing in e2e/ short-circuits it.              │
  └──────────────────────────┬───────────────────────────────────────┘
                             │  Compose network, by service name
                             ▼
                      ┌──────────────┐
                      │  PostgreSQL  │  never open to 0.0.0.0/0
                      │  ✗ from e2e/ │
                      └──────────────┘
```

| Integration fact | Position | Source |
|---|---|---|
| **What the suite runs against** | **The assembled stack, as a client.** **253** API-level checkpoints call the HTTP contract and **6** browser-level checkpoints drive `web/` through Playwright — **261** in total, and **no component, service or transaction of its own** | `unit-of-work.md` §6.2, §6.3.9 row 1 · `u-9-…-functional-design/business-logic-model.md` §3 · `components.md` §4 · `nfr-requirements.md` §2 |
| **The black-box constraint** | The `e2e/` dependency matrix marks **`api/` internals with ✗ and PostgreSQL with ✗**. The suite reaches the stack **only through the browser**, and the browser reaches it through `web/`. **Nothing in `e2e/` short-circuits that path** | `component-dependency.md` §5, §10, §11 constraints 4 and 8 · D-4 · `unit-of-work.md` §6.3.9 rows 4, 5 · `nfr-requirements.md` §5.1 |
| **Why the constraint matters** | **No checkpoint can prove an authorization rule by calling past it** — every refusal it observes is the one a real user would receive. A helper that reached into `api/` would break constraint 8, which is why the suite's independence is a maintainability property as well as a security one | `unit-of-work.md` §6.3.9 rows 4, 5 · `component-dependency.md` §11 constraint 8 · `nfr-requirements.md` §5.1, §8 |
| **What a refusal test asserts** | **The status code and the body — both, on every refusal.** The API's error payload is `{ code, message, field? }`, so a bad-input test checks the status **and** the reason `code`, and a 422 checks the `field` too | NFR-15 · mentor Test rule 3 · NFR-07 · UX-02 · `component-methods.md` §1.1 · SRS §2.1 · `nfr-requirements.md` §7 |
| **How the several 409s are told apart** | **By the reason `code` in the body** — already decided, self-approval, cancel after a decision, overlap and insufficient balance all answer 409. **This is precisely why a refusal test must assert the body and not the status alone.** The suite does **not** map a `code` to a status; that mapping is the API's, done once in C-15 | `component-methods.md` §1.1, §1.2, §16 · `components.md` C-15 · SRS §2.1 · `nfr-requirements.md` §7 |
| **Does the suite duplicate any computation?** | **No, structurally.** The working-day rule is backend-only, there is **no shared package between `api/` and `web/`**, and constraint 8 forbids importing `api/` internals — so **a checkpoint asserts the figure the API returned; it never recomputes one.** This is what makes the suite an independent check rather than a second implementation that happens to agree | `application-design.md` §6.10 · `component-dependency.md` §11 constraint 8 · `unit-of-work.md` §6.3.9 row 5 · `nfr-requirements.md` §3 |
| **The `data-testid` dependency** | **U-9 consumes the attributes and fixes none of them.** The obligation is carried by **U-8**, which owns the UI; `code-generation.md` fixes the four rules. The six checkpoints that depend on them are **QA-116 and QA-223 … QA-227** | `code-generation.md` Automation Friendly Code Rules · `unit-of-work.md` §3.8, §6.3.8 row 9 · `u-8-…-functional-design/frontend-components.md` §7 · `nfr-requirements.md` §8 |
| **The credential the suite uses** | **The seed's, from the environment.** QA-245 proves the initial passwords come from environment only and QA-244 proves no plain-text password is in the seed or the repository. **No approved source states the mechanism beyond that**, and the seed's shapes are U-1's while its creation and application remain under the user's control | QA-244, QA-245 · FR-08 · D-P1-19 · NFR-05 · `unit-of-work.md` §6.3.1 · `nfr-requirements.md` §5.4, §10 |
| **What the suite needs from the seed** | A **runnable dataset**: the three leave types; one HR officer, eight managers and the demo employees; the fixed `manager_id` tree rooted at exactly one top manager; the opening balance rows at **Annual 10, Sick 10, Casual 5**; and the `en`/`bn` template set. **By D-P1-39 the demo seed contains no leave request from the top manager**, so no request is ever awaiting a decider above them (QA-236) | D-P1-07, D-P1-14, D-P1-19, D-P1-20, D-P1-21, D-P1-39 · SR-06, SR-11, SR-17 · `unit-of-work.md` §6.3.1 · `nfr-requirements.md` §7 |
| **What is preserved verbatim** | **Moving where a checkpoint *runs* is not moving what it *proves*.** The **definition**, the **test name** (`qa_<story>_<slug>`), the **`Proves` column** and the **criterion↔checkpoint pairing** are all preserved exactly. **No row is added, removed or renumbered** | `unit-of-work.md` §6.2, §6.3.9 row 7, §7.2 · `qa-checkpoints.md` §1, §4 · `nfr-requirements.md` §7 |
| **The numbering rule** | The suite uses the **SRS's SR/INV numbering only** — the numbering `stories.md` and `qa-checkpoints.md` §4.1/§4.2 already use — and does **not** propagate the design layer's divergent labels | `unit-of-work.md` §7.2 · `u-9-…-functional-design/business-logic-model.md` §13 · `nfr-requirements.md` §7 |
| **What does not exist** | **No message bus, no event stream and no webhook.** The suite calls outward only | `component-dependency.md` §6.1, §10, §11 |

---

## 3. The components this stage does not introduce

**Each row states what the workflow's category asks about, and why this unit has none.**

| Component | Introduced? | Why |
|---|---|---|
| **A fourth container** | **No — and the absence is a recorded design fact** | **U-9 is not a container.** D-P1-01 and D-P1-31 fix three — `web`, `api`, PostgreSQL — and `e2e/` is not one of them. It runs from the host or a test runner against the **published `web` port** | D-P1-01, D-P1-31 · `components.md` §4 · `component-dependency.md` §10 · `unit-of-work.md` §6.3.9 row 6 · `nfr-requirements.md` §1, §6 |
| **Queue / message broker / background worker** | **No** | No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system, and the suite has nothing to enqueue | SRS §2.1–§2.5 · `nfr-requirements.md` §2 |
| **Cache** | **No** | No approved source specifies a cache at any layer, and **a test suite that cached a response would stop testing the system** | `nfr-requirements.md` §3 |
| **Test database or fixture store** | **No — and supplying the environment is CI's obligation, not a component of this unit** | D-P1-30 records that the Playwright e2e suite **does** run in CI and that **the workflow must provide the test database and the application environment**. **No fixture store, no snapshot mechanism and no test-data service is specified by any approved source** | D-P1-28 · D-P1-30 · `requirement-verification-questions.md` Q28, Q29 · `nfr-requirements.md` §2, §8 |
| **Circuit breaker** | **No** | A test suite has no dependency to break, and no approved source specifies one | RESILIENCY-10 · `components.md` §4 |
| **Bulkhead** | **No** | U-9 holds no pool. **The suite's worker count is an open parameter**, not a bulkhead | `nfr-requirements.md` §3, §10 |
| **Connection pool** | **No** | U-1's, and it belongs to the `api/` process. The suite holds none | `u-1-…-nfr-design/logical-components.md` §1 · `component-dependency.md` §5 |
| **Health probe** | **No** | RESILIENCY-06's shallow and deep probes are U-1's. **No health-endpoint path is fixed by any approved source**, and **no suite-level readiness policy is stated** — that gap is recorded as an open parameter | RESILIENCY-06 · SRS §7.2 · `u-1-…-nfr-requirements.md` §4, §10 · `nfr-requirements.md` §10 |
| **Log sink** | **No** | SECURITY-03's centralized log service and SECURITY-14's append-only retention are U-1's. **QA-246 is the `*(runtime)*` row that proves it**, and no component owns logging, so none is cited | SECURITY-03, SECURITY-14 · NFR-09 · QA-246 · `nfr-requirements.md` §11.1 |
| **Session store / token denylist / refresh-token mechanism** | **No** | No approved source specifies one, and the suite holds no session state of its own | SRS §2.2 notes · `services.md` §5.4 · `u-3-…-nfr-requirements.md` §4, §10 |
| **Backup component** | **No** | RESILIENCY-12 binds at U-1's store. The suite holds no data of its own | RESILIENCY-12 · `u-1-…-nfr-requirements.md` §11.2 |
| **Secrets manager** | **Not named** | The suite obtains its credential **from the environment** per QA-245. **No secrets-manager product is named by any approved source** | SECURITY-12 · D-P1-19 · QA-245 · `nfr-requirements.md` §5.4, §10 |
| **Observability stack** | **No** | RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at U-1 | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| **Load balancer / API gateway / CDN** | **No — and SECURITY-02 is N/A project-wide** | No load balancer, API gateway or CDN exists in this project | SECURITY-02 · `aidlc-state.md` SECURITY-02 |
| **A test-only endpoint or internal access path** | **No — and the absence is the unit's defining constraint** | The `e2e/` dependency matrix marks `api/` internals and PostgreSQL with ✗, so **no internal access, no direct database read and no test-only endpoint exists**. This is what makes every refusal the suite observes the one a real user would receive | `component-dependency.md` §5, §11 constraints 4 and 8 · `unit-of-work.md` §6.3.9 rows 4, 5 · `nfr-requirements.md` §5.1 |

---

## 4. What this document does not decide

| Not decided | Why |
|---|---|
| **Coverage for `POST /api/auth/logout`** | **Open Item 25.** No story, criterion or checkpoint is created, and U-9 does not fill the gap |
| **Whether the Gate F endpoint-coverage tables in `stories.md` §10 and `qa-checkpoints.md` §5 are amended from sixteen to seventeen** | `application-design.md` §8.3 reports them as affected and left unmodified — **the user's call** |
| **The SR/INV numbering conflict** | `unit-of-work.md` §7.2 reports the design layer's divergence from the SRS and leaves it to the user. **U-9 uses the SRS's numbering only** |
| **The suite's run-time budget, worker count and per-test timeout** | No approved source states one |
| **A readiness, health-check, wait or retry policy for the stack** | SRS §7.2 requires config that starts the app; no approved source states a wait policy |
| **How the suite obtains a credential at run time** | QA-245 fixes that the initial passwords come from the environment; no approved source states the mechanism beyond that |
| **The published `web` port number** | A deployment value; no approved source fixes it |
| **The Playwright spec file layout** | `unit-of-work.md` §5.3 records it as Construction's work |
| **The individual `data-testid` strings** | The **rule** is fixed by `code-generation.md`; the values are U-8's and a Code Generation detail |
| **The dependency vulnerability scanner and SBOM tool** | SECURITY-10 requires one; no approved source names it — carried from U-1 |
| **The default `pageSize` and its maximum** | No approved value; the suite asserts against whatever the API returned |
| **The seed's creation and application** | The seed's **shapes** are U-1's; its creation and application remain under the user's control |
| **The index strategy** | Carried from U-6 — the suite owns no query |
| **A queue, a cache, a circuit breaker, a bulkhead, a session store or a fixture store** | No approved source specifies any of them |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one; the obligations are U-1's |
| **The test-runner choice for the unit tests** | Construction-stage implementation detail. The `e2e/` suite itself is fixed as **Playwright** by D-P1-01 |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage names components and integration patterns, never new rules |

---

**End of `logical-components.md` for U-9.**
