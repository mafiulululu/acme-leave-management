# NFR Design Patterns — U-3 Access and Accounts

**Stage:** Construction — NFR Design
**Unit:** U-3 Access and Accounts
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-3-access-and-accounts-nfr-design-plan.md`
**Owns:** **C-1** Auth · **C-2** Identity & Access · **C-3** Leave Types · **S-1** `AuthService` · **S-2** `LeaveTypesService`
**Owns the document:** the initial shared OpenAPI document — D-UG-01
**Transactions:** *(none)* · **Depends on:** U-1, U-2

> This document writes **patterns and references**, never **new rules**. Every pattern below is read from an approved artefact, a closed decision, or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.
>
> **The governing workflow** is `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-design.md`. Its five question categories are the section order below.

---

## 1. What this document is

NFR Requirements allocated this unit's obligations. **NFR Design gives them their pattern** — and at this unit the pattern is the **security boundary itself**: four security rules land here in full, and the system's two named misuse scenarios are answered here.

| | |
|---|---|
| **The NFR design weight this unit carries** | **The security boundary.** It is where SECURITY-06, SECURITY-08, SECURITY-11 and SECURITY-12 land in full, where the rate-limit and token-lifetime parameters sit, and where the system's two named misuse scenarios are answered. It is also where the recorded **absence** of a session store, token denylist and refresh mechanism becomes a design fact rather than an omission |
| **Gate F baseline** | 4 stories · 19 acceptance criteria · 19 numbered checkpoints **plus the 5 §6 inactive-account rows QA-192a…QA-192e = 24 checkpoint rows** |
| **Unit boundary conditions** | 16 — `unit-of-work.md` §6.3.3 |
| **Extension rules it carries** | SECURITY-06, -08, -11, -12 · PBT-09 |
| **Carries** | **Open Item 25** — the `POST /api/auth/logout` coverage gap, stated and **not filled** |
| **The execution-plan rationale it executes** | `execution-plan.md` line 209 names *"the security controls, the structured-logging and correlation-ID scheme, the fail-closed error handling (SECURITY-15), and the health-check and backup-restore designs"*. **The security-controls half is this unit's whole weight**; the health-check and backup-restore halves bind at U-1 |

**The eight resiliency decision points are closed.** `requirement-verification-questions.md` line 1329 records *"all eight resiliency decision points are closed."* Q26–Q33 became **D-P1-26 … D-P1-34**. **This stage references them. It does not re-ask them.**

---

## 2. Resilience Patterns

| Pattern | Position | Source |
|---|---|---|
| **Fault tolerance** | **Fail closed at the boundary, with no partial result.** The sign-in path answers either the success shape or a refusal; it never answers a partially-authenticated result. An inactive account and a bad credential produce the **identical 401**, so no state is disclosed through the refusal. The unit holds **no state of its own** to lose | SRS §2.2 · `component-methods.md` §3 · `nfr-requirements.md` §4, §5 |
| **Retry strategy** | **No approved source states one, and none is invented.** D-P1-34's three named scenarios are scenarios, not a retry policy; **the reconnection mechanism is an open parameter carried from U-1** | D-P1-34 · RESILIENCY-10 · `u-1-…-nfr-design/nfr-design-patterns.md` §2 |
| **Timeouts** | **The obligation is U-1's; the value is open there.** The unit's only external dependency is the database, reached through U-1's repositories, so RESILIENCY-10's explicit-timeout obligation binds at U-1 with the pool size, statement timeout and connection ceiling all open | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| **Circuit breaker** | **SHOULD, with no target and no dependency to attach one to at this unit.** The unit's only dependency is PostgreSQL, reached in-process through U-1. **No approved source specifies a circuit breaker** | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| **Bulkheads** | **SHOULD, and the connection pool is the only pool.** The pool is U-1's and its size is an open parameter. No thread pool, worker pool or per-dependency isolation is specified | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| **Graceful degradation** | **The sign-in path does not degrade.** When the credential lookup fails, the request fails and **C-15 answers the generic failure** with no stack trace, no database message and no internal detail. **No degraded read, cached answer or stale-while-revalidate path is invented** | RESILIENCY-10 · SECURITY-15 · NFR-07 · `component-methods.md` §1.1, §1.2 |
| **Failure recovery** | **None with an objective, and no session state to recover.** D-P1-26 records no RTO, no RPO, best-effort recovery and no HA, multi-region or automated failover. There is **no session table, no token denylist and no refresh-token mechanism**, so there is no session state to lose — and **a token captured before logout stays valid until its normal expiry**, which is a recorded design fact of the approved Gate H decision rather than a defect to fix here | D-P1-26 · SRS §2.2 notes · `services.md` §5.4 · `nfr-requirements.md` §4 |
| **Health checks** | **No — the probes are U-1's.** RESILIENCY-06's shallow probe confirms the `api/` process runs and its deep probe verifies PostgreSQL connectivity. **No health-endpoint path is fixed by any approved source** | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §4, §10 |
| **Resiliency testing** | **Referenced, not re-asked.** Q33 → **D-P1-34** fixes a limited set of project-appropriate scenarios as design-time guidance. No production DR schedule, chaos infrastructure, automated failover, recovery guarantee or Operations-phase commitment | D-P1-34 · D-P1-04 · RESILIENCY-14 · `requirement-verification-questions.md` Q33 |
| **Incident response** | **Referenced, not re-asked.** Q32 → **D-P1-33** fixes a lightweight incident response and COE process for project and demo issues only, seven stages in order. Per **D-P1-35** it lives **in `aidlc-state.md` only** | D-P1-33 · D-P1-35 · RESILIENCY-15 |

---

## 3. Scalability Patterns

| Pattern | Position | Source |
|---|---|---|
| **Scaling mechanism** | **None.** D-P1-31 fixes one instance of each Compose service with no cluster, scheduler or service discovery. RESILIENCY-09 is **Guidance** — *"the practical expression is container resource limits and documented upstream limits"*. **No auto-scaling is configured, because there is no cluster** | D-P1-31 · RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 |
| **Load boundaries** | **~120 employees and 8 managers.** **No request rate, session ceiling or concurrent-session limit is defined by any approved source**, and none is invented | D-P1-23 · `requirements.md` §6.3 · `nfr-requirements.md` §2 |
| **Structural work bound** | **The team resolution is one level deep.** `resolveTeam` reads `directReports` and `subordinateManagers` as **one query on `manager_id`** — the subordinate managers' own teams are **not** traversed. The read is bounded by the approved design rather than by a number | `component-methods.md` §3 · `components.md` C-2 · `unit-of-work.md` §6.3.3 row 9 |
| **Result-size bound** | **Paging, structurally.** Every list response is `PagedResult<T>` — `{ items, page, pageSize, total }`. **The default `pageSize` and its maximum are not fixed by any approved source** | SRS §2.1 · FR-12 · `nfr-requirements.md` §2 |
| **Scaling limits** | **The obligation is recorded; the numbers are open and are U-1's.** RESILIENCY-09 requires minimum and maximum capacity limits and service-quota awareness with an 80% alarm threshold; the practical expression is container resource limits and documented upstream limits | RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 · `nfr-requirements.md` §11.2 |

---

## 4. Performance Patterns

| Pattern | Position | Source |
|---|---|---|
| **Optimization strategy** | **None.** The access checks are per-request and in-process. **No caching layer, session store or token cache is specified by any approved source** | `components.md` C-1, C-2 · `nfr-requirements.md` §3 |
| **Latency target** | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **Throughput target** | **None defined.** Same source and same prohibition | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **The one performance-adjacent obligation** | **The adaptive-hashing work factor — as an obligation, not a value.** SECURITY-12 requires adaptive hashing, which is what makes a stolen hash expensive to attack. **The algorithm is not fixed, so no work factor is stated either** | SECURITY-12 · SRS §1.4, §3.1 · D-P1-19 · `nfr-requirements.md` §3, §10 |
| **Index strategy** | **No approved source names an index.** SRS §1.2 reason 5 names only the paged-list implementation. **Carried from U-6** | SRS §1.2 reason 5 · FR-12 · `u-6-…-nfr-requirements.md` §3, §10 |

---

## 5. Security Patterns

| Pattern | Position | Source |
|---|---|---|
| **Implementation approach** | **Allocation, not invention.** The unit carries **SECURITY-06**, **SECURITY-08**, **SECURITY-11** and **SECURITY-12** **in full**; the credential-**storage** half of SECURITY-12 is U-1's | `nfr-requirements.md` §5, §11.1 · `aidlc-state.md` SECURITY-01…15 |
| **Credential handling** | **The credential never leaves the server boundary, and the web part never touches it.** The password is verified server-side and returned only as a token; the cookie's `Max-Age` equals the token's expiry. **The token's lifetime is an open parameter — no approved value exists** | SRS §2.2 · `component-methods.md` §3 · `nfr-requirements.md` §5, §10 · `u-8-…-nfr-requirements.md` §5.2 |
| **Hashing** | **Adaptive hashing, breached-password check, environment-sourced initial passwords.** Passwords stored **only as secure hashes, never in plain text**, minimum length **8**; initial passwords read from **local environment configuration**, never committed and never exposed in the README. **The hashing algorithm, its work factor, the breached-password list and the brute-force mechanism are all open parameters** | D-P1-19 · SRS §1.4, §3.1 · SECURITY-12 · NFR-05, NFR-10 · `nfr-requirements.md` §5.1, §10 |
| **Rate limiting** | **The obligation is fixed; the numbers are open.** SECURITY-11 requires rate limiting on authentication and sensitive endpoints. **No approved source fixes the threshold, the window or the refusal code** | SECURITY-11 · `nfr-requirements.md` §5.5, §10 |
| **Token validation** | **Server-side validation of all four claims, with the values open.** SECURITY-08 requires the issuer, audience, signature and expiry to be validated server-side. **No approved source fixes the JWT issuer, audience or signing algorithm** | SECURITY-08 · `nfr-requirements.md` §5.2, §10 |
| **Access control** | **Deny by default, with an object-level 404 rule.** Every route carries the role guard and the ownership guard; the eight `*(no route)*` checkpoint rows prove deny-by-default, and **a record the caller may not see answers 404, not 403** — so existence is never disclosed. The gate is applied **server-side**, never in the client | SECURITY-06, SECURITY-08 · SRS §2.1, §2.2 · `component-methods.md` §3 · `nfr-requirements.md` §5.2, §5.3, §5.4 |
| **MFA** | **An open parameter, not a decision.** SECURITY-12 requires MFA support for administrative accounts. **No approved source states whether this project has an administrative tier** — PRD §3 authorises exactly three roles and none is an administrator. **This stage does not decide whether MFA applies to any role** | SECURITY-12 · PRD §3 · D-P1-39 · `nfr-requirements.md` §10 |
| **Threat model** | **The two named misuse scenarios, both owned here.** Credential stuffing against sign-in — countered by rate limiting and by the **identical 401 for a bad credential and for an inactive account**; and cross-tenant record enumeration — countered by the **404-not-403 rule** | SECURITY-11 · SRS §2.1, §2.2 · `component-methods.md` §3 · `nfr-requirements.md` §5.5 |
| **CORS and cookies** | **The policy is fixed; the literal origin is a deployment value.** Only the web container's origin is allowed, and **`SameSite=None` is never used** — `SameSite=Strict` is the posture. **The literal origin value is not fixed by any approved source** | SECURITY-08 · SRS §2.2 · `nfr-requirements.md` §10 · `u-8-…-nfr-requirements.md` §5.3, §10 |
| **Compliance constraints** | **No external compliance regime is named.** The binding constraints are the mentor's own rules — no secrets committed, `.env.example` committed with every setting and `.env` never, every line read before commit, no AI tool as co-author — plus SECURITY-10's supply-chain obligations | NFR-05, NFR-10, NFR-22, NFR-29 · SECURITY-10 · `nfr-requirements.md` §5, §8 |
| **Integrity verification** | **No.** SECURITY-13 is fully scoped to U-5's decision fields by D-P1-24. The unit's own integrity surface is the identity it asserts — the token's claims — which is SECURITY-08's validation pattern above | D-P1-24 · SECURITY-08 · `nfr-requirements.md` §11.1 |
| **Logging** | **The repeated-authentication-failure alert obligation is satisfied through U-1's log boundary.** SECURITY-03 and SECURITY-14 bind at U-1, which owns the centralized, append-only, secret-free sink and the alerting. **This unit contributes the events; it owns no log infrastructure** | SECURITY-03, SECURITY-14 · NFR-09 · `nfr-requirements.md` §11.1 · `u-1-…-nfr-requirements.md` §5.4 |

---

## 6. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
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
| **The index strategy** | SRS §1.2 reason 5 names the paged-list implementation; no approved source names an index |
| **The test-runner choice** | Construction-stage implementation detail |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |

---

## 7. Extension compliance

### 7.1 Security Compliance

| Rule | Status at this unit |
|---|---|
| SECURITY-01 Encryption at rest and in transit | **Not this unit's** — U-1's store |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 Application-level logging | **Not this unit's** — U-1's boundary; NFR-09 binds project-wide |
| SECURITY-04 HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| SECURITY-05 Input validation | **Not this unit's primary surface** — U-4 owns the 422 contract; this unit's inputs are the sign-in body |
| **SECURITY-06** Least-privilege access policies | **Applicable — pattern allocated in §5** |
| SECURITY-07 Restrictive network configuration | **Not this unit's** — U-1's Compose posture |
| **SECURITY-08** Application-level access control | **Applicable — patterns allocated in §5** |
| SECURITY-09 Security hardening | **Not this unit's** — U-1's error boundary |
| SECURITY-10 Software supply chain | **Applicable project-wide** — obligations allocated at NFR Requirements; the dependency file is Code Generation's |
| **SECURITY-11** Secure design principles | **Applicable — pattern allocated in §5** |
| **SECURITY-12** Authentication and credential management | **Applicable — pattern allocated in §5**; the storage half is U-1's |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields (D-P1-24) |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary; the repeated-authentication-failure alert obligation is satisfied through U-1's logging |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15 |

**No security rule is non-compliant at this unit.** Four rules — SECURITY-06, -08, -11 and -12 — are allocated here in full; the rest bind at the units that own the surface.

### 7.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 … RESILIENCY-15 | **No rule-level surface at this unit.** The unit holds no state of its own: there is no session table, no token denylist and no refresh-token mechanism. RESILIENCY-08 is **N/A** project-wide |
| RESILIENCY-02, -03, -04, -09, -11, -14, -15 | **Guidance** — answered by Q26–Q33, steering design only, no certified target |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 7.3 PBT Compliance

**NFR Design is not a PBT stage.** Per `property-based-testing.md`, the PBT obligations bind at Functional Design (PBT-01), NFR Requirements (PBT-09), Code Generation (PBT-01…PBT-10) and Build and Test (PBT-08).

| Rule | Status at this unit |
|---|---|
| **PBT-09** Framework selection | **Compliant — referenced, not re-decided.** `fast-check` was selected and recorded in this unit's `tech-stack-decisions.md`. **This stage does not re-open the selection** |
| PBT-01, -02, -03, -04, -05, -06, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See U-2's `nfr-requirements.md` §8.1.

---

**End of `nfr-design-patterns.md` for U-3.**
