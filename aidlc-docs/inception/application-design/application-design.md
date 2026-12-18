# Application Design — Project 1: Leave Management (Acme Textiles)

**Stage:** Inception — Application Design (Gate H)
**Date:** 2026-12-15
**Status:** Design artefact — awaiting the user's explicit approval
**BMAD agent:** Architect (Winston)
**Derived from:** the approved Requirements, BRD, PRD, SRS, Personas, Epics, Stories, QA Checkpoints and the 43 recorded decisions D-P1-01…D-P1-43, together with the ten design answers the user gave on 2026-12-15 and the approved U-1 decision B (a 17th endpoint, logout by cookie clearing, no server-side revocation) given on 2026-12-15.

**One approved document has been amended.** The SRS §2.2 endpoint inventory and §2.7's count were amended on 2026-12-15 to add `POST /api/auth/logout` — the exact endpoint-scope amendment the user's U-1 decision B authorised, and nothing more. See §7.8.

---

## 1. Purpose And Scope

This document consolidates the Application Design stage's five artefacts into one place:

| Artefact | What it holds |
|----------|---------------|
| [`components.md`](components.md) | The 15 `api/` components, the 5 `web/` components, the endpoint map, and the rules-ownership table |
| [`component-methods.md`](component-methods.md) | The method signatures, the shared conventions, the fixed status-code map and the typed errors |
| [`services.md`](services.md) | The seven services, the three transactions and the orchestration patterns |
| [`component-dependency.md`](component-dependency.md) | The dependency matrices, the communication patterns, the data flows and the container topology |
| **`application-design.md`** *(this document)* | The consolidation, the **architecture diagram** and the **ERD** |

### 1.1 What this stage produced

| # | Output | Where |
|---|--------|-------|
| 1 | **15** components in `api/`, **5** in `web/` | `components.md` §2, §3 |
| 2 | **7** services, **17** endpoint-to-service mappings | `services.md` §2; `components.md` §5 |
| 3 | **3** transaction boundaries | `services.md` §5 |
| 4 | A method signature for every service and every domain rule | `component-methods.md` |
| 5 | The dependency model, verified acyclic | `component-dependency.md` §3.2 |
| 6 | The **architecture diagram** | §3 below |
| 7 | The **ERD** | §4 below |

### 1.2 What this stage deliberately did not do

| Not done | Why |
|----------|-----|
| **No new business rule** | Every rule is one of SR-01…SR-20 or an invariant row INV-1…INV-10 (with INV-5a), cited to the SRS |
| **No new entity, field or relationship** | SRS §3 fixes six entities and names the seven that are explicitly *not* modelled (SRS §3.7) |
| **No fourth role** | PRD §3, D-P1-18. A fourth role is a scope change |
| **No endpoint added, removed or re-pathed** — except the one the user authorised | SRS §2 fixed sixteen; the user's approved U-1 decision B added the seventeenth (`POST /api/auth/logout`) by amending SRS §2.2 and §2.7. No other endpoint was touched |
| **No performance, availability or recovery target** | D-P1-23, D-P1-26 — the NFR positions are quiet by decision |
| **No payload schema** | The SRS specifies the API *surface*; payloads are Functional Design's work |
| **No screen design** | The PRD §8 fixes the direction; the screens are Construction's work |
| **No detailed business-logic branching** | `application-design.md`'s Purpose: *"Detailed business logic design happens later in Functional Design"* |
| **No unit decomposition** | That is Units Generation, the next stage |
| **No code, test, migration, seed, install, Dockerfile, commit or push** | The strict boundary for this stage |

---

## 2. The Design In One Page

### 2.1 The five positions the design starts from

| # | Position | Source |
|---|----------|--------|
| 1 | **A single deployable API.** NestJS in `api/`, Next.js in `web/`, Playwright in `e2e/`, PostgreSQL, Docker Compose. Three containers; `e2e/` is a test suite, not a fourth container | D-P1-01, D-P1-31 |
| 2 | **Three roles, and only three.** `EMPLOYEE`, `MANAGER`, `HR_OFFICER`, read from the account record only | D-P1-18, PRD §3 |
| 3 | **Six entities, and only six.** The audit table, holiday calendar, half-day table, balance ledger, attachment store, notification table and session table are all *not modelled* | SRS §3.7 |
| 4 | **Deny by default; object-level checks answer 404, never 403** | NFR-06, NFR-13, SECURITY-06, SECURITY-08 |
| 5 | **The working-day count is computed by one rule wherever it is displayed** | SRS §2.3 note, PRD E-02 |

### 2.2 The one structural fact that drives everything

Because the count must be **one** rule in **three** places — the preview, the submission response and the manager's decision view — the working-day computation and the year-split **cannot** live inside a controller. They are a shared, dependency-free `domain/` component.

That single decision produces three things at once:

| It produces | Because |
|-------------|---------|
| **The `domain/` package** | The rule is shared, so it is not a controller's private code |
| **The possibility of the NFR-15 unit tests** | The rule is separable from persistence, so it can be tested *"away from the database and the network"* |
| **The absence of the `LeaveRequests ↔ Balances` cycle** | The balance arithmetic sits in `domain/`, which depends on nothing — so neither module depends on the other |

### 2.3 The four component kinds

| Kind | What it is | What it must never do |
|------|-----------|---------------------|
| **HTTP boundary** | One per route group. Authenticates, validates, delegates, shapes the response | Hold a business rule, or pick a status the fixed map does not assign |
| **Domain rule** | The rules themselves. Pure — no database, no network, no framework | Reach a repository, or throw an HTTP-shaped error |
| **Orchestration service** | The multi-step transactions | Contain arithmetic that more than one caller needs |
| **Persistence / integration** | The six repositories and the letter renderer | Encode a business rule |

### 2.4 The three transactions

| # | Transaction | Encloses | Guarantees |
|---|-------------|----------|-----------|
| **T-1** | Submission | The overlap test, the per-year sufficiency test, the request insert, the split-row inserts | The request is created only if both refusals pass. **No balance row is touched** — nothing is reserved (SR-03) |
| **T-2** | Approval | The pending check, the self-approval check, the overlap re-check, the per-year sufficiency re-check, the status and decider write, the `used_days` increments | The balance never goes below zero, even under concurrent approvals (INV-3). The balance rows are read **for update**, so the check-and-deduct is one atomic operation |
| **T-3** | Cancellation | The pending check, the status write | The status becomes `CANCELLED` and the record is retained. **No balance row is touched** (SR-03) |

**Not transactions:** rejection (one row write), the preview (read-only), letter generation (read-only, no PDF stored — D-P1-15).

### 2.5 The ten answers the design carries

| # | Question | Answer | Where it lands |
|---|----------|--------|----------------|
| 1 | Where the ownership check lives | **Both** — the guard for authentication and role, the service for object-level ownership | `RoleGuard`, `OwnershipGuard`, `IdentityService.assertOwns` |
| 2 | The manager's team boundary | **Direct employees' requests + directly subordinate managers' own requests.** The subtree does **not** propagate | `IdentityService.resolveTeam` — one query on `manager_id`, not a traversal |
| 3 | Where the working-day calculation lives | **A pure, dependency-free module in `domain/`** | `domain/working-days.ts`, `domain/year-split.ts` |
| 4 | Preview vs submission | **Separate workflows, one shared calculation function** | `preview()` and `submit()` — two entry points, the same `domain/` calls |
| 5 | The approval transaction's shape | **Lock, read, validate, deduct — all inside the transaction** | T-2's nine ordered steps |
| 6 | Where the current and projected balance are computed | **The backend service layer** | `BalanceEngine.project` |
| 7 | The letter renderer | **In-process NestJS renderer; no external service** | `LetterRenderer.render` — three containers, no fourth |
| 8 | Session or token in the web part | **A JWT in an HttpOnly cookie** | `AuthService.signIn` sets it; §6.8 below carries the analysis |
| 9 | The repositories' shape | **One per SRS entity — six** | `persistence/` |
| 10 | Whether the web part reaches the working-day rule | **No — backend-only** | `web/` calls the preview endpoint and renders the result |

---

## 3. The Architecture Diagram

### 3.1 The diagram

```mermaid
flowchart TB
    Browser["Browser<br/>(the user's agent)"]
    Playwright["Playwright e2e suite<br/>D-P1-01: a test suite, not a container"]

    subgraph WebContainer["web container — Next.js"]
        W1["W-1 Auth screens"]
        W2["W-2 Employee shell"]
        W3["W-3 Manager shell"]
        W4["W-4 HR shell"]
        W5["W-5 Shared UI"]
    end

    subgraph ApiContainer["api container — NestJS"]
        C1["C-1 Auth<br/>sign-in and sign-out"]
        C2["C-2 Identity and Access<br/>guards + team resolution"]
        C15["C-15 Error Handling<br/>the fixed status map"]

        subgraph Boundary["HTTP boundary"]
            C3["C-3 Leave Types"]
            C4["C-4 Employee Requests"]
            C5["C-5 Employee Balances"]
            C6["C-6 Manager Decisions"]
            C7["C-7 HR Records"]
            C8["C-8 Letters"]
        end

        subgraph Services["Orchestration services"]
            S1["S-1 AuthService<br/>sign-in and logout<br/>no transaction"]
            S3["S-3 EmployeeRequestsService<br/>T-1 and T-3"]
            S5["S-5 ManagerService<br/>T-2"]
            S7["S-7 LettersService"]
        end

        subgraph Domain["domain - pure, no DI, no repository"]
            C9["C-9 Working-Day Engine"]
            C10["C-10 Balance Engine"]
            C11["C-11 Overlap Engine"]
            C12["C-12 Request Lifecycle"]
            C13["C-13 Letter Rendering"]
        end

        subgraph Persistence["persistence - six repositories"]
            C14["C-14 Repositories"]
        end

        Renderer["In-process PDF renderer<br/>Q7 answer: no external service"]
    end

    DB[("PostgreSQL<br/>the only database<br/>six entities")]

    Browser -->|"HTTPS"| WebContainer
    Playwright -->|"drives the browser"| Browser
    WebContainer -->|"HTTP /api<br/>cookie attached by the browser"| ApiContainer

    C1 --> C2
    C1 --> S1
    C2 --> C15
    Boundary --> Services
    Services --> Domain
    Services --> Persistence
    C8 --> Renderer
    Persistence -->|"SQL"| DB

    style Domain fill:#e8f5e9,stroke:#2e7d32,stroke-width:2px
    style Persistence fill:#e3f2fd,stroke:#1565c0
    style ApiContainer fill:#fff8e1,stroke:#f9a825,stroke-width:2px
    style WebContainer fill:#fce4ec,stroke:#c2185b
    style DB fill:#ede7f6,stroke:#5e35b1,stroke-width:2px
    style Renderer fill:#f3e5f5,stroke:#6a1b9a
```

### 3.2 The text alternative

The system has **three containers** — `web`, `api` and PostgreSQL — plus a Playwright test suite that runs outside them.

**The browser** talks to the `web` container over HTTPS. The `web` container holds five Next.js components — the auth screens, the employee shell, the manager shell, the HR shell and the shared UI — and it holds **no leave logic**: it never counts a working day and never projects a balance.

**The `web` container talks to the `api` container over HTTP** on `/api`. The credential is an HttpOnly cookie, so the browser attaches it automatically and the web part never holds it.

**The `api` container** has four layers. At the front, the **HTTP boundary** — the auth endpoints (sign-in and sign-out), the identity and access guards, the error handler, and the five route groups for leave types, employee requests, employee balances, manager decisions, HR records and letters. Behind the boundary sit the **orchestration services**, which own the three transactions. Behind them sit the **domain rules** — the working-day engine, the balance engine, the overlap engine, the request lifecycle and the letter rendering — drawn as a green box because they depend on nothing at all: no framework, no repository, no database, no network. Beside them, the **persistence layer** holds the six repositories and is the only thing that opens a database connection.

**The sign-out path.** The browser posts to the logout endpoint → the guard verifies the token → the auth component asks `AuthService` to emit the clearing cookie → the browser drops it. **This path touches no repository, no domain rule and no database at all**, and it adds no arrow to the dependency graph. A token copied out of the browser before the sign-out keeps working until its own expiry — the user's approved U-1 decision B.

**The in-process PDF renderer** sits inside the `api` container and is reached only by the letter endpoint. There is no external rendering service, so there is no fourth container.

**PostgreSQL** is reached by the `api` container alone, by SQL, over the Compose network.

**`e2e/` is not in the diagram as a container.** The Playwright suite drives the browser from outside, exactly as a user would.

### 3.3 The five points the diagram makes

| # | Point | Why it matters |
|---|-------|----------------|
| 1 | `web/` and `api/` are **separate containers** | D-P1-31 |
| 2 | `e2e/` is **not a container** — it drives the browser from outside | D-P1-01, D-P1-31 |
| 3 | The `api` container is the **only** thing that touches PostgreSQL | The web part has no database credentials to leak (SECURITY-07) |
| 4 | The `domain/` box has **no outgoing arrow** | It depends on nothing, so its rules are testable away from the database and the network (NFR-15) |
| 5 | The renderer is **inside** the `api` container | The user's Q7 answer — three containers, no fourth |
| 6 | The sign-out path reaches **no** persistence | The user's approved U-1 decision B — no session table, no denylist, no revocation store |

---

## 4. The ERD

### 4.1 The diagram

```mermaid
erDiagram
    USER ||--o{ LEAVE_REQUEST : "submits"
    USER ||--o{ LEAVE_REQUEST : "decides"
    USER ||--o{ LEAVE_BALANCE : "holds"
    USER ||--o{ USER : "reports to"
    LEAVE_TYPE ||--o{ LEAVE_REQUEST : "is requested as"
    LEAVE_TYPE ||--o{ LEAVE_BALANCE : "is counted as"
    LEAVE_TYPE ||--o{ LEAVE_TEMPLATE : "has templates"
    LEAVE_REQUEST ||--|{ LEAVE_REQUEST_YEAR_SPLIT : "is split into"
    LEAVE_BALANCE ||--o{ LEAVE_REQUEST_YEAR_SPLIT : "is drawn from"

    USER {
        uuid id PK
        string email UK "not null"
        string password_hash "not null"
        string full_name "not null"
        enum role "EMPLOYEE or MANAGER or HR_OFFICER"
        uuid manager_id FK "nullable: required for EMPLOYEE, optional for MANAGER, null for HR_OFFICER"
        boolean is_active "not null"
        timestamptz created_at "not null"
    }

    LEAVE_TYPE {
        uuid id PK
        string code UK "not null; exactly three rows"
        string name_en "not null"
        string name_bn "not null"
    }

    LEAVE_REQUEST {
        uuid id PK
        uuid employee_id FK "not null"
        uuid leave_type_id FK "not null"
        date start_date "not null"
        date end_date "not null; end_date >= start_date SRS §3.3"
        string reason "not null"
        integer working_days "not null; >= 0 SRS §3.3"
        enum status "PENDING or APPROVED or REJECTED or CANCELLED"
        uuid decided_by_id FK "nullable; null iff status is PENDING INV-7"
        timestamptz decided_at "nullable; null iff status is PENDING INV-7"
        string manager_comment "nullable; not null when REJECTED INV-6"
        timestamptz created_at "not null"
    }

    LEAVE_BALANCE {
        uuid id PK
        uuid employee_id FK "not null"
        uuid leave_type_id FK "not null"
        integer leave_year "not null; calendar year SRS §3.4"
        integer opening_days "not null; >= 0"
        integer used_days "not null; >= 0; default 0"
    }

    LEAVE_REQUEST_YEAR_SPLIT {
        uuid id PK
        uuid leave_request_id FK "not null"
        integer leave_year "not null; calendar year SRS §3.5"
        integer working_days "not null; >= 0"
        uuid balance_id FK "not null"
    }

    LEAVE_TEMPLATE {
        uuid id PK
        enum locale "en or bn"
        uuid leave_type_id FK "nullable; null means the generic template for this locale"
        string body "not null"
        boolean is_active "not null; default true"
    }
```

### 4.2 The text alternative

Six entities and eight relationships.

**`USER`** — the account. Its email is unique and not null. Its role is one of three: `EMPLOYEE`, `MANAGER` or `HR_OFFICER`. Its `manager_id` points at its line manager and is **nullable, but not arbitrarily so**: it is **required** for an employee, **optional** for a manager, and **null** for an HR officer. It may not point at the user itself.

**`LEAVE_TYPE`** — the three fixed leave types, each with an English and a Bangla name.

**`LEAVE_REQUEST`** — a leave request. It belongs to an employee and a leave type, and it carries a start date, an end date, a reason, the working-day count and a status. The end date is never before the start date and the working days are never negative. The decided-by and decided-at fields are null **if and only if** the status is `PENDING`. The manager comment is not null when the status is `REJECTED`. The decider is never the requester.

**`LEAVE_BALANCE`** — one row per employee, leave type and year, carrying the opening days and the used days. The remaining balance is their difference, and it is never negative.

**`LEAVE_REQUEST_YEAR_SPLIT`** — one row per calendar year a request touches, carrying that year's working days and the balance row it draws from. The split rows are unique per request and year, and their working days sum to the request's total.

**`LEAVE_TEMPLATE`** — the letter template, in `en` or `bn`, bound to a leave type. Its `leave_type_id` is nullable, and **null means the generic template for that locale**.

**The eight relationships.** A user submits leave requests and may decide them. A user holds leave balances. A user reports to a manager — the self-reference. A leave type is requested as, and is counted as, and has templates. A leave request is split into year-split rows. A balance is drawn from by a year-split row.

### 4.3 The constraints the diagram carries

| Entity | Constraint | Source |
|---------|-----------|--------|
| `USER` | `email` unique, not null | SRS §3.1 |
| `USER` | `role` is one of exactly three | D-P1-18, PRD §3 |
| `USER` | `manager_id` **required** for `EMPLOYEE`, **optional** for `MANAGER`, **null** for `HR_OFFICER` | SRS §3.1 |
| `USER` | `manager_id ≠ id` — the self-reference is prohibited | INV-5a |
| `LEAVE_TYPE` | `code` unique, not null; **exactly three rows** | SRS §3.2, SR-11 |
| `LEAVE_REQUEST` | `end_date ≥ start_date` | SRS §3.3 |
| `LEAVE_REQUEST` | `working_days ≥ 0` | SRS §3.3 |
| `LEAVE_REQUEST` | `status` is one of exactly four | SRS §3.3 |
| `LEAVE_REQUEST` | `decided_by_id` and `decided_at` are null **iff** `status = PENDING` | INV-7 |
| `LEAVE_REQUEST` | `manager_comment` not null when `status = REJECTED` | INV-6 |
| `LEAVE_REQUEST` | `decided_by_id ≠ employee_id` | INV-5 |
| `LEAVE_BALANCE` | unique on (`employee_id`, `leave_type_id`, `leave_year`) | SR-02 |
| `LEAVE_BALANCE` | `opening_days ≥ 0`; `used_days ≥ 0`, default 0; `opening_days − used_days ≥ 0` at every commit | INV-3 |
| `LEAVE_REQUEST_YEAR_SPLIT` | unique on (`leave_request_id`, `leave_year`) | SRS §3.5 |
| `LEAVE_REQUEST_YEAR_SPLIT` | the sum of the rows equals the request's `working_days` | INV-1 |
| `LEAVE_REQUEST_YEAR_SPLIT` | `leave_year` is a calendar year | SRS §3.4, SRS §3.5 |
| `LEAVE_TEMPLATE` | `locale` is one of `en` / `bn` | SRS §3.6 |
| `LEAVE_TEMPLATE` | `leave_type_id` nullable — null means the generic template for that locale | SRS §3.6 |
| `LEAVE_TEMPLATE` | unique on (`locale`, `leave_type_id`) | SRS §3.6 |
| `LEAVE_TEMPLATE` | `is_active` default true | SRS §3.6 |

### 4.4 The one constraint a diagram cannot carry — stated beside it

**The generic-template constraint.** A plain unique index over (`locale`, `leave_type_id`) treats `NULL` as distinct from every other value, so it would permit **several generic templates for the same locale**. SRS §3.6 says so in as many words and requires the rule as a **separate, explicit constraint**.

The ERD above shows the composite unique constraint on (`locale`, `leave_type_id`). The extra null-half constraint — *"at most one generic template per locale"* — is recorded **here**, beside the diagram, exactly as the SRS does.

**No entity, field or relationship is added that the SRS does not state.**

### 4.5 The seven entities that are explicitly not modelled

SRS §3.7 names them, and this ERD contains none of them: the **audit-log table**, the **holiday-calendar table**, the **half-day/hours table**, the **balance-ledger table**, the **attachment/document store**, the **notification/email table** and the **session/token table**.

**Two of those absences shape the design directly.**

| Absence | What it forces |
|---------|----------------|
| **The holiday calendar** | The working-day rule is the weekend rule only. There is no public-holiday lookup in `domain/working-days.ts` |
| **The session/token table** | There is no server-side session store and no revocation list. **This is the user's approved U-1 decision B**: the logout endpoint clears the browser's cookie and revokes nothing, so a captured JWT stays valid until its own expiry. The absence is now a stated consequence rather than an open question |

---

## 5. The Design In One Sequence

### 5.1 The three paths that matter

**The submission path.** The browser posts the preview → the service counts the days and splits the years in `domain/`, reads the balances, projects them → the browser renders. The browser posts the submission → the service counts and splits again (**the same functions**), reads the employee's other requests, asks `domain/` whether there is an overlap, reads the balances, asks `domain/` whether each year has enough, inserts the request and its split rows → **one transaction**, and **no balance row is touched**.

**The approval path.** The browser fetches the request → the service resolves the manager's team (one level deep), loads the request and its splits, reads the balances, and asks `domain/` for the current and projected figures → the browser renders. The browser posts the approval → the service checks pending, checks self-approval, **locks the balance rows**, reads the latest balance, checks sufficiency per year, re-checks the overlap, writes the decision and increments the used days → **one transaction**.

**The letter path.** The browser requests the letter → the service loads the request, checks access, defines the seven fields, resolves the template (the type's, or the generic one), substitutes, verifies no placeholder is left, renders the PDF in-process → the bytes go back → **nothing is stored**.

**The sign-out path.** The browser posts to the logout endpoint → the guard verifies the token → the service emits a clearing cookie that repeats the sign-in cookie's name, domain and path with a zero age → the browser drops the cookie → **204**, and **no row is written anywhere**. The token itself is untouched: it stays valid until its own expiry.

### 5.2 The three refusals and their codes

| Refusal | Where | Code |
|---------|-------|------|
| Insufficient balance | Submission **and** approval | **409** — the same code at both ends (D-P1-40, SR-04) |
| Overlap | Submission **and** approval | **409** (SR-07, INV-4) |
| Already decided | Approval, rejection, cancellation | **409** (SRS §2.3, SRS §2.4) |
| Self-approval | Approval, rejection | **409** (INV-5) |
| A missing comment on a rejection | Rejection | **422** — a missing required field, not a conflict (SR-10) |
| Another user's record | Every object-level read | **404** — never 403 (NFR-13, SR-14) |
| The wrong role for the route | The role guard | **403** |
| No credential, an expired token, an inactive account | Sign-in and every route | **401** |

---

## 6. The Ten Answers In Detail

The full analysis is in `aidlc-docs/inception/plans/application-design-plan.md` §9 and §14. This section records what each answer does to the design.

### 6.1 Q1 — the ownership check lives in **both** places

The **guard** answers 404 at the route boundary, so a caller who guesses an id is turned away before any business rule runs. The **service** re-checks immediately before the write, so the write itself is safe.

The guard's job is to keep a stranger away from the rules. The service's job is to make the change safe. They are the same rule at two moments, and the service's is the one that cannot be skipped.

### 6.2 Q2 — the team is one level deep

`IdentityService.resolveTeam` returns two sets: the **direct reports** (every user whose `manager_id` is this manager) and the **directly subordinate managers** (those direct reports whose role is `MANAGER`). The team view shows the requests of both groups.

**The subtree does not propagate.** A subordinate manager's own team is not traversed. The implementation is therefore a single query on `manager_id` — not a recursive traversal — and the subordinate managers' team is reached by *its* manager, not by this one.

This closes the specification gap flagged at Gate H Entry 67: SRS §3.1 and REL-1 define the hierarchy but never said whether the team view follows the subtree.

### 6.3 Q3 — the working-day rule is a pure module

`domain/working-days.ts` and `domain/year-split.ts` hold plain functions over `date` values. No NestJS DI, no repository, no framework types. This is what makes the NFR-15 unit tests possible at all.

### 6.4 Q4 — two workflows, one calculation

`preview()` and `submit()` are separate service methods. They call the **same** `domain/` functions. The preview takes no transaction and creates nothing; the submission runs inside T-1. There is no dry-run flag, because a flag would be one code path with two behaviours — and the answer is explicitly that they are separate workflows.

### 6.5 Q5 — the whole check-and-deduct is inside T-2

The order is fixed: **lock → read → validate → deduct**. The `for update` lock precedes the latest-balance read, so the read cannot return a value another transaction has already changed. There is no pre-check outside the transaction — that arrangement would leave exactly the window in which a stale balance passes a check and is then applied.

This is SRS §1.2's reason 1 for choosing PostgreSQL, and the design uses the property the SRS chose the database for.

### 6.6 Q6 — the balance figures are computed in the service layer

`BalanceEngine.project(splits, balances)` returns, per affected year, the current remaining balance and the balance projected after approval. The manager's decision view reads them from the service; it neither assembles them itself nor computes them in the browser.

### 6.7 Q7 — the renderer is in-process

The rendering library lives inside the `api` container. The letter endpoint returns the PDF bytes; nothing is stored (D-P1-15). There is no external renderer, no network hop, and **no fourth container** — D-P1-31's three-container shape is intact.

### 6.8 Q8 — a JWT in an HttpOnly cookie

The cookie is **HttpOnly**, **Secure**, **SameSite=Strict** and **Path=/api**, with a `Max-Age` equal to the token's own expiry.

**CSRF.** Because the browser attaches the cookie automatically, `SameSite=Strict` is the primary control: a cross-site request does not carry the cookie, so it is unauthenticated and answers 401. The CORS policy accepts only the web container's origin. **No CSRF token is added**, because it would need a new endpoint and a new rule, and neither is in the approved documents. **The consequence:** the API must not be configured with a permissive CORS origin and must not use `SameSite=None`.

**Expiry.** The token's own expiry is the session's end. The cookie expires at the same instant. **There is no refresh token** — the session table is explicitly not modelled (SRS §3.7), and a refresh token would be a new entity and a new rule. **An expired session means a new sign-in**, and the web part routes the 401 to the sign-in screen. D-P1-42 is unaffected: an already-issued token stays effective until its normal expiry.

**Logout — RESOLVED by the user's U-1 decision B (2026-12-15).**

The endpoint exists. SRS §2.2 was amended the same day to add it, and SRS §2.7's count moved from sixteen to seventeen. The contract is:

| | |
|---|---|
| **Endpoint** | `POST /api/auth/logout` |
| **Authentication** | Required — a valid token. **401** when none is presented |
| **Success** | **204**, no body |
| **Effect** | The browser's access-token cookie is cleared |
| **Reads / writes** | **None.** No repository call, no domain rule, no transaction |
| **Not modelled** | No session table, no token denylist, no refresh token, no server-side revocation |

**How the cookie is actually cleared.** The clearing `Set-Cookie` repeats the sign-in cookie's **name, domain and path** — the triple a browser uses to identify a cookie — and sets `Max-Age=0` with a past `Expires`:

```
Set-Cookie: <CookieName>=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT;
            Path=/api; HttpOnly; Secure; SameSite=Strict
```

If any of name, domain or path differed, the browser would treat it as a **second** cookie and leave the original in place — the cookie would appear to be cleared and would not be. `HttpOnly` does not prevent the clearing: it stops *script* from reading the cookie, but the browser's cookie store processes the `Set-Cookie` header regardless of the attribute. The attribute is repeated so that no client-side rule blocks the deletion.

**The residual risk, stated plainly and accepted:** until the JWT expires, a captured token stays valid. Clearing the cookie shortens the browser's hold on the credential; it does not shorten the credential's life for anyone who already has a copy. **A server-side revocation list would fix it** — but it would need a session or revocation table, which SRS §3.7 excludes and the user's decision declined.

**The trade-off the user's choice makes explicit.** HttpOnly removes token theft through script (XSS), which is the dominant risk for a browser-held token, while accepting that a stolen token stays usable until expiry. Adding the endpoint improves the ordinary path — the browser genuinely stops holding the credential — without pretending to close the captured-token case.

**The inactive-account contract is unchanged.** D-P1-41 and D-P1-42 stand exactly as approved: an inactive account blocks every *new* login; an already-issued token stays effective until its normal expiry; leave actions and read access continue as before; letters stay owner-only. The logout neither extends nor shortens that window.

### 6.9 Q9 — six repositories

One per SRS entity, each exposing only the accessors its module needs. The balance repository, for example, exposes *"read the balance for update"* and *"increment used_days"*, and not an arbitrary update.

### 6.10 Q10 — the rule is backend-only

`web/` calls `POST /api/leave-requests/preview` and renders what it returns. The browser never computes a working-day count. This is what makes "one rule wherever it is displayed" enforceable rather than aspirational.

---

## 7. The Design Completeness Check

### 7.1 All 17 endpoints are mapped

| # | Endpoint | Boundary | Service |
|---|----------|----------|---------|
| 1 | `POST /api/auth/login` | C-1 | `AuthService.signIn` |
| 2 | `POST /api/auth/logout` | C-1 | `AuthService.logout` |
| 3 | `GET /api/leave-types` | C-3 | `LeaveTypesService.list` |
| 4 | `GET /api/leave-requests` | C-4 | `EmployeeRequestsService.listOwn` |
| 5 | `GET /api/leave-requests/:id` | C-4 | `EmployeeRequestsService.getOwn` |
| 6 | `POST /api/leave-requests/preview` | C-4 | `EmployeeRequestsService.preview` |
| 7 | `POST /api/leave-requests` | C-4 | `EmployeeRequestsService.submit` |
| 8 | `POST /api/leave-requests/:id/cancel` | C-4 | `EmployeeRequestsService.cancel` |
| 9 | `GET /api/balances` | C-5 | `EmployeeBalancesService.listOwn` |
| 10 | `GET /api/manager/leave-requests` | C-6 | `ManagerService.listTeam` |
| 11 | `GET /api/manager/leave-requests/:id` | C-6 | `ManagerService.getTeamRequest` |
| 12 | `POST /api/manager/leave-requests/:id/approve` | C-6 | `ManagerService.approve` |
| 13 | `POST /api/manager/leave-requests/:id/reject` | C-6 | `ManagerService.reject` |
| 14 | `GET /api/hr/leave-requests` | C-7 | `HrService.listAllRequests` |
| 15 | `GET /api/hr/balances` | C-7 | `HrService.listAllBalances` |
| 16 | `GET /api/hr/leave-requests/:id` | C-7 | `HrService.getAnyRequest` |
| 17 | `GET /api/leave-requests/:id/letter` | C-8 | `LettersService.getLetter` |

**One endpoint, one boundary component, one service method. No eighteenth endpoint.**

The seventeenth is `POST /api/auth/logout`, added by the user's approved U-1 decision B and recorded in the amended SRS §2.2.

### 7.2 All 6 entities are in the ERD

`USER`, `LEAVE_TYPE`, `LEAVE_REQUEST`, `LEAVE_BALANCE`, `LEAVE_REQUEST_YEAR_SPLIT`, `LEAVE_TEMPLATE`. **Six, and no more** (SRS §3.7).

### 7.3 All 20 rules and 11 invariants are owned

The full table is in `components.md` §7 and `services.md` §8. Every SR-01…SR-20 and every invariant row — INV-1…INV-10, with INV-5a — names its owning component.

### 7.4 The three roles

`EMPLOYEE`, `MANAGER`, `HR_OFFICER` — and no fourth anywhere in the design.

### 7.5 The dependency model is acyclic

Every dependency path visits the layers in the order `boundary/service → domain → (nothing)` or `boundary/service → persistence → (database)`. No path returns to a component already visited. The graph is a DAG. (`component-dependency.md` §3.2.)

### 7.6 The stack is unchanged

PostgreSQL, NestJS, Next.js, Playwright, Docker Compose. **No substitution.** No MongoDB, no MySQL, no SQLite, no external rendering service, no external identity provider, no notification service, no cloud region.

### 7.7 The approved documents are unchanged — with one authorised exception

Eight of the nine approved requirement and story documents are byte-unchanged. **The SRS was amended**, in exactly the scope the user's U-1 decision B authorised.

| Document | State |
|----------|-------|
| `requirements.md`, `brd.md`, `prd.md` | **Byte-unchanged** |
| `personas.md`, `epics.md`, `stories.md`, `qa-checkpoints.md` | **Byte-unchanged** |
| `srs.md` | **Amended — the endpoint scope only.** See §7.8 |

### 7.8 The SRS amendment, in full

| Where | What changed | Why it was necessary |
|-------|--------------|---------------------|
| **§2.2 Authentication** | Added the `POST /api/auth/logout` row — authenticated, **204**, **401** when no valid credential is presented — plus two notes: *logout clears the browser's credential, it does not revoke the token* and *logout does not change the inactive-account contract* | The endpoint inventory is where the SRS fixes its API surface; a new endpoint has to appear there or the SRS contradicts the design |
| **§2.7** | The count moved from **16** to **17**, and the Authentication line from one endpoint to two | The count is a stated figure, not a formatting detail — leaving it at sixteen would make the SRS self-contradictory |
| **§10** | A new Item 10 recording the resolution, and the intro sentence updated to mention it | The Open Items list is where the SRS records the questions it has not yet answered; U-1 was one of them, and it is now answered |

**What was deliberately not changed.** SRS §2.6 (the list of endpoints that do not exist — logout was never on it), §3.7 (the session/token table stays **not modelled**), §3.1, §5, §8, §9, §11, and every unrelated requirement, rule, invariant and entity. No rule was added, none was rewritten, no entity was added, and no field changed.

**Two approved documents are affected but were left unmodified.** `qa-checkpoints.md` §5 and `stories.md` §10 carry endpoint-coverage tables that still say sixteen. They are Gate F documents, and the user's instruction was *"Do not silently modify unrelated SRS content or any other approved document."* They are therefore **reported as affected, not amended** — amending them is the user's call.

---

## 8. What The Next Stage Inherits

### 8.1 The constraints Functional Design must honour

| # | Constraint |
|---|-----------|
| 1 | The domain rules stay pure — the branching inside each rule is designed here, but the rules themselves keep their shape |
| 2 | The three transaction boundaries are the only places a transaction may open |
| 3 | The status-code map is fixed — a new condition maps to an existing code, or the map needs the user's approval |
| 4 | No endpoint is added beyond the seventeen the SRS now fixes; the payload schemas are Functional Design's job |
| 5 | The `web/` part holds no leave logic |

### 8.2 The constraints Construction must honour

The twelve constraints in `component-dependency.md` §11 — no cross-module repository import, no framework import under `domain/`, no database credential in `web/`, the `api` container the only database client, the PostgreSQL port never published to `0.0.0.0/0`, the closed CORS origin and `SameSite=Strict`, the `domain/` unit tests running with no database and no network, no `e2e/` import of `api/` internals, no fourth container, the three transactions as the only transaction boundaries, the clearing cookie's name/domain/path matching the sign-in cookie with a zero age, and no session table or denylist introduced for the logout.

### 8.3 The open item — resolved

**U-1 — server-side logout: RESOLVED.** The user chose **option (b)** on 2026-12-15: add a seventeenth endpoint, `POST /api/auth/logout`, which clears the browser's HttpOnly cookie and **revokes nothing**. The SRS §2.2 and §2.7 amendments are recorded in §7.8. **No open item remains** from this stage.

**One matter is left for the user's call, not for this stage.** `qa-checkpoints.md` §5 and `stories.md` §10 carry endpoint-coverage tables that still say sixteen. They are Gate F documents; the user's instruction forbade silently modifying any other approved document, so they were left untouched and reported. Whether to amend them is a separate decision.

### 8.4 What this stage deliberately left undecided

| Not decided | Why it is not this stage's to decide |
|-------------|-------------------------------------|
| The payload schemas | SRS §2 fixes the API surface, not the payloads — Functional Design's work |
| The screen designs | PRD §8 fixes the direction; Construction's work |
| The unit decomposition | Units Generation, the next stage |
| The sign-out control's placement in the `web/` shell | W-1 is the auth screens; the exact control is Functional Design's |
| Whether the Gate F endpoint-coverage tables are amended | An approved-document question, and therefore the user's |

---

**End of `application-design.md`.**
