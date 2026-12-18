# NFR Design Plan — U-8 Web

**Stage:** Construction — NFR Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-design.md`
**Authorized by:** the user's NFR Design authorization of 2026-12-15 — all nine units, one continuous execution, no per-unit approval stop.
**Unit slug:** `u-8-web`. The workflow's `{unit-name}` placeholder is not fixed by any approved document; this slug is a **directory-placement choice only**, identical to the one the Functional Design and NFR Requirements plans used.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The browser client: sign-in, the three role shells and the shared UI |
| **Owns** | **W-1** Auth screens · **W-2** Employee shell · **W-3** Manager shell · **W-4** HR shell · **W-5** Shared UI |
| **Services** | *(none)* — `web/` has no service layer; it calls the API over HTTP |
| **Transactions** | *(none)* |
| **Depends on** | **the API's HTTP contract — not on a unit.** Under D-UG-01 the initial shared OpenAPI document is authored by U-3; U-4, U-5, U-6 and U-7 add their own endpoint contracts; **U-8 consumes it** |
| **Gate F baseline** | 1 story · 4 acceptance criteria · 4 numbered checkpoints — `unit-of-work-story-map.md` §2 U-8 (E-06-S9) |
| **Unit boundary conditions** | 10 — `unit-of-work.md` §6.3.8 |
| **The NFR design weight this unit carries** | **Browser-side security and the client boundary.** It is the only unit with UI, so it is where SECURITY-04's HTTP security headers land in full, where the credential-never-reaches-JavaScript pattern is enforced, and where the CORS and `SameSite` posture is recorded. It is also the unit that carries the `data-testid` obligation U-9's browser-level checkpoints depend on |
| **Carries** | The `data-testid` obligation U-9's browser-level checkpoints depend on |
| **The absence that is a design fact** | **There is no client-side working-day function anywhere in `web/`**, and no shared package between `api/` and `web/` |

**Step 1 sources read.** `aidlc-docs/construction/u-8-web/nfr-requirements/nfr-requirements.md` (all 253 lines) and `tech-stack-decisions.md` (all 146 lines) · `aidlc-docs/construction/u-8-web/functional-design/business-logic-model.md`, `business-rules.md` · `aidlc-docs/inception/requirements/requirements.md` §6.1–§6.4 · `aidlc-docs/inception/requirements/srs.md` §2.1, §2.2, §6.5, §7.4 · `aidlc-docs/inception/plans/execution-plan.md` NFR Design rationale · `aidlc-docs/aidlc-state.md` SECURITY-01…15, RESILIENCY-01…15, PBT-01…10, the eight closed resiliency decision points · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/security/baseline/security-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/resiliency/baseline/resiliency-baseline.md`.

**The execution-plan rationale this stage is executing.** `execution-plan.md` line 209 records NFR Design as **EXECUTE** — *"It is where the NFR patterns are written into the design and where the enabled extension baselines are given their concrete form — the security controls, the structured-logging and correlation-ID scheme, the fail-closed error handling (SECURITY-15), and the health-check and backup-restore designs."* At this unit the **security controls** half is the whole weight — SECURITY-04 in full, plus the negative credential pattern — and the health-check and backup-restore halves bind elsewhere.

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
| 1 | What fault-tolerance approach does this unit carry? | **Fail closed at the client boundary, with one owned failure path.** `web/` holds **no state of its own** — no cache of a business figure, no computed balance, no derived team. The **one failure path it owns is the single-place 401 routing**: a 401 from any call routes to sign-in from one place, not per screen. **No client-side retry, no offline mode and no optimistic-update fallback is specified by any approved source**, and none is invented | `nfr-requirements.md` §4, §7, §11.2 · `components.md` W-1…W-5 · `unit-of-work.md` §6.3.8 |
| 2 | Is there a retry strategy? | **No approved source states one, and none is invented.** D-P1-34's three named local resiliency scenarios are scenarios, not a retry policy, and none has a client surface. **No client retry, backoff or reconnection mechanism is specified** | D-P1-34 · RESILIENCY-10 · `nfr-requirements.md` §7 |
| 3 | Are timeouts configured on the unit's external calls? | **The obligation is fixed; no value exists.** RESILIENCY-10 requires explicit timeouts — no unbounded waits — on the unit's external calls, and `web/`'s external call is the HTTP call to the API. **No approved source fixes a client request timeout**, and none is invented | RESILIENCY-10 · `nfr-requirements.md` §7 |
| 4 | Is a circuit breaker required? | **SHOULD, with no target and no approved configuration.** RESILIENCY-10's clause is a SHOULD for critical external dependencies *"or documented as not applicable"*. `web/`'s only external dependency is the API over HTTP. **No approved source specifies a client circuit breaker, and none is invented** | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| 5 | Are bulkheads required? | **SHOULD, and no client pool exists.** The connection pool is the API's and is U-1's. `web/` has no pool, no worker pool and no per-dependency isolation, and **no approved source specifies one** | RESILIENCY-10 · `nfr-requirements.md` §7 |
| 6 | What is the graceful-degradation behaviour? | **The screen renders what the API returned, or it renders the failure.** `web/` holds nothing to degrade *to* — no cached figure, no computed balance. **No stale-while-revalidate, no cached shell and no offline read is invented** | RESILIENCY-10 · NFR-07 · `nfr-requirements.md` §4, §11.2 |
| 7 | What failure-recovery expectation does the unit carry? | **None with an objective.** D-P1-26 records no RTO, no RPO, best-effort recovery and no HA, multi-region or automated failover. `web/` holds no state to recover | D-P1-26 · `nfr-requirements.md` §4 |
| 8 | Does the unit carry a health check? | **No — the probes are U-1's.** RESILIENCY-06's shallow and deep probes bind at the `api/` process and PostgreSQL. **No health-endpoint path is fixed by any approved source**, and none is invented for `web/` | RESILIENCY-06 · `u-1-…-nfr-requirements.md` §4, §10 |
| 9 | Is there a resiliency testing approach, and must it be re-asked here? | **No — asked and answered at Requirements Analysis, and this stage references it rather than re-asking it.** Q33 → **D-P1-34** fixes a limited set of project-appropriate resiliency test scenarios as design-time guidance: restarting a stopped application container, handling temporary database unavailability, verifying reconnection. No production DR schedule, chaos infrastructure, automated failover, recovery guarantee or Operations-phase commitment | D-P1-34 · D-P1-04 · RESILIENCY-14 · `requirement-verification-questions.md` Q33 |
| 10 | Is there an incident-response process, and must it be re-asked here? | **No — asked and answered.** Q32 → **D-P1-33** fixes a lightweight incident response and COE process for project and demo issues only, seven stages in order. Per **D-P1-35** it is recorded **in `aidlc-state.md` only**. RESILIENCY-15's clarifying question was discharged at Requirements Analysis | D-P1-33 · D-P1-35 · RESILIENCY-15 |

### 3.2 Scalability Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 11 | What scaling mechanism does the unit carry? | **None.** D-P1-31 fixes one instance of each Compose service with no cluster, scheduler or service discovery, and `web/` is one of those three containers. RESILIENCY-09 is **Guidance**, expressed as container resource limits and documented upstream limits | D-P1-31 · RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 |
| 12 | What are the load boundaries? | **The design load is ~120 employees and 8 managers.** No growth pattern, scaling trigger, capacity plan or **concurrent-user target** is defined by any approved source, and none is invented | D-P1-23 · `requirements.md` §6.3 · `nfr-requirements.md` §2, §10 |
| 13 | What bounds a single read's result size? | **The web part renders whatever `pageSize` the API returned.** It sets no `pageSize` of its own. **The default `pageSize` and its maximum are not fixed by any approved source**, and none is invented | SRS §2.1 · FR-12 · `nfr-requirements.md` §2, §10 |
| 14 | What bounds the unit's own work structurally? | **No client-side business logic.** There is **no client-side working-day function anywhere in `web/`** and **no shared package between `api/` and `web/`**. The client renders and calls; it computes nothing the API owns | `unit-of-work.md` §6.3.8 · `nfr-requirements.md` §1, §2 |
| 15 | Are scaling limits documented at this unit? | **The obligation is recorded; the numbers are open and are U-1's.** RESILIENCY-09 requires minimum and maximum capacity limits and service-quota awareness with an 80% alarm threshold; the practical expression is container resource limits and documented upstream limits | RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 · `nfr-requirements.md` §11.2 |

### 3.3 Performance Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 16 | What optimization strategy does the unit carry? | **None.** **No client bundle budget, no render budget and no code-splitting directive is stated by any approved source**, and none is invented | `nfr-requirements.md` §3, §10 |
| 17 | What latency target applies? | **None.** D-P1-23 records that no response-time, **page-load**, throughput or concurrent-user target is defined — **page-load is named in the decision itself**. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 · `nfr-requirements.md` §3, §10 |
| 18 | What throughput requirement applies? | **None defined.** Same source and same prohibition | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| 19 | How is the client code assessed instead? | **By the mentor's quality thresholds, not by a timing target.** **Web coverage 65%**; complexity **≤ 15** per function; under **5%** duplication; no dead code or debug lines; no linter rule switched off to hide a warning | NFR-17, NFR-19, NFR-20 · D-P1-23 · `nfr-requirements.md` §3, §8 |
| 20 | Does the unit carry a caching pattern? | **No.** No approved source specifies a client cache, a service worker, a CDN or an HTTP cache directive. **No cache is invented** | SECURITY-02 · `nfr-requirements.md` §3, §11.1 |
| 21 | Does the unit carry an index or query strategy? | **No — it owns no query.** The client calls the API over HTTP and renders what comes back. **The index strategy is an open parameter carried from U-6** | SRS §1.2 reason 5 · `u-6-…-nfr-requirements.md` §3, §10 |

### 3.4 Security Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 22 | What is the security implementation approach? | **Allocation, not invention.** The unit carries **SECURITY-04** (HTTP security headers) **in full** — the HTML-serving endpoints are `web/`'s — plus **SECURITY-05 in part**, **SECURITY-07 in part**, **SECURITY-08 in part** and **SECURITY-10 in full** | `nfr-requirements.md` §5, §11.1 · `aidlc-state.md` SECURITY-04, -05, -07, -08, -10 |
| 23 | What is the HTTP-header pattern? | **SECURITY-04's obligations, with the values from the baseline.** The HTML-serving endpoints are `web/`'s, so the header set binds here. **No approved source fixes a header value beyond the baseline's own verification criteria**, and none is invented | SECURITY-04 · `nfr-requirements.md` §5.1, §11.1 · `aidlc-state.md` SECURITY-04 |
| 24 | What is the credential pattern? | **The credential never reaches the JavaScript.** The web part **never reads or sets the credential** — the token is carried in an `HttpOnly` cookie the script cannot touch. This is the unit's negative obligation, and it is what makes the client unable to leak the token | SRS §2.2 · `tech-stack-decisions.md` §3 · `nfr-requirements.md` §5.2 |
| 25 | What is the CORS and cookie pattern? | **The policy is fixed; the literal origin is a deployment value.** Only the web container's origin is allowed, and **`SameSite=None` is never used** — `SameSite=Strict` is the posture. **The literal origin value is not fixed by any approved source**, and none is invented | SECURITY-08 · SRS §2.2 · `nfr-requirements.md` §5.3, §10 |
| 26 | What is the input-validation pattern? | **The server is the validator, and no client-side rule is invented.** NFR-07 and SECURITY-05 make the server the validator, the API owns the 422 contract, and **UX-02 is a rendering obligation, not a validation rule**. **No approved source states a client-side form validation rule** — Open Item 27 item 9 | NFR-07 · SECURITY-05 · UX-02 · `nfr-requirements.md` §5.5, §10 |
| 27 | What is the network posture at this unit? | **The web container holds no database credential and reaches the API over HTTP only.** The Compose posture itself is U-1's; this unit's contribution is the negative one — no credential, no direct database path | SECURITY-07 · D-P1-31 · `nfr-requirements.md` §5.4 |
| 28 | What is the supply-chain pattern? | **Pinned, scanned, inventoried — with the scanner and SBOM tool open.** Exact versions or lock files; the **lock file committed**; packages with **no known high or critical security holes**; **no unused dependencies**; official or verified registries only; an **SBOM for production deployments**; **no `latest` tags**. **The dependency vulnerability scanner and the SBOM tool are not named by any approved source**, and none is invented | NFR-22 · SECURITY-10 · `nfr-requirements.md` §5.6, §10 |
| 29 | What threat model applies to the unit? | **No misuse scenario of its own.** The two named scenarios — credential stuffing and cross-tenant enumeration — are U-3's and are answered at the sign-in boundary and by the 404-not-403 rule. This unit's exposure is **token theft from the page**, answered by the `HttpOnly` pattern above, and the **403 handling gap** below | SECURITY-11 · SRS §2.1, §2.2 · `u-3-…-nfr-requirements.md` §5.5 |
| 30 | What does the web part do with a 403? | **An unresolved approved-source gap, not a decision.** The status map fixes 403 as "the role is wrong" and the shells are role-selected from the sign-in response, so **no error screen, redirect or toast is designed**. Open Item 27 item 8 — **the user's call**. This stage designs nothing | SRS §2.1 · `component-methods.md` §1.2 · `nfr-requirements.md` §4, §10 |
| 31 | What is the sign-out control's placement? | **A recorded choice, not an approved fact.** `application-design.md` §8.4 records the placement as Functional Design's to decide; **the design places it at W-1 and records that placement as a choice**. Open Item 27 item 10 — **this stage does not move it** | `application-design.md` §8.4 · `components.md` W-1 · `nfr-requirements.md` §10 |
| 32 | Does the unit carry a logging pattern? | **No — the sink is U-1's.** NFR-09 binds project-wide and SECURITY-03's centralized log service is U-1's boundary. **No client log sink, no beacon and no error-reporting service is specified by any approved source**, and none is invented | NFR-09 · SECURITY-03 · `nfr-requirements.md` §11.1 · `u-1-…-nfr-requirements.md` §5.4 |
| 33 | Is distributed tracing required? | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded as **N/A — the architecture is not multi-service** | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| 34 | Are there compliance constraints that bind the pattern? | **No external compliance regime is named by any approved source.** The binding constraints are the mentor's own rules plus SECURITY-10's SBOM and scanner obligations | NFR-05, NFR-22, NFR-29 · SECURITY-10 · `nfr-requirements.md` §5.6, §8 |
| 35 | Does the unit carry an integrity-verification pattern? | **No.** SECURITY-13 is fully scoped to U-5's decision fields by D-P1-24. The client writes nothing, so it has no integrity surface of its own | D-P1-24 · `nfr-requirements.md` §11.1 |

### 3.5 Logical Components

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 36 | Which logical components does this unit's design already name? | **One — the `useApiMutation` hook, and it is a code-level boundary rather than infrastructure.** The approved method shapes fix the endpoints; the hook is generic. **The concrete `TInput` / `TOutput` bindings of each call are Construction's work**, and none is invented. No queue, cache, probe or sink is named at this unit | `components.md` W-5 · `component-methods.md` · `nfr-requirements.md` §7, §10 |
| 37 | Is a queue required? | **No.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system, and the client has nothing to enqueue | SRS §2.1–§2.5 · `nfr-requirements.md` §2 |
| 38 | Is a cache required? | **No.** No approved source specifies a client cache, a service worker, a CDN or an HTTP cache directive at any layer. **`web/` holds no cache of a business figure** — that absence is what makes the 401 routing the unit's only owned failure path | SECURITY-02 · `nfr-requirements.md` §3, §4, §11.2 |
| 39 | Is a circuit breaker a logical component here? | **Not as a component.** RESILIENCY-10's clause is a SHOULD and the unit's only external dependency is the API over HTTP. **No approved source specifies one, and none is invented** | RESILIENCY-10 · `component-dependency.md` §11 · D-P1-31 |
| 40 | Is a bulkhead a logical component here? | **Not as a component.** `web/` has no pool of any kind; the connection pool is the API's and is U-1's | RESILIENCY-10 · `nfr-requirements.md` §7 |
| 41 | Is a session store, token denylist or refresh-token mechanism required? | **No.** No approved source specifies one, and the credential lives in an `HttpOnly` cookie the script cannot read. **The client holds no session state of its own** | SRS §2.2 notes · `services.md` §5.4 · `nfr-requirements.md` §5.2 · `u-3-…-nfr-requirements.md` §4, §10 |
| 42 | Is a backup component required? | **No — RESILIENCY-12 binds at U-1's store.** The client holds no data of its own | RESILIENCY-12 · `u-1-…-nfr-requirements.md` §11.2 |
| 43 | Is a secrets manager a logical component? | **Not named, and not applicable.** The web container holds **no database credential** and never handles one; the discipline binds at U-1 and U-3 | SECURITY-07, SECURITY-12 · D-P1-19 · `nfr-requirements.md` §5.4 |
| 44 | Is an observability stack a logical component? | **No — the obligations are U-1's.** RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at U-1. **No client error-reporting service is specified by any approved source** | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| 45 | Is a CDN or edge component required? | **No — and SECURITY-02 is N/A project-wide.** No load balancer, API gateway or CDN exists in this project, so the access-logging obligation on network intermediaries has no surface | SECURITY-02 · `aidlc-state.md` SECURITY-02 · `nfr-requirements.md` §11.1 |
| 46 | What integration patterns connect this unit to the rest of the system? | **One synchronous HTTP call per action, over the browser's own origin.** `web/` has **no service layer** — it calls the API over HTTP and renders what it gets. The token travels in an `HttpOnly` cookie; **the API never calls `web/`**; and there is no message bus, no event stream, no webhook and no server-initiated push | `component-dependency.md` §6.1, §10, §11 · `components.md` W-1…W-5 · `nfr-requirements.md` §1, §5.3 |
| 47 | What is the unit's one structural obligation, stated as a pattern? | **The stack is a boundary, not a second implementation.** There is **no client-side working-day function anywhere in `web/`** and **no shared package between `api/` and `web/`** — the client computes nothing the API owns, so a rule can never diverge between the two. That is what makes the `data-testid` obligation U-9 depends on a pure rendering contract rather than a second source of truth | `tech-stack-decisions.md` §2 · `unit-of-work.md` §6.3.8 · `nfr-requirements.md` §1 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `aidlc-docs/construction/u-8-web/nfr-design/nfr-design-patterns.md` | The resilience, scalability, performance and security patterns this unit carries — each read from an approved source and cited, with the positions the stage must not invent and the three extension-compliance tables |
| `aidlc-docs/construction/u-8-web/nfr-design/logical-components.md` | The one code-level boundary component the approved design names at this unit, its integration patterns, the components this stage explicitly does **not** introduce, and every open parameter carried forward |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Any performance target, including page-load** | D-P1-23 records that none is defined — **page-load is named in the decision itself**. This stage must not invent one |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined. This stage must not invent one |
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
| **Any screen design** | A recorded boundary condition of this unit |
| **The dependency vulnerability scanner and the SBOM tool** | SECURITY-10 requires both; no approved source names either |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; no approved decision fixes the path |
| **A queue, a cache, a circuit breaker, a bulkhead, a session store or a CDN** | No approved source specifies any of them; SECURITY-02 is N/A project-wide |
| **An observability platform, dashboard tool, alarm channel or client error-reporting service** | No approved source names one; the obligations are U-1's |
| **The index strategy** | Carried from U-6 — the client owns no query |
| **The test-runner choice** | Construction-stage implementation detail |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes patterns and logical components, never new rules |
