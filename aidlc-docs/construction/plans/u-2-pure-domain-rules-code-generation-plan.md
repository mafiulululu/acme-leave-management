# Code Generation Plan — U-2 Pure Domain Rules

**Stage:** Construction — Code Generation, **Part 1 (Planning)** and **Part 2 (Generation)**
**Date:** 2026-12-17
**Status:** **Part 1 Steps 1–9 COMPLETE. Part 2 Steps 10–16 COMPLETE. All 17 checkboxes are `[x]`. Step 14 — the completion message — is presented; Step 15 awaits the user's explicit approval; Step 16 is not yet executed.**
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/code-generation.md` Part 1, Steps 1–9, and Part 2, Steps 10–16
**Authorized by:** the user's request of 2026-12-17 — *"Proceed immediately with U-2 Code Generation. Complete the mandatory Code Generation Planning workflow for U-2 and present its Step 7 approval gate."* **Step 7 was closed by the user's explicit approval of 2026-12-17** (§12).
**Unit slug:** `u-2-pure-domain-rules` — identical to the slug the Functional Design, NFR Requirements, NFR Design and Infrastructure Design plans used. The workflow's `{unit-name}` placeholder is not fixed by any approved document; this slug is a **directory-placement choice only**.

> **This plan is the single source of truth for U-2's Code Generation.** Under `code-generation.md` Part 2's Generation Phase Rules, generation executes **only** what is written here, in this step order, with no deviation. **The user closed Step 7 on 2026-12-17, and Part 2 ran to the plan as written.** No migration file, no commit and no push exists.

---

## 1. Step 1 — Analyze Unit Context

### 1.1 The unit

| | |
|---|---|
| **Purpose** | The four genuinely pure rule modules — the single place the working-day and balance figures are computed, wherever they are displayed |
| **Owns** | **C-9** Working-Day Engine · **C-10** Balance Engine · **C-11** Overlap Engine · **C-12** Request Lifecycle |
| **Services** | *(none)* |
| **Transactions** | *(none)* — `component-dependency.md` §11 constraint 10 |
| **Depends on** | *(nothing — pure)* |
| **Wave** | **1** — `unit-of-work-dependency.md` §4.2. **"Can start once: Immediately — it depends on nothing."** §4.3 |
| **Gate F baseline** | **1 story · 5 acceptance criteria · 5 numbered checkpoints** — `unit-of-work-story-map.md` §2, U-2 |
| **Unit boundary conditions** | **15** — `unit-of-work.md` §6.3.2, restated as executable checks in `business-rules.md` §1 |
| **Logical components** | **None** — `nfr-design/logical-components.md` §1 records the absence with its reason |
| **Deployment contribution** | **None** — `deployment-architecture.md` line 145: *"The unit adds no container, no port, no volume, no network, no queue, no cache, no worker, no store, no probe, no sink and no configuration value."* |
| **PBT properties owned** | **Seven** — P-1, P-2, P-3, P-4, P-5, P-8, P-10 — all now in `testable-properties-register.md` **§3.1**. **P-8's owning component is C-11 Overlap Engine**, corrected by the user's instruction of 2026-12-17 and recorded at **Register §2.3** |

### 1.2 Step 1 sources read

`aidlc-docs/inception/application-design/unit-of-work.md` §3.2, §5.3, §5.4, §6.2, §6.3.2 · `unit-of-work-dependency.md` §4.2, §4.3 · `unit-of-work-story-map.md` §2 U-2 (E-03-S8 in full) and E-04-S10's QA-150 row · `components.md` C-9, C-10, C-11, C-12 · `component-methods.md` §1, §1.1, §1.2, §1.3, §10, §11, §12, §13 · `component-dependency.md` §1 (D-1), §2, §3, §8, §11 · `aidlc-docs/construction/u-2-pure-domain-rules/functional-design/` — `business-logic-model.md`, `business-rules.md`, `domain-entities.md` · `…/nfr-requirements/` — `nfr-requirements.md`, `tech-stack-decisions.md` · `…/nfr-design/` — `nfr-design-patterns.md`, `logical-components.md` · `…/infrastructure-design/` — `deployment-architecture.md` · `aidlc-docs/construction/testable-properties-register.md` · `aidlc-docs/construction/pbt-reconciliation.md` · `aidlc-docs/inception/requirements/srs.md` §6 · `aidlc-docs/inception/user-stories/qa-checkpoints.md` · `aidlc-docs/aidlc-state.md` · `aidlc-docs/audit.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/code-generation.md`.

**U-1's generated foundations were read directly**, not through its summaries: `api/src/persistence/shared-types.ts`, `api/src/persistence/enums.ts`, `api/src/persistence/leave-request.entity.ts`, `api/src/common/errors/domain-errors.ts`, `api/src/common/errors/status-map.ts`, `api/package.json`, `api/tsconfig.json`, `api/.eslintrc.js`.

### 1.3 Step 1 — the four checks

| Check | Result |
|---|---|
| Read unit design artifacts from Unit Design Generation | **Done.** Functional Design (3 artefacts), NFR Requirements (2), NFR Design (2), Infrastructure Design (2) — all read in full |
| Read unit story map to understand assigned stories | **Done.** E-03-S8 obtained with all 5 criteria, all 5 checkpoints, their `Proves` columns and their surfaces |
| Identify unit dependencies and interfaces | **Done.** U-2 depends on nothing; six downstream units consume it — §4.2 |
| Validate unit is ready for code generation | **Ready.** Unit Design Generation and NFR Implementation are complete for U-2; all unit design artefacts are available; the unit is in wave 1 and unblocked — U-1 is complete and U-2 does not depend on it. **Five matters in §6 are recorded because the approved artefacts leave them open or contradict each other; the plan takes a stated position on each and puts them to the user at Step 7** |

### 1.4 Where the approved checkpoints run — U-2 executes two of them

`unit-of-work.md` §6.2 places all 261 approved checkpoints: **2 domain-rule checkpoints in U-2**, 6 browser-level in U-9, and the remaining 253 in U-9. The two U-2 rows are the register's only two `*(model)*` rows:

| Checkpoint | Criterion | Test name | Proves | Surface |
|---|---|---|---|---|
| **QA-090** | E-03-S8 AC-1 | `qa_e03_s8_exactly_four_statuses` | SR-08 · BR-12 · D-P1-08 | *(model)* |
| **QA-150** | E-04-S10 AC-4 | `qa_e04_s10_decider_never_equals_owner` | INV-5, INV-5a · REL-4 | *(model)* |

**Both run in U-2 with no database and no network** — `unit-of-work.md` §6.3.2 row 14. **QA-150's story is E-04-S10, which is assigned to U-5**; §6.2 places the *checkpoint* with its owning domain-rule unit, so U-2 generates the test and U-5 generates the endpoint. **U-2 generates no other approved checkpoint test.** Its remaining tests are its own, additional to the 261, per `unit-of-work.md` §5.4.

**This plan creates no checkpoint, renumbers none and redefines none.**

---

## 2. Step 2 — Code location

### 2.1 What is fixed, and by what

| Fixed by | What it fixes |
|---|---|
| `aidlc-docs/aidlc-state.md` line 6, 11, 20 | **Greenfield**; workspace root `C:/Users/BS01113/OneDrive - Brain Station 23/RMG-ERP/project-1-leave-management`; `Brownfield: false` |
| `code-generation.md` Critical Rules | **Application code: workspace root only (NEVER `aidlc-docs/`)** · Documentation: `aidlc-docs/` only · Build/config files: workspace root |
| **D-P1-01** | The folder layout — `api/`, `web/`, `e2e/` at the workspace root |
| **D-CG-03** | **`api/src/` and `api/tests/`** — the user's decision of 2026-12-17, which set the convention for U-2 … U-9 |
| `component-dependency.md` §2 | The layer model inside `api/` — `domain/`, `persistence/`, `common/` |
| `components.md` C-9, C-10, C-11, C-12 | **The five file names** — `working-days.ts`, `year-split.ts`, `balance-rules.ts`, `overlap-rules.ts`, `lifecycle-rules.ts` |
| `unit-of-work.md` §5.3 | U-2's five files are **Fixed**: *"Fixed — `components.md` C-9, C-10, C-11 and C-12 name all five files"* |
| `unit-of-work.md` §5.4 | U-2's own unit tests live **"beside U-2's code, in `api/` — with no database and no network"** |
| `code-generation.md` Step 11 | Documentation goes to `aidlc-docs/construction/{unit-name}/code/` — **markdown only** |

**Brownfield steps do not apply.** `aidlc-state.md` line 20 records `Brownfield: false` and line 53 records *"Reverse Engineering — not applicable, brownfield is `false`"*.

### 2.2 The exact paths this plan proposes

| # | Path | What goes there | Status |
|---|---|---|---|
| 1 | `api/src/domain/working-days.ts` | C-9 `count` | **Fixed** — `components.md` C-9 + D-CG-03 |
| 2 | `api/src/domain/year-split.ts` | C-9 `splitByYear` | **Fixed** — `components.md` C-9 + D-CG-03 |
| 3 | `api/src/domain/balance-rules.ts` | C-10 `remaining`, `assertSufficient`, `project` | **Fixed** — `components.md` C-10 + D-CG-03 |
| 4 | `api/src/domain/overlap-rules.ts` | C-11 `assertNoOverlap` | **Fixed** — `components.md` C-11 + D-CG-03 |
| 5 | `api/src/domain/lifecycle-rules.ts` | C-12's four lifecycle assertions | **Fixed** — `components.md` C-12 + D-CG-03 |
| 6 | `api/src/domain/value-types.ts` | The value types this unit publishes | **This plan's placement choice** — §2.3, approved with the plan at Step 7 |
| 7 | `api/tests/domain/` | U-2's own unit tests, the two approved checkpoints and the PBT suites | The **`tests/` segment is fixed by D-CG-03**; the `domain/` sub-segment mirrors the source layer |
| 8 | `aidlc-docs/construction/u-2-pure-domain-rules/code/` | The Summary artefact — **markdown only** | Fixed by `code-generation.md` Step 11 |

**No path under `aidlc-docs/` holds application code.** No path outside the workspace root's application folders holds application code. **No U-1 file is modified by any step of this plan**, except the workspace-root `README.md` at Step 15, which records what exists.

### 2.3 The one placement choice this plan makes — a shared value-types module

`domain-entities.md` §1 states that **this unit publishes** nine value types — `WorkingDate`, `LeaveYear`, `DateRange`, `YearSplit`, `BalanceSnapshot`, `BalanceProjection`, `LeaveRequestStatus`, `Actor` and the `LeaveRequest` shape it receives. **No approved document fixes a file for them.** `unit-of-work.md` §5.3 fixes the five rule files and says nothing further; `domain-entities.md` §4 states *"These are the only file paths fixed by an approved document."*

**NFR-19 requires "one shared piece instead of copies".** Declaring `YearSplit` separately in `year-split.ts`, `balance-rules.ts` and `overlap-rules.ts` would be three copies of one type. **This plan therefore places them in one module, `api/src/domain/value-types.ts`**, which imports nothing. It is a placement choice, exactly as `common/errors/` was for U-1, and it is approved with this plan at Step 7.

**The five fixed file names are unchanged and are not renamed.**

### 2.4 The layer discipline this plan must not break

```
  workspace root
  +----------------------------------------------------------------+
  |  api/                                                          |
  |  +----------------------------------------------------------+  |
  |  |  src/                                                    |  |
  |  |  +-----------------+  +----------------+  +------------+  |  |
  |  |  |  common/        |  |  domain/       |  |persistence/|  |  |
  |  |  |  errors/        |  |  <<< U-2       |  |            |  |  |
  |  |  |  (U-1, C-15)    |  |  six files     |  |  (U-1,     |  |  |
  |  |  |       ▲         |  |       │        |  |   C-14)    |  |  |
  |  |  |       │         |  |       │        |  |            |  |  |
  |  |  |       └─────────┼──┼───────┘        |  |            |  |  |
  |  |  |   typed errors  |  |  no other      |  |            |  |  |
  |  |  |   only          |  |  import        |  |            |  |  |
  |  |  +-----------------+  +----------------+  +------------+  |  |
  |  +----------------------------------------------------------+  |
  |  +----------------------------------------------------------+  |
  |  |  tests/   domain/   <<< U-2 — no database, no network     |  |
  |  +----------------------------------------------------------+  |
  +----------------------------------------------------------------+

  >>> U-2 generates only the boxes marked <<<  <<<
  >>> U-2 generates no persistence/ file, no common/ file, no web/ file, no e2e/ file
```

**`domain/` imports exactly one thing, and it is not `persistence/`.** `api/src/common/errors/domain-errors.ts` imports nothing at all — no framework, no database, no repository — so importing it leaves `domain/` free of every import constraint 2 names. **§6.1 records this position, its authority and the one reading under which it is arguable.**

| Constraint | Source | How this plan honours it |
|---|---|---|
| 1 | No `api/` module may import another module's repository | `component-dependency.md` §11 | U-2 generates no repository and imports none |
| 2 | No file under `domain/` may import the framework, the database or a repository | `component-dependency.md` §11 | **No `domain/` file imports any of the three.** `value-types.ts` imports nothing; `domain-errors.ts`, the single import, itself imports nothing |
| 3 | `domain/` never depends on `persistence/` | D-1 · `component-dependency.md` §8 rule 3 | **No `domain/` file imports anything under `persistence/`.** §6.1 |
| 7 | `domain/` unit tests run with no database and no network | `component-dependency.md` §11 | The tests import only `domain/` and `fast-check`. No test opens a connection or a socket |
| 8 | `e2e/` must not import `api/` internals | `component-dependency.md` §11 | U-2 generates no `e2e/` file |
| 9 | No fourth container | `component-dependency.md` §11 | U-2 adds no container |
| 10 | The three transaction boundaries are the only places a transaction may open | `component-dependency.md` §11 | **U-2 owns no transaction.** `business-logic-model.md` §1.1: *"A rule is pure. It opens nothing and commits nothing"* |
| 12 | No session table, token denylist or revocation store | `component-dependency.md` §11 | U-2 adds no entity and no store |

### 2.5 The Automation Friendly Code Rules — not applicable to U-2

`code-generation.md`'s Automation Friendly Code Rules govern **UI code** — `data-testid` on interactive elements, `{component}-{element-role}` naming, no dynamic IDs, stable values. **U-2 generates no UI code.** W-1 … W-5 are U-8's. **The rules are recorded as N/A at this unit and are not waived** — they bind at U-8's plan.

---

## 3. Step 2 — The detailed unit code generation plan

**Seventeen numbered steps — 17 checkboxes, all `[x]`.** Every step carries a checkbox. **Each is marked `[x]` as soon as it completes**, per `code-generation.md` Step 12. **Steps 5–13 and 16 are NOT APPLICABLE and are recorded as such, not skipped.** Step 14 is NOT APPLICABLE for a different reason — U-2 owns no data model. **§13 carries the progress record.**

### 3.1 The step list

- [x] **Step 1 — Project Structure Setup (greenfield). EXECUTED 2026-12-17.** `api/src/domain/` and `api/tests/domain/` created. **The project scaffold itself is U-1's and already exists** — U-1 ran the greenfield step once, at `code-generation.md`'s own instruction, because it is the first unit generated. **U-2 created only its own two directories and touched no scaffold file.** No `package.json`, no `tsconfig`, no `nest-cli`, no `.eslintrc` was created or modified. **Stories: none** — no story's acceptance criterion is satisfied by a directory.

- [x] **Step 2 — Business Logic Generation. EXECUTED 2026-12-17.** The **six** `domain/` files were generated — the five fixed by `components.md` plus `value-types.ts` (§2.3).

  **`value-types.ts`** declares the nine published value types of `domain-entities.md` §1, and nothing else. **It imports nothing.**

  **`working-days.ts`** — `count(start: WorkingDate, end: WorkingDate): number`. The algorithm is `business-logic-model.md` §2.1 verbatim: if `end < start` raise `ValidationError` naming `end_date`; walk the calendar dates from `start` to `end` **inclusive of both ends**; a date is a working day **iff** it is neither Friday nor Saturday; return the count. **No holiday calendar is consulted, because none is modelled** (SRS §3.7 · boundary condition 15). **No maximum duration is imposed** — D-P1-13 records that none is specified.

  **`year-split.ts`** — `splitByYear(start: WorkingDate, end: WorkingDate): YearSplit[]`. The algorithm is `business-logic-model.md` §2.2: determine every calendar year the range **touches**; count that year's portion **by calling `count`**; emit one row per touched year in ascending order. **Calling `count` per portion is what makes INV-1 true by construction rather than by coincidence** — the portions are disjoint and cover the range, so the rows sum to `count(start, end)` for every input. A touched year whose entire portion falls on the weekend emits a row with `workingDays = 0`. A range that does not cross the year end emits **exactly one** row (SRS §3.5). **No complexity bound and no cache is introduced** — no approved source states one.

  **`balance-rules.ts`** — `remaining(openingDays, usedDays): number` returns `openingDays − usedDays` and **never refuses**; `assertSufficient(splits, balances): void` walks the splits in ascending year order, compares each against that year's snapshot, and raises `ConflictError` with reason code **`INSUFFICIENT_BALANCE`** and **no `field`** on the first short year — the whole request is refused, with no partial approval; `project(splits, balances): BalanceProjection[]` returns one `{ year, current, projected }` entry per affected year where `projected = current − workingDays` and **may be negative**, and **never refuses**. **The subtraction exists in exactly one place** — no service and no browser computes it (INV-3).

  **`overlap-rules.ts`** — `assertNoOverlap(candidate: DateRange, existing: DateRange[]): void`. The algorithm is `business-logic-model.md` §4.1: two inclusive ranges overlap **iff** `a.start ≤ b.end` **and** `b.start ≤ a.end`; on the first overlap raise `ConflictError` with reason code **`OVERLAP`**. **The engine has no status awareness at all** — it takes the candidate list it is given. **Which statuses the service passes is Open Item 27 item 7 and is not decided here** (§6.4).

  **`lifecycle-rules.ts`** — the four assertions of `component-methods.md` §13. `assertPending(request)` and `assertCancellable(request)` both refuse any status other than `PENDING` with `ConflictError`. `assertDecidableBy(actor, request)` raises `ConflictError` when `actor.id = request.employeeId` — **a 409, not a 403**: the actor has the role to decide requests but may not decide **this** one. `assertDecidedFields(status, decidedById, decidedAt)` raises for every combination outside the iff — **`DomainError`, not `ConflictError`**, because no caller can fix a data-integrity breach by changing their request.

  **Every rule raises a typed domain error and never chooses a status code** — `component-methods.md` conventions 2 and 3. **No rule holds state between calls, opens a transaction, reads a clock, emits a log line or touches the network.**

  **Stories: E-03-S8** (AC-1, AC-5 — the four statuses and the current-and-final state).

- [x] **Step 3 — Business Logic Unit Testing. EXECUTED 2026-12-17.** U-2's own unit tests were generated under `api/tests/domain/` — **additional to the 261 approved checkpoints**, per `unit-of-work.md` §5.4. **The test runner is Jest — D-CG-05.** The six example-based suites cover the **15 boundary conditions** of `unit-of-work.md` §6.3.2 as `business-rules.md` §1 states them — **143 assertions, all passing**. **Every acceptance criterion and every edge case has at least one test named after it** — NFR-15, mentor Test rule 1. **Every test runs with no database and no network** — boundary condition 14, NFR-15, mentor Test rule 2.

  **The SRS §6.2 worked example is asserted literally**, with the year fixed as the SRS requires:

  | Range | Year | First year | Second year | Total |
  |---|---|---|---|---|
  | 28 Dec → 3 Jan | **2028** (28 Dec is Thursday) | **2** | **3** | **5** |
  | 28 Dec → 3 Jan | 2027 (Tuesday) | 3 | 2 | 5 |
  | 28 Dec → 3 Jan | 2026 (Monday) | 4 | 1 | 5 |
  | 28 Dec → 3 Jan | 2030 (Saturday) | 3 | 2 | 5 |

  **A zero-working-day year is asserted**, because boundary condition 3 and `domain-entities.md` §1.4 require the row to exist: **31 Dec 2027 (Friday) → 2 Jan 2028** touches 2027 and 2028, and 2027's entire portion is the weekend, so the 2027 row carries `workingDays = 0` while 2028 carries `1`.

  **The two approved checkpoints are generated here, in `api/tests/domain/checkpoints.spec.ts`, under their approved names** — `qa_e03_s8_exactly_four_statuses` and `qa_e04_s10_decider_never_equals_owner`. **Their definitions, numbers, `Proves` columns and surfaces are unchanged.** No other approved checkpoint is generated by U-2.

  **Stories: E-03-S8** (AC-1 … AC-5), and **E-04-S10 AC-4** through QA-150 only.

- [x] **Step 4 — Business Logic Summary. EXECUTED 2026-12-17.** `aidlc-docs/construction/u-2-pure-domain-rules/code/business-logic-summary.md` was written — **markdown only**, per `code-generation.md` Step 11. It records what was generated, which approved artefact each part traces to, and which values remain open parameters.

- [x] **Step 5 — API Layer Generation.** **NOT APPLICABLE — recorded 2026-12-17, not skipped.** U-2 owns no boundary, no controller and no service. C-9 … C-12 are domain rules; the HTTP boundary components are C-1 … C-8, owned by U-3 … U-7. `nfr-design/logical-components.md` §1: *"The unit is five files under `domain/`."* **No API-layer file was generated by U-2.**

- [x] **Step 6 — API Layer Unit Testing.** **NOT APPLICABLE — recorded 2026-12-17.** Same reason. **No API-layer test was generated by U-2.**

- [x] **Step 7 — API Layer Summary.** **NOT APPLICABLE — recorded 2026-12-17.** Same reason. **No API-layer summary was written by U-2.**

- [x] **Step 8 — Repository Layer Generation.** **NOT APPLICABLE — recorded 2026-12-17.** C-14 is U-1's and is complete. **D-1 forbids it structurally**: `domain/` never depends on `persistence/`, so U-2 can neither generate nor import a repository. **No repository file was generated by U-2.**

- [x] **Step 9 — Repository Layer Unit Testing.** **NOT APPLICABLE — recorded 2026-12-17.** Same reason. **No repository test was generated by U-2.**

- [x] **Step 10 — Repository Layer Summary.** **NOT APPLICABLE — recorded 2026-12-17.** Same reason.

- [x] **Step 11 — Frontend Components Generation.** **NOT APPLICABLE — recorded 2026-12-17.** U-2 owns no `web/` component. W-1 … W-5 are U-8's. **The user's Q10 answer fixes the working-day rule as backend-only**, so there is no shared package and no client-side count. **No `web/` file was generated by U-2.**

- [x] **Step 12 — Frontend Components Unit Testing.** **NOT APPLICABLE — recorded 2026-12-17.** Same reason.

- [x] **Step 13 — Frontend Components Summary.** **NOT APPLICABLE — recorded 2026-12-17.** Same reason. **The obligation is transferred, not discharged** — the Automation Friendly Code Rules bind at U-8's plan (§2.5).

- [x] **Step 14 — Database Migration Scripts.** **NOT APPLICABLE — recorded 2026-12-17, and distinct from U-1's held step.** The workflow triggers this step *"if data models exist"*. **U-2 owns no data model** — `domain-entities.md` §1: *"This unit publishes pure value types only — it declares no entity, no row and no wire shape."* The six entities are U-1's, and **U-1's Step 14 remains HELD under the user's own instruction**. **No migration file was created or applied by U-2, and this plan does not touch U-1's hold.**

- [x] **Step 15 — Documentation Generation. EXECUTED 2026-12-17.** The workspace-root `README.md` was updated to record `api/src/domain/` and `api/tests/domain/`, what U-2 generated, the assertion count, and how to run the suite. **U-2 authored no OpenAPI document** — NFR-01's initial authorship is U-3's under D-UG-01. **U-2 modified no other U-1 file.**

- [x] **Step 16 — Deployment Artifacts Generation.** **NOT APPLICABLE — recorded 2026-12-17.** `deployment-architecture.md` line 145: U-2 adds *"no container, no port, no volume, no network, no queue, no cache, no worker, no store, no probe, no sink and no configuration value."* Line 125: the unit *"contributes nothing"* to the network. Line 128: it *"contributes nothing"* to the start command. **D-CG-01 assigned the Dockerfile and the compose file to U-1, and both exist.** **No deployment file was generated by U-2.**

- [x] **Step 17 — PBT steps. EXECUTED 2026-12-17.** The property-based tests for the **seven properties U-2 owns** — P-1, P-2, P-3, P-4, P-5, P-8, P-10 — were generated under `property-based-testing.md` §Enforcement Integration and `testable-properties-register.md` §7, in `api/tests/domain/properties.spec.ts` — **13 property tests, all passing**. **The framework is `fast-check`**, already selected at `tech-stack-decisions.md` §3.1 (PBT-09) and already declared in `api/package.json` by U-1 under D-CG-02 — **no dependency change was made by U-2**.

  **PBT-07's generators are domain-specific, not raw primitives** — `tech-stack-decisions.md` §3.5. U-2 owes five: `DateRange` (`end ≥ start`; **no maximum duration**, D-P1-13), `YearSplit` (rows sum to the total; a touched year emits a row), `BalanceSnapshot` (`remainingDays ≥ 0`), `LeaveRequestStatus` (exactly the four), `Actor` (`{ id, role }` with one of the three roles). **The generators live in `api/tests/domain/generators.ts`**, which is not a `*.spec.ts` and is therefore not collected as a suite by the existing Jest `testRegex`.

  **PBT-10 is honoured by construction**: PBT complements the example-based tests and never replaces them — every acceptance criterion still gets a named example test at Step 3, and a PBT-discovered failure is added as a permanent example-based regression test. **PBT-08's shrinking is `fast-check`'s default and stays enabled; the seed is reported on failure.** Its CI clause binds at Build and Test.

  **Stories: E-03-S8** (AC-1, AC-5).

### 3.2 Story mapping references

| Story | Title | ACs | Checkpoints | Which steps touch it | Story traces to |
|---|---|---|---|---|---|
| **E-03-S8** | See my request kept with its four possible statuses | 5 | QA-090, QA-091, QA-092, QA-093, QA-094 | 2, 3, 4, 17 | FR-11 · SR-08 · SR-12 · INV-9 · BR-12 |
| *E-04-S10* | *(U-5's story — U-2 touches AC-4 only, through QA-150)* | *5* | *QA-147 … QA-151* | 2, 3, 4 | FR-02 · SR-09 · INV-5 · INV-5a · BR-9 · A-2 |

**U-2 generates exactly two of the ten checkpoint tests above — QA-090 and QA-150**, the register's two `*(model)*` rows, both placed here by `unit-of-work.md` §6.2. **QA-091 … QA-094 and QA-147 … QA-149, QA-151 run in U-9**; their surfaces are HTTP endpoints. **This plan creates no checkpoint, renumbers none and redefines none.**

---

## 4. Step 3 — Unit generation context

### 4.1 Stories implemented by this unit

**One story, 5 acceptance criteria** — §3.2. E-03-S8 is assigned to U-2 by `unit-of-work-story-map.md` §2 with component **C-12**. AC-1's surface is `*(model)*` and its `Proves` column names **SR-08 · BR-12 · D-P1-08** — a request's status is one of exactly four, which is C-12's first responsibility. **U-2 also executes QA-150**, whose story E-04-S10 belongs to U-5; §1.4.

### 4.2 Dependencies on other units and services

| Direction | Unit | What | Source |
|---|---|---|---|
| **Upstream** | *(none)* | U-2 depends on nothing | `unit-of-work.md` §3.2 · `unit-of-work-dependency.md` §4.3 — *"Can start once: **Immediately**"* · *"U-1. The two foundation units are independent; U-2's purity means it needs no repository"* |
| **Downstream** | **U-3** | The four modules exist | `unit-of-work-dependency.md` §4.3 |
| **Downstream** | **U-4** | C-9's preview figures, C-10's sufficiency and projection, C-11's overlap test, C-12's cancel precondition — **S-3 and S-4's two write paths** | `component-dependency.md` §3 · `component-methods.md` §5, §6 |
| **Downstream** | **U-5** | The same four, **plus `assertPending`, `assertDecidableBy` and `assertDecidedFields`** inside T-2 | `component-methods.md` §7 · `services.md` §5.2 |
| **Downstream** | **U-6** | C-10's balance figures for the HR balance list | `component-methods.md` §8 · `unit-of-work-dependency.md` §4.3 |
| **Downstream** | **U-7** | C-9's working-day breakdown for the letter | `unit-of-work.md` §3.7 |
| **Downstream** | **U-9** | The assembled stack | `unit-of-work-dependency.md` §4.3 |

**U-2 depends on U-1 for nothing at runtime.** It reads U-1's typed-error classes, which import nothing — §6.1.

### 4.3 Expected interfaces and contracts

**The nine signatures, exactly as `component-methods.md` §10–§13 and `domain-entities.md` §3.1–§3.4 state them.** No signature is added, removed, renamed or re-parameterised.

| Component | Signature | Raises |
|---|---|---|
| **C-9** | `count(start: WorkingDate, end: WorkingDate): number` | `ValidationError` — names `end_date` |
| **C-9** | `splitByYear(start: WorkingDate, end: WorkingDate): YearSplit[]` | *(none beyond `count`'s)* |
| **C-10** | `remaining(openingDays: number, usedDays: number): number` | *(never)* |
| **C-10** | `assertSufficient(splits: YearSplit[], balances: BalanceSnapshot[]): void` | `ConflictError` — `INSUFFICIENT_BALANCE`, **no `field`** |
| **C-10** | `project(splits: YearSplit[], balances: BalanceSnapshot[]): BalanceProjection[]` | *(never)* |
| **C-11** | `assertNoOverlap(candidate: DateRange, existing: DateRange[]): void` | `ConflictError` — `OVERLAP` |
| **C-12** | `assertPending(request: LeaveRequestStatus): void` | `ConflictError` — `ALREADY_DECIDED` |
| **C-12** | `assertCancellable(request: LeaveRequestStatus): void` | `ConflictError` — `ALREADY_DECIDED` |
| **C-12** | `assertDecidableBy(actor: Actor, request: LeaveRequest): void` | `ConflictError` — §6.3 |
| **C-12** | `assertDecidedFields(status: LeaveRequestStatus, decidedById: UserId \| null, decidedAt: Instant \| null): void` | `DomainError` — §6.2 |

**The value types this unit publishes** — `domain-entities.md` §1: `WorkingDate` · `LeaveYear` · `DateRange` `{ start, end }` · `YearSplit` `{ year, workingDays }` · `BalanceSnapshot` `{ year, remainingDays }` · `BalanceProjection` `{ year, current, projected }` · `LeaveRequestStatus` (exactly four) · `Actor` `{ id, role }` · the `LeaveRequest` fields its rules read.

**The typed errors this unit raises** — `domain-entities.md` §2, `component-methods.md` §1.2: `ValidationError` **422** · `ConflictError` **409** · `DomainError` *(no status chosen — Open Item 27 item 2)*. **No domain rule ever chooses a status code.**

**The error payload** — `{ code: string, message: string, field?: string }`. `field` is present **only** where there is an offending input — the 422 case — and is **absent** on every 409.

**The seven conventions every signature obeys** — `component-methods.md` §1: (1) no method returns a database row; (2) a refusal throws a typed domain error, and the status code is never chosen inside a domain rule; (3) only the HTTP boundary and C-15 choose a status code; (4) a working date is a `date`; (5) a point in time is UTC on storage; (6) every list method is paged — **U-2 has none**; (7) every method that touches a request or a balance receives the `Actor` explicitly — **there is no ambient "current user"**, which is what makes the ownership test auditable.

### 4.4 Database entities owned by this unit

**None.** `domain-entities.md` §1: *"This unit publishes pure value types only — it declares no entity, no row and no wire shape."* The six entities are U-1's and are complete. **U-2 adds no entity, no column, no constraint, no index and no migration.**

**The `LeaveRequest` this unit receives is a shape, not a row.** `domain-entities.md` §1.9: *"The request row belongs to U-1's persistence and the wire shape belongs to the units that own the endpoints. U-2 receives only the fields its rules read"* — `employeeId`, `status`, `decidedById`, `decidedAt`, `managerComment`.

### 4.5 Service boundaries and responsibilities

| # | Responsibility | Source |
|---|---|---|
| 1 | Count the working days in an inclusive range, excluding Friday and Saturday | `components.md` C-9 responsibility 1 |
| 2 | Split a range's working days across the calendar years it touches | `components.md` C-9 responsibility 2 |
| 3 | Be **pure** — no database, no network, no framework types | `components.md` C-9 responsibility 3 |
| 4 | Compute the remaining balance — `opening_days − used_days` — **in one place** | `components.md` C-10 responsibility 1 |
| 5 | Test per-year sufficiency and refuse the whole request on the first short year | `components.md` C-10 responsibility 2 |
| 6 | Compute the current **and** the projected remaining balance per affected year | `components.md` C-10 responsibility 3 |
| 7 | Test whether a candidate range overlaps one of the employee's existing ranges | `components.md` C-11 responsibility 1 |
| 8 | Hold the four statuses | `components.md` C-12 responsibility 1 |
| 9 | Test whether a request is still pending, and whether a cancellation is permitted | `components.md` C-12 responsibilities 2, 3 |
| 10 | Test the PENDING-if-and-only-if-decided-fields rule | `components.md` C-12 responsibility 4 |

**The boundary U-2 does not cross.** `business-rules.md` §2.3: *"The engine takes the candidate list it is given. Which statuses the service passes is a service-layer decision this unit does not make."* `components.md` C-11 responsibility 2 — excluding the request being decided — **is the service's**, not the engine's. `components.md` C-12: *"It does not write; the service writes, inside the transaction."*

---

## 5. Step 4 — This document

Saved at `aidlc-docs/construction/plans/u-2-pure-domain-rules-code-generation-plan.md`, as `code-generation.md` Step 4 requires. It carries step numbering, unit context, dependencies, story traceability and the generation context. **It is executable step by step, and it is the single source of truth for U-2's Code Generation.**

**At the time Step 4 ran, no other file had been created.** No `domain/` directory existed; no implementation file, no test file and no summary had been written. **No approved artefact was modified.** The files Part 2 later generated are listed at **§13.1**.

---

## 6. Where the approved artefacts leave a question, and the position this plan takes

**Five matters. Each is recorded because an approved source is silent, or because two approved sources disagree. Each carries the position this plan takes, and each is put to the user at Step 7 — approval of this plan approves the position.** None creates a requirement, a rule, an invariant, an entity, a field, an endpoint, a story, a criterion or a checkpoint.

### 6.1 What `domain/` may import — the one import this plan proposes

| The approved sources say | Where |
|---|---|
| *"`domain/` depends on nothing. `persistence/` depends on nothing but the database. `domain/` never depends on `persistence/`"* | D-1 · `component-dependency.md` §1 |
| *"No file under `domain/` may import the framework, the database or a repository"* | `component-dependency.md` §11 constraint 2 — **the constraint the Construction stage inherits** |
| *"C-9 … C-13 have no outgoing dependency at all — They are pure. They can be unit-tested with no database and no network (NFR-15)"* | `component-dependency.md` §3.1 |
| `component-methods.md` §1.1 lists **`DomainError`** among the shared value types, and C-12's approved signature **raises** `DomainError`, `ConflictError` and `ValidationError` | `component-methods.md` §1.1, §1.2, §13 |
| U-1 published the typed errors at `api/src/common/errors/domain-errors.ts` | U-1's code generation, D-CG-01 … D-CG-09 |

**The tension.** A domain rule must raise the typed errors, and the typed errors are published by U-1 under `common/`. D-1 rule 1 says `domain/` depends on nothing, and §3.1's matrix shows C-9 … C-13 with no outgoing edge. **Constraint 2 — the constraint the Construction stage is told to honour — forbids only the framework, the database and a repository, and `domain-errors.ts` is none of the three: it imports nothing at all.**

**The position this plan takes.** `domain/` imports **exactly one module, `api/src/common/errors/domain-errors.ts`**, and nothing else. It imports **nothing under `persistence/`** — not `shared-types.ts`, not `enums.ts`, not an entity, not a repository. This keeps D-1 rule 3 literally true, keeps constraint 2 literally true, and keeps the typed errors **one shared piece** as NFR-19 requires rather than a second copy under `domain/`.

**The consequence, which is why the plan states it rather than burying it.** Because `domain/` may not read `persistence/shared-types.ts` or `persistence/enums.ts`, **U-2 declares its own value types** — which is exactly what `domain-entities.md` §1 says this unit does: *"The value types this unit publishes."* **U-2's `LeaveRequestStatus` and `Role` are therefore declared as string-literal unions, not as TypeScript `enum`s.** That is not a style choice: TypeScript enums are **nominal**, so a U-2 enum would make U-1's `LeaveRequest` entity **unassignable** to U-2's signatures and force a cast at every call site in U-4 and U-5. A literal union admits exactly the same four values and accepts U-1's enum members without a cast. **This was verified against the project's own TypeScript compiler before the plan was written.**

**What the user is being asked.** Whether `domain/` importing `common/errors/` is acceptable under D-1's *"depends on nothing"*, or whether the typed errors must instead be declared inside `domain/` — which would give the project two copies of the six typed errors and break the one place C-15 maps them. **This plan proposes the single import.**

### 6.2 `assertDecidedFields` — the approved signature cannot reach the approved rejection-comment rule

| The approved signature says | The approved rule says |
|---|---|
| `assertDecidedFields(status: LeaveRequestStatus, decidedById: UserId \| null, decidedAt: Instant \| null): void` — **three parameters, no `managerComment`** | `business-logic-model.md` §5.4 step 3: *"If `status = REJECTED`, `manager_comment` must be non-null; otherwise raise `DomainError`"* · `components.md` C-12 responsibility 5: *"Test the decided-fields rule for a rejection — INV-6"* · `business-rules.md` §1 row 12 |

**A three-parameter function cannot read a fourth field.** The plan implements **the approved signature exactly** and the iff rule of steps 1 and 2, and **does not add a fourth parameter** — adding one would deviate from `component-methods.md` §13, which is a Gate H artefact. **The rejection-comment step of §5.4 is therefore not reachable through this function.**

**There is a second home for the rule in the approved sources**: `component-methods.md` §7's `reject` raises **`ValidationError` (422)** when the comment is missing, and `component-methods.md` §1.3 maps *"A rejection with no comment → 422 → C-6's validation"*. **U-5 may already own INV-6 at the boundary.** Whether C-12 should also carry it — and with what parameter — **is the user's decision and is carried forward undecided.**

**The position this plan takes.** Generate the approved three-parameter signature; implement the iff rule; record that §5.4 step 3 is unreachable through it; **do not invent a parameter and do not modify an approved artefact.**

**A second consequence the plan must state.** `DomainError` is an **abstract** class in U-1's generated code, with an abstract `code` and a protected constructor — so it cannot be instantiated. Raising "a `DomainError`" therefore requires a concrete subclass, and **no approved source names one**. The plan proposes a subclass declared inside `lifecycle-rules.ts` carrying reason code `DECIDED_FIELDS_INCONSISTENT`. **No status code is chosen**: `statusForTypedError` returns `undefined` for it, so C-15 falls through to its existing fail-closed generic failure. **Open Item 27 item 2 — what `DomainError` maps to — remains open and is not decided here.** The subclass's name and reason-code string are values no approved source fixes.

### 6.3 The self-approval reason code — no approved source fixes one

`component-methods.md` §1.2 names three reason codes sharing the 409 — `ALREADY_DECIDED`, `OVERLAP`, `INSUFFICIENT_BALANCE` — and its own ConflictError row lists **five** conditions, including **self-approval**. **No approved source fixes a reason code for `assertDecidableBy`'s refusal.**

**The position this plan takes.** `assertDecidableBy` raises `ConflictError` with **U-1's default reason code, `CONFLICT`** — the constructor's own default. **No new reason-code string is invented**, and the refusal is still a 409 as INV-5 requires. The three named codes remain distinguishable because they pass explicit codes.

### 6.4 Which statuses block an overlap — Open Item 27 item 7, unchanged

`business-rules.md` §4 records this as a genuine business question no approved source answers, and records the design consequence: *"`OverlapEngine.assertNoOverlap(candidate, existing)` takes the candidate list it is given. The engine has no status awareness at all — the answer changes **one service-layer filter** and **no domain rule**."*

**The position this plan takes.** Generate `assertNoOverlap` exactly as approved, with **no status parameter and no status filter**. **U-2 does not decide the question and does not need to** — the answer lands in U-4's service, not in `domain/`. **Open Item 27 item 7 is carried forward unchanged.**

### 6.5 Two edge behaviours no approved source covers

| Edge | Why it is open | The position this plan takes |
|---|---|---|
| **`assertSufficient` when a split's year has no `BalanceSnapshot`** | `business-logic-model.md` §3.2 says *"find the balance snapshot for that year and compare"* — it does not say what happens when there is none | Treat a missing snapshot as **insufficient** → `ConflictError` `INSUFFICIENT_BALANCE`. A year with no balance row has no remaining days, so it cannot cover a positive split, and refusing is the conservative outcome — **the request is never granted on an unknown balance** |
| **`project` when a split's year has no `BalanceSnapshot`** | `project` **never refuses** by design (`business-logic-model.md` §3.3), so it cannot raise; and it must emit *"one entry per affected year"* | Emit one entry per **split** year, reading `current` from the matching snapshot and treating an absent snapshot as **`0`**, so `projected = −workingDays`. **Negative is the approved behaviour** — `domain-entities.md` §1.6: *"`projected` may be negative on purpose"* |

**Neither position invents a rule; each is the reading that keeps every approved statement true.** Both are flagged because no approved source states either.

---

## 7. PBT compliance — `property-based-testing.md` PBT-01 … PBT-10

**Code Generation (Planning) enforces PBT-01 through PBT-10** (§Enforcement Integration). All rules are **blocking by default** (§Default Enforcement), and the extension runs in **Full** mode (D-P1-05), so Partial mode's advisory treatment does not apply.

### 7.1 The property list this plan references — PBT-01 criterion 4

**This plan references `aidlc-docs/construction/testable-properties-register.md` by path**, which is what PBT-01's fourth verification criterion requires: *"the property list is referenced during code generation planning."* **Criterion 4 is discharged for U-2 by this section.** It remains open for U-3, U-5 and U-7.

**The seven properties U-2 owns:**

| ID | Component | Property | Category | Planned at Step 17 |
|---|---|---|---|---|
| **P-1** | C-9 Working-Day Engine | The year-split rows sum to the request's `working_days` | **Invariant** | `sum(splitByYear(s,e).map(r => r.workingDays)) === count(s,e)` over generated `DateRange`s — **INV-1** |
| **P-2** | C-9 Working-Day Engine | The year-split is stable across repeated computation | **Idempotence** | `splitByYear(s,e)` deep-equals `splitByYear(s,e)` for the same input |
| **P-3** | C-10 Balance Engine | The balance never goes negative after a valid transaction | **Invariant** | Whenever `assertSufficient(splits, balances)` passes, every `project(splits, balances)` entry has `projected ≥ 0` — the **rule-level** form; the transaction-level form is U-5's P-9 |
| **P-4** | C-9 Working-Day Engine | The working-day count stays within the inclusive range | **Invariant** | `0 ≤ count(s,e) ≤ calendarDays(s,e)`, where `calendarDays` is the inclusive day count |
| **P-5** | C-11 Overlap Engine | Overlap detection is symmetric | **Commutativity** | `overlaps(a,b) === overlaps(b,a)` over generated `DateRange` pairs |
| **P-8** | C-11 Overlap Engine | The overlap test's result is stable across repeated evaluation of the same candidate list | **Idempotence** | `assertNoOverlap(c, existing)` raises or returns identically on a second call |
| **P-10** | C-9 Working-Day Engine | The working-day count matches an enumerate-the-days oracle | **Oracle** | An independent oracle enumerates the inclusive range and excludes Friday and Saturday; `count` must agree |

**No property above belongs to another unit.** P-6 is U-3's, P-7 is U-7's, P-9 is U-5's — **this plan does not plan another unit's test.**

**The P-8 ownership discrepancy is now corrected in the Register, at the user's direction of 2026-12-17.** The Register formerly assigned **P-8** to **C-12 Request Lifecycle** while P-8's own approved property text — *"The overlap test's result is stable across repeated evaluation of the same candidate list"* — describes **C-11's** overlap test, and §3.1 already assigned P-5, the other half of the same authoritative row, to C-11. **The user instructed that the Register's ownership be corrected to agree with the approved property description and the actual owning component, preserving the property meaning and all unrelated approved content.** It has been: **Register §2.3** records the correction, **§3.1 now carries P-8 under C-11 Overlap Engine** with its property text, `Idempotence` category and source citation byte-identical to what was approved, and **§4 now marks C-12 "No PBT properties identified"** with its rationale — which PBT-01 criterion 3 requires of a component that carries no property.

**The two halves of one approved assertion are now owned by one component.** P-5 (the *symmetric* half) and P-8 (the *stable* half) are both C-11's, which is what `nfr-design-patterns.md` §7.4 row 5 — *"Overlap detection is symmetric and stable"* — asserts of one engine. **Step 17 implements P-8 against `assertNoOverlap`, which is C-11's approved signature.** The Register's counts move from **7 components with properties + 13 marked** to **6 + 14**, still **20 of 20**; the per-category distribution is unchanged at **Round-trip ×1 · Invariant ×3 · Idempotence ×4 · Commutativity ×1 · Oracle ×1 = 10**.

**No approved artefact was modified by the correction.** `business-logic-model.md`, `nfr-design-patterns.md`, `components.md`, `component-methods.md`, `unit-of-work.md` and `pbt-reconciliation.md` are byte-unchanged and their MD5s are recorded at Register §8.

### 7.2 The markers carried forward — Register §4

**The 14 "No PBT properties identified" markers and the U-9 unit marker survive into this plan** as Register §7 requires, so that a later reader can tell *considered and absent* from *overlooked*. The markers are: C-2, C-3, C-4, C-5, C-7, C-8, **C-12**, C-14, C-15, W-1, W-2, W-3, W-4, W-5 — plus the U-9 unit marker. **They are recorded here and are not restated in full; they belong to units whose plans have not been written.**

**C-12 Request Lifecycle is now one of the 14, and it is one of U-2's own four components.** This plan states that plainly rather than leaving it implied: **U-2 owns four components and three of them carry the seven properties — C-9 (P-1, P-2, P-4, P-10), C-10 (P-3) and C-11 (P-5, P-8). C-12 carries none.** Its four methods — `assertPending`, `assertCancellable`, `assertDecidableBy`, `assertDecidedFields` — each compare against a fixed set with no arithmetic, no ordering and no inverse to pair, so each is an example-based assertion per row, which is what **Step 3** generates. **The lifecycle's stateful property is P-9, which belongs to C-6 Manager Decisions and to U-5** — a pure assertion function holds no state between calls, so observable state after a second invocation is observable only at the transaction. **This changes no step of this plan.** Step 3 already generates C-12's example-based tests for its boundary conditions and for the two approved checkpoints QA-090 and QA-150, and Step 17 already plans PBT only for the seven properties above.

### 7.3 The two categories recorded as not applicable

Register §2.1 records **Induction** and **Easy verification** as explicitly considered and not applicable — no component is recursive, and no component solves a search or optimisation problem. **Neither is N/A by omission.**

### 7.4 Rule-by-rule assessment at Code Generation (Planning)

| Rule | Status at this stage | Evidence |
|---|---|---|
| **PBT-01** Property identification | **Compliant at this stage** | Criteria 1–3 met by the user's D-PBT-03 / D-PBT-04 artefacts (`testable-properties-register.md` §3, §4, §8). **Criterion 4 discharged for U-2 by §7.1 of this plan**, which references the Register by path. It remains open for U-3, U-5 and U-7 |
| **PBT-02** Round-trip | **N/A at U-2 — with the marker as evidence** | U-2 owns no round-trip property. P-7 is U-7's |
| **PBT-03** Invariant | **APPLICABLE — P-1, P-3, P-4** | Planned at Step 17. Binds at Generation |
| **PBT-04** Idempotence | **APPLICABLE — P-2, P-8** | Planned at Step 17. Binds at Generation |
| **PBT-05** Oracle | **APPLICABLE — P-10** | The enumerate-the-days oracle is named in `nfr-design-patterns.md` §7.3. Planned at Step 17 |
| **PBT-06** Stateful | **N/A at U-2 — with the marker as evidence** | U-2 holds no mutable state and opens no transaction — `business-logic-model.md` §1.1. The state machine's property is **P-9, which is U-5's** |
| **PBT-07** Generator quality | **APPLICABLE — binds at Generation** | The five domain generators are named at `tech-stack-decisions.md` §3.5 and planned at Step 17. **None is a raw primitive** |
| **PBT-08** Shrinking and reproducibility | **Obligation allocated; binds at Generation and Build and Test** | Shrinking stays enabled; the seed is reported on failure. The CI clause binds at Build and Test |
| **PBT-09** Framework selection | **Compliant — discharged by U-1** | `fast-check` is selected at `tech-stack-decisions.md` §3.1 and **declared in `api/package.json` by U-1 under D-CG-02** — the second verification criterion. **U-2 makes no dependency change** |
| **PBT-10** Complementary strategy | **APPLICABLE — honoured by construction** | Every acceptance criterion still gets a named example test at Step 3; a PBT-discovered failure is added as a permanent example-based regression test |

**No blocking PBT finding is raised by this plan.** Every N/A above carries the Register's own marker as its rationale, which is what §Blocking PBT Finding Behavior requires.

---

## 8. What this plan does not decide

| Not decided | Why |
|---|---|
| **Which statuses block an overlap** | **Open Item 27 item 7** — no approved source enumerates them. **The user's call.** §6.4 |
| **`DomainError`'s status mapping** | **Open Item 27 item 2** — `component-methods.md` §1.2's typed-error table does not list it. §6.2 |
| **Whether C-12 carries the rejection-comment rule, and with what parameter** | The approved three-parameter signature cannot reach it. §6.2 |
| **The self-approval reason code** | No approved source fixes one. §6.3 |
| **The subclass that makes `DomainError` raisable, and its reason code** | `DomainError` is abstract; no approved source names a concrete subclass. §6.2 |
| **The behaviour when a split's year has no `BalanceSnapshot`** | No approved source covers it, in `assertSufficient` or in `project`. §6.5 |
| **Whether `domain/` may import `common/errors/`** | The plan proposes it and puts it to the user. §6.1 |
| **The holiday calendar** | Not modelled (SRS §3.7 · PRD §9.1) — boundary condition 15 |
| **Half days, hours or fractional leave** | Out of scope (PRD §9.1) |
| **Minimum or maximum request duration** | **D-P1-13** records that none is specified. No input ceiling is imposed on `count` |
| **A complexity bound or a cache for the year-split** | No approved source states one. The stability is a **property** (P-2), not a cache |
| **Any performance target** | **D-P1-23** records that none is defined |
| **Any availability, RTO or RPO target** | **D-P1-26** records that none is defined |
| **The transaction isolation level, connection-pool size, index strategy** | No approved value; none is U-2's surface |
| **The hashing algorithm, CORS origin, health-endpoint path** | Not U-2's surface; no approved value |
| **The dependency vulnerability scanner and SBOM tool** | SECURITY-10 requires them; no approved source names either |
| **Production readiness** | **D-P1-25** — completion is an acceptance state, not an operational state |
| **Migration authorship and application** | **Open Item 31 item 5** — U-1's Step 14 remains held under the user's own instruction. **U-2 owns no data model and touches nothing** |
| **The seed's creation and application** | Under the user's control — `business-logic-model.md` §7 |
| **Coverage for `POST /api/auth/logout`** | **Open Item 25** — unchanged. This plan creates no story, criterion or checkpoint |
| **The seed-credentials question** | **Open Item 31 item 1** — untouched |
| **The §18 accessor count (21 vs 24)** | U-1's, and the user's decision. U-2 has no accessor |
| **Entry 86's timestamp** | **Open Item 35** — the user's decision |
| **Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint** | This plan writes a plan, never a rule |

---

## 9. The obligations this plan carries but cannot discharge

| Obligation | Owed at | Source |
|---|---|---|
| **NFR-15** — unit tests cover each business rule away from the database and the network | **Code Generation (Generation)** — Step 3 | `requirements.md` NFR-15 · mentor Test rule 2 · boundary condition 14. **This is the unit that makes the obligation structurally true** |
| **NFR-16** — the regression suite runs by one command before each push; every bug fixed gets a test that would have caught it | **Build and Test** | `requirements.md` NFR-16 |
| **NFR-17** — coverage report per part; API 80% | **Build and Test** | `requirements.md` NFR-17 |
| **NFR-19, NFR-20** — complexity ≤ 15 per function, under 5% duplication, no linter rule switched off | **Code Generation (Generation)** | `requirements.md`. **The one-shared-piece half of NFR-19 is why §2.3 places the value types in one module** |
| **NFR-22** — no known high or critical holes; the lock file committed | **Code Generation (Generation)** | `requirements.md` NFR-22 |
| **NFR-29** — every line read before commit; **no AI tool as co-author** | Commit time | `requirements.md` NFR-29 |
| **SECURITY-09, SECURITY-10** — mandatory verification | **Code Generation (Generation)** and **Build and Test** | **Open Item 32**. U-2 adds no dependency, no image tag and no configuration value, so it adds no new surface |
| **PBT-01 criterion 4 for U-3, U-5 and U-7** | Each unit's Code Generation (Planning) | Register §7. §7.1 |
| **PBT-08's CI clause** — PBT in CI | **Build and Test** | `property-based-testing.md` PBT-08 |
| **The 253 API-level and 6 browser-level checkpoints** | **U-9** | `unit-of-work.md` §6.2 |
| **NFR-01** — the OpenAPI document | **U-3** under D-UG-01 | `requirements.md` NFR-01 |
| **NFR-04** — the Dockerfile and compose file must build | **U-1** under D-CG-01 — **still owed; the Docker daemon was not running during U-1's Step 16** | U-1's plan §6.7. **U-2 contributes no deployment artefact** |

---

## 10. Step 5 — Summary of the unit plan

**Approach.** U-2 is the project's pure core: four rule modules that hold no state, open no connection, import no framework and choose no status code. Its generation is **behavioural, not structural** — the inverse of U-1. It produces the working-day count, the year split, the balance arithmetic, the overlap test and the four lifecycle assertions, and **nothing else**. It is generated second because it depends on nothing and U-1's completion does not gate it.

**Step sequence.** Seventeen steps, in the workflow's own order: project structure → business logic (generation, testing, summary) → API layer ×3 (**N/A**) → repository layer ×3 (**N/A**) → frontend ×3 (**N/A**) → database migrations (**N/A — U-2 owns no data model**) → documentation → deployment artifacts (**N/A**) → PBT steps. **Seven are executable as written; ten are NOT APPLICABLE and recorded as such.** **No step is held** — U-2 has no held step, unlike U-1.

**Story coverage.** One story, 5 acceptance criteria, 5 numbered checkpoints. **U-2 generates exactly two of them** — QA-090 and QA-150, the register's only two `*(model)*` rows, both placed here by `unit-of-work.md` §6.2 and both running with no database and no network. U-2 also generates its own unit tests for its **15 boundary conditions**, additional to the 261.

**Scope.** Four components · five fixed files plus one value-types module · nine published value types · ten signatures · three typed errors · **seven PBT properties** and **five domain generators**. **No service, no transaction, no entity, no repository, no endpoint, no container, no port, no volume, no network, no configuration value, no dependency change.**

**PBT.** U-2 owns **seven of the project's ten properties** — P-1 … P-5, P-8, P-10 — and all seven now sit in **Register §3.1** under the components that own them: C-9 holds P-1, P-2, P-4 and P-10; C-10 holds P-3; **C-11 holds P-5 and P-8**. **PBT-01 criterion 4 is discharged for U-2** by §7.1's reference to the Register by path; it remains open for U-3, U-5 and U-7. The **14** markers and the U-9 unit marker are carried forward. **No blocking PBT finding is raised.**

**What is held.** **Nothing is held at U-2.** U-1's Step 14 remains held under the user's own instruction and **U-2 does not touch it**. The five matters in §6 are recorded with the plan's position on each and were put to the user at Step 7. **The user approved all five positions on 2026-12-17, and approved the plan as a whole** (§11, §12).

---

## 11. Step 6 — Approval prompt logged

`code-generation.md` Step 6: *"Before asking for approval, log the prompt with timestamp in `aidlc-docs/audit.md`. Include reference to the complete unit code generation plan. Use ISO 8601 timestamp format."*

**Logged as `audit.md` Entry 96** with the timestamp read from the system clock at the moment of writing, the user's complete raw input verbatim, and a reference to this plan by path. **Appended only — `audit.md` was never overwritten**, per `core-workflow.md` lines 476–482. 95 entries → **96**.

**The reopened gate is logged as `audit.md` Entry 97** — the user's instruction of 2026-12-17 verbatim, the P-8 ownership defect with its evidence, the seven places the Register was corrected, the plan's reference updates, the validation rerun, and the reopened gate. **Appended only**, on the same rule. 96 entries → **97**.

**The plan under approval:** `aidlc-docs/construction/plans/u-2-pure-domain-rules-code-generation-plan.md`

**The approval itself is logged as `audit.md` Entry 98** — the user's explicit approval of 2026-12-17 verbatim, the four things it named, what it does not extend, and Step 9's progress record. **Appended only**, on the same rule. 97 entries → **98**.

---

## 12. Step 7 — CLOSED by the user's explicit approval

`code-generation.md` Step 7: *"Do not proceed until the user explicitly approves the unit code generation plan. Approval must cover the entire plan and generation sequence. If user requests changes, update the plan and repeat approval process."*

### 12.1 What the user approved

The user's message of 2026-12-17, verbatim:

> *"I explicitly approve the complete revised U-2 Code Generation Plan, including all 17 steps, the generation sequence, the five previously approved positions in §§6.1–6.5, and the corrected P-8 ownership in the Testable Properties Register. Proceed immediately with Part 2 (Steps 10–16). Generate the approved domain implementation, tests, PBT generators, business-logic-summary.md and root README.md update. Keep the scope strictly within U-2. Preserve U-1 and all unrelated approved artefacts. Do not create or apply database migrations. Do not commit or push. After implementation, run all required tests, lint and type checks. Report only completed work and genuine blockers."*

| | |
|---|---|
| **Approved** | **The complete revised plan** — all 17 steps, the generation sequence, the five positions in §§6.1–6.5, and the corrected P-8 ownership in the Register |
| **Directed** | Proceed immediately with Part 2 (Steps 10–16); generate the domain implementation, the tests, the PBT generators, `business-logic-summary.md` and the root `README.md` update |
| **Constrained** | Scope strictly within U-2 · preserve U-1 and all unrelated approved artefacts · **no migrations created or applied** · **no commit, no push** |
| **Required** | Run all required tests, lint and type checks; report only completed work and genuine blockers |

**Step 7 requires the approval to cover the entire plan and generation sequence. It did.** Steps 8 and 9 recorded it — `audit.md` Entry 98 and the progress record in `aidlc-state.md`.

### 12.2 What changed since the gate was first presented

**Nothing in the plan's scope, its seventeen steps, its file paths, its signatures, its story mapping or its five positions.** The plan was edited only where it referenced the Register's P-8 ownership:

| Location | Before | After |
|---|---|---|
| §1.1 — *PBT properties owned* | `§3.1, §3.2` | **all in §3.1**; P-8's owning component is **C-11**, corrected at Register §2.3 |
| §7.1 — the P-8 row's component cell | `C-12 Request Lifecycle` | **`C-11 Overlap Engine`** |
| §7.1 — the closing paragraph | *"A Register discrepancy is recorded and not corrected … the component-column discrepancy is the user's to correct."* | **Replaced** with the record that the Register was corrected at the user's direction, that C-12 is now marked, and that the counts moved to 6 + 14 |
| §7.2 — the markers | **13** markers; *"None of the 13 is U-2's — U-2's four components all carry properties"* | **14** markers; **C-12 is one of them and is U-2's own component** — stated plainly, with why it changes no step |
| §8 | A row reading *"The Register's P-8 component column — the Register is not modified"* | **Removed.** The correction is made, so the row no longer states a fact |
| §10 — Step 5 summary | *"The 13 markers"* | **"The 14 markers"**, with the per-component distribution |

**The Register itself was edited in seven places**, at the user's direction: **§2.3** added (the record of the correction); **§3.1** — P-8's row moved in, its component cell changed, the heading and its intro paragraph rewritten; **§3.2** — the heading, now that P-9 is its only row; **§4** — the new C-12 marker with its rationale, and C-4's rationale no longer citing C-12 as a property holder; **§4.1** — the counts; **§7** — the marker count and its date; **§8** — the verification table, which now also records the MD5s of the approved artefacts the correction did not touch. **P-8's property text, `Idempotence` category and source citation are byte-identical to what was approved.**

### 12.3 Validation at the gate

| Check | Result |
|---|---|
| The Register's P-8 component agrees with the approved property description | **Yes** — C-11 Overlap Engine, whose `assertNoOverlap` is *"Purpose. The overlap test."* (`component-methods.md` §12). **C-12 has no overlap function** — its four methods are `assertPending`, `assertCancellable`, `assertDecidableBy`, `assertDecidedFields` (§13) |
| Components accounted for | **20 of 20** — 6 with properties + 14 marked |
| Properties identified | **10** — unchanged |
| Per-category distribution | **Round-trip ×1 · Invariant ×3 · Idempotence ×4 · Commutativity ×1 · Oracle ×1 = 10** — unchanged |
| Property meanings changed | **0** |
| Approved artefacts modified | **0** — `business-logic-model.md` `5245afa3f87ae101c9810249699227cb` · `nfr-design-patterns.md` `00ff472018469503c09cad55338dec41` · `pbt-reconciliation.md` `be24cf45180bfe94ae49bb41fb76775b` · `components.md` `693ebcb25c4920df92741e2a2c626ae1` · `component-methods.md` `6fc012c5154fb4d9ec2984dff667c349` · `unit-of-work.md` `c4a4aa7fe86688e566b08047ac5ba7c5` — all verified unchanged |
| U-1 code modified at the gate | **0 files** — `api/src` held `app.module.ts`, `common`, `main.ts`, `persistence` and **no `domain/`** |
| The U-1 test suite at the gate | **99 assertions across three Jest suites — all passing**; **lint clean** (exit 0); **type check clean** (exit 0). **Rerun after the correction**, and unchanged because no U-1 file was touched |
| The Register's own MD5 | `522e793968b8354595dc15d63eca89a5` → **`fe3d66f373f576c29bd5808b45713652`** — the only approved-adjacent artefact that moved |
| Migration created or applied | **None.** U-1's Step 14 remains HELD under the user's own instruction |
| Commit / push | **None** |

---

## 13. Step 12 — progress after Part 2 (Generation)

**All 17 checkboxes are `[x]`.** Seven steps were executed — 1, 2, 3, 4, 15 and 17 as written, and Step 12's own progress record here. Ten are **NOT APPLICABLE** and recorded as such, not skipped: 5, 6, 7 (no API layer), 8, 9, 10 (no repository layer), 11, 12, 13 (no frontend), 14 (no data model), 16 (no deployment artefact). **No step is HELD** — U-2 has no held step, unlike U-1, whose Step 14 remains held under the user's own instruction and which U-2 does not touch.

### 13.1 What Part 2 generated

| Path | What |
|---|---|
| `api/src/domain/value-types.ts` | The nine published value types plus `UserId` and `Instant`. **Imports nothing** |
| `api/src/domain/working-days.ts` | C-9 `count`, `toUtcDayNumber`, `isoDateOf` |
| `api/src/domain/year-split.ts` | C-9 `splitByYear` |
| `api/src/domain/balance-rules.ts` | C-10 `remaining`, `assertSufficient`, `project` |
| `api/src/domain/overlap-rules.ts` | C-11 `overlaps`, `assertNoOverlap` |
| `api/src/domain/lifecycle-rules.ts` | C-12 `LEAVE_REQUEST_STATUSES`, `DecidedFieldsInconsistentError`, and the four assertions |
| `api/tests/domain/working-days.spec.ts` | **27** assertions |
| `api/tests/domain/year-split.spec.ts` | **22** assertions |
| `api/tests/domain/balance-rules.spec.ts` | **23** assertions |
| `api/tests/domain/overlap-rules.spec.ts` | **27** assertions |
| `api/tests/domain/lifecycle-rules.spec.ts` | **37** assertions |
| `api/tests/domain/checkpoints.spec.ts` | **7** assertions — QA-090 and QA-150 |
| `api/tests/domain/generators.ts` | The five PBT-07 domain generators plus the two oracles. **Not a `*.spec.ts`, so Jest does not collect it as a suite** |
| `api/tests/domain/properties.spec.ts` | **13** property tests — P-1, P-2, P-3, P-4, P-5, P-8, P-10 |
| `aidlc-docs/construction/u-2-pure-domain-rules/code/business-logic-summary.md` | Step 4's artefact — **markdown only** |
| `README.md` (workspace root) | Step 15's update |

**Six implementation files · seven suites · 143 example-based assertions + 13 property tests = 156 tests.**

### 13.2 Validation after Part 2

| Check | Result |
|---|---|
| **U-2's own suites** — `npx jest tests/domain` | **7 suites, 156 tests, all passing** |
| **The whole project** — `npx jest` | **10 suites, 255 tests, all passing** — U-1's 99 unchanged, plus U-2's 156 |
| **Lint** — `npx eslint "{src,tests}/**/*.ts"` | **exit 0** |
| **Type check** — `npx tsc --noEmit -p tsconfig.json` | **exit 0** |
| U-1 code modified | **0 files** |
| Approved artefacts modified | **0** |
| Dependency change | **None** — `fast-check` was already declared by U-1 under D-CG-02 |
| Scaffold files created or modified | **None** |
| Migration created or applied | **None.** U-1's Step 14 remains HELD |
| Commit / push | **None** |

**The one property failure the suite surfaced was a defect in the test's own predicate, not in the implementation.** `fast-check` shrank a counterexample to a year covered by a snapshot whose `remainingDays` was `0` against `workingDays` of `2`; the property's `else` branch wrongly asserted `not.toThrow()` for a year that was covered but **short**. The property now states the whole rule. **No implementation file was changed to make a test pass.**

### 13.3 Step 14 — the completion message

Presented in chat in the workflow's required format.

### 13.4 Step 15 — CLOSED 2026-12-17

`code-generation.md` Step 15: *"Do not proceed until the user explicitly approves the generated code. Approval must be clear and unambiguous."*

**The user approved on 2026-12-17, verbatim:**

> *"I approve U-2 Code Generation (Step 15). Continue to U-3 / Build & Test. Preserve all approved artefacts and existing constraints. Do not modify U-1 or unrelated files. Do not create or apply migrations, commit, or push. Follow the mandatory workflow and approval gates. Do not add unnecessary planning or audits."*

### 13.5 Step 16 — executed 2026-12-17

**Logged as `audit.md` Entry 100** with the timestamp `2026-12-17T14:11:33+06:00` read from the system clock, the user's complete raw input verbatim, and the approval status. **Appended only**, per `core-workflow.md` lines 476–482. 99 entries → **100**.

**`aidlc-docs/aidlc-state.md` marks Code Generation COMPLETE for U-2.**

**Code Generation for U-2 is complete. All 17 checkboxes are `[x]`. No step is held. No migration, no commit, no push.**

---

**End of `u-2-pure-domain-rules-code-generation-plan.md`.**
