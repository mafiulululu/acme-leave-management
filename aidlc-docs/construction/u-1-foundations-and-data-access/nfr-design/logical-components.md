# Logical Components — U-1 Foundations and Data Access

**Stage:** Construction — NFR Design
**Unit:** U-1 Foundations and Data Access
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-1-foundations-and-data-access-nfr-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-1-foundations-and-data-access/nfr-design/nfr-design-patterns.md`

> This document records **the logical components this unit's approved design already names** and their integration patterns. It creates no requirement, no decision and no target. Where the workflow's examples — queues, caches, circuit breakers — have no approved source at this unit, that is stated with its reason rather than filled.

---

## 1. The components this unit's approved design names

**Four. Each is read from an approved source. None is invented.**

| # | Component | What it is | What is fixed | What is open |
|---|-----------|-----------|---------------|--------------|
| 1 | **Connection pool** | The `api` container's pool of PostgreSQL connections, implied by the connection posture and by RESILIENCY-10's pool-isolation clause | The `api` container reaches `db` **by service name** over the Compose network; the database port is **never open to `0.0.0.0/0`** | **Pool size, statement timeout, connection ceiling** |
| 2 | **Migration runner** | The mechanism that applies NFR-03's migrations, with reversal scripts where reversal is technically safe | **NFR-03** requires migrations with reversal scripts; **D-P1-29** requires tested reversal scripts where reversal is technically safe and a backup-and-restore runbook for destructive changes | **The migration files and their application** — creation and application remain **under the user's control** |
| 3 | **Health probe** | RESILIENCY-06's two checks: a **shallow** one confirming the `api/` process runs, and a **deep** one verifying PostgreSQL connectivity | **RESILIENCY-06 is Applicable**; load-balancer integration is **N/A** (no load balancer, API gateway or CDN) and synthetic monitoring is **N/A** (no public-facing endpoint) | **The health-endpoint path** |
| 4 | **Log sink** | SECURITY-03's centralized log service with SECURITY-14's append-only or tamper-evident retention | **Structured, correlated, secret-free**: timestamp, correlation ID, level, message; **never** passwords, tokens or personal data. **Append-only or tamper-evident**; **90 days minimum retention**; alerting for repeated authentication failures, privilege escalation and authorization failures | **The log destination, the retention period and the alert channel** |

**Sources.** RESILIENCY-06, RESILIENCY-10, RESILIENCY-12 · SECURITY-03, SECURITY-14 · NFR-03, NFR-09 · D-P1-29, D-P1-31 · SRS §1.1, §1.4, §2.1 · `nfr-requirements.md` §4, §5.4, §8.

---

## 2. How they connect

**In-process and synchronous, with one network hop to the store.**

```
  api  container
  ┌───────────────────────────────────────────────┐
  │                                               │
  │   connection pool ──────┐                     │
  │   migration runner ─────┤                     │
  │   health probe ─────────┤                     │
  │   log sink ─────────────┘                     │
  │                                               │
  │   every failure ──▶  C-15  ──▶  the response  │
  │                                               │
  └───────────────────────┬───────────────────────┘
                          │  Compose network, by service name
                          ▼
                   ┌──────────────┐
                   │  PostgreSQL  │  never open to 0.0.0.0/0
                   └──────────────┘
```

| Integration fact | Position | Source |
|---|---|---|
| **Where the four components live** | All four run **inside the `api` container**. None is a separate service | D-P1-31 · `component-dependency.md` §11 |
| **The one network hop** | The `api` container reaches PostgreSQL **over the Compose network by service name**; the database port is never open to `0.0.0.0/0` | SRS §1.1 · SECURITY-07 · D-P1-31 |
| **Where a failure becomes a response** | **C-15 — one place.** Every failure from the pool, the migration runner or the probe returns through the single global handler, which answers the generic failure with no stack trace, no database message and no internal detail, and releases resources | SECURITY-15 · NFR-07 · `component-methods.md` §1.1, §1.2 · `components.md` C-15 |
| **What does not exist** | **No message bus, no event stream, no webhook and no server-initiated push.** The API never calls `web/` | `component-dependency.md` §6.1, §10, §11 · `components.md` C-14, C-15 |

---

## 3. The components this stage does not introduce

**Each row states what the workflow's category asks about, and why this unit has none.**

| Component | Introduced? | Why |
|---|---|---|
| **Queue / message broker / background worker** | **No** | No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. Every mutating endpoint in the SRS is a synchronous `POST`, and **the letter is rendered per request, returned and discarded** — no letter store, no queue, no batch | SRS §2.1–§2.5 · D-P1-15 · `u-7-…-nfr-requirements.md` §2 |
| **Cache** | **No** | No approved source specifies a cache at any layer. `nfr-requirements.md` §2 records that no sharding, partitioning or read-replica strategy is specified or implied, and U-3's records that **no caching layer, session store or token cache** is specified | `nfr-requirements.md` §2 · `u-3-…-nfr-requirements.md` §3 · SRS §1.2 |
| **Circuit breaker** | **No — not as a component** | RESILIENCY-10's circuit-breaker clause is a **SHOULD** for critical external dependencies, and this unit's only external dependency is PostgreSQL, reached in-process. **No approved source specifies a circuit breaker.** The pattern is recorded in `nfr-design-patterns.md` §2 as applicable-in-principle with no configuration | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| **Bulkhead** | **No — not as a separate component** | The **connection pool** is the only pool the unit has, and RESILIENCY-10's bulkhead clause is satisfied or not by that pool's configuration — **whose size is an open parameter**. No thread pool, worker pool or per-dependency isolation is specified | RESILIENCY-10 · `nfr-requirements.md` §2, §10 |
| **Session store / token denylist / refresh-token mechanism** | **No** | No approved source specifies one. There is **no session table, no token denylist and no refresh-token mechanism**, so there is no session state to lose — and **logout revokes nothing**, which is a recorded design fact of the approved Gate H decision | SRS §2.2 notes · `services.md` §5.4 · `u-3-…-nfr-requirements.md` §4, §10 |
| **Backup component** | **The practice is required; the schedule is open** | RESILIENCY-12 is **Applicable** — automated PostgreSQL backups, a retention policy, encrypted backups at rest, and a documented validation process through test restores. **No schedule, retention period or validation cadence is fixed by any approved source.** **Cross-region replication is documented as not required** — there is no second region (D-P1-32) | RESILIENCY-12 · D-P1-26, D-P1-32 · `nfr-requirements.md` §4, §10 |
| **Secrets manager** | **Not named** | SECURITY-12 says *"use a secrets manager"* and forbids hardcoded credentials. The approved project position is that initial passwords come from **local environment configuration**, `.env.example` is committed and `.env` never is. **No secrets-manager product is named by any approved source** | SECURITY-12 · D-P1-19 · NFR-05 · `nfr-requirements.md` §5.2 |
| **Observability stack** | **The obligations are recorded; no product is named** | RESILIENCY-05 requires metrics, structured logs and a dashboard definition; RESILIENCY-07 requires alarms for **database backup failure** and **error-rate degradation**; SECURITY-14 requires security-event alerting and a monitoring dashboard or alarm configuration. **No observability platform, dashboard tool or alarm channel is named by any approved source** | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `aidlc-state.md` RESILIENCY-05, RESILIENCY-07 |
| **Load balancer / API gateway / CDN** | **No — and SECURITY-02 is N/A project-wide** | No load balancer, API gateway or CDN exists in this project, so the access-logging obligation on network intermediaries has no surface. **Load-balancer health-check integration is N/A** for the same reason | SECURITY-02 · RESILIENCY-06 · `aidlc-state.md` SECURITY-02 |

---

## 4. What this document does not decide

| Not decided | Why |
|---|---|
| **The connection-pool size, statement timeout and connection ceiling** | RESILIENCY-10 requires the timeout; no approved value exists |
| **The backup schedule, retention period and validation cadence** | RESILIENCY-12 requires the practice; no approved source fixes the numbers |
| **The log destination, retention period and alert channel** | SECURITY-03 and SECURITY-14 require the practice; no approved source fixes the values |
| **The health-endpoint path** | RESILIENCY-06 requires the endpoint; no approved source fixes the path |
| **The migration files and their application** | Creation and application remain under the user's control |
| **A retry, backoff or reconnection policy** | D-P1-34 fixes the scenarios, not the mechanism |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one |
| **A secrets-manager product** | SECURITY-12 requires the discipline; no approved source names a product |
| **A circuit breaker, a cache, a queue, a bulkhead or a session store** | No approved source specifies any of them |
| **The index strategy** | SRS §1.2 reason 5 names the paged-list implementation; no approved source names an index |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage names components and integration patterns, never new rules |

---

**End of `logical-components.md` for U-1.**
