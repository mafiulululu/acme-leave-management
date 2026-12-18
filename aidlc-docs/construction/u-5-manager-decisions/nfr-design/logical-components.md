# Logical Components — U-5 Manager Decisions

**Stage:** Construction — NFR Design
**Unit:** U-5 Manager Decisions
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-5-manager-decisions-nfr-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-5-manager-decisions/nfr-design/nfr-design-patterns.md`

> This document records **the logical components this unit's approved design already names** and their integration patterns. It creates no requirement, no decision and no target. Where the workflow's examples — queues, caches, circuit breakers — have no approved source at this unit, that is stated with its reason rather than filled.

---

## 1. The components this unit's approved design names

**None of its own — and the absence is a recorded design fact rather than an omission.**

| # | Component | What it is | What is fixed | What is open |
|---|-----------|-----------|---------------|--------------|
| — | **None** | The unit's structural choice is **every check inside the transaction**, and the transaction is a **code-level construct**, not an infrastructure component. The row lock, the sufficiency check, the overlap check, the decision write and the balance increment all execute inside **T-2**, which the approved design places in `ManagerService.approve` | **T-2's order and its contents** — open, lock, check, write, increment — are fixed by the approved design. **Rejection is explicitly not a transaction** | **The isolation level, lock-wait timeout, deadlock-retry count and statement timeout** — RESILIENCY-10 requires explicit timeouts; no approved source fixes any of them |

**Why the absence is a design fact.** The workflow's Logical Components category asks about infrastructure components and their integration patterns. At this unit the concurrency and integrity mechanism the approved design names is the **explicit `SELECT … FOR UPDATE` row lock taken inside T-2** — a statement, not a component. The lock is acquired through **U-1's connection pool**, which is U-1's component, and the balance row it locks is written through **U-1's `LeaveBalanceRepository.incrementUsedDays`**, which is U-1's repository. The unit introduces **no pool, no queue, no cache, no breaker and no sink of its own**.

**Sources.** SRS §1.2 reason 1 · `services.md` §5.2 · `tech-stack-decisions.md` §3 · `unit-of-work.md` §6.3.5 · `nfr-requirements.md` §3, §7, §10 · `u-1-…-nfr-design/logical-components.md` §1.

---

## 2. How they connect

**In-process and synchronous, with one network hop to the store — and the whole unit's work happens inside one transaction.**

```
  api  container
  ┌───────────────────────────────────────────────────────────────┐
  │                                                               │
  │   request ──▶  U-3's role guard  ──▶  S-5  ManagerService     │
  │                                          │                    │
  │                                          ▼                    │
  │                              ┌───────────────────────┐        │
  │                              │  T-2  Approval        │        │
  │                              │                       │        │
  │                              │  1. SELECT … FOR UPDATE│       │
  │                              │     on the balance    │       │
  │                              │  2. sufficiency check │◀ U-2  │
  │                              │  3. overlap check     │◀ U-2  │
  │                              │  4. write the decision│       │
  │                              │  5. increment used_days│      │
  │                              │                       │        │
  │                              │  any failure ──▶ ROLLBACK      │
  │                              └───────────┬───────────┘        │
  │                                          │                    │
  │   every failure ──▶  C-15  ──▶  the response                 │
  │                                                               │
  │   ✗  rejection writes no balance and opens no transaction     │
  └───────────────────────────────┬───────────────────────────────┘
                                  │  Compose network, by service name
                                  ▼
                           ┌──────────────┐
                           │  PostgreSQL  │  never open to 0.0.0.0/0
                           └──────────────┘
```

| Integration fact | Position | Source |
|---|---|---|
| **Where the services reach** | S-5 calls **U-1's repositories** and **U-2's rules** directly | `component-dependency.md` §6.1, §10, §11 · `services.md` §5.2 |
| **What wraps the write** | **T-2 Approval** — the row lock, both checks, the decision write and the balance increment all sit inside it, and **any failure rolls the whole transaction back** | `services.md` §5.2 · `tech-stack-decisions.md` §3 · `unit-of-work.md` §6.3.5 · `nfr-requirements.md` §7 |
| **What serialises concurrent approvals** | The explicit **`SELECT … FOR UPDATE` row lock** on the balance, taken as T-2's first step. Concurrent approvals queue on the same row, so the balance cannot go below zero | SRS §1.2 reason 1 · INV-3 · `services.md` §5.2 · `nfr-requirements.md` §3 |
| **The one write, from one place** | `LeaveBalanceRepository.incrementUsedDays` is called from **exactly one place** — S-5's `approve`. No other code path in the system writes `used_days` | `services.md` §5.2 · `nfr-requirements.md` §7 |
| **Where a failure becomes a response** | **C-15 — one place**, in U-1. A refused decision answers through it with no stack trace, no database message and no internal detail | `components.md` C-15 · `component-methods.md` §1.1, §1.2 · SECURITY-15 |
| **The guard** | **U-3's** role guard, consumed here. The object-level rule is this unit's own: `assertDecidableBy` refuses a manager deciding their own request with **409, not 403** | SECURITY-06, SECURITY-08 · INV-5 · `component-methods.md` §13 |
| **What does not exist** | **No message bus, no event stream, no webhook and no server-initiated push.** The API never calls `web/` | `component-dependency.md` §6.1, §10, §11 |
| **What rejection does not do** | **Rejection is explicitly not a transaction.** It writes the decision fields and **no balance**, so it cannot leave a balance inconsistent | `services.md` §5.2 · `unit-of-work.md` §6.3.5 |

---

## 3. The components this stage does not introduce

**Each row states what the workflow's category asks about, and why this unit has none.**

| Component | Introduced? | Why |
|---|---|---|
| **Queue / message broker / background worker** | **No** | No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. Every mutating endpoint in the SRS is a synchronous `POST` — the decision is taken and answered in the request | SRS §2.1–§2.5 · D-P1-15 · `nfr-requirements.md` §2 |
| **Cache** | **No** | No approved source specifies a cache at any layer. The unit's concurrency answer is the **row lock**, not a cache — and a cache would be actively wrong for a balance that must be read under lock | SRS §1.2 reason 1 · `services.md` §5.2 · `nfr-requirements.md` §3 |
| **Circuit breaker** | **No — not as a component** | RESILIENCY-10's clause is a SHOULD and the unit's only external dependency is PostgreSQL, reached in-process through U-1 | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| **Bulkhead** | **No — not as a separate component** | The connection pool is U-1's and is the only pool in the system; its size is an open parameter. **No per-transaction isolation or worker pool is specified** | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| **Connection pool** | **No** | U-1's. The row lock is acquired through it, but the pool is not this unit's component | `u-1-…-nfr-design/logical-components.md` §1 |
| **Health probe** | **No** | RESILIENCY-06's shallow and deep probes are U-1's | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §4, §10 |
| **Log sink** | **No** | SECURITY-03's centralized log service and SECURITY-14's append-only retention are U-1's. **No log line is invented at this unit** | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-requirements.md` §11.1 |
| **Session store / token denylist / refresh-token mechanism** | **No** | No approved source specifies one, and the unit holds no session state | SRS §2.2 notes · `services.md` §5.4 · `u-3-…-nfr-requirements.md` §4, §10 |
| **Backup component** | **No** | RESILIENCY-12 binds at U-1's store. The unit writes through U-1's repositories and holds no data of its own | RESILIENCY-12 · `u-1-…-nfr-requirements.md` §11.2 |
| **Secrets manager** | **Not named, and not applicable** | The unit handles no credential; the discipline binds at U-1 and U-3 | SECURITY-12 · D-P1-19 · `nfr-requirements.md` §11.1 |
| **Observability stack** | **No** | RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at U-1 | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| **Load balancer / API gateway / CDN** | **No — and SECURITY-02 is N/A project-wide** | No load balancer, API gateway or CDN exists in this project | SECURITY-02 · `aidlc-state.md` SECURITY-02 |

---

## 4. What this document does not decide

| Not decided | Why |
|---|---|
| **The transaction isolation level** | No approved value; the row lock, not the isolation level, is the approved mechanism |
| **The lock-wait timeout, deadlock-retry count and statement timeout** | RESILIENCY-10 requires explicit timeouts; no approved source fixes any value |
| **The exact call count of `incrementUsedDays` per approval** | Derived from the approved signature and the split row's not-null `balance_id`; no approved source states the count explicitly. **The total movement is fixed by INV-8 either way** |
| **The default `pageSize` and its maximum** | No approved value |
| **Which sort fields the team list accepts** | SRS §2.1 requires sortability; no approved source names a field |
| **The order of the non-pending rows behind "pending first"** | SRS §2.4 fixes pending first; no approved source fixes what orders the rest |
| **The team list row's employee identity** | Open Item 27 item 6 — no approved source states it |
| **What the endpoint answers when a touched year has no balance row** | Carried from U-4 — no refusal is invented |
| **`DomainError`'s status mapping** | Carried from U-2 — Open Item 27 item 2 |
| **Which statuses block the overlap re-check** | Carried from U-2 — Open Item 27 item 7; **the user's call** |
| **The index strategy** | Carried from U-6 — no approved source names an index |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **A queue, a cache, a circuit breaker, a bulkhead or a session store** | No approved source specifies any of them |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one; the obligations are U-1's |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage names components and integration patterns, never new rules |

---

**End of `logical-components.md` for U-5.**
