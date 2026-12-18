# Testable Properties Register

**Stage:** Construction — the PBT-01 blocker resolution, authorised by the user on 2026-12-16
**Scope:** **All nine units — U-1 … U-9**
**Date:** 2026-12-16
**Created under:** the user's decision of 2026-12-16 — *"Create a separate Testable Properties Register as the compensating artefact for PBT-01 criterion 1. Keep all 28 approved Functional Design artefacts unchanged."*
**Purpose:** the compensating artefact for **PBT-01 criterion 1**
**Read with:** `aidlc-docs/construction/pbt-reconciliation.md`, which fixes the authoritative table and reconciles the other to it

> This register is **the "Testable Properties" section PBT-01 criterion 1 requires**, held as a **separate artefact** because the user directed that all 28 approved Functional Design artefacts remain unchanged. It **creates no requirement, no rule, no invariant, no entity, no field, no endpoint, no story, no criterion and no checkpoint**. Every property below is read from an approved artefact and cited. Where an approved source is silent, the silence is recorded as a marker rather than filled.

---

## 1. Why this register exists

`property-based-testing.md` PBT-01's first verification criterion requires that **"Functional design artifacts include a 'Testable Properties' section listing identified properties per component"**. The user has directed that the 28 approved Functional Design artefacts be preserved unchanged, so the section cannot be added to them. The user's decision of 2026-12-16 is that **this register is the compensating artefact**.

**The 28 Functional Design artefacts are unmodified.** No heading was inserted into any of them.

### 1.1 What this register supplies

| PBT-01 criterion | Supplied by |
|---|---|
| **1** — a "Testable Properties" section listing identified properties per component | **§3 of this register** — the heading this document carries, with every one of the 20 components listed |
| **2** — each identified property references one of the seven category names | **§2's category assignment** — every property in §3 carries a category name from the rule's own seven, not a PBT rule ID |
| **3** — property-less components marked "No PBT properties identified" with a brief rationale | **§4** — the marker and the rationale for each of the components that has none |
| **4** — the property list is referenced during code generation planning | **§7** — the obligation this register places on the code generation plan. **Not yet satisfied; Code Generation (Planning) has not started** |

---

## 2. The seven categories, and how each is assigned here

PBT-01 names exactly seven categories. This register assigns **category names**, which is what criterion 2 requires — the two existing U-2 tables cite **PBT rule IDs**, which the criterion does not accept.

| Category | The rule's description | Used in this register |
|---|---|---|
| **Round-trip** | An operation paired with its inverse yields the original value | **P-7** — the letter's template substitution |
| **Invariant** | A transformation preserves some measurable characteristic | **P-1, P-3, P-4** |
| **Idempotence** | Applying an operation twice yields the same result as once | **P-2, P-6, P-8, P-9** |
| **Commutativity** | Different operation orderings produce the same result | **P-5** — overlap detection is symmetric |
| **Oracle** | A reference implementation or simplified model can verify results | **P-10** — the working-day count against an enumerate-the-days oracle |
| **Induction** | A property proven for smaller inputs extends to larger ones | **Not used** — see §2.1 |
| **Easy verification** | The result is hard to compute but easy to check | **Not used** — see §2.1 |

### 2.1 The two unused categories, and why

| Category | Why no property carries it |
|---|---|
| **Induction** | The rule's own example is *"recursive structures, divide-and-conquer"*. **No component in this project is recursive.** The working-day count iterates a date range; the year split partitions a range; the balance arithmetic is a subtraction. `components.md` §8 records **15 `api/` components, 5 `web/` components, 7 services, 3 transactions and 0 recursive structures** |
| **Easy verification** | The rule's own example is *"maze solver output can be walked to verify"*. **No component solves a search or optimisation problem.** The heaviest computation in the system is a working-day count over a date range, which is cheap to compute and therefore not this category |

**Neither category is N/A by omission.** Both are explicitly considered and recorded as not applicable, which is what a reader needs in order to tell the difference between *considered and absent* and *overlooked*.

### 2.2 The category roll-up correction of 2026-12-17

**This section is itself an addition, authorised by the user's instruction of 2026-12-17 — *"Correct the Testable Properties Register's internal category contradictions for P-2, P-5 and P-8, preserving the approved property meanings."* It corrects the §2 roll-up only. No property meaning, source, component or marker is changed.**

**The defect.** The §2 table's **Used in this register** column disagreed with this register's own §3 per-property rows on three properties. §3 was and is correct; §2 was not.

| Property | §2 said | §3 says | The approved assertion that decides it |
|---|---|---|---|
| **P-2** | Invariant | **Idempotence** | *"The year-split is **stable across repeated computation**"* — `nfr-design-patterns.md` §7.4 row 2, the authoritative table per D-PBT-01. The rule's own Idempotence definition is *"Applying an operation twice yields the same result as once"* |
| **P-5** | Invariant **and** Commutativity | **Commutativity** | *"Overlap detection is **symmetric**"* — `nfr-design-patterns.md` §7.4 row 5, the symmetric half. The rule's own Commutativity definition is *"Different operation orderings produce the same result"*. **The stable half is P-8, which is a different property** |
| **P-8** | Invariant | **Idempotence** | *"The overlap test's result is **stable across repeated evaluation** of the same candidate list"* — `nfr-design-patterns.md` §7.4 row 5, the stable half |

**What was corrected.** The §2 **Invariant** row moved from `P-1, P-2, P-3, P-4, P-5, P-8` to **`P-1, P-3, P-4`**. The §2 **Idempotence** row moved from `P-6, P-9` to **`P-2, P-6, P-8, P-9`**. The §2 **Commutativity** row was already correct and is unchanged.

**What was not changed.** §3's ten per-property rows, their sources and their category names are **untouched**. §2.1, §4's thirteen markers and §4.1's counts are **untouched** — §2.2 ran before §2.3, and §2.3's ownership correction is the only change made after it. Every property meaning is preserved exactly as approved — the correction changes only which roll-up row each property is listed under.

**Effect on the category counts.** §4.1's *"Categories used — **5 of 7**"* and *"Categories considered and recorded as not applicable — **2 of 7**"* are **correct before and after**. The per-category distribution is now **Round-trip ×1 · Invariant ×3 · Idempotence ×4 · Commutativity ×1 · Oracle ×1 = 10**, which is what §3's rows actually say. The previously stated distribution — Round-trip ×1, Invariant ×6, Idempotence ×2, Commutativity ×1, Oracle ×1 — **counted P-2 and P-8 twice**, once under Invariant and once under Idempotence, and counted P-5 twice, under Invariant and Commutativity.

**Effect on PBT-01 criterion 2: none.** Every property carried one of the rule's seven category names before the correction and still does. **The correction removes an internal contradiction; it does not change the criterion's status.**

### 2.3 The P-8 ownership correction of 2026-12-17

**This section is itself an addition, authorised by the user's instruction of 2026-12-17 — *"correct the P-8 ownership inconsistency in the Testable Properties Register: its §3.2 ownership must agree with the approved property description and actual owning component. Preserve the property meaning and all unrelated approved content."* It corrects one component cell and the counts that depend on it. No property meaning, category or source is changed.**

**The defect.** §3.2 assigned **P-8** to **C-12 Request Lifecycle**. P-8's own approved property text — *"The overlap test's result is stable across repeated evaluation of the same candidate list"*, `nfr-design-patterns.md` §7.4 row 5, the *stable* half — describes **the overlap test**, and the overlap test is **C-11 Overlap Engine's**: `component-methods.md` §12, `OverlapEngine.assertNoOverlap(candidate: DateRange, existing: DateRange[]): void` — *"Purpose. The overlap test."* `components.md` C-11 owns `domain/overlap-rules.ts`, and its responsibility 1 is *"Test whether a proposed date range overlaps one of the employee's existing requests"*. **C-12 Request Lifecycle has no overlap function at all** — its four methods are `assertPending`, `assertCancellable`, `assertDecidableBy` and `assertDecidedFields` (`component-methods.md` §13). **P-5, the *symmetric* half of the same authoritative row, was already assigned to C-11 in §3.1**, so the two halves of one approved assertion were split across two components.

**What was corrected.** The **P-8** row moved from §3.2 to §3.1 with its component cell changed from **C-12 Request Lifecycle** to **C-11 Overlap Engine**. **Its property text, its `Idempotence` category and its source citation are byte-identical to what was approved.** §3.2's heading changed from *"U-2 — C-12 Request Lifecycle, and U-5"* to *"U-5 — C-6 Manager Decisions"*, because P-9 was its only remaining row.

**The consequence, which this register records rather than leaves inconsistent.** **C-12 Request Lifecycle now carries no identified property**, so PBT-01 criterion 3 requires it to be marked **"No PBT properties identified"** with a brief rationale. **It is added to §4.** §4.1's counts move from **7 with properties + 13 marked** to **6 + 14**, still **20 of 20**. §7's and §8's marker counts move from **13** to **14**. **No other row, marker, source, category or count is changed.**

**What was not changed.** P-8's meaning, category and source; every other property row in §3; every other marker in §4; §2's roll-up; §2.1; §2.2; §5; §6. **No Functional Design artefact and no other approved artefact was modified** — `business-logic-model.md`, `nfr-design-patterns.md`, `components.md`, `component-methods.md`, `unit-of-work.md` and `pbt-reconciliation.md` are unchanged, and their MD5s are recorded with the correction. **No requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint was created.**

**Effect on PBT-01's four criteria.** Criterion 1 — **unchanged**; all 20 components are still listed. Criterion 2 — **unchanged**; all 10 properties still carry one of the rule's seven category names, and the per-category distribution is still Round-trip ×1 · Invariant ×3 · Idempotence ×4 · Commutativity ×1 · Oracle ×1 = 10. Criterion 3 — **still met, and now complete**; 14 components carry the marker with a rationale and the count still reconciles to 20 of 20. Criterion 4 — **unchanged**; it is discharged by a code generation plan that references this register by path.

---

## 3. The identified properties, per component

**Every one of the 20 components appears below.** Components with properties are listed with them; components without are marked in §4.

### 3.1 U-2 — the pure domain rules that carry a property

U-2 owns **C-9, C-10, C-11 and C-12**. The authoritative source for these properties is `nfr-design-patterns.md` §7.4, per the user's decision of 2026-12-16 and `pbt-reconciliation.md`. **C-9, C-10 and C-11 carry the seven properties below. C-12 Request Lifecycle carries none and is marked in §4** — its own methods hold no property the overlap engine does not already hold, and the lifecycle's *stateful* property is P-9, which is C-6's (§3.2). **§2.3 records the ownership correction that produced this.**

| ID | Component | Property | Category | Source |
|---|---|---|---|---|
| **P-1** | **C-9** Working-Day Engine | The year-split rows sum to the request's `working_days` | **Invariant** | `nfr-design-patterns.md` §7.4 row 1 · INV-1 · `business-rules.md` §3 row 3 · `domain-entities.md` §50 |
| **P-2** | **C-9** Working-Day Engine | The year-split is stable across repeated computation | **Idempotence** | `nfr-design-patterns.md` §7.4 row 2 |
| **P-3** | **C-10** Balance Engine | The balance never goes negative after a valid transaction | **Invariant** | `nfr-design-patterns.md` §7.4 row 3 · INV-3 |
| **P-4** | **C-9** Working-Day Engine | The working-day count stays within the inclusive range | **Invariant** | `nfr-design-patterns.md` §7.4 row 4 |
| **P-5** | **C-11** Overlap Engine | Overlap detection is symmetric and stable | **Commutativity** | `nfr-design-patterns.md` §7.4 row 5 — the *symmetric* half of the assertion. **The *stable* half is P-8** |
| **P-8** | **C-11** Overlap Engine | The overlap test's result is stable across repeated evaluation of the same candidate list | **Idempotence** | `nfr-design-patterns.md` §7.4 row 5 — the *stable* half of the assertion. **The *symmetric* half is P-5** |
| **P-10** | **C-9** Working-Day Engine | The working-day count matches a reference implementation that enumerates the days and excludes Friday and Saturday | **Oracle** | `nfr-design-patterns.md` §7.3 PBT-05 row — *"a trivial reference implementation of working-day counting (enumerate days, exclude Fri/Sat) can serve as the oracle"* |

### 3.2 U-5 — C-6 Manager Decisions

| ID | Component | Property | Category | Source |
|---|---|---|---|---|
| **P-9** | **C-6** Manager Decisions | The approval transaction's observable state after a second identical invocation matches the state after the first — the pending check refuses the second | **Idempotence** | `components.md` §7.1 SR-04, INV-3 · `nfr-design-patterns.md` §7.3 PBT-06 row — *"the balance is mutable state"* |

**P-9 is a property of the state machine, not of a single function.** The rule's PBT-04 example names *"stateful operations — the test verifies observable state equivalence after single vs repeated application"*, which is the shape here. **This register records the property; it does not design the test.** The test is a Code Generation (Generation) artefact.

### 3.3 U-7 — C-13 Letter Rendering

| ID | Component | Property | Category | Source |
|---|---|---|---|---|
| **P-7** | **C-13** Letter Rendering | A rendered letter filled from a request renders back to the same fields, including Bangla text | **Round-trip** | `nfr-requirements.md` §138 · `nfr-design-patterns.md` §162 — *"Template rendering with structured input … must render back to the same fields, including Bangla text"* · SR-18, INV-10 |

**The rule's own PBT-02 example names this case explicitly:** *"Parsing / formatting (date parsing, number formatting, template rendering with structured input)"*. The approved artefacts already identify this property at **two** NFR-stage locations; **this register is where it is given the category name the criterion requires.**

### 3.4 U-3 — C-1 Auth

| ID | Component | Property | Category | Source |
|---|---|---|---|---|
| **P-6** | **C-1** Auth | `logout` applied twice yields the same result as once — a valid credential always answers 204, and clearing an absent cookie is not an error | **Idempotence** | `components.md` §88 · `services.md` §116 · `component-methods.md` §157 · `unit-of-work.md` §753 · `business-logic-model.md` §3.3 — **five approved artefacts state the idempotence claim explicitly** |

**P-6 is the clearest idempotence property in the system.** The approved artefacts do not merely permit it — they **assert** it, in five places, in the words *"It is idempotent."* The rule's PBT-04 verification requires that *"Every operation documented as idempotent has a PBT asserting `f(f(x)) = f(x)`"*, so this property binds at Code Generation (Generation) by the rule's own text.

---

## 4. Components with no identifiable properties

**PBT-01 criterion 3** requires these to be marked **"No PBT properties identified"** with a brief rationale. Every component not listed in §3 appears here.

| Component | Marker | Rationale |
|---|---|---|
| **C-2** Identity & Access | **No PBT properties identified** | It applies the role guard, the ownership guard and the team resolution. **It computes no transformation** — it reads a stored role, compares an id, and answers. `components.md` C-2 records the team boundary as *one query, not a recursive traversal*, so there is no ordering, no arithmetic and no inverse to pair. An ownership comparison is an example-based test, not a property |
| **C-3** Leave Types | **No PBT properties identified** | It returns **three fixed rows** and has **no write path** (`components.md` C-3 · SR-11). A constant set of three rows has no input space to generate over — the rule's own PBT-07 requirement for a domain generator cannot be met, because there is no domain input |
| **C-4** Leave Requests (employee) | **No PBT properties identified** | It **orchestrates** — the overlap test, the sufficiency test, the insert and the split-row inserts, in one transaction. Every property it exercises is **owned by a domain rule it calls** (C-9, C-10, C-11), and each of those carries its property in §3.1. **C-12 holds none** (§4) and contributes only example-based preconditions. A service that delegates every decision holds no property of its own |
| **C-5** Balances (employee) | **No PBT properties identified** | It returns the caller's own balance rows and restricts the result to the caller. **It computes nothing** — the remaining-balance arithmetic is C-10's, and that property is P-3. A pass-through read over a filtered row set has no transformation to verify |
| **C-7** HR Records | **No PBT properties identified** | **Read-only by design** (`components.md` C-7 · D-P1-39). It lists, filters and pages. Its own artefact states it **observes** INV-8 and **never writes a balance row** (`business-logic-model.md` §7). A unit that observes an invariant does not own it — the invariant's property is P-3, in U-2 |
| **C-8** Letters | **No PBT properties identified** | It resolves the template, calls the renderer and returns the bytes. The **round-trip property is C-13's** (P-7), not C-8's — `business-logic-model.md` §34 records that C-13 is wholly in U-7 and that U-2 holds only C-9 … C-12. C-8 is the boundary that calls it |
| **C-12** Request Lifecycle | **No PBT properties identified** | **It holds the four statuses and the rules about moving between them, and every one of its four methods is a comparison against a fixed set** — `assertPending` and `assertCancellable` compare a status to `PENDING`; `assertDecidableBy` compares two ids; `assertDecidedFields` tests the nullity of two fields against the status. **Each has a finite, enumerable input space with no arithmetic, no ordering and no inverse to pair**, so each is an example-based assertion per row rather than a property. **The overlap property P-8 was formerly assigned here and is C-11's** — the overlap test is `OverlapEngine.assertNoOverlap` (`component-methods.md` §12), and C-12 has no overlap function at all. **The lifecycle's *stateful* property is P-9, which belongs to C-6 Manager Decisions** — the approval transaction is where observable state after a second invocation is observable at all; a pure assertion function holds no state between calls. **§2.3 records the correction** |
| **C-14** Repositories | **No PBT properties identified** | `components.md` C-14 states **"No repository knows a business rule"** — it knows the shape of a row and how to lock it. A data-access layer's round-trip is **the I/O itself**, which the rule excludes: PBT-02 names *"Database write / read (for the data transformation layer, **not the I/O itself**)"* |
| **C-15** Error Handling | **No PBT properties identified** | It maps a typed error to a status code and a payload shape. **The mapping is a fixed table** (`component-methods.md` §1.2), and a fixed table has no input space to generate over. Its correctness is an example-based assertion per row |
| **W-1** Auth screens | **No PBT properties identified** | `components.md` §3 states **`web/` holds no leave logic of its own**. W-1 renders a sign-in form and reads the role from the response. **The browser never computes a working-day count** (Q10 answer), so there is no rule here to hold a property over |
| **W-2** Employee shell | **No PBT properties identified** | The live preview is a **server call** — it renders what `POST /api/leave-requests/preview` returns and does not count days itself (Q10 answer). The working-day property is P-4, in U-2 |
| **W-3** Manager shell | **No PBT properties identified** | It renders exactly the requests the API returns and **does not widen the team or project a balance itself** (`components.md` W-3). The projected balance is computed in the service layer (Q6 answer) |
| **W-4** HR shell | **No PBT properties identified** | It renders the HR officer's read-only view. C-7 exposes no decision, so the shell exposes none. Presentation over a read-only surface holds no property |
| **W-5** Shared UI | **No PBT properties identified** | `components.md` W-5 states **"The date and number formatting is presentation, not a rule. The working-day count is displayed; it is never computed here."** A formatter with no computation behind it holds no property |
| **U-9** End-to-End | **No PBT properties identified** | `components.md` §4 records `e2e/` as **not a component** — it is the Playwright suite, not a component of the running system. U-9 **owns no component**, and its own artefact states *"It executes; it does not define coverage."* Its 261 checkpoints are **example-based**, each named after the criterion or rule it closes |

### 4.1 The count

| | Count |
|---|---|
| Components in the system (`components.md` §8) | **20** — 15 `api/` (C-1 … C-15) + 5 `web/` (W-1 … W-5) |
| Components with at least one identified property | **6** — C-1, C-6, C-9, C-10, C-11, C-13 |
| Components marked "No PBT properties identified" | **14** — C-2, C-3, C-4, C-5, C-7, C-8, C-12, C-14, C-15, W-1, W-2, W-3, W-4, W-5 |
| **Components accounted for** | **20 of 20** — 6 + 14 |
| Units marked with no property surface | **1** — U-9, which owns **no component** |
| Properties identified | **10** — P-1 … P-10 |
| Categories used | **5 of 7** — Round-trip, Invariant, Idempotence, Commutativity, Oracle |
| Categories considered and recorded as not applicable | **2 of 7** — Induction, Easy verification (§2.1) |

**U-9 appears in §4 as a unit, not as a component.** `components.md` §4 records `e2e/` as *not a component* — the count of 20 excludes it. U-9 is marked because the register covers all nine units, and a reader must be able to see that U-9's absence of properties is a consequence of what U-9 is, not an omission.

---

## 5. The authoritative-source chain

| Question | Answer | Decided by |
|---|---|---|
| Which table is authoritative for U-2's properties? | `nfr-design-patterns.md` §7.4 | **The user, 2026-12-16** |
| How is the other table reconciled? | `aidlc-docs/construction/pbt-reconciliation.md` — a separate artefact; **neither table modified** | **The user, 2026-12-16** |
| What satisfies criterion 1, given the FD artefacts are frozen? | **This register** | **The user, 2026-12-16** |
| Where do the category names come from? | `property-based-testing.md` lines 39–47 — the rule's own seven | The rule |
| Which properties exist outside U-2? | P-6 (U-3), P-7 (U-7), P-9 (U-5) — each read from an approved artefact and cited in §3 | The approved artefacts |

**No property in §3 was invented.** Each is either a row of the authoritative table (P-1 … P-5, P-8), an approved artefact's explicit PBT applicability row (P-6, P-7, P-9, P-10), or a split of an authoritative row into its two named halves (P-5 and P-8 from §7.4 row 5).

---

## 6. What this register does not do

| Not done | Why |
|---|---|
| **It does not modify any Functional Design artefact** | The user directed that all 28 remain unchanged. Verified — §8 |
| **It does not modify either property table** | The user directed that neither be modified. Verified — §8 |
| **It does not write a test** | Tests are a Code Generation (Generation) artefact. This register identifies properties; it does not implement them |
| **It does not decide any open parameter** | The dependency vulnerability scanner, the SBOM tool, the base image, the rendering library, the test-runner choice and every other open parameter are untouched |
| **It does not resolve Open Item 25** | The `POST /api/auth/logout` coverage gap is unchanged. P-6 identifies a property of `logout`; **it does not create a Gate F story, acceptance criterion or QA checkpoint**, and none is invented |
| **It does not resolve the seed-credentials question** | Open Item 31 item 1 is untouched |
| **It does not create a requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint** | This register writes a property list, never a rule |

---

## 7. The obligation this register places on Code Generation (Planning)

**PBT-01 criterion 4** requires that **"the property list is referenced during code generation planning"**. This register is the property list. **Code Generation (Planning) has not started, so criterion 4 is not yet satisfied.** When that stage begins, `code-generation.md` Part 1 must reference **this register by path** and must plan a PBT step for each of P-1 … P-10.

| Obligation | Detail |
|---|---|
| **Reference this register** | The code generation plan must cite `aidlc-docs/construction/testable-properties-register.md` |
| **Plan a PBT step per property** | `property-based-testing.md` §Enforcement Integration line 258 requires **PBT-01 through PBT-10** at Code Generation (Planning) |
| **Carry the markers forward** | The **14** "No PBT properties identified" markers and the U-9 unit marker in §4 must survive into the plan, so that a later reader can tell *considered and absent* from *overlooked*. **The count is 14 from 2026-12-17** — C-12 Request Lifecycle joined the marked components when P-8's ownership was corrected to C-11 (§2.3) |
| **Bind at Code Generation (Generation)** | PBT-02 … PBT-08 and PBT-10 bind when the tests are generated. The framework is already selected — `fast-check`, recorded in U-1's `tech-stack-decisions.md` §4 (PBT-09, compliant) |
| **Bind at Build and Test** | PBT-08 — shrinking enabled, seed logged on failure, PBT in CI |

**Nothing in this register authorises Code Generation.** It removes a blocker; it does not open a gate.

---

## 8. Verification

| Check | Result |
|---|---|
| Functional Design artefacts modified | **0 of 28** |
| `business-logic-model.md` MD5 | `5245afa3f87ae101c9810249699227cb` — **unchanged** |
| `nfr-design-patterns.md` MD5 | `00ff472018469503c09cad55338dec41` — **unchanged** |
| `pbt-reconciliation.md` MD5 | `be24cf45180bfe94ae49bb41fb76775b` — **unchanged** |
| `components.md` MD5 | `693ebcb25c4920df92741e2a2c626ae1` — **unchanged** |
| `component-methods.md` MD5 | `6fc012c5154fb4d9ec2984dff667c349` — **unchanged** |
| `unit-of-work.md` MD5 | `c4a4aa7fe86688e566b08047ac5ba7c5` — **unchanged** |
| Components listed in §3 or §4 | **20 of 20** — 6 with properties + 14 marked |
| Properties with a category name from the rule's seven | **10 of 10** |
| Properties citing a PBT rule ID instead of a category name | **0** |
| Components marked "No PBT properties identified" with a rationale | **14** — C-2, C-3, C-4, C-5, C-7, C-8, **C-12**, C-14, C-15, W-1, W-2, W-3, W-4, W-5 |
| Units marked with no property surface | **1** — U-9, which owns no component |
| Categories considered and recorded as not applicable | **2 of 7** — Induction, Easy verification |
| Property meanings changed | **0** — the §2.3 correction moved one component cell only; P-8's text, `Idempotence` category and source citation are byte-identical to what was approved |
| P-8's owning component agrees with the approved property description | **Yes** — C-11 Overlap Engine, whose `assertNoOverlap` is *"the overlap test"* (`component-methods.md` §12). **C-12 has no overlap function** |
| Properties invented | **0** — every one cited to an approved artefact in §3 |
| Requirements, rules, invariants, entities, endpoints, stories, criteria or checkpoints created | **0** |

---

**End of `testable-properties-register.md`.** The authoritative-table decision and the row-level reconciliation are in `aidlc-docs/construction/pbt-reconciliation.md`.
