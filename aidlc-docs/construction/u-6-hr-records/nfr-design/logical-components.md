# Logical Components — U-6 HR Records

**Stage:** Construction — NFR Design
**Unit:** U-6 HR Records
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-6-hr-records-nfr-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-6-hr-records/nfr-design/nfr-design-patterns.md`

> This document records **the logical components this unit's approved design already names** and their integration patterns. It creates no requirement, no decision and no target. Where the workflow's examples — queues, caches, circuit breakers — have no approved source at this unit, that is stated with its reason rather than filled.

---

## 1. The components this unit's approved design names

**None of its own — and the absence is a recorded design fact rather than an omission.**

| # | Component | What it is | What is fixed | What is open |
|---|-----------|-----------|---------------|--------------|
| — | **None** | The unit's structural choice is **read-only**, and read-only is a **code-level property**, not an infrastructure component. The connection pool the query runs through is **U-1's**. **No queue, cache, probe or sink is named at this unit** | **The absence of `HrService.approve` and `HrService.reject`** — D-P1-39 grants HR no approval authority, PRD §3 authorises exactly three roles, and **QA-208 proves the HR officer has no write route**. **The query-driven filter model** — `employeeId?`, `status?`, `year?`, `leaveTypeId?` — is fixed by the approved design | **The default `pageSize` and its maximum**, **the sort fields and default order**, and **the index strategy** — none is fixed by any approved source |

**Why the absence is a design fact.** The workflow's Logical Components category asks about infrastructure components and their integration patterns. At this unit the security mechanism the approved design names is **read-only by construction** — the unit holds no write accessor at all — which is a structural property of the service, not a component. The unit reaches the database only through **U-1's repositories**, and the paged result is bounded by **`PagedResult<T>`**, which is a response shape rather than an infrastructure element. The unit introduces **no pool, no queue, no cache, no breaker and no sink of its own**.

**Sources.** `tech-stack-decisions.md` §2 · `services.md` §4.6 · `components.md` C-7 · D-P1-39 · PRD §3 · QA-208 · `nfr-requirements.md` §2, §5.1, §10 · `u-1-…-nfr-design/logical-components.md` §1.

---

## 2. How they connect

**In-process and synchronous, with one network hop to the store — and no write path anywhere in the unit.**

```
  api  container
  ┌────────────────────────────────────────────────────────────┐
  │                                                            │
  │   request ──▶  U-3's role guard  ──▶  S-6  HrService       │
  │                    │                      │                │
  │                    │  401 → 403            │  reads only    │
  │                    │  deny by default      │                │
  │                    ▼                      ▼                │
  │                                   U-1 repositories         │
  │                                                            │
  │   query ──▶  employeeId? · status? · year? · leaveTypeId?  │
  │                        │                                   │
  │                        ▼                                   │
  │          PagedResult<LeaveRequestSummary>                  │
  │          PagedResult<LeaveBalanceView>                     │
  │                                                            │
  │   remainingDays ──▶  U-2  BalanceEngine.remaining          │
  │                                                            │
  │   every failure ──▶  C-15  ──▶  the response               │
  │                                                            │
  │   ✗  no write route, no transaction, no used_days write    │
  └────────────────────────────┬───────────────────────────────┘
                               │  Compose network, by service name
                               ▼
                        ┌──────────────┐
                        │  PostgreSQL  │  never open to 0.0.0.0/0
                        └──────────────┘
```

| Integration fact | Position | Source |
|---|---|---|
| **Where the services reach** | S-6 calls **U-1's repositories** directly. The only domain-rule call beyond the repositories is **`BalanceEngine.remaining`** | `component-dependency.md` §6.1, §10, §11 · `services.md` §4.6 · `nfr-requirements.md` §6 |
| **What wraps the work** | **Nothing — the unit owns no transaction.** A query either returns its paged result or fails | `unit-of-work.md` §6.3.6 · `services.md` §4.6 · `nfr-requirements.md` §4 |
| **Where a failure becomes a response** | **C-15 — one place**, in U-1. A refused read answers through it with no stack trace, no database message and no internal detail | `components.md` C-15 · `component-methods.md` §1.1, §1.2 · SECURITY-15 |
| **The guard** | **U-3's role guard**, consumed here. It authenticates first (**401**), then checks the role (**403**); a route with no declared role is refused — **deny by default** | SECURITY-06, SECURITY-08 · `components.md` C-1, C-2 · `component-methods.md` §3 · `nfr-requirements.md` §5.2 |
| **What authorises the widest read in the system** | **The role, not a per-record ownership check.** `getAnyRequest` calls **no `IdentityService.assertOwns`**, because SR-16 grants the HR officer read access to every employee's records, so there is no ownership restriction for this role to enforce | SR-16 · SRS §2.5 · `component-methods.md` §8 · `services.md` §4.6 · `nfr-requirements.md` §5.2 |
| **What the unit contributes to the contract** | It adds its own endpoint contracts to the shared OpenAPI document authored by U-3 under D-UG-01 — for `GET /api/hr/leave-requests`, `GET /api/hr/leave-requests/:id` and `GET /api/hr/balances`. **The file path is not fixed by any approved decision** | D-UG-01 · NFR-01 · `unit-of-work-dependency.md` §3.3 · `nfr-requirements.md` §8 |
| **What does not exist** | **No message bus, no event stream, no webhook and no server-initiated push.** The API never calls `web/` | `component-dependency.md` §6.1, §10, §11 |
| **What the unit cannot do** | **It cannot write.** There is no `HrService.approve` and no `HrService.reject`, and no code path in this unit writes `used_days` | D-P1-39 · PRD §3 · QA-208 · `services.md` §4.6 · `nfr-requirements.md` §5.1 |

---

## 3. The components this stage does not introduce

**Each row states what the workflow's category asks about, and why this unit has none.**

| Component | Introduced? | Why |
|---|---|---|
| **Queue / message broker / background worker** | **No** | No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system, and a read-only query service has nothing to enqueue | SRS §2.1–§2.5 · `nfr-requirements.md` §2 |
| **Cache** | **No** | No approved source specifies a cache at any layer. The unit reads live, paged results | SRS §1.2 reason 5 · `nfr-requirements.md` §3 |
| **Circuit breaker** | **No — not as a component** | RESILIENCY-10's clause is a SHOULD and the unit's only external dependency is PostgreSQL, reached in-process through U-1 | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| **Bulkhead** | **No — not as a separate component** | The connection pool is U-1's and is the only pool in the system; its size is an open parameter | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| **Connection pool** | **No** | U-1's. This unit reaches the database only through U-1's repositories | `u-1-…-nfr-design/logical-components.md` §1 |
| **Health probe** | **No** | RESILIENCY-06's shallow and deep probes are U-1's | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §4, §10 |
| **Log sink** | **No** | SECURITY-03's centralized log service and SECURITY-14's append-only retention are U-1's. **No log line is invented at this unit**, and no personal datum is written to one | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-requirements.md` §11.1 |
| **Session store / token denylist / refresh-token mechanism** | **No** | No approved source specifies one, and the unit holds no session state | SRS §2.2 notes · `services.md` §5.4 · `u-3-…-nfr-requirements.md` §4, §10 |
| **Backup component** | **No** | RESILIENCY-12 binds at U-1's store. The unit holds no data of its own | RESILIENCY-12 · `u-1-…-nfr-requirements.md` §11.2 |
| **Secrets manager** | **Not named, and not applicable** | The unit handles no credential; the discipline binds at U-1 and U-3 | SECURITY-12 · D-P1-19 · `nfr-requirements.md` §11.1 |
| **Observability stack** | **No** | RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at U-1 | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| **Load balancer / API gateway / CDN** | **No — and SECURITY-02 is N/A project-wide** | No load balancer, API gateway or CDN exists in this project | SECURITY-02 · `aidlc-state.md` SECURITY-02 |
| **Search index / full-text configuration** | **No — and its absence is an unresolved approved-source conflict** | E-06-S10's AC-1 and QA-228/QA-229 require a search surface, but the approved query carries no name field and `components.md` §7.1 SR-20 records that **no separate search surface was added**. **No search index is named by any approved source, and none is invented** — Open Item 27 item 5 | E-06-S10 · QA-228, QA-229 · `components.md` §7.1 SR-20 · `nfr-requirements.md` §8.1, §10 |

---

## 4. What this document does not decide

| Not decided | Why |
|---|---|
| **The search parameter, its matching rule and the column it matches** | E-06-S10 and QA-228/QA-229 require a search, but the approved query carries no name field and `components.md` §7.1 SR-20 records that no separate search surface was added — Open Item 27 item 5; **the user's call** |
| **Whether the HR list row carries the employee's identity** | The approved summary shapes carry no employee id, yet SRS §2.5 requires an every-employee list filterable by employee — Open Item 27 item 6 |
| **The story assignment behind QA-231** | E-06-S10's AC-4 is checkpointed against a **manager** endpoint owned by U-5, while the story is assigned to U-6 under the AC-1-surface rule. **The assignment is approved and unchanged** |
| **The default `pageSize` and its maximum** | No approved value |
| **Which sort fields the HR lists accept, and the default order** | SRS §2.1 requires sortability; no approved source names a field |
| **The index strategy** | SRS §1.2 reason 5 names the paged-list implementation; no approved source names an index |
| **`DomainError`'s status mapping** | Carried from U-2 — Open Item 27 item 2 |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; no approved decision fixes the path |
| **A queue, a cache, a circuit breaker, a bulkhead or a session store** | No approved source specifies any of them |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one; the obligations are U-1's |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage names components and integration patterns, never new rules |

---

**End of `logical-components.md` for U-6.**
