# Infrastructure Design — U-7 Letters

**Stage:** Construction — Infrastructure Design
**Unit:** U-7 Letters
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-7-letters-infrastructure-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-7-letters/infrastructure-design/deployment-architecture.md`
**Owns:** **C-8** Letters · **C-13** Letter Rendering *(domain rule + integration)* — **wholly, and not split**
**Services:** **S-7** `LettersService` — `getLetter`, one endpoint
**Transactions:** *(none)* — the unit owns no transaction; rendering is stateless and read-only, and no PDF is stored (D-P1-15)
**Depends on:** U-1, U-2, U-3, **U-4**

> This document **maps the approved logical components to infrastructure**. It creates **no requirement, no decision and no target**. Every position below is read from an approved artefact, a closed decision or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.

---

## 1. What this document is

NFR Design named **one** logical component at this unit — **the in-process renderer** — and Infrastructure Design gives it its place in the topology. **That place is already fixed by the approved design**: the renderer runs **inside the `api` container**, with no network hop, no separate renderer process and no fourth container.

| | |
|---|---|
| **The infrastructure weight this unit carries** | **Almost none of its own, and that is the finding.** The unit adds no container, no process, no port, no store, no queue and no probe. Its entire infrastructure footprint is **the `api` container's existing process**, plus the one third-party dependency the approved design names and no approved source specifies — **the rendering library** |
| **The one logical component it maps** | **The in-process renderer** — `LetterRenderer.render(body, locale)`, which turns a body into bytes and **holds nothing between calls** (`u-7-…-nfr-design/logical-components.md` §1) |
| **The response shape it produces** | `LetterPdf: { bytes: Uint8Array, contentType: 'application/pdf', locale }` — **the only non-JSON body in the system** (`component-methods.md` §9, §14 · SRS §2.3 · `unit-of-work.md` §6.3.7 row 11) |
| **The two locales** | `en` and `bn`, chosen through `LetterOptions: { locale: 'en' \| 'bn' }` **passed as a query parameter**. The bilingual obligation is met by **the template set, not by a translation step** (NFR-14 · SRS §3.6 · D-P1-14 · `tech-stack-decisions.md` §3) |
| **Gate F baseline** | 9 stories · 36 acceptance criteria · 36 numbered checkpoints (`unit-of-work-story-map.md` §2, U-7) |
| **Unit boundary conditions** | 13 — `unit-of-work.md` §6.3.7 |
| **Carries** | **Four contradictions between approved documents**, recorded and **not resolved** — Open Item 27 items 1, 2, 3 and 4 |
| **The governing workflow** | `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/infrastructure-design.md`. Its seven categories are the section order below |

**The eight resiliency decision points are closed.** `requirement-verification-questions.md` records *"all eight resiliency decision points are closed."* Q26–Q33 became **D-P1-26 … D-P1-34**. **This stage references them. It does not re-ask them.**

---

## 2. Deployment Environment

| Aspect | Position | Source |
|---|---|---|
| **Deployment target** | **Docker Compose, for the local demo environment only.** The frontend, backend API and PostgreSQL each run in a **separate container** | D-P1-31 · D-P1-01 · SRS §1.1, §7.1 |
| **Cloud provider** | **None, and none may be selected.** No approved source names AWS, Azure or GCP. The environment is a **developer machine running Compose** | D-P1-31 · D-P1-32 · RESILIENCY-08 |
| **Environments** | **One** — the local demo environment. No staging, production or preview environment is named by any approved source | D-P1-31 · D-P1-28 · D-P1-25 |
| **Regional / multi-zone topology** | **N/A project-wide.** RESILIENCY-08 is N/A — no cloud region, cluster or production environment exists | RESILIENCY-08 · D-P1-32 |
| **Where this unit deploys** | **Inside the `api` container.** `domain/letter-rules.ts` sits inside `api/`, not beside it. The unit adds **no Dockerfile, no compose service and no environment of its own** | `unit-of-work.md` §5.3, §5.5 · `component-dependency.md` §2, §11 constraint 9 |
| **Start command** | **`docker compose up`**, and the Dockerfile and compose file must build. One command starts the whole stack; this unit contributes nothing to it | NFR-04 · SRS §7.1 · mentor Build line 4 |
| **Configuration discipline** | **`.env.example` is committed with every setting; `.env`, a password, a key or a token are never committed.** **No approved source states that this unit reads an environment variable, a secret or a configuration value**, and none is invented | NFR-05 · D-P1-19 · SECURITY-12 · SRS §1.4, §7.1 |

**The unit's deployment environment is the `api` container's own, and nothing else.**

---

## 3. Compute Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Containers added** | **None — and no fourth container may be introduced.** `web`, `api` and PostgreSQL are the three, and `e2e/` is **not** a container | D-P1-31 · `component-dependency.md` §10, §11 constraint 9 |
| **Where the renderer runs** | **In-process, inside the `api` container.** No network hop, no separate renderer process, no fourth container. D-P1-31's three-container shape is intact | D-P1-31 · `component-dependency.md` §9 · `component-methods.md` §14 · `tech-stack-decisions.md` §2 · `unit-of-work.md` §6.3.7 row 9 |
| **Processes, workers or threads added** | **None.** No approved source specifies a worker, a thread pool, a render-worker pool or a background process anywhere in the system | SRS §2.1–§2.5 · `nfr-design/logical-components.md` §3 · `nfr-design-patterns.md` §4 |
| **Instances** | **One of each service.** No replica count and no horizontal scale-out | D-P1-31 · RESILIENCY-09 |
| **Auto-scaling** | **None, and its absence is a recorded position, not a gap.** RESILIENCY-09 is **Guidance**: *"No auto-scaling is configured, because there is no cluster and one instance of each service."* The practical expression is **container resource limits and documented upstream limits** | RESILIENCY-09 · D-P1-31 · `aidlc-state.md` RESILIENCY-09 |
| **Resource limits** | **The obligation is fixed; the values are not.** No approved source fixes a CPU or memory ceiling, and **no per-unit limit exists** — a unit is an ownership boundary, not a runtime boundary. The container limits are a **project-level open parameter** | RESILIENCY-09 · `unit-of-work.md` §5.5 · `component-dependency.md` §2 |
| **Sizing or capacity target** | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. **No generation rate, concurrency ceiling or document-size limit is defined either.** ~120 employees and 8 managers is a scope statement, not a capacity target | D-P1-23 · `nfr-requirements.md` §2 · `aidlc-state.md` Open Item 8 |
| **The renderer's own compute shape** | **Not stated, and not invented.** The topology is fixed; **no approved source names a PDF rendering library**, so no render budget, memory ceiling, worker count or render timeout can be stated. **This is a topology fact, not a target** | `tech-stack-decisions.md` §2 · `component-methods.md` §14 · `nfr-requirements.md` §3, §6, §10 |
| **Base image and runtime version** | **The obligation is fixed; the tag is not.** SECURITY-09 requires current, supported runtime and framework versions; SECURITY-10 requires pinned tool versions and verified base images, with **no `latest` tags**. **No approved source names a base image or a version** — an **open parameter** | SECURITY-09, SECURITY-10 · SRS §7.1 |
| **Container registry** | **None.** D-P1-31 places container registries out of scope; images are built locally by Compose | D-P1-31 |
| **Test runtime** | **A test runner, and nothing else.** The `domain/` unit tests run **away from the database and the network**. The runner choice — Jest or Vitest — is a Construction-stage implementation detail; the PBT framework is `fast-check`, **referenced and not re-decided** | NFR-15 · `component-dependency.md` §11 constraint 7 · `tech-stack-decisions.md` §5 |

---

## 4. Storage Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Does the unit persist anything?** | **No.** The letter is rendered **per request, returned and discarded**. **No PDF is stored** (D-P1-15) | D-P1-15 · `services.md` §4.7, §5.4 · `nfr-requirements.md` §2 |
| **Letter store / document store / object storage** | **ABSENT — and the absence is a recorded decision.** SRS §3.7 excludes the attachment or document store explicitly. The letter exists only as the response body of the request that asked for it. No bucket, blob, volume, filesystem path or letter table is named by any approved source | D-P1-15 · SRS §3.6, §3.7, §4 REL-9 · `nfr-design/logical-components.md` §3 |
| **Database reach** | **Read-only, through U-1's repositories** — `LeaveRequestRepository.findById`, `LeaveBalanceRepository.find`, `LeaveTemplateRepository.findForType`, `LeaveTemplateRepository.findGeneric`. **The `api` container is the only one that opens a database connection.** The unit has no code path that writes `used_days` | `services.md` §4.7 · `component-dependency.md` §11 constraint 4 · `unit-of-work.md` §6.3.7 row 10 |
| **Schema, table or migration owned** | **None.** The migration runner is **U-1's**. The unit reads the `LeaveTemplate` row through U-1's `LeaveTemplateRepository` and owns no migration. **No approved source assigns a schema-owning unit to that table**, and none is invented | NFR-03 · `u-1-…-nfr-design/logical-components.md` §1 · SRS §3.6 · `domain-entities.md` §6, §7 |
| **The template set's own storage** | **Carried in the `LeaveTemplate` row's `body` column, not as a file.** `LeaveTemplate` carries `locale`, a nullable `leave_type_id` (null means the generic template), `body` and `is_active`. **The template files' own layout is an open parameter — no approved source names it** | SRS §3.6 · `domain-entities.md` §6 · `nfr-design/logical-components.md` §4 |
| **Seed data** | **U-1's migration runner loads it.** The unit neither seeds nor loads a template | NFR-03 · `u-1-…-nfr-design/logical-components.md` §1 |
| **Volume, backup and restore** | **Not relevant — there is nothing here to back up.** RESILIENCY-12 and RESILIENCY-13 bind at U-1's store. The unit stores no document and holds no data of its own | RESILIENCY-12, RESILIENCY-13 · D-P1-15 · `nfr-design/logical-components.md` §3 |
| **Encryption at rest and in transit** | **The obligations bind at the store, which is U-1's.** SECURITY-01 requires storage encryption and **TLS 1.2+ for all data movement in and out of the store**. The letter's bytes travel in the response body over the connection that already exists between `web/` and `api`; **no new transport or certificate is introduced here** | SECURITY-01 · SRS §1.4 · `component-dependency.md` §6.1 |
| **Cache** | **ABSENT.** No approved source specifies a cache at any layer — **no template cache, no rendered-document cache, no HTTP cache directive**. Rendering is stateless and holds nothing between calls | `nfr-design/logical-components.md` §3 · `nfr-design-patterns.md` §4 · `nfr-requirements.md` §3 |
| **Fixture store** | **ABSENT.** No approved source names one. The unit holds no test fixture of its own in infrastructure | `nfr-design/logical-components.md` §3 · `nfr-requirements.md` §2 |
| **Growth surface** | **None.** No PDF is stored, the template holds only placeholders, and SRS §3.7 excludes the attachment or document store explicitly | D-P1-15 · SRS §3.6, §3.7 · `nfr-requirements.md` §2 |

---

## 5. Messaging Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Queue / message broker / event bus** | **ABSENT.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system, and this unit has nothing to enqueue. The system is **synchronous request-response end to end** | SRS §2.1–§2.5 · `component-dependency.md` §6.1, §10, §11 · `nfr-design/logical-components.md` §3 |
| **Event stream, webhook or server-initiated push** | **ABSENT.** The API never calls `web/`. There is no callback, no webhook and no push | `component-dependency.md` §6.1, §10, §11 · `nfr-design-patterns.md` §2 |
| **Background worker, batch or scheduled job** | **ABSENT.** The letter is rendered **per request** — no letter store, no batch and no queue. No cron, scheduler or worker process is specified | D-P1-15 · SRS §3.7 · `tech-stack-decisions.md` §2 · `nfr-requirements.md` §2 |
| **Dead-letter queue or retry queue** | **ABSENT — there is no queue to dead-letter into.** **No render retry is specified** by any approved source; D-P1-34 fixes the **scenarios**, not the mechanism | D-P1-34 · RESILIENCY-10 · `nfr-design-patterns.md` §2 |
| **Notification or email delivery** | **ABSENT.** The notification or email table is **not modelled** at all, and the letter's delivery is the HTTP response body and nothing else | SRS §3.7 · `component-dependency.md` §6.4, §7.5 |
| **The letter's delivery mechanism** | **The response body.** The bytes are returned and discarded. There is no asynchronous delivery path | D-P1-15 · `component-methods.md` §9, §14 |

---

## 6. Networking Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Network topology** | **One Docker Compose network.** The `api` container reaches PostgreSQL **by service name**; `web` reaches `api` the same way. **No approved source names the network or fixes a subnet** | SRS §1.1 · D-P1-31 · `component-dependency.md` §10 |
| **Does the renderer open a connection?** | **No — and that is the unit's defining topology fact.** The renderer is **in-process**: no network hop, no separate renderer process and **no outbound call**. The unit's only network dependency is PostgreSQL, reached through U-1's repositories | `component-dependency.md` §6.4, §9, §11 · `tech-stack-decisions.md` §2 · `unit-of-work.md` §6.3.7 row 9 |
| **Ports published by this unit** | **None.** The only published ports are `web`'s and `api`'s | SECURITY-07 · `component-dependency.md` §10 |
| **PostgreSQL exposure** | **Never published to `0.0.0.0/0`.** Published only if the local demo needs it. SECURITY-07 requires deny-by-default and forbids an inbound `0.0.0.0/0` rule except for public-facing load balancers on 80/443 — and **no load balancer exists**, so that exception has no surface | SECURITY-07 · SRS §1.1 · `component-dependency.md` §10, §11 constraint 5 |
| **Load balancer / API gateway / CDN** | **ABSENT — and SECURITY-02 is N/A project-wide.** No load balancer, API gateway or CDN exists in this project | SECURITY-02 · `aidlc-state.md` SECURITY-02 |
| **Firewall, security group or network ACL** | **None exists, and none is invented.** SECURITY-07's verification items are cloud constructs, and there is no cloud. The equivalent posture is the Compose port-exposure discipline above | SECURITY-07 · D-P1-31, D-P1-32 |
| **TLS termination** | **No termination point exists.** There is no load balancer and no gateway to terminate TLS at. SECURITY-01's TLS obligation applies to the **database connection**; the browser-to-`web` transport is a **deployment value with no approved value** | SECURITY-01 · SECURITY-02 · SRS §1.4 |
| **CORS** | **Closed — the web container's origin only, never `SameSite=None`, never `*` on an authenticated endpoint.** The policy is fixed; **the literal origin is a deployment value with no approved value** | SECURITY-08 · `component-dependency.md` §11 constraint 6 · `aidlc-state.md` Open Item 29 |
| **Database credential in `web/`** | **None.** The `web` container holds no connection string, driver or credential, so there are none to leak | SECURITY-07 · `component-dependency.md` §11 constraints 3, 4 |
| **Network-edge rate limiting** | **No edge exists.** The rate limit is **application-level, on the sign-in endpoint**, and is U-3's. **No approved source fixes a rate, a window or a threshold** | SECURITY-11 · SRS §2.1 |
| **The non-JSON body** | **No network change.** `LetterPdf` is returned over the connection that already exists. **No new route, port, intermediary, protocol or content negotiation is introduced.** It is the only non-JSON body in the system — a contract fact, not a network fact | `component-methods.md` §9, §14 · SRS §2.3 · `unit-of-work.md` §6.3.7 row 11 |
| **Timeout, retry or response-size limit on the letter path** | **No approved source states one, and none is invented.** The render is in-process, so **no network timeout applies to it**; RESILIENCY-10's explicit-timeout obligation binds at U-1's pool, where the pool size, statement timeout and connection ceiling are open. **No document-size limit is defined** | RESILIENCY-10 · `nfr-design-patterns.md` §2 · `nfr-requirements.md` §2, §3 |

---

## 7. Monitoring Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Logging** | **Not this unit's — the sink is U-1's.** SECURITY-03's centralized log service and SECURITY-14's append-only or tamper-evident retention are U-1's boundary. **No log line is invented at this unit**, and the letter's personal data is never written to one | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-design/logical-components.md` §3 |
| **Metrics** | **No unit-specific surface.** RESILIENCY-05's metrics, structured logs and dashboard definition are **project-level**, allocated at U-1 | RESILIENCY-05 · `nfr-requirements.md` §11.1, §11.2 |
| **Distributed tracing** | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded **N/A — the architecture is not multi-service**. The correlation ID is the substitute, and it is a log field, not a trace | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| **Health probes** | **Not this unit's.** RESILIENCY-06's shallow and deep probes bind at U-1. The renderer is in-process and exposes no probe of its own, and **no health-endpoint path is fixed by any approved source** | RESILIENCY-06 · `nfr-design/logical-components.md` §3 |
| **Alarms** | **No unit-specific surface.** RESILIENCY-07 is **Applicable at project level** — alarms for database backup failure and error-rate degradation. **No alarm channel or threshold is fixed by any approved source** | RESILIENCY-07 · `aidlc-state.md` RESILIENCY-07 |
| **Observability platform** | **The obligation is fixed; the platform is not.** **No approved source names an observability platform, a dashboard tool or a metric**, and none is invented | RESILIENCY-05 · `nfr-design/logical-components.md` §3, §4 |
| **Resiliency assessment tool** | **Not configured, and recorded as a future improvement** — RESILIENCY-07's verification allows *"configured **or documented as a future improvement**"*. No approved source names one | RESILIENCY-07 · D-P1-31, D-P1-32 |

---

## 8. Shared Infrastructure

| Aspect | Position | Source |
|---|---|---|
| **Does the unit use shared infrastructure?** | **Yes — and it contributes none.** It runs inside the `api` container, compiled into the same image, and reaches the store only through U-1's repositories | D-P1-31 · `component-dependency.md` §2, §10 |
| **The shared-infrastructure artefact** | The topology, the network, the volume, the pipeline and the resource-isolation position are shared by all nine units and are written **once**, in a single `aidlc-docs/construction/shared-infrastructure.md`. **This unit does not generate or duplicate it** | `infrastructure-design.md` Step 6 · D-P1-31 |
| **Multi-tenancy** | **None.** One company — Acme Textiles. No tenant concept, no tenant identifier, no per-tenant isolation | `brd.md` · `prd.md` §3 · SRS §3 |
| **Resource isolation** | **Container boundaries, not per-unit quotas.** A unit is an **ownership boundary, not a runtime boundary** — U-2 and U-7 both live in `api/`'s `domain/`, and U-4…U-7 share the `api` process. **No per-unit resource quota, cgroup or namespace is specified**, and none is invented | `unit-of-work.md` §5.5 · `component-dependency.md` §2 · D-P1-31 |
| **CI/CD pipeline** | **GitHub Actions, validation only** — install → lint → tests → build. It **does** run the Playwright `e2e/` suite, and the workflow provides the required test database and application environment. **No deployment, no deployment credentials, no production infrastructure** | D-P1-28 · D-P1-30 · SRS §7.1 · `aidlc-state.md` Open Item 10 |
| **The pipeline's database service** | A **CI service container**, not a fourth application container; the three-container topology is unchanged | D-P1-30 · D-P1-31 |
| **How the pipeline exercises this unit** | **Twice over** — its unit tests run with **no database and no network**, and the letter path is reachable by the Playwright suite against the running stack | D-P1-28 · D-P1-30 · NFR-15 · `component-dependency.md` §11 constraint 7 |
| **Dependency scanner and SBOM tool** | **The obligation is fixed; the tool is not.** SECURITY-10 requires both, and **no approved source names either**; the SBOM clause's *"for production deployments"* has no production deployment here. **The rendering library is the dependency that makes this concrete at this unit — and the library itself is not named** | SECURITY-10 · NFR-22 · `nfr-requirements.md` §5.5, §10 · `aidlc-state.md` Open Item 28 item 4 |
| **Secrets manager** | **Not named, and not applicable at this unit.** SECURITY-12 requires the discipline; **no secrets-manager product is named by any approved source**, and the unit handles no credential | SECURITY-12 · D-P1-19 · NFR-05 · `nfr-design/logical-components.md` §3 |

---

## 9. The infrastructure this stage does not introduce

**Each row states what the workflow's categories ask about, and why this unit has none.**

| Component | Introduced? | Why |
|---|---|---|
| **A fourth container** | **No — the three-container shape is a recorded decision** | D-P1-31 fixes `web`, `api` and PostgreSQL. **The renderer runs inside `api`**, so no fourth container is introduced. `e2e/` is not a container | D-P1-31 · `component-dependency.md` §9, §10, §11 constraint 9 |
| **A separate renderer process or service** | **No** | Rendering is **in-process**: no network hop, no separate renderer process, no outbound call | `component-dependency.md` §6.4, §9 · `tech-stack-decisions.md` §2 |
| **Letter store / document store / object storage** | **No — and the absence is a recorded decision** | **No PDF is stored** (D-P1-15), and SRS §3.7 excludes the attachment or document store explicitly. The letter exists only as the response body of the request that asked for it | D-P1-15 · SRS §3.6, §3.7, §4 REL-9 |
| **Queue / message broker / background worker** | **No** | No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. **The letter is rendered per request, returned and discarded** — no letter store, no batch, no queue | D-P1-15 · SRS §2.1–§2.5 · `tech-stack-decisions.md` §2 |
| **Cache** | **No** | No approved source specifies a cache at any layer — no template cache, no rendered-document cache, no HTTP cache directive. Rendering is stateless | D-P1-15 · `component-methods.md` §14 · `nfr-requirements.md` §2, §3 |
| **Circuit breaker** | **No — not as a component** | The renderer is **in-process**, so a circuit breaker has nothing to open against; the unit's only network dependency is PostgreSQL, reached through U-1. RESILIENCY-10's clause is a SHOULD *"or documented as not applicable"* | RESILIENCY-10 · `tech-stack-decisions.md` §2 · `component-dependency.md` §11 |
| **Bulkhead** | **No — not as a separate component** | The connection pool is U-1's and is the only pool in the system; its size is an open parameter. **No render-worker pool or per-render isolation is specified** | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| **Session store / token denylist / refresh-token mechanism** | **No** | No approved source specifies one, and the unit holds no session state | SRS §2.2 notes · `services.md` §5.4 |
| **Connection pool** | **No** | U-1's. This unit reaches the database only through U-1's repositories | `u-1-…-nfr-design/logical-components.md` §1 |
| **Migration runner** | **No** | U-1's. The unit owns no migration and seeds nothing | NFR-03 · `u-1-…-nfr-design/logical-components.md` §1 |
| **Health probe** | **No** | RESILIENCY-06's shallow and deep probes are U-1's. The renderer is in-process and exposes no probe of its own | RESILIENCY-06 · `nfr-design/logical-components.md` §3 |
| **Log sink** | **No** | SECURITY-03's centralized log service and SECURITY-14's retention are U-1's. **No log line is invented at this unit** | SECURITY-03, SECURITY-14 · NFR-09 |
| **Backup component** | **No — and there is nothing here to back up** | RESILIENCY-12 binds at U-1's store. The unit stores no document and holds no data of its own | RESILIENCY-12 · D-P1-15 |
| **Secrets manager** | **Not named, and not applicable** | The unit handles no credential; the discipline binds at U-1 and U-3 | SECURITY-12 · D-P1-19 |
| **Observability stack** | **No** | RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at U-1 | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 |
| **Load balancer / API gateway / CDN** | **No — and SECURITY-02 is N/A project-wide** | No load balancer, API gateway or CDN exists in this project | SECURITY-02 · `aidlc-state.md` SECURITY-02 |
| **A published port** | **No** | The only published ports are `web`'s and `api`'s, and the database is never open to `0.0.0.0/0` | SECURITY-07 · `component-dependency.md` §10 |
| **A cloud provider, region or zone** | **No** | No approved source names AWS, Azure or GCP, and RESILIENCY-08 is **N/A project-wide** | D-P1-31 · D-P1-32 · RESILIENCY-08 |
| **Auto-scaling, HA, multi-region or failover** | **No** | D-P1-26 records no HA, multi-region or automated failover; D-P1-31 records one instance of each service with no cluster | D-P1-26 · D-P1-31 · RESILIENCY-09 |
| **A fixture store** | **No** | No approved source names one | `nfr-design/logical-components.md` §3 |
| **A new transport or certificate** | **No** | The letter's bytes travel over the connection that already exists between `web/` and `api` | `component-dependency.md` §6.1, §6.4 |

---

## 10. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined. No response-time, page-load, throughput, concurrent-user or latency target |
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
| **A base image, a runtime version or an image tag** | SECURITY-09 and SECURITY-10 require the discipline; no approved source names a value |
| **A CPU or memory limit, a render budget, a worker count or a render timeout** | RESILIENCY-09 requires container resource limits; no approved source fixes a value, and the library is not named |
| **A generation rate, concurrency ceiling or document-size limit** | No approved source defines one |
| **A network name, a subnet, a published port number or a CORS origin value** | No approved source fixes any of them |
| **The dependency vulnerability scanner and the SBOM tool** | SECURITY-10 requires both; no approved source names either |
| **An observability platform, dashboard tool, alarm channel or log destination** | No approved source names one; the obligations are U-1's |
| **The index strategy** | Carried from U-6 — no approved source names an index |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; no approved decision fixes the path |
| **The test-runner choice** | Construction-stage implementation detail |
| **A queue, a cache, a circuit breaker, a bulkhead, a document store, a session store or a fixture store** | No approved source specifies any of them; no PDF is stored (D-P1-15) |
| **Production readiness** | Not claimed — completion is an acceptance state, not an operational state (D-P1-25) |
| **Change management** | Exempt — N/A; no CAB, no change gate (D-P1-27) |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage maps components to infrastructure, never new rules |

---

## 11. Extension compliance

### 11.1 Security Compliance

| Rule | Status at this unit |
|---|---|
| SECURITY-01 Encryption | **Not this unit's** — U-1's store; the letter's bytes travel over the existing `web/`→`api` connection |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 Application-level logging | **Not this unit's** — U-1's boundary; NFR-09 binds project-wide |
| SECURITY-04 HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| SECURITY-05 Input validation | **Not this unit's primary surface** — U-4 owns the 422 contract; this unit's input is the `locale` query parameter |
| SECURITY-06 Least-privilege access policies | **Not this unit's** — U-3's role boundary |
| SECURITY-07 Restrictive network configuration | **Not this unit's** — U-1's Compose posture; the unit publishes no port and opens no connection of its own |
| **SECURITY-08** Application-level access control | **Applicable in part** — the letter's entitlement rule is recorded at this unit; the guard itself is U-3's. **The entitlement contradiction is Open Item 27 item 1** |
| SECURITY-09 Security hardening | **N/A at this stage — not a blocking finding.** Every verification criterion names an artifact Infrastructure Design does not produce and is not authorized to produce. **This is N/A at Infrastructure Design only** — `core-workflow.md` lines 45–46 and `security-baseline.md` line 15. **The rule is not compliant and not resolved.** **The obligations remain allocated and unverified** — the design-time half is U-1's error boundary. **The rule's other sub-requirements — no default credentials, minimal installation, directory listing, patch management — remain unaddressed project-wide and are recorded at `shared-infrastructure.md` §13.1**. **Verification is mandatory at Code Generation (Generation) and Build and Test; a failure there is a blocking security finding** |
| **SECURITY-10** Software supply chain security | **N/A at this stage — not a blocking finding.** Every verification criterion names an artifact Infrastructure Design does not produce and is not authorized to produce: a committed lock file, a CI/CD or build-instruction scanning step, a dependency inventory, a Dockerfile and a CI configuration. **This is N/A at Infrastructure Design only** — `core-workflow.md` lines 45–46 and `security-baseline.md` line 15. **The rule is not compliant and not resolved.** **The obligations remain allocated and unverified** — the rendering library is the project's one third-party dependency the approved design names, and its own supply-chain posture binds through this rule. Pinned versions, the lock file committed, no high or critical holes, no unused dependencies, official or verified registries only, no `latest` tags. **No `package.json`, lock file, `Dockerfile` or CI configuration exists**, so no verification criterion can be met. **The library, the scanner and the SBOM tool are not named**. **Verification is mandatory at Code Generation (Generation) and Build and Test; a failure there is a blocking security finding** |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in boundary; the unit's own exposure is the entitlement question and the escaping gap |
| SECURITY-12 Authentication and credential management | **Not this unit's** — U-3's, with U-1's storage half. The unit handles no credential |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields (D-P1-24). The unit's own integrity surface is SR-18 and INV-10 |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15. The unit fails closed: a render either returns a whole document or fails |

**SECURITY-09 and SECURITY-10 are N/A at Infrastructure Design, and neither is compliant.** Every verification criterion of both rules names an artifact this stage does not produce and is not authorized to produce. Under `core-workflow.md` lines 45–46 a rule not applicable to the current stage is marked N/A and *"(this is not a blocking finding)"*; `security-baseline.md` line 15 says the same of N/A. **This is a stage-applicability determination, not a resolution, not a deferral and not a waiver: both rules' obligations remain allocated and unverified, and neither is marked compliant.** SECURITY-10 is allocated here in full, and the rendering library's own supply-chain posture binds through it. **No other rule is non-compliant at this unit.** **Verification of both rules is mandatory at Code Generation (Generation) and Build and Test, and a failure at either stage is a blocking security finding under `security-baseline.md` §Default Enforcement.**

### 11.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 Critical workload identification | **No unit-specific surface** — the classification of `api/`, `web/` and PostgreSQL is project-level and allocated at U-1 |
| RESILIENCY-02 Availability and recovery targets | **Guidance** — Q26 → D-P1-26; **no RTO, no RPO, best-effort recovery**. The unit holds no state to recover |
| RESILIENCY-03 Change management process | **Guidance** — Q27 → **D-P1-27, exempt / N-A** |
| RESILIENCY-04 Automated deployment and rollback | **Guidance** — Q28 → D-P1-28 (validation only), Q29 → D-P1-29 (documented manual rollback), Q30 → D-P1-31 |
| RESILIENCY-05 Monitoring and alerting | **No unit-specific surface** — project-level at U-1. **Distributed tracing is N/A** — the architecture is not multi-service |
| RESILIENCY-06 Health checks | **Not this unit's** — the shallow and deep probes are U-1's; the renderer exposes none |
| RESILIENCY-07 Resiliency monitoring | **No unit-specific surface** — project-level alarms at U-1 |
| RESILIENCY-08 Multi-zone and multi-region topology | **N/A project-wide** — no cloud region, cluster or production environment exists (D-P1-32) |
| RESILIENCY-09 Auto-scaling and capacity management | **Guidance** — no auto-scaling, no cluster, one instance of each service; the container limits are a project-level open parameter |
| RESILIENCY-10 Dependency isolation and circuit breaking | **Applicable at the store, which is U-1's** — the unit's only network dependency is PostgreSQL. The renderer is in-process, so no timeout, circuit breaker or bulkhead has a surface here |
| RESILIENCY-11 DR strategy selection | **Guidance** — driven by D-P1-26. The unit holds no persistent state |
| RESILIENCY-12 Data backup and replication | **Not this unit's** — binds at U-1's store; there is nothing here to back up |
| RESILIENCY-13 Failover and recovery procedures | **Not this unit's** — the restore runbook binds at U-1's store |
| RESILIENCY-14 Chaos engineering and DR testing | **Guidance** — Q33 → D-P1-34, a limited set of project-appropriate scenarios as design-time guidance |
| RESILIENCY-15 Incident response and correction of errors | **Guidance** — Q32 → D-P1-33, a lightweight process for project and demo issues only |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 11.3 PBT Compliance

**Infrastructure Design is not a PBT stage.** `property-based-testing.md`'s enforcement table binds PBT-09 at NFR Requirements, PBT-01 at Functional Design, PBT-02 … PBT-08 and PBT-10 at Code Generation, and PBT-08 at Build and Test. **No PBT rule binds here**, and the obligations this unit carries are recorded so they bind downstream.

| Rule | Status at this unit |
|---|---|
| **PBT-02** Round-trip properties | **Applicable — this is the unit it lives in, and it binds at Code Generation.** A rendered letter filled from a request must render back to the same fields, **including Bangla text**. The property is a structural guard against the fourth incident — a letter that rendered *"Dear {{name}}"* because the template was never filled |
| **PBT-09** Framework selection | **Compliant — referenced, not re-decided.** `fast-check` was selected and recorded in this unit's `tech-stack-decisions.md`. **This stage does not re-open the selection** |
| **PBT-10** Complementary testing strategy | **Applicable** — the property complements, never replaces, the named example-based tests |
| PBT-01, -03, -04, -05, -06, -07, -08 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See U-2's `nfr-requirements.md` §8.1. **Two property tables exist and disagree, and which is authoritative is not decided** — both are preserved unchanged; see `shared-infrastructure.md` §13.3 and `aidlc-state.md` Open Item 31.

---

**End of `infrastructure-design.md` for U-7.**
