# Tech Stack Decisions — U-2 Pure Domain Rules

**Stage:** Construction — NFR Requirements
**Unit:** U-2 Pure Domain Rules
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-2-pure-domain-rules-nfr-requirements-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-2-pure-domain-rules/nfr-requirements/nfr-requirements.md`

> This document records **the stack this unit runs on and why**, and **the PBT-09 framework selection**. It creates no requirement, no decision and no target. The approved SRS is **not modified** to carry anything recorded here.

---

## 1. The stack this unit runs on

| Layer | Choice | Source |
|---|---|---|
| **Language** | TypeScript | D-P1-01 |
| **Module form** | Plain `domain/*.ts` modules — **no framework** | `components.md` C-9…C-12 |
| **The five files** | `domain/working-days.ts` · `domain/year-split.ts` · `domain/balance-rules.ts` · `domain/overlap-rules.ts` · `domain/lifecycle-rules.ts` | `components.md` C-9…C-12 |
| **Database** | **None.** The rules are pure functions over in-memory values | `unit-of-work.md` §3.2 |
| **Framework import** | **Forbidden.** `component-dependency.md` §11 constraint 2 forbids a file under `domain/` importing the framework, the database or a repository | `component-dependency.md` §11 constraint 2 · D-1 |

**The stack is not chosen at this stage and is not re-opened here.** D-P1-01 fixed it at Requirements Analysis.

---

## 2. Why plain TypeScript modules

| Reason | Source |
|---|---|
| **The purity constraint is the design.** A rule is asked one question at a time by a service, and answers from values it is given | `unit-of-work.md` §3.2 · `components.md` C-9…C-12 |
| **It is what makes NFR-15's test obligation structurally true.** *"Unit tests cover each business rule away from the database and the network"* is not a discipline the developer must maintain — the module cannot reach either | NFR-15 · mentor Test rule 2 · `component-dependency.md` §11 constraint 2 |
| **It is what makes the figures identical wherever they are displayed.** There is **one** working-day function, **one** balance function, **one** overlap function — the same module answers the employee's preview, the submission, the manager's projection and the HR's list | `application-design.md` §6.10 · INV-1, INV-3 |
| **It is what keeps the rule code inside the quality bar.** Complexity ≤ 15 and under 5% duplication are measured on rule code that carries no framework ceremony | NFR-19 |

**A rule never chooses a status code.** It raises a typed domain error; the boundary or C-15 chooses the status. That separation is what keeps an authorisation or response-shaping concern out of `domain/` (`component-methods.md` conventions 2 and 3).

---

## 3. The property-based testing framework — PBT-09

### 3.1 The selection

**`fast-check`.**

### 3.2 Why it is not a new open question

| Fact | Source |
|---|---|
| PBT-09's own language table names **`fast-check`** for JavaScript/TypeScript, noting it integrates with **Jest, Vitest or Mocha** | `property-based-testing.md` PBT-09 |
| The project is **TypeScript** — NestJS in `api/`, Next.js in `web/` | D-P1-01 |
| The framework must support **custom generators, automatic shrinking and seed-based reproducibility**, and integrate with the project's existing test runner | `property-based-testing.md` PBT-09 verification |
| `fast-check` satisfies all four | `property-based-testing.md` PBT-09 |

**The choice is fixed by D-P1-01 plus PBT-09's own language table, so it is not a new open question.**

### 3.3 Where it is recorded

PBT-09 requires that *"the selection is recorded in the tech stack decisions"*. The Gate G correction of 2026-12-15 established that this means **this artefact** — `aidlc-docs/construction/{unit-name}/nfr-requirements/tech-stack-decisions.md` — and that **the approved SRS is not modified to carry it**.

The mentor's Build line 2 obliges the **database choice and its reason** to be written into the SRS, already satisfied at SRS §1.1 and §1.2. **It says nothing about the test framework.**

### 3.4 What PBT-09 also requires, and where it lands

| PBT-09 verification criterion | Where it is satisfied |
|---|---|
| A PBT framework is selected and documented in tech stack decisions | **This document, §3.1** |
| The framework is included in project dependencies (`package.json`, etc.) | **Code Generation** — this stage writes no dependency file |
| The framework supports custom generators, shrinking and seed-based reproducibility | The framework's own capabilities; §3.2 |
| If the project uses multiple languages, each language with PBT-applicable code has a framework selected | The project is TypeScript throughout — **one** framework covers it |

### 3.5 The generators this unit will owe at Code Generation

PBT-07 requires **domain-specific generators, not raw primitives**, constrained to the business rules. For this unit the obligation covers:

| Type | The constraint the generator must respect |
|---|---|
| `DateRange` | `end ≥ start`; no maximum duration is approved (D-P1-13) |
| `YearSplit` | The rows sum to the total; a year touched emits a row |
| `BalanceSnapshot` | `used_days ≥ 0`; the balance never goes negative after a valid transaction |
| `LeaveRequestStatus` | Exactly the four statuses |
| `Actor` | `{ id, role }` with the role one of the three authorised roles |

**The obligation is recorded here; the generators themselves are Code Generation work.**

---

## 4. What this document does not decide

| Not decided | Why |
|---|---|
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and allocation, never new rules |
| Any performance target | D-P1-23 records that none is defined |
| Any availability, RTO or RPO target | D-P1-26 records that none is defined |
| The stack | Fixed by D-P1-01 at Requirements Analysis; not re-opened here |
| The test runner — Jest or Vitest | Construction-stage implementation detail |
| The `fast-check` version | No dependency file is written at this stage |
| The generator definitions | PBT-07 binds at Code Generation |
| The PBT-01 "Testable Properties" heading | The approved Functional Design artefacts are preserved unchanged; the gap is reported, not filled |

---

**End of `tech-stack-decisions.md` for U-2.**
