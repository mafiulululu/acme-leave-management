# Unit Of Work Dependency — Project 1: Leave Management (Acme Textiles)

**Stage:** Inception — Units Generation (Part 2 — Generation)
**Date:** 2026-12-15
**Status:** Generated from the approved Unit of Work Plan — awaiting the user's explicit approval at Step 17
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/inception/units-generation.md`
**Derived from:** `aidlc-docs/inception/plans/unit-of-work-plan.md` (APPROVED 2026-12-15 — §5.2 the settled nine-unit map, §5.3 this artefact's required content, §4 Q6's answer); `aidlc-docs/inception/application-design/component-dependency.md`; `aidlc-docs/inception/application-design/components.md`; `aidlc-docs/inception/application-design/services.md`; `aidlc-docs/inception/plans/execution-plan.md`; `aidlc-docs/inception/application-design/unit-of-work.md`; `aidlc-docs/inception/application-design/unit-of-work-story-map.md`.

---

## 1. What This Document Does

### 1.1 The content contract

`unit-of-work-plan.md` §5.3 fixes what this artefact must contain. Each item is located below.

| Required content | Where |
|------------------|-------|
| The unit-to-unit dependency matrix | §2 |
| The cross-unit prerequisites | §3 |
| The **derived build order** with its rationale | **§4** |
| The "can start once" milestones | §4.3 |
| The cycle check | §5 |
| The invariants of the split that survive | §6 |
| The constraints the Construction stage inherits per unit | §7 |

### 1.2 The one thing this document must not do

**It must not treat the build order as approved.** `execution-plan.md` §Package Change Sequence states it plainly:

> *"**No approved decision fixes a build order for the three parts.** D-P1-01 fixes the **folder layout** — `api/`, `web/`, `e2e/` … That order is **derived and presented for approval during Units Generation**, in `unit-of-work.md` and `unit-of-work-dependency.md` — it is **not treated here as a previously approved decision**."*

§4 is therefore a **proposal**. It is derived, its rationale is given, and it waits for the user's approval at Step 17.

### 1.3 The dependencies that are approved, and the one that is derived

| What | Approved or derived | Source |
|------|--------------------|--------|
| The **unit-to-unit dependencies** | **Approved** — the §5.2 map's `Depends on` column | `unit-of-work-plan.md` §5.2, confirmed by the Entry 77 glyph-parsed diagram verification |
| The **component-level dependency rules** D-1 … D-4 | **Approved** at Gate H | `component-dependency.md` §1 |
| The **component-level DAG** | **Approved** at Gate H | `component-dependency.md` §3.2, rule 9 |
| The **build order** | **Derived here, presented for approval** | §4 |

---

## 2. The Unit-To-Unit Dependency Matrix

### 2.1 The matrix

**Read it as: "row depends on column."** A blank cell means no dependency in that direction.

| | U-1 | U-2 | U-3 | U-4 | U-5 | U-6 | U-7 | U-8 | U-9 |
|---|---|---|---|---|---|---|---|---|---|
| **U-1** Foundations and Data Access | — | | | | | | | | |
| **U-2** Pure Domain Rules | | — | | | | | | | |
| **U-3** Access and Accounts | → | → | — | | | | | | |
| **U-4** Employee Leave | → | → | → | — | | | | | |
| **U-5** Manager Decisions | → | → | → | | — | | | | |
| **U-6** HR Records | → | → | → | | | — | | | |
| **U-7** Letters | → | → | → | **→** | | | — | | |
| **U-8** Web | | | | | | | | — | |
| **U-9** End-to-End | *running* | *running* | *running* | *running* | *running* | *running* | *running* | *running* | — |

**U-8's and U-9's rows are deliberately different from the others.** Neither is a unit-to-unit edge, and §3.3 and §3.4 say why.

### 2.2 The direct dependencies, stated as a list

| Unit | Depends directly on | Why |
|------|---------------------|-----|
| **U-1** | *(nothing)* | C-14 knows row shapes and locks, not rules; C-15 maps typed errors to status codes. `component-dependency.md` §3.1 records *"C-14 depends on nothing"* |
| **U-2** | *(nothing — pure)* | C-9 … C-12 have no outgoing dependency at all. D-1: `domain/` depends on nothing |
| **U-3** | U-1, U-2 | C-1 and C-2 read the account record through C-14's `UserRepository` and the leave types through `LeaveTypeRepository`; C-2's ownership and team predicates are rules, not data |
| **U-4** | U-1, U-2, U-3 | C-4 and C-5 reach the repositories (U-1), call C-9 … C-12 (U-2), and depend on C-2 for the ownership check (U-3) |
| **U-5** | U-1, U-2, U-3 | C-6 reaches the repositories including the balance's `find for update` and `increment used_days` (U-1), calls C-9 … C-12 (U-2), and depends on C-2 for the team resolution and the ownership check (U-3) |
| **U-6** | U-1, U-2, U-3 | C-7 reaches the repositories (U-1), calls C-10 for the balance figures (U-2), and depends on C-2 for the role and ownership checks (U-3) |
| **U-7** | U-1, U-2, U-3, **U-4** | C-8 reaches the repositories including `LeaveTemplateRepository` (U-1), calls C-9 for the working-day breakdown and C-13 for the letter rules (U-2's sibling modules; C-13 is U-7's own), depends on C-2 (U-3), and **reads the approved request that U-4 owns** |
| **U-8** | **The API's HTTP contract** — not a unit | D-3: `web/` depends on the API over HTTP only, and never connects to PostgreSQL |
| **U-9** | **U-1 … U-8, running** | D-4: `e2e/` depends on the running stack only, as a client |

### 2.3 The three facts this matrix asserts

| # | Fact | Evidence |
|---|------|----------|
| 1 | **U-7 depends on U-4. U-4 does not depend on U-7.** | S-7's `getLetter` loads the request through C-14's `LeaveRequestRepository.findById`, reads the balance and the template, and calls C-13 for the fields, the template resolution and the in-process render (`services.md:289-291`). The request path never calls the letter path, and no PDF is stored (D-P1-15). `component-dependency.md` §3.1 records *"Only C-8 depends on C-13"* and §3.2 records the letter edge as *"a one-directional edge"* |
| 2 | **U-5 and U-6 depend only on U-1, U-2 and U-3.** | `components.md` C-6's responsibilities and C-7's responsibilities cite no component outside C-2, C-9 … C-12, C-14 and C-15. Neither C-6 nor C-7 depends on C-4 or C-8 |
| 3 | **The matrix matches the approved map.** | `unit-of-work-plan.md` §5.2's `Depends on` column is U-1 *(nothing)* · U-2 *(nothing — pure)* · U-3 `U-1, U-2` · U-4 `U-1, U-2, U-3` · U-5 `U-1, U-2, U-3` · U-6 `U-1, U-2, U-3` · U-7 `U-1, U-2, U-3, U-4` · U-8 `The API's HTTP contract` · U-9 `U-1…U-8, running`. **Every row is identical**, and the Entry 77 glyph-parsed verification proved the plan's build-order diagram and this map agree on every unit's transitive dependency set |

### 2.4 The transitive closure

Every unit's full dependency set, reached by following the direct edges to their ends.

| Unit | Direct | **Transitive** |
|------|--------|----------------|
| **U-1** | — | **∅** |
| **U-2** | — | **∅** |
| **U-3** | U-1, U-2 | **U-1, U-2** |
| **U-4** | U-1, U-2, U-3 | **U-1, U-2, U-3** |
| **U-5** | U-1, U-2, U-3 | **U-1, U-2, U-3** |
| **U-6** | U-1, U-2, U-3 | **U-1, U-2, U-3** |
| **U-7** | U-1, U-2, U-3, U-4 | **U-1, U-2, U-3, U-4** |
| **U-8** | the HTTP contract | **the API's units — U-1 … U-7, as a published contract** |
| **U-9** | U-1 … U-8, running | **U-1 … U-8** |

**The closure is shallow.** No unit reaches more than four others, and the deepest chain is `U-2 → U-3 → U-4 → U-7`. **U-7 is the only unit whose closure differs from its direct set**, and it differs by nothing — its direct set is already closed, because U-4's own dependencies are U-1, U-2 and U-3, which U-7 already has.

---

## 3. The Cross-Unit Prerequisites

A dependency is not a prerequisite list. This section names, for each cross-unit edge, **the concrete thing one unit must have before the other can start** — which is what Q6's answer asks for.

### 3.1 U-1 and U-2 → everything

| What the downstream unit needs from U-1 | Why |
|----------------------------------------|-----|
| The **six repositories' accessors**, named and shaped | `components.md` C-14 fixes the accessor set per repository. `LeaveBalanceRepository` must expose **`find for update`** and **`increment used_days`**; `UserRepository` must expose *find the direct reports of a manager*; `LeaveTemplateRepository` must expose *find for (locale, leave type)* and *find the generic template for a locale* |
| The **entity mapping and the row shapes** | SR-02's `leave_year` and the `(employee_id, leave_type_id, leave_year)` uniqueness, INV-9's split uniqueness, INV-5a's no-self-reference — all are row-shape facts |
| **C-15's error payload shape and status-code mapping** | `components.md` C-15 owns the mapping for typed errors. Every boundary component depends on it to answer 401 / 403 / 404 / 409 / 422 consistently |

| What the downstream unit needs from U-2 | Why |
|----------------------------------------|-----|
| **C-9's `count` and `splitByYear`** | C-4's `preview` and `submit`, C-6's decision view and C-8's letter all need the working-day count and the year split. One function, four callers, no copies |
| **C-10's `remaining`, `assertSufficient` and the current/projected figures** | C-4's sufficiency test, C-5's balance read, C-6's decision view and C-7's HR balance list all call them |
| **C-11's `assertNoOverlap`** | C-4's submit and C-6's approve re-check both call it |
| **C-12's four statuses and the pending/cancellable/decided-fields tests** | C-4's submit and cancel, and C-6's approve and reject, all call them |

**The single most important prerequisite in the system.** `execution-plan.md` §Multi-Module Coordination fixes it: *"the working-days and balance figures are computed by **one rule** wherever they are displayed … the submission endpoint, the preview endpoint and the manager's decision view must agree exactly."* **U-2's four modules existing before their consumers is what makes that agreement structural.** If U-2 were built after U-4 and U-5, the agreement would be a code-review convention.

### 3.2 U-3 → U-4, U-5, U-6, U-7

| What the downstream unit needs from U-3 | Why |
|----------------------------------------|-----|
| **C-2's role guard and ownership guard** — `common/guards/role.guard.ts` and `common/guards/ownership.guard.ts` | Every route in U-4, U-5, U-6 and U-7 is checked on the server, deny by default (NFR-06). The object-level 404 is C-2's |
| **The `Actor` resolution** — `{ id, role }`, with the role read from the account record only | `component-methods.md` convention 7: every method that touches a request or a balance receives the acting user explicitly, with no ambient "current user" |
| **The one-level-deep team resolution** | C-6's team list and team detail are both restricted to the team as C-2 defines it. C-6 must not widen it |
| **C-3's three fixed leave types** | U-4's submit and preview take a `leave_type_id`; the type list is U-3's |

**C-2's two-layer ownership model is the prerequisite, not just the guard.** `components.md` C-2 records the user's Q1 answer — **C, Both**: the guard answers 404 at the route boundary, and the service re-checks immediately before the write. **U-4, U-5, U-6 and U-7 each need C-2's guard *and* the ownership predicate to place inside their own services.** The guard alone is not sufficient.

### 3.3 The API's HTTP contract → U-8

**U-8 does not depend on a unit. It depends on a contract.** `component-dependency.md` D-3 states it: *"The `web/` part depends on the API over HTTP only. It never connects to PostgreSQL."* `components.md` §3 states it again: *"`web/` calls the API over HTTP and holds **no leave logic of its own**."*

**What U-8 needs, concretely:**

| # | What | Source |
|---|------|--------|
| 1 | The **17 endpoints' paths, methods, access rules and status codes** | SRS §2 — the API surface |
| 2 | The **OpenAPI document** — committed, named `openapi` / `swagger` / `api-docs`, at most four folders deep, matching every endpoint | NFR-01 · mentor Build line 1 |
| 3 | The **error payload shape**, so the field-level error can be rendered beside the field | C-15 · NFR-07 · UX-02 |
| 4 | The **cookie contract** — HttpOnly, `Secure`, `SameSite=Strict`, `Path=/api` | C-1 · Q8 answer |
| 5 | The **paged list shape** — `{ items, page, pageSize, total }` | `component-methods.md` convention 6 · FR-12 |
| 6 | The **preview response** — the working days and the balance left, computed on the server | UX-01 · Q10 answer |

**The OpenAPI document's authoring unit is decided — D-UG-01.** NFR-01 fixes that the document exists, its name, its depth and that it matches every endpoint; **D-UG-01** — the user's decision of 2026-12-15 — fixes **which unit authors it**:

| # | What D-UG-01 fixes |
|---|--------------------|
| 1 | **U-3 — Access and Accounts owns the initial shared OpenAPI document.** U-3 creates it |
| 2 | **The other API units add or update their own endpoint contracts** in it — U-4, U-5, U-6 and U-7 |
| 3 | **U-8 consumes the API contract** for the frontend implementation |

**This document records that decision; it does not derive it.** The earlier text here read *"No approved decision names which unit authors the OpenAPI document"* and recorded the item as an open assignment for the user. **That is now superseded** — the user has decided it.

**What D-UG-01 does not fix:** the document's **file path** inside `api/`. NFR-01 fixes its name, its depth and that it is committed; no approved decision fixes where it sits, and none is invented here. It remains a Construction-stage placement, like the file paths of C-1 … C-8 and S-1 … S-7 (`unit-of-work.md` §5.6).

**What D-UG-01 does not change.** The nine-unit map is unchanged and no tenth unit exists. The document is a **document artefact, not a component, service or transaction**, so the assignment counts — 15 `api/` components, 5 `web/` components, 7 services, 3 transactions — are unchanged and every id stays assigned exactly once. **No dependency edge was added**: U-3 already depends on U-1 and U-2, and U-4 … U-7 already depend on U-1, U-2 and U-3, so the matrix in §2.1 is untouched. **The derived build order in §4 is unchanged.**

**What U-8 does not need.** U-8 needs no repository, no service, no domain module and no database credential. D-3 and SECURITY-07 forbid the last one outright — the web container holds no database client, so there are none to leak.

### 3.4 The running stack → U-9

**U-9 depends on the assembled system, not on any one unit.** `component-dependency.md` D-4 states it: *"`e2e/` depends on the running stack only, as a client."* `components.md` §4 adds: *"It drives the browser from outside the stack, exactly as a user would."*

**What U-9 needs, concretely:**

| # | What | Source |
|---|------|--------|
| 1 | **`docker compose up` starting the whole stack** — the `web`, `api` and PostgreSQL containers | NFR-04 · D-P1-31 |
| 2 | **Migrations applied and the invented seed data loaded**, so the app can be tried at once | NFR-03 · SRS §1.1 |
| 3 | **The published `web` port**, which U-9 drives | `component-dependency.md` §10 |
| 4 | **U-8's `data-testid` attributes**, stable across code changes | `code-generation.md` Automation Friendly Code Rules |
| 5 | **Every API unit's endpoints answering**, because 253 of the 261 checkpoints are API-level | `unit-of-work.md` §6.2 · Q5's answer |

**U-9 must not import from `api/` internals** (`component-dependency.md` constraint 8), and it is **not a container** — it runs from the host or a test runner against the published `web` port (D-P1-01, D-P1-31).

### 3.5 U-4 → U-7

**The only edge in the matrix that is not a foundation edge.** `unit-of-work-plan.md` §5.2 records it, and `execution-plan.md` §Multi-Module Coordination states the reason:

> *"The letter is generated **on demand** from the retained approved request (PRD E-05). No stored PDF copy exists at approval time (D-P1-15), so the letter path has a one-way dependency on the request record."*

**What U-7 needs from U-4:**

| # | What | Why |
|---|------|-----|
| 1 | The **approved request record** — its status, its decided fields, its dates, its leave type, its employee | The letter is rendered **from** the retained approved request. INV-10 requires the seven fields to be drawn **only** from it |
| 2 | The **year-split rows** | The letter needs the working-day breakdown per year, and C-13 calls C-9 for it |
| 3 | The **request's `APPROVED` status** | A letter request for a request that is not approved answers **404** |
| 4 | The **employee's balance for the affected years** | The letter carries the balance figures |

**What U-7 does not need from U-4, and why the edge stays one-way.** U-7 needs **no write** and **no service method** from U-4. It reads the request **through C-14's `LeaveRequestRepository.findById`** — a U-1 repository, not a U-4 service. `component-dependency.md` rule 4 says *"A module reaches another module's data only through its service"*, and U-7 reaches the request data through U-1's repository accessor that U-4's service also uses; **the record's shape is U-1's and the record's lifecycle is U-4's**. The dependency is real, and it is one-way.

**U-4 does not depend on U-7.** The request path never calls the letter path. No PDF is stored at approval time (D-P1-15), so there is nothing for the request path to read back. `component-dependency.md` §3.2 records this as *"the third cycle"* the design avoids: *"The letter needs the request, the balance and the template; the request does not need the letter. A one-directional edge."*

---

## 4. The Derived Build Order — Presented For Approval

### 4.1 The status of this section

**This is a proposal.** `execution-plan.md` requires it to be derived here and presented for approval; it is **not** a previously approved decision. Q6's answer asks for *"a dependency order with an explicit 'can start once' milestone for every unit"*, showing which contracts, types or implementation milestones unblock each unit, so safe parallel work can begin as early as possible, **without forcing unnecessary sequential execution where dependencies do not require it**, and with **U-9 running against the assembled stack**.

### 4.2 The order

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

**This is the diagram the user approved in `unit-of-work-plan.md` §5.2, unchanged.** U-4, U-5, U-6 and U-7 are siblings branching from U-3; the single return rail runs from U-4's line to U-7's line, with the `◄` arrowhead pointing **into U-7** — the diagram's own convention (`├─→ U-4` from the U-3 trunk means "U-4 depends on U-3") makes the arrowhead point at the unit that depends.

**Read it as four waves:**

| Wave | Units | Why they are together |
|------|-------|------------------------|
| **1** | **U-1**, **U-2** | Neither depends on anything. They are independent of each other and can be built in parallel |
| **2** | **U-3** | The first unit with dependencies. It needs U-1's repositories and U-2's rules. **U-3 also authors the initial shared OpenAPI document (D-UG-01) and publishes it** |
| **3** | **U-4**, **U-5**, **U-6**, **U-8** | U-4, U-5 and U-6 depend on exactly U-1, U-2 and U-3 — **and on nothing else**. **U-8 depends on the published API HTTP contract, initially authored by U-3 under D-UG-01 — it depends on no unit at all, and specifically not on U-7.** All four can start once U-3 has published the contract; U-8 does **not** wait for U-4, U-5, U-6 or U-7 |
| **4** | **U-7**, then **U-9** | U-7 is the only unit that needs another wave-3 member — it needs U-4. U-9 needs U-1 … U-8 complete and the assembled stack running. **U-8 is not in this wave — it does not depend on U-7** |

**U-8 is not downstream of U-7.** U-8 depends on the **published API HTTP contract**, initially authored by **U-3** under **D-UG-01** — not on a unit. The diagram above already draws it that way: `└─→ U-8 (web)` branches from the **U-3 trunk**, not from U-7's line. The wave table previously listed U-8 after U-7 in the same chain, which implied a dependency the map in §2.1 does not contain. **U-8 may start as soon as U-3 publishes the contract, independently of U-4, U-5, U-6 and U-7.** No dependency edge was added, removed or changed, and no other unit's milestone moved.

### 4.3 The "can start once" milestones

**This is Q6's answer, applied.** Each row names the precise milestone that unblocks the unit, so parallel work begins as early as the dependencies allow.

| Unit | **Can start once** | What unblocks it | What does **not** block it |
|------|--------------------|------------------|----------------------------|
| **U-1** | **Immediately** — it depends on nothing | — | — |
| **U-2** | **Immediately** — it depends on nothing | — | U-1. The two foundation units are independent; U-2's purity means it needs no repository |
| **U-3** | **U-1's six repository accessors and C-15's error mapping exist, and U-2's four modules exist** | The account-record read (C-1), the leave-type read (C-3), the typed-error mapping (C-15), and the ownership/team predicates (C-2). **U-3 then authors and publishes the initial shared OpenAPI document (D-UG-01)** | U-4, U-5, U-6, U-7, U-8. None of them is upstream of U-3 |
| **U-4** | **U-1, U-2 and U-3 are complete** | The repositories and error mapping (U-1), C-9 … C-12 (U-2), C-2's guard **and** the ownership predicate to place in S-3 and S-4 (U-3) | **U-5, U-6 and U-7.** U-4 depends on none of them |
| **U-5** | **U-1, U-2 and U-3 are complete** | The same three, **plus** `LeaveBalanceRepository.find for update` and `increment used_days` (U-1) — the two accessors T-2 depends on | **U-4, U-6 and U-7.** U-5 depends on none of them |
| **U-6** | **U-1, U-2 and U-3 are complete** | The same three, with C-10's balance figures (U-2) for the HR balance list | **U-4, U-5 and U-7.** U-6 depends on none of them |
| **U-7** | **U-1, U-2, U-3 and U-4 are complete** | The same three, **plus** the approved request record and its year-split rows that U-4 owns | **U-5 and U-6.** U-7 depends on neither |
| **U-8** | **U-3 publishes the initial OpenAPI contract** — the 17 endpoints' paths, methods, access rules and status codes | The contract, not the implementation. `execution-plan.md` records that `web/` calls the API's OpenAPI contract. **Under D-UG-01 the initial shared document is authored by U-3**, so **U-3 publishes the initial OpenAPI contract before U-8 starts** | The full implementation of every `api/` unit. **U-4, U-5, U-6 and U-7 — U-8 depends on none of them, and specifically not on U-7.** The contract is what U-8 builds against |
| **U-9** | **U-1 … U-8 are complete and the stack runs** — `docker compose up` starts `web`, `api` and PostgreSQL, with migrations applied and seed data loaded | The assembled, running system | — |

**The three places where the order is deliberately permissive**, per Q6's instruction not to force unnecessary sequencing:

1. **U-1 and U-2 are parallel.** U-2's purity means it needs nothing from U-1. Forcing U-1 first would be a scheduling choice, not a dependency.
2. **U-4, U-5 and U-6 are parallel.** All three depend on exactly the same three units and on nothing else. They are siblings in the diagram and siblings in the order.
3. **U-8 does not wait for the API's implementation, and does not wait for U-7.** It waits for the **contract**. `execution-plan.md` records the reason: *"`web/` calls the API's OpenAPI contract, and `e2e/` exercises both."* Under **D-UG-01** the initial shared OpenAPI document is authored by **U-3**, so **U-3 publishes the initial OpenAPI contract before U-8 starts**. U-8 can begin once the 17 endpoints' surface is fixed and published — which the SRS already fixes at §2 — rather than once every service method is written, and **independently of U-4, U-5, U-6 and U-7**. U-8 depends on the published contract, **not on any unit**, and the map in §2.1 records no U-8 edge.

**One place where the order is deliberately strict.** **U-7 waits for U-4.** This is not a scheduling choice. The letter is rendered **from** the retained approved request (INV-10, D-P1-15), so U-7 cannot be built before the request record it reads exists in its final shape. It is the only non-foundation edge in the matrix.

### 4.4 The rationale, stated plainly

| # | Why the order has this shape |
|---|------------------------------|
| 1 | **The two foundations come first because everything stands on them.** U-1 owns the data access — *"the floor everything else stands on"* — and U-2 owns the one rule that computes the working-day and balance figures wherever they are displayed. `execution-plan.md` fixes both as coordination facts that must not be split |
| 2 | **U-3 comes before U-4, U-5, U-6 and U-7 because C-2's guard is a prerequisite, not a decoration.** Every route in those four units is checked on the server, deny by default. And the user's Q1 answer requires **both** layers — the guard at the route boundary and the service's own re-check immediately before the write. A service cannot re-check before U-3 exists |
| 3 | **U-4, U-5 and U-6 are siblings because their dependency sets are identical.** Forcing an order among them would be inventing a constraint the approved design does not have |
| 4 | **U-7 comes after U-4 because the letter reads the request.** D-P1-15 stores no PDF at approval time, so the letter path depends on the request record. `execution-plan.md` names this as one of the three coordination facts |
| 5 | **U-8 comes after the contract, not after the implementation, and not after U-7.** `web/` holds no leave logic and no database credential. What it needs is the API's HTTP surface, which SRS §2 already fixes, published initially by **U-3** under **D-UG-01**. **U-8 depends on no unit** — the §2.1 matrix records no U-8 edge — so U-8 may start once U-3 publishes the contract, **independently of U-4, U-5, U-6 and U-7** |
| 6 | **U-9 comes last because it runs against the assembled stack.** Q5's answer: *"API-level and browser-level end-to-end checkpoints belong in U-9, built after the required units are ready."* Q6's answer: *"U-9 must run against the assembled stack"* |

### 4.5 What this order does not commit to

| Not committed | Why |
|---------------|-----|
| A **duration** for any unit or for the whole order | `execution-plan.md` records that a duration estimate would require a throughput assumption — team size, working pattern, per-stage velocity — that no approved source states |
| A **priority** among U-4, U-5 and U-6 | None is approved, and Q9's answer forbids inventing organisational facts. The order says they **can** be parallel; it does not say which goes first |
| A **team** or a **person** per unit | Q9's answer — a single-developer learning project, and no approved source names a team |
| **Which unit authors the OpenAPI document** | **Decided — D-UG-01 (2026-12-15).** U-3 owns the initial shared document; U-4, U-5, U-6 and U-7 add or update their own endpoint contracts; U-8 consumes the API contract. §3.3 records it |
| The order in which the **parts** are built — `api/`, `web/`, `e2e/` | D-P1-01 fixes the **folder layout**, not an order. `docker compose up` starts the whole stack regardless of the order the parts are built in |

---

## 5. The Cycle Check

### 5.1 The component level — approved at Gate H

`component-dependency.md` §3.2 records the check and its result:

> *"**A cycle check over the whole model.** Following any dependency path, the layers are always visited in the order `boundary/service → domain → (nothing)` or `boundary/service → persistence → (database)`. There is no path that returns to a component already visited. **The dependency graph is a DAG.**"*

And rule 9 of §8: *"No cycle exists | The graph is a DAG — §3.2."*

**The three cycles the design avoids**, recorded in the same section:

| Cycle | How it is avoided |
|-------|-------------------|
| `C-4 → C-5 → C-4` — a request needs a balance; a balance needs a request | The balance **arithmetic** is in C-10, which depends on nothing. The real edges are `C-4 → C-10` and `C-6 → C-10`, and neither C-4 nor C-6 depends on the other |
| A request's year splits need the request; the request needs its splits | The **year-split arithmetic** is in C-9, which depends on nothing |
| The letter needs the request, the balance and the template; the request needs the letter | A one-directional edge. C-8 depends on C-13; nothing depends on C-8 |

### 5.2 The unit level — checked here

**The unit graph is a DAG.** Following any dependency path in §2.1, the units are visited in the order `U-1/U-2 → U-3 → {U-4, U-5, U-6} → U-7 → U-8 → U-9`, and no path returns to a unit already visited.

**The unit graph is acyclic because the component graph is, and the unit cut follows the component seams.** `unit-of-work-plan.md` §5.1 states the principle: *"Cut where the approved design says a boundary is, and nowhere else."* Every component in a unit has its outgoing component edges entirely inside its own unit or pointing at a unit upstream of it. **No component edge points from an upstream unit to a downstream one.**

**The one edge that could have created a cycle, and why it does not.** U-7 → U-4 is a real dependency, and U-4 is a wave-3 sibling. But it is **one-way**: U-4's component C-4 has no outgoing edge to C-8 or C-13 (`component-dependency.md` §3's matrix — C-4's row is blank under C-8 and C-13). The letter is rendered on demand and no PDF is stored, so the request path has nothing to call back into. `component-dependency.md` §3.2 records the letter edge as the third avoided cycle.

### 5.3 The explicit forbidden-edge check

| Check | Result |
|-------|--------|
| U-4 does not depend on U-7 | **PASS** — `components.md` C-4's row is blank under C-8 and C-13; the request path never calls the letter path; no PDF is stored (D-P1-15) |
| U-5 does not depend on U-4 | **PASS** — `components.md` C-6's row is blank under C-4 |
| U-5 does not depend on U-6 or U-7 | **PASS** — C-6's row is blank under C-7 and C-8 |
| U-6 does not depend on U-4, U-5 or U-7 | **PASS** — C-7's row is blank under C-4, C-6 and C-8 |
| U-3 does not depend on U-4, U-5, U-6 or U-7 | **PASS** — C-1's row is entirely blank; C-2's row names only C-14 and C-15; C-3's row names only C-14 |
| U-1 depends on nothing | **PASS** — C-14's row is blank; C-15's row is blank |
| U-2 depends on nothing | **PASS** — C-9 … C-12 have no outgoing dependency at all |
| No unit depends on U-8 | **PASS** — `component-dependency.md` rule 7: *"The API never calls the web part — there is no outbound HTTP from `api/`"* |
| No unit depends on U-9 | **PASS** — `e2e/` is a client of the running stack, not a component of it |

**The Entry 77 verification proved the diagram and the map agree on every unit's transitive dependency set.** `verify_diagram_map.py` reconstructs the directed edges from the diagram's **glyphs** — the `├─→` / `└─→` branch glyphs, the merge glyphs feeding each vertical trunk, and the return rail's `┐` → `│` → `┘` → `◄` path — and compares them against the map's `Depends on` column using transitive dependency sets. It reported **PASS 97 / FAIL 0** against the corrected diagram.

---

## 6. The Invariants Of The Split That Survive

The unit cut must not break any property the approved design established. This section records each one and shows where it survives.

### 6.1 The three coordination facts

| # | Invariant | Where it survives |
|---|------------|----------------|
| 1 | **The balance has a single owner.** It moves only on approval and never below zero. Five paths read it; one path writes it | **U-5 is the sole writer.** `services.md:248` records `LeaveBalanceRepository.incrementUsedDays` called from exactly one place — S-5's `approve`. U-4, U-6 and U-7 read; none writes. The unit cut does not distribute the write |
| 2 | **One rule computes the working-day and balance figures wherever they are displayed** — submission, preview and decision view must agree exactly | **U-2 holds C-9, C-10, C-11 and C-12 together**, and U-2 is a wave-1 unit that every consumer depends on. The agreement is a build-order fact, not a convention |
| 3 | **The letter path has a one-way dependency on the request record** | **U-7 depends on U-4; U-4 does not depend on U-7.** §3.5 and §5.3 |

### 6.2 The dependency rules D-1 … D-4

| Rule | What it requires | Where it survives |
|------|------------------|-------------------|
| **D-1** | `domain/` depends on nothing; `persistence/` depends on nothing but the database; `domain/` never depends on `persistence/` | **U-2 is pure.** C-9 … C-12 have no outgoing dependency at all. **U-1's C-14 imports only the database client.** `domain/letter-rules.ts` is in U-7 but still under `domain/`, and it imports no repository |
| **D-2** | A module reaches another module's data only through its service; no module imports another module's repository | **No unit boundary crosses a repository.** U-1 owns all six repositories; U-4, U-5, U-6 and U-7 reach data through accessors, and the service that writes it owns the write |
| **D-3** | `web/` depends on the API over HTTP only; it never connects to PostgreSQL | **U-8 is a whole unit, unsplit by backend capability**, and its only dependency is the HTTP contract. It holds no database client (SECURITY-07) |
| **D-4** | `e2e/` depends on the running stack only, as a client | **U-9 is one unit, built last**, and it imports nothing from `api/` internals |

### 6.3 The transaction boundaries

| Transaction | Service | Unit | Survives intact |
|-------------|---------|------|-----------------|
| **T-1** Submission | `EmployeeRequestsService.submit` | **U-4** | **Yes** — the overlap test, the sufficiency test, the request insert and the split-row inserts are all in U-4 |
| **T-2** Approval | `ManagerService.approve` | **U-5** | **Yes** — the pending check, the self-approval check, the row lock, the sufficiency re-check, the overlap re-check, the decision write and the `used_days` increments are all in U-5 |
| **T-3** Cancellation | `EmployeeRequestsService.cancel` | **U-4** | **Yes** — the pending check and the status write are both in U-4 |

**No transaction is split.** `unit-of-work-plan.md` §1.3 states the rule: *"A unit boundary that splits a transaction is not a boundary this stage is allowed to draw."* Each transaction sits inside one unit, co-located with the service that opens it, and `component-dependency.md` constraint 10 holds: *"The three transaction boundaries are the only places a transaction may open."*

### 6.4 The layer model

`component-dependency.md` §2's four layers survive unchanged: `e2e/` above `web/` above `api/` above PostgreSQL, with `domain/` and `persistence/` as inner boxes inside `api/`. **The unit cut does not create a layer.** A unit is an ownership boundary, not a layer boundary — §5.5 of `unit-of-work.md` records that `domain/` holds files owned by two units (the four pure modules are U-2's; `domain/letter-rules.ts` is U-7's), and that this is not a conflict because the layer model and the unit model are different axes.

### 6.5 The component and service counts

| Group | Count | Assigned | Unassigned | Double-assigned |
|-------|-------|----------|------------|-----------------|
| `api/` components C-1 … C-15 | 15 | **15** | 0 | 0 |
| `web/` components W-1 … W-5 | 5 | **5** | 0 | 0 |
| Services S-1 … S-7 | 7 | **7** | 0 | 0 |
| Transactions T-1 … T-3 | 3 | **3** | 0 | 0 |
| Endpoints | 17 | **17** — one component and one service method each | 0 | 0 |

**The counts are the approved Gate H counts, unchanged.** The logout endpoint was added at Gate H and changed the endpoint count from 16 to 17; it added **no** component, **no** service, **no** repository, **no** entity and **no** transaction.

### 6.6 The Gate F traceability

| Quantity | Count | Status |
|----------|-------|--------|
| Stories | **58** | Each assigned to exactly one unit |
| Acceptance criteria | **261** | Carried by reference, verbatim |
| Numbered QA checkpoints | **261** | Carried by reference, verbatim |
| §6 inactive-account rows | **5** | Carried by reference, verbatim |
| Total checkpoint rows | **266** | Unchanged |
| Stories unassigned | **0** | — |
| Stories assigned to more than one unit | **0** | — |
| Criteria or checkpoints created, removed or renumbered | **0** | — |

**Moving where a checkpoint runs is not moving what it proves.** `unit-of-work.md` §6.2 records the placement; every `Proves` column, every test name and every criterion↔checkpoint pairing is verbatim from `qa-checkpoints.md`.

### 6.7 The one gap that survives the split, stated rather than closed

**`POST /api/auth/logout` has no Gate F story, no acceptance criterion and no QA checkpoint.** It is owned by **C-1 / S-1 in U-3**, and the gap is stated in U-3's own validation requirements — `unit-of-work.md` §6.3.3 — with the endpoint's approved contract documented and its coverage stated as absent. `qa-checkpoints.md` §5 records **sixteen of seventeen** endpoints covered; the seventeenth is this one.

**The split does not close it, and this document does not pretend otherwise.** Q7's answer forbids inventing a story, criterion or checkpoint. The gap is carried as **Open Item 25** in `aidlc-state.md` and is raised at the Units Generation approval boundary, as option **C** requires.

---

## 7. The Constraints The Construction Stage Inherits Per Unit

These are not free choices in the next stages. `component-dependency.md` §11 fixes ten constraints for the whole system; this section places them per unit and adds the unit-specific ones.

### 7.1 The constraints that bind every unit

| # | Constraint | Source |
|---|-----------|--------|
| 1 | No `api/` module may import another module's repository | `component-dependency.md` rule 4 |
| 2 | No file under `domain/` may import the framework, the database or a repository | Rules 1 and 3 |
| 3 | The three transaction boundaries are the only places a transaction may open | `services.md` §5 · constraint 10 |
| 4 | No component depends on a component that does not exist — every C-n, W-n and S-n is defined in `components.md` | Rule 10 |
| 5 | A method returns a plain result object or a domain value; **no method returns a database row directly to a controller** | `component-methods.md` convention 1 |
| 6 | A method throws a **typed domain error** for a refusal; the controller maps it to a status code; the status code is **never** chosen inside a domain rule | Convention 2 |
| 7 | Only the HTTP boundary component chooses 200 / 201 / 401 / 403 / 404 / 409 / 422 | Convention 3 |
| 8 | Every method that touches a request or a balance receives the **acting user** explicitly — no ambient "current user" | Convention 7 |
| 9 | Every list method takes a paged query and returns `{ items, page, pageSize, total }` | Convention 6 · FR-12 |
| 10 | A unit's own unit tests are **additional** to the 261 approved checkpoints — they do not replace, renumber or redefine any of them | Q5's answer |

### 7.2 The per-unit constraints

| Unit | Constraints it inherits |
|------|------------------------|
| **U-1** | The six repositories expose **only** the accessors their module needs — no generic `update(entity)`, no general-purpose query builder. `find for update` and `increment used_days` exist on the balance repository and nowhere else. **No repository knows a business rule.** The `api` container is the only one that opens a database connection, and the PostgreSQL port must not be published to `0.0.0.0/0` (SECURITY-07). **Migration creation and application remain under the user's control** — Q3's answer |
| **U-2** | **No file under `domain/` may import the framework, the database or a repository.** The domain-rule unit tests must run with **no database and no network** (NFR-15, mentor Test rule 2). The holiday calendar is not modelled — only the weekend rule the SRS states. C-9's `count` is **one** function with four callers and no copies (NFR-19). **C-13 is not in this unit** — it is wholly in U-7 |
| **U-3** | Every route is checked on the server, deny by default. A record belonging to another user or another team answers **404**, never 403. The object-level check is applied at **two** layers — the guard and the service. The team view is **one level deep** and does not traverse further. The cookie is `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api`, with a `Max-Age` equal to the token's expiry. The CORS policy accepts only the web container's origin and the cookie is never `SameSite=None`. **No session table, token denylist or revocation store may be introduced for the logout.** The clearing cookie must repeat the sign-in cookie's **name, domain and path** exactly, with `Max-Age=0` and a past `Expires`. Rate limiting applies to the sign-in endpoint. **No coverage may be invented for the logout endpoint.** **U-3 creates the initial shared OpenAPI document** (D-UG-01); the document's file path is not fixed here |
| **U-4** | **T-1 and T-3 are the only transactions this unit may open**, and T-1 touches **no** balance row. The preview creates nothing and takes no transaction. The working-day count is **backend-only** — the browser never computes it. U-4 **reads** the balance and never writes `used_days`. The preview and the submission call the **same** `domain/` functions. Insufficient balance and overlap at submission both answer **409**; a malformed body answers **422** naming the bad field. **U-4 adds or updates its own endpoint contracts** in the shared OpenAPI document (D-UG-01) |
| **U-5** | **T-2 is the only transaction this unit may open.** The balance rows are **locked before they are read**. There is **no pre-check outside the transaction**. The self-approval check lives **in the service, inside the transaction**. **U-5 is the sole writer of `used_days`** — no other unit may write it. A rejection requires a comment (**422** without one) and is **not** a transaction. The team is one level deep and another team's request answers **404**. **U-5 adds or updates its own endpoint contracts** in the shared OpenAPI document (D-UG-01) |
| **U-6** | The HR surface exposes **no write route** — no approve, no reject, no cancel. A letter request as HR answers **404**. U-6 holds **C-7 only**; the employee's own balance read is C-5 in U-4. Every list is filterable and paged. **U-6 adds or updates its own endpoint contracts** in the shared OpenAPI document (D-UG-01) |
| **U-7** | Letter generation is **read-only** and is **not** a transaction. **No PDF is stored** — the letter is rendered per request. The renderer is **in-process**: no separate process, no network hop, no fourth container. The letter is **owner-only**, including for an inactive account. The seven fields are drawn **only** from the retained approved request, and no placeholder may be left unresolved. C-13 is **wholly** in this unit and is not split. **U-7 may depend on U-4; U-4 may not depend on U-7.** **U-7 adds or updates its own endpoint contracts** in the shared OpenAPI document (D-UG-01) |
| **U-8** | The web container must hold **no database credentials** and must never connect to PostgreSQL (SECURITY-07). `web/` holds **no leave logic** — no working-day count, no balance projection, no team widening. The credential never reaches the web part's JavaScript. The live preview is a **server call**. Interactive elements carry `data-testid` attributes named `{component}-{element-role}`, with stable values across code changes. **No screen design is created in this unit** — Q10's answer. **U-8 consumes the API contract** for the frontend implementation and **authors no endpoint contract of its own** (D-UG-01) |
| **U-9** | The `e2e/` suite must **not** import from `api/` internals. U-9 is **not a container** and runs against the published `web` port. It requires the assembled, running stack — `docker compose up` with migrations applied and seed data loaded. The **2** domain-rule checkpoints do **not** run here; they run in U-2. Every approved checkpoint's definition, test name and traceability is preserved verbatim. The regression suite is run by **one command**, before each push, and coverage reaches **API 80%, web 65%** |

### 7.3 The four system-level constraints that are not per-unit

| # | Constraint | Source |
|---|-----------|--------|
| 1 | The `web/` container must hold no database credentials | Rule 5 · SECURITY-07 |
| 2 | The `api` container must be the only one that opens a database connection | SRS §1.1 |
| 3 | The PostgreSQL port must not be published to `0.0.0.0/0` | SRS §1.1 · SECURITY-07 |
| 4 | **No fourth container may be introduced** | D-P1-31 |

---

## 8. What This Document Does Not Do

| Not done | Why |
|----------|-----|
| Approve the build order | §4 is a **proposal**. `execution-plan.md` requires it to be derived here and presented for approval, and it waits for Step 17 |
| Assign the OpenAPI document to a unit | **The user assigned it — D-UG-01 (2026-12-15).** U-3 owns the initial shared OpenAPI document; the other API units add or update their own endpoint contracts; U-8 consumes the API contract. This document **records** that decision and does not assign the document itself. §3.3 carries it |
| Create a unit | The nine-unit map is the approved §5.2 map. **No tenth unit** |
| Change a dependency | U-7 depends on U-4; U-4 does not depend on U-7; U-5 and U-6 depend only on U-1, U-2 and U-3. The matrix in §2.1 is the approved map's `Depends on` column |
| Change a component, service or transaction | 15 `api/` + 5 `web/` components, 7 services, 3 transactions — the approved Gate H set |
| Create a story, acceptance criterion or QA checkpoint | 58 / 261 / 266 are the approved Gate F set, unchanged |
| Invent coverage for `POST /api/auth/logout` | §6.7 states the gap. Q7's answer forbids filling it |
| Assign people, a team or a duration | Q9's answer, and `execution-plan.md`'s record that no throughput assumption exists |
| Pull in Functional Design, Construction or Operations work | Q10's answer |
| Modify any approved artefact | `component-dependency.md`, `components.md`, `services.md`, `component-methods.md`, `application-design.md`, `execution-plan.md`, `stories.md`, `qa-checkpoints.md`, `epics.md`, `personas.md` and the four requirement documents are **read-only inputs**. None was written |
| Create source code, a migration, a seed or a dependency | The stage boundary |
| Create a commit or a push | None performed |

---

**End of the Unit of Work Dependency document — the nine-unit dependency matrix; the cross-unit prerequisites; the derived build order presented for approval with its "can start once" milestones and rationale; the cycle check at both the component and the unit level; the invariants of the split that survive; and the per-unit constraints the Construction stage inherits.**
