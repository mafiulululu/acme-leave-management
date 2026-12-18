# Code Generation Plan — U-1 Foundations and Data Access

**Stage:** Construction — Code Generation, **Part 1 (Planning)**
**Date:** 2026-12-17
**Status:** **Part 1 (Planning) COMPLETE — Steps 1–9 done. The Step 7 gate was CLOSED by the user's explicit approval on 2026-12-17, logged as `audit.md` Entry 92. Amended 2026-12-17 on the user's nine decisions — D-CG-01 … D-CG-09. Part 2 (Generation) has run every executable step: Steps 1, 1a, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16 and 17 are `[x]`. Step 14 (database migrations) remains HELD under the user's own instruction — it is the only unchecked box.**
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/code-generation.md` Part 1, Steps 1–9
**Authorized by:** the user's request of 2026-12-17 — *"Proceed with U-1 — Code Generation. Complete only the mandatory Code Generation Part 1 Steps 1–5 for U-1… Complete Step 6, present the prescribed approval gate, and stop at Step 7 for my explicit approval."*
**Amended:** 2026-12-17, on the user's three decisions — **D-CG-01**, **D-CG-02**, **D-CG-03** (§6.6). Steps 1–5 are otherwise unchanged.
**Unit slug:** `u-1-foundations-and-data-access` — identical to the slug the Functional Design, NFR Requirements, NFR Design and Infrastructure Design plans used. The workflow's `{unit-name}` placeholder is not fixed by any approved document; this slug is a **directory-placement choice only**.

> **This plan is the single source of truth for U-1's Code Generation.** Under `code-generation.md` Part 2's Generation Phase Rules, generation executes **only** what is written here, in this step order, with no deviation. **Generation is under way** — the executed steps are marked `[x]` as each completes, per `code-generation.md` Step 12. **No migration file, no commit and no push exists or has been created.** Steps 1–9 of the workflow are planning steps; they write this document and nothing else.

---

## 1. Step 1 — Analyze Unit Context

### 1.1 The unit

| | |
|---|---|
| **Purpose** | The floor everything else stands on: the data access, the entity mapping, the migration shapes and the one place where a failure becomes a response |
| **Owns** | **C-14** Repositories *(persistence)* — six repositories, **24 accessor rows** per `component-methods.md` §15 · **C-15** Error Handling *(cross-cutting)* — `GlobalExceptionFilter` |
| **Services** | *(none)* — C-14 and C-15 are not served by a service |
| **Transactions** | *(none)* — `component-dependency.md` §11 constraint 10 |
| **Depends on** | *(nothing)* |
| **Wave** | **1** — `unit-of-work-dependency.md` §4.2. **"Can start once: Immediately — it depends on nothing."** §4.3 |
| **Gate F baseline** | **5 stories · 20 acceptance criteria · 20 numbered checkpoints** — `unit-of-work-story-map.md` §2, U-1 |
| **Unit boundary conditions** | **12** — `unit-of-work.md` §6.3.1, restated as executable checks in `business-rules.md` §1 |
| **Logical components** | **Four**, all in-process inside `api` — connection pool · migration runner · health probe · log sink — `nfr-design/logical-components.md` §1 |
| **PBT properties owned** | **None.** C-14 and C-15 are both marked **"No PBT properties identified"** in `testable-properties-register.md` §4 |

### 1.2 Step 1 sources read

`aidlc-docs/inception/application-design/unit-of-work.md` §3.1, §5, §6.1–§6.3.1 · `unit-of-work-dependency.md` §3.1–§3.3, §4.2–§4.5 · `unit-of-work-story-map.md` §2 U-1 (all five stories, 20 criteria, 20 checkpoints) · `components.md` C-14, C-15 · `component-methods.md` §1, §1.1, §1.2, §1.3, §15, §16 · `component-dependency.md` §2, §3, §4, §5, §11 · `aidlc-docs/construction/u-1-foundations-and-data-access/functional-design/` — `business-logic-model.md`, `business-rules.md`, `domain-entities.md` · `…/nfr-requirements/` — `nfr-requirements.md`, `tech-stack-decisions.md` · `…/nfr-design/` — `nfr-design-patterns.md`, `logical-components.md` · `…/infrastructure-design/` — `infrastructure-design.md`, `deployment-architecture.md` · `aidlc-docs/construction/shared-infrastructure.md` · `aidlc-docs/construction/pbt-reconciliation.md` · `aidlc-docs/construction/testable-properties-register.md` · `aidlc-docs/inception/requirements/requirements.md` · `aidlc-docs/aidlc-state.md` · `aidlc-docs/audit.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/code-generation.md` · `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/testing/property-based/property-based-testing.md` · `.aidlc/aidlc-rules/aws-aidlc-rules/core-workflow.md` lines 470–500.

### 1.3 Step 1 — the four checks

| Check | Result |
|---|---|
| Read unit design artifacts from Unit Design Generation | **Done.** Functional Design (3 artefacts), NFR Requirements (2), NFR Design (2), Infrastructure Design (2) — all read in full |
| Read unit story map to understand assigned stories | **Done.** Five stories obtained per-story with every criterion, checkpoint, test name, `Proves` column and surface |
| Identify unit dependencies and interfaces | **Done.** U-1 depends on nothing; six downstream units consume it — §5.2 below |
| Validate unit is ready for code generation | **Ready, with one held step.** The prerequisites are met: Unit Design Generation is complete for U-1; NFR Implementation is complete for U-1; all unit design artefacts are available; the unit is in wave 1 and unblocked. **Three matters in §6 were raised because approved artefacts and the workflow's own Step 2 disagree; the user resolved two of them on 2026-12-17** — D-CG-01, D-CG-02, D-CG-03 (§6.6). **Step 14, migration authorship, remains held** — Open Item 31 item 5, §6.1. **Four further open parameters were decided after the Step 7 approval — D-CG-04 … D-CG-07 (§6.6)** |

### 1.4 Where the 20 approved checkpoints run — U-1 generates none of them

`unit-of-work.md` §6.2 places **all 261** approved checkpoints: 2 domain-rule checkpoints in U-2, 6 browser-level in U-9, and the remaining **253 in U-9**. U-1's 20 checkpoints carry the surfaces `*(seed)*`, `*(storage)*`, `*(repo)*`, `*(runtime)*`, `*(no route)*` and two endpoints — **every one of which §6.2's breakdown assigns to U-9**.

**U-1's generation therefore produces no approved checkpoint test.** What U-1 generates is **its own unit tests**, which §6.2 records as *"additional to the 261"*: *"A unit's own tests are additional to the 261 approved checkpoints. They are new tests the unit writes for its own boundary conditions. They do not replace, renumber or redefine any approved checkpoint."*

**This plan creates no checkpoint, renumbers none and redefines none.**

---

## 2. Step 2 — Code location

### 2.1 What is fixed, and by what

| Fixed by | What it fixes |
|---|---|
| `aidlc-docs/aidlc-state.md` line 6, 11, 20 | **Greenfield**; workspace root `C:/Users/BS01113/OneDrive - Brain Station 23/RMG-ERP/project-1-leave-management`; `Brownfield: false` |
| `code-generation.md` Critical Rules | **Application code: workspace root only (NEVER `aidlc-docs/`)** · Documentation: `aidlc-docs/` only · Build/config files: workspace root |
| **D-P1-01** | The **folder layout** — `api/`, `web/`, `e2e/` at the workspace root |
| `unit-of-work.md` §5.2 | The project is **greenfield multi-unit (monolith)**; the pattern `src/{unit-name}/`, `tests/{unit-name}/` is *"applied **inside the D-P1-01 layout** rather than at the workspace root, because D-P1-01 already fixes `api/`, `web/` and `e2e/`"* |
| `component-dependency.md` §2 | The **layer model inside `api/`** — `domain/`, `persistence/`, `common/` |
| `components.md` C-14 | The **six repository names** — `UserRepository`, `LeaveTypeRepository`, `LeaveRequestRepository`, `LeaveBalanceRepository`, `LeaveRequestYearSplitRepository`, `LeaveTemplateRepository` |
| `unit-of-work.md` §5.3 | U-1's layer is **`persistence/`**; *"the file paths inside `persistence/` are **not** fixed"* |
| `unit-of-work.md` §5.3 | C-15's location: *"**No location is fixed** by any approved document, and none is invented here… its file placement is a Construction-stage decision"* |
| `unit-of-work.md` §5.4 | U-1's own unit tests live **"beside U-1's code, in `api/`"** |
| `code-generation.md` Step 11 | Documentation goes to `aidlc-docs/construction/{unit-name}/code/` — **markdown only** |

**Brownfield steps do not apply.** Step 2's *"Brownfield only: Review reverse engineering code-structure.md"* and Step 11's and Step 12's brownfield clauses are **not applicable** — `aidlc-state.md` line 20 records `Brownfield: false`, and `aidlc-state.md` line 53 records *"Reverse Engineering — **not applicable**, brownfield is `false`"*.

### 2.2 The exact paths this plan proposes

**These are Code Generation (Planning) placement choices, not approved decisions.** `unit-of-work.md` §5.3 records that no approved document fixes the file paths inside `persistence/` or C-15's location, and §5.6 records that the strategy does not decide the test-runner choice, the Next.js layout, the Playwright layout, the migration files or the OpenAPI document's location. **The `api/src/` and `api/tests/` convention is the user's decision D-CG-03 (§6.6), which sets the pattern for all nine units. The remaining path choices were approved with the plan at Step 7.**

| # | Path | What goes there | Fixed by | Status |
|---|---|---|---|---|
| 1 | `api/src/persistence/` | C-14's six repositories and the entity mapping over the six `uuid`-keyed entities | The **layer** `persistence/` is fixed by `component-dependency.md` §2 · the **`api/`** part by D-P1-01 | The **`src/` segment is fixed by D-CG-03** — §2.3, §6.6 |
| 2 | `api/src/common/errors/` | C-15's `GlobalExceptionFilter` and the fixed typed-error map | The **layer** `common/` is fixed by `component-dependency.md` §2 · the **`api/src/`** part by D-CG-03 | The **`errors/` sub-segment and C-15's placement are this plan's choice**, approved with the plan at Step 7 — §8 |
| 3 | `api/tests/persistence/` | U-1's own unit tests for C-14 | `unit-of-work.md` §5.4 — beside U-1's code, in `api/` | The **`tests/` segment is fixed by D-CG-03** — §2.3, §6.6 |
| 4 | `api/tests/common/errors/` | U-1's own unit tests for C-15 | `unit-of-work.md` §5.4 | The **`tests/` segment is fixed by D-CG-03** — §2.3, §6.6 |
| 5 | `api/package.json` | The dependency manifest, carrying `fast-check` | `tech-stack-decisions.md` §4.4 · `shared-infrastructure.md` §7 — *"The dependency file is Code Generation's"* | **Authored by U-1 — D-CG-02** — §6.3, §6.6 |
| 6 | `aidlc-docs/construction/u-1-foundations-and-data-access/code/` | The three Summary artefacts — **markdown only** | `code-generation.md` Step 11 | Fixed by the rule |

**No path under `aidlc-docs/` holds application code.** No path outside the workspace root's application folders holds application code.

### 2.3 The one convention choice that reaches beyond U-1 — decided by D-CG-03

`unit-of-work.md` §5.2 reconciles the rules file's pattern with D-P1-01 by applying `src/{unit-name}/`, `tests/{unit-name}/` **inside** each part. It does not state whether the `src/` segment sits inside `api/` (`api/src/persistence/`) or is absorbed (`api/persistence/`).

**This plan proposed `api/src/…` and `api/tests/…`, and the user decided it on 2026-12-17 — D-CG-03 (§6.6).** The convention is now **fixed for all nine units**: `api/src/{layer}/` and `api/tests/{layer}/`. §5.2 names the monolith pattern as *the applicable pattern* and the pattern's own first segment is `src/`; absorbing it would have left the pattern with no application. **The choice was U-1's to surface because U-1 is the first unit generated, and it sets the convention for U-2 … U-9.**

The approved layer names are preserved unchanged as the next path segment: `persistence/`, `common/`, and — for the units that own them — `domain/`. `components.md` C-9 … C-13's eight fixed file names (`domain/working-days.ts`, `domain/year-split.ts`, `domain/balance-rules.ts`, `domain/overlap-rules.ts`, `domain/lifecycle-rules.ts`, `domain/letter-rules.ts`, `common/guards/ownership.guard.ts`, `common/guards/role.guard.ts`) are **not** touched by this plan and remain U-2's, U-7's and U-3's.

### 2.4 The layer discipline this plan must not break

```
  workspace root
  +----------------------------------------------------------------+
  |  api/                                                          |
  |  +----------------------------------------------------------+  |
  |  |  src/                                                    |  |
  |  |  +-----------------+  +----------------+  +------------+  |  |
  |  |  |  common/        |  |  domain/       |  |persistence/|  |  |
  |  |  |  errors/  <<<   |  |  (U-2, U-7)   |  |  <<< U-1   |  |  |
  |  |  |  C-15     U-1   |  |  not this     |  |  C-14      |  |  |
  |  |  |                 |  |  plan's       |  |            |  |  |
  |  |  |  guards/ (U-3)  |  |               |  |            |  |  |
  |  |  +-----------------+  +----------------+  +------------+  |  |
  |  +----------------------------------------------------------+  |
  |  +----------------------------------------------------------+  |
  |  |  tests/   persistence/  +  common/errors/   <<< U-1       |  |
  |  +----------------------------------------------------------+  |
  +----------------------------------------------------------------+
              |
              v   SQL, over the Compose network, by service name
  +----------------------------------------------------------------+
  |  PostgreSQL   the only container with a database               |
  +----------------------------------------------------------------+

  >>> U-1 generates only the two boxes marked <<<  <<<
  >>> U-1 generates no domain/ file, no guard, no web/ file, no e2e/ file
```

| Constraint | Source | How this plan honours it |
|---|---|---|
| 1 | No `api/` module may import another module's repository | `component-dependency.md` §11 | U-1 generates the repositories; it imports none. No `api/` module other than the six repositories' own callers reaches them |
| 2 | No `domain/` file may import the framework, database or repository | `component-dependency.md` §11 | **U-1 generates no `domain/` file at all.** The constraint is honoured by absence |
| 3 | `web/` holds no database credential | `component-dependency.md` §11 | U-1 generates no `web/` file |
| 4 | `api` is the only container opening a database connection | `component-dependency.md` §11 | The connection pool is U-1's and lives in `api/src/persistence/` |
| 5 | PostgreSQL port never published to `0.0.0.0/0` | `component-dependency.md` §11 | U-1 publishes no port |
| 7 | `domain/` unit tests run with no database and no network | `component-dependency.md` §11 | **U-1's own tests are not `domain/` tests.** `api/tests/persistence/` reaches the database by design — see §3 Step 9 |
| 8 | `e2e/` must not import `api/` internals | `component-dependency.md` §11 | U-1 generates no `e2e/` file |
| 9 | No fourth container | `component-dependency.md` §11 | U-1 adds no container |
| 10 | The three transaction boundaries are the only places a transaction may open | `component-dependency.md` §11 | **U-1 owns no transaction.** `business-logic-model.md` §3: *"A repository accessor runs inside the transaction its caller opened. It never opens one, never commits one and never rolls one back"* |
| 12 | No session table, token denylist or revocation store | `component-dependency.md` §11 | `deployment-architecture.md` §4: the unit adds none. `domain-entities.md` §1 lists six entities and no seventh |

### 2.5 The Automation Friendly Code Rules — not applicable to U-1

`code-generation.md`'s Automation Friendly Code Rules govern **UI code** — `data-testid` on interactive elements, `{component}-{element-role}` naming, no dynamic IDs, stable values. **U-1 generates no UI code.** W-1 … W-5 are U-8's. **The rules are recorded as N/A at this unit and are not waived** — they bind at U-8's plan.

---

## 3. Step 2 — The detailed unit code generation plan

**Seventeen numbered steps, plus sub-step 1a — 18 checkboxes in total.** Every step carries a checkbox. **Each is marked `[x]` as soon as it completes**, per `code-generation.md` Step 12. Steps 1, 1a, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 16 and 17 are executed; Steps 11, 12 and 13 are NOT APPLICABLE and are recorded as such; **Step 14 is HELD**.

### 3.1 The step list

- [x] **Step 1 — Project Structure Setup (greenfield).** Create the `api/` application scaffold and the two U-1 directories fixed by **D-CG-03**: `api/src/persistence/`, `api/src/common/errors/`, `api/tests/persistence/`, `api/tests/common/errors/`. **U-1 is the first unit generated and the project is greenfield**, so this step runs once, here. It creates the directory skeleton and the build/config files the scaffold needs at the workspace root's `api/` part. **The scaffold's incidental file set is this step's own detail** — no approved source names a `tsconfig`, a `nest-cli` file or a bootstrap module, and none is enumerated here. **Stories: none** — no story's acceptance criterion is satisfied by a directory. **Does not create `api/package.json`** — that is Step 1a, assigned to U-1 by D-CG-02 (§6.3, §6.6).

- [x] **Step 1a — Dependency manifest.** Create `api/package.json` declaring the approved stack — TypeScript, Node.js/NestJS, the NestJS data layer — **and `fast-check`**, which `tech-stack-decisions.md` §4.4 assigns to Code Generation as PBT-09's second verification criterion. **Authored by U-1 under D-CG-02** — the user decided the authoring unit on 2026-12-17 (§6.3, §6.6). **The data-access library is TypeORM (D-CG-04), the test runner Jest (D-CG-05) and the validation library `class-validator` + `class-transformer` (D-CG-06).** **The lock file is SECURITY-10's obligation, owed at Generation — Open Item 32.**

- [x] **Step 2 — Business Logic Generation.** Generate **the entity mapping and the six row shapes** — the structural half of the constraint split that `business-logic-model.md` §4 and `business-rules.md` §2 record as this unit's. **U-1 owns no domain rule and generates none**: `components.md` C-14 states *"No repository knows a business rule… Whether a deduction is allowed is C-10's answer, not the repository's"*, and `business-rules.md` §1 row 12 makes it a boundary condition. This step is therefore scoped to **what U-1 actually holds** — the six entities' field, type and constraint declarations, the `uuid` primary keys, the `date` working-date type, the `timestamptz` UTC timestamp type, the three enums (`Role`, `LeaveRequestStatus`, `Locale`), and the shared value types `Actor`, `WorkingDate`, `LeaveYear`, `Instant`, `PagedQuery`, `PagedResult<T>`, `DomainError` — `domain-entities.md` §1–§5. **Stories: E-01-S5, E-01-S7, E-06-S11, E-06-S13, E-06-S14** (all five trace to row shape or seed shape).

- [x] **Step 3 — Business Logic Unit Testing.** Generate U-1's own unit tests for the entity mapping and the row shapes — **additional to the 261 approved checkpoints**, per `unit-of-work.md` §6.2. Covers `business-rules.md` §1's twelve boundary conditions that are row-shape facts: rows 1, 2, 3, 4, 5, 7. **The test runner is Jest — D-CG-05.** §6.4. **Stories: E-01-S5, E-01-S7, E-06-S11, E-06-S13, E-06-S14.**

- [x] **Step 4 — Business Logic Summary.** Write `aidlc-docs/construction/u-1-foundations-and-data-access/code/business-logic-summary.md` — **markdown only**, per `code-generation.md` Step 11. Records what was generated, which approved artefact each part traces to, and which values remain open parameters.

- [x] **Step 5 — API Layer Generation.** Generate **C-15** — `GlobalExceptionFilter.catch(exception, host): void` — and the fixed typed-error map. The five-step algorithm is `business-logic-model.md` §5.1; the six-error map is §5.2; the payload `{ code: string, message: string, field?: string }` is §5.3; the fail-closed generic failure is §5.4; the validation pipe's 422 is §5.5. **C-15 is the API-layer surface U-1 owns** — `components.md` C-15 records that *"the status code is chosen in exactly two places"*, the HTTP boundary and C-15, and **no domain rule and no repository ever chooses one** (`business-rules.md` §3.1). **Stories: E-06-S13** (QA-246's `*(runtime)*` surface — logs hold no passwords or tokens), **E-06-S14** (QA-250's 403).

- [x] **Step 6 — API Layer Unit Testing.** Generate U-1's own unit tests for C-15 — one example-based assertion per row of the fixed typed-error map, plus the validation pipe's 422 and the generic failure's fail-closed shape. **`business-rules.md` §1 row 11** is the boundary condition. **The mapping is a fixed table, so its correctness is an example-based assertion per row** — `testable-properties-register.md` §4, C-15's marker. **Stories: E-06-S13, E-06-S14.**

- [x] **Step 7 — API Layer Summary.** Write `aidlc-docs/construction/u-1-foundations-and-data-access/code/api-layer-summary.md` — **markdown only**.

- [x] **Step 8 — Repository Layer Generation.** Generate **C-14** — the six repositories and their **24 accessor rows**, exactly as `component-methods.md` §15 lists them and `domain-entities.md` §3.1–§3.6 gives their signatures: `UserRepository` (6), `LeaveTypeRepository` (1), `LeaveRequestRepository` (7), `LeaveBalanceRepository` (5), `LeaveRequestYearSplitRepository` (3), `LeaveTemplateRepository` (2). **There is no delete accessor** — `domain-entities.md` §3.3: *"The absence is the enforcement of INV-9."* **No generic `update(entity)`, no query builder, no arbitrary query** — `tech-stack-decisions.md` §3, `unit-of-work.md` §6.3.1 row 9. **A repository does not translate a constraint violation into a typed domain error** — `business-rules.md` §2.3. **A repository never opens, commits or rolls back a transaction** — `business-logic-model.md` §3. **Stories: all five.**

- [x] **Step 9 — Repository Layer Unit Testing.** Generate U-1's own unit tests for C-14 — the twelve boundary conditions that are accessor facts: `business-rules.md` §1 rows 6, 9, 10, 12, plus the locking accessor and the single deduction accessor. **These tests reach a database by design** — a repository's contract *is* the I/O. `component-dependency.md` §11 constraint 7 requires no database only for **`domain/`** tests, and U-1 generates no `domain/` file. **Stories: all five.**

- [x] **Step 10 — Repository Layer Summary.** Write `aidlc-docs/construction/u-1-foundations-and-data-access/code/repository-layer-summary.md` — **markdown only**. Records the 24 accessors generated, the absence of a delete accessor, and the §18-vs-§15 count discrepancy carried forward unchanged — §6.5.

- [x] **Step 11 — Frontend Components Generation.** **NOT APPLICABLE — recorded 2026-12-17, not skipped.** U-1 owns no `web/` component. W-1 … W-5 are U-8's (`unit-of-work.md` §5.3). **No `web/` file was generated by U-1.**

- [x] **Step 12 — Frontend Components Unit Testing.** **NOT APPLICABLE — recorded 2026-12-17.** Same reason. **No `web/` test was generated by U-1.**

- [x] **Step 13 — Frontend Components Summary.** **NOT APPLICABLE — recorded 2026-12-17.** Same reason. **No `web/` summary was written by U-1.**

  **The obligation is transferred, not discharged.** The Automation Friendly Code Rules — `data-testid` on interactive elements, `{component}-{element-role}` naming, no dynamic IDs, stable values — **bind at U-8's plan** (§2.5). They are recorded as N/A at this unit and are **not waived**. The same is true of the `web/` part of instruction 6 of the user's Step 7 approval — *"Keep frontend and backend integrated; do not leave the frontend as a placeholder"* — which U-8 and U-9 owe, not U-1.

- [ ] **Step 14 — Database Migration Scripts.** **HELD — see §6.1.** The workflow's Step 2 triggers this step *"if data models exist"*, and **six data models exist**. But `business-logic-model.md` §8, `business-rules.md` §7, `nfr-requirements.md` §10, `nfr-design-patterns.md` §6, `deployment-architecture.md` §5, `shared-infrastructure.md` §11, `unit-of-work.md` §5.6 and §6.3.1 **all** record that migration **creation and application remain under the user's control**. This is **Open Item 31 item 5**, already open and undecided. **This plan does not resolve it and does not assign migration authorship to U-1.** The **shapes** the migrations must produce are already documented and approved at `business-logic-model.md` §6 — six tables, their keys, their column-type rules and the `manager_id` shape. **No migration file is created by this plan or by any step in it as currently written.**

- [x] **Step 15 — Documentation Generation.** `README.md` at the workspace root was updated on 2026-12-17. It previously read *"No application code has been written; the project is at the start of the Inception stage"* — a statement that became false when Step 1 ran. It now records the layout including `api/`, `web/` and `e2e/`, what U-1 generated, the **99 passing assertions**, how to run the suite, and the two things that do not exist — **no migration and no seed**. **U-1 did not author the OpenAPI document.** NFR-01 requires one, and **D-UG-01 assigns its initial authorship to U-3** (`unit-of-work-dependency.md` §3.3). **No approved decision fixes its file path** — `unit-of-work.md` §5.6. U-1's plan claims neither.

- [x] **Step 16 — Deployment Artifacts Generation.** **EXECUTED 2026-12-17.** **Authored by U-1 under D-CG-01** — the user decided the authoring unit on 2026-12-17 (§6.2, §6.6).

  **What was generated.** `api/Dockerfile` — a two-stage build on **`node:26-alpine`**, production dependencies only in the runtime stage, running as the image's non-root `node` user, with no migration step. `docker-compose.yml` — the `api` and `db` services, the named volume, and no `ports:` on `db` at all, which satisfies constraint 5 outright. A workspace-root `.env.example` carrying every setting the stack reads (NFR-05).

  **Every value inside the two files is now the user's decision.** D-CG-08 fixed the base images; **D-CG-09 fixed the five remaining values** (§6.6). Nothing in either file is a placeholder, and no `<<<OPEN>>>` marker remains.

  | Value | Decision | Source of the obligation |
  |---|---|---|
  | The `api` base image | **`node:26-alpine`** | D-CG-08 |
  | The `db` base image | **`postgres:19-alpine`** | D-CG-08 |
  | The published `api` host port | **`3001`** | **D-CG-09** |
  | The volume's **name** | **`leave_data`** | **D-CG-09** |
  | The database name | **`acme_leave`** | **D-CG-09** |
  | The database user | **`acme_leave_app`** | **D-CG-09** |
  | The database password | **environment variable only — never hardcoded** | **D-CG-09** · SECURITY-09 · NFR-05 |

  **The password is written in exactly one place.** `docker-compose.yml` composes `DATABASE_URL` from the three `POSTGRES_*` variables rather than declaring a fourth variable that would duplicate the secret. The root `.env.example` leaves `POSTGRES_PASSWORD` blank; `.env` supplies it and is git-ignored.

  **The mount path `/var/lib/postgresql/data` is not a project choice** — it is the PostgreSQL image's own documented data directory, and overriding it would break the image. The three `POSTGRES_*` variable names are likewise the image's required interface, not a project choice. Neither was put to the user, and neither needed to be.

  **`web` is not declared.** U-1 owns no `web/` component; W-1 … W-5 are U-8's. Declaring a service whose build context does not exist would make `docker compose up` fail, so U-8 appends it when it generates that part. **NFR-04's "one command starts the stack" holds for the two services that exist.**

  **Not generated, because no approved source fixes them:** a container resource limit (RESILIENCY-09 requires the discipline, no value), a healthcheck (RESILIENCY-06 requires the probe, no endpoint path is fixed), and a named network or subnet (`shared-infrastructure.md` §11 — the Compose default provides the one network the topology requires).

  **Validation performed 2026-12-17.** `docker compose config` parses the file cleanly with no warnings once the values are supplied, and resolves `DATABASE_URL` to `postgresql://acme_leave_app:***@db:5432/acme_leave`. Every `COPY` source in the Dockerfile exists and is not excluded by `.dockerignore`. `npm ci --omit=dev` resolves. A clean `nest build` emits `dist/main.js` with no spec files, matching `start:prod`. **Every module the built output requires is declared under `dependencies`, not `devDependencies`** — verified by reading the emitted `require()` calls, so the runtime stage's `--omit=dev` install cannot strip one. **The Docker daemon was not running, so the image was not built and no container was started** — see §6.7.

  **A SECURITY-09 defect was found and fixed in the same step.** `api/.env.example` previously carried `DATABASE_URL=postgresql://leave_app:change-me@db:5432/leave_management` — **a usable default credential in a committed file**, which SECURITY-09 forbids and which `shared-infrastructure.md` §11 records as *"allocated and unaddressed."* Both `.env.example` files now carry no usable password. A scan of the tree for hardcoded credentials returns nothing. **Whether the seed passwords themselves constitute default credentials remains Open Item 31 and is not resolved here.**

  **Stories: none** — no story's acceptance criterion is satisfied by a deployment file.

- [x] **Step 17 — PBT steps.** **Executed 2026-12-17 — U-1 owns no property, so no PBT test was generated.** Under `testable-properties-register.md` §7 and `property-based-testing.md` §Enforcement Integration. **C-14 and C-15 are both marked *"No PBT properties identified"* in the Register §4, with rationales** — C-14's round-trip is the I/O itself, which PBT-02's own text excludes; C-15's mapping is a fixed table, which has no input space to generate over. **The step ran, is scoped to what U-1 owns, and generated no PBT test for a property owned by another unit.** Full assessment at §7.

  **What Step 17 did produce:** `fast-check` is **declared in `api/package.json`** (Step 1a, D-CG-02), which is **PBT-09's second verification criterion** — *"The framework is included in project dependencies (`package.json`, etc.)"* — discharged for this unit at Generation. **The version was not invented**: `tech-stack-decisions.md` §4.4 and `shared-infrastructure.md` §11 both record *"The `fast-check` version — no dependency file is written at this stage"* as an open parameter, so the manifest declares a **caret range** (`^3.22.0`) that the registry resolves; the installed version is **3.23.2** and `package-lock.json` pins it. The framework is present for the units that own properties — **U-2 (P-1 … P-5, P-8, P-10), U-3 (P-6), U-5 (P-9) and U-7 (P-7)** — and **the PBT-01 criterion-4 obligation for each of those units remains open** and is not discharged by U-1.

### 3.2 Story mapping references

| Story | Title | ACs | Checkpoints | Which steps touch it | Story traces to |
|---|---|---|---|---|---|
| **E-01-S5** | Have my leave year run from 1 January to 31 December | 2 | QA-019, QA-020 | 2, 3, 8, 9, 10 | FR-10 · SR-02 · BR-2 |
| **E-01-S7** | Start each new year with the opening balance, keeping last year's as history | 4 | QA-026, QA-027, QA-028, QA-029 | 2, 3, 8, 9, 10 | FR-10 · SR-06 · BR-6 |
| **E-06-S11** | Sign in with the seeded accounts and no others | 5 | QA-232, QA-233, QA-234, QA-235, QA-236 | 2, 3, 8, 9, 10 | FR-08 · SR-17 · BR-17 · REL-1 |
| **E-06-S13** | Have my password stored only as a hash, never in plain text | 5 | QA-242, QA-243, QA-244, QA-245, QA-246 | 2, 3, 5, 6, 7, 8, 9, 10 | FR-08 · mentor Build 5 · mentor Build 6 |
| **E-06-S14** | Have my team assignment fixed in the seed data, with no runtime change | 4 | QA-247, QA-248, QA-249, QA-250 | 2, 3, 5, 6, 7, 8, 9, 10 | FR-08 · SR-17 · REL-1 · BR-17 |
| | **5 stories** | **20** | **20** | | |

**The 20 checkpoints are named here for traceability only.** Per §1.4 they run in **U-9**, not in U-1. **This plan creates no checkpoint test, renumbers none and redefines none.**

### 3.3 The seed — shaped by U-1, created and applied under the user's control

`business-logic-model.md` §7 records the seed's shapes as U-1's and states that *"Its creation and application remain under the user's control."* Five of U-1's twenty checkpoints carry the `*(seed)*` surface, and every one of them runs in U-9.

**No step in this plan creates, applies or runs a seed.** The seed's shapes — the three leave types, one HR officer and eight managers plus the demo employees, the fixed `manager_id` tree, the opening balance rows at Annual 10 / Sick 10 / Casual 5, and the `en`/`bn` template set — are already documented and approved at `business-logic-model.md` §7.1. **The seed's creation and application remain under the user's control**, exactly as for the migrations — §6.1.

---

## 4. Step 3 — Unit generation context

### 4.1 Stories implemented by this unit

**Five stories, 20 acceptance criteria** — §3.2. All five are assigned to U-1 by `unit-of-work-story-map.md` §2 with component **C-14**. Four of the five name C-14 alone; **E-06-S13** additionally exercises C-15's fail-closed behaviour through QA-246's `*(runtime)*` surface, and **E-06-S14**'s AC-4 exercises the 403 through QA-250.

### 4.2 Dependencies on other units and services

| Direction | Unit | What | Source |
|---|---|---|---|
| **Upstream** | *(none)* | U-1 depends on nothing | `unit-of-work.md` §3.1 · `unit-of-work-dependency.md` §4.3 — *"Can start once: **Immediately**"* |
| **Downstream** | **U-3** | The six repositories' accessors named and shaped; the entity mapping and row shapes; **C-15's error payload shape and status-code mapping** | `unit-of-work-dependency.md` §3.1 |
| **Downstream** | **U-4** | The repositories; `LeaveRequestRepository.insert`, `listByEmployee`, `listAll`; `LeaveRequestYearSplitRepository.insertMany`, `listByRequest`; `LeaveBalanceRepository.find` | `unit-of-work-dependency.md` §4.3 · `component-methods.md` §15 |
| **Downstream** | **U-5** | **`LeaveBalanceRepository.findForUpdate`** and **`incrementUsedDays`** — the two accessors T-2 depends on | `unit-of-work-dependency.md` §4.3 · `tech-stack-decisions.md` §3 |
| **Downstream** | **U-6** | `LeaveBalanceRepository.listAll`; `LeaveRequestRepository.listAll` | `component-methods.md` §15 |
| **Downstream** | **U-7** | `LeaveTemplateRepository.findForType`, `findGeneric`; the retained request record | `component-methods.md` §15 · `unit-of-work-dependency.md` §4.3 |
| **Downstream** | **U-9** | The assembled stack, with migrations applied and seed loaded | `unit-of-work-dependency.md` §4.3 |

### 4.3 Expected interfaces and contracts

**The six repositories and their 24 accessors** — `component-methods.md` §15, signatures at `domain-entities.md` §3.1–§3.6:

| Repository | Accessors | The two that carry a name beyond a plain read |
|---|---|---|
| `UserRepository` | `findById(id)`, `findByEmail(email)`, `findDirectReports(managerId)`, `findSubordinateManagers(managerId)`, `findLineManager(userId)`, `insert(user)` | `insert` is **used only by the seed**, not by any endpoint |
| `LeaveTypeRepository` | `listAll()` | — |
| `LeaveRequestRepository` | `insert(request)`, `findById(id)`, `listByEmployee(employeeId, query)`, `listByTeam(employeeIds, query)`, `listAll(query)`, `updateDecision(requestId, status, decidedById, decidedAt, comment)`, `updateStatus(requestId, status)` | **No delete accessor** — the absence is the enforcement of INV-9 |
| `LeaveBalanceRepository` | `find(employeeId, leaveTypeId, leaveYear)`, `findForUpdate(employeeId, leaveTypeId, leaveYear)`, `listByEmployee(employeeId, query)`, `listAll(query)`, `incrementUsedDays(balanceId, days)` | **`findForUpdate`** takes the row lock T-2 needs · **`incrementUsedDays`** is the single deduction path |
| `LeaveRequestYearSplitRepository` | `insert(split)`, `insertMany(splits)`, `listByRequest(requestId)` | — |
| `LeaveTemplateRepository` | `findForType(leaveTypeId, locale)`, `findGeneric(locale)` | `findGeneric` reads the null-`leave_type_id` row |

**The shared value types U-1 publishes** — `domain-entities.md` §4, fixed once at `component-methods.md` §1.1: `Actor` `{ id, role }` · `WorkingDate` · `LeaveYear` · `Instant` · `PagedQuery` `{ page, pageSize, ...filters }` · `PagedResult<T>` `{ items, page, pageSize, total }` · `DomainError`. **`Money` is not used** — the system counts days.

**The six typed errors and their fixed statuses** — `component-methods.md` §1.2, `domain-entities.md` §4.1: `UnauthenticatedError` **401** · `ForbiddenRoleError` **403** · `NotFoundError` **404** · `ValidationError` **422** · `ConflictError` **409** · `UnprocessableError` **422**. **The 409 is shared by three distinct reasons**, and the reason code distinguishes them in the payload.

**The error payload** — `{ code: string, message: string, field?: string }`. `field` is present **only** on the 422 cases; absent on a 404 and on a 409. `code` is the **reason code**, never a status code.

**The seven conventions every signature obeys** — `component-methods.md` §1: (1) no method returns a database row directly to a controller; (2) a refusal throws a typed domain error, and the status code is never chosen inside a domain rule; (3) only the HTTP boundary component and C-15 choose a status code; (4) a working date is a `date`; (5) a point in time is `timestamptz`, UTC on storage; (6) every list method takes a paged query and returns `{ items, page, pageSize, total }`; (7) every method that touches a request or a balance receives the `Actor` explicitly — **there is no ambient "current user"**.

### 4.4 Database entities owned by this unit

**All six. U-1 owns the entity mapping for the whole system.** `domain-entities.md` §1, from SRS §3 and `application-design.md` §4.1.

| Entity | PK | The constraints the store enforces |
|---|---|---|
| **User** | `uuid` | `email` unique, not null · `manager_id ≠ id` storage-level CHECK · `manager_id` required for `EMPLOYEE`, optional for `MANAGER`, **must be null** for `HR_OFFICER` |
| **LeaveType** | `uuid` | `code` unique, not null · **exactly three** rows, fixed at runtime, no write path |
| **LeaveRequest** | `uuid` | `end_date ≥ start_date` · `working_days ≥ 0` · **no delete path** |
| **LeaveBalance** | `uuid` | `(employee_id, leave_type_id, leave_year)` unique · `opening_days ≥ 0` · `used_days ≥ 0` |
| **LeaveRequestYearSplit** | `uuid` | `(leave_request_id, leave_year)` unique · `working_days ≥ 0` · `balance_id` not null |
| **LeaveTemplate** | `uuid` | `(locale, leave_type_id)` unique **plus the separate null-half constraint** |

**The null-half constraint is stated separately and must not be dropped.** `business-logic-model.md` §4.3: a plain unique index over `(locale, leave_type_id)` treats `NULL` as distinct from every other value, so it would permit several generic templates for one locale. *"Without it, two generic English templates could both be seeded and the render would have no defined way to choose between them."*

**Every primary key is `uuid`.** Every timestamp column is `timestamptz` storing UTC. A working date is a `date`. `business-logic-model.md` §6.2.

**There is no seventh entity.** No session table, no token denylist, no refresh-token mechanism — `deployment-architecture.md` §4, `component-dependency.md` §11 constraint 12.

### 4.5 Service boundaries and responsibilities

| # | Responsibility | Source |
|---|---|---|
| 1 | Expose, per repository, **only the accessors its module needs** — no generic `update(entity)`, no general-purpose query builder | `components.md` C-14 |
| 2 | Expose **`find for update`** on the balance repository — the row lock T-2 needs | `components.md` C-14 |
| 3 | Expose **`increment used_days`** on the balance repository — the single write path | `components.md` C-14 · `services.md:248` |
| 4 | Know the **shape** of a row and how to lock it, and **no business rule** | `components.md` C-14 |
| 5 | Map a typed domain error to its status code | `components.md` C-15 responsibility 1 |
| 6 | Produce the error payload, naming the offending field where there is one | `components.md` C-15 responsibility 2 |
| 7 | **Fail closed** — an unhandled error produces a generic failure, never a stack trace or a database message | `components.md` C-15 responsibility 3 · SECURITY-05, SECURITY-15 |
| 8 | Apply the validation pipe's **422** for malformed input | `components.md` C-15 responsibility 4 |

**The four logical components are in-process inside `api`** — `nfr-design/logical-components.md` §1, §2: the connection pool (the only pool in the system), the migration runner (**invoked, not scheduled**), the health probe (shallow and deep, **no path fixed**), and the log sink (the single log boundary for all nine units). **None is a separate service, none is a sidecar, and none is a fourth container.**

**The boundary U-1 does not cross.** `business-rules.md` §5: *"U-1 owns the accessor; **U-5 owns the call**."* `incrementUsedDays` is called from **exactly one place** — S-5's `approve`. *"U-1 never calls the accessor. Nothing in this unit decides when a deduction happens."*

---

## 5. Step 4 — This document

Saved at `aidlc-docs/construction/plans/u-1-foundations-and-data-access-code-generation-plan.md`, as `code-generation.md` Step 4 requires. It carries step numbering, unit context, dependencies, story traceability and the generation context. **It is executable step by step, and it is the single source of truth for U-1's Code Generation.**

**At the time Step 4 ran, no other file had been created.** Generation has since run the steps marked `[x]` in §3.1, and their files are recorded in the summary artefacts under `aidlc-docs/construction/u-1-foundations-and-data-access/code/`. **No approved artefact has been modified.**

---

## 6. Items where the workflow and the approved artefacts disagree

**This section held three items. The user resolved two of them on 2026-12-17 — D-CG-01 (§6.2) and D-CG-02 (§6.3). The remaining one, migration authorship (§6.1), is still held.** The user's third decision, **D-CG-03**, resolved a separate matter that sat at §2.3 — the `api/src/` convention — and is recorded at §6.6 with the other two. **Six further decisions, D-CG-04 … D-CG-09, were made after the Step 7 approval and are also recorded at §6.6.** Each entry below records what the workflow says, what the approved artefacts say, and where the matter now stands.

### 6.1 Migration authorship — Open Item 31 item 5 — STILL HELD

| The workflow says | The approved artefacts say |
|---|---|
| `code-generation.md` Step 2: *"Database Migration Scripts (if data models exist)"* — **six data models exist, so the step is triggered** | `business-logic-model.md` §8 · `business-rules.md` §7 · `nfr-requirements.md` §10 · `nfr-design-patterns.md` §6 · `deployment-architecture.md` §5 · `shared-infrastructure.md` §11 · `unit-of-work.md` §5.6 and §6.3.1 — **creation and application remain under the user's control** |

`unit-of-work.md` §6.3.1's closing line: *"**Migration application is out of scope for U-1's validation.** Q3's answer keeps creation and application under the user's control during Construction."*

**This is Open Item 31 item 5, already recorded and undecided. The user's three decisions of 2026-12-17 did not address it, and this plan does not resolve it.** Step 14 remains held. **This plan does not assign migration authorship to U-1 and does not create a migration file.** The **shapes** are already approved at `business-logic-model.md` §6.

### 6.2 Deployment-artifact authorship — RESOLVED by D-CG-01

| The workflow says | The approved artefacts say |
|---|---|
| `code-generation.md` Step 2: *"Deployment Artifacts Generation"* · Completion Criteria: *"Deployment artifacts generated"* | **No approved source names the unit that authors the Dockerfile or the compose file.** `deployment-architecture.md` §3 records that U-1 adds *"no container, no port, no network, no queue, no cache, no worker and no configuration value."* U-2's `deployment-architecture.md` line 128: *"The unit contributes nothing to it."* U-3, U-5, U-6, U-7 and U-9 each record that they contribute none of it |

**Raised here for the first time as Open Item 37, because Code Generation (Planning) is the first stage at which the workflow's own step list is laid against the approved artefacts.** **The user decided on 2026-12-17: U-1 authors both — D-CG-01 (§6.6).** Step 16 is no longer held. **What D-CG-01 assigns is authorship of the two files, not any value inside them.** The values inside them were decided separately and afterwards — the base images by **D-CG-08**, the published host port, the volume's name, the database name, the database user and the password's handling by **D-CG-09** (§6.6). The container resource limit, the health-endpoint path and the network name remain open parameters under §8.

### 6.3 The dependency manifest's authoring unit — RESOLVED by D-CG-02

`tech-stack-decisions.md` §4.4 assigns PBT-09's dependency criterion to Code Generation, and `shared-infrastructure.md` §7 records *"The dependency file is Code Generation's."* **Neither names a unit.**

**The user decided on 2026-12-17: U-1 authors `api/package.json` — D-CG-02 (§6.6).** Step 1a is no longer held. **PBT-09's second verification criterion — *"The framework is included in project dependencies (`package.json`, etc.)"* — is now assignable**, and `fast-check` is declared by U-1's manifest. **The criterion is still not satisfied by planning**; it is satisfied when Step 1a runs at Generation.

### 6.4 The test-runner choice — RESOLVED by D-CG-05

`unit-of-work.md` §5.6, `execution-plan.md`, `shared-infrastructure.md` §7 and `tech-stack-decisions.md` §4.5 all record **Jest or Vitest** as a Construction-stage implementation detail, not chosen. **Steps 3, 6 and 9 need a runner to be executable.** This plan recorded the dependency and did not choose one. **The user decided on 2026-12-17: Jest — D-CG-05 (§6.6).** The three U-1 suites run under `jest` + `ts-jest` + `@nestjs/testing`, declared by `api/package.json` under D-CG-02.

### 6.5 The accessor count — carried forward unchanged

`component-methods.md` §18 states *"6 repositories, 21 accessors"*; §15's own tables list **24** (6 + 1 + 7 + 5 + 3 + 2). `domain-entities.md` §3.7 and `business-logic-model.md` §2.2 both record the discrepancy and refuse to reconcile it. **This plan generates all 24 rows as §15 states them** and modifies neither approved artefact. Correcting §18's figure is **the user's decision**. **Not addressed by D-CG-01, D-CG-02 or D-CG-03.**

### 6.6 The user's nine decisions — D-CG-01 … D-CG-09

**D-CG-01, D-CG-02 and D-CG-03** were presented at the close of the planning stage as the minimum decisions the plan could not make for itself, and answered by the user on **2026-12-17**. **D-CG-04 … D-CG-07** were put to the user after the Step 7 approval, because each was recorded as an open parameter in a named approved artefact and each blocked named steps. **D-CG-08** was given by the user during Step 16, unprompted. **D-CG-09** was given by the user when approving the Step 15 completion message. **Every one of the nine assigns an authoring unit, fixes a path convention, names a library or fixes a value; none creates a requirement, a rule, an entity, a field, an endpoint, a story, a criterion or a checkpoint.**

| ID | The question put to the user | The user's decision | What it unblocks | What it does not decide |
|---|---|---|---|---|
| **D-CG-01** | Which unit authors the Dockerfile and the compose file? (Open Item 37 — no approved source named one) | **U-1 authors both** | **Step 16** — no longer held. NFR-04's *"the Dockerfile and compose file must build"* becomes an assignable obligation | Every value inside the two files — base image, tag, port, network name, volume, resource limit. All remain open parameters under §8 |
| **D-CG-02** | Which unit authors the dependency manifest? (`tech-stack-decisions.md` §4.4 and `shared-infrastructure.md` §7 both say Code Generation's, neither names a unit) | **U-1 authors `api/package.json`** | **Step 1a** — no longer held. PBT-09's second verification criterion becomes satisfiable, and `fast-check` has a home | The lock file's content and the scanner/SBOM tooling — both remain SECURITY-10 obligations under **Open Item 32** |
| **D-CG-03** | Does the rules file's `src/` segment sit inside `api/` (`api/src/persistence/`) or get absorbed (`api/persistence/`)? (`unit-of-work.md` §5.2 applies the pattern inside D-P1-01 but does not say) | **`api/src/` and `api/tests/`** | **Steps 1, 2, 3, 5, 6, 8, 9** — every path in §2.2 is now fixed. **The convention is set for U-2 … U-9 as well** | The file paths *inside* `persistence/` and C-15's sub-segment `common/errors/` — both remain this plan's placement choices, approved with the plan at Step 7 |
| **D-CG-04** | Which data-access library? (`tech-stack-decisions.md` §10 — open parameter) | **TypeORM** — `@nestjs/typeorm`, `typeorm`, `pg` | **Steps 1a, 2, 8, 9** — the entity mapping, the six repositories, the row lock and the atomic `UPDATE` | **The migration tool** — migration creation and application remain the user's (Open Item 31 item 5). `synchronize` and `migrationsRun` are both `false` |
| **D-CG-05** | Which test runner? (`unit-of-work.md` §5.6 · `execution-plan.md` · `shared-infrastructure.md` §7 · `tech-stack-decisions.md` §4.5 — Jest or Vitest, unchosen) | **Jest** — `jest`, `ts-jest`, `@nestjs/testing` | **Steps 3, 6, 9** — all three U-1 suites are executable | The coverage thresholds — those are NFR-17's, measured at Build and Test |
| **D-CG-06** | Which validation library? (`tech-stack-decisions.md` §10 — open parameter) | **`class-validator` + `class-transformer`** | **Step 5** — the validation pipe's 422 branch, which C-15 reads | The DTO shapes themselves — those belong to the units that own the endpoints (U-3 … U-7) |
| **D-CG-07** | Four open implementation parameters (`domain-entities.md` §6 · `business-logic-model.md` §5.4, §8 · `nfr-requirements.md` §10 · `infrastructure-design.md` §10) | **uuid v4 application-generated (`crypto.randomUUID`)** · **default `pageSize` 20, maximum 100** · **generic failure HTTP 500, `{ code: "INTERNAL_ERROR", message: "An unexpected error occurred" }`** · **env vars `DATABASE_URL`, `PORT`, `NODE_ENV`** | **Steps 1, 2, 5, 6, 8, 9** — the primary-key strategy, the paging bounds, C-15's generic branch and the configuration surface | The hashing algorithm, the connection-pool size, the health-endpoint path, the CORS origin and every other §8 open parameter |
| **D-CG-08** | Which base images? (`shared-infrastructure.md` §11 · `infrastructure-design.md` §10 — SECURITY-09 requires a current, supported version and SECURITY-10 forbids `latest`; no approved source names one) | **`node:26-alpine` for `api` · `postgres:19-alpine` for `db`** | **Step 16** — the Dockerfile and the compose file's `db` service can now be written. Both tags verified present on Docker Hub; neither is `latest` | Every other value inside the two files — the published host port, the volume's name, the database name and user, the resource limit, the network name |
| **D-CG-09** | Five deployment values (`deployment-architecture.md` §10 · `shared-infrastructure.md` §11 — no approved source names any of them) | **`api` host port `3001`** · **volume `leave_data`** · **database `acme_leave`** · **user `acme_leave_app`** · **password from an environment variable only, never hardcoded** | **Step 16 in full** — the compose file carries no placeholder and no `<<<OPEN>>>` marker, and `docker compose config` resolves a complete `DATABASE_URL` | The container resource limit, the health-endpoint path, the network name and subnet, the log destination, the backup schedule — all still open under §8 |

**Migration authorship was deliberately not among them.** It is Open Item 31 item 5, already open, and the user's Step 7 approval expressly kept Step 14 under the user's own control.

**U-1 is the first unit generated, so D-CG-01 … D-CG-09 set precedents that U-2 … U-9 inherit.** None of them alters an approved artefact: `unit-of-work.md`, `component-methods.md`, `component-dependency.md`, `requirements.md` and every Gate A–H artefact are unchanged.

### 6.7 The Docker daemon was not running during Step 16 — the limitation is recorded, not worked around

**NFR-04 requires that `docker compose up` starts the stack and that the Dockerfile and compose file build.** Step 16 could not discharge the second half of that requirement, because the Docker daemon was unavailable on this machine for the whole of the step:

```
docker --version   →  Docker version 29.9.2, build 7a0d16f
docker info        →  failed to connect to the docker API at
                      npipe:////./pipe/dockerDesktopLinuxEngine:
                      The system cannot find the file specified.
```

**No image was built and no container was started.** This is stated plainly rather than papered over: a plan that marked Step 16 complete without saying so would be claiming a validation it did not perform.

**What was validated instead, for real:**

| Validated | How | Result |
|---|---|---|
| The compose file's syntax and interpolation | `docker compose config` — which parses and resolves **without** a daemon | Clean, no warnings, once the values are supplied. Resolves `DATABASE_URL` to `postgresql://acme_leave_app:***@db:5432/acme_leave`, `published: "3001"`, volume `leave_data` → `project-1-leave-management_leave_data`, network `project-1-leave-management_default`, and **no `ports:` on `db`** |
| The Dockerfile's `COPY` sources | Read each path against the file tree and against `.dockerignore` | All present; none excluded |
| The runtime stage's dependency install | `npm ci --omit=dev` | Resolves |
| The build output the `CMD` expects | A clean `nest build` | Emits `dist/main.js` with no `*.spec.js`, matching `start:prod` |
| The runtime stage's `--omit=dev` safety | Read the emitted `require()` calls in `dist/` | Every required module — `@nestjs/common`, `@nestjs/core`, `@nestjs/typeorm`, `reflect-metadata`, `typeorm` — is under `dependencies`, not `devDependencies` |

**The obligation is not discharged.** NFR-04's *"the Dockerfile and compose file must build"* remains owed, and it is owed at **Build and Test**, where a daemon is available. **Nothing in this plan claims the image builds.**

---

## 7. PBT compliance — `property-based-testing.md` PBT-01 … PBT-10

**Code Generation (Planning) enforces PBT-01 through PBT-10** (§Enforcement Integration). All rules are **blocking by default** (§Default Enforcement), and the extension runs in **Full** mode (D-P1-05), so Partial mode's advisory treatment does not apply.

### 7.1 The property list this plan references — PBT-01 criterion 4

**This plan references `aidlc-docs/construction/testable-properties-register.md` by path**, which is what PBT-01's fourth verification criterion requires: *"the property list is referenced during code generation planning."* **Criterion 4 is discharged for U-1 by this section.**

| ID | Component | Property | Category | **Owning unit** |
|---|---|---|---|---|
| **P-1** | C-9 Working-Day Engine | The year-split rows sum to the request's `working_days` | Invariant | **U-2** |
| **P-2** | C-9 Working-Day Engine | The year-split is stable across repeated computation | Idempotence | **U-2** |
| **P-3** | C-10 Balance Engine | The balance never goes negative after a valid transaction | Invariant | **U-2** |
| **P-4** | C-9 Working-Day Engine | The working-day count stays within the inclusive range | Invariant | **U-2** |
| **P-5** | C-11 Overlap Engine | Overlap detection is symmetric | Commutativity | **U-2** |
| **P-6** | C-1 Auth | `logout` applied twice yields the same result as once | Idempotence | **U-3** |
| **P-7** | C-13 Letter Rendering | A rendered letter renders back to the same fields, including Bangla text | Round-trip | **U-7** |
| **P-8** | C-12 Request Lifecycle | The overlap test's result is stable across repeated evaluation | Idempotence | **U-2** |
| **P-9** | C-6 Manager Decisions | The approval transaction's observable state after a second identical invocation matches the first | Idempotence | **U-5** |
| **P-10** | C-9 Working-Day Engine | The working-day count matches an enumerate-the-days oracle | Oracle | **U-2** |

**No property above is U-1's.** Every one belongs to U-2, U-3, U-5 or U-7. **A U-1 plan cannot plan another unit's test** — that would be planning work this unit does not own. **Each owning unit's own code generation plan must plan the PBT step for its own properties.** That obligation is **not discharged by this plan** and remains open for U-2, U-3, U-5 and U-7.

### 7.2 The markers carried forward — Register §4

**U-1's two components carry the markers, and the markers survive into this plan** as Register §7 requires:

| Component | Marker | Rationale (Register §4) |
|---|---|---|
| **C-14** Repositories | **No PBT properties identified** | `components.md` C-14 states *"No repository knows a business rule"* — it knows the shape of a row and how to lock it. A data-access layer's round-trip is **the I/O itself**, which the rule excludes: PBT-02 names *"Database write / read (for the data transformation layer, **not the I/O itself**)"* |
| **C-15** Error Handling | **No PBT properties identified** | It maps a typed error to a status code and a payload shape. **The mapping is a fixed table** (`component-methods.md` §1.2), and a fixed table has no input space to generate over. Its correctness is an example-based assertion per row |

**The other 11 component markers and the U-9 unit marker are recorded in the Register and are not restated here** — they belong to units whose plans have not been written.

### 7.3 The two categories recorded as not applicable

Register §2.1 records **Induction** and **Easy verification** as explicitly considered and not applicable — no component is recursive, and no component solves a search or optimisation problem. **Neither is N/A by omission.**

### 7.4 Rule-by-rule assessment at Code Generation (Planning)

| Rule | Status at this stage | Evidence |
|---|---|---|
| **PBT-01** Property identification | **Compliant at this stage** | Criteria 1–3 met by the user's D-PBT-03 / D-PBT-04 artefacts (`testable-properties-register.md` §3, §4, §8). **Criterion 4 discharged for U-1 by §7.1 of this plan**, which references the Register by path. The criterion-4 obligation for U-2, U-3, U-5 and U-7 remains open — §7.1 |
| **PBT-02** Round-trip | **N/A at U-1 — with the marker as evidence** | U-1 owns no round-trip property. C-14's round-trip is the I/O itself, which PBT-02's own text excludes. P-7 is U-7's |
| **PBT-03** Invariant | **N/A at U-1 — with the marker as evidence** | U-1 owns no invariant property. P-1, P-3, P-4 are U-2's. **U-1's twelve boundary conditions are row-shape facts enforced by the store**, not generated-input invariants — `business-rules.md` §2.1 |
| **PBT-04** Idempotence | **N/A at U-1 — with the marker as evidence** | U-1 owns no idempotent operation. P-6 is U-3's, P-9 is U-5's, P-2 and P-8 are U-2's |
| **PBT-05** Oracle | **N/A at U-1 — with the marker as evidence** | No reference implementation exists for a repository or an error map. P-10 is U-2's |
| **PBT-06** Stateful | **N/A at U-1 — with the marker as evidence** | U-1 manages no mutable state of its own. It opens no transaction and holds no state machine — `business-logic-model.md` §3. P-9's state machine is U-5's |
| **PBT-07** Generator quality | **N/A at U-1 — binds at Generation for the owning units** | No PBT exists at U-1, so no generator is written here. The rule binds when U-2's, U-3's, U-5's and U-7's tests are generated |
| **PBT-08** Shrinking and reproducibility | **Obligation allocated; binds at Generation and Build and Test** | No PBT exists at U-1 to shrink. The rule's CI clause binds at Build and Test |
| **PBT-09** Framework selection | **Compliant — discharged at Generation** | `fast-check` is selected and recorded at `tech-stack-decisions.md` §4.1. **The second verification criterion — *"The framework is included in project dependencies (`package.json`, etc.)"* — was assigned to Code Generation by §4.4 of that artefact, D-CG-02 assigned the authoring unit to U-1 (§6.3, §6.6), and Step 1a ran on 2026-12-17: `fast-check` is declared in `api/package.json` and pinned by `package-lock.json`** |
| **PBT-10** Complementary strategy | **N/A at U-1 — binds at Generation** | U-1 writes example-based tests only, which is what the Register's C-15 marker prescribes. The rule's *"PBT must not be the sole test for any business-critical path"* binds where PBT exists |

**No blocking PBT finding is raised by this plan.** Every N/A above carries the Register's own marker as its rationale, which is what §Blocking PBT Finding Behavior requires: *"If a PBT rule is not applicable to the current project or unit… mark it as **N/A** in the compliance summary — this is not a blocking finding."*

### 7.5 The Register's category roll-up — corrected 2026-12-17, at the user's direction

This plan reported an internal contradiction in `testable-properties-register.md`: its §2 roll-up disagreed with its own §3 per-property rows on **P-2**, **P-5** and **P-8**. **The user directed on 2026-12-17 that it be corrected, preserving the approved property meanings.** It has been, and the correction is recorded at Register §2.2.

| Property | §2 said | §2 now says | §3 said and still says | Decided by |
|---|---|---|---|---|
| **P-2** | Invariant | **Idempotence** | Idempotence | *"stable across repeated computation"* — `nfr-design-patterns.md` §7.4 row 2 |
| **P-5** | Invariant **and** Commutativity | **Commutativity** | Commutativity | *"symmetric"* — §7.4 row 5, the symmetric half |
| **P-8** | Invariant | **Idempotence** | Idempotence | *"stable across repeated evaluation"* — §7.4 row 5, the stable half |

**§3 was correct throughout and is byte-unchanged.** The correction touched §2's two roll-up rows and added §2.2, which records what changed, what did not, and why. **No property meaning, source, component or marker was altered.**

**The distribution is now Round-trip ×1 · Invariant ×3 · Idempotence ×4 · Commutativity ×1 · Oracle ×1 = 10.** The previously stated distribution counted P-2 and P-8 twice and P-5 twice. §4.1's *"Categories used — 5 of 7"* and *"not applicable — 2 of 7"* are correct before and after.

**Effect on PBT-01 criterion 2: none.** Every property carried one of the rule's seven category names before the correction and still does.

**The §7.1 table in this plan already matched §3 and needed no change.** The §7.4 rule-by-rule assessment is unaffected — it cites P-1/P-3/P-4 as Invariant and P-2/P-8 as Idempotence, which is what the Register now says in both places.

---

## 8. What this plan does not decide

| Not decided | Why |
|---|---|
| **Migration authorship and application** | Open Item 31 item 5 — five approved artefacts keep creation and application under the user's control. §6.1 |
| **The test-runner choice** | **RESOLVED — Jest, D-CG-05.** §6.4 |
| **The data-access library** | **RESOLVED — TypeORM, D-CG-04.** §6.6 |
| **The validation library** | **RESOLVED — `class-validator` + `class-transformer`, D-CG-06.** §6.6 |
| **The `uuid` generation strategy** | **RESOLVED — application-generated uuid v4, D-CG-07.** §6.6 |
| **The default `pageSize` and its maximum** | **RESOLVED — 20 and 100, D-CG-07.** §6.6 |
| **The generic failure's literal status code** | **RESOLVED — HTTP 500 with the fixed payload, D-CG-07.** §6.6 |
| **The environment variable names for the database, port and mode** | **RESOLVED — `DATABASE_URL`, `PORT`, `NODE_ENV`, D-CG-07.** §6.6 |
| **The file paths inside `persistence/` and C-15's location** | `unit-of-work.md` §5.3 records that no approved document fixes them. This plan proposes them as placement choices, approved with the plan at Step 7 |
| **The §18 accessor count (21 vs 24)** | A correction to an approved Gate H artefact is the user's decision. §6.5 |
| **The hashing algorithm and work factor** | SECURITY-12 requires adaptive hashing; no approved value |
| **The transaction isolation level** | No approved value; the row lock is the approved mechanism |
| **The generic failure's literal status code** | A derivation from the fail-closed requirement, not an approved mapping — `business-logic-model.md` §5.4 |
| **The `uuid` generation strategy** | The ERD fixes the type; no approved source fixes the strategy |
| **The literal `code` strings of the three leave types** | Seed values with no approved value |
| **The number of demo employees** | D-P1-19 fixes one HR officer and eight managers; the employee count has no approved figure |
| **The environment variable names for the initial passwords** | D-P1-19 fixes the source; no approved source names a variable |
| **The connection-pool size, statement timeout and ceiling** | RESILIENCY-10 requires the timeout; no approved value |
| **The health-endpoint path** | RESILIENCY-06 requires the endpoint; no approved source fixes the path |
| **The log destination, retention period and alert channel** | SECURITY-03 and SECURITY-14 require the practice; no approved source fixes the values |
| **The volume's name, mount path and driver** | **RESOLVED for the name — `leave_data`, D-CG-09.** §6.6. **The mount path is not a project choice** — `/var/lib/postgresql/data` is the PostgreSQL image's own documented data directory, and overriding it would break the image. **The driver is still not named** — no approved source names one |
| **The published `api` host port** | **RESOLVED — `3001`, D-CG-09.** §6.6 |
| **The database name and user** | **RESOLVED — `acme_leave` and `acme_leave_app`, D-CG-09.** §6.6. The password is an environment variable only and is never hardcoded — SECURITY-09 |
| **The encryption-at-rest mechanism and certificate source** | SECURITY-01 requires the obligation; no approved source names a mechanism |
| **The backup schedule, retention and validation cadence** | RESILIENCY-12 requires the practice; no approved source fixes the numbers |
| **The index strategy** | SRS §1.2 reason 5 names the paged-list implementation; no approved source names an index |
| **The default `pageSize` and its maximum** | No approved value |
| **The base image and version tag** | **RESOLVED — `node:26-alpine` and `postgres:19-alpine`, the user's decision of 2026-12-17.** Neither is `latest`; both verified present on Docker Hub. §6.6 |
| **The dependency vulnerability scanner and SBOM tool** | SECURITY-10 requires them; no approved source names either |
| **The CORS origin value and the unit that writes it** | Open Item 31 item 4 — the policy is U-3's; no approved source assigns the literal value |
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **Production readiness** | D-P1-25 — completion is an acceptance state, not an operational state |
| **Coverage for `POST /api/auth/logout`** | **Open Item 25** — unchanged. This plan creates no story, criterion or checkpoint |
| **The seed-credentials question** | Open Item 31 item 1 — untouched |
| **The Gate F endpoint-coverage tables (sixteen vs seventeen)** | The user's call — `application-design.md` §8.3 |
| **Entry 86's timestamp** | Open Item 35 — the user's decision |
| **Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint** | This plan writes a plan, never a rule |

---

## 9. The obligations this plan carries but cannot discharge

| Obligation | Owed at | Source |
|---|---|---|
| **SECURITY-09** — no default credentials in configuration files, environment variables or IaC templates; production error responses generic with no stack trace; no sample or demo applications deployed; directory listing disabled; framework and runtime versions current and supported | **Code Generation (Generation)** and **Build and Test** | **Open Item 32.** A failure at either stage is a blocking security finding under `security-baseline.md` §Default Enforcement |
| **SECURITY-10** — the lock file exists and is committed; a dependency vulnerability scanning step is in CI/CD or documented in build instructions; no unused or abandoned dependencies; no `latest` or unpinned image tags in Dockerfiles or CI configs; dependencies from official or verified registries; an SBOM for production deployments | **Code Generation (Generation)** and **Build and Test** | **Open Item 32** |
| **PBT-09's dependency criterion** — `fast-check` included in project dependencies | **Code Generation (Generation)** | `tech-stack-decisions.md` §4.4. **Assigned to U-1 by D-CG-02** — §6.3, §6.6. Satisfied when Step 1a runs |
| **PBT-01 criterion 4 for U-2, U-3, U-5 and U-7** — each owning unit's plan must reference the Register and plan its own PBT steps | Each unit's Code Generation (Planning) | Register §7. §7.1 |
| **NFR-01** — the OpenAPI file committed, named `openapi`/`swagger`/`api-docs`, at most four folders deep, matching every endpoint | **U-3** under D-UG-01 | `requirements.md` NFR-01 · `unit-of-work-dependency.md` §3.3 |
| **NFR-04** — `docker compose up` starts the stack, and the Dockerfile and compose file must build | **U-1** under D-CG-01 — §6.2, §6.6. **The two files were authored at Step 16. The "must build" half is NOT discharged — the Docker daemon was not running, so no image was built. §6.7** | `requirements.md` NFR-04 |
| **NFR-17** — coverage report per part; API 80%, web 65% | Build and Test | `requirements.md` NFR-17 |
| **NFR-19, NFR-20** — complexity ≤ 15, under 5% duplication, no linter rule switched off | Code Generation (Generation) | `requirements.md` |
| **NFR-22** — no known high or critical holes; the lock file committed | Code Generation (Generation) | `requirements.md` NFR-22 |
| **NFR-29** — every line read before commit; **no AI tool as co-author** | Commit time | `requirements.md` NFR-29 |
| **The 20 approved checkpoints** | **U-9** | `unit-of-work.md` §6.2. §1.4 |

---

## 10. Step 5 — Summary of the unit plan

**Approach.** U-1 is the floor every other unit stands on, and it is generated first because it depends on nothing. Its generation is **structural, not behavioural**: it produces the entity mapping, the six row shapes, the six repositories with their 24 named accessors, and the single global error handler. **It produces no domain rule** — C-14 knows the shape of a row and how to lock it, and C-15 knows the error payload and the status map, and neither knows a business rule.

**Step sequence.** Seventeen steps, in the workflow's own order: project structure → dependency manifest → business logic (generation, testing, summary) → API layer (generation, testing, summary) → repository layer (generation, testing, summary) → frontend (**N/A**) → database migrations (**held**) → documentation → deployment artifacts → PBT steps. **Sixteen are executable as written; one is held** (Step 14, migration authorship — Open Item 31 item 5). **Steps 1a and 16 were held and are now assigned to U-1 by D-CG-02 and D-CG-01.**

**Story coverage.** Five stories, 20 acceptance criteria, 20 numbered checkpoints. **U-1 generates none of the 20 checkpoint tests** — all 20 run in U-9 under `unit-of-work.md` §6.2. U-1 generates **its own unit tests**, additional to the 261, for its twelve boundary conditions.

**Scope.** Six repositories · 24 accessors · six entities · six typed errors · one status-code map · one error payload · four in-process logical components. **No container, no port, no network, no queue, no cache, no worker, no configuration value, no seventh entity, no transaction, no domain rule.**

**PBT.** U-1 owns **no** property; both its components carry the Register's *"No PBT properties identified"* marker with a rationale, and the markers survive into this plan. **PBT-01 criterion 4 is discharged for U-1** by §7.1's reference to the Register by path. The criterion-4 obligation for U-2, U-3, U-5 and U-7 remains open.

**What is held.** **Step 14 in full** — migration authorship (Open Item 31 item 5, §6.1), which the user's Step 7 approval expressly kept under the user's own control, and which the user's Step 15 approval of 2026-12-17 restated: *"Keep Step 14 held. Do not create or apply migrations."* **That is the only held step.** Every other held matter has been decided: **D-CG-01 … D-CG-09 (§6.6)**. The §18 accessor count (§6.5) and the remaining open parameters in §8 are unresolved and unasked.

---

## 11. Step 6 — Approval prompt logged

`code-generation.md` Step 6: *"Before asking for approval, log the prompt with timestamp in `aidlc-docs/audit.md`. Include reference to the complete unit code generation plan. Use ISO 8601 timestamp format."*

**Logged as `audit.md` Entry 89** with the timestamp read from the system clock at the moment of writing, the user's complete raw input verbatim, and a reference to this plan by path. **The three decisions of 2026-12-17 and the plan amendments they required are logged as Entry 91.** **Appended only — `audit.md` was never overwritten**, per `core-workflow.md` lines 476–482.

---

## 12. Step 7 — CLOSED 2026-12-17

`code-generation.md` Step 7: *"Do not proceed until the user explicitly approves the unit code generation plan. Approval must cover the entire plan and generation sequence. If user requests changes, update the plan and repeat approval process."*

**The gate is closed.** The user's approval of **2026-12-17** covers the entire plan and the generation sequence — *"I explicitly approve the complete U-1 Code Generation Plan as presented, including all documented scope, decisions D-CG-01, D-CG-02, D-CG-03, and the generation sequence."* The complete raw response is recorded verbatim at **`audit.md` Entry 92**, and the four decisions that followed it at **Entry 93**. `code-generation.md` Step 8 (Record Approval Response) and Step 9 (Update Progress) were executed; Part 1 (Planning) is complete.

**One step of the approved plan remains held by the user's own instruction.** The approval says *"Step 14 (database migration authorship) remains under my control."* **No migration file exists or has been created by any step of this plan.**

**Generation has run every executable step.** Steps 1, 1a, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 16 and 17 are `[x]`; Steps 11, 12 and 13 are NOT APPLICABLE and are recorded as such; **Step 14 is HELD and is the only unchecked box.** The Step 15 completion message was presented and approved by the user on 2026-12-17 — `audit.md` Entry 95 — together with the five D-CG-09 values, which executed Step 16 in full.

---

**End of `u-1-foundations-and-data-access-code-generation-plan.md`.**
