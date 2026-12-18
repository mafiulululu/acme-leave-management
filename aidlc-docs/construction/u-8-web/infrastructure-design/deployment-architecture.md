# Deployment Architecture — U-8 Web

**Stage:** Construction — Infrastructure Design
**Unit:** U-8 Web
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-8-web-infrastructure-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-8-web/infrastructure-design/infrastructure-design.md`
**Owns:** **W-1** Auth screens · **W-2** Employee shell · **W-3** Manager shell · **W-4** HR shell · **W-5** Shared UI
**Services:** *(none)* — `web/` has no service layer; it calls the API over HTTP · **Transactions:** *(none)* · **Depends on:** **the API's HTTP contract — not on a unit.** Under **D-UG-01** the initial shared OpenAPI document is authored by U-3; U-4, U-5, U-6 and U-7 add their own endpoint contracts; **U-8 consumes it**

> This document records **where this unit deploys and what it reaches**. It creates no requirement, no decision and no target. Every position below is read from an approved artefact, a closed decision or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.

---

## 1. Where this unit deploys

| | |
|---|---|
| **The deployment target of the project** | **Docker Compose, for the local demo environment only.** `web`, `api` and PostgreSQL each run in a separate container. **Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope** | D-P1-31 · D-P1-01 · SRS §1.1, §7.1 |
| **Where U-8 deploys** | **As the `web` container itself — the only unit that owns a container.** W-1 … W-5 are `web/` components, compiled into the `web` image and started by the same `docker compose up`. **It adds no container and introduces no fourth** | D-P1-31 · D-P1-01 · `component-dependency.md` §10, §11 constraint 9 · `unit-of-work.md` §5.3 · NFR-04 · SRS §7.1 |
| **What runs there** | **The Next.js application**, and the unit's one logical component — the **`useApiMutation` hook**, W-5's only write path, alongside the two sibling method shapes: `apiClient.request<T>(path, options?)` — **the single way out** · `useApiQuery<T>(path, deps)` — **the only read path** · `useApiMutation<TInput, TOutput>(path, method: 'POST')` — **the only write path, typed `'POST'` because every mutating endpoint in the SRS is a `POST`**. It is a **code-level boundary rather than infrastructure** | D-P1-01 · `nfr-design/logical-components.md` §1 · `component-methods.md` §17 · `tech-stack-decisions.md` §1 |
| **What it publishes** | **The browser's port, for the local demo.** **The port number is an open parameter** — a deployment value no approved source fixes | `component-dependency.md` §10 · `aidlc-state.md` Open Item 29 |
| **What it reaches** | **`api` over the internal network, by service name, over HTTP only.** It never connects to PostgreSQL, and it holds **no database credential, driver or connection string** | D-3 · SECURITY-07 · `component-dependency.md` §6.1, §10, §11 constraints 3, 4 |
| **What it carries** | **SECURITY-04 in full** — the HTML-serving endpoints are `web/`'s — plus the `data-testid` attributes U-9's browser-level checkpoints depend on | SECURITY-04 · `code-generation.md` Automation Friendly Code Rules · `unit-of-work.md` §6.3.8 row 9 |
| **When it runs** | **Wave 4 of the approved build order** — after the API units it consumes. It needs the API's published contract, not a running API at build time | D-UG-02 · `unit-of-work-dependency.md` §2.2, §2.4 |
| **In CI** | **The `web` build runs in the pipeline, and the web 65% coverage threshold binds here.** The pipeline **does** run the Playwright `e2e/` suite, with the workflow providing the required test database and application environment — a **CI service, not a fourth application container** | D-P1-28 · D-P1-30 · D-P1-31 · NFR-17 · SRS §7.1, §7.2 |
| **Gate F baseline** | 1 story · 4 acceptance criteria · 4 numbered checkpoints — E-06-S9 (QA-224 … QA-227) | `unit-of-work-story-map.md` §2 U-8 · `qa-checkpoints.md` QA-224…QA-227 |

---

## 2. The deployment topology

```
  +----------------------------------------------------------+
  |                                                          |
  |  browser                                                 |
  |                                                          |
  |  the HttpOnly cookie is attached by the browser,         |
  |  not by the code. The script cannot read it.             |
  |                                                          |
  +----------------------------------------------------------+

                           |
                           |  the published web port
                           |  the port NUMBER is an open parameter
                           v

  +----------------------------------------------------------+
  |                                                          |
  |  CONTAINER 1 -- web   --   U-8                           |
  |                                                          |
  |  the Next.js application. W-1 ... W-5.                   |
  |  Holds no leave logic of its own.                        |
  |                                                          |
  |  apiClient.request<T>             the single way out     |
  |  useApiQuery<T>                   the only read path     |
  |  useApiMutation<TInput, TOutput>  the only write path    |
  |                                                          |
  |  x  no Authorization header assembled anywhere in web/   |
  |  x  no document.cookie read                              |
  |  x  no localStorage read                                 |
  |  x  no database credential, driver or connection string  |
  |  x  no client cache of a business figure                 |
  |  x  no client-side working-day function                  |
  |                                                          |
  +----------------------------------------------------------+

                           |
                           |  the Compose network, by service name
                           |  HTTP only
                           v

  +----------------------------------------------------------+
  |                                                          |
  |  CONTAINER 2 -- api   --   U-1 ... U-7                   |
  |                                                          |
  |  U-3 guard  ->  S-1 ... S-7  ->  U-1 repositories        |
  |  the API never calls web/ -- no webhook, no push         |
  |                                                          |
  |  the api container is the only one that opens            |
  |  a database connection                                   |
  |                                                          |
  +----------------------------------------------------------+

                           |
                           |  the Compose network, by service name
                           |  the only database connection in the system
                           v

  +----------------------------------------------------------+
  |                                                          |
  |  CONTAINER 3 -- PostgreSQL                               |
  |                                                          |
  |  never published to 0.0.0.0/0                            |
  |  x  no connection from web/                              |
  |                                                          |
  +----------------------------------------------------------+
```

| Integration fact | Position | Source |
|---|---|---|
| **How the client reaches the API** | **One synchronous HTTP call per action, over the browser's own origin.** `web/` has **no service layer** — it calls the API over HTTP and renders what it gets. The token travels in an `HttpOnly` cookie the script cannot touch | `component-dependency.md` §6.1, §10, §11 · `components.md` W-1…W-5 · `component-methods.md` §17 · `nfr-requirements.md` §1, §5.2, §5.3 |
| **What the three method shapes fix** | `apiClient.request<T>` is **the single way out**; `useApiQuery<T>` is **the only read path**; `useApiMutation<TInput, TOutput>` is **the only write path**, and its method is typed `'POST'` because **every mutating endpoint in the SRS is a `POST`** — sign in, sign out, preview, submit, cancel, approve, reject — **and there is no `PUT`, `PATCH` or `DELETE` on the approved surface** | `component-methods.md` §17 · SRS §2.1–§2.5 · `nfr-requirements.md` §6 · `nfr-design/logical-components.md` §1 |
| **The credential boundary** | **The browser attaches the cookie; the code never touches it.** No code under `web/` reads `document.cookie` or `localStorage` for the credential, and **no `Authorization` header is assembled anywhere in `web/`** — `RequestOptions` is `{ method?, body?, query? }` and has no credential option. `SignInResult` carries `token`, and **the web part reads `user.role` and nothing else from it** | `component-methods.md` §2.2, §17 · `unit-of-work.md` §6.3.8 row 4 · `u-8-…-functional-design/domain-entities.md` §2, §6.5 · `nfr-requirements.md` §5.2 |
| **The database boundary** | **The `web` container holds no database credential and never connects to PostgreSQL.** No connection string, driver or credential appears anywhere under `web/`, so there are none to leak. **The `api` container is the only one that opens a database connection**, and **PostgreSQL is never published to `0.0.0.0/0`** | D-3 · SECURITY-07 · SRS §1.1 · `component-dependency.md` §10, §11 constraints 3, 4 and 5 · `unit-of-work.md` §6.3.8 row 5 |
| **What the client holds** | **No client-side cache of a business figure, no computed balance and no derived team — every figure shown comes from an API response.** It holds only what the approved method shapes imply: a `QueryResult<T>` for a read, a `MutationResult<TInput, TOutput>` for a write, and the form's own input values | `component-methods.md` §17 · `unit-of-work.md` §6.3.8 row 1 · `u-8-…-functional-design/domain-entities.md` §5 · `nfr-requirements.md` §2 |
| **Does the unit duplicate any computation?** | **No, structurally.** There is **no client-side working-day function anywhere in `web/`**, no `web/` component imports the working-day rule, and **there is no shared package between `api/` and `web/`**. The apply form sends `{ leaveTypeId, startDate, endDate }` to `POST /api/leave-requests/preview` and renders `workingDays`, `yearSplits` and `balances` | `application-design.md` §6.10 · `component-dependency.md` §4 · `unit-of-work.md` §6.3.8 row 2 · NFR-19 · `tech-stack-decisions.md` §2 |
| **Where a failure becomes a screen** | **`ApiError`, raised by `apiClient.request` and by nothing else.** It carries the API's payload verbatim — `{ status, code, message, field? }` — so the web part does not re-interpret, translate or reshape a failure, and **the web part never maps a `code` to a status**; that mapping is the API's, done once in C-15 | `component-methods.md` §1.1, §1.2, §17 · `components.md` C-15 · `u-8-…-functional-design/domain-entities.md` §1 · `nfr-requirements.md` §7 |
| **The one failure path the unit owns** | **A 401 routes to sign-in from one place, not per screen.** No component handles a 401 on its own, so every shell inherits the same behaviour. This is what the expiry position requires: an expired session returns the user to sign-in | `component-methods.md` §17 · `application-design.md` §6.8 · `nfr-requirements.md` §4 |
| **Where a field-level error appears** | Beside the control the `field` names; with no `field`, in the form-level error area. **The form keeps what was typed.** The API's `message` is shown in plain words | NFR-07 · UX-02 · SRS §8.1 · `component-methods.md` §1.1, §17 · `nfr-requirements.md` §7 |
| **How the shell is selected** | **By the API, not by the browser.** `user.role` in the sign-in response selects W-2, W-3 or W-4. **There is no role picker and no "which are you?" step** | D-P1-18 · `components.md` §3 W-1 · `unit-of-work.md` §6.3.8 row 3 · `nfr-requirements.md` §7 |
| **The HTTP security headers this container carries** | **SECURITY-04's six obligations, in full — the HTML-serving endpoints are `web/`'s.** `Content-Security-Policy` with at minimum `default-src 'self'` · `Strict-Transport-Security: max-age=31536000; includeSubDomains` · `X-Content-Type-Options: nosniff` · `X-Frame-Options: DENY` or `SAMEORIGIN` · `Referrer-Policy: strict-origin-when-cross-origin` · **no `unsafe-inline` or `unsafe-eval` without a documented justification**. **The approved SRS carries no header statement**, so these are the rule's own verification criteria — **no value is invented beyond what the rule itself states** | SECURITY-04 · `aidlc-state.md` SECURITY-04 · `nfr-requirements.md` §5.1, §11.1 |
| **The CORS and CSRF posture on this path** | **There is no CSRF token, and its absence is deliberate.** The controls are **`SameSite=Strict`** — a cross-site request does not carry the cookie at all, so it is unauthenticated and answers **401** — and a **closed** CORS policy accepting only the web container's origin, **never `Access-Control-Allow-Origin: *` on an authenticated endpoint**. The API must **not** be configured with a permissive origin and must **not** use `SameSite=None`. **The policy is fixed; the literal origin is a deployment value with no approved value** | SECURITY-08 · SRS §2.2 · `components.md` §6.2 · `component-dependency.md` §11 constraint 6 · `nfr-requirements.md` §5.3, §10 |
| **The published port** | **`web`'s port for the local demo, and `api`'s port for `web/` and for `e2e/`.** **The `web` port number is an open parameter** — a deployment value no approved source fixes | SRS §1.1 · D-P1-31 · `component-dependency.md` §10 · `aidlc-state.md` Open Item 29 |
| **The Compose network** | **One Docker Compose network, reached by service name.** `web` reaches `api` by service name; the `api` container reaches PostgreSQL the same way. **No approved source names the network or fixes a subnet** | SRS §1.1 · D-P1-31 · `component-dependency.md` §6.1, §10 |
| **The endpoints on this path** | **All 17, each called by exactly one component.** `POST /api/auth/login` and `POST /api/auth/logout` at W-1; the leave types, requests, preview, submit, cancel, balances and letter at W-2; the manager's four at W-3; the HR officer's three at W-4. **The letter is the one exception to the hook shapes** — `application/pdf`, reached through `apiClient.request` because `QueryResult<T>` is a parsed-JSON shape — and the web part treats it as **a download, not a stored artefact** | SRS §2.1–§2.5 · `components.md` §5 · `services.md` §2 · `frontend-components.md` §8, §8.1 · D-P1-15 |
| **The contract this unit consumes** | **The shared OpenAPI document** authored by U-3 under **D-UG-01**, with the endpoint contracts U-4, U-5, U-6 and U-7 add. **This unit contributes no contract of its own — it consumes them.** The document is a **document artefact**, not a component, service or transaction. **Its file path is not fixed by any approved decision** | D-UG-01 · NFR-01 · `unit-of-work-dependency.md` §3.3 · `frontend-components.md` §8.2 |
| **The `data-testid` dependency U-9 carries** | **This unit produces the attributes; U-9 consumes them.** Four rules are fixed by `code-generation.md`: `data-testid` on interactive elements — buttons, inputs, links, forms; naming `{component}-{element-role}`; **no dynamic or auto-generated ids**; **values stable across code changes**. The six checkpoints that depend on them are **QA-116 and QA-223 … QA-227**. **The naming rule is fixed; the individual strings are a Code Generation detail** | `code-generation.md` Automation Friendly Code Rules · `unit-of-work.md` §3.8, §6.3.8 row 9 · `frontend-components.md` §7.1, §7.2, §7.3 |
| **What does not exist on this path** | **No message bus, no event stream, no webhook and no server-initiated push.** The API never calls `web/` | `component-dependency.md` §6.1, §10, §11 |
| **What the unit cannot do** | **It cannot compute a business rule and it cannot write to the database.** There is no client-side working-day function anywhere in `web/`, no shared package between `api/` and `web/`, and **no database credential anywhere under `web/`** | `application-design.md` §6.10 · `unit-of-work.md` §6.3.8 rows 2, 5 · D-3 · SECURITY-07 · `nfr-requirements.md` §3, §5.4 |

---

## 3. What this unit adds to the topology

| Added | Position | Source |
|---|---|---|
| **The `web` container's own surface** | **U-8 is the only unit that owns a container.** It adds no container — D-P1-31 already fixes `web` as one of the three — but it is the unit that gives that container its content: the Next.js application carrying **W-1 … W-5**, this unit's whole component set | D-P1-31 · D-P1-01 · `components.md` §3 · `unit-of-work.md` §3.8, §5.3 |
| **A published browser port** | **The port the browser reaches the stack on, for the local demo.** **The port number is an open parameter** — no approved source fixes it | `component-dependency.md` §10 · `aidlc-state.md` Open Item 29 |
| **The HTML-serving endpoints that carry SECURITY-04** | **Six header obligations, in full, from the rule's own verification criteria.** This is the only unit where the rule lands in full, because the HTML-serving endpoints are `web/`'s | SECURITY-04 · `aidlc-state.md` SECURITY-04 · `nfr-requirements.md` §5.1, §11.1 |
| **One outbound HTTP path** | **`apiClient.request<T>` — the single way out.** `useApiQuery<T>` is the only read path and `useApiMutation<TInput, TOutput>` is the only write path. **There is no second HTTP client and no direct `fetch` in a component** | `component-methods.md` §17 · `tech-stack-decisions.md` §1 · `nfr-design/logical-components.md` §1, §2 |
| **The `data-testid` attributes** | **The four rules are fixed and U-9's browser-level checkpoints depend on them** — QA-116 and QA-223 … QA-227. **The individual strings are a Code Generation detail** | `code-generation.md` Automation Friendly Code Rules · `unit-of-work.md` §3.8, §6.3.8 row 9 · `frontend-components.md` §7 |
| **The client-side credential boundary** | **The negative obligation that makes the token unstealable from the page** — no `document.cookie` read, no `localStorage` read, no `Authorization` header assembled anywhere in `web/` | `component-methods.md` §17 · `unit-of-work.md` §6.3.8 row 4 · `nfr-requirements.md` §5.2 |
| **A CI obligation, not a CI component** | **The `web` build runs in the pipeline, and the web 65% coverage threshold binds here.** D-P1-30 records that the pipeline **does** run the Playwright suite and that **the workflow must provide the test database and the application environment** — a CI service, not a fourth application container | D-P1-28 · D-P1-30 · D-P1-31 · NFR-17 · SRS §7.1, §7.2 |

**Nothing else is added.** The unit contributes no service, no volume, no store, no queue, no cache, no probe, no sink, no session store, no fixture store and no deployment step.

---

## 4. What this unit does not add

| Not added | Why | Source |
|---|---|---|
| **A fourth container** | D-P1-01 and D-P1-31 fix three — `web`, `api`, PostgreSQL. **`web/` is one of them and introduces no fourth.** `component-dependency.md` §11 constraint 9 forbids it | D-P1-01, D-P1-31 · `component-dependency.md` §10, §11 constraint 9 |
| **A database client, driver or connection string** | **D-3 states that `web/` depends on the API over HTTP only and never connects to PostgreSQL**; constraint 3 states the container must hold no database credentials; constraint 4 states `api` must be the only one that opens a connection. **There are none to leak** | D-3 · SECURITY-07 · `component-dependency.md` §11 constraints 3, 4 · `unit-of-work.md` §6.3.8 row 5 |
| **A client-side working-day function or a shared `api/`/`web/` package** | The working-day rule is backend-only. **No `web/` component imports it and there is no shared package**, so there is no second implementation of a rule the SRS fixes once | `application-design.md` §6.10 · `component-dependency.md` §4 · `unit-of-work.md` §6.3.8 row 2 · `tech-stack-decisions.md` §2 |
| **A cache, service worker or HTTP cache directive** | No approved source specifies a client cache, a service worker, a CDN or an HTTP cache directive at any layer. **`web/` holds no cache of a business figure** — that absence is what makes the single-place 401 routing the unit's only owned failure path | SECURITY-02 · `unit-of-work.md` §6.3.8 row 1 · `nfr-requirements.md` §3, §4, §11.2 |
| **A session store, token denylist or refresh-token mechanism** | No approved source specifies one, and the credential lives in an `HttpOnly` cookie the script cannot read. `POST /api/auth/logout` clears the browser's cookie and **revokes nothing** | SRS §2.2 notes · SRS §3.7 · `component-dependency.md` §11 constraint 12 |
| **A queue, broker, worker or event stream** | No approved source specifies one anywhere in the system, and **the API never calls `web/`** | SRS §2.1–§2.5 · `component-dependency.md` §6.1, §10, §11 |
| **A circuit breaker or a bulkhead** | RESILIENCY-10's clauses are SHOULD; `web/`'s only external dependency is the API over HTTP, and **`web/` holds no pool of any kind** — the connection pool is the API's and is U-1's | RESILIENCY-10 · `nfr-design/logical-components.md` §3 · `nfr-requirements.md` §7 |
| **A connection pool** | U-1's, and it belongs to the `api/` process. `web/` reaches `api` over HTTP only | `u-1-…-nfr-design/logical-components.md` §1 · D-3 · `component-dependency.md` §6.1, §10 |
| **A health probe** | RESILIENCY-06's shallow and deep probes are U-1's. **Load-balancer integration is N/A** and **synthetic monitoring is N/A**; **no health-endpoint path is fixed by any approved source** | RESILIENCY-06 · SECURITY-02 · D-P1-31 |
| **A log sink, beacon or client error-reporting service** | SECURITY-03's centralized log service and SECURITY-14's append-only retention are U-1's, and NFR-09 binds project-wide. **No client log sink, no beacon and no error-reporting service is specified by any approved source** | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-requirements.md` §11.1 |
| **A backup component or a volume** | RESILIENCY-12 and RESILIENCY-13 bind at U-1's store. The client holds no data of its own | RESILIENCY-12, RESILIENCY-13 |
| **A secrets manager** | **Not named, and not applicable.** The web container holds **no database credential** and never handles one; the discipline binds at U-1 and U-3 | SECURITY-07, SECURITY-12 · D-3 · D-P1-19 · `nfr-requirements.md` §5.4 |
| **An observability platform, dashboard or alarm** | RESILIENCY-05, RESILIENCY-07 and SECURITY-14 are allocated at U-1, and **no platform, tool or channel is named by any approved source**. **Distributed tracing is N/A — the architecture is not multi-service** | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `aidlc-state.md` RESILIENCY-05 |
| **A load balancer, API gateway or CDN** | **SECURITY-02 is N/A project-wide** — none exists in this project | SECURITY-02 · `aidlc-state.md` SECURITY-02 |
| **Auto-scaling, HA, multi-region or failover** | D-P1-26 records no HA, multi-region or automated failover; D-P1-31 records one instance of each Compose service and no cluster; RESILIENCY-08 is N/A project-wide | D-P1-26 · D-P1-31, D-P1-32 · RESILIENCY-08, RESILIENCY-09 |
| **A test-only endpoint or internal access path** | The web part reaches the stack through the same published path a real user's browser uses. **Nothing in `web/` short-circuits the API boundary** | `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §2 |
| **A deployment step or deployment credentials** | D-P1-28 fixes the pipeline as **validation only** | D-P1-28 |
| **A production-readiness claim or a change-management gate** | D-P1-25 records that completion is an acceptance state, not an operational state; D-P1-27 records change management as **exempt, N/A** | D-P1-25 · D-P1-27 · SRS §7.4 |

---

## 5. What this document does not decide

| Not decided | Why |
|---|---|
| **The published `web` port number** | A deployment value; no approved source fixes it — `aidlc-state.md` Open Item 29 |
| **The CORS origin value** | The **policy** is fixed and is **U-3's** — only the web container's origin, never `SameSite=None`, never `*` on an authenticated endpoint — but the literal origin is a deployment value, and no approved source assigns the unit that writes it |
| **A client request timeout** | RESILIENCY-10 requires the timeout; no approved value exists — `aidlc-state.md` Open Item 29 |
| **The individual `data-testid` strings** | The **naming rule** is fixed by `code-generation.md`; the values are U-8's and a Code Generation detail |
| **The Next.js route and component file layout** | `unit-of-work.md` §5.3 records it as Construction's work |
| **The concrete `TInput` / `TOutput` bindings of each `useApiMutation` call** | The hook is generic; the approved method shapes fix the endpoints, and the bodies follow the API's contract — Construction's work |
| **The default `pageSize` and its maximum** | No approved value; the web part renders whatever `pageSize` the API returned |
| **What the web part does with a 403** | The status map fixes 403 as "the role is wrong" and the shells are role-selected from the sign-in response — **Open Item 27 item 8; the user's call** |
| **Any client-side form validation rule** | NFR-07 and SECURITY-05 make the server the validator, UX-02 is a rendering obligation, and no approved source states a client-side rule — **Open Item 27 item 9** |
| **The sign-out control's placement** | `application-design.md` §8.4 records it as Functional Design's to decide; the design places it at W-1 and records the placement as a choice, not an approved fact — **Open Item 27 item 10** |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; no approved decision fixes the path |
| **Any screen design** | A recorded boundary condition of this unit — no layout, no wireframe, no visual design |
| **A client bundle budget, a render budget or a concurrent-user target** | No approved source states one — `aidlc-state.md` Open Item 28 item 12 |
| **The container resource limits, base image or tag** | RESILIENCY-09 and SECURITY-09/SECURITY-10 fix the obligations; no approved source fixes a value |
| **The dependency vulnerability scanner and SBOM tool** | SECURITY-10 requires both; no approved source names either — carried from U-1 |
| **The index strategy** | Carried from U-6 — the client owns no query |
| **The test-runner choice for the unit tests** | Construction-stage implementation detail — Jest or Vitest. The `e2e/` suite itself is fixed as **Playwright** by D-P1-01 |
| **A health-endpoint path for `web/`** | RESILIENCY-06's probes are U-1's; no approved source fixes a path |
| **A `code`-to-status mapping inside `web/`** | The mapping is the API's, done once in C-15. The web part renders `ApiError { status, code, message, field? }` verbatim |
| **Any performance target, including page-load** | D-P1-23 records that none is defined — **page-load is named in the decision itself** |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **Any cloud provider, region or zone** | No approved source names AWS, Azure or GCP; D-P1-32 records that regional topology does not apply |
| **Production readiness** | D-P1-25 — completion is an acceptance state, not an operational state |
| **Change management** | D-P1-27 — exempt, N/A |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This document records where the unit deploys and creates nothing |

---

**End of `deployment-architecture.md` for U-8.**
