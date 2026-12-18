# NFR Design Patterns — U-7 Letters

**Stage:** Construction — NFR Design
**Unit:** U-7 Letters
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-7-letters-nfr-design-plan.md`
**Owns:** **C-8** Letters · **C-13** Letter Rendering *(domain rule + integration)* — **wholly, and not split** · **S-7** `LettersService`
**Owns the files:** `domain/letter-rules.ts` — named by `components.md` C-13
**Transactions:** *(none)* — read-only, and no PDF is stored (D-P1-15) · **Depends on:** U-1, U-2, U-3, **U-4**

> This document writes **patterns and references**, never **new rules**. Every pattern below is read from an approved artefact, a closed decision, or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.
>
> **The governing workflow** is `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-design.md`. Its five question categories are the section order below.

---

## 1. What this document is

NFR Requirements allocated this unit's obligations. **NFR Design gives them their pattern** — and at this unit the pattern is **rendering, bilingual output and document integrity**: the project's only in-process third-party integration, the only route that returns a non-JSON body, and the unit where PBT-02's round-trip property lives.

| | |
|---|---|
| **The NFR design weight this unit carries** | **Rendering, bilingual output and document integrity.** It is the only unit with an in-process third-party integration, so it is where SECURITY-10's supply-chain obligation lands in full, and it is where PBT-02's round-trip property lives. It also carries the project's densest cluster of unresolved approved-source conflicts |
| **Gate F baseline** | 9 stories · 36 acceptance criteria · 36 numbered checkpoints |
| **Unit boundary conditions** | 13 — `unit-of-work.md` §6.3.7 |
| **Extension rules it carries** | SECURITY-10 · SECURITY-08 in part · PBT-02, PBT-09, PBT-10 |
| **Carries** | **Four contradictions between approved documents**, recorded and **not resolved** — Open Item 27 items 1, 2, 3 and 4 |
| **The execution-plan rationale it executes** | `execution-plan.md` line 209 names *"the security controls, the structured-logging and correlation-ID scheme, the fail-closed error handling (SECURITY-15), and the health-check and backup-restore designs"*. **The security-controls half resolves to SECURITY-10's supply-chain pattern** — the rendering library is the project's one third-party dependency the approved design actually names — **and the fail-closed half to the letter's entitlement rule** |

**The eight resiliency decision points are closed.** `requirement-verification-questions.md` line 1329 records *"all eight resiliency decision points are closed."* Q26–Q33 became **D-P1-26 … D-P1-34**. **This stage references them. It does not re-ask them.**

---

## 2. Resilience Patterns

| Pattern | Position | Source |
|---|---|---|
| **Fault tolerance** | **Fail closed, with no partial document.** Rendering is stateless and in-process: the letter is rendered **per request, returned and discarded**, and **no PDF is stored** (D-P1-15). A render either returns a whole document or fails and **C-15 answers the generic failure** — there is no half-rendered body and no stored artefact to reconcile. **The unit can never serve a letter with a raw `{{...}}` in it**: `LetterRules.substitute` raises `DomainError` if any placeholder survives, and `defineFields` raises when a required field cannot be produced | D-P1-15 · `tech-stack-decisions.md` §2 · `services.md` §4.7 · SR-18, INV-10 · `component-methods.md` §14 · `unit-of-work.md` §6.3.7 rows 1, 6, 7 · `nfr-requirements.md` §4, §11.2 |
| **Retry strategy** | **No approved source states one, and none is invented.** D-P1-34's three named local resiliency scenarios are scenarios, not a retry policy; **the reconnection mechanism is an open parameter carried from U-1**. **No render retry is specified** | D-P1-34 · RESILIENCY-10 · `u-1-…-nfr-design/nfr-design-patterns.md` §2 |
| **Timeouts** | **The obligation is U-1's for the database; the renderer is in-process.** The unit's only network hop is to PostgreSQL through U-1's repositories, where RESILIENCY-10's explicit-timeout obligation binds with the pool size, statement timeout and connection ceiling all open. **The renderer runs in-process, so no network timeout applies to it, and none is invented** | RESILIENCY-10 · `tech-stack-decisions.md` §2 · `u-1-…-nfr-requirements.md` §2, §10 |
| **Circuit breaker** | **SHOULD, with no target — and the renderer is not a network dependency to break.** RESILIENCY-10's clause is a SHOULD for critical external dependencies *"or documented as not applicable"*. The renderer is **in-process**, so a circuit breaker has nothing to open against; the unit's only network dependency is PostgreSQL, reached through U-1 | RESILIENCY-10 · `tech-stack-decisions.md` §2 · `component-dependency.md` §11 · D-P1-31 |
| **Bulkheads** | **SHOULD, and the connection pool is the only pool.** The pool is U-1's and its size is an open parameter. **No render-worker pool or per-render isolation is specified by any approved source** | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| **Graceful degradation** | **The render fails and C-15 answers the generic failure.** **No degraded document, no cached letter and no stale template is invented** — the unit stores nothing, so there is nothing stale to serve. **There is exactly one fallback step** (`resolveTemplate` tries the leave type's template for the locale, otherwise the generic one) and **no second fallback and no per-field default** | RESILIENCY-10 · SECURITY-15 · NFR-07 · D-P1-15 · `component-methods.md` §1.1, §1.2, §14 · SRS §3.6, §4 REL-9 · `unit-of-work.md` §6.3.7 rows 5, 7 |
| **Failure recovery** | **None, and no state to recover.** D-P1-26 records no RTO, no RPO, best-effort recovery and no HA, multi-region or automated failover. **No PDF is stored**, so the unit holds no state | D-P1-26 · D-P1-15 · `nfr-requirements.md` §4, §11.2 |
| **Health checks** | **No — the probes are U-1's.** RESILIENCY-06's shallow and deep probes bind at U-1; **no health-endpoint path is fixed by any approved source**. The renderer is in-process and exposes no probe of its own | RESILIENCY-06 · `tech-stack-decisions.md` §2 · `u-1-…-nfr-requirements.md` §4, §10 |
| **Resiliency testing** | **Referenced, not re-asked.** Q33 → **D-P1-34** fixes a limited set of project-appropriate scenarios as design-time guidance. No production DR schedule, chaos infrastructure, automated failover, recovery guarantee or Operations-phase commitment | D-P1-34 · D-P1-04 · RESILIENCY-14 · `requirement-verification-questions.md` Q33 |
| **Incident response** | **Referenced, not re-asked.** Q32 → **D-P1-33** fixes a lightweight incident response and COE process for project and demo issues only, seven stages in order. Per **D-P1-35** it lives **in `aidlc-state.md` only** | D-P1-33 · D-P1-35 · RESILIENCY-15 |

---

## 3. Scalability Patterns

| Pattern | Position | Source |
|---|---|---|
| **Scaling mechanism** | **None.** D-P1-31 fixes one instance of each Compose service with no cluster, scheduler or service discovery. RESILIENCY-09 is **Guidance**, expressed as container resource limits and documented upstream limits | D-P1-31 · RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 |
| **Load boundaries** | **~120 employees and 8 managers.** No growth pattern, scaling trigger or capacity plan is defined by any approved source. **No generation rate, concurrency ceiling or document-size limit is defined either** | D-P1-23 · `requirements.md` §6.3 · `nfr-requirements.md` §2 |
| **Structural work bound** | **Per-request rendering with no store.** The letter is rendered per request, returned and discarded — **there is no letter store, no batch and no queue**. SRS §3.7 excludes the attachment or document store explicitly, so **there is no growth surface** | D-P1-15 · SRS §3.6, §3.7, §4 REL-9 · `tech-stack-decisions.md` §2 · `nfr-requirements.md` §2 |
| **Result-size bound** | **The letter is a single document, not a list.** The unit's read surface is one request's letter. The paged-list obligation binds at U-4, U-5 and U-6, not here | SRS §2.1 · FR-12 · `services.md` §4.7 · `nfr-requirements.md` §2 |
| **Scaling limits** | **The obligation is recorded; the numbers are open and are U-1's.** RESILIENCY-09 requires minimum and maximum capacity limits and service-quota awareness with an 80% alarm threshold | RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 · `nfr-requirements.md` §11.2 |

---

## 4. Performance Patterns

| Pattern | Position | Source |
|---|---|---|
| **Optimization strategy** | **None.** Rendering is in-process and per request, and `LetterRenderer.render(body, locale)` turns a body into bytes and **holds nothing between calls**. **No template cache, no rendered-document cache, no warm-up, no worker pool, no materialised view and no query-plan directive is specified by any approved source** | `tech-stack-decisions.md` §2 · `component-methods.md` §14 · `services.md` §4.7 · `nfr-requirements.md` §3 |
| **Latency target** | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **Throughput target** | **None defined.** Same source and same prohibition | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **The renderer as a performance consideration** | **The topology is fixed; the library is not named.** `tech-stack-decisions.md` §2 records that the renderer runs **in-process — no network hop, no separate renderer process and no fourth container**, which is a **topology fact, not a target**. **No approved source names the rendering library**, so no render budget, document-size limit or render timeout can be stated | D-P1-31 · `component-dependency.md` §9 · `tech-stack-decisions.md` §2 · `nfr-requirements.md` §3, §6, §10 |
| **Index strategy** | **No approved source names an index.** The unit's read is a single request's record set, not a paged list. **Carried from U-6** | SRS §1.2 reason 5 · `u-6-…-nfr-requirements.md` §3, §10 |
| **The locale** | **An open parameter with an obligation.** NFR-14 binds the bilingual obligation here, and the letter is rendered in the requested locale — `LetterOptions: { locale: 'en' \| 'bn' }` passed as a query parameter. **The default locale when the parameter is absent is not fixed by any approved source**, and none is invented | NFR-14 · SRS §2.3, §2.6, §3.6 · D-P1-14 · `component-methods.md` §9, §14 · `services.md` §6.3 · `nfr-requirements.md` §9, §10 |

---

## 5. Security Patterns

| Pattern | Position | Source |
|---|---|---|
| **Implementation approach** | **Allocation, not invention.** The unit carries **SECURITY-10** (software supply chain security) **in full** — the rendering library's own supply-chain posture binds through it — and **SECURITY-08 in part**: the letter's entitlement rule is recorded here, while the guard itself is U-3's | `nfr-requirements.md` §5, §11.1 · `aidlc-state.md` SECURITY-08, SECURITY-10 |
| **Supply chain** | **Pinned, scanned, inventoried — with the scanner and SBOM tool open.** Exact versions or lock files; the **lock file committed**; packages with **no known high or critical security holes**; **no unused dependencies**; official or verified registries only; an **SBOM for production deployments**; **no `latest` tags**. **The dependency vulnerability scanner and the SBOM tool are not named by any approved source**, and none is invented. **The rendering library is the dependency this makes concrete** — and the library itself is **not named** | NFR-22 · SECURITY-10 · `nfr-requirements.md` §5.5, §10 · `u-1-…-nfr-design/nfr-design-patterns.md` §5 |
| **Entitlement** | **An unresolved approved-source contradiction, not a pattern this stage may choose.** SRS §2.3, §2.6, §5 SR-19, D-P1-15 and `unit-of-work.md` §6.3.7 row 3 say **owner only**; `component-methods.md` §9 and `services.md` §6.3 say **owner or the manager's team**. **The design follows the SRS — owner-only — and reports the conflict.** Open Item 27 item 1 — **the user's call** | SRS §2.3, §2.6, §5 SR-19 · D-P1-15 · `unit-of-work.md` §6.3.7 row 3 · `component-methods.md` §9 · `services.md` §6.3 · `nfr-requirements.md` §5.1, §10 |
| **Access control** | **The guard is U-3's; the entitlement is this unit's.** The decision is **server-side**, never in the client. A request the caller may not see — because it does not exist, because it is not approved, or because the caller may not see it — answers **404**, the same `NotFoundError` for all three. The letter is generated **from the retained approved request** | SECURITY-08 · SRS §2.1, §2.3 · `component-methods.md` §3, §9 · `nfr-requirements.md` §5.1, §5.2 |
| **Deactivation** | **The one artefact whose visibility does not widen.** D-P1-42 keeps visibility unchanged and letters owner-only: an employee whose account is deactivated, and whose already-issued token is still effective, can still read **their own** letter — and no one else's | D-P1-42 · D-P1-15 · `nfr-requirements.md` §5.3 |
| **Data exposure** | **The seven fields, and nothing else.** Employee name, leave type, start date, end date, **total** working days, approval status and approval date — identical in **both** locales. **No letterhead, address or signature line** (D-P1-14); **the manager's comment is never among them** (D-P1-16). The letter is generated on demand and **never stored**, so it is not a retention surface | SRS §3.6 · SR-18 · D-P1-14, D-P1-15, D-P1-16 · `nfr-requirements.md` §5.4 |
| **Output integrity** | **PBT-02's round trip, and the escaping gap.** The letter must render back to the same fields, **including Bangla text**. The guarantee that no raw `{{...}}` survives is enforced in **one place** — `LetterRules.substitute` — which is what makes it testable. **No approved source states an escaping rule for a field value that itself contains placeholder syntax**, and none is invented — the gap is recorded as an open parameter | PBT-02 · NFR-14 · SR-18, INV-10 · `component-methods.md` §14 · `unit-of-work.md` §6.3.7 row 6 · `nfr-requirements.md` §5.6, §8, §10 |
| **Template injection** | **The template holds placeholders only.** It carries no request data, no letterhead, no address and no signature line, and the render substitutes every placeholder or raises. **The escaping gap above is the residual exposure, and it is recorded rather than closed** | REL-9 · D-P1-14, D-P1-15 · `component-methods.md` §14 · `nfr-requirements.md` §5.6 |
| **Threat model** | **No misuse scenario of its own.** The two named scenarios — credential stuffing and cross-tenant enumeration — are U-3's. This unit's exposure is the **entitlement question** above and the **template-injection question** the escaping gap leaves open; **neither is resolved here** | SECURITY-11 · SRS §2.1, §2.2 · `u-3-…-nfr-requirements.md` §5.5 · `nfr-requirements.md` §10 |
| **Logging** | **No — the sink is U-1's.** NFR-09 binds project-wide and SECURITY-03's centralized log service is U-1's boundary. **No log line is invented at this unit**, and the letter's personal data is never written to one | NFR-09 · SECURITY-03 · `nfr-requirements.md` §11.1 · `u-1-…-nfr-requirements.md` §5.4 |
| **Distributed tracing** | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded as **N/A — the architecture is not multi-service**. The renderer is in-process | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| **Error pattern** | **A typed domain error raised by a rule, mapped at the boundary — and `DomainError`'s mapping is unresolved here.** The letter path's failure contract is `NotFoundError` (**404**), `DomainError` (a field cannot be produced, no template exists for the locale, or a placeholder survives substitution) and `UnauthenticatedError` (**401**). **No letter-path method chooses a status code.** But `component-methods.md` §1.2's typed-error table **does not list `DomainError`** — Open Item 27 item 2, **this stage does not choose a status** | `component-methods.md` §1.2, §9, §14 · `nfr-requirements.md` §4, §7, §10 · `u-2-…-nfr-requirements.md` §7, §10 |
| **The reads the approved design does not name** | **Two reads, and the gap is recorded rather than filled.** `services.md` §4.7's approved `Reads` row names **no `UserRepository` read and no `LeaveTypeRepository` read**, yet **two of the letter's seven fields — the employee name and the leave type name — require them**. Open Item 27 item 3 — **no read is invented** | `services.md` §4.7 · SRS §3.6 · `component-methods.md` §8 · `nfr-requirements.md` §8.1, §10 |
| **Whether `getLetter` calls C-9** | **An unresolved approved-source conflict, not a decision.** `unit-of-work.md` §3.7 cites **C-9 as the reason U-7 depends on U-2**, but `services.md` §4.7's `Calls` row **lists no C-9 method**. Open Item 27 item 4 — **this stage does not resolve it** | `unit-of-work.md` §3.7 · `services.md` §4.7 · `nfr-requirements.md` §8.1, §10 |
| **Integrity verification** | **No.** SECURITY-13 is fully scoped to U-5's decision fields by D-P1-24. The unit's own integrity surface is the document-integrity guarantee above — a letter can never be served half-filled — which is SR-18 and INV-10, not SECURITY-13 | D-P1-24 · SR-18, INV-10 · `nfr-requirements.md` §11.1 |
| **Compliance constraints** | **No external compliance regime is named.** The binding constraints are the mentor's own rules plus SECURITY-10's SBOM and scanner obligations, which the rendering library makes concrete at this unit | NFR-05, NFR-22, NFR-29 · SECURITY-10 · `nfr-requirements.md` §5.5, §8 |

---

## 6. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **Whether a manager may fetch a letter for a request in their team** | A genuine contradiction between approved documents — Open Item 27 item 1; **the user's call** |
| **What `DomainError` maps to on the letter path** | `component-methods.md` §1.2's typed-error table does not list it — Open Item 27 item 2 |
| **Which reads supply the employee name and the leave type name** | `services.md` §4.7's approved `Reads` row names no `UserRepository` or `LeaveTypeRepository` read, and two of the seven fields require them — Open Item 27 item 3 |
| **Whether `getLetter` calls C-9** | `unit-of-work.md` §3.7 cites C-9 as the reason U-7 depends on U-2, but `services.md` §4.7's `Calls` row lists no C-9 method — Open Item 27 item 4 |
| **The rendering library** | The in-process topology is fixed; no approved source names the library |
| **The default locale when the query parameter is absent** | No approved value |
| **Whether `findForType` / `findGeneric` filter on `is_active`** | SRS §3.6 states the chosen template is active, but no approved source states whether the accessor applies that filter or the caller does |
| **An escaping rule for a field value containing placeholder syntax** | No approved source states one |
| **The dependency vulnerability scanner and the SBOM tool** | SECURITY-10 requires both; no approved source names either |
| **The index strategy** | Carried from U-6 — no approved source names an index |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **A queue, a cache, a circuit breaker, a bulkhead, a document store or a session store** | No approved source specifies any of them; no PDF is stored (D-P1-15) |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one; the obligations are U-1's |
| **The test-runner choice** | Construction-stage implementation detail |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |

---

## 7. Extension compliance

### 7.1 Security Compliance

| Rule | Status at this unit |
|---|---|
| SECURITY-01 Encryption | **Not this unit's** — U-1's store |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 Application-level logging | **Not this unit's** — U-1's boundary; NFR-09 binds project-wide |
| SECURITY-04 HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| SECURITY-05 Input validation | **Not this unit's primary surface** — U-4 owns the 422 contract; this unit's input is the `locale` query parameter |
| SECURITY-06 Least-privilege access policies | **Not this unit's** — U-3's role boundary |
| SECURITY-07 Restrictive network configuration | **Not this unit's** — U-1's Compose posture |
| **SECURITY-08** Application-level access control | **Applicable in part — pattern allocated in §5**; the guard itself is U-3's |
| SECURITY-09 Security hardening | **Not this unit's** — U-1's error boundary |
| **SECURITY-10** Software supply chain security | **Applicable — pattern allocated in §5** |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in boundary |
| SECURITY-12 Authentication and credential management | **Not this unit's** — U-3's, with U-1's storage half |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields (D-P1-24) |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15 |

**No security rule is non-compliant at this unit.** SECURITY-10 is allocated here in full; the rendering library's own supply-chain posture binds through it.

### 7.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 … RESILIENCY-15 | **No rule-level surface at this unit.** Rendering is stateless and in-process, and no PDF is stored. RESILIENCY-08 is **N/A** project-wide |
| RESILIENCY-02, -03, -04, -09, -11, -14, -15 | **Guidance** — answered by Q26–Q33, steering design only, no certified target |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 7.3 PBT Compliance

**NFR Design is not a PBT stage** — but this unit is where PBT-02's round-trip property lives, so the obligations are recorded here and bind downstream.

| Rule | Status at this unit |
|---|---|
| **PBT-02** Round-trip properties | **Applicable — this is the unit it lives in.** Template rendering with structured input; a rendered letter filled from a request must render back to the same fields, **including Bangla text**. The property is a structural guard against the fourth incident — a letter that rendered *"Dear {{name}}"* because the template was never filled. Binds at Code Generation (Generation) |
| **PBT-09** Framework selection | **Compliant — referenced, not re-decided.** `fast-check` was selected and recorded in this unit's `tech-stack-decisions.md`. **This stage does not re-open the selection** |
| **PBT-10** Complementary testing strategy | **Applicable** — the property complements, never replaces, the named example-based tests |
| PBT-01, -03, -04, -05, -06, -07, -08 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See U-2's `nfr-requirements.md` §8.1.

---

**End of `nfr-design-patterns.md` for U-7.**
