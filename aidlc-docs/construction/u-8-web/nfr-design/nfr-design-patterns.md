# NFR Design Patterns — U-8 Web

**Stage:** Construction — NFR Design
**Unit:** U-8 Web
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-8-web-nfr-design-plan.md`
**Owns:** **W-1** Auth screens · **W-2** Employee shell · **W-3** Manager shell · **W-4** HR shell · **W-5** Shared UI
**Services:** *(none)* — `web/` has no service layer; it calls the API over HTTP · **Transactions:** *(none)*
**Depends on:** **the API's HTTP contract — not on a unit.** Under D-UG-01 the initial shared OpenAPI document is authored by U-3; U-4, U-5, U-6 and U-7 add their own endpoint contracts; **U-8 consumes it**

> This document writes **patterns and references**, never **new rules**. Every pattern below is read from an approved artefact, a closed decision, or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.
>
> **The governing workflow** is `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-design.md`. Its five question categories are the section order below.

---

## 1. What this document is

NFR Requirements allocated this unit's obligations. **NFR Design gives them their pattern** — and at this unit the pattern is **browser-side security and the client boundary**: the only unit with UI, so the only unit where SECURITY-04's HTTP security headers land in full, where the credential-never-reaches-JavaScript pattern is enforced, and where the CORS and `SameSite` posture is recorded.

| | |
|---|---|
| **The NFR design weight this unit carries** | **Browser-side security and the client boundary.** It is the only unit with UI, so it is where SECURITY-04's HTTP security headers land in full, where the credential-never-reaches-JavaScript pattern is enforced, and where the CORS and `SameSite` posture is recorded. It is also the unit that carries the `data-testid` obligation U-9's browser-level checkpoints depend on |
| **Gate F baseline** | 1 story · 4 acceptance criteria · 4 numbered checkpoints — `unit-of-work-story-map.md` §2 U-8 (E-06-S9) |
| **Unit boundary conditions** | 10 — `unit-of-work.md` §6.3.8 |
| **Extension rules it carries** | SECURITY-04 in full · SECURITY-05, -07, -08 in part · SECURITY-10 in full · PBT-09 |
| **The absence that is a design fact** | **There is no client-side working-day function anywhere in `web/`**, and no shared package between `api/` and `web/` |
| **The execution-plan rationale it executes** | `execution-plan.md` line 209 names *"the security controls, the structured-logging and correlation-ID scheme, the fail-closed error handling (SECURITY-15), and the health-check and backup-restore designs"*. **The security-controls half is the whole weight at this unit** — SECURITY-04 in full, plus the negative credential pattern — and the health-check and backup-restore halves bind elsewhere |

**The eight resiliency decision points are closed.** `requirement-verification-questions.md` line 1329 records *"all eight resiliency decision points are closed."* Q26–Q33 became **D-P1-26 … D-P1-34**. **This stage references them. It does not re-ask them.**

---

## 2. Resilience Patterns

| Pattern | Position | Source |
|---|---|---|
| **Fault tolerance** | **Fail closed at the client boundary, with one owned failure path.** `web/` holds **no state of its own** — no cache of a business figure, no computed balance, no derived team. The **one failure path it owns is the single-place 401 routing**: `apiClient.request` raises `ApiError` with status 401 and the shell routes to sign-in from **one place, not per screen**, so every shell inherits the same behaviour and no component handles a 401 on its own. **No client-side retry, no offline mode and no optimistic-update fallback is specified by any approved source**, and none is invented | `component-methods.md` §17 · `application-design.md` §6.8 · `components.md` W-1…W-5 · `unit-of-work.md` §6.3.8 · `nfr-requirements.md` §4, §7, §11.2 |
| **Retry strategy** | **No approved source states one, and none is invented.** D-P1-34's three named local resiliency scenarios are scenarios, not a retry policy, and none has a client surface. **No client retry, backoff or reconnection mechanism is specified** | D-P1-34 · RESILIENCY-10 · `nfr-requirements.md` §7 |
| **Timeouts** | **The obligation is fixed; no value exists.** RESILIENCY-10 requires explicit timeouts — no unbounded waits — on the unit's external calls, and `web/`'s external call is the HTTP call to the API. **No approved source fixes a client request timeout**, and none is invented | RESILIENCY-10 · `nfr-requirements.md` §7, §10 |
| **Circuit breaker** | **SHOULD, with no target and no approved configuration.** RESILIENCY-10's clause is a SHOULD for critical external dependencies *"or documented as not applicable"*. `web/`'s only external dependency is the API over HTTP. **No approved source specifies a client circuit breaker** | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| **Bulkheads** | **SHOULD, and no client pool exists.** The connection pool is the API's and is U-1's. `web/` has **no pool, no worker pool and no per-dependency isolation**, and no approved source specifies one | RESILIENCY-10 · `nfr-requirements.md` §7 |
| **Graceful degradation** | **The screen renders what the API returned, or it renders the failure.** `web/` holds nothing to degrade *to* — no cached figure, no computed balance. **No stale-while-revalidate, no cached shell and no offline read is invented.** The failure it renders is `ApiError`, raised by `apiClient.request` and by nothing else, carrying `{ status, code, message, field? }` **verbatim** — the web part does not re-interpret, translate or reshape a failure | RESILIENCY-10 · NFR-07 · `component-methods.md` §17 · `u-8-…-functional-design/domain-entities.md` §1 · `nfr-requirements.md` §4, §7, §11.2 |
| **Failure recovery** | **None with an objective, and no state to recover.** D-P1-26 records no RTO, no RPO, best-effort recovery and no HA, multi-region or automated failover. `web/` holds no state | D-P1-26 · `nfr-requirements.md` §4 |
| **Health checks** | **No — the probes are U-1's.** RESILIENCY-06's shallow and deep probes bind at the `api/` process and PostgreSQL. **No health-endpoint path is fixed by any approved source**, and none is invented for `web/` | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §4, §10 |
| **Resiliency testing** | **Referenced, not re-asked.** Q33 → **D-P1-34** fixes a limited set of project-appropriate scenarios as design-time guidance: restarting a stopped application container, handling temporary database unavailability, verifying reconnection. No production DR schedule, chaos infrastructure, automated failover, recovery guarantee or Operations-phase commitment | D-P1-34 · D-P1-04 · RESILIENCY-14 · `requirement-verification-questions.md` Q33 |
| **Incident response** | **Referenced, not re-asked.** Q32 → **D-P1-33** fixes a lightweight incident response and COE process for project and demo issues only, seven stages in order. Per **D-P1-35** it lives **in `aidlc-state.md` only** | D-P1-33 · D-P1-35 · RESILIENCY-15 |

---

## 3. Scalability Patterns

| Pattern | Position | Source |
|---|---|---|
| **Scaling mechanism** | **None.** D-P1-31 fixes one instance of each Compose service with no cluster, scheduler or service discovery, and `web/` is one of those three containers. RESILIENCY-09 is **Guidance**, expressed as container resource limits and documented upstream limits | D-P1-31 · RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 |
| **Load boundaries** | **~120 employees and 8 managers.** No growth pattern, scaling trigger, capacity plan or **concurrent-user target** is defined by any approved source | D-P1-23 · `requirements.md` §6.3 · `nfr-requirements.md` §2, §10 |
| **Result-size bound** | **The web part renders whatever `pageSize` the API returned.** It sets no `pageSize` of its own, and **there is no local pagination** — every list response is `{ items, page, pageSize, total }` and W-5 renders the page the API returned. **The default `pageSize` and its maximum are not fixed by any approved source** | SRS §2.1 · FR-12 · `component-methods.md` §1 convention 6 · `components.md` §3 W-5 · `nfr-requirements.md` §2, §10 |
| **Structural work bound** | **No client-side business logic.** There is **no client-side working-day function anywhere in `web/`**, no `web/` component imports the working-day rule, and **there is no shared package between `api/` and `web/`**. The apply form sends `{ leaveTypeId, startDate, endDate }` to `POST /api/leave-requests/preview` and renders the response. **The client computes nothing the API owns** | `application-design.md` §6.10 · `components.md` §3 W-2 · `component-dependency.md` §4 · `unit-of-work.md` §6.3.8 row 2 · NFR-19 · `nfr-requirements.md` §1, §2, §3 |
| **Scaling limits** | **The obligation is recorded; the numbers are open and are U-1's.** RESILIENCY-09 requires minimum and maximum capacity limits and service-quota awareness with an 80% alarm threshold | RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 · `nfr-requirements.md` §11.2 |

---

## 4. Performance Patterns

| Pattern | Position | Source |
|---|---|---|
| **Optimization strategy** | **None.** **No client bundle budget, no render budget and no code-splitting directive is stated by any approved source**, and none is invented. Duplicated computation is **avoided structurally** rather than tuned — there is no client-side working-day function and no shared package, so there is no second implementation to optimise | `nfr-requirements.md` §3, §10 · `unit-of-work.md` §6.3.8 row 2 |
| **Latency target** | **None.** D-P1-23 records that no response-time, **page-load**, throughput or concurrent-user target is defined — **page-load is named in the decision itself**. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 · `nfr-requirements.md` §3, §10 |
| **Throughput target** | **None defined.** Same source and same prohibition | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **How the client code is assessed instead** | **By the mentor's quality thresholds, not by a timing target.** **Web coverage 65%** — this unit is where the 65% binds; complexity **≤ 15** per function; under **5%** duplication; no dead code or debug lines; **no linter rule switched off** to hide a warning | NFR-17, NFR-19, NFR-20 · D-P1-23 · SRS §7.2 · mentor Test rule 8 · `nfr-requirements.md` §3, §8 |
| **Caching** | **No.** No approved source specifies a client cache, a service worker, a CDN or an HTTP cache directive. **No cache is invented** | SECURITY-02 · `nfr-requirements.md` §3, §11.1 |
| **Index strategy** | **No — the client owns no query.** The client calls the API over HTTP and renders what comes back. **Carried from U-6** | SRS §1.2 reason 5 · `u-6-…-nfr-requirements.md` §3, §10 |

---

## 5. Security Patterns

| Pattern | Position | Source |
|---|---|---|
| **Implementation approach** | **Allocation, not invention.** The unit carries **SECURITY-04** (HTTP security headers) **in full** — the HTML-serving endpoints are `web/`'s — plus **SECURITY-05 in part**, **SECURITY-07 in part**, **SECURITY-08 in part** and **SECURITY-10 in full** | `nfr-requirements.md` §5, §11.1 · `aidlc-state.md` SECURITY-04, -05, -07, -08, -10 |
| **HTTP security headers** | **SECURITY-04's obligations, with the values from the baseline itself.** The HTML-serving endpoints are `web/`'s, so the header set binds here: `Content-Security-Policy` with at minimum `default-src 'self'` · `Strict-Transport-Security: max-age=31536000; includeSubDomains` · `X-Content-Type-Options: nosniff` · `X-Frame-Options: DENY` or `SAMEORIGIN` · `Referrer-Policy: strict-origin-when-cross-origin` · **no `unsafe-inline` or `unsafe-eval` without a documented justification**. **The approved SRS carries no header statement**, so these are the rule's own verification criteria — **no value is invented beyond what the rule itself states** | SECURITY-04 · `aidlc-state.md` SECURITY-04 · `nfr-requirements.md` §5.1, §11.1 |
| **The credential** | **It never reaches the web part's JavaScript.** The browser attaches the `HttpOnly` cookie automatically on a same-origin request; **no code under `web/` reads `document.cookie` or `localStorage` for the credential**; **no `Authorization` header is assembled anywhere in `web/`** — `RequestOptions` has no such option. `SignInResult` carries `token`, and **the web part reads `user.role` and nothing else from it**, because the API sets the token as an `HttpOnly` cookie before returning. **This is the unit's negative obligation, and it is what makes the client unable to leak the token** | SRS §2.2 · `tech-stack-decisions.md` §3 · `component-methods.md` §2.2, §17 · `components.md` §3 W-1 · `unit-of-work.md` §6.3.8 row 4 · `u-8-…-functional-design/domain-entities.md` §2, §6.5 · `nfr-requirements.md` §5.2 |
| **CSRF and CORS** | **There is no CSRF token, and its absence is deliberate.** The controls are **`SameSite=Strict`** — a cross-site request does not carry the cookie at all, so it is unauthenticated and answers **401** — and a **closed** CORS policy accepting only the web container's origin. **Never `Access-Control-Allow-Origin: *` on an authenticated endpoint.** The consequence is a configuration constraint: the API must **not** be configured with a permissive CORS origin and must **not** use `SameSite=None`, or the `SameSite=Strict` protection is defeated. **The policy is fixed; the literal origin is a deployment value with no approved value** | SECURITY-08 · SRS §2.2 · `components.md` §6.2 · `component-dependency.md` §11 constraint 6 · `nfr-requirements.md` §5.3, §10 |
| **Network posture** | **The web container holds no database credential and reaches the API over HTTP only.** No connection string, driver or credential appears anywhere under `web/`, so there are none to leak. `web/` reaches `api` on the internal service name over the Compose network, and there are **exactly three containers — `web`, `api`, PostgreSQL — and no fourth** | SECURITY-07 · D-3 · D-P1-01, D-P1-31 · `component-dependency.md` §6.1, §10, §11 constraint 3 · `unit-of-work.md` §6.3.8 row 5 · `nfr-requirements.md` §5.4 |
| **Input validation** | **The server is the validator, and no client-side rule is invented.** NFR-07 and SECURITY-05 make the server the validator and the API the authority on a 422. **UX-02 is a rendering obligation, not a pre-send check**: the API's `message` appears beside the control the `field` names, in plain words, and **the form keeps what was typed**. **No approved source states a client-side form validation rule** — Open Item 27 item 9 | NFR-07 · SECURITY-05 · UX-02 · SRS §2.1, §8.1 · `component-methods.md` §1.1, §17 · `nfr-requirements.md` §5.5, §10 |
| **Supply chain** | **Pinned, scanned, inventoried — with the scanner and SBOM tool open.** Exact versions or lock files; the **lock file committed**; packages with **no known high or critical security holes**; official or verified registries only; **no `latest` tags**; and **no AI tool folder, its skills or its settings committed** (NFR-21). **The dependency vulnerability scanner and the SBOM tool are not named by any approved source** | NFR-21, NFR-22 · SECURITY-10 · `nfr-requirements.md` §5.6, §10 |
| **Threat model** | **No misuse scenario of its own.** The two named scenarios — credential stuffing and cross-tenant enumeration — are U-3's, answered at the sign-in boundary and by the 404-not-403 rule. This unit's exposure is **token theft from the page**, answered by the `HttpOnly` pattern above, and the **403 handling gap** below | SECURITY-11 · SRS §2.1, §2.2 · `u-3-…-nfr-requirements.md` §5.5 |
| **What the web part does with a 403** | **An unresolved approved-source gap, not a decision.** The status map fixes 403 as "the role is wrong" and the shells are role-selected from the sign-in response, so a 403 is an **out-of-contract state** for the shell that received it. The approved UX requirements name UX-01 through UX-04 only. **No error screen, redirect or toast is designed** — Open Item 27 item 8, **the user's call** | SRS §2.1, §8.1 · `component-methods.md` §1.2, §1.3 · `unit-of-work.md` §3.8 · `nfr-requirements.md` §4, §10 |
| **The sign-out control's placement** | **A recorded choice, not an approved fact.** `application-design.md` §8.4 records the placement as Functional Design's to decide; **the design places it at W-1 and records that placement as a choice**. Open Item 27 item 10 — **this stage does not move it** | `application-design.md` §8.4 · `components.md` W-1 · `nfr-requirements.md` §10 |
| **The shell is selected by the API, not by the browser** | `user.role` in the sign-in response selects W-2, W-3 or W-4. **There is no role picker and no "which are you?" step.** The web part never maps a `code` to a status — that mapping is the API's, done once in C-15 | D-P1-18 · `components.md` §3 W-1, C-15 · `component-methods.md` §1.1, §1.2 · `unit-of-work.md` §6.3.8 row 3 · `nfr-requirements.md` §7 |
| **The `data-testid` obligation** | **Four rules, and U-9 depends on them.** `data-testid` on interactive elements — buttons, inputs, links, forms; **naming `{component}-{element-role}`**; **no dynamic or auto-generated ids** that change between renders; and **values stable across code changes**, changed only when the element's purpose changes. **The naming rule is fixed; the individual strings are a Code Generation detail** | `code-generation.md` Automation Friendly Code Rules · `unit-of-work.md` §3.8, §6.3.8 row 9 · `nfr-requirements.md` §8, §10 |
| **Logging** | **No — the sink is U-1's.** NFR-09 binds project-wide and SECURITY-03's centralized log service is U-1's boundary. **No client log sink, no beacon and no error-reporting service is specified by any approved source** | NFR-09 · SECURITY-03 · `nfr-requirements.md` §11.1 · `u-1-…-nfr-requirements.md` §5.4 |
| **Distributed tracing** | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded as **N/A — the architecture is not multi-service** | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| **Integrity verification** | **No.** SECURITY-13 is fully scoped to U-5's decision fields by D-P1-24. The client writes nothing, so it has no integrity surface of its own | D-P1-24 · `nfr-requirements.md` §11.1 |
| **Compliance constraints** | **No external compliance regime is named.** The binding constraints are the mentor's own rules — including NFR-21's no-AI-folder rule — plus SECURITY-10's SBOM and scanner obligations | NFR-05, NFR-21, NFR-22, NFR-29 · SECURITY-10 · `nfr-requirements.md` §5.6, §8 |

---

## 6. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target, including page-load** | D-P1-23 records that none is defined — **page-load is named in the decision itself** |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **A client bundle budget, a render budget or a concurrent-user target** | No approved source states one |
| **A client request timeout** | RESILIENCY-10 requires the timeout; no approved value exists |
| **What the web part does with a 403** | The status map fixes 403 as "the role is wrong" and the shells are role-selected from the sign-in response — Open Item 27 item 8; **the user's call** |
| **Any client-side form validation rule** | NFR-07 and SECURITY-05 make the server the validator, UX-02 is a rendering obligation, and no approved source states a client-side rule — Open Item 27 item 9 |
| **The sign-out control's placement** | `application-design.md` §8.4 records it as Functional Design's to decide; the design places it at W-1 and records the placement as a choice, not an approved fact — Open Item 27 item 10 |
| **The CORS origin value** | The **policy** is fixed — only the web container's origin, never `SameSite=None` — but the literal origin is a deployment value |
| **The Next.js route and component file layout** | `unit-of-work.md` §5.3 records it as Construction's work |
| **The individual `data-testid` strings** | A Code Generation detail; the **naming rule** is fixed |
| **The concrete `TInput` / `TOutput` bindings of each `useApiMutation` call** | The hook is generic; the approved method shapes fix the endpoints, and the bodies follow the API's contract — Construction's work |
| **The default `pageSize` and its maximum** | No approved value; the web part renders whatever `pageSize` the API returned |
| **Any screen design** | A recorded boundary condition of this unit — `frontend-components.md` describes hierarchy, props, state, flows, validation position and API integration points, and **no layout, no wireframe, no visual design** |
| **The dependency vulnerability scanner and the SBOM tool** | SECURITY-10 requires both; no approved source names either |
| **The index strategy** | Carried from U-6 — the client owns no query |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; no approved decision fixes the path |
| **A queue, a cache, a circuit breaker, a bulkhead, a session store or a CDN** | No approved source specifies any of them; SECURITY-02 is N/A project-wide |
| **An observability platform, dashboard tool, alarm channel or client error-reporting service** | No approved source names one; the obligations are U-1's |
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
| **SECURITY-04** HTTP security headers | **Applicable — pattern allocated in §5.** The HTML-serving endpoints are `web/`'s |
| **SECURITY-05** Input validation | **Applicable in part — pattern allocated in §5**; the server is the validator and the API owns the 422 contract, and **no client-side rule is invented** |
| SECURITY-06 Least-privilege access policies | **Not this unit's** — U-3's role boundary |
| **SECURITY-07** Restrictive network configuration | **Applicable in part — pattern allocated in §5**; the Compose posture itself is U-1's |
| **SECURITY-08** Application-level access control | **Applicable in part — pattern allocated in §5**; the guard itself is U-3's |
| SECURITY-09 Security hardening | **Not this unit's** — U-1's error boundary |
| **SECURITY-10** Software supply chain security | **Applicable — pattern allocated in §5** |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in boundary |
| SECURITY-12 Authentication and credential management | **Not this unit's** — U-3's, with U-1's storage half. **This unit's obligation is the negative one recorded in §5** — it never reads or sets the credential |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields (D-P1-24) |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15 |

**No security rule is non-compliant at this unit.** Five rules — SECURITY-04, -05, -07, -08 and -10 — are allocated here, **SECURITY-04 in full**.

### 7.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 … RESILIENCY-15 | **No rule-level surface at this unit.** `web/` holds no state of its own — no cache of a business figure, no computed balance, no derived team — and the one failure path it owns is the single-place 401 routing. RESILIENCY-08 is **N/A** project-wide |
| RESILIENCY-02, -03, -04, -09, -11, -14, -15 | **Guidance** — answered by Q26–Q33, steering design only, no certified target |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 7.3 PBT Compliance

**NFR Design is not a PBT stage.** Per `property-based-testing.md`, the PBT obligations bind at Functional Design (PBT-01), NFR Requirements (PBT-09), Code Generation (PBT-01…PBT-10) and Build and Test (PBT-08).

| Rule | Status at this unit |
|---|---|
| **PBT-09** Framework selection | **Compliant — referenced, not re-decided.** `fast-check` was selected and recorded in this unit's `tech-stack-decisions.md`. **This stage does not re-open the selection** |
| PBT-01, -02, -03, -04, -05, -06, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**This unit holds no property surface of its own.** `web/` holds no leave logic — no working-day count, no balance projection, no team widening, no decision — so there is no round-trip, invariant, idempotence or state-machine property to write here. **PBT-09 binds at this stage regardless**, because the framework selection is a project-level obligation.

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See U-2's `nfr-requirements.md` §8.1.

---

**End of `nfr-design-patterns.md` for U-8.**
