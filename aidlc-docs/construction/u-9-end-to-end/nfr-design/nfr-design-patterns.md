# NFR Design Patterns — U-9 End-to-End

**Stage:** Construction — NFR Design
**Unit:** U-9 End-to-End
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-9-end-to-end-nfr-design-plan.md`
**Owns:** **No component.** `components.md` §4 records `e2e/` as **not a component** — it is the Playwright test suite, not a component of the running system
**Services:** *(none)* · **Transactions:** *(none)* · **Depends on:** **U-1 … U-8, running.** U-9 runs against the assembled stack, as a client

> This document writes **patterns and references**, never **new rules**. Every pattern below is read from an approved artefact, a closed decision, or the extension baseline, and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.
>
> **The governing workflow** is `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-design.md`. Its five question categories are the section order below.

---

## 1. What this document is

NFR Requirements allocated this unit's obligations. **NFR Design gives them their pattern** — and at this unit the pattern is **verification and release confidence**: the unit's contribution is not a control but the **assertion discipline that proves the controls** — the status **and** the body, on every refusal.

| | |
|---|---|
| **The NFR design weight this unit carries** | **Verification and release confidence.** It is where the coverage floor is measured, where the per-endpoint good-input/bad-input rule is enforced, where the one-command regression rule lives, and where the project's only browser-level execution runs — against a black-box contract that may not reach past the authorization layer |
| **Gate F baseline** | **0 stories · 0 acceptance criteria · 0 numbered checkpoints.** U-9 owns no component, so no story's AC-1 surface resolves to it — **a consequence of the approved map, not a gap** |
| **What it actually owns** | **Execution** — the **253** API-level and the **6** browser-level checkpoints, **261** in total |
| **Unit boundary conditions** | 10 — `unit-of-work.md` §6.3.9 |
| **Extension rules it carries** | SECURITY-08, -10 · PBT-09 |
| **Carries** | **Open Item 25** — the logout coverage gap. No checkpoint is created for `POST /api/auth/logout`, so the suite covers **sixteen of seventeen** endpoints |
| **The absence that is a design fact** | **U-9 is not a container.** D-P1-01 and D-P1-31 fix three — `web`, `api`, PostgreSQL — and `e2e/` is not one of them |
| **The execution-plan rationale it executes** | `execution-plan.md` line 209 names *"the security controls, the structured-logging and correlation-ID scheme, the fail-closed error handling (SECURITY-15), and the health-check and backup-restore designs"*. **At this unit every one of those surfaces binds elsewhere, and the unit's own weight is the assertion discipline that proves them** |

**The eight resiliency decision points are closed.** `requirement-verification-questions.md` line 1329 records *"all eight resiliency decision points are closed."* Q26–Q33 became **D-P1-26 … D-P1-34**. **This stage references them. It does not re-ask them.**

---

## 2. Resilience Patterns

| Pattern | Position | Source |
|---|---|---|
| **Fault tolerance** | **None of its own — it is a client, and a client holds no state.** U-9 is **not a container** and holds nothing the system depends on. A checkpoint that fails is a **red** checkpoint, not a degraded service. **No suite-level fallback, no silent skip and no tolerant assertion is specified by any approved source**, and none is invented | D-P1-01 · D-P1-31 · `components.md` §4 · `nfr-requirements.md` §4, §11.2 |
| **Retry strategy** | **A readiness, health-check, wait or retry policy for the stack is an open parameter.** SRS §7.2 requires config that starts the app — the only approved statement about how the stack comes up for the suite — and **no approved source states a wait policy, a retry count or a backoff**. This is recorded, not filled | SRS §7.2 · NFR-15 · mentor Test rule 4 · `unit-of-work.md` §6.3.9 row 3 · `nfr-requirements.md` §4, §10 |
| **Timeouts** | **The per-test timeout is an open parameter.** The suite's calls are HTTP calls to the running stack and browser actions. **No approved source fixes a per-test timeout, a suite-duration budget or a CI time limit**, and none is invented | NFR-16, NFR-18 · `nfr-requirements.md` §3, §10 |
| **Circuit breaker** | **No.** A test suite has no dependency to break, and no approved source specifies one. RESILIENCY-10's clause is a SHOULD for critical external dependencies of the *running system*, not of its test suite | RESILIENCY-10 · `components.md` §4 |
| **Bulkheads** | **No.** U-9 holds no pool. **The suite's worker count is an open parameter**, not a bulkhead — no approved source fixes it | `nfr-requirements.md` §3, §10 |
| **Graceful degradation** | **There is none, and none should exist.** A checkpoint either passes or fails. **No tolerant assertion, no retry-until-green and no soft skip is invented** — the mentor's rule is that every test passes before hand-in, and a suite that degrades proves nothing | NFR-24 · mentor Test rule 8 · `nfr-requirements.md` §4, §8 |
| **Failure recovery** | **None.** D-P1-26 records no RTO, no RPO, best-effort recovery and no HA, multi-region or automated failover. U-9 holds no state to recover | D-P1-26 · `nfr-requirements.md` §4 |
| **Health checks** | **No — the probes are U-1's.** RESILIENCY-06's shallow and deep probes bind at the `api/` process and PostgreSQL. **No health-endpoint path is fixed by any approved source**, and **no suite-level readiness policy is stated** — that gap is recorded as an open parameter | RESILIENCY-06 · SRS §7.2 · `u-1-…-nfr-requirements.md` §4, §10 · `nfr-requirements.md` §10 |
| **Resiliency testing** | **Referenced, not re-asked.** Q33 → **D-P1-34** fixes a limited set of project-appropriate scenarios as design-time guidance: restarting a stopped application container, handling temporary database unavailability, verifying reconnection. **Scenarios not executable locally must be documented as not applicable or not executable.** No production DR schedule, chaos infrastructure, automated failover, recovery guarantee or Operations-phase commitment | D-P1-34 · D-P1-04 · RESILIENCY-14 · `requirement-verification-questions.md` Q33 |
| **Incident response** | **Referenced, not re-asked.** Q32 → **D-P1-33** fixes a lightweight incident response and COE process for **project and demo issues only**, seven stages in order, with no production on-call, PagerDuty, formal production alerting or production-readiness commitment. Per **D-P1-35** it lives **in `aidlc-state.md` only** | D-P1-33 · D-P1-35 · RESILIENCY-15 |

---

## 3. Scalability Patterns

| Pattern | Position | Source |
|---|---|---|
| **Scaling mechanism** | **None.** U-9 is not a container and has no runtime presence to scale. D-P1-31 fixes one instance of each of the three Compose services, and `e2e/` is not one of them | D-P1-01 · D-P1-31 · `components.md` §4 · `nfr-requirements.md` §2 |
| **Load boundaries** | **~120 employees and 8 managers** — the stack's, not the suite's. No growth pattern, scaling trigger or capacity plan is defined by any approved source | D-P1-23 · `requirements.md` §6.3 · `nfr-requirements.md` §2 |
| **Structural work bound** | **The suite's own execution is bounded by nothing an approved source states.** Its **run-time budget, worker count and per-test timeout are open parameters**. What it *does* run is fixed: **261** checkpoints — **253** API-level and **6** browser-level — adding **no component, service or transaction of its own** | `unit-of-work.md` §6.2, §6.3.9 row 1 · `u-9-…-functional-design/business-logic-model.md` §3 · `nfr-requirements.md` §2, §3, §10 |
| **Result-size bound** | **The suite asserts against whatever the API returned.** It sets no `pageSize` of its own and pages through nothing. **The default `pageSize` and its maximum are not fixed by any approved source** | SRS §2.1 · FR-12 · `component-methods.md` §1 convention 6 · `nfr-requirements.md` §2, §10 |
| **Scaling limits** | **The obligation is recorded; the numbers are open and are U-1's.** RESILIENCY-09 requires minimum and maximum capacity limits and service-quota awareness with an 80% alarm threshold | RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 · `nfr-requirements.md` §11.2 |

---

## 4. Performance Patterns

| Pattern | Position | Source |
|---|---|---|
| **Optimization strategy** | **None.** **No suite-level parallelism scheme, no shared-fixture optimisation and no test-data reuse directive is specified by any approved source**, and none is invented. Duplicated computation is **avoided structurally**: the working-day rule is backend-only, there is **no shared package between `api/` and `web/`**, and `component-dependency.md` constraint 8 forbids importing `api/` internals — so **a checkpoint asserts the figure the API returned; it never recomputes one** | `component-dependency.md` §11 constraint 8 · `application-design.md` §6.10 · `unit-of-work.md` §6.3.9 row 5 · `nfr-requirements.md` §3 |
| **Latency target** | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. **This stage must not invent one** — and it applies to the system under test, not to the suite | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **Throughput target** | **None defined.** Same source and same prohibition | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **The suite's own execution budget** | **An open parameter.** **No approved source states a run-time budget, a worker count or a per-test timeout**, and none is invented. The one-command regression rule fixes *that* it runs, not *how long* it may take | NFR-16, NFR-18 · `nfr-requirements.md` §3, §8, §10 |
| **How the suite is assessed** | **By coverage and by the mentor's rules, not by a timing target.** API **80%**, web **65%**; every acceptance criterion and edge case has at least one test named after it; the regression suite runs by **one command** before each push; every bug fixed gets a test that would have caught it. **U-9 is where the measurement is taken, not where the threshold is set** | NFR-15, NFR-16, NFR-17 · D-P1-23 · SRS §7.2 · mentor Test rules 1, 6, 8 · `unit-of-work.md` §6.3.9 row 9 · `nfr-requirements.md` §8 |
| **Index strategy** | **No — it owns no query.** The suite calls the API and asserts on the response. **Carried from U-6** | SRS §1.2 reason 5 · `u-6-…-nfr-requirements.md` §3, §10 |

---

## 5. Security Patterns

| Pattern | Position | Source |
|---|---|---|
| **Implementation approach** | **Allocation, not invention — and this unit's contribution is the assertion, not the control.** The unit carries **SECURITY-08** (application-level access control) and **SECURITY-10** (software supply chain) **in full**. The guard itself is U-3's; the log boundary is U-1's; the 422 contract is U-4's | `nfr-requirements.md` §5, §11.1 · `aidlc-state.md` SECURITY-08, SECURITY-10 |
| **The assertion** | **The status and the body, on every refusal.** A bad-input checkpoint checks the status **and** the reason `code`; a 422 checks the `field` too; and every refusal checks the body, not only the status. This is what lets the suite tell the several 409 reasons apart — already decided, self-approval, cancel after a decision, overlap and insufficient balance all answer 409, and **the payload's `code` distinguishes them**. **The suite does not map a `code` to a status**; that mapping is the API's, done once in C-15. **This is the unit's contribution to SECURITY-15** — it proves the fail-closed boundary answers what it claims | NFR-07, NFR-15 · SECURITY-15 · mentor Test rule 3 · `component-methods.md` §1.1, §1.2, §16 · SRS §2.1 · `nfr-requirements.md` §7, §11.1 |
| **Access-control evidence** | **Deny-by-default and object-level 404, both evidenced.** The **eight `*(no route)*` rows** — QA-004, QA-196, QA-237, QA-238, QA-239, QA-240, QA-248, QA-250 — prove deny-by-default, and **a route that must not exist and does is a failing checkpoint**. The **eight object-level checkpoints** — QA-068, QA-110, QA-121, QA-128, QA-157, QA-180, QA-181, QA-210 — evidence that another employee's request answers **404, indistinguishable from one that does not exist**. **QA-208 proves the HR officer has no write route.** The suite asserts status **and** body, so a 403 leaking in place of a 404 **fails** the checkpoint rather than passing it | SECURITY-06, SECURITY-08 · NFR-13 · SRS §2.1, §2.2, §2.5 · QA-208 · D-P1-39 · `qa-checkpoints.md` §2 · `nfr-requirements.md` §5.2, §5.3 |
| **The black-box constraint** | **The suite may not reach past the authorization layer.** The `e2e/` dependency matrix marks **`api/` internals with ✗ and PostgreSQL with ✗**; the suite reaches the stack **only through the browser**, and the browser reaches it through `web/`. **Nothing in `e2e/` short-circuits that path**, so no checkpoint can prove an authorization rule by calling past it — every refusal it observes is the one a real user would receive. **No internal access, no direct database read and no test-only endpoint is specified by any approved source** | `component-dependency.md` §5, §10, §11 constraints 4 and 8 · D-4 · `tech-stack-decisions.md` §2 · `components.md` §4 · `unit-of-work.md` §6.3.9 rows 4, 5 · `nfr-requirements.md` §1, §5.1 |
| **The credential at run time** | **From the environment — and the mechanism beyond that is an open parameter.** **QA-245** proves the initial passwords come from **environment only**, and **QA-244** proves **no plain-text password is in the seed or the repository** — the two `*(repo)*` rows. **QA-246** is the single `*(runtime)*` row: the logs of the running application hold **no passwords or tokens**. **No approved source states how the suite obtains a credential at run time beyond that**, and no mechanism is invented. **The seed's shapes are U-1's; its creation and application remain under the user's control** | QA-244, QA-245, QA-246 · FR-08 · D-P1-19 · NFR-05, NFR-09 · SRS §3.1 · mentor Build 5, mentor Build 10 · `unit-of-work.md` §6.3.1 · `nfr-requirements.md` §5.4, §5.5, §10 |
| **Supply chain** | **Pinned, scanned, inventoried — with the scanner and SBOM tool open.** Exact versions or lock files; the **lock file committed**; packages with **no known high or critical security holes**; official or verified registries only; **no `latest` tags**. **The dependency vulnerability scanner and the SBOM tool are not named by any approved source** — carried from U-1 | NFR-22 · SECURITY-10 · `nfr-requirements.md` §5.6, §10 · `u-1-…-nfr-design/nfr-design-patterns.md` §5 |
| **Threat model** | **None of its own.** The two named scenarios — credential stuffing and cross-tenant enumeration — are U-3's. This unit's exposure is the **credential it holds at run time**, answered by the environment-sourced pattern above | SECURITY-11 · SRS §2.1, §2.2 · QA-245 · `u-3-…-nfr-requirements.md` §5.5 |
| **The surfaces no component owns** | **Two `*(repo)*` rows and one `*(runtime)*` row run against things no component owns** — QA-244 and QA-245 against the committed repository, QA-246 against the running application's logs. **The suite runs them without giving them an owner**: a surface naming no component is still a surface a checkpoint runs against. **No component is cited for them and none is invented**, and they are carried with their stories and **not re-homed** | `unit-of-work.md` §6.2 · `unit-of-work-story-map.md` §1.4 · `u-9-…-functional-design/business-rules.md` §4.1 · `nfr-requirements.md` §5.5, §8 |
| **The coverage gap** | **Open Item 25, stated and not filled.** No checkpoint is created for `POST /api/auth/logout`, so the suite covers **sixteen of seventeen** endpoints. **This stage creates no checkpoint to fill the gap** — creating one would be a new Gate F artefact | Open Item 25 · `qa-checkpoints.md` §5 · `nfr-requirements.md` §8.1, §10 · `u-3-…-nfr-requirements.md` §10 |
| **Logging** | **No — the sink is U-1's.** NFR-09 binds project-wide and SECURITY-03's centralized log service is U-1's boundary. **QA-246 is the `*(runtime)*` row that proves it**, and no component owns logging, so none is cited | NFR-09 · SECURITY-03 · QA-246 · `nfr-requirements.md` §11.1 · `u-1-…-nfr-requirements.md` §5.4 |
| **Distributed tracing** | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded as **N/A — the architecture is not multi-service** | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| **Integrity verification** | **No.** SECURITY-13 is fully scoped to U-5's decision fields by D-P1-24. **The suite asserts on the system's integrity; it does not enforce its own** | D-P1-24 · `nfr-requirements.md` §11.1 |
| **Compliance constraints** | **No external compliance regime is named.** The binding constraints are the mentor's own rules — including NFR-21's no-AI-folder rule — plus SECURITY-10's SBOM and scanner obligations | NFR-05, NFR-21, NFR-22, NFR-29 · SECURITY-10 · `nfr-requirements.md` §5.6, §8 |

---

## 6. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **Coverage for `POST /api/auth/logout`** | **Open Item 25.** No story, criterion or checkpoint is created, and U-9 does not fill the gap |
| **Whether the Gate F endpoint-coverage tables in `stories.md` §10 and `qa-checkpoints.md` §5 are amended from sixteen to seventeen** | `application-design.md` §8.3 reports them as affected and left unmodified — **the user's call** |
| **The SR/INV numbering conflict** | `unit-of-work.md` §7.2 reports the design layer's divergence from the SRS and leaves it to the user. **U-9 uses the SRS's numbering only** |
| **The suite's run-time budget, worker count and per-test timeout** | No approved source states one |
| **A readiness, health-check, wait or retry policy for the stack** | SRS §7.2 requires config that starts the app; no approved source states a wait policy |
| **How the suite obtains a credential at run time** | QA-245 fixes that the initial passwords come from the environment; no approved source states the mechanism beyond that |
| **The published `web` port number** | A deployment value; no approved source fixes it |
| **The dependency vulnerability scanner and SBOM tool** | SECURITY-10 requires one; no approved source names it — carried from U-1 |
| **The default `pageSize` and its maximum** | No approved value; the suite asserts against whatever the API returned |
| **The individual `data-testid` strings** | The **rule** is fixed by `code-generation.md`; the values are U-8's and a Code Generation detail |
| **The Playwright spec file layout** | `unit-of-work.md` §5.3 records it as Construction's work |
| **The seed's creation and application** | The seed's **shapes** are U-1's; its creation and application remain under the user's control |
| **A queue, a cache, a circuit breaker, a bulkhead, a session store or a fixture store** | No approved source specifies any of them |
| **An observability platform, dashboard tool or alarm channel** | No approved source names one; the obligations are U-1's |
| **The index strategy** | Carried from U-6 — the suite owns no query |
| **The test-runner choice for the unit tests** | Construction-stage implementation detail. The `e2e/` suite itself is fixed as **Playwright** by D-P1-01 |
| **The eight resiliency decision points Q26–Q33** | **Closed at Requirements Analysis** as D-P1-26 … D-P1-34. **Referenced, not re-asked** |

---

## 7. Extension compliance

### 7.1 Security Compliance

| Rule | Status at this unit |
|---|---|
| SECURITY-01 Encryption | **Not this unit's** — U-1's store |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 Application-level logging | **Not this unit's** — U-1's boundary. **QA-246 is the `*(runtime)*` row that proves it**, and no component owns logging, so none is cited |
| SECURITY-04 HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| SECURITY-05 Input validation | **Not this unit's primary surface** — U-4 owns the 422 contract. **This unit's contribution is the assertion** allocated in §5 |
| SECURITY-06 Least-privilege access policies | **Not this unit's** — U-3's role boundary. **QA-208 proves the HR officer has no write route** |
| SECURITY-07 Restrictive network configuration | **Not this unit's** — U-1's Compose posture |
| **SECURITY-08** Application-level access control | **Applicable — pattern allocated in §5.** The object-level 404 rule is evidenced by eight checkpoints, and deny-by-default by the eight `*(no route)*` rows. **The guard itself is U-3's** |
| SECURITY-09 Security hardening | **Not this unit's** — U-1's error boundary |
| **SECURITY-10** Software supply chain security | **Applicable — pattern allocated in §5** |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in boundary |
| SECURITY-12 Authentication and credential management | **Not this unit's** — U-3's, with U-1's storage half. **This unit's contribution is the environment-sourced credential pattern in §5** |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields (D-P1-24) |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15. **This unit's contribution is the assertion pattern allocated in §5** — the status **and** the body, on every refusal |

**No security rule is non-compliant at this unit.** Two rules — SECURITY-08 and SECURITY-10 — are allocated here in full.

### 7.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 … RESILIENCY-15 | **No rule-level surface at this unit.** U-9 is not a container and holds no state of its own — it runs against the assembled stack as a black-box client. RESILIENCY-08 is **N/A** project-wide |
| RESILIENCY-02, -03, -04, -09, -11, -14, -15 | **Guidance** — answered by Q26–Q33, steering design only, no certified target |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 7.3 PBT Compliance

**NFR Design is not a PBT stage.** Per `property-based-testing.md`, the PBT obligations bind at Functional Design (PBT-01), NFR Requirements (PBT-09), Code Generation (PBT-01…PBT-10) and Build and Test (PBT-08).

| Rule | Status at this unit |
|---|---|
| **PBT-09** Framework selection | **Compliant — referenced, not re-decided.** `fast-check` was selected and recorded in this unit's `tech-stack-decisions.md`. **This stage does not re-open the selection** |
| PBT-01, -02, -03, -04, -05, -06, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**This unit holds no property-based tests of its own — and that is a consequence of what U-9 is.** Its **261** checkpoints are example-based, each named after the acceptance criterion or rule it closes. **The property surface lives in the units:** PBT-02's round trip in U-7, PBT-03's balance invariant and PBT-04's stability in U-2, PBT-06's state-machine sequence in U-5. **PBT-09 binds at this stage regardless**, because the framework selection is a project-level obligation.

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See U-2's `nfr-requirements.md` §8.1.

---

**End of `nfr-design-patterns.md` for U-9.**
