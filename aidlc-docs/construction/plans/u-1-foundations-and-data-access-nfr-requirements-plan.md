# NFR Requirements Plan — U-1 Foundations and Data Access

**Stage:** Construction — NFR Requirements
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-requirements.md`
**Authorized by:** the user's NFR Requirements authorization of 2026-12-15 — all nine units, one continuous execution, no per-unit approval stop.
**Unit slug:** `u-1-foundations-and-data-access`. The workflow's `{unit-name}` placeholder is not fixed by any approved document; this slug is a **directory-placement choice only**, identical to the one the Functional Design plan used.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The floor everything else stands on: the data access, the entity mapping, the migration shapes and the one place where a failure becomes a response |
| **Owns** | **C-14** Repositories *(persistence)* — six repositories, 21 accessors per §18 / 24 rows per §15 · **C-15** Error Handling *(cross-cutting)* |
| **Services** | *(none)* |
| **Transactions** | *(none)* — `component-dependency.md` constraint 10 |
| **Depends on** | *(nothing)* |
| **Gate F baseline** | 5 stories · 20 acceptance criteria · 20 numbered checkpoints — `unit-of-work-story-map.md` §2, U-1 |
| **Unit boundary conditions** | 12 — `unit-of-work.md` §6.3.1 |
| **The NFR weight this unit carries** | **Storage and failure.** Encryption at rest and in transit, the timestamp contract, the migration and seed obligation, the dependency and lock-file obligation, the log-content obligation, and the single fail-closed error boundary the whole system answers through |

**Step 1 sources read.** `aidlc-docs/construction/u-1-foundations-and-data-access/functional-design/business-logic-model.md`, `business-rules.md`, `domain-entities.md` · `aidlc-docs/inception/requirements/requirements.md` §6.1–§6.4, §8, §9 · `aidlc-docs/inception/requirements/srs.md` §1.1–§1.4, §2.1, §7.1–§7.4 · `aidlc-docs/inception/plans/execution-plan.md` NFR Requirements rationale · `aidlc-docs/aidlc-state.md` SECURITY-01…15, RESILIENCY-01…15, PBT-01…10.

---

## 2. Steps

- [x] **Step 1** — Analyze Functional Design
- [x] **Step 2** — Create this plan
- [x] **Step 3** — Generate context-appropriate questions (§3 below)
- [x] **Step 4** — Store this plan
- [x] **Step 5** — Collect and analyze answers (§3 — every answer is read from an approved source, or is recorded as an open parameter with no approved value)
- [x] **Step 6** — Generate the two mandatory artefacts (§4)
- [ ] **Steps 7–9** — completion message, explicit approval, audit/state recording. **Held at the nine-unit boundary** by the user's authorization; the single completion report is issued once, after U-9.

---

## 3. Questions and answers

Every question below was generated against the workflow's eight categories. **No question is left unanswered** and **no answer invents a requirement, a target or a threshold**: each is either read from an approved artefact, or recorded as an open parameter with no approved value.

| # | Category | Question | [Answer]: | Source |
|---|----------|----------|-----------|--------|
| 1 | Scalability Requirements | What load is this unit designed for, and what growth is assumed? | The approved scope is **~120 employees and 8 managers** (D-P1-23). **No growth pattern, scaling trigger or capacity plan is defined by any approved source**, and none is invented. The persistence layer's shape — six repositories, named accessors, paged list reads — is the approved design; no sharding, partitioning or read-replica strategy is specified or implied | D-P1-23 · `requirements.md` §6.3 · `unit-of-work.md` §3.1 · `component-methods.md` §15 |
| 2 | Scalability Requirements | Does the unit carry a connection-pool or concurrency limit? | **Not fixed.** The approved sources specify the connection **posture** — the `api` container reaches the database over the Compose network **by service name**, and the database port is never open to `0.0.0.0/0` — but no pool size, statement timeout or connection ceiling is stated, and none is invented | SRS §1.1 · SECURITY-07 · D-P1-31 |
| 3 | Performance Requirements | What response-time, throughput or latency target does this unit carry? | **None.** D-P1-23 records that **no** response-time, page-load, throughput or concurrent-user target is defined, and that quality is assessed against the functional requirements and the mentor-mandated coverage and code-quality thresholds. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 · `execution-plan.md` NFR Requirements rationale |
| 4 | Performance Requirements | Is there any query-performance obligation the unit does carry? | Only what the approved design already fixes: lists are **paged** (`PagedResult<T>`), and the balance read in T-2 is preceded by an explicit `SELECT … FOR UPDATE` row lock. The isolation level itself is an **open parameter** carried from the Functional Design — the lock, not the isolation level, is the approved mechanism | SRS §2.1 · `services.md` §5.2 · `u-1-…-functional-design-plan.md` Q6 |
| 5 | Availability Requirements | What availability, RTO or RPO does this unit carry? | **None.** D-P1-26 records **no** guaranteed recovery objectives, best-effort recovery, a single PostgreSQL via Docker Compose, and **no** HA, multi-region or automated failover. RESILIENCY-02 and RESILIENCY-11 are **Guidance**, answered by Q26 and recorded as steering design only — they establish no certified target | D-P1-26 · `requirements.md` §6.3 · `aidlc-state.md` RESILIENCY-02, RESILIENCY-11 · SRS §7.4 |
| 6 | Availability Requirements | What backup and restore obligation does the unit carry? | SRS §1.4 fixes backups as a **best-effort practice within a single-database Compose topology, with no RTO or RPO target**. RESILIENCY-12 is **Applicable** — automated PostgreSQL backups, a retention policy, encrypted backups and a documented validation process — and RESILIENCY-13 is **Applicable** — a restore runbook and failback from backup. **No schedule, retention period or validation cadence is fixed by any approved source**, and none is invented | SRS §1.4 · D-P1-26 · `aidlc-state.md` RESILIENCY-12, RESILIENCY-13 |
| 7 | Security Requirements | What does the unit owe on encryption? | **Encryption in transit must use TLS** (SECURITY-01; SRS §1.4), and SECURITY-01's verification also requires **encryption at rest** — no storage resource without an encryption configuration block, and no unencrypted connection string. The unit owns the PostgreSQL store, so both halves bind here | SECURITY-01 · SRS §1.4 · `aidlc-state.md` SECURITY-01 |
| 8 | Security Requirements | What does the unit owe on passwords? | Passwords are stored **only as secure hashes, never in plain text**, minimum length 8, with initial passwords read from **local environment configuration** and never committed or exposed in the README. SECURITY-12 requires **adaptive hashing** and a **breached-password check**; **the hashing algorithm is not fixed by any approved source and none is invented** | SRS §1.4, §3.1 · D-P1-19 · SECURITY-12 · `u-1-…-functional-design-plan.md` Q9 |
| 9 | Security Requirements | What does the unit owe on logging? | Structured logs — **timestamp, correlation ID, level, message** — that **never** hold passwords, tokens or personal data (NFR-09; SECURITY-03). SECURITY-03 additionally requires output to a **centralized log service**; SECURITY-14 requires **append-only or tamper-evident storage**, a **retention period of 90 days minimum**, and alerting for repeated authentication failures, privilege escalation and authorization failures. **No approved source fixes a retention period, a log destination or an alert channel**, and none is invented | NFR-09 · SECURITY-03, SECURITY-14 · SRS §2.1 · `aidlc-state.md` SECURITY-03, SECURITY-14 |
| 10 | Security Requirements | What does the unit owe on the error boundary? | C-15 answers a typed domain error with its fixed status, the validation pipe's 422, and a **generic failure** carrying the fixed payload with **no stack trace, no database message and no internal detail** (NFR-07; SECURITY-09, SECURITY-15). **The generic failure's literal status code is a recorded derivation, not an approved mapping** — the SRS enumerates 401/403/404/409/422 for *specified* conditions and separately requires that an unhandled error fails closed | NFR-07 · SECURITY-09, SECURITY-15 · SRS §2.1 · `u-1-…-functional-design/business-rules.md` §3.3 |
| 11 | Security Requirements | What does the unit owe on the software supply chain? | NFR-22 — packages with **no known high or critical security holes**, and the **lock file committed**. SECURITY-10 additionally requires exact versions or lock files, a **configured dependency vulnerability scanner**, no unused dependencies, official or verified registries only, **an SBOM for production deployments**, and **no `latest` tags** in production Dockerfiles or CI configurations. The unit owns the `api` container's dependency set | NFR-22 · SECURITY-10 · `aidlc-state.md` SECURITY-10 |
| 12 | Tech Stack Selection | Is the stack open at this stage? | **No.** D-P1-01 fixes it: **Node.js (NestJS) in `api/`**, React (Next.js) in `web/`, Playwright in `e2e/`, **PostgreSQL**, Docker Compose. The data layer is **the NestJS data layer in `api/`**. This stage records the approved choice and its reason; it does not re-open it | D-P1-01 · SRS §1.1, §7.1 · NFR-02 |
| 13 | Tech Stack Selection | Which property-based testing framework, and where is it recorded? | **`fast-check`.** PBT-09's own language table names it for JavaScript/TypeScript and notes it integrates with Jest, Vitest or Mocha; the project is TypeScript by D-P1-01. The choice is therefore **fixed, not a new open question**, and it is recorded in **this stage's `tech-stack-decisions.md` artefact** as PBT-09 requires. **The approved SRS is not modified to carry it** | PBT-09 · D-P1-01 · `execution-plan.md` NFR Requirements rationale · `aidlc-state.md` PBT-09 |
| 14 | Tech Stack Selection | Is the test runner chosen here? | **No.** `execution-plan.md` records the runner itself — Jest or Vitest — as a **Construction-stage implementation detail**, and the Functional Design plans carry it as not decided. This stage does not choose it | `execution-plan.md` · `aidlc-state.md` PBT-09 note · `u-1-…-functional-design-plan.md` §5 |
| 15 | Reliability Requirements | What does the unit owe on failure handling? | **Fail closed.** A global error handler releases resources and answers a generic failure; no domain rule and no repository chooses a status code. A repository **does not** translate a database constraint violation into a typed domain error — the violation surfaces as an unhandled error and C-15 answers the generic failure, which is safe because no runtime insert path can reach a unique violation | SECURITY-15 · `components.md` C-14, C-15 · `u-1-…-functional-design/business-rules.md` §2.3 |
| 16 | Reliability Requirements | What does the unit owe on dependency isolation? | RESILIENCY-10 is **Applicable** — explicit timeouts on database and external calls, and graceful degradation when PostgreSQL is unreachable. RESILIENCY-06 is **Applicable** — a shallow health endpoint on `api/` and a deep health check verifying PostgreSQL connectivity. **No timeout value and no health-endpoint path is fixed by any approved source**, and none is invented | `aidlc-state.md` RESILIENCY-06, RESILIENCY-10 |
| 17 | Maintainability Requirements | What code-quality obligation binds here? | NFR-19 — short functions, one shared piece instead of copies, no dead code or debug lines, comments only for *why*, **complexity ≤ 15** per function and **under 5%** duplication. NFR-20 — **no linter rule switched off to hide a warning**. The unit's own structural obligation is that **each repository exposes only the accessors its module needs** — no generic `update(entity)`, no query builder that would let a caller bypass a rule | NFR-19, NFR-20 · `unit-of-work.md` §6.3.1 row 9 · `components.md` C-14 |
| 18 | Maintainability Requirements | What documentation obligation binds here? | NFR-23 — **no documents beyond the ones the paper lists** are written. NFR-25 requires every business document **from requirements to stories** to carry the `BMAD agent:` line; the Construction artefacts are outside that range and the Inception documents already carry it. NFR-26 requires the architecture diagram and the ERD in `aidlc-docs/inception/application-design/` — already produced at Gate H — and that **code starts after the plan and design are approved** | NFR-23, NFR-25, NFR-26 · `requirements.md` §6.1 · Gate H artefacts |
| 19 | Usability Requirements | Does this unit carry a usability obligation? | **No UI** — U-1 owns no `web/` component and produces no `frontend-components.md`. The usability-adjacent obligations that do bind here are **NFR-14** — names, letters and searches work in **Bangla as well as English**, from saving to printing, which makes `full_name` and `name_en`/`name_bn` bilingual storage columns — and **NFR-08/NFR-12** — every timestamp column is `timestamptz` storing **UTC**, with Dhaka-time rendering a presentation concern belonging to U-8 | NFR-08, NFR-12, NFR-14 · `u-1-…-functional-design/domain-entities.md` §1.1, §1.2 · `unit-of-work.md` §3.1 |
| 20 | Usability Requirements | Does the error payload carry a usability obligation? | **Yes, indirectly.** The payload is `{ code, message, field? }`, `field` present **only** where there is an offending input — the 422 cases — which is what lets UX-02 put the error **beside the field that caused it**. `message` is plain words with no internal detail | UX-02 · NFR-07 · `component-methods.md` §1.1 · `u-1-…-functional-design/business-rules.md` §3.2 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `aidlc-docs/construction/u-1-foundations-and-data-access/nfr-requirements/nfr-requirements.md` | The NFRs that bind this unit, allocated by the workflow's eight categories; the extension obligations it carries; the positions it must not invent; and the open parameters it carries forward |
| `aidlc-docs/construction/u-1-foundations-and-data-access/nfr-requirements/tech-stack-decisions.md` | The approved stack and its reason, the data-layer choice, and the **PBT-09 `fast-check` selection** — recorded here, not in the approved SRS |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Any performance target** | D-P1-23 records that none is defined. This stage must not invent one |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined. This stage must not invent one |
| **The hashing algorithm** | SECURITY-12 requires only that it be adaptive; no approved value |
| **The transaction isolation level** | Carried from the Functional Design — the row lock, not the isolation level, is the approved mechanism |
| **The connection-pool size, statement timeout or connection ceiling** | No approved value |
| **The backup schedule, retention period and validation cadence** | RESILIENCY-12 requires the practice; no approved source fixes the numbers |
| **The log destination, retention period and alert channel** | SECURITY-03 and SECURITY-14 require the practice; no approved source fixes the values |
| **The test-runner choice** | `execution-plan.md` records it as a Construction-stage implementation detail |
| **The dependency vulnerability scanner and the SBOM tool** | SECURITY-10 requires both; no approved source names either |
| **The migration files and their application** | Creation and application remain under the user's control |
| **The §18 accessor-count figure (21 vs the 24 rows §15 lists)** | A correction to an approved Gate H artefact is **the user's decision** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and allocation, never new rules |
