# Deployment Architecture — U-7 Letters

**Stage:** Construction — Infrastructure Design
**Unit:** U-7 Letters
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-7-letters-infrastructure-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-7-letters/infrastructure-design/infrastructure-design.md`
**Owns:** **C-8** Letters · **C-13** Letter Rendering *(domain rule + integration)* — **wholly, and not split**
**Services:** **S-7** `LettersService` — `getLetter`, one endpoint
**Transactions:** *(none)* — the unit owns no transaction; rendering is stateless and read-only, and no PDF is stored (D-P1-15)
**Depends on:** U-1, U-2, U-3, **U-4**

> This document records **where this unit deploys and what it may reach**. It creates **no requirement, no decision and no target**. Every position below is read from an approved artefact, a closed decision or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.

---

## 1. Where this unit deploys

**Inside the `api` container — in-process, and nowhere else.**

| | |
|---|---|
| **The deployment target** | **Docker Compose, for the local demo environment only.** The frontend, backend API and PostgreSQL each run in a **separate container**. Kubernetes, container clusters, container registries and production deployment infrastructure are **out of scope** (D-P1-31) |
| **The containers** | **Exactly three — `web`, `api` and PostgreSQL — and no fourth.** `e2e/` is **not** a container; it runs against the published `web` port, from the host or from a test runner (D-P1-31 · `component-dependency.md` §10) |
| **Where U-7 runs** | **Inside `api`.** `domain/letter-rules.ts` sits inside `api/`, not beside it — D-1 requires that `domain/` depend on nothing, and `component-dependency.md` §2 draws it as an inner box (`unit-of-work.md` §5.3, §5.5) |
| **Where the renderer runs** | **In-process, inside `api`.** No network hop, no separate renderer process and **no fourth container**, so D-P1-31's three-container shape is intact (`component-dependency.md` §9 · `component-methods.md` §14 · `tech-stack-decisions.md` §2 · `unit-of-work.md` §6.3.7 row 9) |
| **What the renderer is** | `LetterRenderer.render(body, locale)` — it turns a body into bytes and **holds nothing between calls** (`component-methods.md` §14) |
| **What leaves the container** | `LetterPdf: { bytes: Uint8Array, contentType: 'application/pdf', locale }` — **the only non-JSON body in the system**, returned in the response body and **discarded** (`component-methods.md` §9 · SRS §2.3 · `unit-of-work.md` §6.3.7 row 11 · D-P1-15) |
| **What the unit adds to the topology** | **Nothing.** No container, no process, no port, no store, no queue, no probe and no transport of its own |
| **What the unit reaches** | **PostgreSQL, read-only, through U-1's repositories** — and nothing else. **The `api` container is the only one that opens a database connection** (`component-dependency.md` §11 constraint 4 · `services.md` §4.7) |
| **The environment** | **One** — the local demo environment. No staging, production or preview environment is named by any approved source. **No cloud provider is named by any approved source, and none may be selected** (D-P1-31 · D-P1-32 · RESILIENCY-08) |

---

## 2. The deployment topology

**Three containers, one Compose network, one published `web` port and one published `api` port — and the renderer inside `api`, with no hop of its own.**

```
THE HOST  --  a developer machine running Docker Compose, for the local demo environment only
Kubernetes, container clusters, container registries and production infrastructure are out of scope
No cloud provider is named by any approved source, and none may be selected

PUBLISHED PORTS  --  web's port for the local demo; api's port for web/ and for e2e/
The port numbers are open parameters. PostgreSQL is never published to 0.0.0.0/0

  browser  /  e2e/  --  e2e/ is NOT a container; it drives the published web port
      |
      |  the published web port
      v
  +------------------------------------------------------------------------+
  |  web  container  --  Next.js, W-1 ... W-5                              |
  |                                                                        |
  |  x  holds no database credential, driver or connection string          |
  |  x  never connects to PostgreSQL                                       |
  |  x  never holds the letter's logic -- it calls the API over HTTP       |
  +------------------------------------------------------------------------+
      |
      |  HTTP /api over the Compose network, by service name
      v
  +------------------------------------------------------------------------+
  |  api  container  --  NestJS, C-1 ... C-8, domain/, persistence/        |
  |  the ONLY container that opens a database connection                   |
  |                                                                        |
  |    U-3 role guard  -->  S-7  LettersService.getLetter                  |
  |                             |                                          |
  |                             v                                          |
  |                  C-13  LetterRules.defineFields                        |
  |                  C-13  LetterRules.resolveTemplate                     |
  |                  C-13  LetterRules.substitute                          |
  |                             |                                          |
  |                             v                                          |
  |    +--------------------------------------------------------+          |
  |    |  C-13  LetterRenderer.render(body, locale)             |          |
  |    |  THE IN-PROCESS RENDERER  --  it runs inside THIS box  |          |
  |    |  stateless  --  it holds nothing between calls         |          |
  |    |                                                        |          |
  |    |  x  no network hop         x  no separate process      |          |
  |    |  x  no fourth container    x  no outbound call         |          |
  |    |  x  no letter store        x  no queue or batch        |          |
  |    +--------------------------------------------------------+          |
  |                             |                                          |
  |                             v                                          |
  |     LetterPdf { bytes, contentType: 'application/pdf', locale }        |
  |     the only non-JSON body in the system  --  returned, discarded      |
  |                                                                        |
  |  every failure  -->  C-15 (U-1)  -->  the response                     |
  |  the unit owns no transaction  --  read-only, nothing stored           |
  +------------------------------------------------------------------------+
      |
      |  SQL over the Compose network, by service name  --  read only
      v
  +------------------------------------------------------------------------+
  |  PostgreSQL  container  --  the only container with a database         |
  |                                                                        |
  |  x  never published to 0.0.0.0/0                                       |
  |  x  the renderer may not reach it -- U-1's repositories are            |
  |     the only path, and the unit writes nothing                         |
  +------------------------------------------------------------------------+

WHAT THE RENDERER MAY NOT REACH
  x  the network           --  it opens no socket, client or connection string
  x  PostgreSQL directly   --  the unit reaches the store only through U-1
  x  any external service  --  the API never calls an external rendering service
  x  web/                  --  the API never calls web/
  x  a load balancer, API gateway or CDN  --  none exists; SECURITY-02 is N/A
  x  a queue, cache, document store or session store  --  none is specified
```

| Integration fact | Position | Source |
|---|---|---|
| **How many containers** | **Exactly three — `web`, `api` and PostgreSQL — and no fourth.** `e2e/` is not a container | D-P1-31 · `component-dependency.md` §10, §11 constraint 9 |
| **Where the renderer runs** | **Inside the `api` container — in-process.** No network hop, no separate renderer process and no fourth container | D-P1-31 · `component-dependency.md` §9 · `component-methods.md` §14 · `tech-stack-decisions.md` §2 |
| **Which ports are published** | **`web`'s port for the local demo, and `api`'s port for `web/` and for `e2e/`.** The **PostgreSQL port is published only if the local demo needs it — never open to `0.0.0.0/0`** | SRS §1.1 · SECURITY-07 · D-P1-31 · `component-dependency.md` §10, §11 constraint 5 |
| **How the containers reach each other** | **Over the Compose network, by service name.** `web` reaches `api`; `api` reaches PostgreSQL. **No approved source names the network or fixes a subnet** | SRS §1.1 · D-P1-31 · `component-dependency.md` §10 |
| **Who opens a database connection** | **The `api` container, and only the `api` container.** The `web` container holds no connection string, driver or credential, so there are none to leak | `component-dependency.md` §11 constraints 3, 4 · SECURITY-07 |
| **How the unit reaches the store** | **Through U-1's repositories, read-only** — `LeaveRequestRepository.findById`, `LeaveBalanceRepository.find`, `LeaveTemplateRepository.findForType`, `LeaveTemplateRepository.findGeneric`. The unit has **no code path that writes `used_days`** | `services.md` §4.7 · `unit-of-work.md` §6.3.7 row 10 · `nfr-design/logical-components.md` §2 |
| **What the renderer reaches** | **Nothing.** It is a library call inside `api`: no socket, no client, no connection string and no outbound call. **The API never calls an external rendering service** | `component-dependency.md` §6.4, §8 rule 8, §9 · `tech-stack-decisions.md` §2 |
| **Where the document goes** | **Into the response body and nowhere else.** The letter is rendered per request, returned and discarded — **no PDF is stored** (D-P1-15), and SRS §3.7 excludes the attachment or document store explicitly | D-P1-15 · SRS §3.6, §3.7, §4 REL-9 · `nfr-requirements.md` §2 |
| **What wraps the work** | **Nothing — the unit owns no transaction.** Rendering is stateless: a body in, bytes out, nothing held between calls | `unit-of-work.md` §6.3.7 row 10 · `component-methods.md` §14 · `services.md` §4.7, §5.4 |
| **Where a failure becomes a response** | **C-15 — one place**, in U-1. **No letter-path method chooses a status code.** `DomainError`'s mapping is unresolved — Open Item 27 item 2 | `components.md` C-15 · `component-methods.md` §1.1, §1.2, §9, §14 |
| **The guard** | **U-3's**, consumed here. The letter's own contribution is the **entitlement rule**, which is an unresolved approved-source contradiction — Open Item 27 item 1. A request the caller may not see answers **404**, the same `NotFoundError` as "does not exist" and as "not approved" | SECURITY-08 · SRS §2.1, §2.3 · `component-methods.md` §3, §9 · `nfr-requirements.md` §5.1, §5.2 |
| **How the bilingual obligation is met** | **By the template set, not by a translation step.** The two locales are `en` and `bn`, chosen through `LetterOptions: { locale: 'en' \| 'bn' }` passed as a query parameter. **This is what makes the Bangla text a first-class rendering input rather than a post-processing concern** | NFR-14 · SRS §3.6 · D-P1-14 · `tech-stack-decisions.md` §3 · `component-methods.md` §9, §14 |
| **Where the template set lives** | **In the `LeaveTemplate` row's `body` column**, reached through U-1's `LeaveTemplateRepository`. `leave_type_id` is nullable and **null means the generic template for that locale**; `(locale, leave_type_id)` is unique. **The template files' own layout is an open parameter** | SRS §3.6 · `domain-entities.md` §6, §7 · `nfr-design/logical-components.md` §4 |
| **The dependency direction** | **One way.** The letter path depends on U-4's request record; **U-4 never calls the letter path**, and no accessor on U-4's paths calls `LettersService.getLetter` | `unit-of-work.md` §6.3.7 row 12 · `execution-plan.md` §Multi-Module Coordination · D-P1-15 |
| **What does not exist** | **No message bus, no event stream, no webhook and no server-initiated push.** The API never calls `web/` | `component-dependency.md` §6.1, §10, §11 |
| **How the stack is exercised in CI** | **GitHub Actions, validation only** — install → lint → tests → build, **plus the Playwright `e2e/` suite**, with the workflow providing the required test database and application environment. **No deployment, no deployment credentials** | D-P1-28 · D-P1-30 · SRS §7.1 · `aidlc-state.md` Open Item 10 |

---

## 3. What this unit adds to the topology

**One thing, and it is not infrastructure: an in-process library call inside the `api` container.**

| Added | What it is | Source |
|---|---|---|
| **The in-process renderer** | `LetterRenderer.render(body, locale)` — C-13's rendering call, running inside `api`. It turns a body into bytes and **holds nothing between calls** | `component-methods.md` §14 · `tech-stack-decisions.md` §2 · `nfr-design/logical-components.md` §1 |
| **One route on the existing `api` port** | `GET /api/leave-requests/:id/letter?locale=en\|bn` — served by the `api` container's existing HTTP surface. **No new port and no new listener** | SRS §2.3 · `services.md` §6.3 · `unit-of-work.md` §3.7 |
| **One non-JSON response body** | `LetterPdf: { bytes: Uint8Array, contentType: 'application/pdf', locale }` — **the only non-JSON body in the system**, travelling over the connection that already exists | `component-methods.md` §9, §14 · SRS §2.3 · `unit-of-work.md` §6.3.7 row 11 |
| **One dependency on the approved design** | The **rendering library** — the project's one third-party dependency the approved design names, and the dependency SECURITY-10's supply-chain obligation makes concrete. **No approved source names it** | `nfr-requirements.md` §6 · `tech-stack-decisions.md` §1, §2 · SECURITY-10 · `aidlc-state.md` Open Item 29 |
| **Four template rows in the seed data** | The template set for `en` and `bn`, loaded by **U-1's** migration runner — not by this unit | SRS §3.6 · NFR-03 · `u-1-…-nfr-design/logical-components.md` §1 |

**Nothing else is added.** The unit introduces no container, no process, no worker, no port, no network, no volume, no store, no queue, no cache, no probe, no sink and no transport.

---

## 4. What this unit does not add

| Not added | Why | Source |
|---|---|---|
| **A fourth container** | D-P1-31 fixes `web`, `api` and PostgreSQL. **The renderer runs inside `api`**, so the three-container shape is intact | D-P1-31 · `component-dependency.md` §9, §11 constraint 9 |
| **A separate renderer process, service or network hop** | Rendering is **in-process**: no network hop, no separate renderer process, no outbound call. **The API never calls an external rendering service** | `component-dependency.md` §6.4, §8 rule 8, §9 · `tech-stack-decisions.md` §2 |
| **A letter store, document store or object storage** | **No PDF is stored** (D-P1-15), and SRS §3.7 excludes the attachment or document store explicitly. The letter exists only as the response body of the request that asked for it | D-P1-15 · SRS §3.6, §3.7, §4 REL-9 |
| **A queue, message broker, batch or background worker** | No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. **The letter is rendered per request, returned and discarded** | D-P1-15 · SRS §2.1–§2.5 · `tech-stack-decisions.md` §2 |
| **A cache** | No approved source specifies a cache at any layer — **no template cache, no rendered-document cache, no HTTP cache directive**. Rendering is stateless | D-P1-15 · `component-methods.md` §14 · `nfr-requirements.md` §2, §3 |
| **A circuit breaker** | The renderer is **in-process**, so a circuit breaker has nothing to open against. RESILIENCY-10's clause is a SHOULD *"or documented as not applicable"* | RESILIENCY-10 · `tech-stack-decisions.md` §2 · `component-dependency.md` §11 |
| **A bulkhead** | The connection pool is U-1's and is the only pool in the system; its size is an open parameter. **No render-worker pool or per-render isolation is specified** | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| **A session store, token denylist or refresh-token mechanism** | No approved source specifies one, and the unit holds no session state | SRS §2.2 notes · `services.md` §5.4 |
| **A connection pool** | U-1's. This unit reaches the database only through U-1's repositories | `u-1-…-nfr-design/logical-components.md` §1 |
| **A migration runner** | U-1's. The unit owns no migration and seeds nothing | NFR-03 · `u-1-…-nfr-design/logical-components.md` §1 |
| **A health probe** | RESILIENCY-06's shallow and deep probes are U-1's. The renderer is in-process and exposes no probe of its own | RESILIENCY-06 · `nfr-design/logical-components.md` §3 |
| **A log sink** | SECURITY-03's centralized log service and SECURITY-14's retention are U-1's. **No log line is invented at this unit** | SECURITY-03, SECURITY-14 · NFR-09 |
| **A backup component** | RESILIENCY-12 binds at U-1's store. **There is nothing here to back up** | RESILIENCY-12 · D-P1-15 |
| **A secrets manager** | The unit handles no credential; the discipline binds at U-1 and U-3. **No secrets-manager product is named by any approved source** | SECURITY-12 · D-P1-19 |
| **An observability stack** | RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at U-1 | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 |
| **A load balancer, API gateway or CDN** | **SECURITY-02 is N/A project-wide** — no load balancer, API gateway or CDN exists in this project | SECURITY-02 · `aidlc-state.md` SECURITY-02 |
| **A published port** | The only published ports are `web`'s and `api`'s, and the database is never open to `0.0.0.0/0` | SECURITY-07 · `component-dependency.md` §10, §11 constraint 5 |
| **A cloud provider, region or zone** | No approved source names AWS, Azure or GCP, and **RESILIENCY-08 is N/A project-wide** | D-P1-31 · D-P1-32 · RESILIENCY-08 |
| **Auto-scaling, HA, multi-region or failover** | D-P1-26 records no HA, multi-region or automated failover; D-P1-31 records one instance of each service with no cluster | D-P1-26 · D-P1-31 · RESILIENCY-09 |
| **A fixture store** | No approved source names one | `nfr-design/logical-components.md` §3 |
| **A new transport, certificate or TLS termination point** | The letter's bytes travel over the connection that already exists between `web/` and `api`. There is no load balancer and no gateway to terminate TLS at | `component-dependency.md` §6.1, §6.4 · SECURITY-01, SECURITY-02 |
| **A transaction boundary** | The unit owns **none**. Letter generation is read-only, and no PDF is stored | `unit-of-work.md` §6.3.7 row 10 · `services.md` §5.4 · D-P1-15 |
| **A deployment step or deployment credential** | The pipeline is **validation only** — install → lint → tests → build, plus the Playwright suite. **No automatic production deployment, no deployment credentials, no production infrastructure** | D-P1-28 · D-P1-30 · D-P1-25 |

---

## 5. What this document does not decide

| Not decided | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined — no response-time, page-load, throughput, concurrent-user or latency target |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **A cloud provider, region or service** | No approved source names AWS, Azure or GCP; RESILIENCY-08 is N/A project-wide (D-P1-32) |
| **A fourth container, a separate renderer process or a network hop** | D-P1-31 fixes three containers, and the renderer is in-process |
| **A PDF rendering library** | The in-process topology is fixed; **no approved source names the library** |
| **A Bangla font, glyph source or font file** | No approved source names one. The bilingual obligation is met by the template set, and the library must support Bangla script rendering — the library is not named |
| **The template files' own layout** | No approved source names it; the template set — not a translation step — is what is fixed |
| **The default locale when the query parameter is absent** | No approved value |
| **Whether `findForType` / `findGeneric` filter on `is_active`** | SRS §3.6 states the chosen template is active, but no approved source states whether the accessor applies that filter or the caller does |
| **An escaping rule for a field value containing placeholder syntax** | No approved source states one |
| **Whether a manager may fetch a letter for a request in their team** | A genuine contradiction between approved documents — Open Item 27 item 1; **the user's call** |
| **What `DomainError` maps to on the letter path** | `component-methods.md` §1.2's typed-error table does not list it — Open Item 27 item 2 |
| **Which reads supply the employee name and the leave type name** | `services.md` §4.7's approved `Reads` row names no `UserRepository` or `LeaveTypeRepository` read, and two of the seven fields require them — Open Item 27 item 3 |
| **Whether `getLetter` calls C-9** | `unit-of-work.md` §3.7 cites C-9 as the reason U-7 depends on U-2, but `services.md` §4.7's `Calls` row lists no C-9 method — Open Item 27 item 4 |
| **The network's name, a subnet, a published port number or a CORS origin value** | No approved source fixes any of them |
| **A base image, a runtime version or an image tag** | SECURITY-09 and SECURITY-10 require the discipline; no approved source names a value |
| **A CPU or memory limit, a render budget, a worker count or a render timeout** | RESILIENCY-09 requires container resource limits; no approved source fixes a value, and the library is not named |
| **A generation rate, concurrency ceiling or document-size limit** | No approved source defines one |
| **A retry, backoff or reconnection policy** | D-P1-34 fixes the scenarios, not the mechanism |
| **The dependency vulnerability scanner and the SBOM tool** | SECURITY-10 requires both; no approved source names either |
| **An observability platform, dashboard tool, alarm channel or log destination** | No approved source names one; the obligations are U-1's |
| **The health-endpoint path** | RESILIENCY-06 requires the endpoint; no approved source fixes the path |
| **The index strategy** | Carried from U-6 — no approved source names an index |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; no approved decision fixes the path |
| **The test-runner choice** | Construction-stage implementation detail |
| **A queue, a cache, a circuit breaker, a bulkhead, a document store, a session store or a fixture store** | No approved source specifies any of them; no PDF is stored (D-P1-15) |
| **Production readiness** | Not claimed — completion is an acceptance state, not an operational state (D-P1-25) |
| **Change management** | Exempt — N/A; no CAB, no change gate (D-P1-27) |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This document maps the unit to the topology, never new rules |

---

**End of `deployment-architecture.md` for U-7.**
