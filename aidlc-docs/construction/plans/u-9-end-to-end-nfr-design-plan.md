# NFR Design Plan — U-9 End-to-End

**Stage:** Construction — NFR Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-design.md`
**Authorized by:** the user's NFR Design authorization of 2026-12-15 — all nine units, one continuous execution, no per-unit approval stop.
**Unit slug:** `u-9-end-to-end`. The workflow's `{unit-name}` placeholder is not fixed by any approved document; this slug is a **directory-placement choice only**, identical to the one the Functional Design and NFR Requirements plans used.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The Playwright suite that runs against the assembled stack as a black-box client |
| **Owns** | **No component.** `components.md` §4 records `e2e/` as **not a component** — it is the Playwright test suite, not a component of the running system |
| **Services** | *(none)* |
| **Transactions** | *(none)* |
| **Depends on** | **U-1 … U-8, running.** U-9 runs against the assembled stack, as a client |
| **Gate F baseline** | **0 stories · 0 acceptance criteria · 0 numbered checkpoints.** U-9 owns no component, so no story's AC-1 surface resolves to it — **a consequence of the approved map, not a gap** |
| **What it actually owns** | **Execution** — the **253** API-level and the **6** browser-level checkpoints, **261** in total |
| **Unit boundary conditions** | 10 — `unit-of-work.md` §6.3.9 |
| **The NFR design weight this unit carries** | **Verification and release confidence.** It is where the coverage floor is measured, where the per-endpoint good-input/bad-input rule is enforced, where the one-command regression rule lives, and where the project's only browser-level execution runs — against a black-box contract that may not reach past the authorization layer |
| **Carries** | **Open Item 25** — the logout coverage gap. No checkpoint is created for `POST /api/auth/logout`, so the suite covers **sixteen of seventeen** endpoints |
| **The absence that is a design fact** | **U-9 is not a container.** D-P1-01 and D-P1-31 fix three — `web`, `api`, PostgreSQL — and `e2e/` is not one of them |

**Step 1 sources read.** `aidlc-docs/construction/u-9-end-to-end/nfr-requirements/nfr-requirements.md` (all 244 lines) and `tech-stack-decisions.md` (all 148 lines) · `aidlc-docs/construction/u-9-end-to-end/functional-design/business-logic-model.md`, `business-rules.md` · `aidlc-docs/inception/requirements/requirements.md` §6.1–§6.4 · `aidlc-docs/inception/requirements/srs.md` §2.1, §7.2, §7.4 · `aidlc-docs/inception/plans/execution-plan.md` NFR Design rationale · `aidlc-docs/aidlc-state.md` SECURITY-01…15, RESILIENCY-01…15, PBT-01…10, the eight closed resiliency decision points · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/security/baseline/security-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/resiliency/baseline/resiliency-baseline.md`.

**The execution-plan rationale this stage is executing.** `execution-plan.md` line 209 records NFR Design as **EXECUTE** — *"It is where the NFR patterns are written into the design and where the enabled extension baselines are given their concrete form — the security controls, the structured-logging and correlation-ID scheme, the fail-closed error handling (SECURITY-15), and the health-check and backup-restore designs."* At this unit every one of those surfaces binds elsewhere, and the unit's own weight is the **assertion discipline** that proves them: the status **and** the body, on every refusal.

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
| 1 | What fault-tolerance approach does this unit carry? | **None of its own — it is a client, and a client holds no state.** U-9 is **not a container** and holds nothing the system depends on. A checkpoint that fails is a **red** checkpoint, not a degraded service. **No suite-level fallback, no silent skip and no tolerant assertion is specified by any approved source**, and none is invented | D-P1-01 · D-P1-31 · `components.md` §4 · `nfr-requirements.md` §4, §11.2 |
| 2 | Is there a retry strategy? | **A readiness, health-check, wait or retry policy for the stack is an open parameter.** SRS §7.2 requires config that starts the app; **no approved source states a wait policy, a retry count or a backoff**, and none is invented. This is recorded, not filled | SRS §7.2 · `nfr-requirements.md` §4, §10 |
| 3 | Are timeouts configured on the unit's external calls? | **The per-test timeout is an open parameter.** The suite's calls are HTTP calls to the running stack and browser actions. **No approved source fixes a per-test timeout**, and none is invented | `nfr-requirements.md` §3, §10 |
| 4 | Is a circuit breaker required? | **No.** A test suite has no dependency to break, and no approved source specifies one. RESILIENCY-10's clause is a SHOULD for critical external dependencies of the *running system*, not of its test suite | RESILIENCY-10 · `components.md` §4 |
| 5 | Are bulkheads required? | **No.** U-9 holds no pool. **The suite's worker count is an open parameter**, not a bulkhead — no approved source fixes it | `nfr-requirements.md` §3, §10 |
| 6 | What is the graceful-degradation behaviour? | **There is none, and none should exist.** A checkpoint either passes or fails. **No tolerant assertion, no retry-until-green and no soft skip is invented** — the mentor's rule is that every test passes before hand-in, and a suite that degrades proves nothing | NFR-24 · mentor Test rule 8 · `nfr-requirements.md` §4, §8 |
| 7 | What failure-recovery expectation does the unit carry? | **None.** D-P1-26 records no RTO, no RPO, best-effort recovery and no HA, multi-region or automated failover. U-9 holds no state to recover | D-P1-26 · `nfr-requirements.md` §4 |
| 8 | Does the unit carry a health check? | **No — the probes are U-1's.** RESILIENCY-06's shallow and deep probes bind at the `api/` process and PostgreSQL. **No health-endpoint path is fixed by any approved source**, and **no suite-level readiness policy is stated** — that gap is recorded as an open parameter | RESILIENCY-06 · SRS §7.2 · `u-1-…-nfr-requirements.md` §4, §10 · `nfr-requirements.md` §10 |
| 9 | Is there a resiliency testing approach, and must it be re-asked here? | **No — asked and answered at Requirements Analysis, and this stage references it rather than re-asking it.** Q33 → **D-P1-34** fixes a limited set of project-appropriate resiliency test scenarios as design-time guidance: restarting a stopped application container, handling temporary database unavailability, verifying reconnection. **Scenarios not executable locally must be documented as not applicable or not executable.** No production DR schedule, chaos infrastructure, automated failover, recovery guarantee or Operations-phase commitment | D-P1-34 · D-P1-04 · RESILIENCY-14 · `requirement-verification-questions.md` Q33 |
| 10 | Is there an incident-response process, and must it be re-asked here? | **No — asked and answered.** Q32 → **D-P1-33** fixes a lightweight incident response and COE process for **project and demo issues only**, seven stages in order, with no production on-call, PagerDuty, formal production alerting or production-readiness commitment. Per **D-P1-35** it is recorded **in `aidlc-state.md` only**. RESILIENCY-15's clarifying question was discharged at Requirements Analysis | D-P1-33 · D-P1-35 · RESILIENCY-15 |

### 3.2 Scalability Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 11 | What scaling mechanism does the unit carry? | **None.** U-9 is not a container and has no runtime presence to scale. D-P1-31 fixes one instance of each of the three Compose services, and `e2e/` is not one of them | D-P1-01 · D-P1-31 · `components.md` §4 · `nfr-requirements.md` §2 |
| 12 | What are the load boundaries? | **The design load is ~120 employees and 8 managers** — the stack's, not the suite's. No growth pattern, scaling trigger or capacity plan is defined by any approved source | D-P1-23 · `requirements.md` §6.3 · `nfr-requirements.md` §2 |
| 13 | What bounds the suite's own execution? | **The suite's run-time budget, worker count and per-test timeout are open parameters.** **No approved source states any of the three**, and none is invented | `nfr-requirements.md` §3, §10 |
| 14 | What bounds a single read's result size? | **The suite asserts against whatever the API returned.** It sets no `pageSize` of its own. **The default `pageSize` and its maximum are not fixed by any approved source**, and none is invented | SRS §2.1 · FR-12 · `nfr-requirements.md` §2, §10 |
| 15 | Are scaling limits documented at this unit? | **The obligation is recorded; the numbers are open and are U-1's.** RESILIENCY-09 requires minimum and maximum capacity limits and service-quota awareness with an 80% alarm threshold; the practical expression is container resource limits and documented upstream limits | RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 · `nfr-requirements.md` §11.2 |

### 3.3 Performance Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 16 | What optimization strategy does the unit carry? | **None.** **No suite-level parallelism scheme, no shared-fixture optimisation and no test-data reuse directive is specified by any approved source**, and none is invented | `nfr-requirements.md` §3 |
| 17 | What latency target applies? | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. **This stage must not invent one** — and it applies to the system under test, not to the suite | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| 18 | What throughput requirement applies? | **None defined.** Same source and same prohibition | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| 19 | What is the suite's own execution budget? | **An open parameter.** **No approved source states a run-time budget, a worker count or a per-test timeout**, and none is invented. The one-command regression rule fixes *that* it runs, not *how long* it may take | NFR-16 · `nfr-requirements.md` §3, §8, §10 |
| 20 | Does the unit carry an index strategy? | **No — it owns no query.** The suite calls the API and asserts on the response. **The index strategy is an open parameter carried from U-6** | SRS §1.2 reason 5 · `u-6-…-nfr-requirements.md` §3, §10 |
| 21 | How is the suite assessed? | **By coverage and by the mentor's rules.** API **80%**, web **65%**; every acceptance criterion and edge case has at least one test named after it; the regression suite runs by **one command** before each push; every bug fixed gets a test that would have caught it | NFR-15, NFR-16, NFR-17 · mentor Test rules 1, 6, 8 · `nfr-requirements.md` §8 |

### 3.4 Security Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 22 | What is the security implementation approach? | **Allocation, not invention — and this unit's contribution is the assertion, not the control.** The unit carries **SECURITY-08** (application-level access control) and **SECURITY-10** (software supply chain) **in full**. The guard itself is U-3's; the log boundary is U-1's; the 422 contract is U-4's | `nfr-requirements.md` §5, §11.1 · `aidlc-state.md` SECURITY-08, SECURITY-10 |
| 23 | What is the assertion pattern? | **The status and the body, on every refusal.** A bad-input checkpoint checks the status **and** the reason `code`; a 422 checks the `field`; and every refusal checks the body, not only the status. **This is the unit's contribution to SECURITY-15** — it proves the fail-closed boundary answers what it claims | NFR-07 · SECURITY-15 · `nfr-requirements.md` §7, §11.1 |
| 24 | What is the access-control evidence pattern? | **Deny-by-default and object-level 404, both evidenced.** The **eight `*(no route)*` rows** prove deny-by-default, and the **eight checkpoints** evidence the object-level 404-not-403 rule. **QA-208 proves the HR officer has no write route** | SECURITY-06, SECURITY-08 · SRS §2.1, §2.2 · QA-208 · `nfr-requirements.md` §5.2, §5.3, §11.1 |
| 25 | What is the black-box constraint? | **The suite may not reach past the authorization layer.** It runs against the assembled stack as a client, asserting on the HTTP contract. **No internal access, no direct database read and no test-only endpoint is specified by any approved source**, and none is invented | `tech-stack-decisions.md` §2 · `components.md` §4 · `nfr-requirements.md` §1, §5 |
| 26 | How does the suite obtain a credential at run time? | **From the environment — and the mechanism beyond that is an open parameter.** QA-245 fixes that the initial passwords come from the environment. **No approved source states the mechanism beyond that**, and none is invented | QA-245 · D-P1-19 · SRS §3.1 · `nfr-requirements.md` §5.4, §10 |
| 27 | What is the supply-chain pattern? | **Pinned, scanned, inventoried — with the scanner and SBOM tool open.** Exact versions or lock files; the **lock file committed**; packages with **no known high or critical security holes**; **no unused dependencies**; official or verified registries only; an **SBOM for production deployments**; **no `latest` tags**. **The dependency vulnerability scanner and the SBOM tool are not named by any approved source** — carried from U-1 — and none is invented | NFR-22 · SECURITY-10 · `nfr-requirements.md` §5.6, §10 · `u-1-…-nfr-design-plan.md` Q28 |
| 28 | What threat model applies to the unit? | **None of its own.** The two named misuse scenarios are U-3's. This unit's exposure is the **credential it holds at run time**, answered by the environment-sourced pattern above | SECURITY-11 · SRS §2.1, §2.2 · QA-245 · `u-3-…-nfr-requirements.md` §5.5 |
| 29 | Does the unit carry a logging pattern? | **No — the sink is U-1's.** NFR-09 binds project-wide and SECURITY-03's centralized log service is U-1's boundary. **QA-246 is the `*(runtime)*` row that proves it**, and no component owns logging, so none is cited | NFR-09 · SECURITY-03 · QA-246 · `nfr-requirements.md` §11.1 · `u-1-…-nfr-requirements.md` §5.4 |
| 30 | Is distributed tracing required? | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded as **N/A — the architecture is not multi-service** | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| 31 | Are there compliance constraints that bind the pattern? | **No external compliance regime is named by any approved source.** The binding constraints are the mentor's own rules plus SECURITY-10's SBOM and scanner obligations | NFR-05, NFR-22, NFR-29 · SECURITY-10 · `nfr-requirements.md` §5.6, §8 |
| 32 | Does the unit carry an integrity-verification pattern? | **No.** SECURITY-13 is fully scoped to U-5's decision fields by D-P1-24. The suite asserts on the system's integrity; it does not enforce its own | D-P1-24 · `nfr-requirements.md` §11.1 |
| 33 | What is the unit's position on the coverage gap? | **Open Item 25, stated and not filled.** No checkpoint is created for `POST /api/auth/logout`, so the suite covers **sixteen of seventeen** endpoints. **This stage creates no checkpoint to fill the gap** | Open Item 25 · `qa-checkpoints.md` §5 · `nfr-requirements.md` §10 · `u-3-…-nfr-requirements.md` §10 |

### 3.5 Logical Components

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 34 | Which logical components does this unit's design already name? | **One — the Playwright runner, and it is a test tool rather than a runtime component.** D-P1-01 fixes the `e2e/` suite as **Playwright**. **U-9 is not a container** — D-P1-01 and D-P1-31 fix three containers (`web`, `api`, PostgreSQL) and `e2e/` is not one of them. **The Playwright spec file layout is Construction's work** per `unit-of-work.md` §5.3, and none is invented | D-P1-01 · D-P1-31 · `components.md` §4 · `unit-of-work.md` §5.3 · `nfr-requirements.md` §1, §10 |
| 35 | Is a queue required? | **No.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system, and the suite has nothing to enqueue | SRS §2.1–§2.5 · `nfr-requirements.md` §2 |
| 36 | Is a cache required? | **No.** No approved source specifies a cache at any layer, and a test suite that cached a response would stop testing the system | `nfr-requirements.md` §3 |
| 37 | Is a circuit breaker a logical component here? | **No.** A test suite has no dependency to break, and no approved source specifies one | RESILIENCY-10 · `components.md` §4 |
| 38 | Is a bulkhead a logical component here? | **No.** U-9 holds no pool. **The suite's worker count is an open parameter**, not a bulkhead | `nfr-requirements.md` §3, §10 |
| 39 | Is a session store, token denylist or refresh-token mechanism required? | **No.** No approved source specifies one, and the suite holds no session state of its own | SRS §2.2 notes · `services.md` §5.4 · `u-3-…-nfr-requirements.md` §4, §10 |
| 40 | Is a backup component required? | **No — RESILIENCY-12 binds at U-1's store.** The suite holds no data of its own | RESILIENCY-12 · `u-1-…-nfr-requirements.md` §11.2 |
| 41 | Is a secrets manager a logical component? | **Not named.** The suite obtains its credential **from the environment** per QA-245. **No secrets-manager product is named by any approved source**, and none is invented | SECURITY-12 · D-P1-19 · QA-245 · `nfr-requirements.md` §5.4, §10 |
| 42 | Is an observability stack a logical component? | **No — the obligations are U-1's.** RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at U-1 | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| 43 | Is a test database or fixture store a logical component? | **The workflow must provide the test database and application environment — that is CI's obligation, not a component of this unit.** D-P1-30 records that the Playwright e2e suite **does** run in CI and that **the workflow must provide the test database and the application environment**. **No fixture store, no snapshot mechanism and no test-data service is specified by any approved source**, and none is invented | D-P1-28 · D-P1-30 · `requirement-verification-questions.md` Q28, Q29 · `nfr-requirements.md` §2, §8 |
| 44 | What integration patterns connect this unit to the rest of the system? | **Black-box HTTP and browser calls, outward only.** The suite runs against the assembled stack **as a client**: 253 API-level checkpoints call the HTTP contract, and 6 browser-level checkpoints drive `web/` through Playwright. **It may not reach past the authorization layer.** There is no message bus, no event stream and no webhook | `tech-stack-decisions.md` §2 · `components.md` §4 · `nfr-requirements.md` §1, §5 |
| 45 | What is the unit's one structural obligation, stated as a pattern? | **Execution, not coverage.** U-9 owns no story, no criterion and no checkpoint of its own — its Gate F baseline is **0 · 0 · 0**, a consequence of the approved map. What it owns is the **execution** of the 261 checkpoints the other units define, run by **one command** before each push. It is not a component and it does not become one here | `tech-stack-decisions.md` §3, §4 · NFR-16 · `unit-of-work-story-map.md` §2 · `nfr-requirements.md` §1, §8 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `aidlc-docs/construction/u-9-end-to-end/nfr-design/nfr-design-patterns.md` | The resilience, scalability, performance and security patterns this unit carries — each read from an approved source and cited, with the positions the stage must not invent and the three extension-compliance tables |
| `aidlc-docs/construction/u-9-end-to-end/nfr-design/logical-components.md` | The one test-tool component the approved design names at this unit, its integration patterns, the components this stage explicitly does **not** introduce, and every open parameter carried forward |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Any performance target** | D-P1-23 records that none is defined. This stage must not invent one |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined. This stage must not invent one |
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
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes patterns and logical components, never new rules |
