# Logical Components — U-8 Web

**Stage:** Construction — NFR Design
**Unit:** U-8 Web
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-8-web-nfr-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-8-web/nfr-design/nfr-design-patterns.md`

> This document records **the logical components this unit's approved design already names** and their integration patterns. It creates no requirement, no decision and no target. Where the workflow's examples — queues, caches, circuit breakers — have no approved source at this unit, that is stated with its reason rather than filled.

---

## 1. The components this unit's approved design names

**One — and it is a code-level boundary rather than infrastructure.**

| # | Component | What it is | What is fixed | What is open |
|---|-----------|-----------|---------------|--------------|
| 1 | **The `useApiMutation` hook** | **W-5**'s only write path, alongside the two sibling method shapes that make the client's boundary explicit: `apiClient.request<T>(path, options?)` — **the single way out**; `useApiQuery<T>(path, deps)` — **the only read path**; `useApiMutation<TInput, TOutput>(path, method: 'POST')` — **the only write path** | **The three method shapes, and the fact that the mutating method is typed `'POST'`.** Every mutating endpoint in the SRS is a `POST` — sign in, sign out, preview, submit, cancel, approve, reject — and **there is no `PUT`, `PATCH` or `DELETE` on the approved surface**. The hook is **generic**; the approved method shapes fix the endpoints | **The concrete `TInput` / `TOutput` bindings of each call** — Construction's work, and none is invented. **The Next.js route and component file layout** — `unit-of-work.md` §5.3 records it as Construction's work |

**No other logical component is named at this unit.** No queue, no cache, no session store, no probe, no sink. The connection pool, migration runner, health probe and log sink are all **U-1's**, and `web/` has no pool of any kind.

**Sources.** `components.md` W-5 · `component-methods.md` §17 · `tech-stack-decisions.md` §2 · `unit-of-work.md` §5.3, §6.3.8 · SRS §2.1–§2.5 · `nfr-requirements.md` §6, §7, §10 · `u-1-…-nfr-design/logical-components.md` §1.

---

## 2. How they connect

**One synchronous HTTP call per action, over the browser's own origin — and the credential never crosses into JavaScript.**

```
  browser
  ┌──────────────────────────────────────────────────────────────────┐
  │                                                                  │
  │   W-1 Auth  ·  W-2 Employee  ·  W-3 Manager  ·  W-4 HR  ·  W-5   │
  │                              │                                   │
  │                              ▼                                   │
  │        ┌──────────────────────────────────────────┐              │
  │        │  useApiQuery<T>      the only read path   │              │
  │        │  useApiMutation<TInput, TOutput>         │              │
  │        │                      the only write path │              │
  │        │  apiClient.request<T>  the single way out │              │
  │        └─────────────────┬────────────────────────┘              │
  │                          │                                       │
  │   ✗ no Authorization header assembled anywhere in web/           │
  │   ✗ no document.cookie read · no localStorage read               │
  │   ✗ no working-day function · no computed balance · no cache     │
  │   ✗ no service layer · no local pagination                       │
  │                          │                                       │
  │   ApiError { status, code, message, field? }                     │
  │        │ 401 ──▶ sign-in, in ONE place                           │
  │        │ 422 ──▶ the control the `field` names, form state kept  │
  │        ▼                                                         │
  │   the screen renders what the API returned, or the failure       │
  └──────────────────────────┬───────────────────────────────────────┘
                             │  HTTP, same origin · HttpOnly cookie
                             │  SameSite=Strict · CORS closed
                             ▼
  ┌──────────────────────────────────────────────────────────────────┐
  │  api  container  ·  U-3 guard → S-1…S-7 → U-1 repositories       │
  │  the API never calls web/ — no webhook, no server-initiated push │
  └──────────────────────────┬───────────────────────────────────────┘
                             │  Compose network, by service name
                             ▼
                      ┌──────────────┐
                      │  PostgreSQL  │  never open to 0.0.0.0/0
                      │  web/ holds no database credential
                      └──────────────┘
```

| Integration fact | Position | Source |
|---|---|---|
| **How the client reaches the API** | **One synchronous HTTP call per action.** `web/` has **no service layer** — it calls the API over HTTP and renders what it gets. The token travels in an `HttpOnly` cookie the script cannot touch | `component-dependency.md` §6.1, §10, §11 · `components.md` W-1…W-5 · `component-methods.md` §17 · `nfr-requirements.md` §1, §5.2, §5.3 |
| **What the three method shapes fix** | `apiClient.request<T>` is **the single way out**; `useApiQuery<T>` is **the only read path**; `useApiMutation<TInput, TOutput>` is **the only write path**, and its method is typed `'POST'` because **every mutating endpoint in the SRS is a `POST`** | `component-methods.md` §17 · SRS §2.1–§2.5 · `nfr-requirements.md` §6 |
| **What the client holds** | **No client-side cache of a business figure, no computed balance and no derived team — every figure shown comes from an API response.** It holds only what the approved method shapes imply: a `QueryResult<T>` for a read, a `MutationResult<TInput, TOutput>` for a write, and the form's own input values | `component-methods.md` §17 · `unit-of-work.md` §6.3.8 row 1 · `u-8-…-functional-design/domain-entities.md` §5 · `nfr-requirements.md` §2 |
| **Where a failure becomes a screen** | **`ApiError`, raised by `apiClient.request` and by nothing else.** It carries the API's payload verbatim, so the web part does not re-interpret, translate or reshape a failure, and **the web part never maps a `code` to a status** — that mapping is the API's, done once in C-15 | `component-methods.md` §1.1, §1.2, §17 · `components.md` C-15 · `u-8-…-functional-design/domain-entities.md` §1 · `nfr-requirements.md` §7 |
| **The one failure path the unit owns** | **A 401 routes to sign-in from one place, not per screen.** No component handles a 401 on its own, so every shell inherits the same behaviour. This is what the expiry position requires: an expired session returns the user to sign-in | `component-methods.md` §17 · `application-design.md` §6.8 · `nfr-requirements.md` §4 |
| **Where a field-level error appears** | Beside the control the `field` names; with no `field`, in the form-level error area. **The form keeps what was typed.** The API's `message` is shown in plain words | NFR-07 · UX-02 · SRS §8.1 · `component-methods.md` §1.1, §17 · `nfr-requirements.md` §7 |
| **How the shell is selected** | **By the API, not by the browser.** `user.role` in the sign-in response selects W-2, W-3 or W-4. **There is no role picker and no "which are you?" step** | D-P1-18 · `components.md` §3 W-1 · `unit-of-work.md` §6.3.8 row 3 · `nfr-requirements.md` §7 |
| **What the unit consumes of the contract** | The shared OpenAPI document authored by U-3 under D-UG-01, with the endpoint contracts U-4, U-5, U-6 and U-7 add. **This unit contributes no contract of its own — it consumes them.** **The file path is not fixed by any approved decision** | D-UG-01 · NFR-01 · `unit-of-work-dependency.md` §3.3 · `nfr-requirements.md` §8 |
| **What does not exist** | **No message bus, no event stream, no webhook and no server-initiated push.** The API never calls `web/` | `component-dependency.md` §6.1, §10, §11 |
| **What the unit cannot do** | **It cannot compute a business rule and it cannot write to the database.** There is no client-side working-day function anywhere in `web/`, no shared package between `api/` and `web/`, and **no database credential anywhere under `web/`** | `application-design.md` §6.10 · `unit-of-work.md` §6.3.8 rows 2, 5 · D-3 · SECURITY-07 · `nfr-requirements.md` §3, §5.4 |

---

## 3. The components this stage does not introduce

**Each row states what the workflow's category asks about, and why this unit has none.**

| Component | Introduced? | Why |
|---|---|---|
| **Queue / message broker / background worker** | **No** | No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system, and the client has nothing to enqueue | SRS §2.1–§2.5 · `nfr-requirements.md` §2 |
| **Cache** | **No** | No approved source specifies a client cache, a service worker, a CDN or an HTTP cache directive at any layer. **`web/` holds no cache of a business figure** — that absence is what makes the 401 routing the unit's only owned failure path | SECURITY-02 · `unit-of-work.md` §6.3.8 row 1 · `nfr-requirements.md` §3, §4, §11.2 |
| **Session store / token denylist / refresh-token mechanism** | **No** | No approved source specifies one, and the credential lives in an `HttpOnly` cookie the script cannot read. **The client holds no session state of its own** | SRS §2.2 notes · `services.md` §5.4 · `nfr-requirements.md` §5.2 · `u-3-…-nfr-requirements.md` §4, §10 |
| **Circuit breaker** | **No — not as a component** | RESILIENCY-10's clause is a SHOULD and the unit's only external dependency is the API over HTTP. **No approved source specifies a client circuit breaker** | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| **Bulkhead** | **No — and no client pool exists** | `web/` has no pool of any kind; the connection pool is the API's and is U-1's | RESILIENCY-10 · `nfr-requirements.md` §7 |
| **Connection pool** | **No** | U-1's, and it belongs to the `api/` process. `web/` reaches `api` over HTTP only | `u-1-…-nfr-design/logical-components.md` §1 · D-3 · `component-dependency.md` §6.1, §10 |
| **Health probe** | **No** | RESILIENCY-06's shallow and deep probes bind at the `api/` process and PostgreSQL. **No health-endpoint path is fixed by any approved source**, and none is invented for `web/` | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §4, §10 |
| **Log sink** | **No** | SECURITY-03's centralized log service and SECURITY-14's append-only retention are U-1's. **No client log sink, no beacon and no error-reporting service is specified by any approved source** | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-requirements.md` §11.1 |
| **Backup component** | **No** | RESILIENCY-12 binds at U-1's store. The client holds no data of its own | RESILIENCY-12 · `u-1-…-nfr-requirements.md` §11.2 |
| **Secrets manager** | **Not named, and not applicable** | The web container holds **no database credential** and never handles one; the discipline binds at U-1 and U-3 | SECURITY-07, SECURITY-12 · D-3 · D-P1-19 · `nfr-requirements.md` §5.4 |
| **Observability stack** | **No** | RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at U-1 | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| **Load balancer / API gateway / CDN** | **No — and SECURITY-02 is N/A project-wide** | No load balancer, API gateway or CDN exists in this project, so the access-logging obligation on network intermediaries has no surface | SECURITY-02 · `aidlc-state.md` SECURITY-02 · `nfr-requirements.md` §11.1 |
| **A fourth container** | **No — and the three-container shape is a recorded decision** | D-P1-01 and D-P1-31 fix exactly three containers — `web`, `api` and PostgreSQL. `web/` is one of them and introduces no fourth | D-P1-01, D-P1-31 · SECURITY-07 · `nfr-requirements.md` §5.4 |

---

## 4. What this document does not decide

| Not decided | Why |
|---|---|
| **The concrete `TInput` / `TOutput` bindings of each `useApiMutation` call** | The hook is generic; the approved method shapes fix the endpoints, and the bodies follow the API's contract — Construction's work |
| **The Next.js route and component file layout** | `unit-of-work.md` §5.3 records it as Construction's work |
| **The individual `data-testid` strings** | A Code Generation detail; the **naming rule** is fixed |
| **What the web part does with a 403** | The status map fixes 403 as "the role is wrong" and the shells are role-selected from the sign-in response — Open Item 27 item 8; **the user's call** |
| **Any client-side form validation rule** | NFR-07 and SECURITY-05 make the server the validator, UX-02 is a rendering obligation, and no approved source states a client-side rule — Open Item 27 item 9 |
| **The sign-out control's placement** | `application-design.md` §8.4 records it as Functional Design's to decide; the design places it at W-1 and records the placement as a choice, not an approved fact — Open Item 27 item 10 |
| **A client request timeout** | RESILIENCY-10 requires the timeout; no approved value exists |
| **A client bundle budget, a render budget or a concurrent-user target** | No approved source states one |
| **The CORS origin value** | The **policy** is fixed — only the web container's origin, never `SameSite=None` — but the literal origin is a deployment value |
| **The default `pageSize` and its maximum** | No approved value; the web part renders whatever `pageSize` the API returned |
| **Any screen design** | A recorded boundary condition of this unit |
| **The dependency vulnerability scanner and the SBOM tool** | SECURITY-10 requires both; no approved source names either |
| **The index strategy** | Carried from U-6 — the client owns no query |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; no approved decision fixes the path |
| **A queue, a cache, a circuit breaker, a bulkhead, a session store or a CDN** | No approved source specifies any of them; SECURITY-02 is N/A project-wide |
| **An observability platform, dashboard tool, alarm channel or client error-reporting service** | No approved source names one; the obligations are U-1's |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage names components and integration patterns, never new rules |

---

**End of `logical-components.md` for U-8.**
