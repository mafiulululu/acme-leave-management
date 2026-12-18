# Logical Components — U-4 Employee Leave

**Stage:** Construction — NFR Design
**Unit:** U-4 Employee Leave
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-4-employee-leave-nfr-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-4-employee-leave/nfr-design/nfr-design-patterns.md`

> This document records **the logical components this unit's approved design already names** and their integration patterns. It creates no requirement, no decision and no target. Where the workflow's examples — queues, caches, circuit breakers — have no approved source at this unit, that is stated with its reason rather than filled.

---

## 1. The components this unit's approved design names

**One — and it is a boundary component rather than infrastructure.**

| # | Component | What it is | What is fixed | What is open |
|---|-----------|-----------|---------------|--------------|
| 1 | **The validation pipe** | The boundary component that validates every request body before it reaches a rule or a repository, and that owns the **422 contract** | **The server is the validator** — NFR-07 and SECURITY-05 both make it so. A validation failure answers **422 with a `field`**. **No client-side rule is invented** | **The request body size limit and the field-length ceilings** — SECURITY-05 requires both; no approved value exists |

**No other logical component is named at this unit.** No queue, no cache, no pool, no probe, no sink. The connection pool, migration runner, health probe and log sink are all **U-1's**.

**Sources.** `tech-stack-decisions.md` §2 · SECURITY-05 · NFR-07 · `component-methods.md` §1.1 · `nfr-requirements.md` §5.1, §5.2, §10 · `u-1-…-nfr-design/logical-components.md` §1.

---

## 2. How they connect

**In-process and synchronous, with one network hop to the store.**

```
  api  container
  ┌───────────────────────────────────────────────────────┐
  │                                                       │
  │   request ──▶  validation pipe  ──▶  422 + field      │
  │                      │                                │
  │                      ▼                                │
  │   S-3 EmployeeRequestsService · S-4 EmployeeBalances  │
  │          │                          │                 │
  │          ▼                          ▼                 │
  │    U-1 repositories            U-2 rules              │
  │          │                                            │
  │    T-1 Submission · T-3 Cancellation                  │
  │          │                                            │
  │   every failure ──▶  C-15  ──▶  the response          │
  │                                                       │
  │   ✗  no code path in this unit writes used_days       │
  └───────────────────────┬───────────────────────────────┘
                          │  Compose network, by service name
                          ▼
                   ┌──────────────┐
                   │  PostgreSQL  │  never open to 0.0.0.0/0
                   └──────────────┘
```

| Integration fact | Position | Source |
|---|---|---|
| **Where validation happens** | At the **boundary**, before the body reaches a rule or a repository. The pipe is what makes the 422 contract this unit's | `tech-stack-decisions.md` §2 · `component-methods.md` §1.1 · `nfr-requirements.md` §5.1 |
| **Where the services reach** | S-3 and S-4 call **U-1's repositories** and **U-2's rules** directly | `component-dependency.md` §6.1, §10, §11 · `services.md` §4.3, §4.4, §4.5 |
| **What wraps the writes** | **T-1 Submission** and **T-3 Cancellation** — a failed check rolls the whole transaction back | `services.md` §4.3, §4.5 · `unit-of-work.md` §6.3.4 |
| **Where a failure becomes a response** | **C-15 — one place**, in U-1 | `components.md` C-15 · `component-methods.md` §1.1, §1.2 |
| **The guard** | **U-3's** — the ownership guard, consumed here. An employee reads and writes only their own requests and balance | SECURITY-08 · SRS §2.1, §2.3 · `component-methods.md` §3, §4 |
| **What does not exist** | **No message bus, no event stream, no webhook and no server-initiated push.** The API never calls `web/` | `component-dependency.md` §6.1, §10, §11 |

---

## 3. The components this stage does not introduce

**Each row states what the workflow's category asks about, and why this unit has none.**

| Component | Introduced? | Why |
|---|---|---|
| **Queue / message broker / background worker** | **No** | No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. Every mutating endpoint in the SRS is a synchronous `POST`, and the letter is rendered per request, returned and discarded | SRS §2.1–§2.5 · D-P1-15 · `u-7-…-nfr-requirements.md` §2 |
| **Cache** | **No** | No approved source specifies a cache at any layer. The unit's structural choice is **one shared calculation path**, not a cache | `tech-stack-decisions.md` §3 · `nfr-requirements.md` §3 |
| **Circuit breaker** | **No — not as a component** | RESILIENCY-10's clause is a SHOULD and the unit's only external dependency is PostgreSQL, reached in-process through U-1 | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| **Bulkhead** | **No — not as a separate component** | The connection pool is U-1's and is the only pool in the system; its size is an open parameter | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| **Connection pool** | **No** | U-1's. This unit reaches the database only through U-1's repositories | `u-1-…-nfr-design/logical-components.md` §1 |
| **Health probe** | **No** | RESILIENCY-06's shallow and deep probes are U-1's | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §4, §10 |
| **Log sink** | **No** | SECURITY-03's centralized log service and SECURITY-14's append-only retention are U-1's. **No log line is invented at this unit**, and no personal datum is written to one | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-requirements.md` §11.1 |
| **Session store / token denylist / refresh-token mechanism** | **No** | No approved source specifies one, and the unit holds no session state | SRS §2.2 notes · `services.md` §5.4 · `u-3-…-nfr-requirements.md` §4, §10 |
| **Backup component** | **No** | RESILIENCY-12 binds at U-1's store. The unit writes through U-1's repositories and holds no data of its own | RESILIENCY-12 · `u-1-…-nfr-requirements.md` §11.2 |
| **Secrets manager** | **Not named, and not applicable** | The unit handles no credential; the discipline binds at U-1 and U-3 | SECURITY-12 · D-P1-19 · `nfr-requirements.md` §11.1 |
| **Observability stack** | **No** | RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at U-1 | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| **Load balancer / API gateway / CDN** | **No — and SECURITY-02 is N/A project-wide** | No load balancer, API gateway or CDN exists in this project | SECURITY-02 · `aidlc-state.md` SECURITY-02 |

---

## 4. What this document does not decide

| Not decided | Why |
|---|---|
| **The request body size limit and field-length ceilings** | SECURITY-05 requires both; no approved value |
| **The default `pageSize` and its maximum** | No approved value |
| **Which sort fields the lists accept** | SRS §2.1 requires sortability; no approved source names a field |
| **A rate limit or debounce on the preview endpoint** | No approved source places one |
| **What the endpoint answers when a touched year has no balance row** | INV-2 makes it a seed precondition and SR-06 gives no runtime insert path; **no refusal is invented** |
| **Why `preview` reads `LeaveRequestRepository.listByEmployee`** | `services.md` §4.3 lists the read but no `Calls` row explains it |
| **`DomainError`'s status mapping** | Carried from U-2 — Open Item 27 item 2 |
| **Which statuses block an overlap** | Carried from U-2 — Open Item 27 item 7; **the user's call** |
| **The index strategy** | Carried from U-6 — no approved source names an index |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **A queue, a cache, a circuit breaker, a bulkhead or a session store** | No approved source specifies any of them |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one; the obligations are U-1's |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage names components and integration patterns, never new rules |

---

**End of `logical-components.md` for U-4.**
