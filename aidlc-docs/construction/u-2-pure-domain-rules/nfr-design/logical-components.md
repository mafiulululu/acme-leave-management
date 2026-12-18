# Logical Components — U-2 Pure Domain Rules

**Stage:** Construction — NFR Design
**Unit:** U-2 Pure Domain Rules
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-2-pure-domain-rules-nfr-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-2-pure-domain-rules/nfr-design/nfr-design-patterns.md`

> This document records **the logical components this unit's approved design already names** and their integration patterns. It creates no requirement, no decision and no target. At this unit the answer to "which components" is **none** — and that is recorded with its reason rather than filled.

---

## 1. The components this unit's approved design names

**None.**

The unit is five files under `domain/`, all named by `components.md`:

| File | Component |
|------|-----------|
| `domain/working-days.ts` | C-9 Working-Day Engine |
| `domain/year-split.ts` | C-9 Working-Day Engine |
| `domain/balance-rules.ts` | C-10 Balance Engine |
| `domain/overlap-rules.ts` | C-11 Overlap Engine |
| `domain/lifecycle-rules.ts` | C-12 Request Lifecycle |

**No approved source names a queue, a cache, a pool, a probe, a sink or any other logical component at this unit.** This stage introduces none.

**Why this is a design fact and not an omission.** `component-dependency.md` §11 constraint 2 **forbids a file under `domain/` importing the framework, the database or a repository**. A module that may import nothing external cannot hold a component that requires one. The absence is the unit's defining structural choice, and it is what makes NFR-15's "unit tests run away from the database and the network" **structurally true** here rather than merely intended.

**Sources.** `components.md` C-9…C-12 · `component-dependency.md` §11 constraint 2 · D-1 · NFR-15 · `tech-stack-decisions.md` §1, §2 · `unit-of-work.md` §6.3.2.

---

## 2. How they connect

**A synchronous in-process function call, and nothing else.**

```
  service  (S-1 … S-7, in api/)
  ┌─────────────────────────────────────┐
  │                                     │
  │   import { … } from 'domain/…'      │
  │            │                        │
  │            ▼                        │
  │   ┌───────────────────────────┐     │
  │   │  domain/*.ts              │     │
  │   │  pure functions over      │     │
  │   │  in-memory values         │     │
  │   │  no I/O · no state        │     │
  │   │  no connection            │     │
  │   └─────────────┬─────────────┘     │
  │                 │                   │
  │        value  ◀─┴─▶  typed error    │
  │                                     │
  │   typed error ──▶  C-15  ──▶ response │
  └─────────────────────────────────────┘
```

| Integration fact | Position | Source |
|---|---|---|
| **How the unit is reached** | The services import the rule modules and call them **directly**. There is no interface, no adapter and no indirection layer | `component-dependency.md` §11 · `components.md` C-9…C-12 · `services.md` §4, §5 |
| **What comes back** | A **value**, or a **typed domain error** — `ValidationError`, `ConflictError` or `DomainError`. The rules never choose a status code | `component-methods.md` conventions 2 and 3 · `nfr-requirements.md` §5, §7 |
| **Where a failure becomes a response** | **C-15**, in U-1 — the single place a failure becomes a response | `components.md` C-15 · `component-methods.md` §1.1, §1.2 |
| **What the unit reaches** | **Nothing.** No network, no connection, no file, no clock the unit owns | `component-dependency.md` §11 constraint 2 · `components.md` C-9…C-12 |
| **What does not exist** | **No message bus, no event stream, no webhook and no server-initiated push** | `component-dependency.md` §6.1, §10, §11 |
| **The two checkpoints that run here** | **QA-090** `qa_e03_s8_exactly_four_statuses` and **QA-150** `qa_e04_s10_decider_never_equals_owner` — the register's two `*(model)*` rows — run in **this** unit, **with no database and no network**. They do **not** run in U-9 | `unit-of-work.md` §6.2, §6.3.2 · `qa-checkpoints.md` §2 · `nfr-requirements.md` §8 |

---

## 3. The components this stage does not introduce

**Each row states what the workflow's category asks about, and why this unit has none.**

| Component | Introduced? | Why |
|---|---|---|
| **Queue / message broker / background worker** | **No** | No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system, and the unit's rules are called synchronously by the services | SRS §2.1–§2.5 · `components.md` C-9…C-12 |
| **Cache** | **No** | No approved source specifies a cache at any layer. The year-split's stability is a **property** (PBT-04), not a cache | PBT-04 · `business-logic-model.md` §7 · `nfr-requirements.md` §3 |
| **Circuit breaker** | **No** | There is no dependency to break. RESILIENCY-10's clause is a SHOULD for critical external dependencies and the unit has none | RESILIENCY-10 · `component-dependency.md` §11 constraint 2 |
| **Bulkhead** | **No** | The unit shares no mutable resource and holds no pool. The connection pool is U-1's | RESILIENCY-10 · `nfr-requirements.md` §4 |
| **Connection pool** | **No** | The unit opens no connection. The pool is U-1's, and its size is an open parameter there | `component-dependency.md` §11 constraint 2 · `u-1-…-nfr-design/logical-components.md` §1 |
| **Health probe** | **No** | The unit exposes no process and no dependency. RESILIENCY-06's shallow and deep probes are U-1's | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §11.2 |
| **Log sink** | **No** | The rules produce no log line — they carry no text and produce no screen. SECURITY-03's centralized log service is U-1's boundary | NFR-09 · SECURITY-03 · `nfr-requirements.md` §5, §9 |
| **Session store / token denylist / refresh-token mechanism** | **No** | No approved source specifies one at any unit, and a pure rule module has no session concept | SRS §2.2 notes · `services.md` §5.4 · `u-3-…-nfr-requirements.md` §4, §10 |
| **Backup component** | **No** | RESILIENCY-12's automated PostgreSQL backup, retention, encryption and test-restore validation bind at U-1's store. The unit holds no data | RESILIENCY-12 · `u-1-…-nfr-requirements.md` §11.2 |
| **Secrets manager** | **Not named, and not applicable** | SECURITY-12's secrets discipline binds at U-1 and U-3, which hold credentials. The unit handles none | SECURITY-12 · D-P1-19 · `nfr-requirements.md` §5 |
| **Observability stack** | **No** | RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are project-level obligations allocated at U-1. The unit emits no metric and no log | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| **Migration runner** | **No** | NFR-03's migrations and D-P1-29's reversal scripts bind at U-1's store. The unit holds no schema | NFR-03 · D-P1-29 · `u-1-…-nfr-design/logical-components.md` §1 |

---

## 4. What this document does not decide

| Not decided | Why |
|---|---|
| **A maximum request duration** | D-P1-13 records that none is specified |
| **A complexity bound or a cache for the year-split** | No approved source states one |
| **Which statuses block an overlap** | Open Item 27 item 7 — no approved source enumerates them; **the user's call** |
| **`DomainError`'s status mapping** | `component-methods.md` §1.2's typed-error table does not list it — Open Item 27 item 2 |
| **The PBT-01 "Testable Properties" section** | The approved Functional Design artefacts are preserved unchanged by the user's authorization; the gap is **reported**, not filled |
| **The PBT generator definitions** | PBT-07 binds at Code Generation |
| **The test-runner choice** | Construction-stage implementation detail |
| **A queue, a cache, a circuit breaker, a bulkhead, a pool, a probe, a sink or a session store** | No approved source specifies any of them, and the unit has no dependency to attach one to |
| **A log line, a metric or a trace from `domain/`** | The unit produces no text and carries no observability surface |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage names components and integration patterns, never new rules |

---

**End of `logical-components.md` for U-2.**
