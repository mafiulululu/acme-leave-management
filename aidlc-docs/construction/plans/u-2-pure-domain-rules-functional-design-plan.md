# Functional Design Plan — U-2 Pure Domain Rules

**Stage:** Construction — Functional Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/functional-design.md`
**Authorized by:** the user's Construction authorization of 2026-12-15 — all nine units, one continuous execution.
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
| **Executes** | **QA-090** and **QA-150** — the register's two `*(model)*` rows — with **no database and no network** (Q5's answer) |
| **Unit boundary conditions** | 15 — `unit-of-work.md` §6.3.2 |

**Step 1 sources read.** `unit-of-work.md` §3.2, §4.2, §5.3, §5.4, §6.3.2 · `unit-of-work-story-map.md` §1.5, §2 U-2 · `srs.md` §3.3–§3.5, §4.1, §5, §6 · `components.md` C-9…C-12 · `component-methods.md` §10–§13 · `services.md` §7.2 · `component-dependency.md` §3.1, §11 constraints 1–3, 7 · `application-design.md` §6.3.

---

## 2. Steps

- [x] **Step 1** — Analyze unit context
- [x] **Step 2** — Create this plan
- [x] **Step 3** — Generate context-appropriate questions (§3)
- [x] **Step 4** — Store this plan
- [x] **Step 5** — Collect and analyze answers (§3)
- [x] **Step 6** — Generate the functional design artefacts (§4)
- [ ] **Steps 7–9** — held at the nine-unit boundary

---

## 3. Questions and answers

| # | Category | Question | [Answer]: | Source |
|---|----------|----------|-----------|--------|
| 1 | Business Logic Modeling | Is `count` inclusive of both ends? | **Yes** — the working-day count is over the **inclusive** range `[start, end]`. SRS §3.3 requires `end_date ≥ start_date` and the worked example counts both the 28th and the 3rd | SRS §3.3, §6.2 · `component-methods.md` §10 |
| 2 | Business Logic Modeling | What is a "working day", precisely? | A calendar date that is **neither Friday nor Saturday**. No holiday calendar is consulted, because none is modelled | SR-01 · NFR-11 · SRS §3.7 · `components.md` C-9 |
| 3 | Business Logic Modeling | In which time zone is a date's calendar year determined? | **Dhaka time (UTC+6)** — SRS §6.5 states the year determination is "the calendar year of each date within the request's range, in Dhaka time". Because a `WorkingDate` carries no time component, the year is read from the date value itself; the Dhaka rule binds the conversion at the boundary where a timestamp becomes a date | SRS §6.5 · NFR-12 · `component-methods.md` convention 4 |
| 4 | Business Logic Modeling | Does `splitByYear` emit a row for a year with **zero** working days? | **No.** It emits one entry per calendar year the range **touches**, and a range touching a year always contains at least one calendar day in it; whether that day is a working day is a separate question. SRS §3.5 states a request that does not cross the year end has **exactly one** split row, and REL-6 says one row per touched year. A year whose entire portion falls on the weekend would produce a row with `working_days = 0` — the row exists because the year is touched, and `working_days ≥ 0` permits zero | SRS §3.5, §4 REL-6 · `component-methods.md` §10 |
| 5 | Domain Model | What is the shape of a `YearSplit`? | `{ year: LeaveYear, workingDays: number }`, in **ascending year order**. The sum of the entries equals `count(start, end)` — that equality is INV-1 | `component-methods.md` §10 · SRS §4.1 INV-1 |
| 6 | Business Rules | What does `assertSufficient` do when **several** years are short? | It raises `ConflictError` on the **first** short year in ascending order. The refusal is the same either way — the whole request is refused and no balance changes — so the choice of which year to name is presentational; the reason code is `INSUFFICIENT_BALANCE` and the payload's `field` is **absent**, because no input field is at fault | SR-04, SR-05 · `component-methods.md` §1.2, §11 · `unit-of-work.md` §6.3.2 row 5 |
| 7 | Business Rules | What is the reason code for an overlap? | `OVERLAP` — distinct from `INSUFFICIENT_BALANCE` and from `ALREADY_DECIDED`, because the three share the **409** status and the reason code is what distinguishes them in the payload | `component-methods.md` §1.2 note |
| 8 | Business Rules | Is the overlap test inclusive at the boundary? | **Yes.** Ranges are inclusive of both ends, and a range that only **touches** another range's boundary is an overlap — including a request starting on the **last day** of another | SR-07 · INV-4 · `component-methods.md` §12 · `unit-of-work.md` §6.3.2 row 7 |
| 9 | Business Rules | Which statuses does the overlap test compare against? | The employee's **own** requests. The approved documents do **not** state whether a `CANCELLED` or `REJECTED` request still blocks an overlapping submission, and no approved source answers it. **Recorded as an open decision** — see §5. The design does **not** guess; the overlap engine takes the candidate list it is given, and which statuses the **service** passes is a service-layer decision that this unit does not make | SR-07 · INV-4 · `components.md` C-11 · `component-methods.md` §12 |
| 10 | Business Rules | What does `assertDecidableBy` compare? | `actor.id ≠ request.employeeId`. The refusal is **409**, not 403 — the actor has the role to decide requests but may not decide **this** one | INV-5 · `component-methods.md` §13 |
| 11 | Business Rules | What does `assertDecidedFields` check, and when? | That `decided_by_id` and `decided_at` are **both null iff** the status is `PENDING`, and that a `REJECTED` request carries a non-null `manager_comment`. It is applied **before and after** the write, so an inconsistent pair can never be committed | INV-6, INV-7 · `component-methods.md` §13 |
| 12 | Data Flow | Does `project` ever refuse? | **No.** It reports what the balance *would* be. The refusal is `assertSufficient`'s job and runs only when a decision is actually taken. `projected = current − workingDays` for that year and may be negative — that is the point of showing it to the manager | D-P1-17 · `component-methods.md` §11 · `unit-of-work.md` §6.3.2 row 6 |
| 13 | Error Handling | Which typed error does each rule raise? | `count` → `ValidationError` (end before start). `assertSufficient` → `ConflictError`. `assertNoOverlap` → `ConflictError`. `assertPending` / `assertCancellable` / `assertDecidableBy` → `ConflictError`. `assertDecidedFields` → `DomainError` (a data-integrity breach, not a caller refusal). **No domain rule ever chooses a status code** | `component-methods.md` convention 2, §1.2, §10–§13 |
| 14 | Business Scenarios | What is the property-based surface? | PBT-01/PBT-04 — the split sums to the total and is stable across repeated computation. PBT-03 — the balance invariant. The working-day count stays in range. PBT **complements** the example-based tests; every acceptance criterion still gets a named example test | SRS §7.3 · `unit-of-work.md` §6.3.2 row 3 |
| 15 | Frontend Components | Does this unit have UI? | **No.** No `frontend-components.md` is produced | `unit-of-work.md` §3.2 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `business-logic-model.md` | The five algorithms in full — `count`, `splitByYear`, `remaining`/`assertSufficient`/`project`, `assertNoOverlap`, and the four lifecycle assertions — with their decision order and their refusals |
| `business-rules.md` | The 15 unit boundary conditions of §6.3.2 as executable checks, traced to SR/INV ids |
| `domain-entities.md` | The pure value types this unit publishes — `WorkingDate`, `LeaveYear`, `DateRange`, `YearSplit`, `BalanceSnapshot`, `BalanceProjection`, `LeaveRequestStatus`, `Actor` — and the purity contract |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Which statuses block an overlap** | No approved source states it. This is a **genuine business question** and is reported for the user's decision — the design does not guess. The overlap engine is written to take the candidate list it is given, so the answer changes one service-layer filter and no domain rule |
| The holiday calendar | Not modelled (SRS §3.7, PRD §9.1) |
| Half days, hours or fractional leave | Out of scope (PRD §9.1) |
| Minimum or maximum request duration | D-P1-13 records that none is specified |
| The test-runner choice | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |
