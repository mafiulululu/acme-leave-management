# Unit Of Work — Project 1: Leave Management (Acme Textiles)

**Stage:** Inception — Units Generation (Part 2 — Generation)
**Date:** 2026-12-15
**Status:** Generated from the approved Unit of Work Plan — awaiting the user's explicit approval at Step 17
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/inception/units-generation.md`
**Derived from:** `aidlc-docs/inception/plans/unit-of-work-plan.md` (APPROVED 2026-12-15 — §5.2 the settled nine-unit map, §5.3 this artefact's required content, §4 the ten answers and the three follow-ups); `aidlc-docs/inception/requirements/srs.md`; `aidlc-docs/inception/application-design/components.md`; `aidlc-docs/inception/application-design/services.md`; `aidlc-docs/inception/application-design/component-methods.md`; `aidlc-docs/inception/application-design/component-dependency.md`; `aidlc-docs/inception/application-design/application-design.md`; `aidlc-docs/inception/plans/execution-plan.md`; `aidlc-docs/inception/user-stories/stories.md`; `aidlc-docs/inception/user-stories/qa-checkpoints.md`.

---

## 1. What This Document Does

### 1.1 The nine unit definitions

This document defines the **nine units of work** the approved plan settled, and for each one states its responsibilities, the components, services and transactions it owns, the rules, invariants and relationships it carries, the code organization strategy that places it, its unit-level acceptance and validation requirements, and what it explicitly does not contain.

**It creates nothing.** No requirement, business rule, invariant, relationship, entity, role, endpoint, component, service, transaction, story, acceptance criterion or QA checkpoint is created, removed or renumbered. Every identifier below is read from an approved artefact.

### 1.2 The content contract this document satisfies

`unit-of-work-plan.md` §5.3 fixes what this artefact must contain. Each item is located below.

| Required content | Where |
|------------------|-------|
| The unit definitions and responsibilities | §3 |
| The components and services each unit owns | §3, per unit — *Owns* |
| The rules, invariants and relationships each unit owns | §3, per unit — *Rules, invariants and relationships* |
| The transaction each unit owns | §3, per unit — *Owns* |
| The **code organization strategy** (greenfield) | **§5** |
| The unit-level acceptance and validation requirements | §6 |
| What each unit explicitly does not contain | §4 |

### 1.3 The identifier convention this document uses

**Every `SR-nn`, `INV-n`, `REL-n`, `FR-nn`, `NFR-nn`, `BR-n` and `UX-nn` in this document uses the SRS's numbering**, read from `srs.md` §4.1 (INV-1…INV-10 and INV-5a), §4 (REL-1…REL-10), §5 (SR-01…SR-20) and §7.2 (FR, NFR, BR, UX). This is the numbering `stories.md` and `qa-checkpoints.md` §4.1/§4.2 already use, so the traces below agree with the Gate F artefacts without translation.

> **A numbering conflict exists in the approved design layer, and it is reported, not fixed.** `components.md` §7, `services.md` §8 and the `**Rules enforced.**` lines of `component-methods.md` number the same rules and invariants **differently** from the SRS — `components.md` §7 lists **19** SR rows where the SRS has **20** (SR-20 is absent), plus two unnumbered rows, and every one of the 19 differs in meaning; its eleven INV rows differ from the SRS's eleven on INV-2, INV-4, INV-8, INV-9 and INV-10. `application-design.md` is internally inconsistent: its §2 and §6 tables use the SRS numbering while its ERD constraint table uses the design numbering. **No approved artefact was modified to resolve this** — the user's instruction forbids modifying approved artefacts. This document does not propagate the design layer's labels, and §7.2 records the conflict as a finding for the user's decision.

### 1.4 The three coordination facts the split must not break

`execution-plan.md` §Multi-Module Coordination fixes three facts. Each is honoured by the unit boundaries below, and each is restated where the unit that carries it would otherwise be at risk.

| # | Fact | How the split honours it |
|---|------|--------------------------|
| 1 | **The balance has a single owner.** It moves only on approval and never below zero. Five paths read it; one path writes it. *"This must not be split across units."* | **U-5 is the sole writer.** `services.md:248` records `LeaveBalanceRepository.incrementUsedDays` called from exactly one place — S-5's `approve`. Every other path reads. U-4, U-6 and U-7 read the balance; none writes it |
| 2 | **One rule computes the working-day and balance figures wherever they are displayed.** The submission, the preview and the manager's decision view must agree exactly | **U-2 holds the four pure rules together** — C-9, C-10, C-11, C-12. The agreement is structural, not conventional: there is one `domain/working-days.ts` and every caller calls it |
| 3 | **The letter path has a one-way dependency on the request record.** No PDF copy is stored at approval time | **U-7 depends on U-4; U-4 does not depend on U-7.** The request path never calls the letter path. See `unit-of-work-dependency.md` §2 |

---

## 2. The Nine Units At A Glance

This is the approved `unit-of-work-plan.md` §5.2 map, carried through unchanged. **No tenth unit exists, and no unit boundary moved.**

| Unit | Holds | Owns (component / service / transaction) | Depends on | Stories |
|------|-------|-----------------------------------------|------------|---------|
| **U-1 — Foundations and Data Access** | The repository layer, the entity mapping, the migration shapes, the cross-cutting error handling, the configuration | **C-14** (repositories), **C-15** (error handling) | *(nothing)* | 5 |
| **U-2 — Pure Domain Rules** | The **four** pure modules: working days, balance, overlap, lifecycle | **C-9**, **C-10**, **C-11**, **C-12** | *(nothing — pure)* | 1 |
| **U-3 — Access and Accounts** | The auth boundary and service (sign-in **and** logout), the identity guard, the team resolution, the leave-types read | **C-1**, **C-2**, **C-3**; **S-1**, **S-2** | U-1, U-2 | 4 |
| **U-4 — Employee Leave** | The employee's own requests **and balances**: list, detail, preview, submit (T-1), cancel (T-3) | **C-4**, **C-5**; **S-3**, **S-4**; **T-1**, **T-3** | U-1, U-2, U-3 | 23 |
| **U-5 — Manager Decisions** | The team's requests, the decision view, approve (T-2), reject — **the only writer of `used_days`** | **C-6**; **S-5**; **T-2** | U-1, U-2, U-3 | 13 |
| **U-6 — HR Records** | The read-only HR surface: every employee's requests and balances | **C-7**; **S-6** | U-1, U-2, U-3 | 2 |
| **U-7 — Letters** | The letter read, the template resolution, the in-process PDF rendering | **C-8**, **C-13**; **S-7** | U-1, U-2, U-3, **U-4** | 9 |
| **U-8 — Web** | The five `web/` components: sign-in, the three shells, the shared UI | **W-1**, **W-2**, **W-3**, **W-4**, **W-5** | The API's HTTP contract | 1 |
| **U-9 — End-to-End** | The `e2e/` suite and the cross-unit regression runs | *(not a component — `components.md` §4)* | U-1…U-8, running | 0 |
| | | **15 `api/` + 5 `web/` components · 7 services · 3 transactions** | | **58** |

**The counts are the approved Gate H counts.** 15 `api/` components (8 boundary + 5 domain + 1 persistence + 1 cross-cutting), 5 `web/` components, 7 services, 3 transactions, 17 endpoints, 6 entities. **Every component, service and transaction is assigned exactly once.**

### 2.1 The assignment is complete and non-overlapping

| Group | Ids | Assigned | Unassigned | Double-assigned |
|-------|-----|----------|------------|-----------------|
| `api/` components | C-1 … C-15 | **15** | 0 | 0 |
| `web/` components | W-1 … W-5 | **5** | 0 | 0 |
| Services | S-1 … S-7 | **7** | 0 | 0 |
| Transactions | T-1 … T-3 | **3** | 0 | 0 |
| Endpoints | 17 | **17** — each served by exactly one component and one service method | 0 | 0 |

**T-1 and T-3 are wholly in U-4; T-2 is wholly in U-5.** Each transaction sits inside one unit, co-located with the service that opens it. `unit-of-work-plan.md` §1.3 states the rule: *"A unit boundary that splits a transaction is not a boundary this stage is allowed to draw."* No transaction is split.

---

## 3. The Unit Definitions

### 3.1 U-1 — Foundations and Data Access

**Purpose.** The floor everything else stands on: the data access, the entity mapping, the migration shapes and the one place where a failure becomes a response.

**Owns.**

| Kind | Ids | What |
|------|-----|------|
| Components | **C-14** Repositories *(persistence)* | Six repositories, one per SRS entity — `UserRepository`, `LeaveTypeRepository`, `LeaveRequestRepository`, `LeaveBalanceRepository`, `LeaveRequestYearSplitRepository`, `LeaveTemplateRepository` |
| Components | **C-15** Error Handling *(cross-cutting)* | The global exception filter, the error payload shape, the status-code mapping, the fail-closed behaviour |
| Services | *(none)* | C-14 and C-15 are not served by a service. The six repositories are reached through the services of the units that use them |
| Transactions | *(none)* | No transaction opens here. `component-dependency.md` constraint 10 — only T-1, T-2 and T-3 may open one |

**Depends on.** *(nothing)*

**Responsibilities**, read from `components.md` C-14 and C-15:

| # | Responsibility | Source |
|---|----------------|--------|
| 1 | Expose, per repository, **only the accessors its module needs** — no generic `update(entity)`, no general-purpose query builder that would let a caller bypass a rule | `components.md` C-14 |
| 2 | Expose **`find for update`** on the balance repository — the row lock T-2 needs | `components.md` C-14 |
| 3 | Expose **`increment used_days`** on the balance repository — the single write path | `components.md` C-14; `services.md:248` |
| 4 | Know the **shape** of a row and how to lock it, and **no business rule** — whether a deduction is allowed is C-10's answer, not the repository's | `components.md` C-14 |
| 5 | Map a typed domain error to its status code | `components.md` C-15 responsibility 1 |
| 6 | Produce the error payload, naming the offending field where there is one | `components.md` C-15 responsibility 2 |
| 7 | **Fail closed** — an unhandled error produces a generic failure, never a stack trace or a database message | `components.md` C-15 responsibility 3; SECURITY-05, SECURITY-15 |
| 8 | Apply the validation pipe's **422** for malformed input | `components.md` C-15 responsibility 4 |

**Rules, invariants and relationships this unit carries** — the SRS-numbered identifiers that appear in the `Traces to:` lines of U-1's five stories, their 20 acceptance criteria and their 20 QA checkpoints:

| Kind | Ids |
|------|-----|
| Specification rules | **SR-02**, **SR-06**, **SR-12**, **SR-16**, **SR-17** |
| Invariants | **INV-5a** |
| Relationships | **REL-1** |
| Functional requirements | **FR-03**, **FR-08**, **FR-10**, **FR-11** |
| Non-functional requirements | **NFR-05**, **NFR-06**, **NFR-09** |
| Business rules | **BR-2**, **BR-6**, **BR-9**, **BR-17** |

**The two rules U-1 owns structurally, not merely by trace.** SR-02 (a balance row's `leave_year` is the calendar year and the three key columns are unique together) and SR-06 (a new year's balance row starts at the fixed opening value) are **row-shape** rules. They hold because of what C-14's entity mapping and unique constraints are, not because a service checked them. REL-1 (the finite manager hierarchy rooted at one top manager) is likewise carried by the `User` row shape and the seed.

**The invariant U-1 owns.** **INV-5a** — a user's `manager_id` is never equal to their own `id`. `components.md` §7 records the owner as *"C-14 — the write path"*: it is a storage-level constraint on the row, and no route changes an assignment (D-P1-20), so the write path that could violate it is the seed.

**Stories, criteria and checkpoints.** **5** stories · **20** acceptance criteria · **20** numbered checkpoints. The story ids are in `unit-of-work-story-map.md` §3.

**Migration design, not migration application.** Q3's answer permits migration design and shape to be documented here and requires that *"actual migration creation and application must remain under my control during Construction."* This document documents the **shapes**; it creates no migration, applies none, and touches no database.

### 3.2 U-2 — Pure Domain Rules

**Purpose.** The four genuinely pure rule modules — the single rule that computes the working-day and balance figures wherever they are displayed.

**Owns.**

| Kind | Ids | What |
|------|-----|------|
| Components | **C-9** Working-Day Engine *(domain rule)* | `domain/working-days.ts` and `domain/year-split.ts` — the count and the calendar-year split |
| Components | **C-10** Balance Engine *(domain rule)* | `domain/balance-rules.ts` — the remaining-balance arithmetic, the per-year sufficiency test, the current and projected figures |
| Components | **C-11** Overlap Engine *(domain rule)* | `domain/overlap-rules.ts` — the overlap test |
| Components | **C-12** Request Lifecycle *(domain rule)* | `domain/lifecycle-rules.ts` — the four statuses and the rules about moving between them |
| Services | *(none)* | A domain rule is asked one question at a time by a service. It is not served by one |
| Transactions | *(none)* | Pure — no database, no network, no transaction |

**Depends on.** *(nothing — pure)*

**Responsibilities**, read from `components.md` C-9 … C-12:

| # | Responsibility | Component |
|---|----------------|-----------|
| 1 | Count the working days between two dates — Friday and Saturday are the non-working days | C-9 |
| 2 | Split a request's working days across the calendar years the range touches | C-9 |
| 3 | Compute the remaining balance — `opening_days − used_days` | C-10 |
| 4 | Test per-year sufficiency for a set of year splits | C-10 |
| 5 | Compute the **current** and the **projected** remaining balance per affected year (D-P1-17) | C-10 |
| 6 | Enforce the never-below-zero invariant | C-10 |
| 7 | Test whether a proposed range overlaps one of the employee's existing requests | C-11 |
| 8 | Exclude the request being decided from the comparison when it is already recorded | C-11 |
| 9 | Hold the four statuses — `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED` | C-12 |
| 10 | Test whether a request is still pending; test whether a cancellation is permitted | C-12 |
| 11 | Test the PENDING-if-and-only-if-decided-fields rule, and the decided-fields rule for a rejection | C-12 |
| 12 | **Be pure** — no database, no network, no framework types (NFR-15) | C-9 … C-12 |

**The holiday calendar is not modelled.** SRS §3.7 excludes it, so there is no public-holiday lookup in C-9 — only the weekend rule the SRS states.

**Rules, invariants and relationships this unit carries** — from the traces of U-2's one story, its 5 acceptance criteria and its 5 checkpoints:

| Kind | Ids |
|------|-----|
| Specification rules | **SR-08**, **SR-12**, **SR-13** |
| Invariants | **INV-7**, **INV-9** |
| Functional requirements | **FR-11** |
| Business rules | **BR-12** |

**U-2's story count is not a measure of its work.** The four pure modules are exercised through the API-level checkpoints of the stories in U-4, U-5, U-6 and U-7 — the preview, the submission, the decision view and the letter all call the same `domain/` functions. §6.2 places the domain-rule checkpoints with U-2, where they run with no database and no network.

**What U-2's purity is, precisely.** `component-dependency.md` §3.1 records that C-9 … C-13 have no outgoing dependency at all, and D-1 requires that `domain/` depend on nothing. U-2 holds **C-9, C-10, C-11 and C-12 only**. **C-13 is not in U-2** — Follow-up 2's answer assigned the whole of C-13 to U-7, including `domain/letter-rules.ts` and the in-process rendering call, because C-13 is the only one of C-9 … C-13 that reaches an external library. U-2's purity is therefore literally true under D-1, with no qualifying note.

### 3.3 U-3 — Access and Accounts

**Purpose.** The access boundary: who is calling, may they see this thing, and what are the three fixed leave types.

**Owns.**

| Kind | Ids | What |
|------|-----|------|
| Components | **C-1** Auth | The sign-in endpoint, the logout endpoint, the credential check, the inactive-account block, the token issue, the cookie it sets and the cookie it clears |
| Components | **C-2** Identity & Access | The role guard, the ownership guard, the team-membership resolution |
| Components | **C-3** Leave Types | `GET /api/leave-types` — exactly three fixed rows |
| Services | **S-1** `AuthService` | `signIn`, `logout` — 2 endpoints |
| Services | **S-2** `LeaveTypesService` | `list` — 1 endpoint |
| Transactions | *(none)* | Sign-in is a query with a token issue; logout writes nothing; the leave-type list is a read. `services.md` §5.4 records logout explicitly: *"It writes nothing — no session row, no revocation row, no audit row. There is no state to make atomic"* |
| Document | **The initial shared OpenAPI document** | **D-UG-01.** U-3 creates the initial shared API contract. The other API units add or update their own endpoint contracts in it; U-8 consumes it |

**Depends on.** U-1, U-2

**The initial shared OpenAPI document — D-UG-01.** U-3 owns the **initial** shared OpenAPI document. The decision is the user's, recorded on 2026-12-15. **NFR-01** fixes that the document is committed, named `openapi` / `swagger` / `api-docs`, at most four folders deep, and matches every endpoint; **D-UG-01 fixes which unit authors it.** The division of labour is: **U-3 creates the initial shared document; every other API unit — U-4, U-5, U-6 and U-7 — adds or updates its own endpoint contracts; U-8 consumes the API contract for the frontend implementation.** The OpenAPI document is a **document artefact, not a component, service or transaction**, so the §2 map's component/service/transaction assignment is **unchanged** and every id stays assigned exactly once. **No approved decision fixes the document's file path**, and none is invented here — see §5.6 and `unit-of-work-dependency.md` §3.3.

**Responsibilities**, read from `components.md` C-1, C-2 and C-3:

| # | Responsibility | Component |
|---|----------------|-----------|
| 1 | Verify the submitted email and password against the account record | C-1 |
| 2 | Refuse an inactive account — **401**, the same code as bad credentials, so the endpoint does not confirm whether the account exists (D-P1-41) | C-1 |
| 3 | Issue the access token carrying the account's identity and role (D-P1-18) | C-1 |
| 4 | Set the credential as an **HttpOnly** cookie with `Secure`, `SameSite=Strict`, `Path=/api` and a `Max-Age` equal to the token's expiry | C-1 |
| 5 | **Clear the access-token cookie on logout** — the same cookie, the same name and `Path`, with an expired value and a zero `Max-Age` | C-1 |
| 6 | **Revoke nothing.** Logout persists no state, holds no denylist and invalidates no token server-side | C-1 |
| 7 | Authenticate the request from the cookie or the bearer header | C-2 |
| 8 | Apply the **role** check for the route — `EMPLOYEE`, `MANAGER` or `HR_OFFICER`; deny by default | C-2 |
| 9 | Apply the **object-level** ownership check — a record belonging to another user or another team answers **404**, never 403 | C-2 |
| 10 | Reject a token whose expiry has passed; resolve the acting user | C-2 |
| 11 | Return the three fixed leave types with their English and Bangla names | C-3 |

**The team boundary is one level deep.** C-2 resolves `manager_id = <me>` and includes those users' own requests. It does **not** traverse further — a subordinate manager's own team is not in scope. This is one query, not a recursive traversal.

**Rules, invariants and relationships this unit carries** — from the traces of U-3's four stories, their 19 acceptance criteria and their 19 numbered checkpoints (plus the 5 §6 inactive-account rows):

| Kind | Ids |
|------|-----|
| Specification rules | **SR-11**, **SR-15**, **SR-17** |
| Relationships | **REL-4** |
| Functional requirements | **FR-07**, **FR-08**, **FR-09** |
| Non-functional requirements | **NFR-07**, **NFR-13** |
| Business rules | **BR-11**, **BR-15**, **BR-17** |

**The routes that deliberately do not exist.** SRS §2.6 names them: account creation, role change, password reset and team assignment. None is exposed, and none may be added. E-06-S12's checkpoints prove their absence, and §1.4 of the story map records why that story resolves to C-1.

**The logout coverage gap is stated in §6.3.3**, in this unit's own validation requirements, exactly as Q7's answer option A directs.

### 3.4 U-4 — Employee Leave

**Purpose.** The employee's own surface — their requests **and** their balances — including the two transactions that write a request.

**Owns.**

| Kind | Ids | What |
|------|-----|------|
| Components | **C-4** Leave Requests (employee) | Five of the eight employee endpoints — the list, the detail, the submit, the preview and the cancel |
| Components | **C-5** Balances (employee) | `GET /api/balances` — the employee's own balances |
| Services | **S-3** `EmployeeRequestsService` | `listOwn`, `getOwn`, `preview`, `submit`, `cancel` — 5 endpoints |
| Services | **S-4** `EmployeeBalancesService` | `listOwn` — 1 endpoint |
| Transactions | **T-1** Submission | `EmployeeRequestsService.submit` — the overlap test, the per-year sufficiency test, the request insert, the split-row inserts |
| Transactions | **T-3** Cancellation | `EmployeeRequestsService.cancel` — the pending check and the status write |

**Depends on.** U-1, U-2, U-3

**Responsibilities**, read from `components.md` C-4 and C-5:

| # | Responsibility | Component |
|---|----------------|-----------|
| 1 | List the calling employee's own requests, paged | C-4 |
| 2 | Return one of the calling employee's own requests — **404** for another employee's | C-4 |
| 3 | **Preview** — compute the working days, the year split and the balance effect, and create **nothing** | C-4 |
| 4 | **Submit** — the overlap test, the per-year balance sufficiency test, the request insert and the split-row inserts, in one transaction | C-4 |
| 5 | **Cancel** — set a pending request to `CANCELLED`; the record is retained and no balance row is touched | C-4 |
| 6 | Return the calling employee's balances — opening days, used days and remaining, per leave type and per year | C-5 |
| 7 | Restrict the result to the calling employee; never return another employee's balance | C-5 |

**The preview is a separate workflow from the submission.** Two distinct service entry points, one shared calculation function. The preview runs the same `domain/` working-day and year-split functions and the same balance read as the submission; it creates nothing and takes no transaction. This is what makes "one rule wherever it is displayed" hold without a dry-run flag.

**The working-day rule is backend-only.** The browser never computes a working-day count. It calls the preview endpoint and renders what comes back.

**The submission-side over-balance refusal answers 409.** D-P1-40 fixed the code at **both** ends: insufficient balance at submission is **409**, and at approval is **409**. The refusal is a **read** of the balance, not a movement of it — nothing is reserved and `used_days` is unchanged, because a balance moves only on approval.

**T-1's guarantees** (`services.md` §5.1): the request is created **only** if both refusals pass; **no balance row is touched**; the split rows and the request land together, so the request never exists without its splits. The two refusals run **before** the first write, so a refused submission writes nothing at all — not even a row to roll back.

**T-3's guarantees** (`services.md` §5.3): the status becomes `CANCELLED`, the record is **retained**, and **no balance row is touched**. Because nothing was reserved at submission, there is nothing to release.

**Rules, invariants and relationships this unit carries** — from the traces of U-4's 23 stories, their 106 acceptance criteria and their 106 checkpoints:

| Kind | Ids |
|------|-----|
| Specification rules | **SR-01**, **SR-02**, **SR-03**, **SR-04**, **SR-05**, **SR-07**, **SR-08**, **SR-09**, **SR-10**, **SR-11**, **SR-12**, **SR-13**, **SR-14**, **SR-15**, **SR-16** |
| Invariants | **INV-1**, **INV-2**, **INV-3**, **INV-4**, **INV-6**, **INV-7**, **INV-8**, **INV-9**, **INV-10** |
| Relationships | **REL-2**, **REL-3**, **REL-5**, **REL-6**, **REL-7**, **REL-8**, **REL-10** |
| Functional requirements | **FR-01**, **FR-02**, **FR-03**, **FR-04**, **FR-05**, **FR-06**, **FR-10**, **FR-11**, **FR-12** |
| Non-functional requirements | **NFR-01**, **NFR-07**, **NFR-11**, **NFR-13** |
| Business rules | **BR-1**, **BR-2**, **BR-3**, **BR-4**, **BR-5**, **BR-7**, **BR-8**, **BR-9**, **BR-10**, **BR-13**, **BR-14** |
| Experience requirements | **UX-01**, **UX-02**, **UX-04** |

**U-4 reads the balance; it never writes it.** The read paths are S-3's `preview` and `submit` and S-4's `listOwn`. **The only write of `used_days` in the system is in U-5.**

**U-4 does not depend on U-7.** The request path never calls the letter path, and no PDF is stored (D-P1-15). The dependency runs the other way.

### 3.5 U-5 — Manager Decisions

**Purpose.** The manager's view of their own team and the decision on those requests — **the only place in the system that writes `used_days`**.

**Owns.**

| Kind | Ids | What |
|------|-----|------|
| Components | **C-6** Manager Decisions | The four manager endpoints — the pending-first team list, the detail view, the approve and the reject |
| Services | **S-5** `ManagerService` | `listTeam`, `getTeamRequest`, `approve`, `reject` — 4 endpoints |
| Transactions | **T-2** Approval | `ManagerService.approve` — the pending check, the self-approval check, the row lock, the sufficiency re-check, the overlap re-check, the decision write, the `used_days` increments |

**Depends on.** U-1, U-2, U-3

**Responsibilities**, read from `components.md` C-6:

| # | Responsibility |
|---|----------------|
| 1 | List the team's requests, pending first |
| 2 | Return one request from the team, with the **current** and the **projected** balance per affected year (D-P1-17) |
| 3 | **Approve** — the pending check, the self-approval check, the overlap re-check, the per-year sufficiency re-check, the status and decider write and the `used_days` increments, in one transaction |
| 4 | **Reject** — the pending check, the self-approval check, the status write and the required comment |
| 5 | Restrict every read and every decision to the team |

**The self-approval check.** `decided_by_id ≠ employee_id` (INV-5). A manager cannot decide their own request. The check lives **in the service, inside the transaction**, because it guards a write.

**The projected balance is computed in the service layer.** A dedicated method on the balance engine returns, for each affected year, the current remaining balance and the balance projected after the approval. The decision view reads those figures from the service; it does not assemble them, and the browser does not compute them.

**T-2's order is fixed**, and the order is the point (`services.md` §5.2):

| Order | Step | Rule | On refusal |
|-------|------|------|------------|
| 1 | The pending check | SR-11, SR-15 | 409 |
| 2 | The self-approval check | INV-5 | 409 |
| 3 | **Lock the balance rows for the affected years** (`for update`) | — | — |
| 4 | **Read the latest balance** for those years | — | — |
| 5 | The per-year sufficiency validation | SR-12, INV-3 | 409 |
| 6 | The overlap re-check | SR-16 | 409 |
| 7 | The status, decider and timestamp write | INV-7 | — |
| 8 | The `used_days` increments | INV-3 | — |
| 9 | Commit | INV-3 | — |

**Why the lock comes before the read.** If the balance were read first and locked second, another transaction could change it in between, and the check would have been made against a value that no longer held. Locking first means the read at step 4 **cannot** return a value another transaction has already changed. **There is no pre-check outside the transaction** — a pre-check is exactly the window in which a stale balance passes and is then applied.

**T-2's guarantees**: the balance never goes below zero, even under concurrent approvals (INV-3); the check-and-deduct is **one** atomic operation, not two racing reads; the request's decided fields and its balance deduction land together.

**The sole `used_days` write.** `services.md:248` records `LeaveBalanceRepository.incrementUsedDays` being called from **one** place — S-5's `approve`. The file's only other mention is the approval-flow diagram showing the same write. No other service section contains it. **This is what makes `execution-plan.md`'s single-owner requirement true at the unit level rather than by convention.**

**Rejection is not a transaction.** One row write; nothing else changes, so there is nothing to make atomic.

**Rules, invariants and relationships this unit carries** — from the traces of U-5's 13 stories, their 62 acceptance criteria and their 62 checkpoints:

| Kind | Ids |
|------|-----|
| Specification rules | **SR-01**, **SR-02**, **SR-03**, **SR-04**, **SR-05**, **SR-07**, **SR-08**, **SR-09**, **SR-10**, **SR-13**, **SR-14**, **SR-15**, **SR-16** |
| Invariants | **INV-1**, **INV-3**, **INV-4**, **INV-5**, **INV-5a**, **INV-6**, **INV-7**, **INV-8** |
| Relationships | **REL-4** |
| Functional requirements | **FR-02**, **FR-03**, **FR-04**, **FR-10**, **FR-11**, **FR-12** |
| Non-functional requirements | **NFR-06**, **NFR-07**, **NFR-11**, **NFR-13** |
| Business rules | **BR-4**, **BR-5**, **BR-7**, **BR-9**, **BR-10**, **BR-13**, **BR-14** |
| Experience requirements | **UX-03**, **UX-04** |

### 3.6 U-6 — HR Records

**Purpose.** The read-only HR surface over every employee's request records and balances.

**Owns.**

| Kind | Ids | What |
|------|-----|------|
| Components | **C-7** HR Records | The three HR endpoints — `GET /api/hr/leave-requests`, `GET /api/hr/balances`, `GET /api/hr/leave-requests/:id` |
| Services | **S-6** `HrService` | `listAllRequests`, `listAllBalances`, `getAnyRequest` — 3 endpoints |
| Transactions | *(none)* | Query service — reads only |

**Depends on.** U-1, U-2, U-3

**Responsibilities**, read from `components.md` C-7:

| # | Responsibility |
|---|----------------|
| 1 | List every employee's request records, filterable and paged |
| 2 | List every employee's balances, filterable and paged |
| 3 | Return one employee's request record |
| 4 | **Decide nothing.** The HR officer has no approval authority |

**The HR role is read-only, and that is not an omission.** D-P1-39 states that HR is granted no approval authority, and PRD §3 authorises exactly three roles. C-7 exposes no approve, no reject and no cancel. It is the same read surface an employee has over their own records, widened to every employee and made filterable.

**The HR access does not extend to letters.** SR-16 fixes it: an HR officer may read records and balances; a letter request as HR answers **404**. The letter stays owner-only, and U-6 holds no letter component.

**U-6 holds C-7 only.** Follow-up 1's answer assigned **C-5 and S-4 to U-4**, so U-6 is unambiguously the HR-facing read surface and U-4 owns the employee's own balances. **No tenth unit was created.**

**Rules, invariants and relationships this unit carries** — from the traces of U-6's two stories, their 9 acceptance criteria and their 9 checkpoints:

| Kind | Ids |
|------|-----|
| Specification rules | **SR-03**, **SR-09**, **SR-13**, **SR-14**, **SR-16**, **SR-20** |
| Invariants | **INV-8** |
| Functional requirements | **FR-03**, **FR-11**, **FR-12** |
| Non-functional requirements | **NFR-06**, **NFR-14** |
| Business rules | **BR-16**, **BR-20** |

### 3.7 U-7 — Letters

**Purpose.** The leave letter — its content, its template resolution and its in-process rendering.

**Owns.**

| Kind | Ids | What |
|------|-----|------|
| Components | **C-8** Letters | `GET /api/leave-requests/:id/letter` — the one route that returns a non-JSON body |
| Components | **C-13** Letter Rendering *(domain rule + integration)* | `domain/letter-rules.ts` — the seven fields, the template resolution, the placeholder substitution — **and** the in-process rendering call |
| Services | **S-7** `LettersService` | `getLetter` — 1 endpoint. An integration service: reads, renders, returns bytes |
| Transactions | *(none)* | Letter generation is read-only and no PDF is stored (D-P1-15), so there is nothing to make atomic |

**Depends on.** U-1, U-2, U-3, **U-4**

**Responsibilities**, read from `components.md` C-8 and C-13:

| # | Responsibility | Component |
|---|----------------|-----------|
| 1 | Serve the letter for a request the caller is entitled to see | C-8 |
| 2 | Resolve the template for the request's leave type and the requested locale | C-8 |
| 3 | Render the PDF **on demand** and return the bytes | C-8 |
| 4 | Guarantee that no placeholder is left unresolved in the output | C-8 |
| 5 | Define the **seven fields** the letter carries | C-13 |
| 6 | Resolve the template: the leave type's template for the locale, or the **generic** template for that locale when the type has none | C-13 |
| 7 | Substitute the field values into the template | C-13 |
| 8 | Guarantee that **no** placeholder is left unresolved | C-13 |
| 9 | Render the PDF in-process and return the bytes | C-13 |

**C-13 is wholly in U-7 and is not split.** Follow-up 2's answer assigned the **entire** component — `domain/letter-rules.ts` **and** the in-process rendering integration — to U-7. U-2 holds only C-9 … C-12. The cost recorded in the plan is that U-7 depends on U-2 for C-9's working-day breakdown, which the letter needs to fill its fields; the benefit is that U-2's purity is literally true under D-1, and the renderer stays with its only consumer, C-8.

**The renderer is in-process.** The rendering library lives inside the `api/` container. There is no separate renderer process, no network hop and no fourth container — D-P1-31's three-container shape is intact, and `component-dependency.md` §9 confirms there is no fourth external dependency.

**No PDF is stored.** The letter is rendered per request and the bytes are returned. There is no letter store, and SRS §3.7 excludes the attachment store explicitly.

**The letter is owner-only, including for an inactive account.** D-P1-42: a letter stays restricted to its owner even when the owner is inactive and the session still works. The letter is the one artefact whose visibility does **not** widen when the account is deactivated.

**The two locales** are `en` and `bn`. The bilingual requirement is met by the template set, not by a translation step inside the renderer.

**The dependency on U-4 is one-way.** S-7's `getLetter` loads the request through C-14's `LeaveRequestRepository.findById`, reads the balance and the template, and calls C-13 for the fields, the template resolution and the in-process render (`services.md:289-291`). **U-4 does not depend on U-7** — the request path never calls the letter path.

**Rules, invariants and relationships this unit carries** — from the traces of U-7's nine stories, their 36 acceptance criteria and their 36 checkpoints:

| Kind | Ids |
|------|-----|
| Specification rules | **SR-05**, **SR-10**, **SR-14**, **SR-15**, **SR-16**, **SR-18**, **SR-19**, **SR-20** |
| Invariants | **INV-1**, **INV-10** |
| Relationships | **REL-9** |
| Functional requirements | **FR-06**, **FR-10** |
| Non-functional requirements | **NFR-07**, **NFR-13**, **NFR-14** |
| Business rules | **BR-14**, **BR-16**, **BR-18**, **BR-19**, **BR-20** |

### 3.8 U-8 — Web

**Purpose.** The five `web/` components. **It holds no leave logic of its own.**

**Owns.**

| Kind | Ids | What |
|------|-----|------|
| Components | **W-1** Auth screens | Sign-in |
| Components | **W-2** Employee shell | The employee's requests list, request detail, balances, the apply form with its live preview, the cancel action, the letter download |
| Components | **W-3** Manager shell | The pending-first team list, the decision view with the comment box and the current/projected balance, approve, reject |
| Components | **W-4** HR shell | Every employee's records and balances, filterable |
| Components | **W-5** Shared UI | The empty state, the field-level error, the paged list, the date and number formatting, the Bangla/English rendering |
| Services | *(none)* | `web/` has no service layer. It calls the API over HTTP |
| Transactions | *(none)* | — |

**Depends on.** **The API's HTTP contract** — not on a unit. `web/` reaches the API over HTTP only and never connects to PostgreSQL (D-3, SECURITY-07). **U-8 consumes the API contract for the frontend implementation**; under **D-UG-01** the initial shared OpenAPI document is authored by **U-3**, and U-4, U-5, U-6 and U-7 add or update their own endpoint contracts in it. See `unit-of-work-dependency.md` §3.3.

**The rules that bind U-8**, read from `components.md` §3:

| # | Rule |
|---|------|
| 1 | **The role is read, never chosen.** D-P1-18 fixes the role as a property of the account record, so the sign-in screen has no role picker. The response tells the web part which shell to show, and the web part shows it |
| 2 | **The credential never reaches the web part's JavaScript.** The token is set as an HttpOnly cookie by the API; the web part's code never reads it |
| 3 | **The live preview is a server call.** UX-01 requires the working days and the balance left to appear as soon as both dates are picked. The web part sends the dates to `POST /api/leave-requests/preview` and renders the response. It does not count the days itself |
| 4 | **The team list is the one-level-deep team.** It renders exactly the requests the API returns; the web part does not widen the team and does not compute a subtree |
| 5 | **The decision view shows the current and the projected balance** as the API returned them. It does not project anything itself |
| 6 | **No decision controls appear in the HR shell.** C-7 exposes no decision, so the shell exposes none |
| 7 | **The date and number formatting is presentation, not a rule.** The working-day count is displayed; it is never computed here |

**Rules, invariants and relationships this unit carries** — from the traces of U-8's one story, its 4 acceptance criteria and its 4 checkpoints: **UX-04** only. That is the whole set, and it is correct: U-8 owns no rule.

**Q4's answer places presentation in the frontend and leaves every authoritative business rule and calculation in the backend.** U-8's boundary is that sentence.

**Automation-friendly code is a Construction obligation, recorded here because U-8 is the unit that carries it.** `code-generation.md`'s Automation Friendly Code Rules require `data-testid` attributes on interactive elements, `{component}-{element-role}` naming, no dynamic or auto-generated ids, and stable values across code changes. U-9's browser-level checkpoints depend on those attributes existing. **No screen design is created here** — Q10's answer forbids it.

### 3.9 U-9 — End-to-End

**Purpose.** The `e2e/` suite and the cross-unit regression runs.

**Owns.**

| Kind | Ids | What |
|------|-----|------|
| Components | *(none)* | `components.md` §4 records `e2e/` as **not a component**: *"It is the Playwright test suite, not a component of the running system. D-P1-01 and D-P1-31 fix this: it is not a fourth container. It drives the browser from outside the stack, exactly as a user would."* |
| Services | *(none)* | — |
| Transactions | *(none)* | — |

**Depends on.** **U-1 … U-8, running.** U-9 runs against the assembled stack, as a client.

**U-9 holds no story, and that is a consequence of the approved map, not a gap.** U-9 owns no component, so no story's AC-1 surface can resolve to it. What U-9 owns is the **execution** of the API-level and browser-level checkpoints, per Q5's answer — see §6.2.

**Rules, invariants and relationships this unit carries**: none, because it owns no component and no story. Its work is the execution of the approved checkpoints, whose definitions and traceability are unchanged.

**U-9 is not a container.** It runs against the published `web` port, from the host or from a test runner (D-P1-01, D-P1-31). `component-dependency.md` constraint 8 requires that the `e2e/` suite **not** import from `api/` internals.

---

## 4. What Each Unit Explicitly Does Not Contain

Q10's answer is the binding rule: *"Each unit must contain only its approved component ownership and unit-level scope. Do not pull in Functional Design payload schemas, screen designs, Construction code, or Operations work."*

### 4.1 The stage boundary — applies to every unit

| Not in any unit | Why |
|----------------|-----|
| **Payload schemas** — the request and response bodies | SRS §2 fixes the API *surface* — paths, access, status codes, constraints. The bodies are Functional Design's work (`application-design.md` §8.4; `component-methods.md` §0) |
| **Screen designs** | PRD §8 fixes the direction; the screens are Construction's work |
| **The detailed business-logic branching inside each rule** | `component-methods.md` §0: *"It does not give the branches inside the rules."* Functional Design's work (`application-design.md` §1.2) |
| **The concrete type declarations** | `component-methods.md` §0: the signatures use descriptive type names; the declarations belong to Functional Design |
| **Source code, migrations, seeds, dependencies** | The stage boundary. This document writes no `.ts`, no `.sql`, no `package.json`, no `Dockerfile` |
| **Operations work** | The Operations stage is a **placeholder** and nothing may be added to it (D-P1-35) |
| **A team, a role or a person** | Q9's answer — this is a single-developer learning project and no approved source names a team. Ownership here is **technical**, at the module and unit level |
| **A success threshold, duration or priority** | D-P1-23 and D-P1-26 record that none exists. No unit may invent one |
| **Coverage for `POST /api/auth/logout`** | The endpoint has no Gate F story, criterion or checkpoint. §6.3.3 states the gap; nothing is created to fill it |

### 4.2 The per-unit exclusions

| Unit | It explicitly does not contain |
|------|--------------------------------|
| **U-1** | Any business rule. `components.md` C-14: *"No repository knows a business rule. The repository knows the shape of a row and how to lock it."* It also contains no **applied** migration — Q3's answer keeps migration creation and application under the user's control |
| **U-2** | C-13 and the letter rules. Follow-up 2's answer moved the whole of C-13 to U-7, so U-2 holds the four genuinely pure modules and nothing that reaches a library |
| **U-3** | The password **policy** — `components.md` C-1 places it at *"D-P1-19 and the seed, not a runtime component"*. It also contains no role check on other routes (that is C-2's, and C-2 is in this unit), no refresh endpoint, no password-change endpoint and no account-creation endpoint — SRS §2.6 names the endpoints that do not exist. **And it contains no coverage for the logout endpoint** |
| **U-4** | Any write to `used_days`. U-4 reads the balance in `preview`, `submit` and `listOwn`; the only write is in U-5. It also contains no letter component — the dependency runs the other way |
| **U-5** | The employee's own surface, the HR surface and the letter. It contains the sole `used_days` write and nothing else that changes a balance |
| **U-6** | Any write route, any decision authority and any letter access. C-7 exposes no approve, no reject and no cancel, and SR-16 answers **404** to an HR letter request |
| **U-7** | Any write. Letter generation is read-only and no PDF is stored. It also contains no request-write path — U-7 reads the approved request that U-4 owns |
| **U-8** | Any leave logic. `components.md` §3: *"`web/` calls the API over HTTP and holds no leave logic of its own."* No working-day count, no balance projection, no team widening, no credential in JavaScript, and no database client (D-3, SECURITY-07) |
| **U-9** | Any production component, repository or service. `components.md` §4 records `e2e/` as not a component. It also contains no import from `api/` internals (`component-dependency.md` constraint 8) |

---

## 5. The Code Organization Strategy

**This section exists because the project is greenfield.** `units-generation.md` Step 2 requires it: *"**Greenfield only**: Document code organization strategy in `unit-of-work.md` (see code-generation.md for structure patterns)."* `code-generation.md` is the source of the patterns.

### 5.1 What the approved documents already fix

| Fixed by | What it fixes |
|----------|---------------|
| **D-P1-01** | The **folder layout** — `api/`, `web/`, `e2e/` at the workspace root. `code-generation.md`'s Code Location Rules: *"Application code: Workspace root only (NEVER aidlc-docs/)"* |
| **D-P1-31** | The **three containers** — `web`, `api`, PostgreSQL. `e2e/` is **not** a container |
| **`component-dependency.md` §2** | The **layer model** inside `api/` — `domain/`, `persistence/`, `common/` |
| **`components.md` C-9 … C-13** | The **eight named files** — `domain/working-days.ts`, `domain/year-split.ts`, `domain/balance-rules.ts`, `domain/overlap-rules.ts`, `domain/lifecycle-rules.ts`, `domain/letter-rules.ts`, and C-2's `common/guards/ownership.guard.ts` and `common/guards/role.guard.ts` |
| **`component-methods.md`** | The **method signatures** — the names, inputs, outputs and enforced rules of every method. Not the file layout |

**No approved document fixes a file path for the boundary components (C-1 … C-8) or for the services (S-1 … S-7).** `component-methods.md` fixes what each method is; where its file sits is a Construction-stage placement. **This document invents no path for them.**

### 5.2 The pattern the rules file supplies, and how it maps

`code-generation.md` gives four structure patterns. This project is **greenfield multi-unit (monolith)** — a single deployable `api/` application with logical modules, plus a `web/` part and an `e2e/` suite.

| Pattern | What it prescribes | How it applies here |
|---------|--------------------|---------------------|
| Greenfield single unit | `src/`, `tests/`, `config/` in the workspace root | **Does not apply** — the project is not a single unit |
| Greenfield multi-unit (microservices) | `{unit-name}/src/`, `{unit-name}/tests/` | **Does not apply** — there are no independently deployable services. D-P1-31 fixes three containers, and none of them is a unit |
| **Greenfield multi-unit (monolith)** | **`src/{unit-name}/`, `tests/{unit-name}/`** | **This is the applicable pattern.** It is applied **inside the D-P1-01 layout** rather than at the workspace root, because D-P1-01 already fixes `api/`, `web/`, `e2e/` and the Code Location Rules forbid application code outside the workspace root's application folders |

**The reconciliation, stated plainly.** The rules file's pattern assumes a single application root with `src/`. This project's approved layout is three parts at the root. The strategy is therefore: **each part holds the units that belong to it, and within each part the unit's code and the unit's tests are separable by unit.**

### 5.3 Where each unit's code lives

| Unit | Part | Layer / location | What is fixed, and by what |
|------|------|------------------|---------------------------|
| **U-1** | `api/` | `persistence/` — the six repositories and the entity mapping | The **layer** is fixed by `component-dependency.md` §2. The repository **names** are fixed by `components.md` C-14. The file paths inside `persistence/` are **not** fixed |
| **U-1** | `api/` | The migration shapes | **Documented here only.** Q3's answer: migration design and shape may be documented in U-1; creation and application remain under the user's control during Construction |
| **U-1** | `api/` | C-15's cross-cutting error handling | **No location is fixed** by any approved document, and none is invented here. C-15 is a `api/` cross-cutting component in U-1's ownership; its file placement is a Construction-stage decision |
| **U-2** | `api/` | `domain/working-days.ts`, `domain/year-split.ts`, `domain/balance-rules.ts`, `domain/overlap-rules.ts`, `domain/lifecycle-rules.ts` | **Fixed** — `components.md` C-9, C-10, C-11 and C-12 name all five files |
| **U-3** | `api/` | `common/guards/ownership.guard.ts`, `common/guards/role.guard.ts` | **Fixed** — C-2's two-layer ownership model names both files. C-1's and C-3's file paths are **not** fixed |
| **U-4** | `api/` | C-4 and C-5's boundary and service modules | **Not fixed.** `component-methods.md` fixes S-3's five method signatures and S-4's one; the file layout is Construction's |
| **U-5** | `api/` | C-6's boundary and S-5's service module | **Not fixed.** S-5's four method signatures are fixed; the file layout is Construction's |
| **U-6** | `api/` | C-7's boundary and S-6's service module | **Not fixed.** S-6's three method signatures are fixed; the file layout is Construction's |
| **U-7** | `api/` | `domain/letter-rules.ts` | **Fixed** — `components.md` C-13 names the file. C-8's and S-7's paths are **not** fixed |
| **U-8** | `web/` | W-1 … W-5 | **Not fixed.** The five components are fixed; the Next.js route and component file layout is Construction's |
| **U-9** | `e2e/` | The Playwright suite | **Not fixed.** `components.md` §4 fixes that `e2e/` is a suite and not a component; the spec file layout is Construction's |

### 5.4 Where each unit's tests live

`code-generation.md`'s pattern is `tests/{unit-name}/`. Applied inside the D-P1-01 layout:

| Unit | Its own unit tests live | And it executes |
|------|------------------------|-----------------|
| **U-1** | beside U-1's code, in `api/` | — |
| **U-2** | beside U-2's code, in `api/` — **with no database and no network** (NFR-15, mentor Test rule 2) | the **2** domain-rule checkpoints, QA-090 and QA-150 — §6.2 |
| **U-3** | beside U-3's code, in `api/` | — |
| **U-4** | beside U-4's code, in `api/` | — |
| **U-5** | beside U-5's code, in `api/` | — |
| **U-6** | beside U-6's code, in `api/` | — |
| **U-7** | beside U-7's code, in `api/` | — |
| **U-8** | beside U-8's code, in `web/` | — |
| **U-9** | in `e2e/` | the **253** API-level and the **6** browser-level checkpoints — §6.2 |

**Q5's answer is the rule**: *"Domain-rule checkpoints belong with their owning domain-rule unit and must run without a database or network. API-level and browser-level end-to-end checkpoints belong in U-9, built after the required units are ready. Each unit must also carry its own appropriate unit tests. Preserve the approved QA checkpoint definitions and traceability."*

**A unit's own tests are additional to the 261 approved checkpoints.** They are new tests the unit writes for its own boundary conditions. They do **not** replace, renumber or redefine any approved checkpoint.

### 5.5 Two facts about the layout that the strategy must not obscure

**A unit boundary is an ownership boundary, not necessarily a folder boundary.** `domain/` holds files owned by **two** units: the four pure modules are U-2's, and `domain/letter-rules.ts` is U-7's. That is not a conflict — the layer model and the unit model are different axes, and `components.md` fixes the file ownership per component. The rule is **per file**, and it is unambiguous.

**`domain/` sits inside `api/`, not beside it.** `component-dependency.md` §2 draws it as an inner box precisely because it has no outward arrows except the ones pointing *at* it. D-1 requires that `domain/` depend on nothing, and D-3 requires that no file under `domain/` import the framework, the database or a repository.

### 5.6 What this strategy does not decide

| Not decided | Why |
|-------------|-----|
| The file paths of C-1 … C-8 and S-1 … S-7 | No approved document fixes them, and Q10's answer forbids pulling Construction work into a unit |
| The test-runner choice — Jest or Vitest | `execution-plan.md` records it as a Construction-stage implementation detail |
| The Next.js route and component file layout | Construction's work |
| The Playwright spec file layout | Construction's work |
| The database migration **files** | Q3's answer — creation and application remain under the user's control. Only the **shapes** are documented |
| The OpenAPI document's location | NFR-01 fixes that it is committed, named `openapi` / `swagger` / `api-docs`, at most four folders deep, and matches every endpoint. **D-UG-01 fixes that U-3 authors the initial shared document**; **no approved decision fixes its file path**, and none is invented here — see §3.3 and `unit-of-work-dependency.md` §3.3 |

---

## 6. The Unit-Level Acceptance And Validation Requirements

### 6.1 The rule — Q8's approved answer

> *"Use the approved Gate F acceptance criteria and QA checkpoints as the baseline. Add only the unit-specific boundary conditions, transaction responsibilities, domain rules and invariants that the unit owns, with traceability to the relevant SR and INV identifiers. Do not replace or independently redefine the approved Gate F coverage."*

Applied, that gives every unit two layers:

| Layer | What it is | Where it is defined |
|-------|-----------|---------------------|
| **The Gate F baseline** | The acceptance criteria and QA checkpoints of the unit's own stories | `stories.md` and `qa-checkpoints.md`, carried by reference in `unit-of-work-story-map.md` §2. **Verbatim — not re-worded, not renumbered** |
| **The unit boundary conditions** | The transaction the unit owns, the domain rules it holds, the invariants it protects — each traced to an SR or INV id | §6.3 below |

**No criterion, checkpoint, test name or `Traces to:` line is replaced or independently redefined.** The baseline is the approved set, read and referenced.

### 6.2 Where the checkpoints run — Q5's approved rule, applied

This section does not assign a story. It records where the approved checkpoints are **executed**. It is the same rule `unit-of-work-story-map.md` §1.5 applies, stated here because `unit-of-work.md` §6.2 is where the story map points.

| Kind | How many | Where it runs | Why |
|------|----------|---------------|-----|
| **Domain-rule checkpoints** | **2** — QA-090 and QA-150, the register's two `*(model)*` rows | **U-2 — Pure Domain Rules** | Q5's answer places them with their owning domain-rule unit, and they must run with no database and no network (NFR-15, mentor Test rule 2) |
| **Browser-level checkpoints** | **6** — QA-116 and QA-223 … QA-227, the register's `*(web)*` rows | **U-9 — End-to-End**, after U-8 | Q5's answer places browser-level end-to-end checkpoints in U-9 |
| **The remaining checkpoints** | **253** | **U-9 — End-to-End**, after the units they exercise are ready | Q5's answer places the API-level end-to-end checkpoints in U-9 |
| **Each unit's own unit tests** | additional to the 261 | **the unit itself** | Q5's answer — *"Each unit must also carry its own appropriate unit tests"* |

**The 253, broken down by the surface the register records.** The story map calls these the API-level checkpoints because they are neither domain-rule nor browser-level. The register's own surface column is more precise, and it is given here so that nothing is hidden behind a label.

| Surface | Rows | Runs in |
|---------|------|---------|
| An endpoint (backticked in the register) | 226 | U-9 |
| `*(seed)*` | 12 | U-9 |
| `*(no route)*` | 8 | U-9 |
| `*(storage)*` | 2 | U-9 |
| `*(repo)*` | 2 | U-9 |
| `*(model + API)*` | 2 | U-9 |
| `*(runtime)*` | 1 | U-9 |
| | **253** | |

**Two of those surfaces name things no approved component owns.** `*(repo)*` names the **code repository** and `*(runtime)*` names the **logs of the running application** — QA-244 and QA-245 prove that no plain-text password is committed, and QA-246 proves the logs hold no passwords or tokens (NFR-09). **No approved component owns logging or the committed contents of the repository**, so no component is cited for them and none is invented. They are carried with their stories and are not re-homed. `unit-of-work-story-map.md` §1.4 records this.

**The 261 checkpoint definitions and their traceability are untouched.** Moving where a checkpoint *runs* is not moving what it *proves*: every `Proves` column, every test name and every criterion↔checkpoint pairing is verbatim from `qa-checkpoints.md`. **261 numbered rows + QA-192a … QA-192e = 266 checkpoint rows, unchanged.**

### 6.3 The per-unit validation requirements

Each subsection states the unit's Gate F baseline by reference and adds the unit's own boundary conditions. **The boundary conditions are additions, not replacements.**

#### 6.3.1 U-1 — Foundations and Data Access

**Gate F baseline.** 5 stories · 20 acceptance criteria · 20 numbered checkpoints. Carried in `unit-of-work-story-map.md` §2, U-1.

**Unit boundary conditions.**

| # | Boundary condition | Traces to |
|---|--------------------|-----------|
| 1 | The balance row's `leave_year` is the calendar year, and `(employee_id, leave_type_id, leave_year)` is unique together | SR-02 · INV-10 |
| 2 | The split rows are unique per `(request, year)` | INV-9 |
| 3 | A user's `manager_id` may never point at the user holding the row — no user manages themselves | INV-5a |
| 4 | The `User` hierarchy is a **finite tree** rooted at exactly one top manager whose `manager_id` is null; self-reference is prohibited | REL-1 · SR-17 · D-P1-39 |
| 5 | A new year's balance row starts at the fixed opening value — Annual 10, Sick 10, Casual 5 — and a prior year's balance is unchanged and remains as history | SR-06 · D-P1-07, D-P1-21 |
| 6 | A request is never deleted through the application; the application is granted **no delete path** | SR-12 · INV-9 · D-P1-08, D-P1-24 |
| 7 | Every timestamp column stores UTC | NFR-08 |
| 8 | Passwords are stored **only** as secure hashes, never in plain text; initial passwords come from local environment configuration and are never committed or exposed in the README | D-P1-19 · SECURITY-12 · NFR-05, NFR-09 |
| 9 | Each repository exposes **only** the accessors its module needs — no generic `update(entity)`, no query builder that would let a caller bypass a rule | `components.md` C-14 |
| 10 | `find for update` exists on the balance repository and takes the row lock T-2 needs | `components.md` C-14 · `services.md` §5.2 |
| 11 | A typed domain error maps to its status code; an unhandled error produces a generic failure, never a stack trace or a database message | `components.md` C-15 · NFR-07 · SECURITY-05, SECURITY-15 |
| 12 | No repository knows a business rule | `components.md` C-14 |

**Migration application is out of scope for U-1's validation.** Q3's answer keeps creation and application under the user's control during Construction.

#### 6.3.2 U-2 — Pure Domain Rules

**Gate F baseline.** 1 story · 5 acceptance criteria · 5 numbered checkpoints. Carried in `unit-of-work-story-map.md` §2, U-2.

**Unit boundary conditions.**

| # | Boundary condition | Traces to |
|---|--------------------|-----------|
| 1 | A working-day count over any range equals the count of days **excluding Friday and Saturday** | SR-01 · NFR-11 |
| 2 | A working day is a `date`, not a timestamp — a leave day has no time-of-day | SRS §3.3, §3.5 · `component-methods.md` convention 4 |
| 3 | The sum of a request's split rows' `working_days` **equals** the request's `working_days` | INV-1 · D-P1-02 · PBT-03 |
| 4 | The remaining balance is `opening_days − used_days` and is never below zero | INV-3 · SR-04 · FR-03 |
| 5 | Per-year sufficiency is tested for **every** touched year independently; if any one is short the **whole** request is refused, with no partial approval | SR-05 · D-P1-02 |
| 6 | The current **and** the projected remaining balance are computed per affected year | D-P1-17 |
| 7 | Two requests of the same employee never overlap, **including** one starting on the last day of another | SR-07 · INV-4 |
| 8 | The overlap test compares against the employee's **own** requests only — there is no cross-employee test | `components.md` C-11 |
| 9 | The request being decided is excluded from the overlap comparison when it is already recorded | `components.md` C-11 |
| 10 | Exactly four statuses — `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED` | SRS §3.3 · `components.md` C-12 |
| 11 | `decided_by_id` and `decided_at` are null **if and only if** the status is `PENDING` | INV-7 · D-P1-08, D-P1-24 |
| 12 | A request with `status = REJECTED` always has a non-null `manager_comment` | INV-6 · D-P1-16 |
| 13 | **No file under `domain/` imports the framework, the database or a repository** | D-1 · `component-dependency.md` constraint 2 |
| 14 | The domain-rule checkpoints **QA-090** and **QA-150** run with **no database and no network** | Q5's answer · NFR-15 · mentor Test rule 2 |
| 15 | The holiday calendar is **not** modelled — only the weekend rule the SRS states | SRS §3.7 · `components.md` C-9 |

#### 6.3.3 U-3 — Access and Accounts

**Gate F baseline.** 4 stories · 19 acceptance criteria · 19 numbered checkpoints, plus the **5** §6 inactive-account rows QA-192a … QA-192e = **24** checkpoint rows. Carried in `unit-of-work-story-map.md` §2, U-3.

**Unit boundary conditions.**

| # | Boundary condition | Traces to |
|---|--------------------|-----------|
| 1 | The role is read **exclusively from the account record**; there is no role choice at sign-in and no endpoint that sets or changes a role | SR-15 · FR-07 · D-P1-18 · SECURITY-08 |
| 2 | Bad credentials answer **401**; an inactive account answers the **same 401**, so the endpoint does not confirm whether the account exists | SRS §2.2 · D-P1-41 |
| 3 | An inactive account's block on **new** sign-ins is complete and unconditional — no credential pair signs in and no token is issued | D-P1-41 |
| 4 | A token issued **before** deactivation stays effective until its normal expiry; deactivation is **not** a revocation switch | D-P1-42 |
| 5 | The credential is set as an **HttpOnly** cookie with `Secure`, `SameSite=Strict`, `Path=/api` and a `Max-Age` equal to the token's expiry | `components.md` C-1 responsibility 4 · Q8 answer |
| 6 | Every route is checked on the server; each role is allowed only its own actions; **deny by default** | NFR-06 · SECURITY-06, SECURITY-08 |
| 7 | A record belonging to another user, or to another team, answers **404** — never 403 | NFR-13 · SR-14 · SECURITY-06 |
| 8 | The object-level check is applied at **two** layers — the guard at the route boundary and the service immediately before the write | `components.md` C-2 · Q1 answer |
| 9 | The team view is **one level deep** — direct employees' requests and directly subordinate managers' own requests; the subtree does **not** propagate | `components.md` C-2 · Q2 answer · D-P1-20 |
| 10 | `manager_id` is **required** for `EMPLOYEE`, **optional** for `MANAGER`, and **null** for `HR_OFFICER`; a `MANAGER` with a null `manager_id` is the root | SRS §3.1 · REL-1 · SR-17 |
| 11 | Exactly three leave types — Annual, Sick, Casual — fixed at runtime; no route creates, renames or modifies one | SR-11 · FR-09 · D-P1-06, D-P1-12 |
| 12 | The leave type's English **and** Bangla names are returned | SRS §3.2 · NFR-14 |
| 13 | The endpoints that do not exist stay absent — account creation, role change, password reset, team assignment | SRS §2.6 · D-P1-19, D-P1-20 |
| 14 | Rate limiting is applied to the sign-in endpoint | SECURITY-11 |
| 15 | The CORS policy accepts only the web container's origin, and the cookie is never `SameSite=None` | Q8 answer · `component-dependency.md` constraint 6 |
| 16 | **U-3 authors the initial shared OpenAPI document**; the other API units add or update their own endpoint contracts in it, and U-8 consumes it | **D-UG-01** · NFR-01 · SRS §2.7, §7.1 |

##### The logout coverage gap — stated here, in the unit that owns the endpoint

**`POST /api/auth/logout` has no Gate F story, no acceptance criterion and no QA checkpoint.** This subsection states the gap. **It does not fill it.** Q7's answer option **A** directs that the gap be stated in the unit that owns the endpoint, with the endpoint's approved contract documented and its coverage stated as absent. The same gap is raised at the Units Generation approval boundary, as option **C** requires, and is carried as **Open Item 25** in `aidlc-state.md`.

**Why the gap exists.** The endpoint was added at **Gate H** on 2026-12-15 by the user's **U-1 decision B**, **after Gate F had already closed**. Gate F could not cover an endpoint that did not yet exist. The user's decision was **Option 1 — count only, mark it untested**.

**The approved endpoint contract — documented, not covered.** Documenting a contract is not creating coverage; no criterion and no checkpoint accompanies it.

| Aspect | The approved contract |
|--------|------------------------|
| **Method and path** | `POST /api/auth/logout` |
| **Component and service** | **C-1 Auth**, served by **S-1 `AuthService.logout`** — `components.md` §5 endpoint map row 2 |
| **Access** | **Authenticated** — like every other route (NFR-06, deny by default) |
| **Success** | **204** — the access-token cookie is cleared from the browser |
| **Errors** | **401** when no valid credential is presented |
| **Body** | None. The request takes no body and the response has none |
| **Server state** | **None.** It writes nothing, reads nothing beyond the credential check, and opens no transaction — `services.md` §5.4 records it as explicitly **not** a transaction |
| **Idempotent** | Yes. Clearing a cookie that is already absent is not an error; a valid credential always yields **204** |
| **Revocation** | **None.** No session table, no token denylist, no refresh-token mechanism, no new persistence. A JWT captured before the logout stays valid until its normal expiry — SRS §3.7 keeps the session/token table **not modelled** |
| **Cookie clearing** | The clearing cookie must match the creation cookie in **name**, **`Path`** (`/api`) and **`Domain`**, with `Max-Age=0` or an `Expires` date in the past, an empty value, and `HttpOnly`, `Secure` and `SameSite=Strict` preserved. A `Path` or `Domain` mismatch creates a **second** cookie and leaves the original in place |
| **D-P1-42** | **Unchanged.** Deactivation is not a revocation switch and neither is logout. Both leave an already-issued token effective until its normal expiry |
| **Gate F coverage** | **NONE.** No story. No acceptance criterion. No QA checkpoint. `qa-checkpoints.md` §5 records **sixteen of seventeen** endpoints covered; the seventeenth is this one |

**U-3's validation requirements therefore do not close the gap.** A reader who would otherwise assume coverage sees the absence in the same place as the contract. **No story, criterion or checkpoint was invented.**

#### 6.3.4 U-4 — Employee Leave

**Gate F baseline.** 23 stories · 106 acceptance criteria · 106 numbered checkpoints. Carried in `unit-of-work-story-map.md` §2, U-4.

**Unit boundary conditions.**

| # | Boundary condition | Traces to |
|---|--------------------|-----------|
| 1 | **T-1 encloses** the overlap test, the per-year sufficiency test, the request insert and the split-row inserts — and nothing else | `services.md` §5.1 · `component-dependency.md` constraint 10 |
| 2 | T-1's two refusals run **before** the first write, so a refused submission writes nothing at all | `services.md` §5.1 |
| 3 | **T-1 touches no balance row** — nothing is reserved at submission | SR-03 · D-P1-09 |
| 4 | The request and its split rows land together — the request never exists without its splits | INV-1 |
| 5 | **T-3 encloses** the pending check and the status write, and touches no balance row | `services.md` §5.3 · SR-08 |
| 6 | A cancelled request is **retained** with status `CANCELLED`; nothing is released, because nothing was reserved | SR-08 · INV-9 · D-P1-08 |
| 7 | The preview creates **nothing** and takes **no** transaction; it is not request-scoped, because no `LeaveRequest` exists at the moment the preview is shown | SRS §2.3 · UX-01 · `services.md` §5.4 |
| 8 | The preview and the submission call the **same** `domain/` functions — one rule, not two copies | SRS §2.3 · NFR-19 |
| 9 | Insufficient balance at submission answers **409**; overlap at submission answers **409**; a malformed body answers **422** naming the bad field | D-P1-40 · SR-04 · SR-07 · NFR-07 |
| 10 | A request from another employee answers **404**; a cancel after a decision answers **409** | NFR-13 · SR-14 · SR-08 |
| 11 | Every list is paged, sortable and filterable | FR-12 · NFR-01 |
| 12 | The employee's balance read returns opening days, used days and remaining, per leave type and per year, and **never** another employee's balance | `components.md` C-5 · NFR-13 |
| 13 | The working-day count is **backend-only** — the browser never computes it | Q10 answer · `components.md` C-4 |
| 14 | U-4 **reads** the balance and never writes `used_days` | SR-03 · `services.md:248` |

#### 6.3.5 U-5 — Manager Decisions

**Gate F baseline.** 13 stories · 62 acceptance criteria · 62 numbered checkpoints. Carried in `unit-of-work-story-map.md` §2, U-5.

**Unit boundary conditions.**

| # | Boundary condition | Traces to |
|---|--------------------|-----------|
| 1 | **T-2 encloses** the pending check, the self-approval check, the row lock, the sufficiency re-check, the overlap re-check, the decision write and the `used_days` increments — in the fixed order of §3.5 | `services.md` §5.2 · `component-dependency.md` constraint 10 |
| 2 | The balance rows are **locked before they are read**, so the read cannot return a value another transaction has already changed | `services.md` §5.2 |
| 3 | There is **no pre-check outside the transaction** | Q5 answer · `services.md` §5.2 |
| 4 | `decided_by_id ≠ employee_id` — a manager can never decide their own request; the check lives in the service, inside the transaction | INV-5 · BR-9 |
| 5 | The balance never goes below zero, **including under concurrent approvals** | INV-3 · SR-04 · FR-03 |
| 6 | `used_days` changes **only** on the transition to `APPROVED`, and by exactly the sum of that request's split rows | INV-8 · SR-03 · D-P1-09 |
| 7 | The request's decided fields and its balance deduction land **together** | INV-7 · `services.md` §5.2 |
| 8 | Insufficient balance at approval answers **409**; the overlap re-check answers **409**; self-approval answers **409**; a non-manager role answers **403** | D-P1-40 · SR-04 · SR-09 · NFR-06 |
| 9 | A rejection **requires** a comment — **422** without one; an approval may carry one | SR-10 · INV-6 · D-P1-16 |
| 10 | The comment is stored on the request and is **not** in the letter | SR-10 · D-P1-16 |
| 11 | The decision view shows the **current** and the **projected** balance per affected year, computed in the service layer | D-P1-17 · Q6 answer |
| 12 | The team list is **pending first**; the team is one level deep; another team's request answers **404** | SRS §2.4 · SR-14 · NFR-13 · `components.md` C-2 |
| 13 | Rejection is **not** a transaction — one row write | `services.md` §5.4 |
| 14 | **U-5 is the sole writer of `used_days`** — `services.md:248` records the increment called from exactly one place, S-5's `approve` | `execution-plan.md` §Multi-Module Coordination · SR-03 |

#### 6.3.6 U-6 — HR Records

**Gate F baseline.** 2 stories · 9 acceptance criteria · 9 numbered checkpoints. Carried in `unit-of-work-story-map.md` §2, U-6.

**Unit boundary conditions.**

| # | Boundary condition | Traces to |
|---|--------------------|-----------|
| 1 | The HR surface exposes **no write route** — no approve, no reject, no cancel | D-P1-39 · PRD §3 · `components.md` C-7 |
| 2 | The HR officer may read every employee's request records **and** balances, filterable and paged | SR-16 · FR-12 · SRS §2.5 |
| 3 | A letter request as HR answers **404** — the HR access does not extend to employees' letters | SR-16 · FR-06 · D-P1-11, D-P1-15 |
| 4 | An active manager and the HR officer keep their existing access to an inactive user's historical requests and balances, per the permissions they already hold | SR-14 · SR-16 · D-P1-42 |
| 5 | Names, letters and searches work in Bangla as well as English, from saving to printing | SR-20 · NFR-14 |
| 6 | U-6 holds **C-7 only** — the employee's own balance read (C-5) is in U-4 | Follow-up 1's answer |

#### 6.3.7 U-7 — Letters

**Gate F baseline.** 9 stories · 36 acceptance criteria · 36 numbered checkpoints. Carried in `unit-of-work-story-map.md` §2, U-7.

**Unit boundary conditions.**

| # | Boundary condition | Traces to |
|---|--------------------|-----------|
| 1 | The letter contains **exactly seven fields**, identical in both languages, and no unresolved placeholder ever appears | SR-18 · INV-10 · D-P1-14 |
| 2 | The letter is generated **on demand** from the retained approved request; **no PDF copy is stored** at approval time | SR-19 · D-P1-15 |
| 3 | The letter is **owner-only** — another user answers **404**, and the HR officer answers **404** | SR-19 · SR-16 · NFR-13 |
| 4 | The letter stays owner-only even when the owner is inactive and the session still works — the one artefact whose visibility does **not** widen | D-P1-42 · `components.md` C-8 |
| 5 | The template is selected by **locale**, preferring the leave-type-specific template and falling back to the **generic** template for that locale; `LeaveTemplate.leave_type_id` is nullable and null means the generic template | REL-9 · SRS §3.6 · `components.md` C-13 |
| 6 | The template holds **no** request data | REL-9 · D-P1-14, D-P1-15 |
| 7 | The rendered letter contains no `{{...}}`; the `en` and `bn` renderings carry the same seven fields | SR-18 · INV-10 |
| 8 | The manager's comment is **not** in the letter | SR-10 · D-P1-16 |
| 9 | The renderer is **in-process** — no separate process, no network hop, no fourth container | Q7 answer · D-P1-31 · `component-dependency.md` §9 |
| 10 | Letter generation is **not** a transaction — read-only, and no PDF is stored | `services.md` §5.4 · D-P1-15 |
| 11 | The letter endpoint is the **only** route that returns a non-JSON body | SRS §2.3 |
| 12 | The letter path depends on U-4's request record **one way**; U-4 never calls the letter path | `execution-plan.md` §Multi-Module Coordination · D-P1-15 |
| 13 | C-13 is **wholly** in U-7, including `domain/letter-rules.ts` and the in-process rendering integration — it is not split | Follow-up 2's answer |

#### 6.3.8 U-8 — Web

**Gate F baseline.** 1 story · 4 acceptance criteria · 4 numbered checkpoints. Carried in `unit-of-work-story-map.md` §2, U-8.

**Unit boundary conditions.**

| # | Boundary condition | Traces to |
|---|--------------------|-----------|
| 1 | `web/` holds **no leave logic of its own** — no working-day count, no balance projection, no team widening | `components.md` §3 · Q4's answer · Q10 answer |
| 2 | The live preview is a **server call** to `POST /api/leave-requests/preview`; the web part renders what comes back | UX-01 · `components.md` W-2 |
| 3 | The sign-in screen has **no role picker** — the role is read from the account record and the response tells the web part which shell to show | D-P1-18 · `components.md` W-1 |
| 4 | The credential **never** reaches the web part's JavaScript — the token is an HttpOnly cookie set by the API | Q8 answer · `components.md` W-1 |
| 5 | The web container holds **no database credentials** and never connects to PostgreSQL | D-3 · SECURITY-07 · `component-dependency.md` constraint 3 |
| 6 | The HR shell exposes **no decision controls** | D-P1-39 · `components.md` W-4 |
| 7 | Empty lists say what to do; phone and keyboard work | UX-04 · SR-20 · NFR-14 |
| 8 | Times are returned in UTC and rendered in **Dhaka time (UTC+6)** on the client | NFR-08, NFR-12 |
| 9 | Interactive elements carry `data-testid` attributes named `{component}-{element-role}`, with stable values — U-9's browser-level checkpoints depend on them | `code-generation.md` Automation Friendly Code Rules |
| 10 | **No screen design is created in this unit** | Q10's answer |

#### 6.3.9 U-9 — End-to-End

**Gate F baseline.** **0 stories · 0 acceptance criteria · 0 numbered checkpoints.** U-9 owns no component, so no story's AC-1 surface resolves to it — `unit-of-work-story-map.md` §1.6 and §3 record this as a consequence of the approved map, not a gap.

**What U-9 owns is execution, not coverage.**

| # | Boundary condition | Traces to |
|---|--------------------|-----------|
| 1 | U-9 executes the **253** remaining checkpoints and the **6** browser-level checkpoints — **261** in total — against the assembled stack | Q5's answer · §6.2 |
| 2 | The **2** domain-rule checkpoints, QA-090 and QA-150, do **not** run here; they run in U-2 with no database and no network | Q5's answer · NFR-15 |
| 3 | U-9 runs **after** the units it exercises are ready; it requires the running stack | Q5's answer · Q6's answer |
| 4 | U-9 is a **client** — it drives the browser from outside the stack, exactly as a user would | D-4 · `components.md` §4 |
| 5 | U-9 **must not** import from `api/` internals | `component-dependency.md` constraint 8 |
| 6 | U-9 is **not a container** — it runs against the published `web` port, from the host or a test runner | D-P1-01, D-P1-31 |
| 7 | Every approved checkpoint's definition, test name, `Proves` column and criterion↔checkpoint pairing is preserved **verbatim** | Q5's answer · Q8's answer |
| 8 | The regression suite is run by **one command**, before each push | NFR-16 · mentor Test rule 6 |
| 9 | Coverage reaches **API 80%, web 65%** | NFR-17 · D-P1-23 · mentor Test rule 8 |
| 10 | The QA checkpoints are the regression suite — every bug fixed gets a test that would have caught it | NFR-16 |

**The 261 + 5 = 266 checkpoint rows are unchanged.** No checkpoint was added, removed or renumbered, and none was created for `POST /api/auth/logout`.

---

## 7. What This Document Does Not Do

### 7.1 The boundary

| Not done | Why |
|----------|-----|
| Create a requirement, business rule, invariant, relationship, entity, role or endpoint | Every identifier is read from an approved artefact. The stage writes **references**, never **new rules** |
| Create a component, service or transaction | The 15 `api/` components, 5 `web/` components, 7 services and 3 transactions are the approved Gate H set |
| Create a story, acceptance criterion or QA checkpoint | 58 / 261 / 266 are the approved Gate F set, unchanged |
| Change a unit boundary | The nine-unit map is the approved §5.2 map — U-1 … U-9, with C-5 and S-4 in U-4, C-13 wholly in U-7, and the ids inline. **No tenth unit** |
| Change a dependency | U-7 depends on U-4; U-4 does not depend on U-7; U-5 and U-6 depend only on U-1, U-2 and U-3. See `unit-of-work-dependency.md` |
| Decide the build order | It is **derived and presented for approval** in `unit-of-work-dependency.md` §4. This document does not assume it |
| Invent the OpenAPI document's authoring unit | **The user decided it — D-UG-01.** U-3 owns the initial shared OpenAPI document; the other API units add or update their own endpoint contracts; U-8 consumes the API contract. This document **records** that decision and does not derive it |
| Invent a file path for a boundary component or a service | No approved document fixes one, and Q10's answer forbids pulling Construction work into a unit |
| Assign people | Q9's answer — a single-developer learning project, and no approved source names a team. Ownership here is **technical** |
| Pull in Functional Design, Construction or Operations work | Q10's answer |
| Modify any approved artefact | `srs.md`, `prd.md`, `brd.md`, `requirements.md`, `stories.md`, `epics.md`, `personas.md`, `qa-checkpoints.md`, the five Gate H design documents and the three other plan documents are **read-only inputs**. None was written |
| Create source code, a migration, a seed or a dependency | The stage boundary. No `.ts`, no `.sql`, no `package.json`, no `Dockerfile` |
| Create a commit or a push | None performed |

### 7.2 One finding reported, not fixed

**The design layer's rule and invariant numbering does not match the SRS's.** `components.md` §7 lists **19** SR rows where the SRS has **20** (SR-20 absent), plus two unnumbered rows for the logout and the no-revocation rule, and **every one of the 19 differs in meaning** from the SRS's SR-01 … SR-20. Its eleven INV rows differ from the SRS's eleven on **INV-2, INV-4, INV-8, INV-9 and INV-10**. `services.md` §8 uses the same divergent numbering. `component-methods.md`'s `**Rules enforced.**` lines use it too — for example `WorkingDayEngine.count` cites *"SR-02, INV-2, INV-4"*, where the SRS's SR-01 is the weekend rule and the SRS's INV-4 is the no-overlap invariant. `application-design.md` is internally inconsistent: its §2 and §6 tables use the SRS numbering while its ERD constraint table uses the design numbering.

**What this document did.** It used the **SRS's numbering only**, which is the numbering `stories.md` and `qa-checkpoints.md` §4.1/§4.2 already use, so the traces here agree with the Gate F artefacts without translation. It did **not** propagate the design layer's labels, and it did **not** modify any approved artefact — the user's instruction forbids that.

**What it needs.** A decision from the user. Correcting the design layer's §7/§8 tables and `component-methods.md`'s rule references would be a **separate, narrowly scoped correction to approved Gate H artefacts**, and it is not this stage's work.

---

**End of the Unit of Work document — nine units, every approved component, service and transaction assigned exactly once; the code organization strategy stated; the unit-level acceptance and validation requirements traced to SR and INV identifiers; the logout coverage gap stated in U-3 and not filled.**
