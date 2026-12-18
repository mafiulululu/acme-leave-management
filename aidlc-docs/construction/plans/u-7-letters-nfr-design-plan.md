# NFR Design Plan — U-7 Letters

**Stage:** Construction — NFR Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-design.md`
**Authorized by:** the user's NFR Design authorization of 2026-12-15 — all nine units, one continuous execution, no per-unit approval stop.
**Unit slug:** `u-7-letters`. The workflow's `{unit-name}` placeholder is not fixed by any approved document; this slug is a **directory-placement choice only**, identical to the one the Functional Design and NFR Requirements plans used.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The leave letter: the only route that returns a non-JSON body, and the project's only in-process third-party integration |
| **Owns** | **C-8** Letters · **C-13** Letter Rendering *(domain rule + integration)* — **wholly, and not split** · **S-7** `LettersService` |
| **Owns the files** | `domain/letter-rules.ts` — named by `components.md` C-13 |
| **Transactions** | *(none)* — read-only, and no PDF is stored (D-P1-15) |
| **Depends on** | U-1, U-2, U-3, **U-4** |
| **Gate F baseline** | 9 stories · 36 acceptance criteria · 36 numbered checkpoints |
| **Unit boundary conditions** | 13 — `unit-of-work.md` §6.3.7 |
| **The NFR design weight this unit carries** | **Rendering, bilingual output and document integrity.** It is the only unit with an in-process third-party integration, so it is where SECURITY-10's supply-chain obligation lands in full, and it is where PBT-02's round-trip property lives. It also carries the project's densest cluster of unresolved approved-source conflicts |
| **Carries** | **Four contradictions between approved documents**, recorded and **not resolved** — Open Item 27 items 1, 2, 3 and 4 |

**Step 1 sources read.** `aidlc-docs/construction/u-7-letters/nfr-requirements/nfr-requirements.md` (all 235 lines) and `tech-stack-decisions.md` (all 139 lines) · `aidlc-docs/construction/u-7-letters/functional-design/business-logic-model.md`, `business-rules.md` · `aidlc-docs/inception/requirements/requirements.md` §6.1–§6.4 · `aidlc-docs/inception/requirements/srs.md` §2.1, §2.3, §2.6, §3.6, §7.4 · `aidlc-docs/inception/plans/execution-plan.md` NFR Design rationale · `aidlc-docs/aidlc-state.md` SECURITY-01…15, RESILIENCY-01…15, PBT-01…10, the eight closed resiliency decision points · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/security/baseline/security-baseline.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/resiliency/baseline/resiliency-baseline.md`.

**The execution-plan rationale this stage is executing.** `execution-plan.md` line 209 records NFR Design as **EXECUTE** — *"It is where the NFR patterns are written into the design and where the enabled extension baselines are given their concrete form — the security controls, the structured-logging and correlation-ID scheme, the fail-closed error handling (SECURITY-15), and the health-check and backup-restore designs."* At this unit the **security controls** half resolves to SECURITY-10's supply-chain pattern — the rendering library is the project's one third-party dependency the approved design actually names — and the fail-closed half to the letter's entitlement rule.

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
| 1 | What fault-tolerance approach does this unit carry? | **Fail closed, with no partial document.** Rendering is stateless and in-process: the letter is rendered **per request, returned and discarded**, and **no PDF is stored** (D-P1-15). A render either returns a whole document or fails and **C-15 answers the generic failure** — there is no half-rendered body and no stored artefact to reconcile | D-P1-15 · `tech-stack-decisions.md` §2 · `services.md` §4.7 · `nfr-requirements.md` §4, §11.2 |
| 2 | Is there a retry strategy? | **No approved source states one, and none is invented.** D-P1-34's three named local resiliency scenarios are scenarios, not a retry policy; the reconnection mechanism is an open parameter carried from U-1. **No render retry is specified** | D-P1-34 · RESILIENCY-10 · `u-1-…-nfr-design-plan.md` Q2 |
| 3 | Are timeouts configured on the unit's external calls? | **The obligation is U-1's for the database; the renderer is in-process.** The unit's only network hop is to PostgreSQL through U-1's repositories, where RESILIENCY-10's explicit-timeout obligation binds with the pool size, statement timeout and connection ceiling all open. **The renderer runs in-process, so no network timeout applies to it, and none is invented** | RESILIENCY-10 · `tech-stack-decisions.md` §2 · `u-1-…-nfr-requirements.md` §2, §10 |
| 4 | Is a circuit breaker required? | **SHOULD, with no target — and the renderer is not a network dependency to break.** RESILIENCY-10's clause is a SHOULD for critical external dependencies *"or documented as not applicable"*. The renderer is **in-process**, so a circuit breaker has nothing to open against; the unit's only network dependency is PostgreSQL, reached through U-1. **No approved source specifies one, and none is invented** | RESILIENCY-10 · `tech-stack-decisions.md` §2 · `component-dependency.md` §11 |
| 5 | Are bulkheads required? | **SHOULD, and the connection pool is the only pool.** The pool is U-1's and its size is an open parameter. **No render-worker pool or per-render isolation is specified by any approved source** | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| 6 | What is the graceful-degradation behaviour? | **The render fails and C-15 answers the generic failure.** **No degraded document, no cached letter and no stale template is invented** — the unit stores nothing, so there is nothing stale to serve | RESILIENCY-10 · SECURITY-15 · NFR-07 · D-P1-15 · `component-methods.md` §1.1, §1.2 |
| 7 | What failure-recovery expectation does the unit carry? | **None.** D-P1-26 records no RTO, no RPO, best-effort recovery and no HA, multi-region or automated failover. The unit holds no state to recover — **no PDF is stored** | D-P1-26 · D-P1-15 · `nfr-requirements.md` §4, §11.2 |
| 8 | Does the unit carry a health check? | **No — the probes are U-1's.** RESILIENCY-06's shallow and deep probes bind at U-1; **no health-endpoint path is fixed by any approved source**, and none is invented here. The renderer is in-process and exposes no probe of its own | RESILIENCY-06 · `tech-stack-decisions.md` §2 · `u-1-…-nfr-requirements.md` §4, §10 |
| 9 | Is there a resiliency testing approach, and must it be re-asked here? | **No — asked and answered at Requirements Analysis, and this stage references it rather than re-asking it.** Q33 → **D-P1-34** fixes a limited set of project-appropriate resiliency test scenarios as design-time guidance. No production DR schedule, chaos infrastructure, automated failover, recovery guarantee or Operations-phase commitment | D-P1-34 · D-P1-04 · RESILIENCY-14 · `requirement-verification-questions.md` Q33 |
| 10 | Is there an incident-response process, and must it be re-asked here? | **No — asked and answered.** Q32 → **D-P1-33** fixes a lightweight incident response and COE process for project and demo issues only, seven stages in order. Per **D-P1-35** it is recorded **in `aidlc-state.md` only**. RESILIENCY-15's clarifying question was discharged at Requirements Analysis | D-P1-33 · D-P1-35 · RESILIENCY-15 |

### 3.2 Scalability Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 11 | What scaling mechanism does the unit carry? | **None.** D-P1-31 fixes one instance of each Compose service with no cluster, scheduler or service discovery. RESILIENCY-09 is **Guidance**, expressed as container resource limits and documented upstream limits | D-P1-31 · RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 |
| 12 | What are the load boundaries? | **The design load is ~120 employees and 8 managers.** No growth pattern, scaling trigger or capacity plan is defined by any approved source, and none is invented | D-P1-23 · `requirements.md` §6.3 · `nfr-requirements.md` §2 |
| 13 | What bounds the unit's work structurally? | **Per-request rendering with no store.** The letter is rendered per request, returned and discarded — **there is no letter store, no batch and no queue**. The work is bounded by the approved topology rather than by a number | D-P1-15 · `tech-stack-decisions.md` §2 · `nfr-requirements.md` §2 |
| 14 | What bounds a single read's result size? | **The letter is a single document, not a list.** The unit's read surface is one request's letter. The paged-list obligation binds at U-4, U-5 and U-6, not here | SRS §2.1 · FR-12 · `services.md` §4.7 · `nfr-requirements.md` §2 |
| 15 | Are scaling limits documented at this unit? | **The obligation is recorded; the numbers are open and are U-1's.** RESILIENCY-09 requires minimum and maximum capacity limits and service-quota awareness with an 80% alarm threshold; the practical expression is container resource limits and documented upstream limits | RESILIENCY-09 · `aidlc-state.md` RESILIENCY-09 · `nfr-requirements.md` §11.2 |

### 3.3 Performance Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 16 | What optimization strategy does the unit carry? | **None.** Rendering is in-process and per request. **No template cache, no rendered-document cache, no materialised view and no query-plan directive is specified by any approved source**, and none is invented | `tech-stack-decisions.md` §2 · `nfr-requirements.md` §3 |
| 17 | What latency target applies? | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| 18 | What throughput requirement applies? | **None defined.** Same source and same prohibition | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| 19 | Is the renderer a performance consideration? | **The topology is fixed; the library is not named.** `tech-stack-decisions.md` §2 records that the renderer runs **in-process** — a topology fact, not a performance target. **No approved source names the rendering library, and none is invented**, so no render budget, document-size limit or timeout can be stated | `tech-stack-decisions.md` §2 · `nfr-requirements.md` §3, §10 |
| 20 | Does the unit carry an index strategy? | **No approved source names an index.** The unit's read is a single request's record set, not a paged list. **The index strategy is an open parameter carried from U-6** | SRS §1.2 reason 5 · `u-6-…-nfr-requirements.md` §3, §10 |
| 21 | Is the locale a performance pattern? | **No — it is an open parameter with a default.** NFR-14 binds the bilingual obligation here, and the letter is rendered in the requested locale. **The default locale when the query parameter is absent is not fixed by any approved source**, and none is invented | NFR-14 · SRS §2.6 · `nfr-requirements.md` §9, §10 |

### 3.4 Security Patterns

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 22 | What is the security implementation approach? | **Allocation, not invention.** The unit carries **SECURITY-10** (software supply chain security) **in full** — the rendering library's own supply-chain posture binds through it — and **SECURITY-08 in part**: the letter's entitlement rule is recorded here, while the guard itself is U-3's | `nfr-requirements.md` §5, §11.1 · `aidlc-state.md` SECURITY-08, SECURITY-10 |
| 23 | What is the supply-chain pattern? | **Pinned, scanned, inventoried — with the scanner and SBOM tool open.** Exact versions or lock files; the **lock file committed**; packages with **no known high or critical security holes**; **no unused dependencies**; official or verified registries only; an **SBOM for production deployments**; **no `latest` tags**. **The dependency vulnerability scanner and the SBOM tool are not named by any approved source**, and none is invented. **The rendering library is the dependency this makes concrete** | NFR-22 · SECURITY-10 · `nfr-requirements.md` §5.5, §10 · `u-1-…-nfr-design-plan.md` Q28 |
| 24 | What is the entitlement pattern? | **An unresolved approved-source contradiction, not a pattern this stage may choose.** SRS §2.3, §2.6, SR-19, D-P1-15 and `unit-of-work.md` §6.3.7 row 3 say **owner only**; `component-methods.md` §9 and `services.md` §6.3 say **owner or the manager's team**. **The design follows the SRS and reports the conflict.** Open Item 27 item 1 — **the user's call** | SRS §2.3, §2.6 · SR-19 · D-P1-15 · `unit-of-work.md` §6.3.7 · `component-methods.md` §9 · `services.md` §6.3 · `nfr-requirements.md` §5.1, §10 |
| 25 | What is the access-control pattern at this unit? | **The guard is U-3's; the entitlement is this unit's.** The decision is **server-side**, never in the client. The unit's own contribution is the entitlement rule above, which this stage does not resolve | SECURITY-08 · SRS §2.1, §2.3 · `component-methods.md` §3 · `nfr-requirements.md` §5.1, §5.2 |
| 26 | What is the output-integrity pattern? | **PBT-02's round trip, and the escaping gap.** The letter must render back to the same fields, **including Bangla text**. **No approved source states an escaping rule for a field value that itself contains placeholder syntax**, and none is invented — the gap is recorded as an open parameter | PBT-02 · NFR-14 · `nfr-requirements.md` §5.4, §9, §10 · `tech-stack-decisions.md` §5.5 |
| 27 | What threat model applies to the unit? | **No misuse scenario of its own.** The two named scenarios — credential stuffing and cross-tenant enumeration — are U-3's. This unit's exposure is the **entitlement question** above and the **template-injection question** that the escaping gap leaves open; **neither is resolved here** | SECURITY-11 · SRS §2.1, §2.2 · `u-3-…-nfr-requirements.md` §5.5 · `nfr-requirements.md` §10 |
| 28 | Does the unit carry a logging pattern? | **No — the sink is U-1's.** NFR-09 binds project-wide and SECURITY-03's centralized log service is U-1's boundary. **No log line is invented at this unit**, and the letter's personal data is never written to one | NFR-09 · SECURITY-03 · `nfr-requirements.md` §11.1 · `u-1-…-nfr-requirements.md` §5.4 |
| 29 | Is distributed tracing required? | **N/A.** RESILIENCY-05's tracing obligation applies to *"distributed systems with multiple services"* and is recorded as **N/A — the architecture is not multi-service**. The renderer is in-process | RESILIENCY-05 · `aidlc-state.md` RESILIENCY-05 |
| 30 | What is the error pattern? | **A typed domain error raised by a rule, mapped at the boundary — and `DomainError`'s mapping is unresolved here.** `component-methods.md` §1.2's typed-error table **does not list `DomainError`**. Open Item 27 item 2 — **this stage does not choose a status**. Every other refusal answers through **C-15** | `component-methods.md` §1.2 · `nfr-requirements.md` §4, §7, §10 · `u-2-…-nfr-requirements.md` §7, §10 |
| 31 | What does the unit's read surface require that the approved `Reads` row does not name? | **Two reads, and the gap is recorded rather than filled.** `services.md` §4.7's approved `Reads` row names **no `UserRepository` read and no `LeaveTypeRepository` read**, yet **two of the letter's seven fields — the employee name and the leave type name — require them**. Open Item 27 item 3 — **no read is invented** | `services.md` §4.7 · `component-methods.md` §8 · `nfr-requirements.md` §8.1, §10 |
| 32 | Does `getLetter` call C-9? | **An unresolved approved-source conflict, not a decision.** `unit-of-work.md` §3.7 cites **C-9 as the reason U-7 depends on U-2**, but `services.md` §4.7's `Calls` row **lists no C-9 method**. Open Item 27 item 4 — **this stage does not resolve it** | `unit-of-work.md` §3.7 · `services.md` §4.7 · `nfr-requirements.md` §8.1, §10 |
| 33 | Are there compliance constraints that bind the pattern? | **No external compliance regime is named by any approved source.** The binding constraints are the mentor's own rules plus SECURITY-10's SBOM and scanner obligations, which the rendering library makes concrete at this unit | NFR-05, NFR-22, NFR-29 · SECURITY-10 · `nfr-requirements.md` §5.5, §8 |

### 3.5 Logical Components

| # | Question | [Answer]: | Source |
|---|----------|-----------|--------|
| 34 | Which logical components does this unit's design already name? | **One — the in-process renderer.** `tech-stack-decisions.md` §2 records that the renderer runs **in-process**, which is a topology fact rather than a target. **The rendering library itself is not named by any approved source**, and none is invented. No queue, cache, probe or sink is named at this unit | `tech-stack-decisions.md` §2 · `components.md` C-8, C-13 · `nfr-requirements.md` §2, §10 |
| 35 | Is a queue required? | **No.** No approved source specifies a queue, broker, worker or asynchronous job anywhere in the system. **The letter is rendered per request, returned and discarded** — there is no letter store, no batch and no queue | D-P1-15 · SRS §2.1–§2.5 · `tech-stack-decisions.md` §2 · `nfr-requirements.md` §2 |
| 36 | Is a cache required? | **No.** No approved source specifies a cache at any layer — no template cache, no rendered-document cache, no letter store | D-P1-15 · `nfr-requirements.md` §2, §3 |
| 37 | Is a circuit breaker a logical component here? | **Not as a component.** The renderer is in-process, so a circuit breaker has nothing to open against; the unit's only network dependency is PostgreSQL, reached through U-1 | RESILIENCY-10 · `tech-stack-decisions.md` §2 · `component-dependency.md` §11 |
| 38 | Is a bulkhead a logical component here? | **Not as a separate component.** The connection pool is U-1's and is the only pool in the system; its size is an open parameter | RESILIENCY-10 · `u-1-…-nfr-requirements.md` §2, §10 |
| 39 | Is a document store required? | **No — and the absence is a recorded decision.** **No PDF is stored** (D-P1-15). The letter exists only as the response body of the request that asked for it | D-P1-15 · `tech-stack-decisions.md` §2 · `nfr-requirements.md` §2, §11.2 |
| 40 | Is a session store, token denylist or refresh-token mechanism required? | **No.** No approved source specifies one, and the unit holds no session state | SRS §2.2 notes · `services.md` §5.4 · `u-3-…-nfr-requirements.md` §4, §10 |
| 41 | Is a backup component required? | **No — RESILIENCY-12 binds at U-1's store, and there is nothing here to back up.** The unit stores no document and holds no data of its own | RESILIENCY-12 · D-P1-15 · `u-1-…-nfr-requirements.md` §11.2 |
| 42 | Is a secrets manager a logical component? | **Not named, and not applicable.** The unit handles no credential; the discipline binds at U-1 and U-3 | SECURITY-12 · D-P1-19 · `nfr-requirements.md` §11.1 |
| 43 | Is an observability stack a logical component? | **No — the obligations are U-1's.** RESILIENCY-05's metrics, logs and dashboard, RESILIENCY-07's alarms and SECURITY-14's security-event alerting are allocated at U-1 | RESILIENCY-05, RESILIENCY-07 · SECURITY-14 · `nfr-requirements.md` §11.1, §11.2 |
| 44 | What integration patterns connect this unit to the rest of the system? | **In-process and synchronous, with one network hop to the store.** S-7 calls U-1's repositories and U-2's rules directly; **C-13 renders in-process**; the document is returned in the response body and discarded; every failure returns through **C-15**. **No message bus, no event stream, no webhook and no server-initiated push exists** — the API never calls `web/` | `component-dependency.md` §6.1, §10, §11 · `components.md` C-8, C-13, C-15 · `services.md` §4.7 · `tech-stack-decisions.md` §2 |
| 45 | What is the unit's one structural obligation, stated as a pattern? | **The template set, not a translation step.** The bilingual obligation is met by **two template sets**, not by translating rendered output — which is what makes the Bangla text a first-class rendering input rather than a post-processing concern, and what makes PBT-02's round trip meaningful. **The template files' own layout and the rendering library are not named by any approved source**, and none is invented | `tech-stack-decisions.md` §3 · NFR-14 · PBT-02 · `nfr-requirements.md` §9, §10 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `aidlc-docs/construction/u-7-letters/nfr-design/nfr-design-patterns.md` | The resilience, scalability, performance and security patterns this unit carries — each read from an approved source and cited, with the positions the stage must not invent and the three extension-compliance tables |
| `aidlc-docs/construction/u-7-letters/nfr-design/logical-components.md` | The one logical component the approved design names at this unit, its integration patterns, the components this stage explicitly does **not** introduce, and every open parameter carried forward |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Any performance target** | D-P1-23 records that none is defined. This stage must not invent one |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined. This stage must not invent one |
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
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes patterns and logical components, never new rules |
