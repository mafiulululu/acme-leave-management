# NFR Requirements — U-2 Pure Domain Rules

**Stage:** Construction — NFR Requirements
**Unit:** U-2 Pure Domain Rules
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-2-pure-domain-rules-nfr-requirements-plan.md`
**Owns:** **C-9** Working-Day Engine · **C-10** Balance Engine · **C-11** Overlap Engine · **C-12** Request Lifecycle
**Services:** *(none)* · **Transactions:** *(none)* · **Depends on:** *(nothing — pure)*

> This document writes **allocation and references**, never **new rules**. Every non-functional requirement below is read from an approved artefact and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.
>
> **The governing workflow** is `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-requirements.md`. Its eight question categories are the section order below.

---

## 1. What this document is

The approved Gate G plan records this stage as *"largely a confirmation and a per-unit allocation rather than an invention"*: the 29 NFRs are already specified at `requirements.md` §6.1, and the technology is already fixed by D-P1-01. **This document allocates the applicable ones to this unit and records the positions the stage must not invent.**

| | |
|---|---|
| **The NFR weight this unit carries** | **Purity and testability** — the unit with the whole property-based surface, the unit whose tests must run away from the database and the network, and the unit that fixes the quality bar for complexity and duplication on the rule code |
| **Gate F baseline** | 1 story · 5 acceptance criteria · 5 numbered checkpoints |
| **Executes** | **QA-090** and **QA-150** — the register's two `*(model)*` rows — with **no database and no network** |
| **Unit boundary conditions** | 15 — `unit-of-work.md` §6.3.2 |
| **What it allocates** | NFR-11, NFR-12, NFR-15, NFR-16, NFR-17, NFR-19, NFR-20 |
| **Extension rules it carries** | PBT-01…PBT-10 (the property surface) · PBT-09 (framework selection) |

---

## 2. Scalability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Design load** | **~120 employees and 8 managers** | D-P1-23 |
| **Scaling requirement for the rules** | **None defined, and none invented.** The four modules are **pure functions over in-memory values** — no I/O, no state, no connection | `components.md` C-9…C-12 · `unit-of-work.md` §3.2 |
| **Unbounded input** | `count(start, end)` iterates the **inclusive** range `[start, end]`. **No approved source fixes a maximum request duration** — D-P1-13 records that none is specified — so the rule has **no approved input ceiling**. The consequence is recorded, not resolved: **this stage does not invent a maximum** | D-P1-13 · SRS §3.3 · `component-methods.md` §10 |

---

## 3. Performance Requirements

| Requirement | Position | Source |
|---|---|---|
| **Response time, throughput, latency, concurrent users** | **None defined.** D-P1-23 records that none exists. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **How the rule code is assessed instead** | By the mentor's **quality** thresholds — complexity **≤ 15** per function, **under 5%** duplication — not by a timing target | NFR-19 · D-P1-23 |
| **The year-split obligation** | Only the **invariant** one: the split rows sum to the request's `working_days` (INV-1) and a year touched always emits a row. **No complexity bound and no cache is stated by any approved source**, and none is invented | SRS §4.1 INV-1 · `component-methods.md` §10 |

---

## 4. Availability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Availability, RTO, RPO** | **None defined.** D-P1-26 records no guaranteed recovery objectives and best-effort recovery | D-P1-26 · `requirements.md` §6.3 |
| **This unit's own failure mode** | **None.** A pure rule module holds no state, opens no connection and has no failure mode of its own | `components.md` C-9…C-12 |
| **Degradation behaviour** | **None.** A rule either answers or raises a typed domain error; there is no partial result and no fallback path. `project` never refuses — it reports what the balance *would* be — which is a design fact, not an availability position | `component-methods.md` §11 · `unit-of-work.md` §6.3.2 row 6 |

---

## 5. Security Requirements

| Requirement | Position | Source |
|---|---|---|
| **Credentials and personal data** | **None pass through.** The four modules take dates, numbers, statuses and an `Actor` `{ id, role }`. **No password, token or personal datum passes through them**, so NFR-09's log-content rule has no rule-level surface here | NFR-09 · `component-methods.md` §10–§13 |
| **The purity constraint that keeps it true** | `component-dependency.md` §11 constraint 2 **forbids a file under `domain/` importing the framework, the database or a repository** | `component-dependency.md` §11 constraint 2 · D-1 · `unit-of-work.md` §6.3.2 |
| **Status codes** | **A rule never chooses one.** It raises a typed domain error — `ValidationError`, `ConflictError` or `DomainError` — and the boundary or C-15 chooses the status | `component-methods.md` conventions 2 and 3 |
| **`assertDecidableBy`** | It compares `actor.id ≠ request.employeeId` and refuses with **409, not 403** — the actor has the role to decide requests but may not decide **this** one. It is an **object-level business rule**, not the role check; the role check is C-2's guard in U-3 | INV-5 · `component-methods.md` §13 · `unit-of-work.md` §6.3.2 |

---

## 6. Tech Stack Selection

| Decision | Position | Source |
|---|---|---|
| **Language and module form** | **TypeScript**, in `domain/*.ts` files | D-P1-01 |
| **The five files** | `domain/working-days.ts`, `domain/year-split.ts`, `domain/balance-rules.ts`, `domain/overlap-rules.ts`, `domain/lifecycle-rules.ts` — all named by `components.md` | `components.md` C-9…C-12 |
| **What may not be imported** | No framework, no database, no repository | `component-dependency.md` §11 constraint 2 |
| **The property-based testing framework** | **`fast-check`** — see `tech-stack-decisions.md` | PBT-09 · D-P1-01 |
| **The generator set** | **This unit's to define at Code Generation.** PBT-07 requires domain-specific generators — not raw primitives — for `DateRange`, `YearSplit`, `BalanceSnapshot`, `LeaveRequestStatus` and `Actor`, constrained to the business rules. The **obligation** is recorded here; the generators themselves are Code Generation work | PBT-07 · `u-2-…-functional-design/domain-entities.md` |
| **The test runner** | **Not chosen here** — Jest or Vitest remains a Construction-stage implementation detail | `execution-plan.md` |

---

## 7. Reliability Requirements

| Requirement | Position | Source |
|---|---|---|
| **The error-handling contract** | Each rule raises exactly one typed error: `count` → `ValidationError` (end before start); `assertSufficient`, `assertNoOverlap`, `assertPending`, `assertCancellable`, `assertDecidableBy` → `ConflictError`; `assertDecidedFields` → `DomainError` (a data-integrity breach, not a caller refusal) | `component-methods.md` §1.2, §10–§13 |
| **`DomainError`'s status mapping** | **Not listed in `component-methods.md` §1.2's typed-error table** — a recorded open decision, **not resolved here**. Open Item 27 item 2 | `component-methods.md` §1.2 · Open Item 27 |
| **Isolation-level dependency** | **None.** The rules are pure; the row lock and the isolation level belong to U-1's persistence layer and U-5's transaction. The overlap and sufficiency tests are *given* their candidate lists by the service | `services.md` §5.2 · `unit-of-work.md` §6.3.2 |
| **Which statuses block an overlap** | **No approved source enumerates them, and none is invented here.** The overlap engine takes the candidate list it is given; which statuses the **service** passes is a service-layer decision this unit does not make. Open Item 27 item 7 — **the user's call** | SR-07 · INV-4 · `components.md` C-11 · Open Item 27 |

---

## 8. Maintainability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Named tests** | Every acceptance criterion and edge case has **at least one test, named after it** | NFR-15 · mentor Test rule 1 |
| **Tests away from the database and the network** | Unit tests cover each business rule **away from the database and the network**. **This is the unit that makes that obligation structurally true** — the purity constraint removes the database and the network from the module's reach | NFR-15 · mentor Test rule 2 · `component-dependency.md` §11 constraint 2 |
| **The two checkpoints that run here** | **QA-090** `qa_e03_s8_exactly_four_statuses` and **QA-150** `qa_e04_s10_decider_never_equals_owner` — the register's two `*(model)*` rows — run in **this** unit, with no database and no network. They do **not** run in U-9 | `unit-of-work.md` §6.2, §6.3.2 · `qa-checkpoints.md` §2 |
| **The regression suite** | The QA checkpoints become the regression suite, run by **one command** before each push; every bug fixed gets a test that would have caught it | NFR-16 · mentor Test rule 6 |
| **Coverage** | The test command writes a coverage report for each part; thresholds **API 80%, web 65%**; before hand-in every test passes and the linter reports no errors | NFR-17 · mentor Test rule 8 |
| **Code quality** | Short functions, one shared piece instead of copies, no dead code or debug lines, comments only for *why*; **complexity ≤ 15** per function; **under 5%** duplication | NFR-19 |
| **Linter discipline** | **No linter rule is switched off to hide a warning** | NFR-20 |
| **The unit's own structural obligation** | The five rule files hold **no framework, database or repository import** | `component-dependency.md` §11 constraint 2 · D-1 |

### 8.1 The PBT-01 finding — reported, not fixed

**PBT-01's verification requires functional design artefacts to include a "Testable Properties" section** listing identified properties per component, each referencing one of the rule's categories, with property-less components explicitly marked **"No PBT properties identified"** and a brief rationale.

**No artefact in the nine units uses that heading, and no component is marked "No PBT properties identified".**

This unit's artefact carries the property surface under a different heading — `business-logic-model.md` §7, *The property-based surface*:

| Property | Category |
|---|---|
| The year-split rows sum to the request's `working_days` | PBT-01, PBT-03 |
| The year-split is stable across repeated computation | PBT-04 |
| The balance never goes negative after a valid transaction | PBT-03 |
| The working-day count stays within the inclusive range | PBT-01, PBT-03 |
| Overlap detection is symmetric and stable | PBT-03, PBT-04 |

**The user instructed that the approved Functional Design artefacts be preserved unchanged, so no artefact is modified.** The gap is carried into the stage report as an observation for the user. **This stage does not fill it.**

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See the U-2 plan's Q17 and §8.1 above.

---

## 9. Usability Requirements

| Requirement | Position | Source |
|---|---|---|
| **UI** | **None.** The rules carry no text and produce no screen | `unit-of-work.md` §3.2 |
| **NFR-11 — the weekend** | Working days are counted with **Friday and Saturday** as the weekend. This is a **rule input**, not a rendering concern | NFR-11 · SRS §3.7 |
| **NFR-12 — the time zone** | Dates and deadlines are judged in **Dhaka time (UTC+6)**, which binds the conversion at the boundary where a timestamp becomes a `WorkingDate`. Neither is a rendering concern; both are rule inputs | NFR-12 · SRS §6.5 · `u-2-…-functional-design-plan.md` Q2, Q3 |
| **NFR-14 — bilingual** | **Not directly.** NFR-14 binds the storage columns in U-1, the letter path in U-7 and the search surface in U-6. **The rules carry no text** | NFR-14 · `unit-of-work.md` §6.3.7 |

---

## 10. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **A maximum request duration** | D-P1-13 records that none is specified |
| **Which statuses block an overlap** | Open Item 27 item 7 — no approved source enumerates them; **the user's call** |
| **`DomainError`'s status mapping** | `component-methods.md` §1.2's typed-error table does not list it — Open Item 27 item 2 |
| **The PBT-01 "Testable Properties" section** | The approved Functional Design artefacts are preserved unchanged by the user's authorization; the gap is **reported**, not filled |
| **The test-runner choice** | Construction-stage implementation detail |
| **The PBT generator definitions** | PBT-07 binds at Code Generation |
| **A complexity bound or a cache for the year-split** | No approved source states one |

---

## 11. Extension compliance

### 11.1 Security Compliance

**The rules handle no credential, no personal datum and no status code, so no rule has a surface here.** Every rule is listed for completeness, with the unit that owns its surface.

| Rule | Status at this unit |
|---|---|
| SECURITY-01 Encryption | **Not this unit's** — U-1's store |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 Application-level logging | **Not this unit's** — U-1's boundary; NFR-09 binds project-wide |
| SECURITY-04 HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| SECURITY-05 Input validation | **Not this unit's primary surface** — U-4 owns the 422 contract |
| SECURITY-06 Least-privilege access policies | **Not this unit's** — U-3's role boundary |
| SECURITY-07 Restrictive network configuration | **Not this unit's** — U-1's Compose posture |
| SECURITY-08 Application-level access control | **Not this unit's** — U-3's guard; the entitlement rules are U-4's, U-5's, U-6's and U-7's |
| SECURITY-09 Security hardening | **Not this unit's** — U-1's error boundary |
| SECURITY-10 Software supply chain | **Applicable project-wide** — obligations allocated in §8; the dependency file is Code Generation's |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in boundary |
| SECURITY-12 Authentication and credential management | **Not this unit's** — U-3's, with U-1's storage half |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15 |

**No security rule is non-compliant at this unit.**

### 11.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 … RESILIENCY-15 | **No rule-level surface at this unit.** A pure rule module holds no state, opens no connection and has no failure mode of its own. RESILIENCY-08 is **N/A** project-wide |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 11.3 PBT Compliance

| Rule | Status at this unit |
|---|---|
| **PBT-01** Property identification during design | **Applicable — a gap is reported, not fixed.** The property surface exists at `business-logic-model.md` §7, but **no artefact uses the required "Testable Properties" heading** and no component is marked "No PBT properties identified". See §8.1 |
| **PBT-09** Framework selection | **Compliant** — `fast-check` selected and recorded in `tech-stack-decisions.md` |
| **PBT-03** Invariant properties | **Applicable** — the balance invariant, overlap detection, the working-day count within range, the split summing to the total. Binds at Code Generation (Generation) |
| **PBT-04** Idempotency properties | **Applicable** — the year-split is stable across repeated computation; applying twice must not double-deduct. Binds at Code Generation (Generation) |
| **PBT-05** Oracle and model-based testing | **Applicable** — a trivial reference implementation of working-day counting (enumerate days, exclude Fri/Sat) can serve as the oracle. Binds at Code Generation (Generation) |
| **PBT-06** Stateful property testing | **Applicable** — the leave-request lifecycle is a state machine. Binds at Code Generation (Generation) |
| **PBT-07** Generator quality | **Applicable** — domain generators for the five rule types. **Binds at Code Generation** |
| **PBT-08** Shrinking and reproducibility | **Applicable** — shrinking enabled, seed logged on failure, PBT in CI. Binds at Build and Test |
| **PBT-10** Complementary testing strategy | **Applicable** — PBT **complements, never replaces** the mentor's example-based tests; a PBT-discovered failure is added as a permanent example-based regression test |
| **PBT-02** Round-trip properties | **Not this unit's** — the letter's template rendering belongs to U-7 |

**PBT-01 is the one finding this stage surfaces at this unit.** It is reported under §8.1 and in the stage report; **no approved artefact was modified to close it.**

---

**End of `nfr-requirements.md` for U-2.**
