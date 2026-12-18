# Business Rules — U-2 Pure Domain Rules

**Stage:** Construction — Functional Design
**Unit:** U-2 Pure Domain Rules
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-2-pure-domain-rules-functional-design-plan.md`

> Every rule below is **read from an approved artefact**. Nothing here creates a requirement, an invariant or a field. The unit boundary conditions are `unit-of-work.md` §6.3.2, carried verbatim as executable checks.

---

## 1. The unit boundary conditions — as executable checks

`unit-of-work.md` §6.3.2 states fifteen. Each is restated here as a check that can be verified, with its trace.

| # | Boundary condition (approved) | The executable check | Traces to |
|---|-------------------------------|----------------------|-----------|
| 1 | A working-day count over any range equals the count of days **excluding Friday and Saturday** | For any inclusive range, `count(start, end)` equals the number of calendar dates in the range that are neither Friday nor Saturday | SR-01 · NFR-11 |
| 2 | A working day is a `date`, not a timestamp — a leave day has no time-of-day | No `WorkingDate` carries a time component, and no rule reads one | SRS §3.3, §3.5 · `component-methods.md` convention 4 |
| 3 | The sum of a request's split rows' `working_days` **equals** the request's `working_days` | `sum(splitByYear(start, end).map(s => s.workingDays)) = count(start, end)` for every range | INV-1 · D-P1-02 · PBT-03 |
| 4 | The remaining balance is `opening_days − used_days` and is never below zero | `remaining(openingDays, usedDays) = openingDays − usedDays`, and at every commit `remaining ≥ 0` | INV-3 · SR-04 · FR-03 |
| 5 | Per-year sufficiency is tested for **every** touched year independently; if any one is short the **whole** request is refused, with no partial approval | `assertSufficient` raises on the first short year and refuses the whole request; no year is partially applied | SR-05 · D-P1-02 |
| 6 | The current **and** the projected remaining balance are computed per affected year | `project(splits, balances)` returns one `{ year, current, projected }` entry per affected year | D-P1-17 |
| 7 | Two requests of the same employee never overlap, **including** one starting on the last day of another | `assertNoOverlap` raises when `candidate.start = existing.end`, and likewise when `candidate.end = existing.start` | SR-07 · INV-4 |
| 8 | The overlap test compares against the employee's **own** requests only — there is no cross-employee test | The `existing` list the engine receives holds only the acting employee's ranges; the engine has no way to reach another employee's | `components.md` C-11 |
| 9 | The request being decided is excluded from the overlap comparison when it is already recorded | At approval, the service passes `existing` without the request being decided | `components.md` C-11 |
| 10 | Exactly four statuses — `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED` | The status type admits exactly these four values and no other | SRS §3.3 · `components.md` C-12 |
| 11 | `decided_by_id` and `decided_at` are null **if and only if** the status is `PENDING` | `assertDecidedFields` raises for every combination outside the iff | INV-7 · D-P1-08, D-P1-24 |
| 12 | A request with `status = REJECTED` always has a non-null `manager_comment` | `assertDecidedFields` raises when `status = REJECTED` and the comment is null | INV-6 · D-P1-16 |
| 13 | **No file under `domain/` imports the framework, the database or a repository** | Every file in this unit imports only other `domain/` files and plain value types | D-1 · `component-dependency.md` constraint 2 |
| 14 | The domain-rule checkpoints **QA-090** and **QA-150** run with **no database and no network** | Both checkpoints execute with no database connection open and no network socket | Q5's answer · NFR-15 · mentor Test rule 2 |
| 15 | The holiday calendar is **not** modelled — only the weekend rule the SRS states | `count` consults no holiday table, because none exists | SRS §3.7 · `components.md` C-9 |

---

## 2. The rules, by engine

### 2.1 C-9 — the working-day rules

| Rule | Statement | Trace |
|------|-----------|-------|
| The weekend | Friday and Saturday are the non-working days. This is the **whole** of the working-day definition the SRS states | SR-01 · `component-methods.md` §10 |
| No holiday calendar | Not consulted, because it is not modelled | SRS §3.7 · PRD §9.1 |
| Inclusive range | The count is over `[start, end]` **inclusive of both ends**; the worked example counts both the 28th and the 3rd | SRS §3.3, §6.2 · `component-methods.md` §10 |
| End before start | Raises `ValidationError` naming `end_date` | SRS §3.3 · `component-methods.md` §10 |
| One row per touched year | `splitByYear` emits one entry per calendar year the range **touches**, in ascending year order | SRS §3.5, §4 REL-6 · `component-methods.md` §10 |
| A zero-day year still gets a row | A year whose entire portion falls on the weekend produces a row with `working_days = 0`; the row exists because the year is touched, and `working_days ≥ 0` permits zero | SRS §3.5 · `component-methods.md` §10 |
| The single-row case | A request that does not cross the year end has **exactly one** split row | SRS §3.5 |
| The sum is the total | The sum of the returned entries equals `count(start, end)` | INV-1 · `component-methods.md` §10 |
| The year is read in Dhaka time | The calendar year of each date within the range, in Dhaka time (UTC+6). A `WorkingDate` carries no time component, so the year is read from the date value itself; the Dhaka rule binds the conversion at the boundary where a timestamp becomes a date | SRS §6.5 · NFR-12 |
| One implementation | The preview, the submission and the manager's decision view all call this same function | SRS §2.3 note · `component-methods.md` §10 |

### 2.2 C-10 — the balance rules

| Rule | Statement | Trace |
|------|-----------|-------|
| The subtraction | `remaining = openingDays − usedDays`, in **one** place. No service and no browser computes it | INV-3 · `component-methods.md` §6, §8, §11 |
| Per year, not on a total | A request spanning two years must have enough in **each** year it touches | SR-04, SR-05 · `component-methods.md` §11 |
| No partial approval | If any one year is short, the whole request is refused | SR-05 · D-P1-02 |
| The first short year is named | `assertSufficient` raises on the first short year in ascending order. The refusal is the same either way, so which year is named is presentational | `component-methods.md` §11 |
| The reason code | `INSUFFICIENT_BALANCE`, with **no** `field` in the payload — no input field is at fault | `component-methods.md` §1.2 |
| One rule at two points | The same `assertSufficient` serves the submission and the approval; D-P1-40 gives both ends the same 409 | SR-04 · D-P1-40 |
| The projection never refuses | `project` reports what the balance *would* be; `projected` **may be negative** — that is the point of showing it to the manager. The refusal is `assertSufficient`'s job | D-P1-17 · `unit-of-work.md` §6.3.2 row 6 |
| Never below zero | At every commit, `opening_days − used_days ≥ 0` | INV-3 · `component-methods.md` §7 `approve` step 9 |

### 2.3 C-11 — the overlap rules

| Rule | Statement | Trace |
|------|-----------|-------|
| Inclusive at the boundary | A range that only **touches** another range's boundary is an overlap — including a request starting on the **last day** of another | SR-07 · INV-4 · `component-methods.md` §12 |
| The overlap test | Two inclusive ranges overlap **iff** `a.start ≤ b.end` **and** `b.start ≤ a.end` | `component-methods.md` §12 |
| Own requests only | The comparison is against the employee's **own** requests. Two employees may hold the same dates | `components.md` C-11 · `unit-of-work.md` §6.3.2 row 8 |
| Exclude the request being decided | At approval, the request being decided is excluded from `existing` — otherwise every approval would overlap with itself | SR-07 · `component-methods.md` §12 · `components.md` C-11 responsibility 2 |
| The reason code | `OVERLAP`, distinct from `INSUFFICIENT_BALANCE` and from `ALREADY_DECIDED` — the three share the 409 and the reason code is what distinguishes them | `component-methods.md` §1.2 note |
| **Which statuses block** | **Not stated by any approved source.** See §4 | — |

### 2.4 C-12 — the lifecycle rules

| Rule | Statement | Trace |
|------|-----------|-------|
| Exactly four statuses | `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED` — and no other | SRS §3.3 · D-P1-08 |
| Pending only | `assertPending` and `assertCancellable` both refuse any status other than `PENDING` | SRS §2.3, §2.4 · SR-08 · INV-7 |
| The self-approval test | `assertDecidableBy` compares `actor.id ≠ request.employeeId` | INV-5 · `component-methods.md` §13 |
| **409, not 403** | The actor *does* have the role to decide requests — they may not decide **this** one. SRS §2.5 names the conflict, not the authorisation failure | `component-methods.md` §13 |
| The iff rule | `decided_by_id` and `decided_at` are **both null if and only if** the status is `PENDING` | INV-7 · `component-methods.md` §13 |
| The rejection comment | A `REJECTED` request carries a non-null `manager_comment` | INV-6 · D-P1-16 |
| Before **and** after the write | `assertDecidedFields` is applied on both sides of the write, so an inconsistent pair can never be committed | INV-6, INV-7 · `component-methods.md` §13 |
| `DomainError`, not `ConflictError` | The decided-fields breach is a data-integrity failure, not a caller refusal | `component-methods.md` §13 |

---

## 3. The purity rules

| Rule | Statement | Trace |
|------|-----------|-------|
| No framework import | No file under `domain/` imports the framework | D-1 · constraint 2 |
| No database import | No file under `domain/` imports the database | D-1 · constraint 2 |
| No repository import | No file under `domain/` imports a repository | D-1 · constraint 2 |
| No transaction | A domain rule opens nothing and commits nothing | `unit-of-work.md` §3.2 |
| No status code | **No domain rule ever chooses a status code.** It raises a typed domain error; the boundary maps it | `component-methods.md` conventions 2, 3 |
| No ambient state | A rule is asked one question at a time. It holds nothing between calls | `unit-of-work.md` §3.2 |
| No network | QA-090 and QA-150 run with no database and no network | Q5's answer · NFR-15 · mentor Test rule 2 |
| Plain values in and out | `BalanceEngine` is *"plain numbers in, plain numbers out. It never reads a balance row."* | `component-methods.md` §11 |

---

## 4. The open business question — which statuses block an overlap

**This is a genuine business question that no approved source answers.**

| What the approved sources say | Where |
|-------------------------------|-------|
| *"Two requests of the same employee never overlap — including a request starting on the last day of another"* | SRS §4.1 INV-4 · SR-07 |
| *"The comparison is against the employee's own requests only"* | `component-methods.md` §12 · `components.md` C-11 |
| *"At approval, the request being decided is excluded from `existing`"* | `component-methods.md` §12 |
| **What they do not say** | Whether a `CANCELLED` or a `REJECTED` request still blocks an overlapping submission |

**A cancelled request that still blocked a new submission would be wrong in substance** — a cancelled request reserves nothing and is no longer a live claim on the employee's dates. **A rejected request that still blocked one would likewise be wrong.** But **no approved source states the rule**, and this design does not guess.

**The design consequence is small and contained.** `OverlapEngine.assertNoOverlap(candidate, existing)` takes the candidate list it is given. The engine has no status awareness at all — the answer changes **one service-layer filter** (which statuses `LeaveRequestRepository.listByEmployee` passes into `existing`) and **no domain rule**.

**Reported for the user's decision. Not resolved here.**

---

## 5. What this document does not decide

| Not decided | Why |
|-------------|-----|
| **Which statuses block an overlap** | No approved source states it. Reported for the user's decision; the design does not guess. See §4 |
| The holiday calendar | Not modelled (SRS §3.7 · PRD §9.1) |
| Half days, hours or fractional leave | Out of scope (PRD §9.1) |
| Minimum or maximum request duration | D-P1-13 records that none is specified |
| The test-runner choice | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `business-rules.md` for U-2.**
