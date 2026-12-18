# NFR Requirements Plan — U-2 Pure Domain Rules

**Stage:** Construction — NFR Requirements
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-requirements.md`
**Authorized by:** the user's NFR Requirements authorization of 2026-12-15 — all nine units, one continuous execution.
**Unit slug:** `u-2-pure-domain-rules` — a directory-placement choice only.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The four genuinely pure rule modules — the single rule that computes the working-day and balance figures wherever they are displayed |
| **Owns** | **C-9** Working-Day Engine · **C-10** Balance Engine · **C-11** Overlap Engine · **C-12** Request Lifecycle |
| **Owns the files** | `domain/working-days.ts`, `domain/year-split.ts`, `domain/balance-rules.ts`, `domain/overlap-rules.ts`, `domain/lifecycle-rules.ts` — all five named by `components.md` |
| **Services** | *(none)* — a domain rule is asked one question at a time by a service |
| **Transactions** | *(none)* — pure |
| **Depends on** | *(nothing — pure)* |
| **Gate F baseline** | 1 story · 5 acceptance criteria · 5 numbered checkpoints — `unit-of-work-story-map.md` §2, U-2 |
| **Executes** | **QA-090** and **QA-150** — the register's two `*(model)*` rows — with **no database and no network** |
| **Unit boundary conditions** | 15 — `unit-of-work.md` §6.3.2 |
| **The NFR weight this unit carries** | **Purity and testability.** It is the unit with the whole property-based surface, the unit whose tests must run away from the database and the network, and the unit that fixes the quality bar for complexity and duplication on the rule code |

**Step 1 sources read.** `aidlc-docs/construction/u-2-pure-domain-rules/functional-design/business-logic-model.md` (including §7 *The property-based surface*), `business-rules.md`, `domain-entities.md` · `requirements.md` §6.1–§6.4, §8, §9 · `srs.md` §1.1, §2.1, §3.3–§3.5, §4.1, §7.1–§7.4 · `execution-plan.md` NFR Requirements rationale · `aidlc-state.md` PBT-01…10, SECURITY-01…15, RESILIENCY-01…15.

---

## 2. Steps

- [x] **Step 1** — Analyze Functional Design
- [x] **Step 2** — Create this plan
- [x] **Step 3** — Generate context-appropriate questions (§3)
- [x] **Step 4** — Store this plan
- [x] **Step 5** — Collect and analyze answers (§3)
- [x] **Step 6** — Generate the two mandatory artefacts (§4)
- [ ] **Steps 7–9** — held at the nine-unit boundary

---

## 3. Questions and answers

| # | Category | Question | [Answer]: | Source |
|---|----------|----------|-----------|--------|
| 1 | Scalability Requirements | What load do the four rule modules carry? | The approved scope is **~120 employees and 8 managers** (D-P1-23). The rules are **pure functions over in-memory values** — no I/O, no state, no connection — so no approved source states a scaling requirement for them and none is invented | D-P1-23 · `components.md` C-9…C-12 · `unit-of-work.md` §3.2 |
| 2 | Scalability Requirements | Does any rule have an unbounded input? | `count(start, end)` iterates the **inclusive** range `[start, end]`. **No approved source fixes a maximum request duration** — D-P1-13 records that none is specified — so the rule has no approved input ceiling. The consequence is recorded, not resolved: **this stage does not invent a maximum** | D-P1-13 · SRS §3.3 · `component-methods.md` §10 · `u-2-…-functional-design-plan.md` §5 |
| 3 | Performance Requirements | What performance target does this unit carry? | **None.** D-P1-23 records that no response-time, throughput, latency or concurrent-user target is defined. The rule functions are the project's algorithmic core and are covered by the mentor's **quality** thresholds instead — complexity ≤ 15, under 5% duplication — not by a timing target | D-P1-23 · NFR-19 · `requirements.md` §6.3 · SRS §7.4 |
| 4 | Performance Requirements | Does the year-split computation carry a performance obligation? | Only the **invariant** one: the split rows sum to the request's `working_days` (INV-1) and a year touched always emits a row. No approved source states a complexity bound or a cache, and none is invented | SRS §4.1 INV-1 · `component-methods.md` §10 · `u-2-…-functional-design/business-rules.md` |
| 5 | Availability Requirements | Does a pure rule module carry an availability obligation? | **No.** It holds no state, opens no connection and has no failure mode of its own. The availability position is the project's: **none defined** — D-P1-26 records no guaranteed recovery objectives and best-effort recovery | D-P1-26 · `requirements.md` §6.3 · `components.md` C-9…C-12 |
| 6 | Availability Requirements | Is there any degradation behaviour in the rules? | **No.** A rule either answers or raises a typed domain error; there is no partial result and no fallback path. `project` never refuses — it reports what the balance *would* be — which is a design fact, not an availability position | `component-methods.md` §11 · `unit-of-work.md` §6.3.2 row 6 |
| 7 | Security Requirements | Do the rules handle credentials or personal data? | **No.** The four modules take dates, numbers, statuses and an `Actor` `{ id, role }`. **No password, token or personal datum passes through them**, so NFR-09's log-content rule has no rule-level surface here. The purity constraint — `component-dependency.md` §11 constraint 2 forbids a file under `domain/` importing the framework, the database or a repository — is what keeps that true | NFR-09 · `component-dependency.md` §11 constraint 2 · D-1 · `unit-of-work.md` §6.3.2 |
| 8 | Security Requirements | Does a rule ever choose a status code? | **Never.** A rule raises a typed domain error — `ValidationError`, `ConflictError` or `DomainError` — and the boundary or C-15 chooses the status. This is what keeps the rules free of an authorisation or response-shaping concern | `component-methods.md` conventions 2 and 3 · `u-2-…-functional-design-plan.md` Q13 |
| 9 | Security Requirements | What does `assertDecidableBy` protect, and is it a security control? | It compares `actor.id ≠ request.employeeId` and refuses with **409, not 403** — the actor has the role to decide requests but may not decide **this** one. It is an **object-level business rule**, not the role check; the role check is C-2's guard in U-3 | INV-5 · `component-methods.md` §13 · `unit-of-work.md` §6.3.2 |
| 10 | Tech Stack Selection | What language and module form do the rules take? | **TypeScript**, in `domain/*.ts` files, by D-P1-01. `components.md` names the five files. No framework, no database and no repository import is permitted inside them | D-P1-01 · `components.md` C-9…C-12 · `component-dependency.md` §11 constraint 2 |
| 11 | Tech Stack Selection | Which property-based testing framework? | **`fast-check`**, per PBT-09's language table for JavaScript/TypeScript, integrated with the project's existing test runner. Recorded in this unit's `tech-stack-decisions.md`. **The runner itself — Jest or Vitest — remains a Construction-stage implementation detail** | PBT-09 · D-P1-01 · `execution-plan.md` NFR Requirements rationale · `aidlc-state.md` PBT-09 |
| 12 | Tech Stack Selection | Does the unit need a PBT generator set? | **Yes, and it is this unit's to define at Code Generation.** PBT-07 requires domain-specific generators — not raw primitives — for `DateRange`, `YearSplit`, `BalanceSnapshot`, `LeaveRequestStatus` and `Actor`, constrained to the business rules. The generator *obligation* is recorded here; the generators themselves are Code Generation work | PBT-07 · `aidlc-state.md` PBT-07 · `u-2-…-functional-design/domain-entities.md` |
| 13 | Reliability Requirements | What error-handling contract do the rules carry? | Each rule raises exactly one typed error: `count` → `ValidationError` (end before start); `assertSufficient`, `assertNoOverlap`, `assertPending`, `assertCancellable`, `assertDecidableBy` → `ConflictError`; `assertDecidedFields` → `DomainError` (a data-integrity breach, not a caller refusal). **`DomainError`'s status mapping is not listed in `component-methods.md` §1.2's table** — a recorded open decision, not resolved here | `component-methods.md` §1.2, §10–§13 · `u-2-…-functional-design-plan.md` Q13 · Open Item 27 item 2 |
| 14 | Reliability Requirements | What is the isolation-level dependency of the rules? | **None.** The rules are pure; the row lock and the isolation level belong to U-1's persistence layer and U-5's transaction. The overlap and sufficiency tests are *given* their candidate lists by the service | `services.md` §5.2 · `unit-of-work.md` §6.3.2 · `u-2-…-functional-design-plan.md` Q9 |
| 15 | Maintainability Requirements | What test obligations bind on this unit? | NFR-15 — **every acceptance criterion and edge case has at least one test, named after it**, and unit tests cover each business rule **away from the database and the network**. NFR-16 — the QA checkpoints become the regression suite, run by **one command** before each push, and every bug fixed gets a test that would have caught it. NFR-17 — coverage **API 80%, web 65%**, and before hand-in every test passes and the linter reports no errors | NFR-15, NFR-16, NFR-17 · SRS §7.2 · mentor Test rules 1–8 |
| 16 | Maintainability Requirements | What code-quality obligation binds here? | NFR-19 — short functions, one shared piece instead of copies, no dead code or debug lines, comments only for *why*, **complexity ≤ 15** per function, **under 5%** duplication. NFR-20 — no linter rule switched off. The unit's own structural obligation is that the five rule files hold **no framework, database or repository import** | NFR-19, NFR-20 · `component-dependency.md` §11 constraint 2 · D-1 |
| 17 | Maintainability Requirements | Does the approved Functional Design carry a PBT-01 "Testable Properties" section? | **No, and this is reported rather than fixed.** PBT-01's verification requires functional design artefacts to include a **"Testable Properties" section** listing identified properties per component, each referencing a category, with property-less components explicitly marked **"No PBT properties identified"**. The U-2 artefact carries the property surface in `business-logic-model.md` §7 *The property-based surface* — the split sums to the total and is stable across repeated computation (PBT-01, PBT-04), the balance invariant (PBT-03), and the working-day count staying in range — but **no artefact in the nine units uses the "Testable Properties" heading**, and no component is marked "No PBT properties identified". The user instructed that the approved Functional Design artefacts be **preserved unchanged**, so **no artefact is modified**; the gap is carried into the stage report as an observation for the user | PBT-01 · `u-2-…-functional-design/business-logic-model.md` §7 · the user's NFR Requirements authorization |
| 18 | Usability Requirements | Do the rules carry a usability obligation? | **No UI.** The usability-adjacent obligations that reach this unit are **NFR-11** — working days are counted with **Friday and Saturday** as the weekend — and **NFR-12** — dates and deadlines are judged in **Dhaka time (UTC+6)**, which binds the conversion at the boundary where a timestamp becomes a `WorkingDate`. Neither is a rendering concern; both are rule inputs | NFR-11, NFR-12 · SRS §3.7, §6.5 · `u-2-…-functional-design-plan.md` Q2, Q3 |
| 19 | Usability Requirements | Does the unit carry the bilingual obligation? | **Not directly.** NFR-14 — names, letters and searches work in Bangla as well as English — binds the storage columns in U-1, the letter path in U-7 and the search surface in U-6. The rules carry **no text** | NFR-14 · `u-1-…-functional-design/domain-entities.md` §1.1, §1.2 · `unit-of-work.md` §6.3.7 |
| 20 | Reliability Requirements | Which statuses block an overlap? | **No approved source enumerates them, and none is invented here.** The overlap engine takes the candidate list it is given; which statuses the **service** passes is a service-layer decision this unit does not make. Carried as Open Item 27 item 7 — **the user's call** | SR-07 · INV-4 · `components.md` C-11 · `u-2-…-functional-design-plan.md` Q9 · Open Item 27 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `nfr-requirements.md` | The NFRs that bind this unit by category; the PBT obligations it carries; the positions it must not invent; and the open parameters it carries forward |
| `tech-stack-decisions.md` | The TypeScript `domain/*.ts` module form and its reason, and the **PBT-09 `fast-check` selection** — recorded here, not in the approved SRS |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **A maximum request duration** | D-P1-13 records that none is specified |
| **Which statuses block an overlap** | Open Item 27 item 7 — no approved source enumerates them; **the user's call** |
| **`DomainError`'s status mapping** | `component-methods.md` §1.2's typed-error table does not list it — Open Item 27 item 2 |
| **The PBT-01 "Testable Properties" section** | The approved Functional Design artefacts are preserved unchanged by the user's authorization; the gap is **reported**, not filled |
| **The test-runner choice** | Construction-stage implementation detail |
| **The PBT generator definitions** | PBT-07 binds at Code Generation |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and allocation, never new rules |
