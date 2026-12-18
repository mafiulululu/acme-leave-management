# Business Logic Summary — U-2 Pure Domain Rules

**Unit:** `u-2-pure-domain-rules`
**Stage:** Construction — Code Generation, **Part 2 (Generation)**, Step 4
**Date:** 2026-12-17
**Plan step:** §3.1 **Step 4 — Business Logic Summary**
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/code-generation.md` Step 11 — documentation is **markdown only**, under `aidlc-docs/construction/{unit-name}/code/`

---

## 1. What Step 2 generated

Step 2's scope is the **behavioural half** of the system — the inverse of U-1. U-2 owns **C-9** Working-Day Engine, **C-10** Balance Engine, **C-11** Overlap Engine and **C-12** Request Lifecycle, and generates **six files** under `api/src/domain/`: the five whose names `components.md` fixes, plus the shared value-types module the plan places at §2.3.

| File | What it carries | Traces to |
|---|---|---|
| `api/src/domain/value-types.ts` | The nine published value types plus `UserId` and `Instant` — `WorkingDate`, `LeaveYear`, `UserId`, `Instant`, `Actor`, `Role`, `LeaveRequestStatus`, `DateRange`, `YearSplit`, `BalanceSnapshot`, `BalanceProjection`, `LeaveRequest`. **It imports nothing.** | `domain-entities.md` §1, §1.1–§1.9 · `component-methods.md` §1.1, §10–§13 |
| `api/src/domain/working-days.ts` | C-9 `count`, plus `toUtcDayNumber` and `isoDateOf` — the day arithmetic, in one place (NFR-19) | `business-logic-model.md` §2.1 · `components.md` C-9 · `component-methods.md` §10 |
| `api/src/domain/year-split.ts` | C-9 `splitByYear` | `business-logic-model.md` §2.2 · `components.md` C-9 · `component-methods.md` §10 |
| `api/src/domain/balance-rules.ts` | C-10 `remaining`, `assertSufficient`, `project` | `business-logic-model.md` §3.1–§3.3 · `components.md` C-10 · `component-methods.md` §11 |
| `api/src/domain/overlap-rules.ts` | C-11 `overlaps` and `assertNoOverlap` | `business-logic-model.md` §4.1 · `components.md` C-11 · `component-methods.md` §12 |
| `api/src/domain/lifecycle-rules.ts` | C-12 `LEAVE_REQUEST_STATUSES`, `DecidedFieldsInconsistentError`, `assertPending`, `assertCancellable`, `assertDecidableBy`, `assertDecidedFields` | `business-logic-model.md` §5 · `components.md` C-12 · `component-methods.md` §13 · SRS §3.3 |

**Six files. No seventh.** No service, no controller, no entity, no repository, no DTO, no migration. `nfr-design/logical-components.md` §1 records the unit as *"five files under `domain/`"*, and the sixth is the value-types module the plan placed at §2.3 with the plan's own approval.

### 1.1 The ten signatures, unchanged

`component-methods.md` §10–§13 states ten signatures. **No signature was added, removed, renamed or re-parameterised.**

| Component | Signature | Raises |
|---|---|---|
| **C-9** | `count(start: WorkingDate, end: WorkingDate): number` | `ValidationError` — names `end_date` |
| **C-9** | `splitByYear(start: WorkingDate, end: WorkingDate): YearSplit[]` | *(none beyond `count`'s)* |
| **C-10** | `remaining(openingDays: number, usedDays: number): number` | *(never)* |
| **C-10** | `assertSufficient(splits: YearSplit[], balances: BalanceSnapshot[]): void` | `ConflictError` — `INSUFFICIENT_BALANCE`, **no `field`** |
| **C-10** | `project(splits: YearSplit[], balances: BalanceSnapshot[]): BalanceProjection[]` | *(never)* |
| **C-11** | `assertNoOverlap(candidate: DateRange, existing: DateRange[]): void` | `ConflictError` — `OVERLAP`, **no `field`** |
| **C-12** | `assertPending(request: LeaveRequestStatus): void` | `ConflictError` — `ALREADY_DECIDED` |
| **C-12** | `assertCancellable(request: LeaveRequestStatus): void` | `ConflictError` — `ALREADY_DECIDED` |
| **C-12** | `assertDecidableBy(actor: Actor, request: LeaveRequest): void` | `ConflictError` — default `CONFLICT` (plan §6.3) |
| **C-12** | `assertDecidedFields(status: LeaveRequestStatus, decidedById: UserId \| null, decidedAt: Instant \| null): void` | `DecidedFieldsInconsistentError extends DomainError` (plan §6.2) |

**`overlaps` is the helper `business-logic-model.md` §4.1 states the overlap test as** — `a.start ≤ b.end && b.start ≤ a.end`. It is exported so P-5 can assert symmetry on the test itself, and `assertNoOverlap` is the approved signature that raises on the first overlap. **The export adds no component and no approved signature**; it names the predicate the approved model already states.

### 1.2 The purity contract, as generated

`component-dependency.md` §11 constraints 2, 3, 7 and 10, and D-1's rule 3:

| Constraint | How the generated code honours it |
|---|---|
| **2** — no file under `domain/` may import the framework, the database or a repository | **No `domain/` file imports any of the three.** `value-types.ts` imports nothing at all. The one import the other five make is `../common/errors/domain-errors`, which itself imports nothing — **by file, not through the `common/errors` barrel**, because the barrel re-exports `global-exception.filter.ts`, which imports `@nestjs/common` |
| **3** — `domain/` never depends on `persistence/` | **No `domain/` file imports anything under `persistence/`.** Not `shared-types.ts`, not `enums.ts`, not an entity, not a repository |
| **7** — `domain/` unit tests run with no database and no network | The seven suites import only `domain/`, `common/errors/` and `fast-check`. **No test opens a connection or a socket** |
| **10** — the three transaction boundaries are the only places a transaction may open | **U-2 opens no transaction.** `business-logic-model.md` §1.1: *"A rule is pure. It opens nothing and commits nothing"* |

**No rule holds state between calls, reads a clock, emits a log line or touches the network.** No rule chooses a status code — `component-methods.md` conventions 2 and 3.

## 2. The decisions the generated code encodes

### 2.1 The one import, and its consequence

`domain/` imports **exactly one module outside itself** — `api/src/common/errors/domain-errors.ts` — and nothing else. This is plan §6.1's position, approved with the plan.

**The consequence, which the code states rather than buries.** Because `domain/` may not read `persistence/shared-types.ts` or `persistence/enums.ts`, **U-2 declares its own value types**, which is exactly what `domain-entities.md` §1 says this unit does. **`LeaveRequestStatus` and `Role` are string-literal unions, not TypeScript `enum`s.** Enums are nominal, so a U-2 enum would make U-1's `LeaveRequest` entity unassignable to U-2's signatures and force a cast at every call site in U-4 and U-5. A literal union admits exactly the same values and accepts U-1's enum members without a cast. **This was verified against the project's own TypeScript compiler before the plan was written** and is recorded in the module header.

`UserId` and `Instant` are declared here for the same reason — the approved signatures name them (`Actor { id: UserId, role: Role }`, `assertDecidedFields(status, decidedById: UserId | null, decidedAt: Instant | null)`), and `domain/` cannot reach U-1's `persistence/shared-types.ts` to borrow them.

### 2.2 INV-1 is true by construction, not by coincidence

`splitByYear` counts each year's portion **by calling `count`**, exactly as `business-logic-model.md` §2.2 states. The portions are disjoint and cover the range, so **the rows sum to `count(start, end)` for every input** — INV-1 holds structurally rather than by a second implementation that happens to agree.

Two consequences the code carries deliberately:

- **A touched year whose entire portion falls on the weekend emits a row with `workingDays = 0`.** The row must exist — boundary condition 3 and `domain-entities.md` §1.4 require it — so the loop emits one row per touched year regardless of the count.
- **The refusal is `count`'s own.** An inverted range that crosses a year boundary emits no portion, so the raising `count` call would never run; `splitByYear` delegates to `count(start, end)` in that case so it raises **exactly what `count` raises, for every input**.

**No complexity bound and no cache is introduced.** No approved source states one. P-2's stability is a **property** of a pure function, not a cache.

### 2.3 The subtraction exists in exactly one place

`remaining(openingDays, usedDays)` is `openingDays − usedDays`, and `project`'s `projected = current − workingDays` is the same subtraction in the same module. **No service and no browser computes it** — INV-3. `assertSufficient` and `project` both read a year's remaining days from a `Map` built once over the snapshots, so a split whose year has no snapshot reads as `0` — the position plan §6.5 takes, in both functions.

### 2.4 The four lifecycle assertions, and the one the signature cannot reach

`assertDecidedFields` takes the **approved three parameters and no `managerComment`**, exactly as `component-methods.md` §13 states. It implements the iff rule of `business-logic-model.md` §5.4 steps 1 and 2 — `PENDING` with both fields null, every other status with both set.

**`business-logic-model.md` §5.4 step 3 — the rejection-comment rule — is not reachable through this function**, because a three-parameter function cannot read a fourth field. **No fourth parameter was added**; adding one would deviate from a Gate H artefact. **INV-6's second home is `component-methods.md` §7's `reject`**, which raises `ValidationError` (422) when the comment is missing — U-5's surface. **Whether C-12 should also carry it, and with what parameter, is carried forward undecided** (plan §6.2, §8).

`DomainError` is **abstract** in U-1's generated code, with an abstract `code` and a protected constructor, so it cannot be instantiated. Raising "a `DomainError`" therefore required a concrete subclass, and **no approved source names one**. `lifecycle-rules.ts` declares `DecidedFieldsInconsistentError extends DomainError` carrying reason code `DECIDED_FIELDS_INCONSISTENT`, with a public constructor because the base class's is protected. **No status code is chosen**: `statusForTypedError` returns `undefined` for it, so C-15 falls through to its existing fail-closed generic failure. **Open Item 27 item 2 remains open.** The subclass's name and reason-code string are values no approved source fixes.

### 2.5 The self-approval refusal is a 409, not a 403

`assertDecidableBy(actor, request)` raises `ConflictError` when `actor.id === request.employeeId` — the actor has the role to decide requests but may not decide **this** one. **No approved source fixes a reason code for this refusal**, so it uses U-1's constructor default, `CONFLICT` (plan §6.3). **No new reason-code string was invented.** The three named codes — `ALREADY_DECIDED`, `OVERLAP`, `INSUFFICIENT_BALANCE` — remain distinguishable because they pass explicit codes.

The rule compares **ids only**, so the role does not affect the outcome, and it is **status-independent** — it refuses in all four statuses. The actor is a parameter, so there is no ambient "current user" anywhere (`component-methods.md` convention 7).

### 2.6 The overlap engine has no status awareness at all

`assertNoOverlap(candidate, existing)` takes the candidate list it is given, with **no status parameter and no status filter**. A cancelled range passed in `existing` blocks exactly as a pending one does. **Which statuses the service passes is Open Item 27 item 7 and is not decided here** — the answer changes one service-layer filter in U-4 and no domain rule (plan §6.4).

Excluding the request being decided from `existing` is likewise **the service's** responsibility, not the engine's — `components.md` C-11 responsibility 2. The generated code's own tests assert that a request left in its own list overlaps itself, which is what makes the service's exclusion necessary.

### 2.7 The two missing-`BalanceSnapshot` behaviours

| Edge | Why it is open | What was generated |
|---|---|---|
| `assertSufficient` when a split's year has no snapshot | `business-logic-model.md` §3.2 says *"find the balance snapshot for that year and compare"* — it does not say what happens when there is none | Treat a missing snapshot as **insufficient** → `ConflictError` `INSUFFICIENT_BALANCE`. A year with no balance row has no remaining days, so it cannot cover a positive split. **The request is never granted on an unknown balance.** |
| `project` when a split's year has no snapshot | `project` **never refuses** by design (§3.3), so it cannot raise, and it must emit *"one entry per affected year"* | Emit one entry per **split** year, reading `current` from the matching snapshot and treating an absent snapshot as **`0`**, so `projected = −workingDays`. **Negative is the approved behaviour** — `domain-entities.md` §1.6: *"`projected` may be negative on purpose"* |

**Neither invents a rule; each is the reading that keeps every approved statement true.** Both are flagged because no approved source states either (plan §6.5).

### 2.8 What the generated code deliberately does not do

| Not done | Why |
|---|---|
| **No holiday calendar is consulted** | None is modelled — SRS §3.7 · PRD §9.1 · boundary condition 15 |
| **No maximum duration is imposed on `count`** | **D-P1-13** records that none is specified. The example suite separately asserts that a four-year range is accepted |
| **No half days, hours or fractional leave** | Out of scope (PRD §9.1) |
| **No complexity bound and no cache for the year-split** | No approved source states one |
| **No status filter in the overlap engine** | Open Item 27 item 7 — §2.6 |
| **No status code chosen for `DomainError`** | Open Item 27 item 2 — §2.4 |
| **No performance target** | **D-P1-23** records that none is defined |
| **No availability, RTO or RPO target** | **D-P1-26** records that none is defined |
| **No entity, column, constraint, index or migration** | `domain-entities.md` §1: *"This unit publishes pure value types only — it declares no entity, no row and no wire shape."* U-1's Step 14 remains HELD and U-2 touches nothing |

**`Date.UTC` is avoided** in `toUtcDayNumber`; the code uses `setUTCFullYear` because `Date.UTC` maps years below 100 onto 1900–1999, which would corrupt a `leave_year` of `1…9999` (SRS §3.4).

## 3. What Step 3 tested — 143 example-based assertions across six suites

Step 3 generated `api/tests/domain/*.spec.ts`, covering the **15 boundary conditions** of `unit-of-work.md` §6.3.2 as `business-rules.md` §1 states them. **Every test runs with no database and no network** — boundary condition 14, NFR-15, mentor Test rule 2.

| Suite | Assertions | What it covers |
|---|---|---|
| `working-days.spec.ts` | **27** | Boundary conditions 1, 2 and 15; the inclusive range; `end < start` raising `ValidationError` naming `end_date`; no maximum duration (D-P1-13); the SRS §6.2 four-year table (2028 / 2027 / 2026 / 2030 → total 5 each); an independent enumerate-the-days oracle |
| `year-split.spec.ts` | **22** | The SRS §6.2 table asserted literally, year fixed; boundary condition 3 (the rows sum to `count`); one row per touched year, ascending and distinct; the zero-working-day year (31 Dec 2027 Fri → 2 Jan 2028 gives `[{2027, 0}, {2028, 1}]`); the refusal is `count`'s own; no cache — a second call returns an equal but distinct array |
| `balance-rules.spec.ts` | **23** | `remaining`; boundary condition 5 (per-year sufficiency, **no partial approval**, the first short year named, a missing snapshot treated as insufficient); boundary condition 6 (`project` never refuses, negative is the point, `current = 0` for a missing snapshot); the two engines agreeing |
| `overlap-rules.spec.ts` | **27** | The overlap test; boundary condition 7 (inclusive at the boundary, both directions); the refusal (`OVERLAP`, no `field`, the first overlap in the list); boundary conditions 8 and 9; the engine's status-unawareness; symmetry; stability |
| `lifecycle-rules.spec.ts` | **37** | Boundary condition 10 (exactly four statuses, no fifth); `assertPending` and `assertCancellable`; `assertDecidableBy` (INV-5, 409 not 403, the default `CONFLICT` code, ids-only comparison, status-independence, the explicit actor); `assertDecidedFields` (the full iff table, `DomainError` and not `ConflictError`, `statusForTypedError` returning `undefined`, and an exhaustive 16-combination sweep asserting exactly 4 accepted); boundary condition 12 (arity is 3) |
| `checkpoints.spec.ts` | **7** | The two approved checkpoints under their approved names — §3.1 |

**These are U-2's own unit tests, additional to the 261 approved checkpoints**, per `unit-of-work.md` §5.4. **No checkpoint was created, renumbered or redefined.**

### 3.1 The two approved checkpoints

`unit-of-work.md` §6.2 places all 261 approved checkpoints: **2 domain-rule checkpoints in U-2** — the register's only two `*(model)*` rows. **Their definitions, numbers, `Proves` columns and surfaces are unchanged.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|---|---|---|---|---|
| **QA-090** | E-03-S8 AC-1 | `qa_e03_s8_exactly_four_statuses` | SR-08 · BR-12 · D-P1-08 | *(model)* |
| **QA-150** | E-04-S10 AC-4 | `qa_e04_s10_decider_never_equals_owner` | INV-5, INV-5a · REL-4 | *(model)* |

**QA-150's story is E-04-S10, which is assigned to U-5**; §6.2 places the *checkpoint* with its owning domain-rule unit, so U-2 generates the model-level test and U-5 generates the endpoint. **U-2 generates no other approved checkpoint test.**

### 3.2 Every hard-coded date was verified before it was asserted

The working-day rule excludes Friday and Saturday, so a date's weekday decides the expected count. Every date the suites hard-code was checked with `node` before the assertion was written — which is how a first draft's `count('2026-12-25', '2026-12-25') === 1` was caught: **2026-12-25 is a Friday, so the count is 0.** The suite uses 2026-12-24 (Thursday) and 2026-03-17 (Tuesday), both count 1. The four-year range 2026-01-01 → 2029-12-31 gives **1043 working days over 1461 calendar days**.

## 4. What Step 17 generated — 13 property tests, seven properties

`api/tests/domain/properties.spec.ts` and `api/tests/domain/generators.ts`, under `property-based-testing.md` §Enforcement Integration and `testable-properties-register.md` §7. **The framework is `fast-check`**, selected at `tech-stack-decisions.md` §3.1 (PBT-09) and **already declared in `api/package.json` by U-1 under D-CG-02 — no dependency change was made by U-2.**

| ID | Component | Property | Category | What the suite asserts |
|---|---|---|---|---|
| **P-1** | C-9 | The year-split rows sum to the request's `working_days` | **Invariant** | `sum(splitByYear(s,e).workingDays) === count(s,e)` — **INV-1**. A second property asserts that a touched year always emits a row, that the rows are ascending and distinct, and that every `workingDays ≥ 0` |
| **P-2** | C-9 | The year-split is stable across repeated computation | **Idempotence** | `splitByYear(s,e)` deep-equals `splitByYear(s,e)` for the same input |
| **P-3** | C-10 | The balance never goes negative after a valid transaction | **Invariant** | The **rule-level** form: whenever `assertSufficient` passes, every `project` entry has `projected ≥ 0`. Two further properties assert that a year with no snapshot is never sufficient for a positive split, and that `project` never refuses and reports `projected = current − workingDays` |
| **P-4** | C-9 | The working-day count stays within the inclusive range | **Invariant** | `0 ≤ count(s,e) ≤ calendarDays(s,e)`, and the count is an integer |
| **P-5** | C-11 | Overlap detection is symmetric | **Commutativity** | `overlaps(a,b) === overlaps(b,a)`, and the same symmetry through `assertNoOverlap` |
| **P-8** | C-11 | The overlap test's result is stable across repeated evaluation | **Idempotence** | `assertNoOverlap(c, existing)` raises or returns identically on a second call, and evaluates without mutating the candidate or the list |
| **P-10** | C-9 | The working-day count matches an enumerate-the-days oracle | **Oracle** | An independent oracle walks a `Date` cursor and collects dates rather than counting them, sharing no code with `count` |

**No property here belongs to another unit.** P-6 is U-3's, P-7 is U-7's, P-9 is U-5's — **this unit plans and generates no other unit's test.**

**C-12 carries no property**, per Register §4 (corrected 2026-12-17 at Register §2.3): each of its four methods compares against a fixed set with no arithmetic, no ordering and no inverse to pair, so each is an example-based assertion per row — which is what §3's suites are. **C-9 holds P-1, P-2, P-4 and P-10; C-10 holds P-3; C-11 holds P-5 and P-8.**

### 4.1 The generators — PBT-07

`api/tests/domain/generators.ts` is **not** a `*.spec.ts`, so the existing Jest `testRegex` (`tests/.*\.spec\.ts$`) does not collect it as a suite. It is the **central, reusable** place PBT-07 requires.

| Generator | The constraint it respects | Edge cases included |
|---|---|---|
| `dateRangeArbitrary` / `dateRangePairArbitrary` | `end ≥ start`, inclusive of both ends. **No maximum duration is imposed** — D-P1-13 records that none is specified; the 800-day cap is a **test-runtime** bound, not a domain rule | a single-day range (span 0); a range whose end equals its start |
| `yearSplitArbitrary` | The rows sum to the total; a touched year emits a row. Built **by calling `splitByYear` itself**, so **INV-1 holds by construction** | a zero-working-day row whenever a touched year's whole portion falls on the weekend; a single-row array when the range does not cross a year end |
| `balanceSnapshotArbitrary` / `balancesFor` / `partialBalancesFor` | `remainingDays ≥ 0` | `0` — the exhausted balance `assertSufficient` exists for; a year omitted entirely, the edge §2.7 covers |
| `leaveRequestStatusArbitrary` | **Exactly the four**, and no fifth (SRS §3.3 · D-P1-08) | — |
| `actorArbitrary` | `{ id, role }` with the role one of the three authorised roles (D-P1-18 · SRS §3.1) | — |

Plus `freeYearSplitArbitrary` (built **independently of the rule**), `leaveRequestArbitrary`, `selfDecidedRequestArbitrary`, `workingDateArbitrary`, `userIdArbitrary`, `roleArbitrary`, `leaveYearValueArbitrary`, and the two oracles `oracleWorkingDays` and `oracleCalendarDays`.

**No property uses `fc.integer()` alone for a domain-typed parameter** — PBT-07's verification criterion. The two properties that need a splits-and-balances **pair** use `splitsWithBalancesArbitrary` and `splitsWithPartialBalancesArbitrary`, which express the dependency with `fc.chain` because `fc.property` takes arbitraries, not functions of arbitraries.

### 4.2 PBT-08, PBT-09 and PBT-10

**PBT-08** — shrinking is `fast-check`'s default and **stays enabled**; nothing in the suites overrides it. The seed is reported by `fast-check` on failure. Its CI clause binds at Build and Test.

**PBT-09** — discharged by U-1: `fast-check` was already declared under D-CG-02. **U-2 made no dependency change.**

**PBT-10** — honoured by construction. Property tests **complement** the example-based tests and never replace them: every acceptance criterion still has a named example test in the six `*.spec.ts` files, and every property names the example-based test that pins the same behaviour. A PBT-discovered failure is added as a permanent example-based regression test.

### 4.3 The one failure the property suite found, and what it was

`fast-check` shrank a counterexample to `[{"splits":[{"year":2000,"workingDays":2}],"balances":[{"year":2000,"remainingDays":0}]}]` — seed `484457907`, path `"1:0:1:0:0:2"`, shrunk 5 times.

**`assertSufficient` was behaving correctly.** The counterexample's year *is* covered, but with `remainingDays: 0` against `workingDays: 2`, so the refusal is right. **The defect was in the test's own predicate**: it computed only *"a year with no snapshot and a positive split"*, and its `else` branch asserted `not.toThrow()` for a year that was covered but **short**. The property now states the whole rule — a split is refused exactly when its year's remaining days, or `0` when there is no snapshot, are fewer than its working days. **No implementation file was changed to make the test pass.**

## 5. What remains open

| Open | Why |
|---|---|
| **Which statuses block an overlap** | **Open Item 27 item 7** — no approved source enumerates them. **The user's call.** The generated engine has no status awareness; the answer lands in U-4's service |
| **`DomainError`'s status mapping** | **Open Item 27 item 2** — `component-methods.md` §1.2's typed-error table does not list it. `statusForTypedError` returns `undefined` for `DecidedFieldsInconsistentError`, so C-15 falls through to its fail-closed generic failure |
| **Whether C-12 carries the rejection-comment rule, and with what parameter** | The approved three-parameter signature cannot reach `business-logic-model.md` §5.4 step 3. INV-6's second home is `component-methods.md` §7's `reject` (422) — U-5's surface |
| **The self-approval reason code** | No approved source fixes one; the constructor default `CONFLICT` is used (plan §6.3) |
| **The subclass that makes `DomainError` raisable, and its reason code** | `DomainError` is abstract; no approved source names a concrete subclass. `DecidedFieldsInconsistentError` / `DECIDED_FIELDS_INCONSISTENT` are this unit's values, not approved ones |
| **The behaviour when a split's year has no `BalanceSnapshot`** | No approved source covers it, in `assertSufficient` or in `project`. §2.7 |
| **Whether `domain/` may import `common/errors/`** | Plan §6.1 proposes it and the user approved the position; D-1's *"depends on nothing"* is the reading under which it remains arguable |
| **The holiday calendar** | Not modelled — SRS §3.7 · PRD §9.1 · boundary condition 15 |
| **Half days, hours or fractional leave** | Out of scope (PRD §9.1) |
| **Minimum or maximum request duration** | **D-P1-13** records that none is specified. No input ceiling is imposed on `count` |
| **A complexity bound or a cache for the year-split** | No approved source states one. The stability is a **property** (P-2), not a cache |
| **Any performance target** | **D-P1-23** records that none is defined |
| **Any availability, RTO or RPO target** | **D-P1-26** records that none is defined |
| **The transaction isolation level, connection-pool size, index strategy** | No approved value; none is U-2's surface |
| **The hashing algorithm, CORS origin, health-endpoint path** | Not U-2's surface; no approved value |
| **The dependency vulnerability scanner and SBOM tool** | SECURITY-10 requires them; no approved source names either |
| **Production readiness** | **D-P1-25** — completion is an acceptance state, not an operational state |
| **Migration authorship and application** | **Open Item 31 item 5** — U-1's Step 14 remains HELD under the user's own instruction. **U-2 owns no data model and touches nothing** |
| **The seed's creation and application** | Under the user's control — `business-logic-model.md` §7 |
| **Coverage for `POST /api/auth/logout`** | **Open Item 25** — unchanged. This unit created no story, criterion or checkpoint |
| **The seed-credentials question** | **Open Item 31 item 1** — untouched |
| **The §18 accessor count (21 vs 24)** | U-1's, and the user's decision. U-2 has no accessor |
| **Entry 86's timestamp** | **Open Item 35** — the user's decision |

## 6. Validation

| Check | Result |
|---|---|
| **U-2's own suites** — `npx jest tests/domain` | **7 suites, 156 tests, all passing** |
| **The whole project** — `npx jest` | **10 suites, 255 tests, all passing** — U-1's 99 assertions across three suites, unchanged, plus U-2's 156 |
| **Lint** — `npx eslint "{src,tests}/**/*.ts"` | **exit 0** |
| **Type check** — `npx tsc --noEmit -p tsconfig.json` | **exit 0** |
| U-1 code modified | **0 files** |
| Approved artefacts modified | **0** |
| Migration created or applied | **None.** U-1's Step 14 remains HELD |
| Commit / push | **None** |

**The two `ERROR` lines the full run prints** come from U-1's `global-exception.filter.spec.ts`, which deliberately exercises the filter's logger against a bare string and a not-null violation. **That suite passes.**

## 7. What this step did not do

- **No API layer, no repository layer, no frontend, no deployment artefact.** Plan steps 5–14 and 16 are **NOT APPLICABLE** and are recorded as such — U-2 owns no boundary, no data model and no container.
- **No entity, no column, no constraint, no index.** `domain-entities.md` §1: *"This unit publishes pure value types only — it declares no entity, no row and no wire shape."*
- **No migration.** U-1's Step 14 remains HELD and U-2 does not touch that hold.
- **No dependency change.** `fast-check` was already declared by U-1 under D-CG-02.
- **No scaffold file touched.** No `package.json`, no `tsconfig`, no `nest-cli`, no `.eslintrc` was created or modified.
- **No OpenAPI document.** NFR-01's initial authorship is U-3's under D-UG-01.
- **No approved artefact was modified.**
