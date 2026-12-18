# Business Logic Model — U-2 Pure Domain Rules

**Stage:** Construction — Functional Design
**Unit:** U-2 Pure Domain Rules
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-2-pure-domain-rules-functional-design-plan.md`
**Owns:** **C-9** Working-Day Engine · **C-10** Balance Engine · **C-11** Overlap Engine · **C-12** Request Lifecycle
**Owns the files:** `domain/working-days.ts`, `domain/year-split.ts`, `domain/balance-rules.ts`, `domain/overlap-rules.ts`, `domain/lifecycle-rules.ts`
**Services:** *(none)* · **Transactions:** *(none)* · **Depends on:** *(nothing — pure)*

> This document writes **design**, never **new rules**. Every rule is read from an approved artefact and cited. Where an approved source is silent, the silence is recorded rather than filled.

---

## 1. What this unit is

U-2 holds the four genuinely pure rule modules. They are **the single rule** that computes the working-day and balance figures wherever they are displayed — the preview, the submission, the manager's decision view, the employee's balance list and the HR balance list all call these same functions.

| Component | File | What it answers |
|-----------|------|-----------------|
| **C-9** Working-Day Engine | `domain/working-days.ts`, `domain/year-split.ts` | How many working days are in a range, and how do they fall across calendar years |
| **C-10** Balance Engine | `domain/balance-rules.ts` | What is remaining, is it sufficient, and what would it be |
| **C-11** Overlap Engine | `domain/overlap-rules.ts` | Does this range overlap one of the employee's other ranges |
| **C-12** Request Lifecycle | `domain/lifecycle-rules.ts` | Is this request in the right state for this action |

### 1.1 The purity contract

> *No NestJS DI. No repository. No framework types. Plain functions over `WorkingDate` values.* — `component-methods.md` §10

| Contract | Statement | Source |
|----------|-----------|--------|
| **No framework import** | No file under `domain/` imports the framework | D-1 · `component-dependency.md` constraint 2 |
| **No database import** | No file under `domain/` imports the database | D-1 · constraint 2 |
| **No repository import** | No file under `domain/` imports a repository | D-1 · constraint 2 |
| **No transaction** | A domain rule is pure. It opens nothing and commits nothing | `unit-of-work.md` §3.2 |
| **No status code** | **No domain rule ever chooses a status code.** It raises a typed domain error; the boundary maps it | `component-methods.md` conventions 2 and 3 |
| **No ambient state** | A rule is asked one question at a time by a service. It holds nothing between calls | `unit-of-work.md` §3.2 |
| **No network** | The domain-rule checkpoints QA-090 and QA-150 run with **no database and no network** | Q5's answer · NFR-15 · mentor Test rule 2 |

**The one exception to "no repository import" is not an import.** `LetterRules.resolveTemplate` takes a narrow `TemplateLookup` interface **as a parameter**. That is C-13's, and C-13 is wholly in U-7 — so no file in this unit has it. U-2's purity is literally true under D-1.

---

## 2. C-9 — Working-Day Engine

### 2.1 `WorkingDayEngine.count(start, end): number`

**Purpose.** The working-day count over the inclusive range `[start, end]`.

| | |
|---|---|
| **Input** | `start: WorkingDate`, `end: WorkingDate` |
| **Output** | `number` — the working days in the inclusive range |
| **Raises** | `ValidationError` (422) — the end date precedes the start date |

**The algorithm.**

| # | Step |
|---|------|
| 1 | If `end < start`, raise `ValidationError` naming `end_date` (SRS §3.3) |
| 2 | Walk the calendar dates from `start` to `end` **inclusive of both ends** |
| 3 | A date is a working day **iff** it is neither Friday nor Saturday |
| 4 | Return the count |

**Inclusive at both ends.** The count is over the inclusive range, and the SRS's worked example counts both the 28th and the 3rd (SRS §3.3, §6.2).

**A working day is precisely this.** A calendar date that is **neither Friday nor Saturday**. **No holiday calendar is consulted, because none is modelled** (SR-01 · NFR-11 · SRS §3.7 · `components.md` C-9).

**No time component.** A `WorkingDate` carries no time-of-day, so the rule operates on calendar dates only (SRS §3.3, §3.5 · `component-methods.md` convention 4).

### 2.2 `WorkingDayEngine.splitByYear(start, end): YearSplit[]`

**Purpose.** Split a range's working days across the calendar years it touches.

| | |
|---|---|
| **Input** | `start: WorkingDate`, `end: WorkingDate` |
| **Output** | `YearSplit[]` — `{ year: LeaveYear, workingDays: number }[]`, one entry per year the range touches, in **ascending year order** |
| **Raises** | *(none beyond `count`'s — an invalid range is caught by the same `ValidationError`)* |

**The algorithm.**

| # | Step |
|---|------|
| 1 | Determine the calendar years the range **touches** — every year containing at least one calendar date in `[start, end]` |
| 2 | For each touched year, count the working days falling in that year's portion |
| 3 | Emit one `YearSplit` per touched year, in ascending year order |

**The sum equals `count(start, end)`.** That equality is **INV-1**, and it is the property that lets the year-split rows be trusted against the request's `working_days` (SRS §4.1 · `component-methods.md` §10).

**A touched year always gets a row.** It emits one entry per calendar year the range **touches**, and a range touching a year always contains at least one calendar day in it; whether that day is a working day is a separate question. A year whose entire portion falls on the weekend produces a row with `working_days = 0` — the row exists because the year is touched, and `working_days ≥ 0` permits zero (SRS §3.5, §4 REL-6).

**The one-row case.** A request that does not cross the year end has **exactly one** split row (SRS §3.5).

**The year is read in Dhaka time.** SRS §6.5 states the year determination is *"the calendar year of each date within the request's range, in Dhaka time"*. Because a `WorkingDate` carries no time component, the year is read from the date value itself; the Dhaka rule binds the conversion at the boundary where a timestamp becomes a date (SRS §6.5 · NFR-12).

### 2.3 One implementation, one rule

**`splitByYear` is the function the preview, the submission and the manager's decision view all call.** One implementation, one rule (SRS §2.3 note · `component-methods.md` §10).

This is what makes *"one rule wherever it is displayed"* enforceable rather than aspirational: the preview's figures and the submission's figures are the same figures **because they are the same computation**, not because two computations agree (`application-design.md` §6.4 · `unit-of-work.md` §6.3.4 row 8).

---

## 3. C-10 — Balance Engine

> *Plain numbers in, plain numbers out. It never reads a balance row.* — `component-methods.md` §11

### 3.1 `BalanceEngine.remaining(openingDays, usedDays): number`

| | |
|---|---|
| **Input** | `openingDays: number`, `usedDays: number` |
| **Output** | `number` — `openingDays − usedDays` |

**It is the only place the subtraction happens.** Every `remainingDays` figure in the system — the employee's own balance list, the HR balance list, the sufficiency test — comes from this function, never from an arithmetic expression in a service and never in the browser (INV-3 · `component-methods.md` §6, §8, §11 · `services.md` §4.6).

### 3.2 `BalanceEngine.assertSufficient(splits, balances): void`

| | |
|---|---|
| **Input** | `splits: YearSplit[]` — the requested working days per year; `balances: BalanceSnapshot[]` — the current remaining balance per year |
| **Output** | Nothing, or it raises `ConflictError` |
| **Raises** | `ConflictError` (409) — a year does not have enough remaining balance |

**The algorithm.**

| # | Step |
|---|------|
| 1 | Walk the splits in **ascending year order** |
| 2 | For each split, find the balance snapshot for that year and compare its remaining value with the split's `workingDays` |
| 3 | On the **first** short year, raise `ConflictError` with reason code `INSUFFICIENT_BALANCE` |
| 4 | If every year is sufficient, return |

**The test is per year, not on a total.** A request that spans two years must have enough in **each** year it touches. This is what the year-split rows exist to express (SR-04, SR-05 · `component-methods.md` §11).

**If several years are short, the first in ascending order is named.** The refusal is the same either way — the whole request is refused and no balance changes — so the choice of which year to name is presentational. The reason code is `INSUFFICIENT_BALANCE` and the payload's `field` is **absent**, because no input field is at fault.

**The same method serves the submission and the approval.** SR-04 is the same rule at two points in the lifecycle, and D-P1-40 gives both ends the same 409.

**No partial approval.** If any one year is short, the **whole** request is refused (SR-05 · D-P1-02 · `unit-of-work.md` §6.3.2 row 5).

### 3.3 `BalanceEngine.project(splits, balances): BalanceProjection[]`

| | |
|---|---|
| **Input** | `splits: YearSplit[]`, `balances: BalanceSnapshot[]` |
| **Output** | `BalanceProjection[]` — `{ year: LeaveYear, current: number, projected: number }[]` |

**`current` is the remaining balance now; `projected` is `current − workingDays` for that year.** This is the user's **Q6 answer** — a dedicated method on the balance engine. The manager's decision view reads these figures from the service; it does not assemble them itself (D-P1-17 · `component-methods.md` §11).

**The projection never fails.** It reports what the balance *would* be. `projected` **may be negative** — that is the point of showing it to the manager. The refusal is `assertSufficient`'s job, and it runs only when a decision is actually taken (`unit-of-work.md` §6.3.2 row 6).

---

## 4. C-11 — Overlap Engine

### 4.1 `OverlapEngine.assertNoOverlap(candidate, existing): void`

| | |
|---|---|
| **Input** | `candidate: DateRange` — `{ start, end }`; `existing: DateRange[]` — the employee's other requests |
| **Output** | Nothing, or it raises `ConflictError` |
| **Raises** | `ConflictError` (409) — the candidate overlaps one of the existing ranges |

**The algorithm.**

| # | Step |
|---|------|
| 1 | For each range in `existing`, test whether `candidate` overlaps it |
| 2 | Two inclusive ranges `[a.start, a.end]` and `[b.start, b.end]` overlap **iff** `a.start ≤ b.end` **and** `b.start ≤ a.end` |
| 3 | On the first overlap, raise `ConflictError` with reason code `OVERLAP` |
| 4 | If none overlaps, return |

**Inclusive at the boundary.** A range that only **touches** another range's boundary is an overlap — including a request starting on the **last day** of another (SR-07 · INV-4 · `component-methods.md` §12 · `unit-of-work.md` §6.3.2 row 7).

**The comparison is against the employee's own requests only.** Two employees may hold the same dates. There is no cross-employee test (`components.md` C-11 · `unit-of-work.md` §6.3.2 row 8).

**At approval, the request being decided is excluded from `existing`** — otherwise every approval would overlap with itself (SR-07 · `component-methods.md` §12 · `components.md` C-11 responsibility 2).

**The engine takes the candidate list it is given.** Which statuses the **service** passes is a service-layer decision that this unit does not make — see §8.

---

## 5. C-12 — Request Lifecycle

### 5.1 `RequestLifecycle.assertPending(request: LeaveRequestStatus): void`

| | |
|---|---|
| **Input** | `request: LeaveRequestStatus` |
| **Output** | Nothing, or it raises `ConflictError` |
| **Raises** | `ConflictError` (409) — the request is already decided or cancelled |

**The algorithm.** If the status is not `PENDING`, raise `ConflictError`. Otherwise return.

**Rules enforced.** SRS §2.3, §2.4 · INV-7.

### 5.2 `RequestLifecycle.assertCancellable(request: LeaveRequestStatus): void`

| | |
|---|---|
| **Input** | `request: LeaveRequestStatus` |
| **Output** | Nothing, or it raises `ConflictError` |
| **Raises** | `ConflictError` (409) — the request is not pending |

**The algorithm.** If the status is not `PENDING`, raise `ConflictError`. Otherwise return.

**Rules enforced.** SR-08.

### 5.3 `RequestLifecycle.assertDecidableBy(actor: Actor, request: LeaveRequest): void`

| | |
|---|---|
| **Input** | `actor: Actor`, `request: LeaveRequest` |
| **Output** | Nothing, or it raises `ConflictError` |
| **Raises** | `ConflictError` (409) — the actor is the request's own employee |

**The algorithm.** If `actor.id = request.employeeId`, raise `ConflictError`. Otherwise return.

**What it compares.** `actor.id ≠ request.employeeId` (INV-5 · `component-methods.md` §13).

**The refusal is a 409, not a 403.** The actor *does* have the role to decide requests — they may not decide **this** one. SRS §2.5 names the conflict, not the authorisation failure.

### 5.4 `RequestLifecycle.assertDecidedFields(status, decidedById, decidedAt): void`

| | |
|---|---|
| **Input** | `status`, `decidedById: UserId \| null`, `decidedAt: Instant \| null` |
| **Output** | Nothing, or it raises `DomainError` |

**The algorithm.**

| # | Step |
|---|------|
| 1 | If `status = PENDING`, both `decidedById` and `decidedAt` must be null; if either is set, raise `DomainError` |
| 2 | If `status ≠ PENDING`, both must be set; if either is null, raise `DomainError` |
| 3 | If `status = REJECTED`, `manager_comment` must be non-null; otherwise raise `DomainError` |

**Applied before and after the write.** The rule is applied *after* the write as well as before it, so an inconsistent pair can never be committed (INV-6, INV-7 · `component-methods.md` §13).

**`DomainError`, not `ConflictError`.** This is a data-integrity breach, not a caller refusal — no caller can fix it by changing their request.

---

## 6. The typed errors this unit raises

**No domain rule ever chooses a status code.** Each rule raises a typed error; the boundary and C-15 map it.

| Rule | Raises | Status | Reason code |
|------|--------|--------|-------------|
| `count` | `ValidationError` | 422 | the end date precedes the start date — names `end_date` |
| `assertSufficient` | `ConflictError` | 409 | `INSUFFICIENT_BALANCE` |
| `assertNoOverlap` | `ConflictError` | 409 | `OVERLAP` |
| `assertPending` | `ConflictError` | 409 | the request is already decided or cancelled |
| `assertCancellable` | `ConflictError` | 409 | the request is not pending |
| `assertDecidableBy` | `ConflictError` | 409 | the actor is the request's own employee |
| `assertDecidedFields` | `DomainError` | *(no status chosen)* | a data-integrity breach |
| `remaining` | *(none)* | — | never refuses |
| `project` | *(none)* | — | never refuses |
| `splitByYear` | *(none beyond `count`'s)* | — | — |

**The 409 is shared by three distinct reasons**, and the reason code distinguishes them in the payload: `ALREADY_DECIDED`, `OVERLAP`, `INSUFFICIENT_BALANCE` (`component-methods.md` §1.2 note).

---

## 7. The property-based surface

**PBT complements the example-based tests; every acceptance criterion still gets a named example test** (SRS §7.3 · `unit-of-work.md` §6.3.2 row 3).

| Property | What it asserts |
|----------|-----------------|
| **PBT-01 / PBT-04** | The split sums to the total and is stable across repeated computation |
| **PBT-03** | The balance invariant — `opening_days − used_days` never below zero |
| The working-day count stays in range | The count never exceeds the number of calendar days in the inclusive range |

---

## 8. What this model does not decide

| Not decided | Why |
|-------------|-----|
| **Which statuses block an overlap** | **No approved source states it.** This is a genuine business question and is reported for the user's decision. The overlap engine is written to take the candidate list it is given, so the answer changes **one service-layer filter and no domain rule** |
| The holiday calendar | Not modelled (SRS §3.7 · PRD §9.1) |
| Half days, hours or fractional leave | Out of scope (PRD §9.1) |
| Minimum or maximum request duration | D-P1-13 records that none is specified |
| The test-runner choice | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `business-logic-model.md` for U-2.**
