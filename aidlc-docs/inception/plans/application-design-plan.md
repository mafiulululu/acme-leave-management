# Application Design Plan — Project 1: Leave Management (Acme Textiles)

**BMAD agent: Architect (Winston)**
**Stage:** Inception — Application Design (Gate H)
**Date:** 2026-12-15
**Status:** **ALL TEN ANSWERS RECEIVED AND ANALYSED — DESIGN ARTEFACTS GENERATED — U-1 RESOLVED (DECISION B, 2026-12-15) — AWAITING THE USER'S EXPLICIT APPROVAL**

---

## 1. Purpose Of This Plan

This plan is the Application Design stage's working document. It follows `.aidlc/aidlc-rules/aws-aidlc-rule-details/inception/application-design.md` Step by Step, and it is the input to the five design artefacts this stage produces.

**Gate G was approved by the user on 2026-12-15**, which authorised this stage. `aidlc-docs/inception/plans/execution-plan.md` records Application Design as **EXECUTE**, with all four of `workflow-planning.md` Step 3.2's EXECUTE conditions satisfied.

**What this stage does.** It names the functional components, their responsibilities, their interfaces, the method signatures, the service layer and the dependency relationships — and it draws the **architecture diagram** and the **ERD**. **D-P1-37** puts exactly these artefacts here and excluded them from the SRS.

**What this stage does not do.** It does not design screens, does not write business rules the approved documents do not contain, does not implement anything, and does not start Units Generation or Construction.

### 1.1 Authoritative Inputs

Nothing below is derived from outside these files.

| Input | What it fixes |
|-------|---------------|
| `aidlc-docs/inception/requirements/srs.md` | The **17 endpoints** (16 as originally approved, plus `POST /api/auth/logout` added by the user's approved U-1 decision B on 2026-12-15), the **6 entities** with their fields and constraints, the **10 relationships**, the **10 invariants**, the **20 executable rules** (SR-01…SR-20) |
| `aidlc-docs/inception/requirements/requirements.md` | FR-01…FR-12, UX-01…UX-04, NFR-01…NFR-29 |
| `aidlc-docs/inception/requirements/brd.md` | BR-1…BR-20, BN-1…BN-10, A-1…A-12 |
| `aidlc-docs/inception/requirements/prd.md` | The six capability groups E-01…E-06, the three authorised roles, the 14 product principles P-1…P-14 |
| `aidlc-docs/inception/user-stories/personas.md` | The three personas P-1…P-3 and the shared rules R-S1…R-S3 |
| `aidlc-docs/inception/user-stories/epics.md` | The six epics and the story placement |
| `aidlc-docs/inception/user-stories/stories.md` | The **58 stories** and their **261 acceptance criteria** |
| `aidlc-docs/inception/user-stories/qa-checkpoints.md` | The **266 QA checkpoints** and the endpoint coverage table |
| `aidlc-docs/aidlc-state.md` | **43 recorded decisions** D-P1-01…D-P1-43, the extension rules, the constraints in force |

### 1.2 The design position this plan starts from

Five facts from the approved documents constrain the architecture before any choice is made.

| # | Position | Source |
|---|----------|--------|
| 1 | **A single deployable API.** NestJS in `api/`, Next.js in `web/`, Playwright in `e2e/`, PostgreSQL, Docker Compose. Three containers: `web`, `api`, PostgreSQL. `e2e/` is a **test suite, not a fourth container** | D-P1-01, D-P1-31, SRS §1.1 |
| 2 | **Three roles, and only three.** `EMPLOYEE`, `MANAGER`, `HR_OFFICER`. The role is read from the account record only. There is no fourth role, and a fourth role would be a scope change | D-P1-18, PRD §3, SRS §3.1 |
| 3 | **Six entities, and only six.** The audit table, holiday calendar, half-day table, balance ledger, attachment store, notification table and session table are all explicitly *not modelled* | SRS §3.7 |
| 4 | **Deny by default; object-level checks answer 404, never 403.** Every route is checked on the server | NFR-06, NFR-13, SECURITY-06, SECURITY-08 |
| 5 | **The working-day count is computed by one rule wherever it is displayed.** The preview, the submission response and the manager's decision view must agree | SRS §2.3 note, PRD E-02 |

**The consequence for the design.** Because the count must be *one* rule in *three* places, the working-day computation and the year-split **cannot** live inside a controller. They are a shared, dependency-free domain component — and the manager's decision view, the employee's preview and the submission path all call it. That single structural fact drives most of the module layout below.

---

## 2. Design Scope And Depth

**Depth: Comprehensive**, on the ground that the execution plan records four EXECUTE conditions, the system has 17 endpoints, 6 entities, 20 executable rules and 10 cross-entity invariants, and the mentor's *Plan before code* rule 4 requires the architecture diagram and the ERD at this stage (NFR-26).

**In scope for this stage**

- [x] Component identification — the functional components, their responsibilities and their interfaces
- [x] Component method signatures — with input and output types, and the rules each method enforces
- [x] Service layer design — the orchestration boundaries and the transaction boundaries
- [x] Component dependencies — the dependency matrix, the communication patterns and the data flow
- [x] The **architecture diagram** — a validated Mermaid diagram of the parts and how they talk
- [x] The **ERD** — a validated Mermaid `erDiagram` of the six entities, their fields, relationships and constraints
- [x] The consolidating `application-design.md`

**Out of scope for this stage — deliberately**

| Not done here | Why | Where it goes |
|--------------|-----|---------------|
| Detailed business-logic design — the branches inside each rule | `application-design.md` Purpose: *"Detailed business logic design happens later in Functional Design (per-unit, CONSTRUCTION phase)"* | **Functional Design** — per unit, Construction |
| Screen designs, wireframes, layouts, component names for the web part | The PRD §8 states the *direction* the UX requirements imply; the personas say a persona is *"an archetype, not a screen"* | **Construction** — per unit |
| Migrations, seed scripts, Dockerfiles, the compose file | | **Infrastructure Design / Code Generation** — Construction |
| Request and response payload schemas | The SRS §2 specifies the API *surface* — paths, access, status codes, constraints. The payloads follow in Functional Design | **Functional Design** — Construction |
| The unit decomposition | `units-generation.md` Step 2 requires the Application Design stage as its prerequisite; it is the *next* stage | **Units Generation** — Gate H+1 |
| Any code, test, dependency install, migration run, commit, push | | Blocked until Gates A–H are approved |

---

## 3. The Component Model

### 3.1 The organising idea

The components fall into **four kinds**, and the kinds are not arbitrary — each maps onto a distinct thing the approved documents require.

| Kind | What it is | Why it is separate |
|------|-----------|-------------------|
| **HTTP boundary components** | One per route group. They authenticate, validate, delegate, and shape the response. **They hold no business rules.** | NFR-07 and SECURITY-05 require validation; NFR-06 and SECURITY-08 require the role check. Those are cross-cutting concerns that belong in one place per route group, not scattered into the rules |
| **Domain rule components** | The rules themselves — the working-day count, the year split, the balance arithmetic, the overlap test, the access boundary. **Pure, and free of database and network.** | NFR-15 and mentor Test rule 2 require a unit test per business rule *"away from the database and the network"*. That is only possible if the rules are separable from persistence |
| **Orchestration services** | The multi-step transactions — submit, decide, cancel, generate letter. They sequence domain rules and own the transaction boundary. | SRS §1.2's reason 1: *"The check-and-deduct can be one atomic operation"*. The atomicity is a property of the **service**, not of any one rule |
| **Persistence and integration components** | The repositories over the six entities, and the PDF renderer | The six entities are fixed (SRS §3.7), so the persistence surface is closed and enumerable |

### 3.2 The component list

**`api/` — NestJS**

| # | Component | Kind | Owns | Endpoints |
|---|-----------|------|------|-----------|
| C-1 | **Auth** | HTTP boundary | Sign-in; the inactive-account block; the token | `POST /api/auth/login` |
| C-2 | **Identity & Access** | HTTP boundary + domain rule | The role check on every route; the object-level ownership test that answers 404 | *(middleware — no endpoint of its own)* |
| C-3 | **Leave Types** | HTTP boundary + persistence | The three fixed leave types | `GET /api/leave-types` |
| C-4 | **Leave Requests (employee)** | HTTP boundary | The employee's own requests: list, detail, submit, preview, cancel | 5 of the 8 employee endpoints |
| C-5 | **Balances (employee)** | HTTP boundary | The employee's own balances | `GET /api/balances` |
| C-6 | **Manager Decisions** | HTTP boundary | The team's pending list, the detail view, approve, reject | 4 manager endpoints |
| C-7 | **HR Records** | HTTP boundary | Every employee's request records and balances — **read-only** | 3 HR endpoints |
| C-8 | **Letters** | HTTP boundary + integration | The letter endpoint; on-demand PDF rendering | `GET /api/leave-requests/:id/letter` |
| C-9 | **Working-Day Engine** | **Domain rule** | Friday–Saturday working-day counting; the calendar-year split | *(none — called by C-4, C-6, C-8)* |
| C-10 | **Balance Engine** | **Domain rule** | Remaining-balance arithmetic; the never-below-zero invariant; the per-year sufficiency test | *(none — called by C-4, C-6, C-7)* |
| C-11 | **Overlap Engine** | **Domain rule** | The overlap test across an employee's own requests | *(none — called by C-4, C-6)* |
| C-12 | **Request Lifecycle** | **Domain rule** | The four statuses; the PENDING ↔ decided invariant; the cancellation precondition | *(none — called by C-4, C-6)* |
| C-13 | **Letter Rendering** | **Domain rule + integration** | The seven fields; the template resolution; the placeholder substitution; the no-unresolved-placeholder guarantee | *(none — called by C-8)* |
| C-14 | **Repositories** | Persistence | The six entity stores | *(none)* |
| C-15 | **Error Handling** | Cross-cutting | The global error handler; the fail-closed shape; the 422/401/403/404/409 mapping | *(middleware — no endpoint of its own)* |

**`web/` — Next.js**

| # | Component | Kind | Serves |
|---|-----------|------|---------|
| W-1 | **Auth screens** | Page | Sign-in. The role is **read** from the account response; there is no role picker to hide |
| W-2 | **Employee shell** | Page group | The employee's requests list, request detail, balances, the apply form with its live preview, the cancel action, the letter download |
| W-3 | **Manager shell** | Page group | The pending-first team list, the decision view with the comment box and the current/projected balance, approve, reject |
| W-4 | **HR shell** | Page group | Every employee's records and balances, filterable |
| W-5 | **Shared UI** | Component group | The empty state, the field-level error, the paged list, the date and number formatting, the Bangla/English rendering |

**`e2e/` — Playwright.** Not a component of the running system — a **test suite** (D-P1-01, D-P1-31). It has no production component.

### 3.3 The module layout in `api/`

NestJS modules follow the component boundaries one-for-one. A module owns its controller, its service and its repository access; **a module reaches another module's data only through that module's service**, never through another module's repository.

```
api/src/
├── app.module.ts
├── common/
│   ├── guards/          role.guard.ts, ownership.guard.ts
│   ├── filters/         global-exception.filter.ts
│   ├── interceptors/    correlation-id.interceptor.ts
│   └── dto/             paged-query.dto.ts, api-error.dto.ts
├── auth/                ← C-1
├── identity/            ← C-2   (guards; the account and team lookup)
├── leave-types/         ← C-3
├── leave-requests/      ← C-4
├── balances/            ← C-5
├── manager/             ← C-6
├── hr/                  ← C-7
├── letters/             ← C-8
├── domain/              ← C-9 … C-13   (pure; no NestJS DI, no repository)
│   ├── working-days.ts        ← C-9
│   ├── year-split.ts          ← C-9
│   ├── balance-rules.ts       ← C-10
│   ├── overlap-rules.ts       ← C-11
│   ├── lifecycle-rules.ts     ← C-12
│   └── letter-rules.ts        ← C-13 (field set, template resolution, placeholder substitution)
└── persistence/         ← C-14   (six repositories)
```

**Why `domain/` holds no NestJS DI and no repository.** This is the structural expression of NFR-15 and mentor Test rule 2 — *"Unit tests cover each business rule away from the database and the network"*. If a domain rule could reach a repository, that test could not exist. It also satisfies NFR-19's *"one shared piece instead of copies"*: the working-day count exists **once**, and the preview, the submission response, the manager's decision view and the letter all call it.

### 3.4 The web part's dependency direction

`web/` calls the API over HTTP and holds **no** leave logic of its own. The reason is the same one that made the working-day count a shared component: **UX-01 requires the working days and the balance left to appear as soon as both dates are picked**, and the SRS §2.3 note requires *"the count is computed by one rule wherever it is displayed"*. A client-side count would be a second rule that could disagree with the server's. The preview is therefore a server call — `POST /api/leave-requests/preview` — and the web part renders what it returns.

---

## 4. Method Signatures — The Shape

The method signatures live in `component-methods.md`. The conventions are fixed here so that all five artefacts agree.

| Convention | Rule |
|------------|------|
| **Return type** | Every method returns a plain result object or a domain value. **No method returns a database row directly** to a controller — the row shape is a persistence concern, and the SRS fixes the *fields*, not the wire shape |
| **Errors** | A method **throws** a typed domain error for a refusal; the controller maps it to a status code. The status code is **never** chosen inside a domain rule |
| **Status code placement** | Only the HTTP boundary component chooses 200 / 201 / 401 / 403 / 404 / 409 / 422. The mapping is fixed by SRS §2 and is identical everywhere |
| **Date type** | A working date is a **`date`**, not a timestamp — a leave day has no time-of-day (SRS §3.3, §3.5) |
| **Timestamp type** | A point in time is a **`timestamp with time zone`**, always UTC on storage and rendered in Dhaka time (NFR-08, NFR-12) |
| **Paging** | Every list method takes a paged query and returns `{ items, page, pageSize, total }` — FR-12 and mentor Build line 8 |
| **Actor** | Every method that touches a request or a balance receives the **acting user** explicitly. There is no ambient "current user" — that is what makes the ownership test auditable |

### 4.1 The status-code map, fixed once

Derived from SRS §2.1, §2.2, §2.3, §2.4, §2.5. It is stated here once so that no component re-derives it.

| Condition | Code | Where it arises |
|-----------|------|-----------------|
| No token, expired token, bad credentials, inactive account | **401** | C-1, and the guard on every route |
| A valid token but the wrong role for the route | **403** | C-2's role guard |
| The record exists but belongs to another user or another team — **or does not exist** | **404** | C-2's ownership guard — never 403 (NFR-13, SR-14) |
| Invalid input, naming the bad field | **422** | C-15, from the validation pipe |
| The request is already decided; self-approval; cancel after a decision | **409** | C-12 |
| Overlap with another of the employee's requests | **409** | C-11 |
| Insufficient balance, at submission **or** at approval | **409** | C-10 — the code is the same at both ends (D-P1-40, SR-04) |
| A rejection with no comment | **422** | C-6's validation — a missing required field, not a conflict |
| The letter on a request that is not approved | **404** | C-8 — the record is not a letter-bearing record for that caller |

---

## 5. The Transaction Boundaries

There are exactly **three** places where more than one row changes, and each is one transaction. This is the single most consequential structural decision in the design, and it comes from SRS §1.2's reason 1.

| # | Transaction | Encloses | Guarantees |
|---|-------------|----------|-----------|
| **T-1** | **Submission** | The overlap test, the per-year balance sufficiency test, the request insert, the split-row inserts | The request is created **only** if both refusals pass. **No balance row is touched** — nothing is reserved (SR-03) |
| **T-2** | **Approval** | The pending-state check, the self-approval check, the overlap re-check, the per-year sufficiency re-check, the status and decider write, the `used_days` increments | The balance never goes below zero, even under concurrent approvals (INV-3). The deduction is `opening_days − used_days ≥ 0` at every commit |
| **T-3** | **Cancellation** | The pending-state check, the status write | The status becomes `CANCELLED` and the record is retained. **No balance row is touched** (SR-03) |

**The row lock.** Inside T-2 the balance rows for the affected years are read **for update**, so the check-and-deduct is one atomic operation rather than two racing reads. This is what SRS §1.2's reason 1 says PostgreSQL is chosen for.

**What is *not* a transaction.** Rejection (one row write), the preview (read-only — it creates nothing, SRS §2.3), and the letter generation (read-only — no PDF is stored, D-P1-15).

---

## 6. The Dependency Model

`component-dependency.md` holds the full matrix. The governing rules:

1. **A dependency is one-directional and declared.** `domain/` depends on nothing. `persistence/` depends on nothing but the database. `domain/` never depends on `persistence/`.
2. **A module reaches another module's data only through its service.** No module imports another module's repository. This is what keeps the ownership test in one place.
3. **The `web/` part depends on the API over HTTP only.** It never connects to PostgreSQL.
4. **`e2e/` depends on the running stack only**, as a client.

**The cycles the model must not create.** The obvious risk is `LeaveRequests → Balances → LeaveRequests` (a request needs a balance; a balance needs a request). It is avoided because **the balance arithmetic is in `domain/`, not in the balance module**: `domain/balance-rules.ts` takes plain numbers and returns plain numbers, and neither module depends on the other — both depend on `domain/`.

---

## 7. The ERD

The ERD is drawn from SRS §3 and §4, and it is a **faithful representation of the six approved entities** — their fields, their constraints and their relationships. It adds **no** entity, **no** field and **no** relationship that the SRS does not state.

| Entity | Fields from SRS §3 | Keys and constraints the ERD must carry |
|--------|--------------------|--------------------------------------------|
| **User** | `id`, `email`, `password_hash`, `full_name`, `role`, `manager_id`, `is_active`, `created_at` | `email` unique not null; `role` enum of three; `manager_id` nullable, **required** for `EMPLOYEE`, **optional** for `MANAGER`, **null** for `HR_OFFICER`; self-reference prohibited (INV-5a) |
| **LeaveType** | `id`, `code`, `name_en`, `name_bn` | `code` unique not null; exactly three rows (SR-11) |
| **LeaveRequest** | `id`, `employee_id`, `leave_type_id`, `start_date`, `end_date`, `reason`, `working_days`, `status`, `decided_by_id`, `decided_at`, `manager_comment`, `created_at` | `end_date ≥ start_date`; `working_days ≥ 0`; `status` enum of four; `decided_by_id` and `decided_at` null **iff** `PENDING` (INV-7); `manager_comment` not null when `REJECTED` (INV-6); `decided_by_id ≠ employee_id` (INV-5) |
| **LeaveBalance** | `id`, `employee_id`, `leave_type_id`, `leave_year`, `opening_days`, `used_days` | unique on (`employee_id`, `leave_type_id`, `leave_year`); `opening_days ≥ 0`; `used_days ≥ 0` default 0; `opening_days − used_days ≥ 0` (INV-3) |
| **LeaveRequestYearSplit** | `id`, `leave_request_id`, `leave_year`, `working_days`, `balance_id` | unique on (`leave_request_id`, `leave_year`); `working_days ≥ 0`; the sum of the rows equals the request's `working_days` (INV-1) |
| **LeaveTemplate** | `id`, `locale`, `leave_type_id`, `body`, `is_active` | `locale` enum of `en`/`bn`; `leave_type_id` nullable — **null means the generic template for that locale**; unique on (`locale`, `leave_type_id`); the seven letter fields; `is_active` default true |

**The one thing the ERD cannot carry, and therefore is stated beside it.** A plain unique index over (`locale`, `leave_type_id`) treats `NULL` as distinct from every other value, so it would permit several generic templates for the same locale. The "at most one generic template per locale" rule is a **separate, explicit** constraint — SRS §3.6 says so in as many words. The ERD shows the composite unique constraint; the extra null-half constraint is recorded as a note beneath it, exactly as the SRS does.

---

## 8. The Architecture Diagram

The architecture diagram shows the **three containers** and the four parts of the running system, plus the `e2e/` test suite as a client.

```
Browser ──HTTP──▶ web (Next.js) ──HTTP /api──▶ api (NestJS) ──SQL──▶ PostgreSQL
   ▲                    │                            │
   │                    └── session cookie ──────────┘
   └── Playwright (e2e/) drives the browser
```

**The points the diagram must make**

| Point | Why it matters |
|-------|---------------|
| `web/` and `api/` are **separate containers** | D-P1-31 |
| `e2e/` is **not** a container — it drives the browser from outside | D-P1-01, D-P1-31 |
| The database is reached **by service name** on the Compose network; its port is published only if the local demo needs it, **never** to `0.0.0.0/0` | SRS §1.1, SECURITY-07 |
| The `api` container is the **only** thing that touches PostgreSQL | The web part has no database credentials to leak (SECURITY-07) |
| The `web` part holds **no leave logic** | The one-rule working-day count |

---

## 9. Design Decisions That Need The User's Answer

`application-design.md` Step 4 requires context-appropriate questions, and Step 8 makes analysing the answers mandatory. These are the questions where the approved documents genuinely leave the design open. Each one is a **design** choice, not a business-rule choice — no question below asks for a rule, a threshold, a role or a scope change.

The questions are embedded in this plan with the `[Answer]:` tag format, per `common/question-format-guide.md`.

### 9.1 Component Identification

**Question 1 — Where the object-level ownership check lives.**

SRS §2.1 and NFR-13 require that a record belonging to another user answers **404**, not 403. The SRS does not say *where* that check happens.

A) **A dedicated ownership guard, applied by the route decorator** — the check is declared where the route is declared, and each guarded route names the ownership predicate it needs

B) **A check inside each service method** — the service resolves the record and compares the owner itself

C) **Both** — the guard answers 404 for the common case, and the service re-checks before mutating

D) Other (please describe after [Answer]: tag below)

[Answer]: **C — Both.** The Route Guard handles authentication and role-level checks; the service layer enforces object-level ownership/access.

**Question 2 — The team boundary for a manager's *subordinate managers*.**

SRS §3.1 states that a `MANAGER` may be supervised by their own line manager, and REL-1 says a manager manages *"one or more `EMPLOYEE` users and may also manage other `MANAGER` users"*. The SRS does **not** say whether a manager's team view includes their subordinate managers' requests, or only the employees directly assigned to them.

A) **Direct reports only** — the manager's team is exactly the users whose `manager_id` is that manager

B) **Direct reports and subordinate managers** — the team is the whole subtree below the manager

C) Other (please describe after [Answer]: tag below)

[Answer]: **B.** The manager's team view includes the requests of their **direct Employees** and of their **directly subordinate Managers** — the subordinate managers' *own* leave requests only. It does **not** automatically include the requests from the subordinate managers' own teams; the subtree does not propagate.

> **Recorded as the user stated it.** This narrows option B as it was worded above. The team's membership is exactly: users whose `manager_id` is this manager, **plus** the leave requests submitted by such users who are themselves `MANAGER`s — and no further. The subtree below a directly subordinate manager is **not** in this manager's view.

### 9.2 Component Methods

**Question 3 — Where the working-day and year-split calculation lives.**

The design must have **one** rule (SRS §2.3). The question is the *shape* of that shared piece, which determines whether the unit tests can run away from the database.

A) **A pure domain module** — plain functions over `date` values, no framework types, no repository access; the service layer adapts them

B) **A NestJS injectable service** with no repository dependency — idiomatic DI, still testable without a database

C) Other (please describe after [Answer]: tag below)

[Answer]: **A.** A dependency-free pure working-day/year-split module in `domain/`.

**Question 4 — Whether the preview and the submission share one code path.**

SRS §2.3 requires the preview and the submission to return *"the same figures"*. The design can share the computation only, or share the whole submission path.

A) **Share the computation only** — the preview runs the same rule functions and the same balance read, but creates nothing and takes no transaction

B) **Share the whole path** — the preview calls the same service method with a "dry run" flag

C) Other (please describe after [Answer]: tag below)

[Answer]: **B.** The preview and the submission remain **separate workflows**, but they **reuse the same calculation function**.

> **Recorded as the user stated it.** This is option B's *label* with option A's *mechanism*: two distinct service entry points, one shared computation. The preview is read-only and creates nothing (SRS §2.3); the submission runs inside T-1. Both call the same `domain/` working-day and year-split functions, so the "one rule" requirement (SRS §2.3 note) holds.

### 9.3 Service Layer Design

**Question 5 — The shape of the approval transaction.**

T-2 above encloses five checks and two writes in one transaction. The question is whether the checks are explicit steps inside the transaction, or a separate pre-check that runs before it.

A) **All checks inside the transaction** — one method, one transaction, checks and writes interleaved; the row locks are taken before the checks

B) **A separate pre-check, then a transaction for the writes** — the checks run first and the transaction only applies the outcome

C) Other (please describe after [Answer]: tag below)

[Answer]: **A.** Perform the balance row locking, the latest balance read, the validation and the deduction **inside the approval transaction**.

> **Recorded as the user stated it.** This is the whole of T-2 inside one transaction: the `for update` lock on the affected balance rows is taken **first**, then the latest balance is read, then the per-year sufficiency validation runs, then the deduction is applied. There is no separate pre-check outside the transaction and therefore no window in which a stale balance could pass a check and then be applied.

**Question 6 — Where the "current and projected balance" for the manager's decision view is computed.**

D-P1-17 requires the manager to see the current balance and the balance projected **after approval**, per affected year.

A) **A dedicated method on the balance engine** — one call returns, for each affected year, the current remaining balance and the projected remaining balance

B) **The request-detail service assembles it** from a balance read plus the request's split rows

C) Other (please describe after [Answer]: tag below)

[Answer]: **A.** The backend service layer calculates the current and the projected balances.

### 9.4 Component Dependencies

**Question 7 — Whether the letter renderer is an in-process component or an external one.**

SRS §3.6 requires the letter to be rendered on demand with no unresolved placeholder, in Bangla and English. The design question is whether PDF generation is a library call inside `api/`, or a separate process.

A) **In-process** — a rendering library inside the `api/` container; the letter endpoint returns the PDF bytes; no stored copy (D-P1-15)

B) **A separate renderer process** — the API calls out to a rendering service over the Compose network

C) Other (please describe after [Answer]: tag below)

[Answer]: **A.** Generate bilingual PDF letters using an **in-process** NestJS renderer; no external rendering service.

**Question 8 — Whether the web part holds a session or a token.**

SRS §2.2 returns *"access token + the authenticated user's identity and role"*. The approved documents do not say how the browser keeps it.

A) **A token held by the web part**, sent on each API call

B) **An HTTP-only session cookie** set by the API; the web part never holds the credential

C) Other (please describe after [Answer]: tag below)

[Answer]: **C — a JWT stored in an HttpOnly cookie.** The token is never held by the web part's JavaScript and is never readable by script.

> **Recorded as the user stated it.** The user asked that the required cookie-security, CSRF, expiry and logout implications be analysed **without inventing new business rules**. That analysis is in §9.4.1 below, and it is **derived** from the approved documents only. The one place where the analysis reaches the edge of the approved scope — the absence of a `/logout` endpoint — is **flagged**, not resolved by invention.

#### 9.4.1 The HttpOnly-cookie implications, derived from the approved documents

**Cookie attributes.** The cookie is **HttpOnly** (script cannot read it), **Secure** (TLS only), **SameSite=Strict** (the cookie is not attached to cross-site requests), and **Path=/api** so it is sent only to the API's own routes. The browser stores it; the web part never holds the credential. This satisfies D-P1-19's *"credentials via local env configuration"* and keeps the credential out of the browser's JavaScript heap.

**CSRF.** Because the cookie is attached automatically by the browser, a state-changing request can be forged by a third-party site unless something stops it. `SameSite=Strict` is the primary control: a cross-site request does not carry the cookie at all, so the request is unauthenticated and answers **401**. The design therefore adds **no CSRF token and no CSRF endpoint** — that would be a new endpoint and a new rule, and neither is in the approved documents. **Cross-origin API calls from the browser are refused by the CORS policy**: the API accepts only the web container's origin, and every other origin is rejected. NFR-13's *"deny by default"* covers this. The consequence to record: **the API must not be configured with a permissive CORS origin, and must not use `SameSite=None`** — both would break the CSRF position.

**Expiry.** The JWT carries its own expiry, and the API rejects an expired token with **401** (SRS §2.1). The cookie's `Max-Age` is set to the **same** instant as the token's expiry, so the browser discards the cookie at the same moment the API would refuse the token. There is **no refresh token** — the approved documents define one sign-in endpoint and no refresh endpoint, and a refresh token would be a new entity and a new rule (the session table is explicitly *not modelled*, SRS §3.7). The consequence to record: **an expired session requires a new sign-in**, and the web part must route the 401 back to the sign-in screen. D-P1-42 is unaffected: an already-issued token stays effective until its normal expiry, whether it is carried in a header or in a cookie.

**Logout.** Here the analysis reached the edge of the approved scope, and the finding was **stated rather than assumed away**. The user has since ruled on it — **U-1, decision B, 2026-12-15** — and the ruling is recorded below.

- The SRS originally fixed the API surface at **16 endpoints**, and SRS §2.6 named the endpoints that did **not** exist. A `/logout` route would therefore have been a **seventeenth** endpoint and a scope change.
- **The user's decision.** Add a 17th endpoint, `POST /api/auth/logout`, which **clears the browser's HttpOnly cookie** and **revokes nothing**. **No server-side JWT revocation. No session table, no token denylist, no refresh-token mechanism, no new persistence.** A previously captured JWT **remains valid until its normal expiry**. D-P1-42 is unchanged.
- **The authorised amendment.** SRS §2.2's endpoint inventory and §2.7's count were amended on 2026-12-15 to add the endpoint and move the count from **16** to **17**. §2.7's Authentication line moved from one endpoint to two. SRS §10 gained **Item 10** recording the resolution. Nothing else in the SRS was touched — §2.6, §3.7, §3.1, §5, §8, §9 and §11 are byte-unchanged, and the session/token table remains *not modelled*.
- **The residual risk, stated plainly and accepted:** until the JWT expires, a captured token stays valid. A server-side revocation list would fix it — but it would require a session or revocation table, which SRS §3.7 excludes and the decision declined.
- **The trade-off that follows from the user's own choice.** HttpOnly removes token theft through script (XSS) — the dominant risk for a browser-held token — while accepting that a stolen token stays usable until expiry. This is the standard trade, and the user has made it.

**The one item that needed the user's approval — U-1 — is now resolved.**

| Option | Behaviour | Cost | Status |
|--------|-----------|------|--------|
| **(a) No server endpoint** | The web part clears the cookie; the token expires on its own | A captured token stays valid until expiry | **Not chosen** |
| **(b) A server-side logout endpoint** | The API clears the browser's cookie on request; **it invalidates nothing** | A **17th endpoint** — an authorised change to the approved SRS surface, made by the user's explicit approval | **CHOSEN — 2026-12-15** |

**The endpoint that was added.** `POST /api/auth/logout` — authenticated, **204**, **401** when no valid credential is presented, **no body**, and **no database access of any kind**. The clearing `Set-Cookie` repeats the sign-in cookie's **name, domain and path** — the triple a browser uses to identify a cookie — with `Max-Age=0` and a past `Expires`. `HttpOnly` does not prevent the clearing: it stops *script* from reading the cookie, but the browser's cookie store processes the `Set-Cookie` header regardless of the attribute.

**The endpoint added no component, no service, no repository, no entity and no transaction.** It was absorbed into C-1, which already owned the credential. The endpoint count moved 16 → 17; the component count stayed at 15, the service count at 7, the entity count at 6 and the transaction count at 3.

### 9.5 Design Patterns

**Question 9 — How the six repositories are shaped.**

SRS §3.7 fixes the six entities and states what is *not* modelled. The design question is the repository shape.

A) **One repository per entity**, each exposing only the accessors its module needs — the balance repository, for example, exposes *"read the balance for update"* and *"increment used_days"*, not arbitrary update

B) **One data-access module** with all six entity accessors grouped together

C) Other (please describe after [Answer]: tag below)

[Answer]: **A.** One repository per SRS entity — **six repositories**.

**Question 10 — Whether the shared working-day rule is exposed to the `web/` part.**

The count must be one rule. The design can enforce that in one place only (the server), or also let the web part call a shared package.

A) **Server only** — `web/` calls the preview endpoint; the browser never computes a working-day count itself

B) **A shared package** imported by both `api/` and `web/`

C) Other (please describe after [Answer]: tag below)

[Answer]: **A.** The working-day rules remain **backend-only**; the frontend displays the backend-calculated results.

---

## 10. The Steps Of This Stage

Every step carries a checkbox, and each is marked as it is completed, per `core-workflow.md`'s plan-level checkbox enforcement.

### Step 1 — Analyze Context

- [x] Read `aidlc-docs/inception/requirements/requirements.md` and `aidlc-docs/inception/user-stories/stories.md`
- [x] Identify the key business capabilities and functional areas — the six PRD capability groups E-01…E-06, mapped onto the six SRS entities and the 17 endpoints
- [x] Determine the design scope and complexity — **Comprehensive**; 17 endpoints, 6 entities, 20 executable rules, 10 invariants, 3 role groups, 3 transaction boundaries
- [x] Read the remaining authoritative inputs — the BRD, the PRD, the personas, the epics, the QA checkpoints, the 43 recorded decisions, and the three extension baselines

### Step 2 — Create The Application Design Plan

- [x] Generate this plan, with checkboxes for application design
- [x] Focus on components, responsibilities, methods, business rules and services
- [x] Every step and sub-step carries a checkbox

### Step 3 — Include The Mandatory Design Artifacts In The Plan

- [x] Include the mandatory artefacts as plan steps — §11 below

### Step 4 — Generate Context-Appropriate Questions

- [x] Evaluate all five question categories — §9 above
- [x] Ten questions, each with meaningful options and **Other** as the last option
- [x] Every question embedded with the `[Answer]:` tag format

### Step 5 — Store The Application Design Plan

- [x] Save as `aidlc-docs/inception/plans/application-design-plan.md`
- [x] All `[Answer]:` tags present for the user to complete

### Step 6 — Request User Input

- [x] Ask the user to fill the `[Answer]:` tags in this plan

### Step 7 — Collect Answers

- [x] Wait for the user's answers
- [x] Confirm **no** `[Answer]:` tag is left blank

### Step 8 — ANALYZE ANSWERS (MANDATORY)

- [x] Check for vague or ambiguous responses — *"mix of"*, *"somewhere between"*, *"not sure"*, *"depends"*
- [x] Check for undefined criteria or terms
- [x] Check for contradictory answers
- [x] Check for missing design details
- [x] Check for answers that combine options without a decision rule
- [x] The analysis is recorded in §14 below

### Step 9 — MANDATORY Follow-up Questions

- [x] Add specific follow-up questions with `[Answer]:` tags if Step 8 reveals **any** ambiguity
- [x] Do not proceed until every ambiguity is resolved
- [x] **No follow-up question was required.** Step 8 found two answers that refine their option's wording — Q2 and Q4 — and one answer that reaches the edge of the approved scope — Q8's logout. All three are resolved by *recording the user's own wording* and, for Q8, by *flagging the residual scope question* as an unresolved item rather than inventing an answer. See §14 and §14.2. **U-1 has since been answered by the user — decision B, 2026-12-15 — and §14.2 and §9.4.1 record the resolution.**

### Step 10 — Generate The Application Design Artifacts

- [x] Create `aidlc-docs/inception/application-design/components.md` — component names, purposes, responsibilities and interfaces
- [x] Create `aidlc-docs/inception/application-design/component-methods.md` — method signatures, high-level purpose, input and output types, and the note that detailed business rules come in Functional Design
- [x] Create `aidlc-docs/inception/application-design/services.md` — service definitions, responsibilities, service interactions and orchestration
- [x] Create `aidlc-docs/inception/application-design/component-dependency.md` — the dependency matrix, the communication patterns and the data flow diagrams
- [x] Create `aidlc-docs/inception/application-design/application-design.md` — consolidating the above into one document
- [x] Draw the **architecture diagram** as a validated Mermaid diagram, with a text alternative
- [x] Draw the **ERD** as a validated Mermaid `erDiagram`, with a text alternative
- [x] Validate every Mermaid block per `common/content-validation.md` before writing

### Step 11 — Validate Design Completeness And Consistency

- [x] Every one of the **17 endpoints** maps to exactly one HTTP boundary component and one service method
- [x] Every one of the **6 entities** appears in the ERD with its approved fields and constraints
- [x] Every one of the **10 invariants** and **20 rules** is owned by a named component
- [x] The **three roles** and no fourth appear throughout
- [x] No component depends on a component that does not exist
- [x] No cycle in the dependency model
- [x] The stack is PostgreSQL, NestJS, Next.js, Playwright, Docker Compose — no substitution
- [x] **The logout endpoint's cookie clearing matches the sign-in cookie's name, domain and path, with `Max-Age=0` and a past `Expires`** — so the browser clears the HttpOnly cookie rather than creating a second one
- [x] **No server-side revocation, session table, token denylist or refresh-token mechanism was introduced** — SRS §3.7 still lists the session/token table as not modelled
- [x] **D-P1-42 and every unrelated approved decision are unchanged**
- [x] The approved documents are byte-unchanged — **except the one authorised SRS endpoint-scope amendment** (§2.2, §2.7, §10 Item 10) made under the user's approved U-1 decision B; the other eight are byte-unchanged
- [x] No application code, test, migration, seed script, dependency install, Docker implementation, commit or push was created
- [x] The validation suite reports **PASS 225 / FAIL 0** — see `audit.md` Entry 68
- [x] The validation suite reports **PASS 503 / FAIL 0** after the U-1 amendment — see `audit.md` Entry 70

### Step 12 — Log The Approval Prompt

- [x] Log the approval prompt with an ISO 8601 timestamp in `aidlc-docs/audit.md`
- [x] Include the complete approval prompt text

### Step 13 — Present The Completion Message

- [x] Present the completion message in the format from `application-design.md` Step 12

### Step 14 — Wait For Explicit Approval

- [ ] **Do not proceed** until the user explicitly approves the application design
- [ ] The approval must be clear and unambiguous

### Step 15 — Record The Approval Response

- [ ] Log the user's approval response with an ISO 8601 timestamp in `aidlc-docs/audit.md`
- [ ] Include the exact user response text
- [ ] Mark the approval status clearly

### Step 16 — Update Progress

- [ ] Mark Application Design complete in `aidlc-docs/aidlc-state.md`
- [ ] Update the "Current Status" section
- [ ] Prepare for the transition to Units Generation

---

## 11. The Mandatory Artefact Checklist

The four artefacts `application-design.md` Step 3 names, plus the two diagrams the mentor's *Plan before code* rule 4 requires, plus the consolidating document Step 10 names.

- [x] Generate `aidlc-docs/inception/application-design/components.md` with component definitions and high-level responsibilities
- [x] Generate `aidlc-docs/inception/application-design/component-methods.md` with method signatures — business rules detailed later in Functional Design
- [x] Generate `aidlc-docs/inception/application-design/services.md` with service definitions and orchestration patterns
- [x] Generate `aidlc-docs/inception/application-design/component-dependency.md` with dependency relationships and communication patterns
- [x] Generate the **architecture diagram** as a validated Mermaid diagram (NFR-26; mentor *Plan before code* line 4)
- [x] Generate the **ERD** as a validated Mermaid `erDiagram` (NFR-26; mentor *Plan before code* line 4)
- [x] Generate `aidlc-docs/inception/application-design/application-design.md` consolidating the design documents above
- [x] Validate design completeness and consistency

---

## 12. What This Stage Deliberately Does Not Do

| Not done | Why |
|----------|-----|
| No new business rule | Every rule in the design is one of SR-01…SR-20, or an invariant INV-1…INV-10, cited to the SRS |
| No new entity, field or relationship | SRS §3 fixes six entities and states the seven that are *not* modelled (SRS §3.7) |
| No fourth role | PRD §3, D-P1-18. A fourth role is a scope change and goes to the PRD's §9 |
| No performance, availability or recovery target | D-P1-23, D-P1-26. The NFR positions are quiet by decision |
| No endpoint added, removed or re-pathed | SRS §2 fixes all 16 |
| No stored PDF, no audit table, no session table, no notification table | SRS §3.7 |
| No payload schema | The SRS specifies the API *surface*; payloads are Functional Design's job |
| No screen design | The PRD §8 fixes the direction; the screens are Construction's work |
| No unit decomposition | That is Units Generation, the next stage |
| No code, test, migration, seed, install, Dockerfile, commit or push | The strict boundary for this stage |

---

## 13. The Answers, As Recorded

All ten tags are filled. The table below is the authoritative record of the ten decisions, in the user's own wording where the answer refines the option it selects.

| # | Question | Answer | Effect on the design |
|---|----------|--------|---------------------|
| 1 | Where the object-level ownership check lives | **C — Both.** Route Guard handles authentication and role-level checks; the service layer enforces object-level ownership/access | The role guard lives in `common/guards/role.guard.ts`; the ownership predicate is re-checked in the service before any mutation. Two layers, two files, one owner each |
| 2 | The team boundary for subordinate managers | **B, narrowed.** The team view includes direct Employees' and directly subordinate Managers' **own** requests; the subtree does **not** propagate | The team query is one level deep: `manager_id = me` **or** `manager_id = me AND role = MANAGER` for the request's own requester. No recursive traversal. This **closes the specification gap** flagged in Gate H Entry 67 |
| 3 | Where the working-day / year-split calculation lives | **A — a dependency-free pure module in `domain/`** | `domain/working-days.ts` and `domain/year-split.ts` are plain functions over `date` values. No NestJS DI, no repository. This is the structure that makes NFR-15's "away from the database and the network" tests possible |
| 4 | Preview vs submission code path | **B, with A's mechanism.** Separate workflows; the same calculation function | Two service entry points — `preview()` read-only, `submit()` inside T-1 — both calling the same `domain/` functions. The "one rule" requirement holds without a dry-run flag and without the preview creating anything |
| 5 | The shape of the approval transaction | **A — lock, read, validate, deduct, all inside the transaction** | T-2 takes the `for update` lock on the affected balance rows **first**, then reads the latest balance, then validates per-year sufficiency, then deducts. No pre-check outside the transaction |
| 6 | Where the current and projected balance are computed | **A — the backend service layer** | A dedicated method on the balance engine returns, per affected year, the current remaining balance and the projected remaining balance. The web part displays them |
| 7 | The letter renderer | **A — in-process NestJS renderer, no external service** | The renderer lives inside the `api/` container. No fourth container, no network hop, no Compose service. The endpoint returns the PDF bytes; nothing is stored (D-P1-15) |
| 8 | Session or token in the web part | **C — a JWT in an HttpOnly cookie** | See §9.4.1 for the derived cookie-security, CSRF, expiry and logout analysis, and for the **U-1 item — since resolved by the user's decision of 2026-12-15** |
| 9 | The shape of the six repositories | **A — one repository per entity, six in all** | `persistence/` holds exactly six repositories, each exposing only the accessors its module needs |
| 10 | Whether the working-day rule reaches the web part | **A — backend-only** | `web/` calls `POST /api/leave-requests/preview` and renders what it returns. The browser never computes a working-day count. This is what makes "one rule" enforceable |

---

## 14. Step 8 — The Answer Analysis (MANDATORY)

### 14.1 The five Step 8 checks

| # | Check | Result |
|---|-------|--------|
| 1 | **Vague or ambiguous responses** — *"mix of"*, *"somewhere between"*, *"not sure"*, *"depends"* | **No vague response.** Nine answers are a single option letter. Q2 and Q4 are precise statements that **narrow** their option's wording; the narrowing is recorded verbatim beside each tag |
| 2 | **Undefined criteria or terms** | **One term needed pinning down** — Q2's "subordinate Managers". Pinned by the user's own sentence: *"directly subordinate Managers"* and *"does not automatically include requests from the subordinate Managers' teams"*. That fixes the depth at **one level**. No other answer uses an undefined term |
| 3 | **Contradictory answers** | **None.** Each answer is checked against every other answer it touches. Q3 (pure `domain/` module), Q4 (separate workflows sharing one function) and Q10 (backend-only) are mutually consistent: one implementation of the rule, called from the server, reached by two different server entry points. Q5 (all checks inside the transaction) and Q6 (balance computed in the service layer) are consistent: the lock-then-read-then-validate order lives in the service, and the *current and projected* figures the manager sees are computed by the same layer that deducts |
| 4 | **Missing design details** | **One gap: Q8's logout.** The user explicitly asked for the logout implication to be analysed. The analysis is in §9.4.1. It produced a residual risk and **one** choice that could not be settled inside the approved scope. That choice was **recorded as an unresolved item** in §14.2 and **flagged for the user** — it was not answered by invention. **It has since been answered: the user chose option (b) on 2026-12-15** |
| 5 | **Answers that combine options without a decision rule** | **Two instances, both resolvable.** Q2 selects B but its text *narrows* B — the subtree does not propagate; the decision rule is stated in the answer itself. Q4 selects B but its mechanism is A's — separate workflows sharing one calculation function; the decision rule is stated in the answer itself. In both cases the user's own sentence *is* the decision rule, so no follow-up question is needed |

### 14.2 The item this stage created — now resolved

| # | Item | Why it was unresolved | Resolution |
|---|------|---------------------|------------|
| **U-1** | **Server-side logout** | The SRS fixed the API surface at **16 endpoints** and SRS §2.6 named the endpoints that do not exist. A `/logout` route is a **17th endpoint** and therefore a scope change. A revocation mechanism would need a session or revocation table, which SRS §3.7 explicitly excludes | **RESOLVED — the user chose option (b) on 2026-12-15.** A 17th endpoint, `POST /api/auth/logout`, was added by amending SRS §2.2 and §2.7. It clears the browser's HttpOnly cookie and **revokes nothing**: no server-side revocation, no session table, no denylist, no refresh token, no new persistence. A captured JWT stays valid until its normal expiry. D-P1-42 is unchanged |

**Nothing else is unresolved.** No answer conflicts with an approved document, and no answer required a business rule to be invented.

### 14.3 The consequence for the approved documents

**One authorised amendment.** All ten answers are design choices inside the scope the approved documents already fix. The largest of them — Q8 — changes **how** the browser holds the credential, not **what** the API exposes.

The SRS is the **one** document that has changed, and only because the user's U-1 decision B authorised exactly that: **§2.2** gained the `POST /api/auth/logout` row and two notes, **§2.7**'s count moved from 16 to 17, and **§10** gained Item 10 recording the resolution. Everything else in the SRS — the six entities, the ten relationships, the ten invariants, the twenty rules, and every other section — is unchanged. The other eight approved documents are byte-unchanged.

**Two approved documents are affected but were not modified.** `qa-checkpoints.md` §5 and `stories.md` §10 carry endpoint-coverage tables that still say sixteen. They are Gate F documents, and the instruction was *"Do not silently modify unrelated SRS content or any other approved document."* They are reported as affected, and amending them is the user's call.

### 14.4 The one thing Q2 changes about the record

Q2 closes a **specification gap** that was flagged rather than guessed at Gate H Entry 67: whether a manager's team view includes subordinate managers' requests. The answer is now on the record — **it does, one level deep, and the subtree does not propagate**. This is a design decision on a point the SRS left open, and it is recorded as such.

---

## 15. Next Step

The ten answers are in, Step 8's analysis is complete, and no follow-up question is required. The next step is **Step 10 — generate the design artefacts**: `components.md`, `component-methods.md`, `services.md`, `component-dependency.md`, the consolidating `application-design.md`, and the validated Mermaid **architecture diagram** and **ERD**.
