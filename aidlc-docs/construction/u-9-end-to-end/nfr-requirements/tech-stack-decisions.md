# Tech Stack Decisions — U-9 End-to-End

**Stage:** Construction — NFR Requirements
**Unit:** U-9 End-to-End
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-9-end-to-end-nfr-requirements-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-9-end-to-end/nfr-requirements/nfr-requirements.md`

> This document records **the stack this unit runs on and why**, and **the PBT-09 framework selection**. It creates no requirement, no decision and no target. The approved SRS is **not modified** to carry anything recorded here.

---

## 1. The stack this unit runs on

| Layer | Choice | Source |
|---|---|---|
| **Language** | TypeScript | D-P1-01 |
| **The suite** | **Playwright** — the `e2e/` suite is Playwright and **nothing else is named** | D-P1-01 |
| **Is it a container?** | **No.** D-P1-01 and D-P1-31 fix three — `web`, `api`, PostgreSQL — and `e2e/` is not one of them | D-P1-31 · `components.md` §4 |
| **How it reaches the stack** | **Through the browser only.** It runs from the host or a test runner against the **published `web` port**, whose number is a deployment value no approved source fixes | `component-dependency.md` §5, §10 · `unit-of-work.md` §6.3.9 row 6 |
| **Database** | **None — and it may not reach one.** The `e2e/` dependency matrix marks `api/` internals ✗ and PostgreSQL ✗ | `component-dependency.md` §5, §11 constraints 4 and 8 |
| **Service layer** | **None.** U-9 owns no component, no service and no transaction | `components.md` §4 · `unit-of-work.md` §3.9 |
| **Spec file layout** | **Recorded as Construction's work**, and not fixed here | `unit-of-work.md` §5.3 |

**The stack is not chosen at this stage and is not re-opened here.** D-P1-01 fixed it at Requirements Analysis.

---

## 2. Why the black-box contract is the unit's defining choice

| Fact | Source |
|---|---|
| **The suite reaches the stack only through the browser**, and the browser reaches it through `web/`. **Nothing in `e2e/` short-circuits that path** | `component-dependency.md` §5, §10 · D-4 |
| **No checkpoint can prove an authorization rule by calling past it** — every refusal it observes is the one a real user would receive | `unit-of-work.md` §6.3.9 rows 4, 5 |
| **The working-day rule is backend-only**, and there is **no shared package between `api/` and `web/`** — so `e2e/` cannot import it either, and constraint 8 forbids importing `api/` internals in any case | `application-design.md` §6.10 · `component-dependency.md` §11 constraint 8 |
| **A checkpoint asserts the figure the API returned; it never recomputes one** | `unit-of-work.md` §6.3.9 row 5 |
| **The suite holds no full result set of its own** — every list response is `{ items, page, pageSize, total }`, and it pages through nothing itself | `component-methods.md` §1 convention 6 · SRS §2.1 |

**Why it matters.** A test that reaches past the boundary it is testing cannot fail when the boundary breaks — it would assert against the implementation rather than the contract, and would agree with a broken authorization layer rather than catch it. The black-box contract is what makes the **eight object-level 404 checkpoints** and the **eight `*(no route)*` checkpoints** evidence rather than theatre.

---

## 3. The unit's second structural choice — execution, not coverage

| Decision | Position | Source |
|---|---|---|
| **U-9 runs the checkpoints; it does not decide what they are** | The approved set is Gate F's — **261** numbered rows plus **QA-192a … QA-192e**, **266** rows in total. **No row is added, removed or renumbered** | `unit-of-work.md` §3.9, §6.2, §6.3.9 · `qa-checkpoints.md` §1, §2, §6 |
| **Moving where a checkpoint *runs* is not moving what it *proves*** | The **definition**, the **test name** (`qa_<story>_<slug>`), the **`Proves` column** and the **criterion↔checkpoint pairing** are preserved exactly | `unit-of-work.md` §6.2, §6.3.9 row 7, §7.2 · `qa-checkpoints.md` §1, §4 |
| **Each unit's own unit tests are additional** | They are additional to the 261, **not a substitute** for them | `unit-of-work.md` §6.2 |
| **No checkpoint is created for `POST /api/auth/logout`** | Creating one would be a new Gate F artefact. **Open Item 25, stated and not filled** | `qa-checkpoints.md` §5 · `application-design.md` §8.3 · `aidlc-state.md` Open Item 25 |
| **The suite uses the SRS's SR/INV numbering only** | It does **not** propagate the design layer's divergent labels | `unit-of-work.md` §7.2 · `u-9-…-functional-design/business-logic-model.md` §13 |
| **A surface naming no component is still a surface a checkpoint runs against** | QA-244 and QA-245 (`*(repo)*`) and QA-246 (`*(runtime)*`) run **without being given an owner**. No component is cited and none is invented | `unit-of-work.md` §6.2 · `unit-of-work-story-map.md` §1.4 |

**Why it matters.** The suite's authority comes from being a faithful executor of an approved register. The moment it can add a checkpoint, it can silently change what "done" means — which is why the logout gap is reported rather than filled.

---

## 4. The deliverable this unit contributes — execution, and one command

| Aspect | Position | Source |
|---|---|---|
| **The document it consumes** | The shared OpenAPI document authored by U-3 under D-UG-01, with the endpoint contracts U-4, U-5, U-6 and U-7 add. **This unit contributes no contract of its own — it consumes them** | D-UG-01 · NFR-01 · `unit-of-work-dependency.md` §3.3 |
| **The file path** | **Not fixed by any approved decision**, and none is invented | See §6 |
| **The regression suite** | The QA checkpoints **are** the regression suite, run by **one command** before each push — `make test` if a root Makefile has a test target, otherwise the stack's own command in each part's folder | NFR-16, NFR-18 · mentor Test rule 6 · `qa-checkpoints.md` §7 · `unit-of-work.md` §6.3.9 rows 8, 10 |
| **Every bug fixed gets a test that would have caught it** | Added to the register **before** the fix is closed | NFR-16 · `qa-checkpoints.md` §7 |
| **The coverage floor is measured here, not set here** | **API 80%, web 65%** — the report is written **for each part**, and before hand-in every test passes and the linter reports no errors | NFR-17 · D-P1-23 · SRS §7.2 · mentor Test rule 8 · `unit-of-work.md` §6.3.9 row 9 |

**The suite requires the assembled stack.** U-9 sits in **wave 4** of the approved build order — after U-7, which needs U-4 — and cannot start before U-1 … U-8 are complete. SRS §7.2 requires the UI tests to carry **config that starts the app they test**, which is the only approved statement about how the stack comes up for the suite. **No health-check, wait-for-ready, retry or backoff policy is specified, and none is invented.**

---

## 5. The property-based testing framework — PBT-09

### 5.1 The selection

**`fast-check`.**

### 5.2 Why it is not a new open question

| Fact | Source |
|---|---|
| PBT-09's own language table names **`fast-check`** for JavaScript/TypeScript, noting it integrates with **Jest, Vitest or Mocha** | `property-based-testing.md` PBT-09 |
| The project is **TypeScript** — NestJS in `api/`, Next.js in `web/` | D-P1-01 |
| The framework must support **custom generators, automatic shrinking and seed-based reproducibility**, and integrate with the project's existing test runner | `property-based-testing.md` PBT-09 verification |
| `fast-check` satisfies all four | `property-based-testing.md` PBT-09 |

**The choice is fixed by D-P1-01 plus PBT-09's own language table, so it is not a new open question.**

### 5.3 Where it is recorded

PBT-09 requires that *"the selection is recorded in the tech stack decisions"*. The Gate G correction of 2026-12-15 established that this means **this artefact** — `aidlc-docs/construction/{unit-name}/nfr-requirements/tech-stack-decisions.md` — and that **the approved SRS is not modified to carry it**.

The mentor's Build line 2 obliges the **database choice and its reason** to be written into the SRS, already satisfied at SRS §1.1 and §1.2. **It says nothing about the test framework.**

### 5.4 What PBT-09 also requires, and where it lands

| PBT-09 verification criterion | Where it is satisfied |
|---|---|
| A PBT framework is selected and documented in tech stack decisions | **This document, §5.1** |
| The framework is included in project dependencies (`package.json`, etc.) | **Code Generation** — this stage writes no dependency file |
| The framework supports custom generators, shrinking and seed-based reproducibility | The framework's own capabilities; §5.2 |
| If the project uses multiple languages, each language with PBT-applicable code has a framework selected | The project is TypeScript throughout — **one** framework covers it |

### 5.5 This unit's own PBT surface

**There is none of its own — and that is a consequence of what U-9 is.** Its **261** checkpoints are example-based, each named after the acceptance criterion or rule it closes.

**The property surface lives in the units that compute:**

| Rule | Where the property lives |
|---|---|
| **PBT-02** Round-trip | **U-7** — the letter must render back to the same fields, including Bangla text |
| **PBT-03** Invariant | **U-2** — the balance never goes negative after a valid transaction; **U-5** — the decided fields and the deduction land together |
| **PBT-04** Idempotence and stability | **U-2** — the year-split is stable across repeated computation |
| **PBT-06** Stateful | **U-5** — the leave-request lifecycle is a state machine and the balance is mutable state |
| **PBT-10** Complementary strategy | Binds at Code Generation — a property complements, never replaces, the named example-based tests |

**PBT-09 binds at this stage regardless**, because the framework selection is a project-level obligation — so it is recorded here as in every other unit.

---

## 6. What this document does not decide

| Not decided | Why |
|---|---|
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and allocation, never new rules |
| Any performance target | D-P1-23 records that none is defined |
| Any availability, RTO or RPO target | D-P1-26 records that none is defined |
| The stack | Fixed by D-P1-01 at Requirements Analysis; not re-opened here |
| **Coverage for `POST /api/auth/logout`** | **Open Item 25.** No story, criterion or checkpoint is created, and U-9 does not fill the gap |
| **Whether the Gate F endpoint-coverage tables in `stories.md` §10 and `qa-checkpoints.md` §5 are amended from sixteen to seventeen** | `application-design.md` §8.3 reports them as affected and left unmodified — **the user's call** |
| **The SR/INV numbering conflict** | `unit-of-work.md` §7.2 reports the design layer's divergence from the SRS and leaves it to the user |
| **The suite's run-time budget, worker count and per-test timeout** | No approved source states one |
| **A readiness, health-check, wait or retry policy for the stack** | SRS §7.2 requires config that starts the app; no approved source states a wait policy |
| **How the suite obtains a credential at run time** | QA-245 fixes that the initial passwords come from the environment; no approved source states the mechanism beyond that |
| **The published `web` port number** | A deployment value; no approved source fixes it |
| **The dependency vulnerability scanner and SBOM tool** | SECURITY-10 requires one; no approved source names it — carried from U-1 |
| **The default `pageSize` and its maximum** | No approved value; the suite asserts against whatever the API returned |
| **The individual `data-testid` strings** | The **rule** is fixed by `code-generation.md`; the values are U-8's and a Code Generation detail |
| **The Playwright spec file layout** | `unit-of-work.md` §5.3 records it as Construction's work |
| **The test runner for the unit tests** | Construction-stage implementation detail. The `e2e/` suite itself is fixed as **Playwright** by D-P1-01 |
| **The seed's creation and application** | The seed's **shapes** are U-1's; its creation and application remain under the user's control |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **The `fast-check` version** | No dependency file is written at this stage |

---

**End of `tech-stack-decisions.md` for U-9.**
