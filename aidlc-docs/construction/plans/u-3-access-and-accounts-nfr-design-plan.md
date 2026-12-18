# NFR Design Plan — U-3 Access and Accounts

**Stage:** Construction — NFR Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-design.md`
**Authorized by:** the user's NFR Design authorization of 2026-12-15 — all nine units, one continuous execution, no per-unit approval stop.
**Unit slug:** `u-3-access-and-accounts`. The workflow's `{unit-name}` placeholder is not fixed by any approved document; this slug is a **directory-placement choice only**, identical to the one the Functional Design and NFR Requirements plans used.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | Sign-in, the role and ownership boundary every route passes, and the leave-type reference data |
| **Owns** | **C-1** Auth · **C-2** Identity & Access · **C-3** Leave Types · **S-1** `AuthService` · **S-2** `LeaveTypesService` |
| **Owns the document** | The initial shared OpenAPI document — D-UG-01 |
| **Transactions** | *(none)* |
| **Depends on** | U-1, U-2 |
| **Gate F baseline** | 4 stories · 19 acceptance criteria · 19 numbered checkpoints **plus the 5 §6 inactive-account rows QA-192a…QA-192e = 24 checkpoint rows** |
| **Unit boundary conditions** | 16 — `unit-of-work.md` §6.3.3 |
| **The NFR design weight this unit carries** | **The security boundary.** It is where SECURITY-06, SECURITY-08, SECURITY-11 and SECURITY-12 land in full, where the rate-limit and token-lifetime parameters sit, and where the system's two named misuse scenarios are answered. It is also where the recorded **absence** of a session store, token denylist and refresh mechanism becomes a design fact rather than an omission |
| **Carries** | **Open Item 25** — the `POST /api/auth/logout` coverage gap, stated and **not filled** |

**Step 1 sources read.** `aidlc-docs/construction/u-3-access-and-accounts/nfr-requirements/nfr-requirements.md` (all 237 lines) and `tech-stack-decisions.md` (all 117 lines) · `aidlc-docs/construction/u-3-access-and-accounts/functional-design/business-logic-model.md`, `business-rules.md` · `aidlc-docs/inception/requirements/requirements.md` §6.1–§6.4, §8 · `aidlc-docs/inception/requirements/srs.md` §2.1, §2.2, §3.1, §7.4 · `aidlc-docs/inception/plans/execution-plan.md` NFR Design rationale · `aidlc-docs/aidlc-state.md` SECURITY-01…15, RESILIENCY-01…15, PBT-01…10, the eight closed resiliency decision points · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/security/baseline/security-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/resiliency/baseline/resiliency-baseline.md`.

**The execution-plan rationale this stage is executing.** `execution-plan.md` line 209 records NFR Design as **EXECUTE** — *"It is where the NFR patterns are written into the design and where the enabled extension baselines are given their concrete form — the security controls, the structured-logging and correlation-ID scheme, the fail-closed error handling (SECURITY-15), and the health-check and backup-restore designs."* At this unit the **security controls** half of that sentence is the whole weight; the health-check and backup-restore halves bind at U-1.

---

## 2. Steps

- [x] **Step 1** — Analyze NFR Requirements
- [x] **Step 2** — Create this plan
- [x] **Step 3** — Generate context-appropriate questions (§3 below), evaluating **all five MANDATORY categories**
- [x] **Step 4** — Store this plan
- [x] **Step 5** — Collect and analyze answers (§3 — every answer is read from an approved source, or is recorded as an open parameter with no approved value)
- [x] **Step 6** — Generate the two mandatory artefacts (§4)
- [ ] **Steps 7–9** — completion message, explicit approval, audit/state recording. **Held at the nine-unit boundary** by the user's authorization; the single completion report is issued once, after U-9.

---

## 3. Questions and answers

Every question below was generated against the workflow's **five MANDATORY categories**. **No category is skipped** — each carries a stated reason where its answer is "no approved source states one". **No question is left unanswered** and **no answer invents a pattern, a target or a threshold**.

### 3.1 Resilience Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 1 | What fault-tolerance approach does this unit carry? | **Fail closed at the boundary, with no partial result.** The sign-in path answers either the success shape or a refusal; it never answers a partially-authenticated result. An inactive account and a bad credential produce the **identical 401**, so no state is disclosed through the refusal. The unit holds **no state of its own** to lose | SRS §2.2 · `component-methods.md` §3 · `nfr-requirements.md` §4, §5 |
| 2 | Is there a retry strategy? | **No approved source states one, and none is invented.** The three named local resiliency scenarios — restarting a stopped application container, handling temporary database unavailability, verifying reconnection — are scenarios, not a retry policy, and the **reconnection mechanism is an open parameter carried from U-1** | D-P1-34 · RESILIENCY-10 · `u-1-…-nfr-design-plan.md` Q2 |
| 3 | Are timeouts configured on the unit's external calls? | **The obligation is U-1's; the value is open there.** The unit's only external dependency is the database, reached through U-1's repositories, so RESILIENCY-10's explicit-timeout obligation binds at U-1 with the connection-pool size, statement timeout and connection ceiling all open. **No timeout value is invented here** | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| 4 | Is a circuit breaker required? | **SHOULD, with no target and no dependency to attach one to at this unit.** RESILIENCY-10 says circuit breakers SHOULD be implemented for critical external dependencies *"or documented as not applicable"*. The unit's only dependency is PostgreSQL, reached in-process through U-1. **No approved source specifies a circuit breaker, and none is invented** | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| 5 | Are bulkheads required? | **SHOULD, and the connection pool is the only pool.** The pool is U-1's and its size is an open parameter. **No thread pool, worker pool or per-dependency isolation is specified by any approved source** | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| 6 | What is the graceful-degradation behaviour? | **The sign-in path does not degrade.** When the credential lookup fails, the request fails and **C-15 answers the generic failure** with no stack trace, no database message and no internal detail. **No degraded read, no cached answer and no stale-while-revalidate path is invented** | RESILIENCY-10 · SECURITY-15 · NFR-07 · `component-methods.md` §1.1, §1.2 |
| 7 | What failure-recovery expectation does the unit carry? | **None with an objective, and no session state to recover.** D-P1-26 records no RTO, no RPO, best-effort recovery and no HA, multi-region or automated failover. The unit has **no session table, no token denylist and no refresh-token mechanism**, so there is no session state to lose — and **a token captured before logout stays valid until its normal expiry**, which is a recorded design fact of the approved Gate H decision rather than a defect to fix here | D-P1-26 · SRS §2.2 notes · `services.md` §5.4 · `nfr-requirements.md` §4 |
| 8 | Does the unit carry a health check? | **No — the probes are U-1's.** RESILIENCY-06's shallow probe confirms the `api/` process runs and its deep probe verifies PostgreSQL connectivity. **No health-endpoint path is fixed by any approved source, and none is invented at this unit** | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §4, §10 |
| 9 | Is there a resiliency testing approach, and must it be re-asked here? | **No — asked and answered at Requirements Analysis, and this stage references it rather than re-asking it.** Q33 → **D-P1-34** fixes a limited set of project-appropriate resiliency test scenarios as design-time guidance: restarting a stopped application container, handling temporary database unavailability, verifying reconnection. No production DR schedule, chaos infrastructure, automated failover, recovery guarantee or Operations-phase commitment | D-P1-34 · D-P1-04 · RESILIENCY-14 · `requirement-verification-questions.md` Q33 |
| 10 | Is there an incident-response process, and must it be re-asked here? | **No — asked and answered.** Q32 → **D-P1-33** fixes a lightweight incident response and COE process for project and demo issues only, seven stages in order, with no production on-call, PagerDuty, formal production alerting or production-readiness commitment. Per **D-P1-35** it is recorded **in `aidlc-state.md` only**. RESILIENCY-15's clarifying question was discharged at Requirements Analysis | D-P1-33 · D-P1-35 · RESILIENCY-15 |

### 3.2 Scalability Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 11 | What scaling mechanism does the unit carry? | **None.** D-P1-31 fixes one instance of each Compose service with no cluster, scheduler or service discovery. RESILIENCY-09 is **Guidance** — *"the practical expression is container resource limits and documented upstream limits"* — and **no auto-scaling is configured because there is no cluster** | D-P1-31 · RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 |
| 12 | What are the load boundaries? | **The design load is ~120 employees and 8 managers.** **No request rate, session ceiling or concurrent-session limit is defined by any approved source**, and none is invented | D-P1-23 · `requirements.md` §6.3 · `nfr-requirements.md` §2 |
| 13 | What bounds the unit's work structurally? | **The team resolution is one level deep.** `resolveTeam` reads `directReports` and `subordinateManagers` as **one query on `manager_id`** — the subordinate managers' own teams are **not** traversed. The read is bounded by the approved design rather than by a number | `component-methods.md` §3 · `components.md` C-2 · `unit-of-work.md` §6.3.3 row 9 |
| 14 | What bounds a single read's result size? | **Paging, structurally.** Every list response is `PagedResult<T>` — `{ items, page, pageSize, total }`. **The default `pageSize` and its maximum are not fixed by any approved source**, and none is invented | SRS §2.1 · FR-12 · `nfr-requirements.md` §2 |
| 15 | Are scaling limits documented at this unit? | **The obligation is recorded; the numbers are open and are U-1's.** RESILIENCY-09 requires minimum and maximum capacity limits and service-quota awareness with an 80% alarm threshold; the practical expression is container resource limits and documented upstream limits, both infrastructure surfaces owned by U-1 | RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 · `nfr-requirements.md` §11.2 |

### 3.3 Performance Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 16 | What optimization strategy does the unit carry? | **None.** The access checks are per-request and in-process. **No caching layer, session store or token cache is specified by any approved source**, and none is invented | `components.md` C-1, C-2 · `nfr-requirements.md` §3 |
| 17 | What latency target applies? | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| 18 | What throughput requirement applies? | **None defined.** Same source and same prohibition | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| 19 | What is the one performance-adjacent obligation the unit carries? | **The adaptive-hashing work factor — as an obligation, not a value.** SECURITY-12 requires adaptive hashing, which is what makes a stolen hash expensive to attack. **The algorithm is not fixed and none is invented, so no work factor is stated either** | SECURITY-12 · SRS §1.4, §3.1 · D-P1-19 · `nfr-requirements.md` §3, §10 |
| 20 | Does the unit carry an index strategy? | **No approved source names an index.** SRS §1.2 reason 5 records that PostgreSQL's indexed `LIMIT`/`OFFSET` with `ORDER BY` and `WHERE` is the direct implementation of the paged-list requirement; **no index, no full-text configuration and no search index is named**. The index strategy is an open parameter carried from U-6 | SRS §1.2 reason 5 · FR-12 · `u-6-…-nfr-requirements.md` §3, §10 |

### 3.4 Security Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 21 | What is the security implementation approach? | **Allocation, not invention.** The unit carries **SECURITY-06** (least-privilege access policies), **SECURITY-08** (application-level access control), **SECURITY-11** (secure design principles) and **SECURITY-12** (authentication and credential management) **in full**; the credential-**storage** half of SECURITY-12 is U-1's. Each obligation is recorded below and in the artefact | `nfr-requirements.md` §5, §11.1 · `aidlc-state.md` SECURITY-01…15 |
| 22 | What is the credential-handling pattern at this unit? | **The credential never leaves the server boundary, and the web part never touches it.** The password is verified server-side and returned only as a token; the cookie's `Max-Age` equals the token's expiry. **The token's lifetime is an open parameter — no approved value exists, and none is invented** | SRS §2.2 · `component-methods.md` §3 · `nfr-requirements.md` §5, §10 · `u-8-…-nfr-requirements.md` §5.2 |
| 23 | What is the hashing pattern? | **Adaptive hashing, breached-password check, environment-sourced initial passwords.** Passwords stored **only as secure hashes, never in plain text**, minimum length **8**; initial passwords read from **local environment configuration**, never committed and never exposed in the README. **The hashing algorithm, its work factor, the breached-password list and the brute-force mechanism are all open parameters**, and none is invented | D-P1-19 · SRS §1.4, §3.1 · SECURITY-12 · NFR-05, NFR-10 · `nfr-requirements.md` §5.1, §10 |
| 24 | What is the rate-limiting pattern? | **The obligation is fixed; the numbers are open.** SECURITY-11 requires rate limiting on authentication and sensitive endpoints. **No approved source fixes the threshold, the window or the refusal code**, and none is invented | SECURITY-11 · `nfr-requirements.md` §5.5, §10 |
| 25 | What is the token-validation pattern? | **Server-side validation of all four claims, with the values open.** SECURITY-08 requires the issuer, audience, signature and expiry to be validated server-side. **No approved source fixes the JWT issuer, audience or signing algorithm**, and none is invented | SECURITY-08 · `nfr-requirements.md` §5.2, §10 |
| 26 | What is the access-control pattern? | **Deny by default, with an object-level 404 rule.** Every route carries the role guard and the ownership guard; the eight `*(no route)*` checkpoint rows prove deny-by-default, and **a record the caller may not see answers 404, not 403** — so existence is never disclosed. The gate is applied **server-side**, never in the client | SECURITY-06, SECURITY-08 · SRS §2.1, §2.2 · `component-methods.md` §3 · `nfr-requirements.md` §5.2, §5.3, §5.4 |
| 27 | What is the MFA position? | **An open parameter, not a decision.** SECURITY-12 requires MFA support for administrative accounts. **No approved source states whether this project has an administrative tier** — PRD §3 authorises exactly three roles and none is an administrator. **This stage does not decide whether MFA applies to any role** | SECURITY-12 · PRD §3 · D-P1-39 · `nfr-requirements.md` §10 |
| 28 | What threat model does the design address? | **The two named misuse scenarios, both owned here.** Credential stuffing against sign-in — countered by rate limiting and by the **identical 401 for a bad credential and for an inactive account**; and cross-tenant record enumeration — countered by the **404-not-403 rule**. Both are recorded in the approved design, not invented here | SECURITY-11 · SRS §2.1, §2.2 · `component-methods.md` §3 · `nfr-requirements.md` §5.5 |
| 29 | What is the CORS pattern? | **The policy is fixed; the literal origin is a deployment value.** Only the web container's origin is allowed, and **`SameSite=None` is never used** — `SameSite=Strict` is the posture. **The literal origin value is not fixed by any approved source**, and none is invented | SECURITY-08 · SRS §2.2 · `nfr-requirements.md` §10 · `u-8-…-nfr-requirements.md` §5.3, §10 |
| 30 | Are there compliance constraints that bind the pattern? | **No external compliance regime is named by any approved source.** The binding constraints are the mentor's own rules — no secrets committed, `.env.example` committed with every setting and `.env` never, every line read before commit, no AI tool as co-author — plus SECURITY-10's supply-chain obligations. **No regulatory framework is cited, and none is invented** | NFR-05, NFR-10, NFR-22, NFR-29 · SECURITY-10 · `nfr-requirements.md` §5, §8 |
| 31 | Does the unit carry an integrity-verification pattern? | **No.** SECURITY-13 is fully scoped to U-5's decision fields by D-P1-24. The unit's own integrity surface is the identity it asserts — the token's claims — which is SECURITY-08's validation pattern above | D-P1-24 · SECURITY-08 · `nfr-requirements.md` §11.1 |
| 32 | What is the unit's logging position? | **The repeated-authentication-failure alert obligation is satisfied through U-1's log boundary.** SECURITY-03 and SECURITY-14 bind at U-1, which owns the centralized, append-only, secret-free log sink and the alerting. **This unit contributes the events; it owns no log infrastructure, and none is invented here** | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-requirements.md` §11.1 · `u-1-…-nfr-requirements.md` §5.4 |

### 3.5 Logical Components

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 33 | Which logical components does this unit's design already name? | **One — the shared OpenAPI document, and it is a deliverable rather than a runtime component.** D-UG-01 assigns the **initial shared OpenAPI document** to this unit; NFR-01 fixes its name, depth and content. **The file path is not fixed by any approved decision, and none is invented.** No other logical component — no pool, probe, sink, queue or cache — is named at this unit | D-UG-01 · NFR-01 · `tech-stack-decisions.md` §3 · `nfr-requirements.md` §8, §10 |
| 34 | Is a session store required? | **No, and the absence is a recorded design fact.** There is **no session table, no token denylist and no refresh-token mechanism**. The system is stateless at the boundary: logout revokes nothing, and a token captured before logout stays valid until its normal expiry. **No approved source specifies a session store, and none is invented** | SRS §2.2 notes · `services.md` §5.4 · `tech-stack-decisions.md` §2 · `nfr-requirements.md` §4, §10 |
| 35 | Is a queue required? | **No.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. Every mutating endpoint in the SRS is a synchronous `POST` | SRS §2.1–§2.5 · `nfr-requirements.md` §2 |
| 36 | Is a cache required? | **No.** No caching layer, session store or token cache is specified by any approved source. The access checks are per-request and in-process | `components.md` C-1, C-2 · `nfr-requirements.md` §3 |
| 37 | Is a circuit breaker a logical component here? | **Not as a component.** RESILIENCY-10's clause is a SHOULD, and the unit's only external dependency is PostgreSQL, reached in-process through U-1. **No approved source specifies one, and none is invented** | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| 38 | Is a bulkhead a logical component here? | **Not as a separate component.** The connection pool is U-1's and is the only pool in the system; its size is an open parameter | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| 39 | Is a secrets manager a logical component? | **Not named.** SECURITY-12 says *"use a secrets manager"* and forbids hardcoded credentials. The approved project position is that initial passwords come from **local environment configuration**, `.env.example` is committed and `.env` never is. **No secrets-manager product is named by any approved source**, and none is invented | SECURITY-12 · D-P1-19 · NFR-05 · `nfr-requirements.md` §5.1 |
| 40 | Is an observability stack a logical component? | **No — the obligations are U-1's.** RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting and dashboard are allocated at U-1, which owns the log sink. **No observability platform, dashboard tool or alarm channel is named by any approved source**, and none is invented here | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| 41 | What integration patterns connect this unit to the rest of the system? | **In-process and synchronous, with one network hop to the store.** C-1 and C-2 guard every route in the system; S-1 and S-2 call U-1's repositories and U-2's rules; every failure returns through **C-15**, the single place a failure becomes a response. **No message bus, no event stream, no webhook and no server-initiated push exists** — the API never calls `web/` | `component-dependency.md` §6.1, §10, §11 · `components.md` C-1, C-2, C-15 · `services.md` §5.1, §5.2 |
| 42 | What is the unit's one structural obligation, stated as a pattern? | **The guard is on every route, and it is server-side.** The role guard and the ownership guard are not per-endpoint options — they are the boundary the whole system answers through, and the client never participates in the decision. That is what the eight `*(no route)*` checkpoint rows and the 404-not-403 rule together prove | SECURITY-06, SECURITY-08 · SRS §2.1, §2.2 · `components.md` C-1, C-2 · `nfr-requirements.md` §2, §5.3, §5.4 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `aidlc-docs/construction/u-3-access-and-accounts/nfr-design/nfr-design-patterns.md` | The resilience, scalability, performance and security patterns this unit carries — each read from an approved source and cited, with the positions the stage must not invent and the three extension-compliance tables |
| `aidlc-docs/construction/u-3-access-and-accounts/nfr-design/logical-components.md` | The one deliverable-component the approved design names at this unit, its integration patterns, the components this stage explicitly does **not** introduce, and every open parameter carried forward |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Any performance target** | D-P1-23 records that none is defined. This stage must not invent one |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined. This stage must not invent one |
| **The token's lifetime** | No approved value; the design fixes only that the cookie's `Max-Age` equals the token's expiry |
| **The rate-limit threshold, window and refusal code** | SECURITY-11 requires rate limiting; no approved source fixes the numbers |
| **The hashing algorithm and its work factor** | SECURITY-12 requires adaptive hashing; no approved value |
| **Whether MFA applies to any role** | SECURITY-12 requires MFA support for administrative accounts; no approved source states whether this project has an administrative tier |
| **The JWT issuer, audience and signing algorithm** | SECURITY-08 requires server-side validation of all four; no approved source fixes the values |
| **The breached-password list and the brute-force mechanism** | SECURITY-12 requires both; no approved source names a source or a mechanism |
| **The CORS origin value** | The **policy** is fixed — only the web container's origin, never `SameSite=None` — but the literal origin is a deployment value |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; no approved decision fixes the path |
| **Coverage for `POST /api/auth/logout`** | **Open Item 25.** No story, criterion or checkpoint is created, and this stage does not fill the gap |
| **A session store, token denylist or refresh-token mechanism** | No approved source specifies one; the absence is a recorded Gate H design fact |
| **A queue, a cache, a circuit breaker or a bulkhead** | No approved source specifies any of them |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one; the obligations are U-1's |
| **A secrets-manager product** | SECURITY-12 requires the discipline; no approved source names a product |
| **The index strategy** | Carried from U-6 — SRS §1.2 reason 5 names the paged-list implementation; no approved source names an index |
| **The test-runner choice** | Construction-stage implementation detail |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes patterns and logical components, never new rules |
