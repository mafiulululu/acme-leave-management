# Logical Components — U-3 Access and Accounts

**Stage:** Construction — NFR Design
**Unit:** U-3 Access and Accounts
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-3-access-and-accounts-nfr-design-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-3-access-and-accounts/nfr-design/nfr-design-patterns.md`

> This document records **the logical components this unit's approved design already names** and their integration patterns. It creates no requirement, no decision and no target. Where the workflow's examples — queues, caches, circuit breakers — have no approved source at this unit, that is stated with its reason rather than filled.

---

## 1. The components this unit's approved design names

**One — and it is a deliverable rather than a runtime component.**

| # | Component | What it is | What is fixed | What is open |
|---|-----------|-----------|---------------|--------------|
| 1 | **The shared OpenAPI document** | The initial shared OpenAPI document this unit authors under **D-UG-01**; U-4, U-5, U-6 and U-7 add their own endpoint contracts to it, and U-8 consumes it | **NFR-01** fixes its name, depth and content; **D-UG-01** fixes the authoring unit | **The file path** — no approved decision fixes it |

**No other logical component is named at this unit.** No pool, no probe, no sink, no queue, no cache. The connection pool, migration runner, health probe and log sink are all **U-1's**.

**Sources.** D-UG-01 · NFR-01 · `tech-stack-decisions.md` §3 · `nfr-requirements.md` §8, §10 · `u-1-…-nfr-design/logical-components.md` §1.

---

## 2. How they connect

**In-process and synchronous, with one network hop to the store.**

```
  api  container
  ┌───────────────────────────────────────────────────┐
  │                                                   │
  │   every route ──▶  C-1 / C-2  ──▶  the guard      │
  │                        │                          │
  │                        ▼                          │
  │   S-1 AuthService · S-2 LeaveTypesService         │
  │            │                    │                 │
  │            ▼                    ▼                 │
  │     U-1 repositories      U-2 rules               │
  │            │                                      │
  │   every failure ──▶  C-15  ──▶  the response      │
  │                                                   │
  └───────────────────────┬───────────────────────────┘
                          │  Compose network, by service name
                          ▼
                   ┌──────────────┐
                   │  PostgreSQL  │  never open to 0.0.0.0/0
                   └──────────────┘
```

| Integration fact | Position | Source |
|---|---|---|
| **The guard is on every route** | C-1 and C-2 guard **every route in the system** — the role guard and the ownership guard are not per-endpoint options. That is a design fact, not a load target | `components.md` C-1, C-2 · `nfr-requirements.md` §2, §5.3, §5.4 |
| **Where the services reach** | S-1 and S-2 call **U-1's repositories** and **U-2's rules** directly | `component-dependency.md` §6.1, §10, §11 · `services.md` §5.1, §5.2 |
| **Where a failure becomes a response** | **C-15 — one place**, in U-1 | `components.md` C-15 · `component-methods.md` §1.1, §1.2 |
| **What the unit owns of the contract** | The **initial shared OpenAPI document**; the other API units add their own endpoint contracts to it and U-8 consumes it | D-UG-01 · NFR-01 · `tech-stack-decisions.md` §3 |
| **What does not exist** | **No message bus, no event stream, no webhook and no server-initiated push.** The API never calls `web/` | `component-dependency.md` §6.1, §10, §11 |
| **What the client never does** | The client never participates in the authorisation decision. The gate is **server-side** | SECURITY-06, SECURITY-08 · SRS §2.1, §2.2 |

---

## 3. The components this stage does not introduce

**Each row states what the workflow's category asks about, and why this unit has none.**

| Component | Introduced? | Why |
|---|---|---|
| **Session store** | **No — and the absence is a recorded design fact** | There is **no session table, no token denylist and no refresh-token mechanism**. The system is stateless at the boundary: **logout revokes nothing**, and a token captured before logout stays valid until its normal expiry. No approved source specifies a session store | SRS §2.2 notes · `services.md` §5.4 · `tech-stack-decisions.md` §2 · `nfr-requirements.md` §4, §10 |
| **Queue / message broker / background worker** | **No** | No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. Every mutating endpoint in the SRS is a synchronous `POST` | SRS §2.1–§2.5 · `nfr-requirements.md` §2 |
| **Cache** | **No** | No caching layer, session store or token cache is specified by any approved source. The access checks are per-request and in-process | `components.md` C-1, C-2 · `nfr-requirements.md` §3 |
| **Circuit breaker** | **No — not as a component** | RESILIENCY-10's clause is a SHOULD, and the unit's only external dependency is PostgreSQL, reached in-process through U-1 | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| **Bulkhead** | **No — not as a separate component** | The connection pool is U-1's and is the only pool in the system; its size is an open parameter | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| **Connection pool** | **No** | U-1's. This unit reaches the database only through U-1's repositories | `u-1-…-nfr-design/logical-components.md` §1 |
| **Health probe** | **No** | RESILIENCY-06's shallow and deep probes are U-1's | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §4, §10 |
| **Log sink** | **No** | SECURITY-03's centralized log service and SECURITY-14's append-only retention are U-1's. **This unit contributes the events — repeated authentication failures, privilege escalation, authorization failures — not the infrastructure** | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-requirements.md` §11.1 |
| **Backup component** | **No** | RESILIENCY-12 binds at U-1's store. This unit holds no data of its own | RESILIENCY-12 · `u-1-…-nfr-requirements.md` §11.2 |
| **Secrets manager** | **Not named** | SECURITY-12 says *"use a secrets manager"* and forbids hardcoded credentials. The approved project position is that initial passwords come from **local environment configuration**, `.env.example` is committed and `.env` never is. **No secrets-manager product is named by any approved source** | SECURITY-12 · D-P1-19 · NFR-05 · `nfr-requirements.md` §5.1 |
| **Observability stack** | **No** | RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at U-1, which owns the log sink. **No observability platform, dashboard tool or alarm channel is named by any approved source** | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| **Load balancer / API gateway / CDN** | **No — and SECURITY-02 is N/A project-wide** | No load balancer, API gateway or CDN exists in this project | SECURITY-02 · `aidlc-state.md` SECURITY-02 |

---

## 4. What this document does not decide

| Not decided | Why |
|---|---|
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; no approved decision fixes the path |
| **The token's lifetime** | No approved value; the design fixes only that the cookie's `Max-Age` equals the token's expiry |
| **The rate-limit threshold, window and refusal code** | SECURITY-11 requires rate limiting; no approved source fixes the numbers |
| **The hashing algorithm and its work factor** | SECURITY-12 requires adaptive hashing; no approved value |
| **Whether MFA applies to any role** | SECURITY-12 requires MFA support for administrative accounts; no approved source states whether this project has an administrative tier |
| **The JWT issuer, audience and signing algorithm** | SECURITY-08 requires server-side validation of all four; no approved source fixes the values |
| **The breached-password list and the brute-force mechanism** | SECURITY-12 requires both; no approved source names a source or a mechanism |
| **The CORS origin value** | The **policy** is fixed — only the web container's origin, never `SameSite=None` — but the literal origin is a deployment value |
| **Coverage for `POST /api/auth/logout`** | **Open Item 25.** No story, criterion or checkpoint is created, and this stage does not fill the gap |
| **A session store, token denylist or refresh-token mechanism** | No approved source specifies one; the absence is a recorded Gate H design fact |
| **A queue, a cache, a circuit breaker or a bulkhead** | No approved source specifies any of them |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one; the obligations are U-1's |
| **A secrets-manager product** | SECURITY-12 requires the discipline; no approved source names a product |
| **The index strategy** | SRS §1.2 reason 5 names the paged-list implementation; no approved source names an index |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage names components and integration patterns, never new rules |

---

**End of `logical-components.md` for U-3.**
