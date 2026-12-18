# NFR Requirements — U-1 Foundations and Data Access

**Stage:** Construction — NFR Requirements
**Unit:** U-1 Foundations and Data Access
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-1-foundations-and-data-access-nfr-requirements-plan.md`
**Owns:** **C-14** Repositories *(persistence)* · **C-15** Error Handling *(cross-cutting)*
**Services:** *(none)* · **Transactions:** *(none)* · **Depends on:** *(nothing)*

> This document writes **allocation and references**, never **new rules**. Every non-functional requirement below is read from an approved artefact and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.
>
> **The governing workflow** is `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-requirements.md`. Its eight question categories — scalability, performance, availability, security, tech stack, reliability, maintainability, usability — are the section order below.

---

## 1. What this document is

The approved Gate G plan records this stage as *"largely a confirmation and a per-unit allocation rather than an invention"*: the 29 NFRs are already specified at `requirements.md` §6.1, and the technology is already fixed by D-P1-01. **This document allocates the applicable ones to this unit and records the positions the stage must not invent.**

| | |
|---|---|
| **The NFR weight this unit carries** | **Storage and failure** — encryption at rest and in transit, the timestamp contract, the migration and seed obligation, the dependency and lock-file obligation, the log-content obligation, and the single fail-closed error boundary the whole system answers through |
| **Gate F baseline** | 5 stories · 20 acceptance criteria · 20 numbered checkpoints |
| **Unit boundary conditions** | 12 — `unit-of-work.md` §6.3.1 |
| **What it allocates** | NFR-02, NFR-03, NFR-05, NFR-07, NFR-08, NFR-09, NFR-10, NFR-12, NFR-14, NFR-17, NFR-19, NFR-20, NFR-22, NFR-23, NFR-25, NFR-26, NFR-29 |
| **Extension rules it carries** | SECURITY-01, -03, -07, -09, -10, -12, -14, -15 · RESILIENCY-06, -10, -12, -13 · PBT-09 |

---

## 2. Scalability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Design load** | **~120 employees and 8 managers** | D-P1-23 |
| **Growth pattern, scaling trigger, capacity plan** | **None defined by any approved source**, and none invented | D-P1-23 · `requirements.md` §6.3 |
| **Sharding, partitioning, read replicas** | **Not specified and not implied.** The approved design is six repositories, named accessors and paged list reads | `unit-of-work.md` §3.1 · `component-methods.md` §15 |
| **Connection pool size, statement timeout, connection ceiling** | **Not fixed** — recorded as an open parameter | See §10 |
| **Connection posture** | The `api` container reaches the database over the Compose network **by service name**; the database port is **never open to `0.0.0.0/0`** | SRS §1.1 · SECURITY-07 · D-P1-31 |

**The scaling position is the project's, and the project's is: none defined.** No numeric capacity target appears anywhere in this unit's requirements.

---

## 3. Performance Requirements

| Requirement | Position | Source |
|---|---|---|
| **Response time, throughput, latency, concurrent users** | **None defined.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target exists. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **How quality is assessed instead** | Against the functional requirements and the mentor-mandated coverage and code-quality thresholds — **API 80%, web 65%**; complexity **≤ 15**; under **5%** duplication | D-P1-23 · NFR-17 · NFR-19 |
| **Query-performance obligations the unit does carry** | Lists are **paged** — every list response is `PagedResult<T>` — and the balance read inside T-2 is preceded by an explicit `SELECT … FOR UPDATE` row lock | SRS §2.1 · `services.md` §5.2 |
| **Transaction isolation level** | **An open parameter**, carried from the Functional Design. The **row lock**, not the isolation level, is the approved mechanism | `u-1-…-functional-design-plan.md` Q6 |

**No performance target is stated in this document, and none may be inferred from it.**

---

## 4. Availability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Availability, RTO, RPO** | **None defined.** D-P1-26 records no guaranteed recovery objectives, best-effort recovery, a **single PostgreSQL via Docker Compose**, and **no** HA, multi-region or automated failover | D-P1-26 · `requirements.md` §6.3 · SRS §7.4 |
| **Backup and restore practice** | SRS §1.4 fixes backups as a **best-effort practice within a single-database Compose topology, with no RTO or RPO target** | SRS §1.4 · D-P1-26 |
| **RESILIENCY-12 — data backup and replication** | **Applicable** — automated PostgreSQL backups, a retention policy, encrypted backups, a documented validation process. **No schedule, retention period or validation cadence is fixed by any approved source** | `aidlc-state.md` RESILIENCY-12 |
| **RESILIENCY-13 — failover and recovery procedures** | **Applicable** — a restore runbook and failback from backup. **No approved source fixes a target** | `aidlc-state.md` RESILIENCY-13 |
| **RESILIENCY-06 — health checks** | **Applicable** — a shallow health endpoint on `api/` and a deep health check verifying PostgreSQL connectivity. **No health-endpoint path is fixed** | `aidlc-state.md` RESILIENCY-06 |
| **RESILIENCY-10 — dependency isolation** | **Applicable** — explicit timeouts on database and external calls, and graceful degradation when PostgreSQL is unreachable. **No timeout value is fixed** | `aidlc-state.md` RESILIENCY-10 |
| **RESILIENCY-02, RESILIENCY-11** | **Guidance**, answered by Q26 and D-P1-26. They steer design and establish **no certified target** | `aidlc-state.md` RESILIENCY-02, RESILIENCY-11 · D-P1-04 |

**The Resiliency Baseline is directional design-time guidance** per D-P1-04 condition (a). It does not certify production readiness and does not establish availability, RTO or RPO targets.

---

## 5. Security Requirements

### 5.1 Encryption — SECURITY-01

| Obligation | Source |
|---|---|
| **Encryption in transit must use TLS** | SRS §1.4 · SECURITY-01 |
| **Encryption at rest** — no storage resource without an encryption configuration block, and no unencrypted connection string | SECURITY-01 · `aidlc-state.md` SECURITY-01 |

**This unit owns the PostgreSQL store, so both halves bind here.**

### 5.2 Credentials and secrets — SECURITY-12, NFR-05, NFR-10

| Obligation | Source |
|---|---|
| Passwords stored **only as secure hashes, never in plain text**; minimum length **8** | SRS §1.4, §3.1 · D-P1-19 · SECURITY-12 |
| Initial passwords read from **local environment configuration**, never committed and never exposed in the README | D-P1-19 · NFR-05 |
| **`.env.example` committed with every setting**; **`.env`, a password, a key or a token are never committed** — old commits are scanned too | NFR-05 |
| The starter's `.gitignore` is kept and covers `.env` and every AI tool folder; a **`.dockerignore`** sits beside each Dockerfile and covers `.git` and `.env` | NFR-10 |
| **Adaptive hashing** and a **breached-password check** | SECURITY-12 |
| **The hashing algorithm is not fixed by any approved source, and none is invented** | See §10 |

### 5.3 Network posture — SECURITY-07

| Obligation | Source |
|---|---|
| Docker Compose service ports opened **narrowly**; **no `0.0.0.0/0` on the database** | SECURITY-07 · D-P1-31 · SRS §1.1 |

### 5.4 Logging — SECURITY-03, SECURITY-14, NFR-09

| Obligation | Source |
|---|---|
| Structured logs carrying **timestamp, correlation ID, level, message** | SECURITY-03 · SRS §2.1 |
| Logs **never** hold passwords, tokens or personal data | NFR-09 · SECURITY-03 · SRS §2.1 |
| Output to a **centralized log service** | SECURITY-03 |
| **Append-only or tamper-evident** storage, a **retention period of 90 days minimum**, and alerting for repeated authentication failures, privilege escalation and authorization failures | SECURITY-14 |
| **No approved source fixes a retention period, a log destination or an alert channel**, and none is invented | See §10 |

### 5.5 The error boundary — SECURITY-09, SECURITY-15, NFR-07

| Obligation | Source |
|---|---|
| C-15 answers a typed domain error with its fixed status, the validation pipe's **422**, and a **generic failure** carrying the fixed payload | `component-methods.md` §1.2 · `u-1-…-functional-design/business-rules.md` §3.3 |
| **No stack trace, no database message and no internal detail** in any response | NFR-07 · SECURITY-09 · SRS §2.1 |
| A global error handler **releases resources** and answers the generic failure — **fail closed** | SECURITY-15 |
| **The generic failure's literal status code is a recorded derivation, not an approved mapping** — the SRS enumerates 401/403/404/409/422 for *specified* conditions and separately requires that an unhandled error fails closed | See §10 |

### 5.6 The software supply chain — SECURITY-10, NFR-22

| Obligation | Source |
|---|---|
| Packages with **no known high or critical security holes**; the **lock file is committed** | NFR-22 |
| Exact versions or lock files; a **configured dependency vulnerability scanner**; no unused dependencies; official or verified registries only; an **SBOM for production deployments**; **no `latest` tags** in production Dockerfiles or CI configurations | SECURITY-10 |
| **The scanner and the SBOM tool are not named by any approved source**, and none is invented | See §10 |

---

## 6. Tech Stack Selection

| Decision | Position | Source |
|---|---|---|
| **Language and framework** | **Node.js (NestJS) in `api/`** | D-P1-01 |
| **Data layer** | **The NestJS data layer in `api/`**, over **PostgreSQL** | D-P1-01 · SRS §1.1, §7.1 |
| **Why PostgreSQL** | SRS §1.2 records **five reasons**, including row-level locking and serialisable transactions — which is what makes the check-and-deduct one atomic operation | SRS §1.2 · NFR-02 |
| **The stack is not re-opened here** | This stage records the approved choice and its reason; it does not re-open it | D-P1-01 · NFR-02 |
| **The property-based testing framework** | **`fast-check`** — see `tech-stack-decisions.md` | PBT-09 · D-P1-01 |
| **The test runner** | **Not chosen here.** Jest or Vitest remains a Construction-stage implementation detail | `execution-plan.md` · `aidlc-state.md` PBT-09 note |

---

## 7. Reliability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Failure handling** | **Fail closed.** No domain rule and no repository chooses a status code; C-15 answers every failure | SECURITY-15 · `components.md` C-14, C-15 |
| **Constraint violations** | A repository **does not** translate a database constraint violation into a typed domain error — the violation surfaces as an unhandled error and C-15 answers the generic failure. This is safe because **no runtime insert path can reach a unique violation** | `u-1-…-functional-design/business-rules.md` §2.3 |
| **The error payload** | `{ code, message, field? }` — `field` present **only** where there is an offending input, which is what lets UX-02 put the error beside the field that caused it. `message` is plain words with no internal detail | `component-methods.md` §1.1 · UX-02 · NFR-07 |
| **Timestamp contract** | Every timestamp column is **`timestamptz` storing UTC**; Dhaka-time rendering is a presentation concern belonging to U-8 | NFR-08 · NFR-12 · `u-1-…-functional-design/domain-entities.md` §1.1 |
| **The narrow waist** | Each repository exposes **only the accessors its module needs** — no generic `update(entity)`, no query builder, no arbitrary query. `findForUpdate` and `incrementUsedDays` are named methods rather than options on a general read, so the lock and the deduction **cannot be reached by accident** | NFR-19 · `unit-of-work.md` §6.3.1 row 9 · `components.md` C-14 · `component-methods.md` §15 |

---

## 8. Maintainability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Migrations and seed** | The schema is created with **migrations**, and **invented seed data** is loaded so the app can be tried at once. Per D-P1-29, migrations include **reversal scripts where reversal is technically safe**, and those scripts are tested; for destructive changes a **backup-and-restore recovery procedure** is documented instead. **The migration files and their application remain under the user's control** | NFR-03 · D-P1-29 · mentor Build line 3 |
| **Coverage** | The test command writes a **coverage report for each part**; thresholds **API 80%, web 65%**; before hand-in every test passes and the linter reports no errors | NFR-17 · mentor Test rule 8 |
| **Code quality** | Short functions, one shared piece instead of copies, no dead code or debug lines, comments only for *why*; **complexity ≤ 15** per function; **under 5%** duplication | NFR-19 |
| **Linter discipline** | **No linter rule is switched off to hide a warning** — the code is fixed | NFR-20 |
| **Supply chain** | Packages with no known high or critical security holes; the lock file is committed | NFR-22 |
| **Documentation scope** | **No documents beyond the ones the paper lists** are written | NFR-23 |
| **Attribution** | Every business document **from requirements to stories** carries the `BMAD agent:` line. The Construction artefacts sit outside that range; the Inception documents already carry it | NFR-25 |
| **Design before code** | The architecture diagram and the ERD are in `aidlc-docs/inception/application-design/` — already produced at Gate H — and **code starts after the plan and design are approved** | NFR-26 |
| **Every line read before commit** | Every line of code is read and understood before it is committed; **no AI tool as co-author** | NFR-29 |

---

## 9. Usability Requirements

| Requirement | Position | Source |
|---|---|---|
| **UI** | **None.** U-1 owns no `web/` component and produces no `frontend-components.md` | `unit-of-work.md` §3.1 |
| **Bilingual storage** | NFR-14 — names, letters and searches work in **Bangla as well as English**, from saving to printing — is what makes `full_name` and `name_en` / `name_bn` bilingual storage columns. **The rendering is U-8's; the storage is this unit's** | NFR-14 · `u-1-…-functional-design/domain-entities.md` §1.1, §1.2 |
| **Time presentation** | NFR-08 and NFR-12 — times stored in **UTC**, judged and shown in **Dhaka time (UTC+6)**. This unit stores; U-8 renders | NFR-08, NFR-12 · `unit-of-work.md` §3.1 |
| **The error payload's usability role** | The optional `field` is what lets UX-02 put the error **beside the field that caused it**; the `message` is plain words | UX-02 · NFR-07 · `component-methods.md` §1.1 |

---

## 10. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **The hashing algorithm and its work factor** | SECURITY-12 requires only that it be adaptive; no approved value |
| **The transaction isolation level** | Carried from the Functional Design — the row lock, not the isolation level, is the approved mechanism |
| **The connection-pool size, statement timeout or connection ceiling** | No approved value |
| **The backup schedule, retention period and validation cadence** | RESILIENCY-12 requires the practice; no approved source fixes the numbers |
| **The log destination, retention period and alert channel** | SECURITY-03 and SECURITY-14 require the practice; no approved source fixes the values |
| **The health-endpoint path** | RESILIENCY-06 requires the endpoint; no approved source fixes the path |
| **The generic failure's literal status code** | A recorded derivation, not an approved mapping |
| **The dependency vulnerability scanner and the SBOM tool** | SECURITY-10 requires both; no approved source names either |
| **The migration files and their application** | Creation and application remain under the user's control |
| **The §18 accessor-count figure (21 vs the 24 rows §15 lists)** | A correction to an approved Gate H artefact is **the user's decision** |

---

## 11. Extension compliance

### 11.1 Security Compliance

| Rule | Status at this unit | Basis |
|---|---|---|
| SECURITY-01 Encryption at rest and in transit | **Applicable — obligations allocated** | SRS §1.4 · rule |
| SECURITY-02 Access logging on network intermediaries | **N/A** | No load balancer, API gateway or CDN exists in this project |
| SECURITY-03 Application-level logging | **Applicable — obligations allocated** | NFR-09 · rule |
| SECURITY-04 HTTP security headers | **Not this unit's** — HTML-serving endpoints in `web/` (U-8) | `aidlc-state.md` SECURITY-04 |
| SECURITY-05 Input validation | **Not this unit's** — the validation surface is U-4's; this unit supplies the persistence | `aidlc-state.md` SECURITY-05 |
| SECURITY-06 Least-privilege access policies | **Not this unit's** — the role boundary is U-3's | `aidlc-state.md` SECURITY-06 |
| SECURITY-07 Restrictive network configuration | **Applicable — obligations allocated** | D-P1-31 · rule |
| SECURITY-08 Application-level access control | **Not this unit's** — the guards are U-3's | `aidlc-state.md` SECURITY-08 |
| SECURITY-09 Security hardening and misconfiguration prevention | **Applicable — obligations allocated** | NFR-07 · rule |
| SECURITY-10 Software supply chain security | **Applicable — obligations allocated** | NFR-22 · rule |
| SECURITY-11 Secure design principles | **Not this unit's** — the sign-in boundary is U-3's | `aidlc-state.md` SECURITY-11 |
| SECURITY-12 Authentication and credential management | **Applicable in part** — the storage half (hashing, breached-password check) binds here; the policy half is U-3's | D-P1-19 · rule |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — the request record's decision fields are U-5's | D-P1-24 |
| SECURITY-14 Alerting and monitoring | **Applicable — obligations allocated** | rule |
| SECURITY-15 Exception handling and fail-safe defaults | **Applicable — obligations allocated** | NFR-07 · rule |

**No security rule is non-compliant at this unit.** Every applicable rule's obligations are allocated here or in the unit that owns the surface.

### 11.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-06 Health checks | **Applicable — obligations allocated** |
| RESILIENCY-10 Dependency isolation and circuit breaking | **Applicable — obligations allocated** |
| RESILIENCY-12 Data backup and replication | **Applicable — obligations allocated** |
| RESILIENCY-13 Failover and recovery procedures | **Applicable — obligations allocated** |
| RESILIENCY-02, -03, -04, -09, -11, -14, -15 | **Guidance** — answered by Q26–Q33, steering design only, no certified target |
| RESILIENCY-08 Multi-zone and multi-region topology | **N/A** — no cloud region, cluster or production environment (D-P1-32) |
| RESILIENCY-01, -05, -07 | **Applicable** — project-level; no unit-specific surface at this unit |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 11.3 PBT Compliance

| Rule | Status at this unit |
|---|---|
| PBT-09 Framework selection | **Compliant** — `fast-check` selected and recorded in `tech-stack-decisions.md` |
| PBT-01, -02, -03, -04, -05, -06, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**PBT-01 is reported, not fixed.** PBT-01's verification requires functional design artefacts to carry a **"Testable Properties"** section per component, with property-less components explicitly marked **"No PBT properties identified"**. **No artefact in the nine units uses that heading.** The user instructed that the approved Functional Design artefacts be preserved unchanged, so **no artefact is modified**; the gap is carried into the stage report as an observation. See the U-2 plan's Q17.

---

**End of `nfr-requirements.md` for U-1.**
