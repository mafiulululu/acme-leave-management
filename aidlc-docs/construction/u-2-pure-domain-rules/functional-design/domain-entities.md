# Domain Entities — U-2 Pure Domain Rules

**Stage:** Construction — Functional Design
**Unit:** U-2 Pure Domain Rules
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-2-pure-domain-rules-functional-design-plan.md`

> Every value type below is **read from `component-methods.md` §1.1 and §10–§13** or from `srs.md`. Nothing is added. This unit publishes **pure value types only** — it declares no entity, no row and no wire shape.

---

## 1. The value types this unit publishes

### 1.1 `WorkingDate`

| | |
|---|---|
| **Shape** | A calendar date with **no time component** |
| **Source** | `component-methods.md` §1.1, convention 4 · SRS §3.3, §3.5 |
| **Why it exists** | A leave day has no time-of-day. The working-day rule must not depend on a clock |

**The rule it carries.** The calendar year of a `WorkingDate` is read from the date value itself. SRS §6.5 fixes the year determination as *"the calendar year of each date within the request's range, in Dhaka time"*; because a `WorkingDate` carries no time component, the Dhaka rule binds the conversion **at the boundary where a timestamp becomes a date**, not inside this unit (SRS §6.5 · NFR-12).

### 1.2 `LeaveYear`

| | |
|---|---|
| **Shape** | An integer — a calendar year |
| **Source** | `component-methods.md` §1.1 · SRS §3.4 |
| **Constraints** | `1…9999` (SRS §3.4's `leave_year` range) |

### 1.3 `DateRange`

| | |
|---|---|
| **Shape** | `{ start: WorkingDate, end: WorkingDate }` |
| **Source** | `component-methods.md` §12 |
| **Constraint** | `end ≥ start`. Inclusive of both ends |
| **Used by** | `OverlapEngine.assertNoOverlap(candidate: DateRange, existing: DateRange[])` |

### 1.4 `YearSplit`

| | |
|---|---|
| **Shape** | `{ year: LeaveYear, workingDays: number }` |
| **Source** | `component-methods.md` §10 · SRS §3.5 |
| **Ordering** | The array is in **ascending year order** |
| **Constraint** | `workingDays ≥ 0` — a touched year whose entire portion falls on the weekend produces a row with `workingDays = 0` |

**The property it carries.** `sum(entries.map(e => e.workingDays)) = count(start, end)` — **INV-1** (SRS §4.1 · `component-methods.md` §10).

**The one-row case.** A request that does not cross the year end has **exactly one** entry (SRS §3.5).

### 1.5 `BalanceSnapshot`

| | |
|---|---|
| **Shape** | `{ year: LeaveYear, remainingDays: number }` — the **current remaining** balance for that year |
| **Source** | `component-methods.md` §11 — `assertSufficient(splits, balances)` and `project(splits, balances)` |
| **Constraint** | `remainingDays ≥ 0` |

**It is a plain number, not a row.** `BalanceEngine` is *"plain numbers in, plain numbers out. It never reads a balance row."* The service assembles the snapshot from `LeaveBalanceRepository.find` and `BalanceEngine.remaining`; the engine itself holds only the number.

### 1.6 `BalanceProjection`

| | |
|---|---|
| **Shape** | `{ year: LeaveYear, current: number, projected: number }` |
| **Source** | `component-methods.md` §11 · D-P1-17 |
| **`current`** | The remaining balance **now** |
| **`projected`** | `current − workingDays` for that year — **may be negative** |

**`projected` may be negative on purpose.** The projection reports what the balance *would* be; showing a negative figure to the manager is the point. The refusal is `assertSufficient`'s job, and it runs only when a decision is actually taken (`unit-of-work.md` §6.3.2 row 6).

### 1.7 `LeaveRequestStatus`

| | |
|---|---|
| **Shape** | An enum with **exactly four** values |
| **Values** | `PENDING` · `APPROVED` · `REJECTED` · `CANCELLED` |
| **Source** | SRS §3.3 · D-P1-08 · `components.md` C-12 |
| **Constraint** | No fifth value. Always the current and final state |

### 1.8 `Actor`

| | |
|---|---|
| **Shape** | `{ id: UserId, role: Role }` |
| **Source** | `component-methods.md` §1.1 |
| **`role`** | One of `EMPLOYEE`, `MANAGER`, `HR_OFFICER`, read from the account record only (D-P1-18) |
| **Used by** | `RequestLifecycle.assertDecidableBy(actor, request)` |

**Convention 7.** Every method that touches a request or a balance receives the acting user **explicitly**. There is no ambient "current user" — that is what makes the ownership test auditable (`component-methods.md` convention 7).

### 1.9 `LeaveRequest` — as this unit receives it

| | |
|---|---|
| **Shape** | The request, at least `{ employeeId: UserId, status: LeaveRequestStatus, decidedById: UserId \| null, decidedAt: Instant \| null, managerComment: string \| null }` |
| **Source** | `component-methods.md` §13 · SRS §3.3 |
| **Used by** | `assertDecidableBy` and `assertDecidedFields` |

**This unit declares no request entity.** The request row belongs to U-1's persistence and the wire shape belongs to the units that own the endpoints. U-2 receives only the fields its rules read.

---

## 2. The typed errors this unit raises

| Error | Status | Raised by | Reason code |
|-------|--------|-----------|-------------|
| `ValidationError` | **422** | `count` | the end date precedes the start date — names `end_date` |
| `ConflictError` | **409** | `assertSufficient` | `INSUFFICIENT_BALANCE` |
| `ConflictError` | **409** | `assertNoOverlap` | `OVERLAP` |
| `ConflictError` | **409** | `assertPending` | the request is already decided or cancelled |
| `ConflictError` | **409** | `assertCancellable` | the request is not pending |
| `ConflictError` | **409** | `assertDecidableBy` | the actor is the request's own employee |
| `DomainError` | *(none chosen)* | `assertDecidedFields` | a data-integrity breach — no caller can fix it by changing their request |

**No domain rule ever chooses a status code.** The rule raises; the boundary and C-15 map (`component-methods.md` conventions 2, 3 · §1.2).

**The 409 is shared by three distinct reasons** — `ALREADY_DECIDED`, `OVERLAP`, `INSUFFICIENT_BALANCE` — and the reason code distinguishes them in the payload (`component-methods.md` §1.2 note).

### 2.1 `DomainError`

| | |
|---|---|
| **Shape** | A typed error carrying a **reason code** and an optional **field** |
| **Source** | `component-methods.md` §1.1 |
| **Rule** | The boundary maps the reason code to a status code; **the reason code is never a status code** |

---

## 3. The signatures this unit publishes

Read from `component-methods.md` §10–§13.

### 3.1 C-9 — Working-Day Engine

| Signature | Output | Raises |
|-----------|--------|--------|
| `count(start: WorkingDate, end: WorkingDate): number` | The working days in the inclusive range | `ValidationError` |
| `splitByYear(start: WorkingDate, end: WorkingDate): YearSplit[]` | One entry per touched year, ascending | *(none beyond `count`'s)* |

### 3.2 C-10 — Balance Engine

| Signature | Output | Raises |
|-----------|--------|--------|
| `remaining(openingDays: number, usedDays: number): number` | `openingDays − usedDays` | *(never)* |
| `assertSufficient(splits: YearSplit[], balances: BalanceSnapshot[]): void` | Nothing | `ConflictError` |
| `project(splits: YearSplit[], balances: BalanceSnapshot[]): BalanceProjection[]` | One entry per affected year | *(never)* |

### 3.3 C-11 — Overlap Engine

| Signature | Output | Raises |
|-----------|--------|--------|
| `assertNoOverlap(candidate: DateRange, existing: DateRange[]): void` | Nothing | `ConflictError` |

**The engine has no status awareness.** It takes the candidate list it is given. Which statuses the **service** passes is a service-layer decision this unit does not make — see §5.

### 3.4 C-12 — Request Lifecycle

| Signature | Output | Raises |
|-----------|--------|--------|
| `assertPending(request: LeaveRequestStatus): void` | Nothing | `ConflictError` |
| `assertCancellable(request: LeaveRequestStatus): void` | Nothing | `ConflictError` |
| `assertDecidableBy(actor: Actor, request: LeaveRequest): void` | Nothing | `ConflictError` |
| `assertDecidedFields(status: LeaveRequestStatus, decidedById: UserId \| null, decidedAt: Instant \| null): void` | Nothing | `DomainError` |

---

## 4. The purity contract

| Contract | Statement |
|----------|-----------|
| **No framework import** | No file under `domain/` imports the framework (D-1 · constraint 2) |
| **No database import** | No file under `domain/` imports the database (D-1 · constraint 2) |
| **No repository import** | No file under `domain/` imports a repository (D-1 · constraint 2) |
| **No transaction** | A rule opens nothing and commits nothing |
| **No status code** | No rule chooses a status code; it raises a typed domain error |
| **No ambient state** | A rule holds nothing between calls |
| **No network** | QA-090 and QA-150 run with no database and no network |

**The five files this unit owns**, all named by `components.md`:

```
domain/working-days.ts      C-9  count
domain/year-split.ts        C-9  splitByYear
domain/balance-rules.ts     C-10 remaining, assertSufficient, project
domain/overlap-rules.ts     C-11 assertNoOverlap
domain/lifecycle-rules.ts   C-12 the four lifecycle assertions
```

**These are the only file paths fixed by an approved document.** `unit-of-work.md` §5.3 fixes these five plus `domain/letter-rules.ts` (U-7) and the two guard files (U-3). **No other path in the nine units is fixed.**

---

## 5. What this document does not decide

| Not decided | Why |
|-------------|-----|
| **Which statuses block an overlap** | No approved source states it. `OverlapEngine` takes the candidate list it is given, so the answer changes one service-layer filter and no domain rule. **Reported for the user's decision** |
| The holiday calendar | Not modelled (SRS §3.7 · PRD §9.1) |
| Half days, hours or fractional leave | Out of scope (PRD §9.1) |
| Minimum or maximum request duration | D-P1-13 records that none is specified |
| The test-runner choice | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `domain-entities.md` for U-2.**
