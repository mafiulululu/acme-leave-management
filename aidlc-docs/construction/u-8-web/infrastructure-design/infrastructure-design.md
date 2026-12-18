# Infrastructure Design — U-8 Web

**Stage:** Construction — Infrastructure Design
**Unit:** U-8 Web
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-8-web-infrastructure-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-8-web/infrastructure-design/deployment-architecture.md`
**Owns:** **W-1** Auth screens · **W-2** Employee shell · **W-3** Manager shell · **W-4** HR shell · **W-5** Shared UI
**Services:** *(none)* — `web/` has no service layer; it calls the API over HTTP · **Transactions:** *(none)* · **Depends on:** **the API's HTTP contract — not on a unit.** Under **D-UG-01** the initial shared OpenAPI document is authored by U-3; U-4, U-5, U-6 and U-7 add their own endpoint contracts; **U-8 consumes it**

> This document **maps approved logical components to infrastructure**. It creates no requirement, no decision and no target. Every position below is read from an approved artefact, a closed decision or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.

---

## 1. What this document is

NFR Design named **one** logical component at this unit — and it is a **code-level boundary rather than infrastructure**. Infrastructure Design gives it its **place**: where it runs, what it reaches, what it may not reach, and what the container that carries it publishes.

| | |
|---|---|
| **The one logical component this unit maps** | **The `useApiMutation` hook**, W-5's only write path, alongside the two sibling method shapes that make the client's boundary explicit: `apiClient.request<T>(path, options?)` — **the single way out** · `useApiQuery<T>(path, deps)` — **the only read path** · `useApiMutation<TInput, TOutput>(path, method: 'POST')` — **the only write path, typed `'POST'` because every mutating endpoint in the SRS is a `POST`** — sign in, sign out, preview, submit, cancel, approve, reject — **and there is no `PUT`, `PATCH` or `DELETE` on the approved surface**. `u-8-…-nfr-design/logical-components.md` §1 |
| **Where it runs** | **In the `web` container.** This is the distinguishing fact of the unit: **U-8 is the only unit that owns a container.** `web` is one of the three D-P1-31 fixes, and the hook runs in the browser the `web` container serves |
| **What this unit adds to the topology** | **The `web` container's own surface** — the published browser port, the HTML-serving endpoints that carry SECURITY-04, the one outbound HTTP path to `api`, and the `data-testid` attributes U-9's browser-level checkpoints depend on. **It adds no container, no service, no volume, no store, no queue, no cache, no probe and no sink** |
| **What it must never hold** | **A database credential.** No connection string, driver or credential appears anywhere under `web/`, so there are none to leak. **The `api` container is the only one that opens a database connection** | D-3 · SECURITY-07 · `component-dependency.md` §11 constraints 3, 4 · `unit-of-work.md` §6.3.8 row 5 |
| **Gate F baseline** | 1 story · 4 acceptance criteria · 4 numbered checkpoints — **E-06-S9**: AC-1 phone readability (QA-224) · AC-2 keyboard operable (QA-225) · AC-3 real labels (QA-226) · AC-4 consistent style (QA-227). `unit-of-work-story-map.md` §2 U-8 · `qa-checkpoints.md` QA-224…QA-227 |
| **Unit boundary conditions** | 10 — `unit-of-work.md` §6.3.8 |
| **The absence that is a design fact** | **There is no client-side working-day function anywhere in `web/`**, and no shared package between `api/` and `web/`. Every figure shown comes from an API response |
| **Extension rules it carries** | **SECURITY-04 in full** · SECURITY-05, -07, -08 in part · **SECURITY-10 in full** · PBT-09 |
| **Production readiness** | **Not claimed** — D-P1-25. Completion is an acceptance state, not an operational state |
| **Change management** | **Exempt — N/A** — D-P1-27. No CAB, no change gate |

**The three-container topology is fixed and is redrawn in the companion artefact.** `web`, `api` and PostgreSQL, and no fourth; `e2e/` is not a container (D-P1-31 · `component-dependency.md` §10, §11 constraint 9). The shared topology is written once, for all nine units, in `aidlc-docs/construction/shared-infrastructure.md` — **which this unit does not write**.

---

## 2. Deployment Environment

| Aspect | Position | Source |
|---|---|---|
| **Deployment target** | **Docker Compose, for the local demo environment only.** The frontend, backend API and PostgreSQL each run in a separate container, orchestrated by Docker Compose. **Kubernetes, container clusters, container registries and production deployment infrastructure are out of scope.** No production deployment commitment is introduced | D-P1-31 · D-P1-01 · SRS §1.1, §7.1 |
| **Cloud provider** | **None — and none may be named.** The workflow's Step 2 asks the stage to map components to actual services (AWS, Azure, GCP, on-premise), and **no approved source names a cloud provider**. The environment is a developer machine running Compose | D-P1-31 · D-P1-32 · `infrastructure-design.md` Step 2 |
| **Regional or multi-zone topology** | **N/A project-wide.** RESILIENCY-08 is recorded N/A — no cloud region, cluster or production environment exists. No multi-region, no HA, no failover | RESILIENCY-08 · D-P1-32 · D-P1-26 · `aidlc-state.md` RESILIENCY-08 |
| **Environments** | **One — the local demo environment.** No staging, no production, no preview environment is named by any approved source. D-P1-28's pipeline is **validation only** and deploys nowhere | D-P1-31 · D-P1-28 · D-P1-25 |
| **Where this unit deploys** | **As the `web` container itself** — the only unit that owns a container. W-1 … W-5 are `web/` components; the unit is compiled into the `web` image and started by the same `docker compose up` | D-P1-31 · D-P1-01 · `unit-of-work.md` §5.3 · NFR-04 · SRS §7.1 |
| **Does it add an environment of its own?** | **No.** It is one of the three containers the project already fixes. `e2e/` is **not** a container, and this unit introduces no fourth | D-P1-01, D-P1-31 · `component-dependency.md` §10, §11 constraint 9 |
| **Start command** | **`docker compose up`, and the Dockerfile and compose file must build.** One command starts the whole stack, and `web` is started by it | NFR-04 · SRS §7.1 · mentor Build line 4 |
| **Environment configuration** | **`.env.example` is committed with every setting; `.env`, a password, a key or a token are never committed — old commits are scanned too.** The `web` container holds **no database credential to configure in the first place** | NFR-05 · D-P1-19 · SECURITY-12 · SRS §1.4, §7.1 · `unit-of-work.md` §6.3.8 row 5 |
| **Production readiness** | **Not claimed.** Completion is an acceptance state, not an operational state | D-P1-25 · SRS §7.4 |
| **Change management** | **Exempt — N/A.** No CAB, no change gate; the rationale is documented | D-P1-27 · SRS §7.4 |

---

## 3. Compute Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Containers** | **Exactly three — `web`, `api` and PostgreSQL — and no fourth.** This unit **is** the `web` container and introduces none. **`e2e/` is not a container** | D-P1-31 · D-P1-01 · `component-dependency.md` §10, §11 constraint 9 |
| **What runs in the `web` container** | **The Next.js application — W-1 … W-5, this unit's whole component set.** It holds no leave logic of its own: no working-day count, no balance projection, no team widening, no decision, no status transition | D-P1-01 · `components.md` §3 · `unit-of-work.md` §6.3.8 row 1 · `tech-stack-decisions.md` §1, §2 |
| **Instances** | **One of each service.** No replica count, no horizontal scale-out and no service discovery is specified by any approved source | D-P1-31 · RESILIENCY-09 |
| **Auto-scaling** | **None, and its absence is a recorded position, not a gap.** RESILIENCY-09's practical expression is container resource limits and documented upstream limits. **No auto-scaling is configured, because there is no cluster and one instance of each service** | RESILIENCY-09 · D-P1-31 · `aidlc-state.md` RESILIENCY-09 |
| **Resource limits** | **The obligation is fixed; the values are not.** RESILIENCY-09's practical expression is a CPU and memory ceiling per container. **No approved source fixes a CPU or memory value**, so the `web` container's limits are an **open parameter** at project level. **No per-unit quota is specified, and none is invented** — a unit is an ownership boundary, not a runtime boundary | RESILIENCY-09 · `unit-of-work.md` §5.5 · `nfr-requirements.md` §2, §10 |
| **Sizing / capacity target** | **None.** D-P1-23 records that **no response-time, page-load, throughput or concurrent-user target is defined**. The scope of roughly 120 employees and 8 managers is a **scope statement, not a capacity target**. **No client bundle budget, no render budget and no concurrent-user target exists** | D-P1-23 · `nfr-requirements.md` §2, §3, §10 · `aidlc-state.md` Open Item 8, Open Item 28 item 12 |
| **Base image and runtime version** | **The obligation is fixed; the tag is not.** SECURITY-09 requires current, supported runtime and framework versions; SECURITY-10 requires pinned tool versions and verified base images, with **no `latest` tags in production Dockerfiles or CI configurations**. **No approved source names a base image or a version** — an open parameter | SECURITY-09, SECURITY-10 · D-P1-01 · `nfr-requirements.md` §5.6, §10 |
| **Container registry** | **None.** D-P1-31 places container registries out of scope. The `web` image is built locally by Compose from the project's own Dockerfile | D-P1-31 |
| **Processes, workers, threads** | **None added.** No approved source specifies a worker, a thread pool or a background process anywhere in the system. `web/` holds **no service layer, no repository and no transaction** | SRS §2.1–§2.5 · `components.md` §3 · `unit-of-work.md` §3.8 · `tech-stack-decisions.md` §1 |
| **Where the `useApiMutation` hook runs** | **In the browser the `web` container serves** — not in a separate service and not at an edge. `apiClient.request<T>` is **the single way out**; `useApiQuery<T>` is **the only read path**; `useApiMutation<TInput, TOutput>` is **the only write path**. There is no second HTTP client and no direct `fetch` in a component | `component-methods.md` §17 · `nfr-design/logical-components.md` §1, §2 · `tech-stack-decisions.md` §1 |
| **What the unit's own tests need** | **A test runner, and nothing else.** U-8's own unit tests live beside U-8's code in `web/`. **The runner choice — Jest or Vitest — is a Construction-stage implementation detail**, and the PBT framework is `fast-check` | `unit-of-work.md` §5.4 · NFR-15 · `nfr-requirements.md` §6 · `tech-stack-decisions.md` §5 |
| **The file layout** | **Not fixed.** `unit-of-work.md` §5.3 records that **the five components are fixed and the Next.js route and component file layout is Construction's** | `unit-of-work.md` §5.3 · `nfr-design/logical-components.md` §1, §4 |

---

## 4. Storage Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Does this unit persist anything?** | **No.** `web/` holds **no client cache of a business figure, no computed balance and no derived team — every figure shown comes from an API response.** It holds only what the approved method shapes imply: a `QueryResult<T>` for a read, a `MutationResult<TInput, TOutput>` for a write, and the form's own input values. **The six repositories and the connection pool are U-1's** | `component-methods.md` §17 · `unit-of-work.md` §6.3.8 row 1 · `u-8-…-functional-design/domain-entities.md` §5 · `u-1-…-nfr-design/logical-components.md` §1 |
| **Does the `web` container hold a database credential?** | **No — and it may not.** No connection string, driver or credential appears anywhere under `web/`, so there are none to leak. **The `api` container is the only one that opens a database connection** | D-3 · SECURITY-07 · `component-dependency.md` §11 constraints 3, 4 · `unit-of-work.md` §6.3.8 row 5 · `nfr-requirements.md` §5.4 |
| **Which database does this unit reach?** | **None.** `web/` reaches `api` over HTTP only, on the internal service name over the Compose network. PostgreSQL is the API's store, reached through the Node.js ORM layer of the NestJS API in `api/` | D-3 · `component-dependency.md` §6.1, §10 · `tech-stack-decisions.md` §1 · SRS §1.1 |
| **Volume, backup, restore** | **Not relevant here.** RESILIENCY-12 and RESILIENCY-13 bind at U-1's store. This unit holds no data of its own. **No RTO and no RPO is defined** — D-P1-26 | RESILIENCY-12, RESILIENCY-13 · D-P1-26 |
| **Encryption at rest or in transit** | **Not relevant here — the unit stores nothing.** SECURITY-01's storage and TLS obligations bind at the store and on the database connection, which are U-1's. The browser-to-`web` path's transport is a **deployment value with no approved value** | SECURITY-01 · SRS §1.4 · `nfr-design/nfr-design-patterns.md` §5 |
| **Object storage, file store, document store** | **No.** D-P1-15 fixes that **no PDF is stored**; the letter exists only as the response body of the request that asked for it. The web part treats `GET /api/leave-requests/:id/letter` as **a download, not as a stored artefact** | D-P1-15 · SRS §2.3, §3.6, §3.7 · `frontend-components.md` §8.1 |
| **Cache** | **No — at every layer.** No approved source specifies a client cache, a service worker, a CDN or an HTTP cache directive. **`web/` holds no cache of a business figure**, and that absence is what makes the single-place 401 routing the unit's only owned failure path | SECURITY-02 · `unit-of-work.md` §6.3.8 row 1 · `nfr-requirements.md` §3, §4, §11.2 |
| **Session store, token denylist, refresh-token mechanism** | **No.** No approved source specifies one, and the credential lives in an `HttpOnly` cookie the script cannot read. `POST /api/auth/logout` clears the browser's cookie and **revokes nothing** — no session table, no denylist, no new persistence | SRS §2.2 notes · SRS §3.7 · `component-dependency.md` §11 constraint 12 · `nfr-design/logical-components.md` §3 |
| **Does the web part hold a full result set?** | **No.** Every list response is `{ items, page, pageSize, total }`, and W-5's paged list renders the page the API returned. **There is no local pagination.** The default `pageSize` and its maximum are **not fixed by any approved source** — open parameters | SRS §2.1 · FR-12 · `component-methods.md` §1 convention 6 · `components.md` §3 W-5 · `nfr-requirements.md` §2, §10 |
| **Does the unit duplicate any computation?** | **No, structurally.** There is **no client-side working-day function anywhere in `web/`**, no `web/` component imports the working-day rule, and **there is no shared package between `api/` and `web/`**. The apply form sends `{ leaveTypeId, startDate, endDate }` to `POST /api/leave-requests/preview` and renders the response | `application-design.md` §6.10 · `component-dependency.md` §4 · `unit-of-work.md` §6.3.8 row 2 · NFR-19 · `tech-stack-decisions.md` §2 |

---

## 5. Messaging Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **A message broker, queue or event bus** | **No.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system, and the client has nothing to enqueue. The system is **synchronous request-response end to end** | SRS §2.1–§2.5 · `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §3 |
| **An event stream, webhook or server-initiated push** | **No.** **The API never calls `web/`** — no callback, no webhook, no server-initiated push | `component-dependency.md` §6.1, §10, §11 · `nfr-design/nfr-design-patterns.md` §6 |
| **A background worker or scheduled job** | **No.** No approved source specifies one. `web/` holds no service layer and schedules nothing | SRS §2.1–§2.5 · `tech-stack-decisions.md` §1 |
| **A dead-letter queue or retry queue** | **No — there is no queue to dead-letter into.** **No client retry, backoff or reconnection policy is specified by any approved source**, and none is invented. D-P1-34 fixes the **scenarios**, not the mechanism | D-P1-34 · RESILIENCY-10 · `nfr-design/nfr-design-patterns.md` §2 · `nfr-requirements.md` §4, §7 |
| **A circuit breaker** | **No — not as a component.** RESILIENCY-10's clause is a **SHOULD** for critical external dependencies *"or documented as not applicable"*, and `web/`'s only external dependency is the API over HTTP. **No approved source specifies a client circuit breaker** | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 · `nfr-design/logical-components.md` §3 |
| **A bulkhead** | **No — and no client pool exists.** `web/` has **no pool, no worker pool and no per-dependency isolation**; the connection pool is the API's and is U-1's | RESILIENCY-10 · `nfr-requirements.md` §7 · `nfr-design/logical-components.md` §3 |
| **Graceful degradation** | **The screen renders what the API returned, or it renders the failure.** `web/` holds nothing to degrade *to* — no cached figure, no computed balance. **No stale-while-revalidate, no cached shell and no offline read is invented.** The failure it renders is `ApiError`, raised by `apiClient.request` and by nothing else, carrying `{ status, code, message, field? }` **verbatim** | RESILIENCY-10 · NFR-07 · `component-methods.md` §17 · `u-8-…-functional-design/domain-entities.md` §1 · `nfr-requirements.md` §4, §7 |
| **The one failure path the unit owns** | **A 401 routes to sign-in from one place, not per screen.** No component handles a 401 on its own, so every shell inherits the same behaviour. **This is the unit's only owned failure path** | `component-methods.md` §17 · `application-design.md` §6.8 · `nfr-requirements.md` §4 |

---

## 6. Networking Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **The network topology** | **One Docker Compose network.** `web` reaches `api` **by service name** over that network; the `api` container reaches PostgreSQL the same way. **No approved source names the network or fixes a subnet** | SRS §1.1 · D-P1-31 · `component-dependency.md` §6.1, §10 |
| **Published ports** | **`web`'s port for the local demo, and `api`'s port for `web/` and for `e2e/`.** The **PostgreSQL port is published only if the local demo needs it — never open to `0.0.0.0/0`**. **The published `web` port number is an open parameter** — no approved source fixes it | SRS §1.1 · SECURITY-07 · D-P1-31 · `component-dependency.md` §10, §11 constraint 5 · `aidlc-state.md` Open Item 29 |
| **Is any inbound rule open to `0.0.0.0/0`?** | **No, on the database.** SECURITY-07 requires deny-by-default and forbids an inbound `0.0.0.0/0` rule except for public-facing load balancers on 80/443 — and **no load balancer exists**, so that exception has no surface here | SECURITY-07 · `component-dependency.md` §11 constraint 5 · `aidlc-state.md` SECURITY-02 |
| **A load balancer, API gateway or CDN** | **No — and SECURITY-02 is N/A project-wide.** No load balancer, API gateway or CDN exists in this project, so the access-logging obligation on network intermediaries has no surface | SECURITY-02 · `aidlc-state.md` SECURITY-02 · `nfr-design/logical-components.md` §3 |
| **A firewall, security group or network ACL** | **No cloud construct exists, and none is invented.** SECURITY-07's verification items name security groups, network ACLs, route tables, private subnets and NAT gateways — **all cloud constructs, and there is no cloud**. The equivalent posture is the Compose port-exposure discipline above: only the ports the demo needs are published, and the database is never published to `0.0.0.0/0` | SECURITY-07 · D-P1-31, D-P1-32 · `component-dependency.md` §10 |
| **TLS termination** | **No termination point exists.** There is no load balancer and no gateway to terminate TLS at. SECURITY-01's TLS obligation applies to the **database connection**, which is U-1's. The browser-to-`web` path's transport is a **deployment value with no approved value** | SECURITY-01 · SECURITY-02 · SRS §1.4 · `nfr-design/nfr-design-patterns.md` §5 |
| **How the client reaches the API** | **One synchronous HTTP call per action, over the browser's own origin.** `web/` has **no service layer** — it calls the API over HTTP and renders what it gets | `component-dependency.md` §6.1, §10, §11 · `components.md` W-1…W-5 · `component-methods.md` §17 · `nfr-requirements.md` §1 |
| **The credential on the wire** | **In an `HttpOnly` cookie the browser attaches on a same-origin request.** No code under `web/` reads `document.cookie` or `localStorage` for the credential, and **no `Authorization` header is assembled anywhere in `web/`** — `RequestOptions` is `{ method?, body?, query? }` and has no credential option. `SignInResult` carries `token`, and **the web part reads `user.role` and nothing else from it** | `component-methods.md` §2.2, §17 · `unit-of-work.md` §6.3.8 row 4 · `u-8-…-functional-design/domain-entities.md` §2, §6.5 · `nfr-requirements.md` §5.2 |
| **CSRF and CORS** | **There is no CSRF token, and its absence is deliberate.** The controls are **`SameSite=Strict`** — a cross-site request does not carry the cookie at all, so it is unauthenticated and answers **401** — and a **closed** CORS policy accepting only the web container's origin. **Never `Access-Control-Allow-Origin: *` on an authenticated endpoint.** The consequence is a configuration constraint: the API must **not** be configured with a permissive CORS origin and must **not** use `SameSite=None`, or the `SameSite=Strict` protection is defeated. **The policy is fixed; the literal origin is a deployment value with no approved value** | SECURITY-08 · SRS §2.2 · `components.md` §6.2 · `component-dependency.md` §11 constraint 6 · `nfr-requirements.md` §5.3, §10 |
| **HTTP security headers — SECURITY-04** | **This unit carries the rule in full: the HTML-serving endpoints are `web/`'s.** Six obligations, taken from the baseline rule's own verification criteria: `Content-Security-Policy` with at minimum `default-src 'self'` · `Strict-Transport-Security: max-age=31536000; includeSubDomains` · `X-Content-Type-Options: nosniff` · `X-Frame-Options: DENY` or `SAMEORIGIN` · `Referrer-Policy: strict-origin-when-cross-origin` · **no `unsafe-inline` or `unsafe-eval` without a documented justification**. **The approved SRS carries no header statement**, so these are the rule's own criteria — **no value is invented beyond what the rule itself states** | SECURITY-04 · `aidlc-state.md` SECURITY-04 · `nfr-requirements.md` §5.1, §11.1 · `nfr-design/nfr-design-patterns.md` §5 |
| **A client request timeout** | **The obligation is fixed; no value exists.** RESILIENCY-10 requires explicit timeouts — no unbounded waits — on the unit's external calls, and `web/`'s external call is the HTTP call to the API. **No approved source fixes a client request timeout**, and none is invented | RESILIENCY-10 · `nfr-requirements.md` §7, §10 · `aidlc-state.md` Open Item 29 |
| **A rate limiter at the network edge** | **No edge exists.** The rate limit is **application-level, on the sign-in endpoint**, and it is U-3's. **No approved source fixes a rate, a window or a threshold** | SECURITY-11 · SRS §2.1 · `nfr-design/nfr-design-patterns.md` §5 |
| **The 17 endpoints the web part calls** | **All 17, and each by exactly one component.** `POST /api/auth/login` and `POST /api/auth/logout` at W-1; the leave types, requests, preview, submit, cancel, balances and letter at W-2; the manager's four at W-3; the HR officer's three at W-4. **No component calls an endpoint another component owns.** The letter is the one exception to the hook shapes — `application/pdf`, reached through `apiClient.request` because `QueryResult<T>` is a parsed-JSON shape | SRS §2.1–§2.5 · `components.md` §5 · `services.md` §2 · `frontend-components.md` §8, §8.1 |
| **The contract this unit consumes** | **The shared OpenAPI document** authored by U-3 under **D-UG-01**, with the endpoint contracts U-4, U-5, U-6 and U-7 add. **This unit contributes no contract of its own — it consumes them.** The document is a **document artefact**, not a component, service or transaction. **Its file path is not fixed by any approved decision** | D-UG-01 · NFR-01 · `unit-of-work-dependency.md` §3.3 · `frontend-components.md` §8.2 |

---

## 7. Monitoring Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Logging** | **None at this unit — the sink is U-1's.** SECURITY-03's centralized log service and SECURITY-14's append-only or tamper-evident retention are U-1's boundary, and NFR-09 binds project-wide. **No client log sink, no beacon and no error-reporting service is specified by any approved source**, and none is invented | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-requirements.md` §11.1 · `nfr-design/nfr-design-patterns.md` §5 |
| **Metrics** | **The obligation is fixed; the platform is not.** RESILIENCY-05 requires metrics, structured logs and a dashboard definition for the three Compose services. **No approved source names an observability platform, a dashboard tool or a metric**, and none is invented here | RESILIENCY-05 · `nfr-design/nfr-design-patterns.md` §6 · `nfr-design/logical-components.md` §3 |
| **Distributed tracing** | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded **N/A — the architecture is not multi-service**. The correlation ID is the substitute, and it is a log field, not a trace | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| **Health probes** | **None of this unit's own.** RESILIENCY-06's shallow and deep probes bind at the `api/` process and PostgreSQL. **Load-balancer integration is N/A** (no load balancer) and **synthetic monitoring is N/A** (no public-facing endpoint). **No health-endpoint path is fixed by any approved source**, and none is invented for `web/` | RESILIENCY-06 · SECURITY-02 · D-P1-31 · `nfr-design/logical-components.md` §3 |
| **Alarms** | **The obligation is fixed; the channel is not.** RESILIENCY-07 requires alarms for **database backup failure and error-rate degradation**, and is **Applicable at project level** with no unit-specific surface. **No alarm channel or threshold is fixed by any approved source** | RESILIENCY-07 · `nfr-requirements.md` §11.2 · `aidlc-state.md` RESILIENCY-07 |
| **A resiliency assessment tool** | **Not configured, and recorded as a future improvement.** RESILIENCY-07's verification allows *"resiliency assessment tooling is configured **or documented as a future improvement**"*. No approved source names one; the local Compose topology has no cloud-native equivalent | RESILIENCY-07 · D-P1-31, D-P1-32 |
| **Security-event alerting** | **Not this unit's** — SECURITY-14's alerting is allocated at U-1's log boundary | SECURITY-14 · `nfr-requirements.md` §11.1 |
| **What this unit does emit** | **The `data-testid` attributes U-9's browser-level checkpoints depend on.** Four rules are fixed by `code-generation.md`: `data-testid` on interactive elements — buttons, inputs, links, forms; naming `{component}-{element-role}`; **no dynamic or auto-generated ids** that change between renders; and **values stable across code changes**, changed only when the element's purpose changes. **The naming rule is fixed; the individual strings are a Code Generation detail.** The six checkpoints that depend on them are **QA-116 and QA-223 … QA-227** | `code-generation.md` Automation Friendly Code Rules · `unit-of-work.md` §3.8, §6.3.8 row 9 · `frontend-components.md` §7.1, §7.2, §7.3 · `nfr-requirements.md` §8, §10 |
| **What the unit reports in CI** | **Coverage, and the pass/fail of its own tests.** The floor is **API 80%, web 65%** — **this unit is where the 65% binds** — with the report written for each part, and before hand-in every test passes and the linter reports no errors. **No coverage tool is named by any approved source**, and none is invented | NFR-17 · D-P1-23 · SRS §7.2 · mentor Test rule 8 · `nfr-requirements.md` §8 |

---

## 8. Shared Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Does this unit use shared infrastructure?** | **Yes — and it is one of the three containers all nine units run inside.** The connection pool, migration runner, health probe and log sink are **U-1's components inside the `api` container**; `web` is its own container and reaches `api` over HTTP only, by service name on the Compose network | D-P1-31 · `component-dependency.md` §10 · `u-1-…-nfr-design/logical-components.md` §1 |
| **The shared artefact** | `aidlc-docs/construction/shared-infrastructure.md` — **one document for all nine units**, because the topology, the network, the volume, the pipeline and the resource-isolation position are shared. **It is written once and is not created by this unit** | `infrastructure-design.md` Step 6 · D-P1-31 |
| **Multi-tenancy** | **No.** The system serves **one company** — Acme Textiles. There is no tenant concept, no tenant identifier and no per-tenant isolation. Multi-tenancy is a shared-infrastructure strategy the workflow asks about, and this project has none | `brd.md` · `prd.md` §3 · SRS §3 |
| **Resource isolation** | **Container boundaries, not per-unit quotas.** A unit is an **ownership boundary, not a runtime boundary** — U-2 and U-7 both live in `api/`'s `domain/`, and U-4, U-5, U-6 and U-7 all run in the same `api` process. **No per-unit resource quota, cgroup or namespace is specified by any approved source**, and none is invented | `unit-of-work.md` §5.5 · `component-dependency.md` §2 · D-P1-31 |
| **CI/CD pipeline** | **GitHub Actions, validation only** — install dependencies → lint checks → automated tests → build the API and Web applications. It runs on pushes and pull requests. **No automatic production deployment, no deployment credentials, no production infrastructure** | D-P1-28 · SRS §7.1 · `aidlc-state.md` Open Item 10 |
| **The pipeline and this unit** | **The `web` build runs in the pipeline, and the web 65% coverage threshold binds here.** The pipeline **does** run the Playwright `e2e/` suite, with the workflow providing the required test database and application environment — a **CI service, not a fourth application container**; the three-container topology is unchanged | D-P1-28 · D-P1-30 · D-P1-31 · NFR-17 · SRS §7.2 |
| **Dependency scanner and SBOM tool** | **The obligation is fixed; the tool is not.** SECURITY-10 requires a **dependency vulnerability scanner** and **an SBOM for production deployments**. **No approved source names either**, and the SBOM clause's *"for production deployments"* has no production deployment here. Carried from U-1 | SECURITY-10 · NFR-22 · `nfr-requirements.md` §5.6, §10 · `aidlc-state.md` Open Item 28 item 4 |
| **Supply-chain discipline at this unit** | **The obligations are allocated; none is verified yet.** Exact versions or lock files; **the lock file committed**; packages with **no known high or critical security holes**; official or verified registries only; **no `latest` tags**; and **no AI tool folder, its skills or its settings committed**. **No `package.json`, lock file, `Dockerfile` or CI configuration exists**, so none of these is an observed fact and the dependency file is Code Generation's | SECURITY-10 · NFR-21, NFR-22 · `nfr-requirements.md` §5.6 |
| **A secrets manager** | **Not named.** SECURITY-12 requires the discipline — credentials come from **local environment configuration**, never committed — and **no secrets-manager product is named by any approved source**. **This unit holds no credential to manage**: the `web` container holds no database credential and never handles one | SECURITY-07, SECURITY-12 · D-3 · D-P1-19 · NFR-05 · `nfr-design/logical-components.md` §3 |
| **Does the pipeline deploy?** | **No.** D-P1-28 fixes the pipeline as **limited to validation of the project code**. There is no deployment step, no environment secret and no production infrastructure | D-P1-28 · D-P1-25, D-P1-31 |

---

## 9. The infrastructure this stage does not introduce

**Each row states what the workflow's category asks about, and why this unit has none.**

| Component | Introduced? | Why |
|---|---|---|
| **A fourth container** | **No — and the three-container shape is a recorded decision** | D-P1-01 and D-P1-31 fix exactly three containers — `web`, `api` and PostgreSQL. **`web/` is one of them and introduces no fourth.** `component-dependency.md` §11 constraint 9 forbids it | D-P1-01, D-P1-31 · `component-dependency.md` §10, §11 constraint 9 · `nfr-design/logical-components.md` §3 |
| **Queue / message broker / background worker** | **No** | No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system, and the client has nothing to enqueue | SRS §2.1–§2.5 · `nfr-requirements.md` §2 |
| **Cache** | **No** | No approved source specifies a client cache, a service worker, a CDN or an HTTP cache directive at any layer. **`web/` holds no cache of a business figure** — that absence is what makes the 401 routing the unit's only owned failure path | SECURITY-02 · `unit-of-work.md` §6.3.8 row 1 · `nfr-requirements.md` §3, §4, §11.2 |
| **Session store / token denylist / refresh-token mechanism** | **No** | No approved source specifies one, and the credential lives in an `HttpOnly` cookie the script cannot read. **The client holds no session state of its own** | SRS §2.2 notes · SRS §3.7 · `component-dependency.md` §11 constraint 12 · `nfr-requirements.md` §5.2 |
| **Circuit breaker** | **No — not as a component** | RESILIENCY-10's clause is a SHOULD and the unit's only external dependency is the API over HTTP. **No approved source specifies a client circuit breaker** | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| **Bulkhead** | **No — and no client pool exists** | `web/` has no pool of any kind; the connection pool is the API's and is U-1's | RESILIENCY-10 · `nfr-requirements.md` §7 · `nfr-design/logical-components.md` §3 |
| **Connection pool** | **No** | U-1's, and it belongs to the `api/` process. `web/` reaches `api` over HTTP only | `u-1-…-nfr-design/logical-components.md` §1 · D-3 · `component-dependency.md` §6.1, §10 |
| **Health probe** | **No** | RESILIENCY-06's shallow and deep probes bind at the `api/` process and PostgreSQL. **No health-endpoint path is fixed by any approved source**, and none is invented for `web/` | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §4, §10 |
| **Log sink** | **No** | SECURITY-03's centralized log service and SECURITY-14's append-only retention are U-1's. **No client log sink, no beacon and no error-reporting service is specified by any approved source** | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-requirements.md` §11.1 |
| **Backup component** | **No** | RESILIENCY-12 binds at U-1's store. The client holds no data of its own | RESILIENCY-12 · `u-1-…-nfr-requirements.md` §11.2 |
| **Secrets manager** | **Not named, and not applicable** | The web container holds **no database credential** and never handles one; the discipline binds at U-1 and U-3 | SECURITY-07, SECURITY-12 · D-3 · D-P1-19 · `nfr-requirements.md` §5.4 |
| **Observability stack** | **No** | RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at U-1. **No observability platform is named by any approved source** | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| **Load balancer / API gateway / CDN** | **No — and SECURITY-02 is N/A project-wide** | No load balancer, API gateway or CDN exists in this project, so the access-logging obligation on network intermediaries has no surface | SECURITY-02 · `aidlc-state.md` SECURITY-02 |
| **Auto-scaling, HA, multi-region or failover** | **No** | D-P1-26 records no HA, multi-region or automated failover; D-P1-31 records one instance of each Compose service and no cluster; RESILIENCY-08 is N/A project-wide | D-P1-26 · D-P1-31, D-P1-32 · RESILIENCY-08, RESILIENCY-09 |
| **A database client, driver or connection string under `web/`** | **No — and the absence is the unit's defining constraint** | D-3 states that **`web/` depends on the API over HTTP only and never connects to PostgreSQL**; constraint 3 states the container must hold no database credentials; constraint 4 states `api` must be the only one that opens a connection. **There are none to leak** | D-3 · SECURITY-07 · `component-dependency.md` §11 constraints 3, 4 · `unit-of-work.md` §6.3.8 row 5 · `tech-stack-decisions.md` §1 |
| **A client-side working-day function or shared `api/`/`web/` package** | **No — and the absence is structural** | The working-day rule is backend-only. **No `web/` component imports it and there is no shared package**, so there is no second implementation of a rule the SRS fixes once | `application-design.md` §6.10 · `component-dependency.md` §4 · `unit-of-work.md` §6.3.8 row 2 · `tech-stack-decisions.md` §2 |
| **A test-only endpoint or internal access path** | **No** | The web part reaches the stack through the same published path a real user's browser uses. **Nothing in `web/` short-circuits the API boundary** | `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §2 |
| **A deployment step or deployment credentials** | **No** | D-P1-28 fixes the pipeline as **validation only** | D-P1-28 |

---

## 10. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target, including page-load** | D-P1-23 records that none is defined — **page-load is named in the decision itself** |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined — best-effort recovery, no guaranteed recovery objective |
| **Any cloud provider, region or zone** | No approved source names AWS, Azure or GCP; D-P1-32 records that regional topology does not apply |
| **Any production-readiness claim** | D-P1-25 — completion is an acceptance state, not an operational state |
| **Any change-management gate** | D-P1-27 — exempt, N/A; no CAB, no change gate |
| **A client bundle budget, a render budget or a concurrent-user target** | No approved source states one — `aidlc-state.md` Open Item 28 item 12 |
| **A client request timeout** | RESILIENCY-10 requires the timeout; no approved value exists — `aidlc-state.md` Open Item 29 |
| **The published `web` port number** | A deployment value; no approved source fixes it — `aidlc-state.md` Open Item 29 |
| **The CORS origin value** | The **policy** is fixed and is **U-3's** — only the web container's origin, never `SameSite=None`, never `*` on an authenticated endpoint — but the literal origin is a deployment value, and no approved source assigns the unit that writes it |
| **The individual `data-testid` strings** | The **naming rule** is fixed by `code-generation.md`; the values are U-8's and a Code Generation detail |
| **The Next.js route and component file layout** | `unit-of-work.md` §5.3 records it as Construction's work |
| **The concrete `TInput` / `TOutput` bindings of each `useApiMutation` call** | The hook is generic; the approved method shapes fix the endpoints, and the bodies follow the API's contract — Construction's work |
| **The default `pageSize` and its maximum** | No approved value; the web part renders whatever `pageSize` the API returned |
| **What the web part does with a 403** | The status map fixes 403 as "the role is wrong" and the shells are role-selected from the sign-in response — **Open Item 27 item 8; the user's call** |
| **Any client-side form validation rule** | NFR-07 and SECURITY-05 make the server the validator, UX-02 is a rendering obligation, and no approved source states a client-side rule — **Open Item 27 item 9** |
| **The sign-out control's placement** | `application-design.md` §8.4 records it as Functional Design's to decide; the design places it at W-1 and records the placement as a choice, not an approved fact — **Open Item 27 item 10** |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; no approved decision fixes the path |
| **Any screen design** | A recorded boundary condition of this unit — `frontend-components.md` describes hierarchy, props, state, flows, validation position and API integration points, and **no layout, no wireframe, no visual design** |
| **The container resource limits, base image or tag** | RESILIENCY-09 and SECURITY-09/SECURITY-10 fix the obligations; no approved source fixes a value |
| **The dependency vulnerability scanner and SBOM tool** | SECURITY-10 requires both; no approved source names either — carried from U-1 |
| **The index strategy** | Carried from U-6 — the client owns no query |
| **The test-runner choice for the unit tests** | Construction-stage implementation detail — Jest or Vitest. The `e2e/` suite itself is fixed as **Playwright** by D-P1-01 |
| **A health-endpoint path for `web/`** | RESILIENCY-06's probes are U-1's; no approved source fixes a path |
| **An observability platform, dashboard tool, alarm channel or client error-reporting service** | No approved source names one; the obligations are U-1's |
| **A queue, a cache, a circuit breaker, a bulkhead, a session store or a CDN** | No approved source specifies any of them; SECURITY-02 is N/A project-wide |
| **A `code`-to-status mapping inside `web/`** | The mapping is the API's, done once in C-15. The web part renders `ApiError { status, code, message, field? }` verbatim and never maps a `code` to a status |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage maps components to infrastructure and creates nothing |

---

## 11. Extension compliance

### 11.1 Security Compliance

| Rule | Status at this unit |
|---|---|
| SECURITY-01 Encryption | **Not this unit's** — U-1's store and U-1's database connection. **The unit stores nothing and moves no data of its own**; the browser-to-`web` transport is a deployment value with no approved value |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 Application-level logging | **Not this unit's** — U-1's boundary; NFR-09 binds project-wide. **No client log sink, no beacon and no error-reporting service is specified by any approved source** |
| **SECURITY-04** HTTP security headers | **Applicable in full — allocated in §6.** The HTML-serving endpoints are `web/`'s. Six obligations from the rule's own verification criteria: CSP with at minimum `default-src 'self'` · HSTS `max-age=31536000; includeSubDomains` · `X-Content-Type-Options: nosniff` · `X-Frame-Options: DENY` or `SAMEORIGIN` · `Referrer-Policy: strict-origin-when-cross-origin` · **no `unsafe-inline` or `unsafe-eval` without a documented justification**. **No value is invented beyond what the rule itself states** |
| **SECURITY-05** Input validation | **Applicable in part — allocated in §6.** The server is the validator and the API owns the 422 contract. **UX-02 is a rendering obligation, not a pre-send check**, and **no client-side validation rule is invented** — Open Item 27 item 9 |
| SECURITY-06 Least-privilege access policies | **Not this unit's** — U-3's role boundary. **This unit's contribution is structural**: the shell is selected by `user.role` from the sign-in response, there is **no role picker**, and W-4 exposes **no decision control and no letter control** |
| **SECURITY-07** Restrictive network configuration | **Applicable in part — allocated in §4 and §6.** The `web` container holds **no database credential** and reaches `api` over HTTP only, by service name. **PostgreSQL is never published to `0.0.0.0/0`**, and the load-balancer exception has no surface because no load balancer exists. The Compose posture itself is U-1's |
| **SECURITY-08** Application-level access control | **Applicable in part — allocated in §6.** The CORS policy is closed to the web container's origin, the cookie is **`SameSite=Strict` and never `SameSite=None`**, and **`Access-Control-Allow-Origin: *` is never used on an authenticated endpoint**. **The literal origin is a deployment value with no approved value.** The guard itself is U-3's |
| SECURITY-09 Security hardening | **N/A at this stage — not a blocking finding.** Every verification criterion names an artifact Infrastructure Design does not produce and is not authorized to produce. **This is N/A at Infrastructure Design only** — `core-workflow.md` lines 45–46 and `security-baseline.md` line 15. **The rule is not compliant and not resolved.** **The obligations remain allocated and unverified** — the design-time half is U-1's error boundary; the obligation to pin runtime versions binds project-wide and **the values are open**. **The rule's other sub-requirements — no default credentials, minimal installation, directory listing, patch management — remain unaddressed project-wide and are recorded at `shared-infrastructure.md` §13.1**. **Verification is mandatory at Code Generation (Generation) and Build and Test; a failure there is a blocking security finding** |
| **SECURITY-10** Software supply chain security | **N/A at this stage — not a blocking finding.** Every verification criterion names an artifact Infrastructure Design does not produce and is not authorized to produce: a committed lock file, a CI/CD or build-instruction scanning step, a dependency inventory, a Dockerfile and a CI configuration. **This is N/A at Infrastructure Design only** — `core-workflow.md` lines 45–46 and `security-baseline.md` line 15. **The rule is not compliant and not resolved.** **The obligations remain allocated and unverified** — allocated in §8: pinned versions or lock files; the lock file committed; packages with no known high or critical holes; official or verified registries only; no `latest` tags; no unused dependencies; no AI tool folder committed. **No `package.json`, lock file, `Dockerfile` or CI configuration exists**, so no verification criterion can be met. **The scanner and SBOM tool are not named by any approved source** — carried from U-1. **Verification is mandatory at Code Generation (Generation) and Build and Test; a failure there is a blocking security finding** |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in boundary. No network edge exists here, and the rate limit is application-level on the sign-in endpoint |
| SECURITY-12 Authentication and credential management | **Not this unit's** — U-3's, with U-1's storage half. **This unit's obligation is the negative one recorded in §6** — it never reads or sets the credential: no `document.cookie` read, no `localStorage` read, no `Authorization` header assembled anywhere in `web/`. **It holds no credential to manage** |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields (D-P1-24). The client writes nothing, so it has no integrity surface of its own |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15. **This unit's contribution is the single-place 401 routing** and the rule that the web part renders `ApiError` verbatim without re-interpreting or reshaping a failure |

**SECURITY-09 and SECURITY-10 are N/A at Infrastructure Design, and neither is compliant.** Every verification criterion of both rules names an artifact this stage does not produce and is not authorized to produce. Under `core-workflow.md` lines 45–46 a rule not applicable to the current stage is marked N/A and *"(this is not a blocking finding)"*; `security-baseline.md` line 15 says the same of N/A. **This is a stage-applicability determination, not a resolution, not a deferral and not a waiver: both rules' obligations remain allocated and unverified, and neither is marked compliant.** **No other rule is non-compliant at this unit.** **Verification of both rules is mandatory at Code Generation (Generation) and Build and Test, and a failure at either stage is a blocking security finding under `security-baseline.md` §Default Enforcement.**

### 11.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 Critical workload identification | **No rule-level surface at this unit.** The classification of `api/`, `web` and PostgreSQL is U-1's |
| RESILIENCY-02 Availability and recovery targets | **Guidance** — answered by Q26 → D-P1-26. **No RTO, no RPO, no guaranteed recovery objective** |
| RESILIENCY-03 Change management process | **Guidance** — answered by Q27 → D-P1-27. **Exempt, N/A** — no CAB, no change gate |
| RESILIENCY-04 Automated deployment and rollback | **Guidance** — answered by Q28 → D-P1-28, Q29 → D-P1-29, Q30 → D-P1-31. **Validation only, no deployment**; the rollback procedure is documented in `aidlc-state.md` |
| RESILIENCY-05 Monitoring and alerting | **No rule-level surface at this unit** — project-level, allocated at U-1. **Distributed tracing is N/A — the architecture is not multi-service** |
| RESILIENCY-06 Health checks | **Not this unit's** — U-1's shallow and deep probes. **Load-balancer integration is N/A** (no load balancer) and **synthetic monitoring is N/A** (no public-facing endpoint). **No health-endpoint path is fixed by any approved source** |
| RESILIENCY-07 Resiliency monitoring | **No rule-level surface at this unit** — project-level, allocated at U-1. **No alarm channel or threshold is fixed**; a resiliency assessment tool is **documented as a future improvement** |
| RESILIENCY-08 Multi-zone and multi-region topology | **N/A project-wide** — no cloud region, cluster or production environment exists |
| RESILIENCY-09 Auto-scaling and capacity management | **Guidance** — answered by Q30 → D-P1-31. **No auto-scaling is configured**, because there is no cluster and one instance of each service. The container resource-limit obligation binds; **the values are open** |
| RESILIENCY-10 Dependency isolation and circuit breaking | **The timeout obligation binds here; no value exists.** `web/`'s only external dependency is the API over HTTP, and **no approved source fixes a client request timeout**. The circuit-breaker and bulkhead clauses are SHOULD and **documented as not applicable** — `web/` holds no pool and no approved source specifies a client circuit breaker |
| RESILIENCY-11 DR strategy selection | **Guidance** — driven by Q26 → D-P1-26 |
| RESILIENCY-12 Data backup and replication | **Not this unit's** — U-1's store. The client holds no data of its own |
| RESILIENCY-13 Failover and recovery procedures | **Not this unit's** — U-1's store. **No HA, no multi-region, no automated failover** |
| RESILIENCY-14 Chaos engineering and DR testing | **Guidance** — answered by Q33 → D-P1-34. A limited set of design-time scenarios; **no DR schedule, no chaos infrastructure, no automated failover, no recovery guarantees** |
| RESILIENCY-15 Incident response and correction of errors | **Guidance** — answered by Q32 → D-P1-33. A lightweight incident response and COE process for **project and demo issues only**, recorded in `aidlc-state.md`; **no production on-call, no formal production alerting** |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 11.3 PBT Compliance

**Infrastructure Design is not a PBT stage.** Per `property-based-testing.md`, the PBT obligations bind at Functional Design (PBT-01), NFR Requirements (PBT-09), Code Generation (PBT-01…PBT-10) and Build and Test (PBT-08).

| Rule | Status at this unit |
|---|---|
| **PBT-09** Framework selection | **Compliant — referenced, not re-decided.** `fast-check` was selected and recorded in this unit's `tech-stack-decisions.md` §5. **This stage does not re-open the selection** |
| PBT-01, -02, -03, -04, -05, -06, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**This unit holds no property surface of its own.** `web/` holds no leave logic — no working-day count, no balance projection, no team widening, no decision — so there is no round-trip, invariant, idempotence or state-machine property to write here. **PBT-09 binds at this stage regardless**, because the framework selection is a project-level obligation.

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See U-2's `nfr-requirements.md` §8.1. **Two property tables exist and disagree, and which is authoritative is not decided** — both are preserved unchanged; see `shared-infrastructure.md` §13.3 and `aidlc-state.md` Open Item 31.

---

**End of `infrastructure-design.md` for U-8.**
