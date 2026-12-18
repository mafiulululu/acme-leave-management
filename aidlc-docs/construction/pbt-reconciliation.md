# PBT Property-Table Reconciliation

**Stage:** Construction — the PBT-01 blocker resolution, authorised by the user on 2026-12-16
**Scope:** **U-2 only** — the only unit that carries two property tables
**Date:** 2026-12-16
**Created under:** the user's decision of 2026-12-16 — *"Reconcile `business-logic-model.md §7` against it using a separate, narrowly scoped PBT reconciliation artefact. Do not modify either existing table."*
**Resolves:** Open Item 31 item 2 — which table is authoritative, and by what mechanism the other is reconciled to it
**Read with:** `aidlc-docs/construction/testable-properties-register.md`, which carries the reconciled list forward as PBT-01's compensating artefact

> This document is **narrowly scoped by the user's instruction**. It reconciles **two existing property tables** and does nothing else. It **modifies neither table**, creates **no requirement, no rule, no invariant, no entity, no endpoint, no story, no criterion and no checkpoint**, and decides **nothing** the user has not decided. Every position below is either the user's own decision or read from an approved artefact and cited. Where an approved source is silent, the silence is recorded rather than filled.

---

## 1. Why this document exists

U-2 is the only unit with **two** property tables, and they disagree. Open Item 31 item 2 recorded the disagreement as an undecided matter; `aidlc-state.md` Open Item 33 recorded that the disagreement, compounded with the missing "Testable Properties" heading, blocked Code Generation (Planning).

The user resolved it on 2026-12-16 with two decisions:

| # | The user's decision | Effect |
|---|---|---|
| 1 | **`nfr-design-patterns.md` §7.4 is the authoritative property table** | The five-row table is the source of truth for U-2's property surface |
| 2 | **`business-logic-model.md` §7 is reconciled against it by this separate artefact; neither table is modified** | This document carries the mapping; both tables stay byte-identical |

**Both tables remain unchanged.** `business-logic-model.md` MD5 `5245afa3f87ae101c9810249699227cb` and `nfr-design-patterns.md` MD5 `00ff472018469503c09cad55338dec41`, verified after this document was written.

---

## 2. The two tables, verbatim

### 2.1 The non-authoritative table — `business-logic-model.md` §7, *The property-based surface*

Three rows. Columns: **Property** · **What it asserts**.

| Property | What it asserts |
|----------|-----------------|
| **PBT-01 / PBT-04** | The split sums to the total and is stable across repeated computation |
| **PBT-03** | The balance invariant — `opening_days − used_days` never below zero |
| The working-day count stays in range | The count never exceeds the number of calendar days in the inclusive range |

### 2.2 The authoritative table — `nfr-design-patterns.md` §7.4

Five rows. Columns: **Property** · **Category**.

| Property | Category |
|---|---|
| The year-split rows sum to the request's `working_days` | PBT-01, PBT-03 |
| The year-split is stable across repeated computation | PBT-04 |
| The balance never goes negative after a valid transaction | PBT-03 |
| The working-day count stays within the inclusive range | PBT-01, PBT-03 |
| Overlap detection is symmetric and stable | PBT-03, PBT-04 |

---

## 3. The row-level reconciliation

**Three of the authoritative table's five rows map to the three non-authoritative rows. Two authoritative rows have no counterpart.** Every mapping below is by **asserted content**, not by row position or by label.

| # | Authoritative row (`nfr-design-patterns.md` §7.4) | Non-authoritative counterpart (`business-logic-model.md` §7) | Relationship |
|---|---|---|---|
| A-1 | The year-split rows sum to the request's `working_days` — `PBT-01, PBT-03` | §7 row 1 — *"The split sums to the total and is stable across repeated computation"* — `PBT-01 / PBT-04` | **Same assertion, split into two.** §7 row 1 asserts **two** properties in **one** row; the authoritative table separates them into A-1 and A-2. **The category differs** — see §4.1 |
| A-2 | The year-split is stable across repeated computation — `PBT-04` | §7 row 1 (the second half of the same row) | **Same assertion.** Separated from A-1 in the authoritative table |
| A-3 | The balance never goes negative after a valid transaction — `PBT-03` | §7 row 2 — *"The balance invariant — `opening_days − used_days` never below zero"* — `PBT-03` | **Same assertion, same category.** §7's wording is the fuller form of the arithmetic; the authoritative table's wording names the transaction context |
| A-4 | The working-day count stays within the inclusive range — `PBT-01, PBT-03` | §7 row 3 — *"The working-day count stays in range"* — no category cited | **Same assertion, different category assignment.** §7 cites no PBT id at all for this row; the authoritative table assigns `PBT-01, PBT-03` |
| A-5 | Overlap detection is symmetric and stable — `PBT-03, PBT-04` | **None** | **Absent from §7 entirely.** The authoritative table adds a property the non-authoritative table does not carry |

### 3.1 What the reconciliation establishes

| Finding | Position |
|---|---|
| **Every non-authoritative row is represented in the authoritative table** | **Yes — 3 of 3.** No property asserted in `business-logic-model.md` §7 is lost by adopting the authoritative table |
| **The authoritative table is a strict superset** | **Yes.** It carries all three of §7's assertions, split more finely, plus A-5 |
| **Adopting the authoritative table drops nothing** | **Confirmed.** No assertion in §7 is absent from §7.4 |
| **The two tables disagree on categories** | **Yes, on one row** — see §4.1 |

---

## 4. The two category disagreements, recorded not silently resolved

### 4.1 The split-sum property's category

This is the disagreement Open Item 31 item 2 named.

| Table | The split-sum property's category |
|---|---|
| `business-logic-model.md` §7 row 1 | `PBT-01 / PBT-04` |
| `nfr-design-patterns.md` §7.4 row 1 (authoritative) | `PBT-01, PBT-03` |

**The user's decision makes the authoritative assignment binding: `PBT-01, PBT-03`.** The reasoning is visible in the authoritative table's own structure — §7.4 separates the sum assertion (A-1, `PBT-01, PBT-03`) from the stability assertion (A-2, `PBT-04`), whereas §7 merged both into one row and so had to cite both ids. **The authoritative table's split is the more precise of the two**, and adopting it removes the ambiguity rather than creating one.

**`business-logic-model.md` §7 row 1 is not amended.** It continues to read `PBT-01 / PBT-04`. This document records that the authoritative assignment governs.

### 4.2 The working-day range property's category

`business-logic-model.md` §7 row 3 cites **no** PBT id. The authoritative table assigns `PBT-01, PBT-03`. **The authoritative assignment governs.**

---

## 5. What this reconciliation does not decide

| Not decided | Why |
|---|---|
| **Anything about the two tables' bytes** | The user directed that neither table be modified. Both are preserved byte-identical and the MD5s are recorded in §1 |
| **Any property outside U-2** | U-2 is the only unit with two property tables. The other eight units' positions are carried by the Testable Properties Register, not reconciled here |
| **Any PBT-01 verification criterion** | This document supplies the **authoritative list**; whether PBT-01's four criteria are met is assessed in the Register and reported to the user, not decided here |
| **The PBT category names** | PBT-01 criterion 2 requires each property to reference one of the **seven category names** — Round-trip · Invariant · Idempotence · Commutativity · Oracle · Induction · Easy verification. **Both tables cite PBT rule IDs, not category names.** That gap is carried by the Register, which is where the category names are assigned. **This document does not assign them** |
| **Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint** | This document writes a reconciliation, never a rule. Every assertion in §3 is read from an existing artefact and cited |

---

## 6. Effect on the open items

| Open item | Effect |
|---|---|
| **Open Item 31 item 2** — which table is authoritative, and by what mechanism | **Resolved by the user's decision of 2026-12-16.** `nfr-design-patterns.md` §7.4 is authoritative; this document is the reconciliation mechanism. The user's decision and this document together close the item |
| **Open Item 31 item 3** — PBT-01's second verification criterion | **Not resolved here.** The category-name gap is carried by the Testable Properties Register. **The item is closed by the Register, not by this document** |
| **Open Item 33** — PBT-01 blocks Code Generation (Planning) | **Not resolved here.** Criterion 4 requires the property list to be referenced during code generation planning, and Code Generation (Planning) has not started. **The blocker is assessed in the Register and reported to the user** |

---

## 7. Verification

| Check | Result |
|---|---|
| `business-logic-model.md` MD5 after this document was written | `5245afa3f87ae101c9810249699227cb` — **unchanged** |
| `nfr-design-patterns.md` MD5 after this document was written | `00ff472018469503c09cad55338dec41` — **unchanged** |
| Non-authoritative rows represented in the authoritative table | **3 of 3** |
| Authoritative rows with no non-authoritative counterpart | **2 of 5** — A-2 by separation, A-5 by addition |
| Assertions invented by this document | **None** |

---

**End of `pbt-reconciliation.md`.** The reconciled list is carried forward by `aidlc-docs/construction/testable-properties-register.md`.
