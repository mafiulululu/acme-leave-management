# Logical Components — U-7 Letters

**Stage:** Construction — NFR Design
**Unit:** U-7 Letters
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-7-letters-nfr-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-7-letters/nfr-design/nfr-design-patterns.md`

> This document records **the logical components this unit's approved design already names** and their integration patterns. It creates no requirement, no decision and no target. Where the workflow's examples — queues, caches, circuit breakers — have no approved source at this unit, that is stated with its reason rather than filled.

---

## 1. The components this unit's approved design names

**One — and it is an in-process integration rather than infrastructure.**

| # | Component | What it is | What is fixed | What is open |
|---|-----------|-----------|---------------|--------------|
| 1 | **The in-process renderer** | **C-13** Letter Rendering — `LetterRenderer.render(body, locale)`, which turns a body into bytes and **holds nothing between calls**. It runs **inside the `api/` container**: no network hop, no separate renderer process and **no fourth container**, so D-P1-31's three-container shape is intact | **The topology is in-process and stateless.** The response shape is `LetterPdf: { bytes: Uint8Array, contentType: 'application/pdf', locale }` — **the only non-JSON body in the system**. **No PDF is stored** (D-P1-15): the letter is rendered per request, returned and discarded | **The rendering library itself** — no approved source names it. **The template files' own layout** — no approved source names it. **The default locale when the query parameter is absent** — no approved value |

**No other logical component is named at this unit.** No queue, no cache, no document store, no probe, no sink. The connection pool, migration runner, health probe and log sink are all **U-1's**.

**Sources.** `tech-stack-decisions.md` §2, §3 · `components.md` C-8, C-13 · `component-methods.md` §14 · `services.md` §4.7, §6.3 · D-P1-15, D-P1-31 · `component-dependency.md` §9 · `nfr-requirements.md` §2, §3, §6, §10 · `u-1-…-nfr-design/logical-components.md` §1.

---

## 2. How they connect

**In-process and synchronous, with one network hop to the store — and the renderer is not a hop at all.**

```
  api  container
  ┌────────────────────────────────────────────────────────────────┐
  │                                                                │
  │   request ──▶  U-3's role guard  ──▶  S-7  LettersService      │
  │                                          │                     │
  │                                          ▼                     │
  │                              entitlement (Open Item 27 item 1) │
  │                                          │                     │
  │                                          ▼                     │
  │                    U-1 repositories  ·  U-2 rules              │
  │                                          │                     │
  │                                          ▼                     │
  │                    LetterRules.defineFields  ──▶  DomainError  │
  │                    LetterRules.substitute    ──▶  DomainError  │
  │                                          │                     │
  │                                          ▼                     │
  │   ┌──────────────────────────────────────────────────────┐     │
  │   │  C-13  LetterRenderer.render(body, locale)            │     │
  │   │  in-process · stateless · no network hop             │     │
  │   │  no fourth container                                 │     │
  │   └──────────────────────┬───────────────────────────────┘     │
  │                          ▼                                     │
  │        LetterPdf { bytes, 'application/pdf', locale }          │
  │        the only non-JSON body in the system                    │
  │                                                                │
  │   every failure ──▶  C-15  ──▶  the response                   │
  │                                                                │
  │   ✗  no PDF is stored · no letter store · no batch · no queue  │
  └───────────────────────────────┬────────────────────────────────┘
                                  │  Compose network, by service name
                                  ▼
                           ┌──────────────┐
                           │  PostgreSQL  │  never open to 0.0.0.0/0
                           └──────────────┘
```

| Integration fact | Position | Source |
|---|---|---|
| **Where the renderer runs** | **Inside the `api/` container — in-process.** No network hop, no separate renderer process, no fourth container, so D-P1-31's three-container shape is intact | D-P1-31 · `component-dependency.md` §9 · `component-methods.md` §14 · `tech-stack-decisions.md` §2 · `nfr-requirements.md` §6 |
| **Where the services reach** | S-7 calls **U-1's repositories** and **U-2's rules** directly. **Two reads the approved `Reads` row does not name are recorded as a gap, not invented** — Open Item 27 item 3 | `component-dependency.md` §6.1, §10, §11 · `services.md` §4.7 · `nfr-requirements.md` §8.1 |
| **What wraps the work** | **Nothing — the unit owns no transaction.** Rendering is stateless: a body in, bytes out, nothing held between calls | `unit-of-work.md` §6.3.7 · `component-methods.md` §14 · `services.md` §4.7 |
| **Where the document goes** | **Into the response body and nowhere else.** The letter is rendered per request, returned and discarded — **no PDF is stored** (D-P1-15), and SRS §3.7 excludes the attachment or document store explicitly | D-P1-15 · SRS §3.6, §3.7, §4 REL-9 · `tech-stack-decisions.md` §2 · `nfr-requirements.md` §2 |
| **Where a failure becomes a response** | **C-15 — one place**, in U-1. **No letter-path method chooses a status code.** `DomainError`'s mapping is unresolved — Open Item 27 item 2 | `components.md` C-15 · `component-methods.md` §1.1, §1.2, §9, §14 · `nfr-requirements.md` §4, §7 |
| **The guard** | **U-3's**, consumed here. The letter's own contribution is the **entitlement rule**, which is an unresolved approved-source contradiction — Open Item 27 item 1. A request the caller may not see answers **404**, the same `NotFoundError` as "does not exist" and as "not approved" | SECURITY-08 · SRS §2.1, §2.3 · `component-methods.md` §3, §9 · `nfr-requirements.md` §5.1, §5.2 |
| **How the bilingual obligation is met** | **By the template set, not by a translation step.** The two locales are `en` and `bn`, chosen through `LetterOptions: { locale: 'en' \| 'bn' }` passed as a query parameter. **This is what makes the Bangla text a first-class rendering input rather than a post-processing concern**, and what makes PBT-02's round trip meaningful | NFR-14 · SRS §3.6 · D-P1-14 · `tech-stack-decisions.md` §3 · `component-methods.md` §9, §14 · `services.md` §6.3 · `nfr-requirements.md` §9 |
| **What the unit contributes to the contract** | It adds its own endpoint contract to the shared OpenAPI document authored by U-3 under D-UG-01 — for `GET /api/leave-requests/:id/letter`, including the `locale` query parameter and the `application/pdf` response. **The file path is not fixed by any approved decision** | D-UG-01 · NFR-01 · `unit-of-work-dependency.md` §3.3 · `services.md` §6.3 · `nfr-requirements.md` §8 |
| **What does not exist** | **No message bus, no event stream, no webhook and no server-initiated push.** The API never calls `web/` | `component-dependency.md` §6.1, §10, §11 |
| **What the unit cannot do** | **It cannot write.** The unit is read-only, stores no document and has no code path that writes `used_days` | D-P1-15 · `unit-of-work.md` §6.3.7 · `services.md` §4.7 |

---

## 3. The components this stage does not introduce

**Each row states what the workflow's category asks about, and why this unit has none.**

| Component | Introduced? | Why |
|---|---|---|
| **Queue / message broker / background worker** | **No** | No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. **The letter is rendered per request, returned and discarded** — there is no letter store, no batch and no queue | D-P1-15 · SRS §2.1–§2.5 · `tech-stack-decisions.md` §2 · `nfr-requirements.md` §2 |
| **Cache** | **No** | No approved source specifies a cache at any layer — **no template cache, no rendered-document cache, no letter store**. Rendering is stateless and holds nothing between calls | D-P1-15 · `component-methods.md` §14 · `nfr-requirements.md` §2, §3 |
| **Document store** | **No — and the absence is a recorded decision** | **No PDF is stored** (D-P1-15), and SRS §3.7 excludes the attachment or document store explicitly. The letter exists only as the response body of the request that asked for it | D-P1-15 · SRS §3.6, §3.7, §4 REL-9 · `tech-stack-decisions.md` §2 · `nfr-requirements.md` §2, §11.2 |
| **Circuit breaker** | **No — not as a component** | The renderer is **in-process**, so a circuit breaker has nothing to open against; the unit's only network dependency is PostgreSQL, reached through U-1. RESILIENCY-10's clause is a SHOULD for critical external dependencies *"or documented as not applicable"* | RESILIENCY-10 · `tech-stack-decisions.md` §2 · `component-dependency.md` §11 · D-P1-31 |
| **Bulkhead** | **No — not as a separate component** | The connection pool is U-1's and is the only pool in the system; its size is an open parameter. **No render-worker pool or per-render isolation is specified** | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| **Connection pool** | **No** | U-1's. This unit reaches the database only through U-1's repositories | `u-1-…-nfr-design/logical-components.md` §1 |
| **Health probe** | **No** | RESILIENCY-06's shallow and deep probes are U-1's. The renderer is in-process and exposes no probe of its own | RESILIENCY-06 · `tech-stack-decisions.md` §2 · `u-1-…-nfr-requirements.md` §4, §10 |
| **Log sink** | **No** | SECURITY-03's centralized log service and SECURITY-14's append-only retention are U-1's. **No log line is invented at this unit**, and the letter's personal data is never written to one | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-requirements.md` §11.1 |
| **Session store / token denylist / refresh-token mechanism** | **No** | No approved source specifies one, and the unit holds no session state | SRS §2.2 notes · `services.md` §5.4 · `u-3-…-nfr-requirements.md` §4, §10 |
| **Backup component** | **No — and there is nothing here to back up** | RESILIENCY-12 binds at U-1's store. The unit stores no document and holds no data of its own | RESILIENCY-12 · D-P1-15 · `u-1-…-nfr-requirements.md` §11.2 |
| **Secrets manager** | **Not named, and not applicable** | The unit handles no credential; the discipline binds at U-1 and U-3 | SECURITY-12 · D-P1-19 · `nfr-requirements.md` §11.1 |
| **Observability stack** | **No** | RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at U-1 | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| **Load balancer / API gateway / CDN** | **No — and SECURITY-02 is N/A project-wide** | No load balancer, API gateway or CDN exists in this project | SECURITY-02 · `aidlc-state.md` SECURITY-02 |
| **A fourth container** | **No — and the three-container shape is a recorded decision** | D-P1-31 fixes `api/`, `web/` and PostgreSQL. **The renderer runs inside `api/`**, so no fourth container is introduced | D-P1-31 · `component-dependency.md` §9 · `tech-stack-decisions.md` §2 · `nfr-requirements.md` §6 |

---

## 4. What this document does not decide

| Not decided | Why |
|---|---|
| **Whether a manager may fetch a letter for a request in their team** | A genuine contradiction between approved documents — SRS §2.3, §2.6, SR-19, D-P1-15 and `unit-of-work.md` §6.3.7 row 3 say owner only; `component-methods.md` §9 and `services.md` §6.3 say owner or the manager's team — Open Item 27 item 1; **the user's call** |
| **What `DomainError` maps to on the letter path** | `component-methods.md` §1.2's typed-error table does not list it — Open Item 27 item 2 |
| **Which reads supply the employee name and the leave type name** | `services.md` §4.7's approved `Reads` row names no `UserRepository` or `LeaveTypeRepository` read, and two of the seven fields require them — Open Item 27 item 3 |
| **Whether `getLetter` calls C-9** | `unit-of-work.md` §3.7 cites C-9 as the reason U-7 depends on U-2, but `services.md` §4.7's `Calls` row lists no C-9 method — Open Item 27 item 4 |
| **The rendering library** | The in-process topology is fixed; no approved source names the library |
| **The template files' own layout** | No approved source names it; the template set — not a translation step — is what is fixed |
| **The default locale when the query parameter is absent** | No approved value |
| **Whether `findForType` / `findGeneric` filter on `is_active`** | SRS §3.6 states the chosen template is active, but no approved source states whether the accessor applies that filter or the caller does |
| **An escaping rule for a field value containing placeholder syntax** | No approved source states one |
| **The dependency vulnerability scanner and the SBOM tool** | SECURITY-10 requires both; no approved source names either |
| **The index strategy** | Carried from U-6 — no approved source names an index |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; no approved decision fixes the path |
| **A queue, a cache, a circuit breaker, a bulkhead, a document store or a session store** | No approved source specifies any of them; no PDF is stored (D-P1-15) |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one; the obligations are U-1's |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage names components and integration patterns, never new rules |

---

**End of `logical-components.md` for U-7.**
