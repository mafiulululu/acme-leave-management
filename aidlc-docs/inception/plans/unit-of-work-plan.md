# Unit Of Work Plan — Project 1: Leave Management (Acme Textiles)

**Stage:** Inception — Units Generation (Part 1 — Planning)
**Date:** 2026-12-15
**Status:** **CLOSED 2026-12-15 — the user approved the plan under Step 9 and the corrected derived build order under Step 17 (D-UG-02). All nineteen steps are `[x]`; Units Generation is complete and the INCEPTION PHASE is closed**
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/inception/units-generation.md`
**Derived from:** `aidlc-docs/inception/requirements/srs.md`; `aidlc-docs/inception/user-stories/stories.md`, `epics.md`, `qa-checkpoints.md`; `aidlc-docs/inception/application-design/components.md`, `component-methods.md`, `services.md`, `component-dependency.md`, `application-design.md`; `aidlc-docs/inception/plans/execution-plan.md` (Gate G, approved); and the recorded decisions D-P1-01…D-P1-43.

---

## 0. What This Stage Is, And What It Is Not

**Units Generation is the stage that decomposes the system into units of work.** For a monolith, the rules file says, *"the single unit represents the entire application with logical modules."* This project is a **three-part monolith** — `api/`, `web/`, `e2e/` (D-P1-01) — and the approved design has already fixed **15** `api/` components, **7** services, **3** transactions and **17** endpoints.

**What this stage does.**

| # | Output | Where |
|---|--------|-------|
| 1 | The **unit definitions** and their responsibilities | `aidlc-docs/inception/application-design/unit-of-work.md` |
| 2 | The **dependency matrix** between units, and the derived **build order** | `aidlc-docs/inception/application-design/unit-of-work-dependency.md` |
| 3 | The **story-to-unit map** — all 58 stories, every one assigned | `aidlc-docs/inception/application-design/unit-of-work-story-map.md` |
| 4 | The **code organization strategy** for the greenfield layout | `unit-of-work.md` |

**What this stage does not do.**

| Not done | Why |
|----------|-----|
| **No new requirement, business rule, invariant or relationship** | Every rule is SR-01…SR-20, every invariant INV-1…INV-10, every relationship REL-1…REL-10, as approved |
| **No change to any approved document** | The SRS, the PRD, the BRD, the requirements, the stories, the epics, the personas and the QA checkpoints are inputs, not outputs |
| **No endpoint added, removed or re-pathed** | The SRS fixes **17** |
| **No fourth role** | PRD §3, D-P1-18 — EMPLOYEE, MANAGER, HR_OFFICER |
| **No source code, migration, seed or dependency** | The stage boundary, and the user's strict constraints |
| **No Construction started** | The user's strict constraints |
| **No commit, no push** | The user's strict constraints |
| **No invented Gate F coverage for the logout** | `POST /api/auth/logout` has no Gate F story, criterion or checkpoint, and this stage must not pretend otherwise |

---

## 1. The Facts This Decomposition Must Respect

These are drawn from the approved documents. They are the *constraints*, not the *choices*.

### 1.1 The three coordination facts that forbid certain splits

`execution-plan.md` §Multi-Module Coordination is explicit about two of these, and the design makes the third concrete.

| # | Fact | Consequence for the unit boundaries |
|---|------|------------------------------------|
| 1 | **The balance has a single owner.** It moves **only on approval** (SR-03, SR-12) and **never below zero** (INV-3). Five paths read it; one path writes it. *"This must not be split across units."* | **The balance-writing path and the balance rules cannot be split from each other.** The approval path is the *only* writer, so it cannot be distributed across units |
| 2 | **One rule computes the working-day and balance figures wherever they are displayed** (SRS §2.3). The submission, the preview and the manager's decision view must agree **exactly**. | The pure `domain/` rules must land in **one** unit, or the agreement stops being structural and becomes a convention |
| 3 | **The letter path has a one-way dependency on the request record.** No PDF copy is stored at approval time (D-P1-15). | The letter unit may depend on the request unit; the request unit may **not** depend on the letter unit |

### 1.2 The dependency model that is already proven acyclic

`component-dependency.md` §3.2 proves the component graph is a **DAG**, and §3.1 names the properties the unit boundaries must preserve:

| Property | Why it must survive the split |
|----------|-------------------------------|
| **C-9…C-13 have no outgoing dependency at all** | They are pure and unit-testable with no database and no network (NFR-15, mentor Test rule 2) |
| **C-14 depends on nothing** | It knows row shapes and locks, not rules |
| **`domain/` never depends on `persistence/`** | Rule 3 — this is what makes the NFR-15 unit test possible |
| **No module imports another module's repository** | Rule 4 — a module reaches another's data only through its service |
| **The `web/` part depends on the API over HTTP only** | Rule 5 — it holds no database credentials (SECURITY-07) |
| **`e2e/` depends on the running stack only** | Rule 6 — it is a client, not a component |

### 1.3 The three transactions

`services.md` §5 fixes exactly **three** transaction boundaries, and `component-dependency.md` constraint 10 says *"the three transaction boundaries are the only places a transaction may open."*

| Transaction | Service | Encloses |
|-------------|---------|----------|
| **T-1 — Submission** | `EmployeeRequestsService.submit` | The overlap test, the sufficiency test, the request insert, the split-row inserts |
| **T-2 — Approval** | `ManagerService.approve` | The pending check, the self-approval check, the row lock, the sufficiency re-check, the overlap re-check, the decision write, the `used_days` increments |
| **T-3 — Cancellation** | `EmployeeRequestsService.cancel` | The pending check and the status write |

**A unit boundary that splits a transaction is not a boundary this stage is allowed to draw.** T-1, T-2 and T-3 must each sit inside one unit.

### 1.4 The shape of the work itself

| Fact | Source |
|------|--------|
| **58 stories** across 6 epics (E-01: 7, E-02: 6, E-03: 10, E-04: 11, E-05: 8, E-06: 16) | `epics.md` |
| **261 acceptance criteria**, **261 QA checkpoints** + QA-192a…QA-192e = **266 checkpoint rows** | `stories.md`, `qa-checkpoints.md` |
| **17 endpoints**, **15** `api/` components, **5** `web/` components, **7** services | Gate H design |
| **20 rules, 10 invariants, 10 relationships, 6 entities** | SRS |
| **Three parts**: `api/`, `web/`, `e2e/` | D-P1-01 |
| **Three containers**: `web`, `api`, PostgreSQL. `e2e/` is **not** a container | D-P1-31 |

---

## 2. The Steps

Every step and sub-step carries a checkbox. Each is marked `[x]` in the same interaction where the work completes, per `core-workflow.md`'s plan-level checkbox enforcement rule.

### Part 1 — Planning

- [x] **Step 1 — Create the Unit of Work Plan.** This document. The decomposition context, the binding constraints, the decomposition method, the mandatory artefacts, and the questions.
- [x] **Step 2 — Include the Mandatory Unit Artefacts in the plan.** See §3.
- [x] **Step 3 — Generate context-appropriate questions.** See §4. All six categories are evaluated; §4.1 records the justification for each.
- [x] **Step 4 — Store the UOW plan.** This file is at `aidlc-docs/inception/plans/unit-of-work-plan.md`.
- [x] **Step 5 — Request user input.** The user fills the `[Answer]:` tags in this document.
- [x] **Step 6 — Collect answers.** All tags filled — all ten, none blank.
- [x] **Step 7 — ANALYZE ANSWERS (MANDATORY).** Check every answer for vagueness, undefined terms, contradictions, missing generation detail, and merged options. Recorded in **§4.2**. Ten answers reviewed; one merged answer (Q7, A+C) resolved as complementary; **three defects inherited from the plan's §5.2 map** found and recorded as D-1, D-2, D-3.
- [x] **Step 8 — MANDATORY follow-up questions.** If Step 7 finds any ambiguity, add follow-up `[Answer]:` questions here and resolve them before approval. **Three follow-ups raised in §4.3** — Follow-up 1 (C-5's home), Follow-up 2 (C-13's home), Follow-up 3 (how the map names ids). **All three answered and the ambiguities resolved:** C-5 and S-4 to U-4; C-13 wholly to U-7; ids inline in every unit row. §5.2 is updated accordingly.
- [x] **Step 9 — Request approval.** *"Unit of work plan complete. Review the plan in `aidlc-docs/inception/plans/unit-of-work-plan.md`. Ready to proceed to generation?"*
- [x] **Step 10 — Log approval.** In `audit.md`, with the ISO 8601 timestamp and the complete raw prompt and response.
- [x] **Step 11 — Update progress.** In `aidlc-state.md`.

### Part 2 — Generation

- [x] **Step 12 — Load the Unit of Work Plan.** Read this document; identify the first uncompleted step.
- [x] **Step 13 — Execute the current step.** Generate the unit artefacts exactly as §3 specifies, following the approved decomposition approach.
- [x] **Step 14 — Update progress.** Mark the step `[x]` here; update `aidlc-state.md`; save the artefacts.
- [x] **Step 15 — Continue or complete.** Return to Step 12 while steps remain; then verify the units are ready for the design stages and mark the stage complete.
- [x] **Step 16 — Present the completion message.** Presented in the workflow's verbatim format (`# 🔧 Units Generation Complete` … `✅ **Approve & Continue**`). The stage stops at Step 17.
- [x] **Step 17 — Wait for explicit approval.** **Satisfied 2026-12-15.** The user explicitly approved the corrected derived build order in `unit-of-work-dependency.md` §4 — recorded as **D-UG-02**. No change was requested.
- [x] **Step 18 — Record the approval response.** In `audit.md` Entry 80, with the ISO 8601 timestamp and the complete raw response text.
- [x] **Step 19 — Update progress.** In `aidlc-state.md` — the Current Stage line, the Stage Progress rows, the Inception checklist, the artefact table, the identifier-prefix table, the `D-UG-02` decision record and Open Item 24. **Units Generation is CLOSED; the INCEPTION PHASE is COMPLETE; the next mandatory stage is CONSTRUCTION — Functional Design, per unit, beginning with U-1.**

---

## 3. The Mandatory Artefacts (Step 2)

The workflow's Step 2 names **three** artefacts and one greenfield-specific addition. All four are in the plan.

- [x] **`aidlc-docs/inception/application-design/unit-of-work.md`** — the unit definitions and their responsibilities. **Plus, because this is greenfield**, the **code organization strategy** for the `api/` / `web/` / `e2e/` layout (§5 of that document answers Step 2's fourth item). **Written — 911 lines.**
- [x] **`aidlc-docs/inception/application-design/unit-of-work-dependency.md`** — the dependency matrix between the units, the cross-unit prerequisites, and the **derived build order** proposed for the user's approval. **Written — 452 lines.**
- [x] **`aidlc-docs/inception/application-design/unit-of-work-story-map.md`** — every one of the **58** stories mapped to a unit, with the acceptance criteria and QA checkpoints carried through. **Written — 2,042 lines.**
- [x] **Validate unit boundaries and dependencies.** No cycle; no transaction split; the `domain/` purity preserved; the balance's single owner intact. **PASS — `unit-of-work-dependency.md` §5 checks the cycle at component level and unit level, and §5.3 runs an explicit nine-row forbidden-edge check; all three coordination facts are honoured (`unit-of-work.md` §1.4).**
- [x] **Ensure all stories are assigned.** Every one of the 58 appears in the story map, exactly once. **PASS — 58 story headings, 58 unique ids, 0 duplicates, 0 unassigned; the §4.2 accounting table and the §4.3 per-unit table both reconcile to 58 / 261 / 266.**

---

## 4. The Questions (Step 3)

**How to answer.** Write your choice after the `[Answer]:` tag on the line beneath it. You may write the letter (`A`) or the full text. You may also write a different answer entirely — **the options are a starting point, not a constraint**. If a question does not apply to this project as you see it, say so in the answer; the answer will be honoured.

**Why these questions exist.** `units-generation.md` Step 3 is emphatic: *"Default to asking questions when there is ANY ambiguity or missing detail that could affect unit boundaries or decomposition quality. It's better to ask too many questions than to make incorrect assumptions about how the system should be decomposed."* Each question below addresses a place where the approved documents **genuinely do not decide** something that changes the unit boundaries.

### Question 1 — The unit granularity

The approved design already fixes 15 `api/` components, 7 services, 3 transactions and 3 deployable parts. What the approved documents do **not** fix is **how coarsely the implementation work should be cut**. This is the single most consequential choice in the stage, because every other decision follows from it.

A) **One unit per `api/` capability cluster** — roughly 5–7 units, each grouping the components that share a transaction or a rule family. The largest unit carries the employee-request path; the smallest carries the pure domain rules. **Recommended** because it keeps T-1, T-2 and T-3 intact, keeps the balance's single writer in one place, and keeps each unit small enough to finish in one Construction cycle.

B) **One unit per epic** — six units, E-01…E-06, mirroring the PRD capability groups. This aligns the build order with the product structure the user already knows.

C) **One unit per component** — 20 units (15 `api/` + 5 `web/`), the finest cut the design permits. Maximum parallelism, but it splits the transactions and the shared rules across many units.

D) **One unit per deployable part** — three units: `api/`, `web/`, `e2e/`. The fewest boundaries, and the closest to the literal reading of the rules file's monolith note.

E) Other (please describe after the [Answer]: tag below)

[Answer]: E — Use the nine-unit structure proposed in §5.2 of the current plan:

- U-1 Foundations and Data Access
- U-2 Pure Domain Rules
- U-3 Access and Accounts
- U-4 Employee Leave
- U-5 Manager Decisions
- U-6 HR Records
- U-7 Letters
- U-8 Web
- U-9 End-to-End

Keep all transaction boundaries intact. The balance-writing path must remain in one unit, and the pure domain rules must remain together in one dedicated unit. The nine-unit structure is proposed for approval, not treated as previously approved.

### Question 2 — Where the pure domain rules live

The domain rules (C-9…C-13) are depended on by the employee path, the manager path, the HR path and the letter path. This follows directly from the user's earlier Q3 answer (a pure module in `domain/`) and from SRS §2.3's "one rule wherever it is displayed".

A) **A dedicated domain-rules unit, built first.** The five pure modules are one unit and every other unit depends on it. The agreement between the preview, the submission and the decision view becomes a build-order fact rather than a code-review convention. **Recommended.**

B) **Each domain rule sits in the unit of its first consumer.** The working-day engine with the employee path, the balance engine with the manager path, and so on. The rules stay pure, but the shared agreement is no longer structural.

C) **The rules sit with the `api/` foundation unit**, which also holds the repositories and the cross-cutting error handling — one unit for all the plumbing that other units call.

D) Other (please describe after the [Answer]: tag below)

[Answer]: A — Create a dedicated domain-rules unit, built before its consumers. Keep all five pure domain modules together in `domain/`. Other units must depend on this unit rather than duplicating or independently implementing shared rules.

### Question 3 — The repositories and the data model

The six repositories (C-14) and the six entities are the floor everything else stands on. The approved documents fix the entities, the fields and the accessors; they do not fix **which unit owns the data**.

A) **A data-access unit, built first.** The six repositories, the entity mapping and the migration shapes are one unit. Every other unit depends on it. **Recommended** — it guarantees that no two units can write the same table, which is what makes the balance's single-owner rule enforceable at the unit level rather than by convention.

B) **Each repository sits with the unit that owns its write path.** The balance repository with the manager path, the request repository with the employee path. Fewer units, but two units could then reach the same table.

C) **The repositories belong to the same unit as the pure domain rules** — one foundation unit holding both the rules and the data access.

D) Other (please describe after the [Answer]: tag below)

[Answer]: A — Create a dedicated data-access/foundation unit containing the six repositories, entity mapping and migration shapes. All other units depend on it. Ensure no two units independently own writes to the same table. Migration design and shape may be documented here, but actual migration creation and application must remain under my control during Construction. Do not apply any migration to the shared database without my explicit authorization.

### Question 4 — The `web/` part

The `web/` part is five components (W-1…W-5) across three shells, and it holds no leave logic at all (D-P1's Q10 answer: the browser displays, the server calculates).

A) **One `web/` unit.** All five components, one build. It has no shared state with the `api/` units beyond the HTTP contract, so it parallelises cleanly.

B) **One `web/` unit per shell** — sign-in, employee, manager, HR, plus shared UI. Finer tracking of the 58 stories, at the cost of five units for a part that is mostly presentation.

C) **One `web/` unit, but split from the `e2e/` suite** — treated here as the default reading of A: `web/` is one unit, `e2e/` is another, and `e2e/` is built last because it drives the whole stack.

D) Other (please describe after the [Answer]: tag below)

[Answer]: A — Use one Web unit containing all five web components. Keep presentation responsibilities in the frontend and leave all authoritative business rules and calculations in the backend.

### Question 5 — The `e2e/` suite and the QA checkpoints

The 261 QA checkpoints are the regression suite (mentor Test rule 6), and the `e2e/` suite is the browser-level part of it. The domain-rule checkpoints have a different character: they run with **no database and no network** (NFR-15), so they belong with the units that own the rules, not with `e2e/`.

A) **Domain-rule checkpoints travel with their owning unit; the API and browser checkpoints live in the `e2e/` unit, built last.** Each unit carries its own unit tests; `e2e/` carries the end-to-end runs. **Recommended** — it puts every test next to the code it tests, and it respects the NFR-15 separation.

B) **All 261 checkpoints live in the `e2e/` unit**, including the domain-rule ones. One place to look for the whole suite, but the pure rules would then be tested from outside the unit that owns them.

C) **Each unit carries its own unit tests, and a separate cross-unit integration unit** runs the API-level and browser-level checkpoints against the assembled stack.

D) Other (please describe after the [Answer]: tag below)

[Answer]: A — Domain-rule checkpoints belong with their owning domain-rule unit and must run without a database or network. API-level and browser-level end-to-end checkpoints belong in U-9, built after the required units are ready. Each unit must also carry its own appropriate unit tests. Preserve the approved QA checkpoint definitions and traceability.

### Question 6 — The build order and how it is presented

`execution-plan.md` records that **no approved decision fixes a build order** and that this stage must *"derive and present"* one in `unit-of-work.md` and `unit-of-work-dependency.md`. The question is how the derivation should be framed for your approval.

A) **A strict dependency order** — every unit is built only after all the units it depends on are complete, because it needs their contracts and types. The most cautious and the slowest. **Recommended** as the default, because `web/` needs the API's OpenAPI contract and `e2e/` needs the running stack.

B) **A contract-first order** — the OpenAPI contract and the shared types are defined first as a thin contract unit; then the `api/` units build against it in parallel; then `web/`; then `e2e/`. Faster, at the cost of a contract unit that exists mainly to be depended on.

C) **A dependency order with an explicit "can start once" column**, showing for each unit the precise milestone that unblocks it, so parallel work can begin as early as the contracts allow.

D) Other (please describe after the [Answer]: tag below)

[Answer]: C — Present a dependency order with an explicit "can start once" milestone for every unit. Show which contracts, types or implementation milestones unblock each unit, so safe parallel work can begin as early as possible. Do not force unnecessary sequential execution where dependencies do not require it. U-9 must run against the assembled stack.

### Question 7 — The logout coverage gap

`POST /api/auth/logout` was added at Gate H **after** Gate F closed, so it has **no** Gate F story, **no** acceptance criterion and **no** QA checkpoint. You chose Option 1 on 2026-12-15 — count only, mark it untested. This stage must not invent coverage. The question is how the gap is carried in the unit artefacts.

A) **The gap is stated in the unit that owns the endpoint**, naming it explicitly as having no Gate F coverage, and the unit's validation requirements list the endpoint with its **contract** (204, 401, the cookie clearing) but with **no** QA checkpoint — so the gap is visible exactly where a reader would otherwise assume coverage. **Recommended**, and consistent with your instruction to keep it visible.

B) **The gap is stated once, in the story map**, in a single clearly marked section, and the unit entries reference it.

C) **The gap is raised as an item for your decision** at the Units Generation approval boundary, alongside the build order — in other words, it becomes an explicit decision point rather than a note.

D) Other (please describe after the [Answer]: tag below)

[Answer]: A + C — State the logout coverage gap explicitly in the unit that owns `POST /api/auth/logout`. Document its approved endpoint contract (204, 401 and cookie-clearing behaviour), but do not invent a Gate F story, acceptance criterion or QA checkpoint. Also raise this gap explicitly at the Units Generation approval boundary as an item requiring visibility and acknowledgement. Preserve the previously approved decision that logout is not covered by Gate F.

### Question 8 — The unit-level acceptance and validation requirements

The stage must *"define unit-level implementation scope and acceptance/validation requirements"*. The approved Gate F artefacts already define acceptance criteria per story and QA checkpoints per criterion. The question is what a unit additionally requires of itself.

A) **A unit's validation requirements are the Gate F criteria and checkpoints for its stories, plus the unit's own boundary conditions** — the transaction it owns, the domain rules it holds, and the invariants it protects — each traced to its SR / INV id. **Recommended**, because it uses the approved 261 criteria as the baseline and adds only what the unit boundary makes necessary.

B) **Only the Gate F criteria and checkpoints for the unit's stories.** The unit boundary conditions are Functional Design's job.

C) **A unit's validation requirements are stated as a short checklist of its own**, independent of the Gate F artefacts, so that the unit can be validated in isolation.

D) Other (please describe after the [Answer]: tag below)

[Answer]: A — Use the approved Gate F acceptance criteria and QA checkpoints as the baseline. Add only the unit-specific boundary conditions, transaction responsibilities, domain rules and invariants that the unit owns, with traceability to the relevant SR and INV identifiers. Do not replace or independently redefine the approved Gate F coverage.

### Question 9 — Team alignment and ownership

The approved documents fix the **architecture** but say nothing about **who** builds what. This stage's rules file asks about ownership boundaries and collaboration models.

A) **No team allocation is proposed.** This is a single-developer project (the mentor's workflow, one workspace, one learner), and inventing teams would be inventing an organisational fact. The unit artefacts state **module ownership** instead — which unit owns which component — and leave the people question open. **Recommended.**

B) **Propose a single-owner assignment per unit**, naming a role (rather than a person) as accountable for each unit's boundary decisions.

C) **Propose a parallelisation plan** — which units could be built simultaneously by different people — as guidance for whoever works on this, without naming owners.

D) Other (please describe after the [Answer]: tag below)

[Answer]: A — Do not invent team members, roles or organizational assignments. This is a single-developer learning project. Define technical ownership at the module and unit level only, and leave people/team allocation open.

### Question 10 — What the units must not contain

A separate statement of the boundary, so that the units cannot quietly absorb work that belongs to a later stage.

A) **A unit contains only the components it owns, and nothing from Functional Design's payload schemas, Construction's code, or the Operations placeholder.** The payload schemas, the screen designs and the detailed business-logic branching stay where `application-design.md` §8.4 left them. **Recommended** — it is the literal reading of the approved boundary.

B) **A unit may also carry the payload schema for its own endpoints**, since a unit that owns an endpoint knows its shape best.

C) **A unit may also carry a minimal screen for its own shell**, so that the `web/` unit is demonstrable on its own.

D) Other (please describe after the [Answer]: tag below)

[Answer]: A — Each unit must contain only its approved component ownership and unit-level scope. Do not pull in Functional Design payload schemas, screen designs, Construction code, or Operations work. Keep those responsibilities in their designated later stages, consistent with the approved application-design boundary.

### 4.1 The category coverage record (Step 3)

The workflow requires every question category to be **evaluated**, and says not to skip a category *"without explicit justification"*. This is that record.

| Category | Question | Justification |
|----------|----------|--------------|
| **Story Grouping** | Q1, Q2 | The 58 stories group into 6 epics, but the approved documents fix neither the unit granularity nor where the shared domain rules belong. Both change the unit boundaries directly |
| **Dependencies** | Q3, Q6 | The repositories' ownership decides which unit writes which table; and the build order is the stage's own deliverable, which `execution-plan.md` explicitly defers here |
| **Team Alignment** | Q9 | Evaluated. The finding is that **no team allocation is warranted** — a single-developer project with no organisational facts in the sources. Q9 puts that to the user rather than assuming it |
| **Technical Considerations** | Q4, Q5 | The deployment shape is fixed at three containers (D-P1-31) and `e2e/` is not a container, so the scalability question is already answered by the approved design. What remains open is the cut between `web/` and `e2e/` and where the checkpoints live — Q4 and Q5 |
| **Business Domain** | Q1, Q7 | The domain boundaries are the PRD's six capability groups, but the **inert** of this stage is the unit cut. Q7 covers the one boundary that the logout decision disturbed |
| **Code Organization (Greenfield multi-unit)** | Q1, and §5 of `unit-of-work.md` | The layout is fixed by D-P1-01 (`api/`, `web/`, `e2e/`). The rules file's greenfield multi-unit pattern is `src/{unit-name}/`, `tests/{unit-name}/` — but this project is a **three-part** layout with a monorepo-ish root, so how the units map onto that layout is a real choice. Q1's granularity answer drives it, and Step 2's fourth mandatory item records the resulting strategy in `unit-of-work.md` §5 |

---

## 4.2 The Step 7 Analysis Of The Answers (MANDATORY)

**Step 7 requires that every answer be reviewed for vagueness, undefined terms, contradictions, missing generation detail and merged options.** This section records that review. All ten tags were filled; the analysis below is the result.

### 4.2.1 The answer record

| # | Answer | Vague? | Undefined term? | Contradicts another answer? | Merged options? | Missing generation detail? |
|---|--------|--------|-----------------|-----------------------------|-----------------|--------------------------|
| Q1 | **E** — the nine-unit structure of §5.2 | No | No | No | No | No |
| Q2 | **A** — dedicated domain-rules unit | No | No | No | No | No |
| Q3 | **A** — dedicated data-access/foundation unit | No | No | No | No | No |
| Q4 | **A** — one `web/` unit | No | No | No | No | No |
| Q5 | **A** — domain checkpoints with their unit; API/browser in U-9 | No | No | No | No | No |
| Q6 | **C** — dependency order with "can start once" | No | No | No | No | No |
| Q7 | **A + C** — gap in the owning unit **and** at the approval boundary | No | No | No | **Yes — A and C merged** | No |
| Q8 | **A** — Gate F as the baseline, plus unit boundary conditions | No | No | No | No | No |
| Q9 | **A** — no team allocation | No | No | No | No | No |
| Q10 | **A** — only approved component ownership | No | No | No | No | No |

**No answer contains a vagueness marker.** None of the five flagged patterns — *"mix of"*, *"somewhere between"*, *"not sure"*, *"depends"* — appears in any of the ten answers. No answer uses an undefined term. No answer contradicts another.

### 4.2.2 The one merged answer — Q7 — and why it needs no rule

Q7's answer combines A and C. **Both are complementary, not competing, and the answer itself supplies the decision rule**, so no follow-up is needed:

- **A** says *where* the gap is stated — in the unit that owns `POST /api/auth/logout` (U-3), with the endpoint's contract and the explicit statement that its coverage is absent.
- **C** says *when* it is raised — at the Units Generation approval boundary, as an item requiring visibility and acknowledgement.

These are two placements of one statement, not two competing approaches. The answer also states the constraint that binds both: *"do not invent a Gate F story, acceptance criterion or QA checkpoint."* **No follow-up question is raised.**

### 4.2.3 Three defects the answers inherited from the plan — these DO need follow-ups

The answers are unambiguous. But the **nine-unit map they adopt (§5.2) contains three errors** that the answers inherited unchanged. Step 7's *"missing generation detail"* test catches them, and each needs a decision before generation. They are raised as follow-up questions in **§4.3**.

| # | Defect | Evidence |
|---|--------|----------|
| **D-1** | **C-5 (Balances, employee) has no home.** The §5.2 map assigns U-4 the employee-request path and U-6 the HR surface, but never mentions C-5 — the `GET /api/balances` boundary served by **S-4 `EmployeeBalancesService`**. A component cannot be left unassigned. | `components.md:42` — *C-5 \| Balances (employee) \| HTTP boundary \| `GET /api/balances`*; `services.md:32` — *S-4 `EmployeeBalancesService` \| C-5 \| Query \| `listOwn` \| 1* |
| **D-2** | **C-13 (Letter Rendering) is claimed by two units.** §5.2 gives U-2 the *"five pure domain modules — working days, balance, overlap, lifecycle, **letter rules**"* and U-7 *"the letter read, the **template resolution**, in-process PDF rendering"*. C-13 is **one component** and owns `domain/letter-rules.ts` — the field set, the template resolution, the placeholder substitution **and the in-process rendering call**. It is typed **"Domain rule + integration"**, and it is the only one of C-9…C-13 that reaches an external library. | `components.md:50` — *C-13 \| Letter Rendering \| **Domain rule + integration** \| (none — called by C-8)*; `components.md:353` — *"Owns. `domain/letter-rules.ts` — the field set, the template resolution and the placeholder substitution — and the in-process rendering call."*; `components.md:363` — *Responsibility 5: "Render the PDF in-process and return the bytes"* |
| **D-3** | **The service IDs in the map do not match the approved design.** §5.2 names services by number in places that do not correspond to `services.md`: §5.2's U-4 row says *"the employee's own requests"*, and the §1.3 table lists **T-1/T-2/T-3** correctly, but §5.2's U-3 row says *"the leave-types read"* without an ID, and the §5.2 map as written names **"S-2"** for the employee service in its narrative. In the approved design **S-2 is `LeaveTypesService`**; the employee service is **S-3**; manager is **S-5**; HR is **S-6**; letters are **S-7**. | `services.md:30-36` — *S-1 `AuthService` (C-1) · S-2 `LeaveTypesService` (C-3) · S-3 `EmployeeRequestsService` (C-4) · S-4 `EmployeeBalancesService` (C-5) · S-5 `ManagerService` (C-6) · S-6 `HrService` (C-7) · S-7 `LettersService` (C-8)* |

### 4.2.4 What the answers confirmed cleanly

| Answer | Confirmed against the approved design |
|--------|-------------------------------------|
| Q2 (A) | The pure rules land together. C-9…C-13 have no outgoing dependency, so a pure unit is structurally sound — subject to D-2 below. |
| Q3 (A) | The six repositories in one unit satisfies the single-owner rule: `services.md:248` shows **`LeaveBalanceRepository.incrementUsedDays` is called from one place only** — S-5's `approve`. |
| Q4 (A) | One `web/` unit is consistent with D-3: `web/` reaches the API over HTTP only. |
| Q5 (A) | The domain checkpoints running without a database or network matches NFR-15 and C-9…C-13's purity. |
| Q6 (C) | The "can start once" milestones are presentational, not a new decision. The build order remains a proposal for approval. |
| Q8 (A) | Gate F as the baseline with unit boundary conditions added is consistent with the 261 criteria already approved. |
| Q9 (A) | No organisational facts exist in the sources, so no allocation is invented. |
| Q10 (A) | The boundary matches `application-design.md` §8.4. |

### 4.2.5 One item carried forward, not a defect

**The logout coverage gap** is confirmed in Q7 and is **not** a defect. `POST /api/auth/logout` remains without a Gate F story, acceptance criterion or QA checkpoint, and Q7's answer forbids inventing one. It is carried into `unit-of-work.md` (U-3's validation requirements) and `unit-of-work-story-map.md`, and it is raised at the approval boundary as Q7's answer directs. **No follow-up question is raised.**

---

## 4.3 The Step 8 Follow-Up Questions (MANDATORY)

**Step 8 requires that no ambiguity survives into approval.** Three ambiguities were found in Step 7 — the three defects **D-1**, **D-2** and **D-3** above. Each needed a decision, because each one changes a unit boundary, and the plan could not be approved with them unresolved.

**All three have been answered and resolved.** The decisions are recorded below in each follow-up's `[Answer]:` tag, and §5.2 has been updated to carry them.

### Follow-up 1 — Where does C-5 (Balances, employee) go?

**The problem.** C-5 serves `GET /api/balances` — the employee's own balances. It is a boundary component with its own service, S-4 `EmployeeBalancesService.listOwn`, which calls C-10 `BalanceEngine.remaining`. The §5.2 map assigns the employee-request path to U-4 and the HR surface to U-6, but **never assigns C-5**. It is currently orphaned. Every one of the 15 components must land in exactly one unit.

**A) U-4 (Employee Leave).** C-5 sits with C-4, its sibling: both are the employee's own reads, both are employee-facing, both call C-10, and `components.md:41-42` lists them adjacently. U-4 then holds **two boundaries (C-4, C-5)** and **two services (S-3, S-4)**. **Recommended** — it keeps the employee's own surface in one unit and makes U-6 unambiguously the read-only HR surface.

**B) U-6 (HR Records).** Both units read balances. But the reads are **different accessors** — C-5 uses `LeaveBalanceRepository.listByEmployee`, C-7 uses `listAll` — and C-7 is an HR-wide read with no decision authority, while C-5 is an employee read. This places an employee-facing endpoint in the HR unit, which blurs the three-role surface.

**C) A new unit — "Balances" — holding C-5 and S-4 alone.** The finest possible cut for one endpoint. It adds a tenth unit and puts a single-endpoint boundary on the critical path.

**D) Other** (please describe after the [Answer]: tag below)

[Answer]: A — U-4. Assign C-5 to the Employee Leave unit alongside C-4. Keep U-6 responsible only for the HR-facing read surface. Do not create a tenth unit.

### Follow-up 2 — Which unit owns C-13 (Letter Rendering)?

**The problem.** C-13 owns `domain/letter-rules.ts` — the seven fields, the template resolution, the placeholder substitution — **and the in-process PDF rendering call**. It is typed **"Domain rule + integration"**, and it is the **only** one of C-9…C-13 that reaches an external library. The §5.2 map currently claims it for **both** U-2 (*"letter rules"*) and U-7 (*"template resolution, in-process PDF rendering"*). It must land in exactly one unit, because that choice decides whether U-2 can honestly be called pure.

**A) C-13 wholly in U-7 (Letters).** U-2 then holds the four genuinely-pure modules — C-9 working days, C-10 balance, C-11 overlap, C-12 lifecycle — and its purity claim becomes **literally true** under D-1 (`component-dependency.md:16`). U-7 holds C-8, S-7 and C-13, keeping the renderer with its only consumer (C-8), so the letter dependency stays one-way. **Recommended.** The cost is that §5.2's phrase *"five pure domain modules"* becomes *"four pure domain modules"*, and U-7 depends on U-2 for C-9's working-day breakdown (E-05-S5).

**B) C-13 wholly in U-2 (Pure Domain Rules).** The five pure modules stay together as Q2's answer requires, and U-7 depends on U-2 for `LetterRules` and the renderer. The cost is that U-2 then owns an **integration** — a PDF-library call — so it can no longer be described as *"pure — no framework"*, and the `component-dependency.md:85` claim that C-9…C-13 have no outgoing dependency needs a qualifying note (a library import is not a *component* dependency, so this is defensible but must be stated).

**C) Split C-13's responsibilities — the rules to U-2, the rendering call to U-7.** This keeps the letter *rules* with the other pure rules. The cost is that it **splits one component across two units**, which the approved design does not do and which this stage's own §1.3 rule (*"A unit boundary that splits a transaction is not a boundary this stage is allowed to draw"*) treats with suspicion — the same reasoning applied to a component rather than a transaction.

**D) Other** (please describe after the [Answer]: tag below)

[Answer]: A — U-7. Assign the entire C-13 component, including `domain/letter-rules.ts` and the in-process rendering integration, to U-7. U-2 owns only the genuinely pure domain-rule components. Do not split C-13 across units. Preserve the one-way dependency from the letter unit to the request record.

### Follow-up 3 — How should the unit map name services and components?

**The problem.** The §5.2 map names components and services in prose rather than by ID, and one of the identifiers it did use — **"S-2" for the employee-request service** — does not match the approved design, where **S-2 is `LeaveTypesService`** and the employee service is **S-3**. The three mandatory artefacts must cite component and service IDs so that traceability to the approved design is exact and checkable.

**A) Every unit's row in §5.2 names its components (C-n), services (S-n) and transaction (T-n) explicitly, matching `components.md` and `services.md` exactly.** The map becomes a table of IDs that a checker can verify against the approved artefacts. **Recommended** — it removes the ambiguity entirely and makes D-2's resolution visible in the map itself.

**B) Keep the prose map and add a separate ID table beneath it.** The prose stays readable; the IDs live in their own table that the artefacts cross-reference.

**C) Keep the prose map as written, and carry the ID mapping only in `unit-of-work.md` in Part 2.** The plan stays minimal; the identifiers appear only in the artefact that needs them.

**D) Other** (please describe after the [Answer]: tag below)

[Answer]: A — IDs inline. Show the exact component IDs and service IDs directly in each unit's entry, matching the approved `components.md` and `services.md`. Do not invent or rename IDs.

---

## 5. The Method This Plan Will Follow (Approved Or Corrected By Your Answers)

This section states the approach so that, if it does not match your intent, you can correct it **before** the plan is approved — which is far cheaper than correcting three artefacts afterwards.

### 5.1 The cut principle

**Cut where the approved design says a boundary is, and nowhere else.** The design already proved where the natural seams are. The unit cut follows those seams rather than inventing new ones.

| The design says | The unit cut follows it |
|------------------|------------------------|
| `domain/` depends on nothing (D-1) | The pure rules are **not** split across units |
| A module reaches another's data only through its service (D-2) | A unit's data access is reached through that unit's service |
| `web/` depends on the API over HTTP only (D-3) | `web/` is **not** split by backend capability |
| `e2e/` depends on the running stack only (D-4) | `e2e/` is one unit, and it is built last |
| The balance has a single owner | The **only** balance writer sits in one unit, with the balance rules |
| Three transactions, three boundaries | **No transaction is split** |
| The letter depends one-way on the request | **U-7 depends on U-4** — the letter unit follows the request unit; not the reverse |

### 5.2 The unit map this plan expects

**This is the shape the plan will produce.** It is stated here so your answers can correct it *now*. It is not yet the artefact — that comes in Part 2, and it will be whatever your answers direct.

**Q1's answer adopted the nine-unit structure below**, with Q2 and Q3 confirming the two foundation units. The map was then **corrected against the approved design** to fix the three defects found in the Step 7 analysis (§4.2.3). **All three corrections are confirmed by the Step 8 follow-up answers**, so the map below is now settled.

**Every unit names its component ids, service ids and transaction ids inline**, per Follow-up 3's answer — matching `components.md` and `services.md` exactly. **No id is invented or renamed.**

| Unit | Holds | Owns (component / service / transaction) | Depends on |
|------|-------|-----------------------------------------|------------|
| **U-1 — Foundations and Data Access** | The repository layer, the entity mapping, the migration shapes, the cross-cutting error handling, the configuration | **C-14** (repositories), **C-15** (error handling) | *(nothing)* |
| **U-2 — Pure Domain Rules** | The **four** pure modules: working days, balance, overlap, lifecycle | **C-9**, **C-10**, **C-11**, **C-12** | *(nothing — pure)* |
| **U-3 — Access and Accounts** | The auth boundary and service (sign-in **and** logout), the identity guard, the team resolution, the leave-types read | **C-1**, **C-2**, **C-3**; **S-1**, **S-2** | U-1, U-2 |
| **U-4 — Employee Leave** | The employee's own requests **and balances**: list, detail, preview, submit (T-1), cancel (T-3) | **C-4**, **C-5**; **S-3**, **S-4**; **T-1**, **T-3** | U-1, U-2, U-3 |
| **U-5 — Manager Decisions** | The team's requests, the decision view, approve (T-2), reject — **the only writer of `used_days`** | **C-6**; **S-5**; **T-2** | U-1, U-2, U-3 |
| **U-6 — HR Records** | The read-only HR surface: every employee's requests and balances | **C-7**; **S-6** | U-1, U-2, U-3 |
| **U-7 — Letters** | The letter read, the template resolution, the in-process PDF rendering | **C-8**, **C-13**; **S-7** | U-1, U-2, U-3, **U-4** |
| **U-8 — Web** | The five `web/` components: sign-in, the three shells, the shared UI | **W-1**, **W-2**, **W-3**, **W-4**, **W-5** | The API's HTTP contract |
| **U-9 — End-to-End** | The `e2e/` suite and the cross-unit regression runs | *(not a component — `components.md` §4)* | U-1…U-8, running |

**The three corrections, and how each was resolved:**

| # | Correction | Resolves | Decided by |
|---|-----------|----------|------------|
| 1 | **C-5 and S-4 are in U-4**, alongside C-4. U-4 holds two boundaries and two services; U-6 remains the HR-facing read surface only; there is no tenth unit | **D-1** — C-5 was orphaned | **Follow-up 1 — A** |
| 2 | **C-13 is wholly in U-7**, including `domain/letter-rules.ts` and the in-process rendering integration. It is **not split**. U-2 holds only the genuinely pure components — C-9, C-10, C-11, C-12 — so U-2's purity holds literally under D-1 | **D-2** — C-13 was claimed by two units, and it is the only C-9…C-13 member that reaches an external library | **Follow-up 2 — A** |
| 3 | **Every row names its C-n / S-n / T-n ids**, matching `components.md` and `services.md` exactly — S-1 `AuthService`, S-2 `LeaveTypesService`, S-3 `EmployeeRequestsService`, S-4 `EmployeeBalancesService`, S-5 `ManagerService`, S-6 `HrService`, S-7 `LettersService` | **D-3** — the prose map's service identifiers did not match the approved design | **Follow-up 3 — A** |

**Three facts about this map that the follow-up answers do not change:**

- **The balance's single writer is U-5, alone.** `services.md:248` records `LeaveBalanceRepository.incrementUsedDays` being called from **one** place — S-5's `approve`. The read paths (S-3 preview, S-3 submit, S-4 listOwn, S-5 getTeamRequest, S-6 listAllBalances, S-7 getLetter) all **read** it. This satisfies `execution-plan.md`'s *"only one path writes it. This must not be split across units."*
- **The logout endpoint is C-1 / S-1, in U-3.** `components.md:472` maps `POST /api/auth/logout` to C-1 and `AuthService.logout`; `services.md:40` records that *"The logout adds no service."* U-3 therefore owns the endpoint whose Gate F coverage is absent — which is why Q7's answer places the gap statement there.
- **The letter dependency is one-way and now explicit in the map.** U-7 reads the approved request that U-4 owns, so **U-7 depends on U-4**. U-4 does **not** depend on U-7. The path is: S-7 `getLetter` loads the request through C-14's `LeaveRequestRepository.findById`, reads the balance and the template, and calls C-13 for the fields, the template resolution and the in-process render (`services.md:289-291`). The letter is generated **on demand** and no PDF is stored (D-P1-15), so the request path never calls the letter path. Follow-up 2's answer preserves this direction, and C-13's placement in U-7 keeps the renderer with its only consumer, C-8.

**The build order that falls out of it**, subject to your answer to Q6:

```
U-1 (foundations)  ─┐
                    ├─→ U-3 (access) ─┐
U-2 (pure rules)  ─┘                  │
                                       ├─→ U-4 ────────────────┐
                                       ├─→ U-5                 │
                                       ├─→ U-6                 │
                                       ├─→ U-7 ◄───────────────┘
                                       │   (U-7 depends on U-4, one way)
                                       │
                                       └─→ U-8 (web) ─→ U-9 (end-to-end)
```

**The letter edge is one-way.** U-7 reads the approved request that U-4 owns, so **U-7 depends on U-4**. **U-4 does not depend on U-7** — the request path never calls the letter path, and the letter is generated on demand with no stored PDF copy (D-P1-15). `execution-plan.md` §Multi-Module Coordination records this as a fact about the design, and `component-dependency.md` rule 9 records that the graph is a DAG — this edge keeps it acyclic.

### 5.3 What each artefact will contain

| Artefact | Its content |
|----------|-------------|
| **`unit-of-work.md`** | The unit definitions and responsibilities; the components and services each unit owns; the rules, invariants and relationships each unit owns; the transaction each unit owns; the **code organization strategy** (§5 of that document); the unit-level acceptance and validation requirements; what each unit explicitly does not contain |
| **`unit-of-work-dependency.md`** | The unit-to-unit dependency matrix; the cross-unit prerequisites; the **derived build order** with its rationale; the "can start once" milestones; the cycle check; the invariants of the split that survive; the constraints the Construction stage inherits per unit |
| **`unit-of-work-story-map.md`** | All **58** stories, each assigned to exactly one unit, with its epic, its acceptance criteria, its QA checkpoints and its `Traces to:` identifiers; the reverse index from each unit to its stories; the **logout coverage gap** stated visibly; the full criterion and checkpoint accounting |

---

## 6. The Boundary This Stage Holds

| Boundary | How it is honoured |
|----------|--------------------|
| No approved requirement, rule, invariant, relationship, entity, role or endpoint changed | Every unit's scope is drawn from the approved artefacts by ID. The stage writes **references**, never **new rules** |
| E03 and E04 unmodified | Neither `epics.md` nor `stories.md` is touched. They are read for the story map only |
| No unapproved feature introduced | Every unit's responsibility cites a component (C-n / W-n), a service (S-n), a rule (SR-nn), an invariant (INV-n) or a relationship (REL-n) that already exists |
| No Construction, no source code, no migrations, no seeds, no dependencies | The three artefacts are **documentation under `aidlc-docs/`**. The stage writes no `.ts`, no `.sql`, no `package.json`, no `Dockerfile` |
| No commit, no push | None performed |
| The three-role model preserved | EMPLOYEE, MANAGER, HR_OFFICER — the units partition **capabilities**, not roles. No unit grants a role any authority it does not already have |
| All approved architecture decisions preserved | The three-container topology, the `domain/` purity, the six repositories, the three transactions, the fixed status map, the closed CORS and `SameSite=Strict`, the in-process renderer, and the logout's no-revocation rule all carry through unchanged |
| The logout coverage gap stays visible | Carried in the story map and in the unit that owns the endpoint, with the endpoint's **contract** stated and its **coverage** stated as absent. No checkpoint is invented |
| The build order is presented, not assumed | `execution-plan.md` requires it to be derived here and presented for approval. It is a proposal in `unit-of-work.md` and `unit-of-work-dependency.md`, and it waits for your approval |

---

## 7. What Is Not Decided In This Plan

| Not decided | Why |
|-------------|-----|
| The payload schemas | SRS §2 fixes the API surface, not the payloads — Functional Design's work (`application-design.md` §8.4) |
| The screen designs | PRD §8 fixes the direction — Construction's work |
| The detailed business-logic branching inside each rule | Functional Design's work (`application-design.md` §1.2) |
| The test-runner choice | Jest or Vitest — a Construction-stage implementation detail, per `execution-plan.md` |
| The success threshold, duration and priority | **None exist** — D-P1-23 and D-P1-26 record their absence, and no unit may invent one |
| The people | Q9 puts this to you; nothing in the sources names a team |
| Anything about the Operations placeholder | It is a placeholder. Nothing may be added to it (D-P1-35) |

---

**End of the Unit of Work Plan — Part 1 (Planning) complete. The user approved the plan under Step 9 on 2026-12-15; Steps 10 and 11 are recorded. Part 2 (Generation) is authorised.**

**Part 2 (Generation) — Steps 12, 13, 14 and 15 are complete as of 2026-12-15.** All three mandatory artefacts exist in `aidlc-docs/inception/application-design/`: `unit-of-work.md` (nine unit definitions, the code organization strategy, the unit-level acceptance and validation requirements), `unit-of-work-dependency.md` (the dependency matrix, the cross-unit prerequisites, the derived build order presented for approval, the cycle check, the surviving invariants, the per-unit Construction constraints) and `unit-of-work-story-map.md` (all 58 stories, each in exactly one unit). The units are verified ready for the per-unit design stages.

**Step 16 — Present the completion message — has been presented.**

**Steps 17, 18 and 19 are complete as of 2026-12-15.** The user explicitly approved the corrected derived build order in `unit-of-work-dependency.md` §4 — recorded as **D-UG-02** in `aidlc-state.md` and `audit.md` Entry 80. **All nineteen plan steps are now `[x]`.**

**UNITS GENERATION IS CLOSED. THE INCEPTION PHASE IS COMPLETE.** Every completion criterion in `units-generation.md` is met: all planning questions answered and ambiguities resolved; the plan approved under Step 9; all plan steps marked `[x]`; all three mandatory artefacts generated; the units verified ready for the per-unit design stages.

**The next mandatory stage is CONSTRUCTION — Functional Design, per unit, beginning with U-1 — Foundations and Data Access.** It has **not** been started and waits for explicit authorization.

---
