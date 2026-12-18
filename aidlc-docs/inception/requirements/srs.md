# SRS — Software Requirements Specification
## Project 1: Leave Management (Acme Textiles)

**BMAD agent: Architect**
**Stage:** Inception — Requirements Analysis (Gate D)
**Date:** 2026-12-13
**Status:** **APPROVED at Gate D, 2026-12-13** — revised after a change request, and after the blocking hierarchy defect was corrected; Open Item 7 resolved by D-P1-39

---

## 1. Database Selection And Rationale

### 1.1 The Choice

**PostgreSQL**, reached through the Node.js ORM layer of the NestJS API in `api/`, running as a container in the Docker Compose topology.

| Aspect | Decision | Source |
|--------|----------|--------|
| Database engine | **PostgreSQL** | D-P1-01; mentor Build line 2 |
| ORM / access layer | The NestJS data layer in `api/` | D-P1-01 |
| Deployment topology | Docker Compose — `api`, `web` and the database in **separate containers** | D-P1-31 |
| Schema management | **Migrations**, with **invented seed data** loaded so the app can be tried at once | NFR-03; mentor Build line 3 |
| Connection posture | The `api` container reaches the database over the Compose network **by service name**. The database port is published to the host only if the local demo needs it — **never** open to `0.0.0.0/0` | SECURITY-07; D-P1-31 |

### 1.2 Why PostgreSQL

The mentor's instruction is *"Use any database your stack supports well, and write why in the SRS."* The reason is not a preference — it follows from five properties this system's data actually has.

**1. The balance is a transactional invariant, not a computed total.** A balance "never goes below zero" (FR-03). That is a constraint that must hold across concurrent approvals — two managers approving against the same balance at the same moment. PostgreSQL gives row-level locking and serialisable transactions, so the check-and-deduct can be one atomic operation. A balance held as a mutable column on an employee row, with the invariant enforced inside the transaction that updates it, makes the rule structural rather than hopeful.

**2. Dates are the domain, not metadata.** Working-day counting across Friday–Saturday weekends (NFR-11), year-end splitting across two calendar years (D-P1-02), and Dhaka-time judgements (NFR-12) are all date arithmetic. PostgreSQL's `date`, `timestamp with time zone` and rich interval/date functions make the leave-year arithmetic expressible as a query rather than hand-rolled integer maths. The alternative of storing leave periods as free text and parsing them in application code would put the "You decide" rule's most delicate calculation outside any transaction.

**3. The request record carries its own decision history.** FR-11 requires the record to retain status, decider identity, decision timestamp and comment — with **no separate audit table** (D-P1-24). That is a deliberate choice to keep one row authoritative rather than two. It is safe in PostgreSQL because the same row can carry both the request fields and the decision fields with a single constraint surface, and the retention rule ("never deleted through the application") is enforced by **not granting the application any delete path**, rather than by a soft-delete flag that could be forgotten.

**4. The data is relational and the constraints are foreign.** Employees belong to exactly one line manager (BR-17); a request belongs to an employee and a leave type; a balance belongs to an employee, a leave type and a leave year — a **composite key**. These are foreign keys and composite uniqueness constraints, which PostgreSQL enforces natively. A document store would push every one of those into application code, and the mentor's rule that *"every route checked on the server"* would then depend on every future builder remembering each one.

**5. Paged, filterable lists.** FR-12 and mentor Build line 8 require paged, sortable or filterable lists — `GET /leave-requests?page=2&status=pending`. PostgreSQL's indexed `LIMIT`/`OFFSET` with `ORDER BY` and `WHERE` is the direct implementation.

### 1.3 What Was Considered And Rejected

| Option | Why not |
|--------|---------|
| **MySQL** | Fully capable of everything above, and a legitimate choice. PostgreSQL is preferred here for its stronger transactional isolation defaults and its richer date/time and constraint support, both of which bear directly on the balance invariant and the year-end arithmetic. The choice is close, not obvious — it is recorded here so the reasoning is auditable rather than asserted. |
| **SQLite** | Rejected. Its single-writer model and file-based concurrency would make the "two managers approving against one balance" case genuinely racy, and the Compose topology would gain no separate database container. It is the wrong fit for a system whose central rule is a transactional invariant. |
| **MongoDB / a document store** | Rejected. Composite keys, foreign keys and cross-row transactional invariants are the shape of this data, not its exception. Moving them into application code would push server-side enforcement from the database into every endpoint. |
| **An in-memory store** | Rejected. The mentor requires migrations, seed data, and a database the app can be tried against after the first start. |

### 1.4 Database Specification Points

| Aspect | Specification | Source |
|--------|--------------|--------|
| Times stored | **UTC** — every timestamp column stores UTC | NFR-08; mentor Build line 9 |
| Times displayed | **Dhaka time (UTC+6)** — the company's time zone | NFR-12; mentor Every-HR line 2 |
| Leave year | The **calendar year**, 1 January – 31 December, maintained as a separate balance per employee, leave type and year | BR-2; D-P1-10 |
| Deletion | **No application path deletes a request record.** Rejected and cancelled requests are retained | FR-11; D-P1-08, D-P1-24 |
| Delete on users / leave types | **None.** Accounts and leave types are seed-loaded and are not managed at runtime | D-P1-19, D-P1-20, D-P1-12 |
| Passwords | Stored **only as secure hashes, never in plain text**, minimum length 8. Initial passwords come from **local environment configuration** and are never committed or exposed in the README | D-P1-19; SECURITY-12 |
| Encryption in transit | Connections **must use TLS** | SECURITY-01 |
| Backups | Best-effort practice, within a single-database Compose topology. **No RTO or RPO target is defined** and no guaranteed recovery objective is set | D-P1-26; D-P1-04 |

---

## 2. API Surface

### 2.1 General

| Aspect | Specification | Source |
|--------|--------------|--------|
| Style | **REST**, JSON over HTTP | NFR-01; question paper |
| Base path | `/api` | NFR-01 |
| Authentication | **Email address + password**. The role is taken **exclusively from the account record**; there is **no role choice at sign-in** and no user may select or change a role there | FR-07; D-P1-18; SECURITY-08 |
| Role enforcement | **Every route is checked on the server.** Each role is allowed only its own actions. **Deny by default** | NFR-06; SECURITY-06, SECURITY-08 |
| Object-level checks | A record belonging to another user, or to another team, answers **404** — never 403 — so the system does not confirm that the record exists | NFR-13; BR-14 |
| Validation | **Every input validated on the server** | NFR-07; SECURITY-05 |
| Error format | **422** naming the bad fields; **401**, **403**, **404**, **409**. **Never a crash or a stack trace.** A global error handler fails closed and releases resources | NFR-07; SECURITY-09, SECURITY-15 |
| Lists | **Paged, sortable, filterable** | FR-12; mentor Build line 8 |
| Times | Returned in **UTC**; rendered in **Dhaka time (UTC+6)** on the client | NFR-08, NFR-12 |
| Logs | Structured — timestamp, correlation ID, level, message. **Never** passwords, tokens or personal data | NFR-09; SECURITY-03 |
| OpenAPI | The API's OpenAPI file is committed, named `openapi` / `swagger` / `api-docs` (`.yaml`, `.yml` or `.json`), **at most four folders deep**, and **matches every endpoint below** | NFR-01; mentor Build line 1 |
| Rate limiting | Applied to the sign-in endpoint | SECURITY-11 |

### 2.2 Authentication

| Method | Path | Access | Success | Errors |
|--------|------|--------|---------|--------|
| `POST` | `/api/auth/login` | Public | **200** — access token + the authenticated user's identity and role | **401** on bad credentials; **401** on an inactive account (`is_active = false` — D-P1-41); **422** on a malformed body |
| `POST` | `/api/auth/logout` | Authenticated | **204** — the access-token cookie is cleared from the browser | **401** when no valid credential is presented |

The response carries the user's role **read from the account record**. There is **no endpoint that sets or changes a role** (D-P1-18).

> **Logout clears the browser's credential; it does not revoke the token.** `POST /api/auth/logout` is a **cookie-clearing** operation. It instructs the browser to discard the access-token cookie — the same cookie, with the same name, `Path` and attributes, set to an expired value with a zero `Max-Age` — and it persists **nothing**. There is **no server-side revocation**: no session table, no token denylist, no refresh-token mechanism and no new persistence of any kind (SRS §3.7). **A JWT that was captured before the logout remains valid until its normal expiry**; the logout ends the *browser's* hold on the credential, not the token's validity. Logout is therefore **idempotent** and **always answers `204` when the caller presents a valid credential** — clearing a cookie that is already absent is not an error. A caller with **no** valid credential answers **`401`**, because the route is authenticated like every other route (NFR-06, deny by default).

> **Logout does not change the inactive-account contract.** D-P1-42 is unchanged: a token issued before deactivation stays effective until its **normal expiry**, and deactivation is **not** a revocation switch. Logging out is a separate, voluntary action by the caller, and it has the same residual property — the token itself is not invalidated server-side.

> **An inactive account cannot sign in.** When `User.is_active = false`, **every new login attempt is blocked** and answers **`401`** (D-P1-41). The block is **complete and unconditional**: no credential pair signs in, and the endpoint issues **no token**. The response is the same **401** as for bad credentials, so the endpoint does not confirm whether the account exists. The check reads the account's `is_active` flag on the server; there is **no role choice, no override and no route that sets or changes `is_active`** — the flag comes from the seed data, and no role has an account-management permission (D-P1-19, FR-08). **Only new sign-ins are blocked.** A token that was issued **before** the account became inactive **stays effective until its normal expiry** (D-P1-42) — see §3.1 for the full inactive-account contract.

### 2.3 Employee endpoints

| Method | Path | Access | Purpose | Success | Errors |
|--------|------|--------|---------|---------|--------|
| `GET` | `/api/leave-types` | Authenticated | List the three fixed leave types | **200** | **401** |
| `GET` | `/api/leave-requests` | Authenticated | **The employee's own** requests, paged and filterable by status | **200** | **401** |
| `POST` | `/api/leave-requests` | Employee | Submit a request — `leave_type_id`, `start_date`, `end_date`, `reason` | **201** | **401**; **422** naming the bad field (e.g. no `end_date`); **409** on overlap (FR-04); **409** on insufficient balance (FR-03, SR-04 — D-P1-40) |
| `GET` | `/api/leave-requests/:id` | Employee, own record | One request with its working days, balance impact and decision history | **200** | **401**; **404** for another employee's record |
| `POST` | `/api/leave-requests/preview` | Employee | The **working days** and the **balance left** for a proposed date range — **before any request exists**. Takes `leave_type_id`, `start_date`, `end_date`; the reason is not needed to compute the figures | **200** | **401**; **422** naming the bad field |
| `POST` | `/api/leave-requests/:id/cancel` | Employee, own request | Cancel **while Pending** | **200** | **401**; **404** for another employee's record; **409** once a decision exists (FR-05) |
| `GET` | `/api/balances` | Employee | The employee's own balances, per leave type per leave year | **200** | **401** |
| `GET` | `/api/leave-requests/:id/letter` | Employee, **owner only** | The approval letter as a **downloadable PDF** | **200** (PDF) | **401**; **404** if the request is not approved, if it is another employee's, or if the caller is the HR officer |

The letter endpoint is the only route that returns a non-JSON body.

> **The submission-side over-balance refusal answers `409`.** A request whose working days exceed the employee's remaining balance for that leave type and leave year is **refused** at submission and answers **409 Conflict** (FR-03; SR-04; **D-P1-40**). The refusal is a **read of the balance, not a movement of it** — nothing is reserved and `used_days` is unchanged, because a balance moves only on approval (SR-03, P-2). The same code is returned for the two other refusals this endpoint can make: **409 on overlap** (FR-04; SR-07) and **409 on insufficient balance** (FR-03; SR-04). The code is the same in each case because each is a refusal of the request against the employee's own current state — it is **not** a validation error, which is **422** and names the bad field. **This code was decided by the user (D-P1-40), not inferred from the approval endpoint's 409**; the approval-side 409 (SR-04 at approval) was already specified independently and is unchanged.

> **The preview endpoint is not request-scoped.** `POST /api/leave-requests/preview` takes the proposed dates directly and **creates nothing**. It is the endpoint behind UX-01 — the working days and the balance left appear as soon as both dates are picked, which is necessarily **before** any `LeaveRequest` exists and therefore before it has an id. A `:id` in that path would have no value to bind to at the moment the preview is shown. The same figures are returned by the submission endpoint (§2.3) and by the manager's decision view (§2.4), so the count is computed by one rule wherever it is displayed (SR-01).

### 2.4 Manager endpoints

| Method | Path | Access | Purpose | Success | Errors |
|--------|------|--------|---------|---------|--------|
| `GET` | `/api/manager/leave-requests` | Manager | **Pending requests first**, for **their own team** only. Paged and filterable by status | **200** | **401**; **403** for a non-manager role |
| `GET` | `/api/manager/leave-requests/:id` | Manager, **own team** | The request detail with working days, current balance and projected balance. **The leave reason is visible only here**, not in the list | **200** | **401**; **404** for another team's request |
| `POST` | `/api/manager/leave-requests/:id/approve` | Manager, **own team**, **never own** | Approve, with an **optional** comment | **200** | **401**; **403** for a non-manager role; **404** for another team's request; **409** if the request is not pending, if the approver is the requester, or if the balance is insufficient (FR-03) |
| `POST` | `/api/manager/leave-requests/:id/reject` | Manager, **own team**, **never own** | Reject, with a **required** comment | **200** | **401**; **403** for a non-manager role; **404** for another team's request; **409** if the request is not pending or the approver is the requester; **422** when the comment is missing |

**There is no endpoint for the manager's own request.** A manager submits through the employee endpoints; their own request is decided by **their line manager**, and the server refuses the self-approval, so it does not depend on the UI hiding the button (BR-9). The **single top manager** has no line manager above them; by **D-P1-39** the demo seed contains **no leave request from the top manager**, so no request is ever awaiting a decider above them.

### 2.5 HR officer endpoints

| Method | Path | Access | Purpose | Success | Errors |
|--------|------|--------|---------|---------|--------|
| `GET` | `/api/hr/leave-requests` | HR officer | **Every** employee's request records, paged and filterable by status, employee and leave type | **200** | **401**; **403** for any other role |
| `GET` | `/api/hr/leave-requests/:id` | HR officer | One employee's request record with its decision history | **200** | **401**; **403** for any other role |
| `GET` | `/api/hr/balances` | HR officer | **Every** employee's balances, per leave type per leave year | **200** | **401**; **403** for any other role |

**There is no write endpoint for the HR officer.** No create, approve, reject, cancel or modify route is exposed to that role. This is enforced at the server's authorisation layer, so "observer" is not merely a hidden UI (D-P1-11; SECURITY-08).

**The HR officer has no letter endpoint.** Their read access to request records **does not extend** to employees' approval letters. A request for a letter as the HR officer answers **404**, exactly as it would for any other employee's record (D-P1-15; BR-16).

### 2.6 Endpoints That Do Not Exist

Named explicitly, because their absence is a decision:

| Not exposed | Why |
|-------------|-----|
| Any account-creation or password-reset route | Accounts exist **only** through the seed process. **No role has an account-creation permission** (D-P1-19) |
| Any route that sets, changes or grants a role | The role comes from the account record only (D-P1-18) |
| Any route that manages team assignments | Assignments are fixed in the seed data (D-P1-20) |
| Any route that creates, renames or modifies a leave type | The three types are fixed at runtime (D-P1-06, D-P1-12) |
| Any route that deletes a request | Records are never deleted through the application (D-P1-08, D-P1-24) |
| Any route that writes an audit-log entry | The request record **is** the decision history; there is no separate audit store (D-P1-24) |
| Any route that returns another user's letter | Only the owner may access a letter (D-P1-15) |
| Any route exposing a performance, availability or report function | Not in scope (§9 of the PRD) |

### 2.7 Endpoint Count And Coverage

| Group | Endpoints |
|-------|-----------|
| Authentication | 2 |
| Employee | 8 |
| Manager | 4 |
| HR officer | 3 |
| **Total** | **17** |

Each endpoint requires **one API test with good input and one with bad input**, checking **both the status code and the body** (NFR-15; mentor Test rule 3).

---

## 3. Logical Entities And Fields

Specification level. This states **what each entity holds** and **what constrains it**; it does not draw the ERD, and it does not specify the module, controller or service structure — both belong to Application Design (D-P1-37).

### 3.1 User

The account record. Holds the sign-in identity and the role.

| Field | Type | Constraints | Notes |
|-------|------|------------|-------|
| `id` | identifier | Primary key | — |
| `email` | string | **Unique, not null** | The sign-in identifier |
| `password_hash` | string | **Not null**; **never** stored in plain text; minimum length 8 at creation | Initial passwords come from local environment configuration and are never committed (D-P1-19) |
| `full_name` | string | **Not null** | **Bangla and English**; renders correctly in both scripts (NFR-14) |
| `role` | enum | **Not null.** One of `EMPLOYEE`, `MANAGER`, `HR_OFFICER` | **Read from the account record only.** There is no role choice at sign-in and no route that changes it (D-P1-18) |
| `manager_id` | identifier | **Nullable.** **Required** when `role = EMPLOYEE`; **optional** when `role = MANAGER` — null only for the single **top manager** of the hierarchy; **must be null** when `role = HR_OFFICER` | Each employee belongs to exactly one line manager (D-P1-20) — see the constraint note below |
| `is_active` | boolean | **Default true** | **A false value blocks every new login attempt** (D-P1-41). It **does not** revoke an already-issued token, and it **grants and removes no permission** — see the constraint note below |
| `created_at` | timestamp | **Not null**, stored in UTC | NFR-08 |

**Constraints.** Exactly **three** role values exist. The `role` field is **not writable through any API route**.

**`is_active` — what a false value does, and what it does not.** A `false` value on `is_active` carries **one** effect: it **blocks every new login attempt**, and `POST /api/auth/login` answers **401** (§2.2; **D-P1-41**). **No route writes it** — it comes from the seed data, and no role has an account-management permission (D-P1-19; FR-08).

Everything else is **unchanged by deactivation** (**D-P1-42**). `is_active` is **not** a permission and it is **not** a revocation switch:

| What deactivation does **not** change | Specification |
|------------------------------------------|---------------|
| **A token issued before deactivation stays effective** until its **normal expiry**. It is not revoked early, and the server issues no new token — the user simply cannot sign in again | §2.2; **D-P1-42** |
| **Leave-related actions continue** while that token remains valid: applying for leave, approving or rejecting **where the user's existing role already permits it**, cancelling their own request, and downloading **their own** letter. **No new role and no new permission is granted or implied by the decision** | SR-08; SR-09; §2.3; §2.4; SR-19; **D-P1-42** |
| **Read access continues** to the user's own records and to any record their role already authorizes, while the token remains valid. The rules are unchanged: each user sees only their own records, a manager only their team's, and anyone else's returns **404** (SR-14) | SR-14; **D-P1-42** |
| **Visibility is unchanged.** An inactive user remains visible exactly as before — in the manager's pending list, in a request's decider information, and in search results | **D-P1-42** |
| **Active Managers and HR keep their existing access** to an inactive user's **historical requests and balances**, according to the permissions they already hold — a manager to their own team's records, the HR officer to all employees' requests and balances (SR-16) | SR-14; SR-16; **D-P1-42** |

**Letters stay owner-only.** The approval letter remains accessible **only** to the employee who owns the request (SR-19; §2.3). Deactivation **widens no boundary**: the HR officer's read-only access **does not extend to employees' letters** (SR-16; FR-06), and a manager cannot access an employee's letter either. This follows from the permissions already specified, and **no rule was changed to reach it**.

**Deactivation is not a sanction.** It changes what a **new** sign-in may do, and nothing else. A user whose account is inactive is **not** granted a role they did not hold, **not** denied a route their role already allowed, and **not** removed from the team's visibility.

**Who has a line manager.** A `MANAGER` is also an employee. A manager applies for leave like anyone else, and their request is decided by **their own** line manager — the server refuses the self-approval (SR-09, INV-5). So `manager_id` is **required** for every `EMPLOYEE`, and every `MANAGER` **may** carry one: where it is set, it points at a user whose role is `MANAGER`. An `HR_OFFICER` is a read-only observer over records and balances (SR-16) and takes no leave of their own through this system, so `manager_id` is **null** for that role.

**The hierarchy is finite.** `manager_id` forms a **tree**, not a flat list, and every tree has one root. The seed therefore establishes **exactly one top manager**, whose `manager_id` is **null**. Every other `EMPLOYEE` and every other `MANAGER` has exactly one manager, and a `MANAGER` may supervise many `EMPLOYEE` and `MANAGER` accounts. The top manager is the single point at which the hierarchy stops; there is no second level above it, and no role exists between a manager and the top manager. **The assignment is fixed** — no route creates, changes or reassigns it (D-P1-20). The top manager's own leave request is **not** decided by this section: by **D-P1-39** the demo seed contains **no leave request from the top manager**, and the top manager's right to apply for leave is unchanged.

**Self-reference is prohibited.** `manager_id` may never point at the user holding the row. This is the storage-level counterpart of the rule that a manager can never decide their own request: the request-time rule (SR-09) and the data-level rule agree, so the hierarchy cannot be seeded into a state where a manager supervises themselves.

### 3.2 LeaveType

| Field | Type | Constraints | Notes |
|-------|------|------------|-------|
| `id` | identifier | Primary key | — |
| `code` | string | **Unique, not null** | — |
| `name_en` | string | **Not null** | e.g. *Annual Leave* |
| `name_bn` | string | **Not null** | Bangla name (NFR-14) |

**Constraints.** Exactly **three** rows: Annual Leave, Sick Leave, Casual Leave. Seed-loaded. **Not** addable, renameable or modifiable at runtime by **any** role. A fourth type requires explicit approval (D-P1-06, D-P1-12; BR-11).

### 3.3 LeaveRequest

The central record. Carries both the request and its decision history — there is **no separate audit table** (D-P1-24).

| Field | Type | Constraints | Notes |
|-------|------|------------|-------|
| `id` | identifier | Primary key | — |
| `employee_id` | identifier | **Not null** → User | The requester. The object's owner, for access checks |
| `leave_type_id` | identifier | **Not null** → LeaveType | — |
| `start_date` | date | **Not null** | — |
| `end_date` | date | **Not null**; **must be on or after** `start_date` | Otherwise **422**, naming `end_date` |
| `reason` | text | **Not null** | Visible to the requester and the HR officer. **Not** shown in the manager's pending list — only in the details view (D-P1-22) |
| `working_days` | integer | **Not null**; **≥ 0** | The computed working-day count, excluding Friday and Saturday (NFR-11) |
| `status` | enum | **Not null.** One of `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED` | Exactly four statuses (D-P1-08). Always the current and final state |
| `decided_by_id` | identifier | **Nullable** → User. **Not null** once `status` is `APPROVED` or `REJECTED` | The manager who decided. **The manager's own request may not be decided by them** — the server refuses it |
| `decided_at` | timestamp | **Nullable**; **not null** once decided | Stored in UTC (NFR-08) |
| `manager_comment` | text | **Nullable** | **Required when `status = REJECTED`**; optional when approved. **Never included in the approval letter** (D-P1-16) |
| `created_at` | timestamp | **Not null**, stored in UTC | — |

**Constraints.** The record is **never deleted through the application** (D-P1-08, D-P1-24). A cancelled or rejected request is retained with its final status. Two requests of the **same employee** may not overlap — the constraint is checked **at submission** and again at approval (FR-04).

### 3.4 LeaveBalance

The balance per employee, per leave type, per leave year. Composite key.

| Field | Type | Constraints | Notes |
|-------|------|------------|-------|
| `id` | identifier | Primary key | — |
| `employee_id` | identifier | **Not null** → User | — |
| `leave_type_id` | identifier | **Not null** → LeaveType | — |
| `leave_year` | integer | **Not null**; **1…9999** | The calendar year (D-P1-10) |
| `opening_days` | integer | **Not null**; **≥ 0** | Seed-loaded. **Annual 10, Sick 10, Casual 5** — **illustrative demo values, not confirmed Acme Textiles HR policy** (D-P1-07) |
| `used_days` | integer | **Not null**; **default 0**; **≥ 0** | Moves **only on approval** (D-P1-09) |

**Constraints.** **Unique on (`employee_id`, `leave_type_id`, `leave_year`)**. The **remaining balance is `opening_days − used_days`** and **may never be below zero**. The decrement happens **inside the approval transaction**, so a concurrent approval cannot drive it negative. No balance is reserved at submission, so a rejection or cancellation releases nothing.

**The opening balance is written once by the seed.** At the start of each calendar year each employee's balance for each leave type starts from the fixed opening value — there is **no carry-forward** (D-P1-21; BR-6). Previous years' approved requests **remain stored as historical records**; rejected, cancelled and pending requests are retained too.

### 3.5 LeaveRequestYearSplit

The per-calendar-year portions of a request. A single table because the year split is a property of the request, and it lets the balance deduction for each year be exact.

| Field | Type | Constraints | Notes |
|-------|------|------------|-------|
| `id` | identifier | Primary key | — |
| `leave_request_id` | identifier | **Not null** → LeaveRequest | — |
| `leave_year` | integer | **Not null** | The calendar year this portion falls in |
| `working_days` | integer | **Not null**; **≥ 0** | Working days in this portion |
| `balance_id` | identifier | **Not null** → LeaveBalance | The balance this portion is deducted from |

**Constraints.** **Unique on (`leave_request_id`, `leave_year`)`.** The sum of `working_days` across a request's split rows **equals** the request's `working_days`. A request that does not cross the year end has exactly one split row.

### 3.6 LeaveTemplate

The letter template. Held separately so the *shape* of the letter is one artefact and the *rendering* is another — which is what makes "no unresolved placeholder" a testable property of one place.

| Field | Type | Constraints | Notes |
|-------|------|------------|-------|
| `id` | identifier | Primary key | — |
| `locale` | enum | **Not null**. One of `en`, `bn` | The language chosen by the employee at generation time (D-P1-14) |
| `leave_type_id` | identifier | **Nullable** → LeaveType | When set, the template is the leave-type-specific one; when **null**, the generic template for that locale |
| `body` | text | **Not null** | The template text. Contains **placeholders** for the seven fields — the placeholders are the *source*, and the render substitutes every one of them |
| `is_active` | boolean | **Not null**, default true | — |

**Constraints.** The template holds exactly the **seven** letter fields — employee name, leave type, start date, end date, total working days, approval status, approval date — identical in both locales. **No letterhead, address or signature line** (D-P1-14).

**Uniqueness.** The pair **`(locale`, `leave_type_id`)** is unique, where a **null** `leave_type_id` means the generic template for that locale. This lets a **generic** template and a **leave-type-specific** template coexist for the same language, while preventing a duplicate of either kind.

| `locale` | `leave_type_id` | What it is | Allowed |
|---------|-----------------|------------|---------|
| `en` | `null` | The generic English template | ✅ |
| `en` | *Annual Leave* | The English template used when the request's leave type is Annual Leave | ✅ |
| `en` | *Sick Leave* | The English template used for Sick Leave | ✅ |
| `en` | *Sick Leave* *(again)* | A second English Sick Leave template | ❌ **duplicate — refused** |
| `en` | `null` *(again)* | A second generic English template | ❌ **duplicate — refused** |

**The null half is stated separately on purpose.** A plain unique index over `(locale, leave_type_id)` treats `NULL` as distinct from every other value, so it would permit **several** generic templates for the same locale. The "at most one generic template per locale" rule is therefore an explicit, separate constraint on the `null` case — not something the composite unique index gives for free. Without it, two generic English templates could both be seeded and the render would have no defined way to choose between them.

**Template selection.** The render picks the **leave-type-specific** template for the request's locale when one exists, and falls back to the **generic** template for that locale when it does not. The chosen template is **active** (`is_active = true`). This is a resolution rule for picking between existing rows — it introduces no new template content and no new letter policy (D-P1-14).

### 3.7 Entities Not Specified

| Not modelled | Why |
|--------------|-----|
| An audit-log table | The request record **is** the decision history (D-P1-24) |
| A holiday-calendar table | Holiday calendar is **out of scope** (PRD §9.1) |
| A half-day or hours table | Half days are **out of scope** (PRD §9.1) |
| A balance-ledger or transaction table | The balance is `opening_days − used_days` on the balance row, with the request's split rows carrying the per-year detail. A separate ledger would duplicate the record of truth |
| An attachment or document store | No PDF copy is stored at approval time; the letter is generated on demand (D-P1-15) |
| A notification or email table | Email is **out of scope** (PRD §9.1) |
| A session or token table | Session handling is an implementation concern of the API, constrained by SECURITY-12, not a business entity |

---

## 4. Spec-Level Relationships

Stated as relationships with their constraints. The **ERD diagram** — a Mermaid `erDiagram` — belongs in `aidlc-docs/inception/application-design/` and is **not** drawn here (D-P1-37; mentor Plan before code line 4).

| # | From | Relationship | To | Constraint |
|---|------|--------------|-----|-----------|
| **REL-1** | User | *manages* | User | A `MANAGER` user manages **one or more** `EMPLOYEE` users and may also manage **other `MANAGER` users** — a manager may be supervised by their own line manager. Every `EMPLOYEE` has **exactly one** manager, and every `MANAGER` **except the single top manager** has **exactly one** manager; the top manager has **none** (`manager_id` is null). An `HR_OFFICER` has **none**. The hierarchy forms a **finite tree** rooted at that one top manager, and self-reference is prohibited. Fixed in the seed data — **no runtime assignment** (D-P1-20) |
| **REL-2** | User | *submits* | LeaveRequest | One employee may submit **many** requests. Each request has exactly **one** owner (D-P1-08) |
| **REL-3** | LeaveType | *classifies* | LeaveRequest | Each request has exactly **one** leave type. A type may classify many requests (D-P1-06) |
| **REL-4** | User | *decides* | LeaveRequest | **Zero or one** decider per request. The decider is set **only** on transition to `APPROVED` or `REJECTED`, and **may never be the requester** (BR-9) |
| **REL-5** | User | *holds* | LeaveBalance | One employee holds **one balance row per leave type per leave year** (D-P1-07, D-P1-10) |
| **REL-6** | LeaveRequest | *is split into* | LeaveRequestYearSplit | **One or more** split rows per request. Exactly one when the request does not cross the year end; one per touched calendar year when it does (D-P1-02) |
| **REL-7** | LeaveRequestYearSplit | *deducts from* | LeaveBalance | Each split row deducts from exactly **one** balance — the balance of the request's employee, leave type and that split's year (D-P1-02) |
| **REL-8** | LeaveBalance | *is keyed by* | LeaveType | Exactly one leave type per balance row (D-P1-06) |
| **REL-9** | LeaveTemplate | *renders* | LeaveRequest | A template is selected by **locale**, preferring the **leave-type-specific** template for the request's leave type and falling back to the **generic** template for that locale. It is rendered **from** an approved request. The template holds no request data (D-P1-14, D-P1-15) |
| **REL-10** | LeaveRequest | *has* | LeaveRequestYearSplit | The split rows are **owned** by the request and are removed only with it — which never happens through the application |

### 4.1 Relationship-Level Invariants

These are the cross-entity rules that a diagram alone would not carry. Each is stated once, here, so the implementation has one place to check them.

| # | Invariant | Source |
|---|-----------|--------|
| **INV-1** | The sum of a request's split rows' `working_days` **equals** the request's `working_days` | D-P1-02; PBT-03 |
| **INV-2** | Every request's employee has a balance row for **each** leave type and **each** calendar year the request touches | D-P1-02, D-P1-07 |
| **INV-3** | A balance's remaining value (`opening_days − used_days`) **is never below zero**, at any point, including under concurrent approvals | FR-03; BR-4; PBT-03 |
| **INV-4** | Two requests of the **same employee** never overlap — including a request starting on the last day of another | FR-04; BR-7 |
| **INV-5** | A request's `decided_by_id` is **never** equal to its `employee_id` | BR-9 |
| **INV-5a** | A user's `manager_id` is **never** equal to their own `id` — no user manages themselves | BR-9; D-P1-20 |
| **INV-6** | A request with `status = REJECTED` always has a non-null `manager_comment` | D-P1-16 |
| **INV-7** | A request's `status` is `PENDING` **iff** both `decided_by_id` and `decided_at` are null; otherwise both are set | D-P1-08, D-P1-24 |
| **INV-8** | `used_days` changes **only** on the transition to `APPROVED`, and changes by exactly the sum of that request's split rows | D-P1-09 |
| **INV-9** | No leave request is ever deleted through the application; a rejected or cancelled request remains, with its final status | D-P1-08, D-P1-24 |
| **INV-10** | The rendered letter contains **no unresolved placeholder**, and its seven fields are drawn **only** from the retained approved request | D-P1-14, D-P1-15; PBT-02 |

---

## 5. Business Rules — Executable Form

The same twenty rules the BRD states as business rules, expressed so they can be checked by a test. Each cites its BRD rule and its source.

> **Identifier note.** These rules are numbered **`SR-01`…`SR-20`** — *specification rule* — to keep them distinct from the PRD's **risks**, which are numbered `R-1`…`R-10`. The two are different things in different documents, and a reader moving between them should not have to check the zero-padding to tell them apart. The **BRD** rules they correspond to are `BR-1`…`BR-20`, cited in each row's source column.

| # | Rule | Check | Source |
|---|------|-------|--------|
| **SR-01** | Friday and Saturday are the weekend; only working days count toward a balance | Working-day count over any range equals the count of days excluding Friday and Saturday | BR-1; NFR-11; mentor Every-HR line 1 |
| **SR-02** | The leave year is the calendar year; a separate balance exists per employee, leave type and calendar year | A balance row's `leave_year` is the calendar year; the three key columns are unique together | BR-2; D-P1-10 |
| **SR-03** | A balance changes **only** when a request is approved; nothing is reserved at submission, so nothing is released on rejection or cancellation | `used_days` is unchanged by submission, rejection and cancellation; it changes only on approval | BR-3; D-P1-09 |
| **SR-04** | A balance never goes below zero; a request exceeding the available balance is refused | Remaining balance ≥ 0 after every operation; an over-balance request is refused at submission **and** at approval — **409** at both ends (D-P1-40) | BR-4; FR-03; D-P1-40 |
| **SR-05** | A year-crossing request is split per leave year; each year is deducted from its own balance; **every** year must independently have sufficient days; if any one is short, the **whole** request is refused — no partial approval | Approval fails when any year's portion exceeds that year's balance, and no balance changes | BR-5; D-P1-02 |
| **SR-06** | No carry-forward; each year starts from the fixed opening value — Annual 10, Sick 10, Casual 5 — **illustrative demo values, not confirmed policy** | A new year's balance row starts at the opening value; a prior year's balance is unchanged and remains as history | BR-6; D-P1-07, D-P1-21 |
| **SR-07** | Two requests from the same person never overlap | A submission or approval overlapping any of the same employee's other requests is refused, **including** one starting on the last day of another | BR-7; FR-04 |
| **SR-08** | Only the employee may cancel their own request, and only while it is `PENDING` | Cancel on a non-pending request → 409; cancel another employee's request → 404; a cancelled request is retained with status `CANCELLED` | BR-8; FR-05; D-P1-08 |
| **SR-09** | A manager may decide only their own team's requests, and never their own | Decision on another team's request → 404; self-decision → 409; non-manager role → 403 | BR-9; FR-02 |
| **SR-10** | A rejection requires a comment; an approval may carry one. The comment is stored on the request and is **not** in the letter | Reject without a comment → 422; the comment is visible to the employee and HR per their access; the letter contains no comment | BR-10; D-P1-16 |
| **SR-11** | Exactly three leave types — Annual, Sick, Casual — fixed at runtime | Exactly three rows; no route creates, renames or modifies one | BR-11; D-P1-06, D-P1-12 |
| **SR-12** | Requests are retained after submission and after any decision, and are never deleted through the application | A rejected and a cancelled request are still retrievable by their owner | BR-12; D-P1-08, D-P1-24 |
| **SR-13** | The request record carries the decision history — status, decider, timestamp, comment. No separate audit table | The fields are on the request; no audit entity exists | BR-13; D-P1-24 |
| **SR-14** | Each user sees only their own records; a manager only their team's; anyone else's returns 404 | Another employee's record → 404; another team's record → 404; **not** 403 | BR-14; NFR-13 |
| **SR-15** | The role comes from the account record only; no role choice at sign-in | The login response's role equals the stored role; no route sets a role | BR-15; D-P1-18 |
| **SR-16** | The HR officer is read-only over all employees' request records and balances, and that access does not extend to employees' letters | An HR officer may read records and balances; **no** write route is exposed to the role; a letter request as HR → 404 | BR-16; D-P1-11, D-P1-15 |
| **SR-17** | Each employee belongs to exactly one line manager, assigned in the seed data and fixed. A **manager is also an employee** and may be supervised by their own line manager; an `HR_OFFICER` has no line manager. The hierarchy is **finite**, rooted at a single top manager whose `manager_id` is null | Every `EMPLOYEE` has exactly one manager; every `MANAGER` except the single top manager has exactly one manager, and the top manager has none; no user manages themselves; an `HR_OFFICER`'s `manager_id` is null; no route changes an assignment | BR-17; D-P1-20 |
| **SR-18** | The letter contains exactly seven fields, identical in both languages, with no unresolved placeholder ever appearing | The rendered letter contains the seven fields and no `{{...}}`; the `en` and `bn` renderings carry the same seven | BR-18; D-P1-14 |
| **SR-19** | The letter is generated on demand from the retained approved request; no PDF copy is stored at approval time; only the owner may access it | No stored PDF exists for a request; the letter is rendered per request; another user → 404 | BR-19; D-P1-15 |
| **SR-20** | Names, letters and searches work in Bangla as well as English, from saving to printing | A Bangla name round-trips through save and print; a Bangla search finds the record | BR-20; NFR-14 |

### 5.1 Rules That Are Deliberately Not Specified

Stated so their absence is a decision and not an omission.

| Not specified | Why |
|---------------|-----|
| A holiday calendar, public holidays or working-day exceptions beyond Friday–Saturday | Out of scope (PRD §9.1) |
| Half days, hours, or fractional leave | Out of scope (PRD §9.1) |
| Leave accrual, carried-over leave, or a balance that builds over time | Out of scope (PRD §9.1); no carry-forward (SR-06) |
| Minimum or maximum request duration; limits on the number of pending requests | D-P1-13 |
| A performance SLA, response-time target, throughput target or concurrent-user limit | D-P1-23 |
| An availability guarantee, RTO or RPO | D-P1-26 |
| A retention period, or any time-based deletion of records | D-P1-24; SR-12, SR-13 |
| Leave types beyond the three fixed ones | D-P1-06, D-P1-12 |
| Any rule about attendance, payroll, shift rostering or overtime | Out of scope (PRD §9.1) |

---

## 6. Year-End Leave Calculation — The Choice And Its Reason

The question paper's **"You decide"** item asks:

> *"What happens to a request that crosses the year end. For example: 28 Dec to 3 Jan is split across both years, or refused. Write the choice and the reason in your SRS."*

### 6.1 The Choice

**A request that crosses the year end is split across the calendar years it touches. Each portion is deducted from its own year's balance. Every year the request touches must independently have sufficient days. If any one year is short, the whole request is refused — there is no partial approval.**

*D-P1-02*, as decided by the user with this reason: *"This allows one continuous leave request while preserving accurate annual leave balances."*

### 6.2 Worked Example

The brief's own example — **28 December to 3 January** — with the factory's weekend (Friday and Saturday) applied, in a **specific calendar year** so the arithmetic is checkable.

**The year matters.** The number of working days in each portion depends on which days of the week 28 December and 31 December fall on, because Friday and Saturday are excluded. The **total** is always 5 — the span contains 7 calendar days, and exactly one Friday and one Saturday always fall inside a 28 Dec → 3 Jan window. The **split** between the two years is what varies.

**Worked in 2028** — 28 December 2028 is a **Thursday**:

| Date | Day | Working day? |
|------|-----|---------------|
| 28 December 2028 | Thursday | ✅ yes |
| 29 December 2028 | Friday | ❌ **weekend** |
| 30 December 2028 | Saturday | ❌ **weekend** |
| 31 December 2028 | Sunday | ✅ yes |
| 1 January 2029 | Monday | ✅ yes |
| 2 January 2029 | Tuesday | ✅ yes |
| 3 January 2029 | Wednesday | ✅ yes |

Assume the employee holds **10** Annual Leave days in each of the two leave years.

| Portion | Dates | Working days | Deducted from |
|---------|-------|--------------|---------------|
| **Leave year 2028** | 28 December → 31 December | **2** — the 28th and the 31st; the 29th and 30th are the weekend | the **2028** Annual Leave balance |
| **Leave year 2029** | 1 January → 3 January | **3** — the 1st, 2nd and 3rd | the **2029** Annual Leave balance |

**Total working days: 5.**

**Case A — both years have sufficient balance.** 2028: 10 available, 2 needed → **8 remaining**. 2029: 10 available, 3 needed → **7 remaining**. **Approved.**

**Case B — the second year is short.** 2028: 10 available, 2 needed → fine. 2029: **1** available, 3 needed → short. **The whole request is refused. No balance changes in either year.** There is **no partial approval** — the employee is not granted the December portion alone, because the employee would in fact be away for the whole span.

**Why a specific year is given.** A worked example that says only "28 December to 3 January" is not checkable, because the answer changes with the weekday of 28 December. The same request in a different year gives a different split:

| Year of 28 December | 28 Dec falls on | Days in the first leave year | Days in the second | Total |
|----------------------|------------------|------------------------------|--------------------|-------|
| **2028** | Thursday | **2** | **3** | 5 |
| 2027 | Tuesday | 3 | 2 | 5 |
| 2026 | Monday | 4 | 1 | 5 |
| 2030 | Saturday | 3 | 2 | 5 |

The **rule** is unaffected — the split follows the calendar, whichever year it is — but any implementation, test or demonstration of this rule must **fix the year**, so the expected figures are unambiguous.

### 6.3 Why Split Rather Than Refuse Outright

Refusing every year-crossing request would mean an employee could never take continuous leave over New Year, and would push people to split one absence into two requests — which then have to be defended against the overlap rule (SR-07) to describe the same absence. Splitting honours the reality: **one continuous absence**, one request, one decision.

### 6.4 Why All-Or-Nothing Rather Than Partial Approval

Partial approval would leave the employee's actual absence unrepresented. The request would be granted for one year and refused for the other, while the employee is away for the whole span — and the balance record would then contradict the factory's shift cover. The all-or-nothing rule keeps **the balance record and the employee's time off consistent**. Refusing the whole request when any one year is short costs the employee a request; granting it partially costs the business a false record.

### 6.5 The Rule As Implemented

| Aspect | Specification |
|--------|--------------|
| Split rows | One `LeaveRequestYearSplit` row per calendar year the request touches (REL-6) |
| Year determination | The calendar year of each date within the request's range, in **Dhaka time** (NFR-12) |
| Working days per year | The working-day count of that year's portion, excluding Friday and Saturday (SR-01) |
| Validation | **Every** touched year's balance must independently cover that year's portion (SR-05) |
| Failure | Any year short → the whole request is refused; **no** balance changes (SR-05) |
| Deduction | On approval only, each portion deducted from its own year's balance, inside the approval transaction (SR-03, INV-3, INV-8) |
| Totals | The sum of the portions equals the request's `working_days` (INV-1) |
| No carry-forward | A prior year's balance is unaffected by the new year and remains as history (SR-06) |

**Carried into the SRS, as the question paper requires.** This section is the "write the choice and the reason in your SRS" obligation, discharged.

---

## 7. Non-Functional Specification Summary

The binding NFRs, in their specification form. The full list is in `requirements.md` §6.

### 7.1 Delivery And Structure

| Aspect | Specification | Source |
|--------|--------------|--------|
| Stack | Node.js (NestJS) in `api/`, React (Next.js) in `web/`, Playwright in `e2e/`, PostgreSQL, Docker Compose | D-P1-01 |
| Start command | **`docker compose up`** — the Dockerfile and compose file must build | NFR-04; mentor Build line 4 |
| Schema | **Migrations**, with **invented seed data** so the app can be tried at once | NFR-03 |
| OpenAPI | Committed, named `openapi`/`swagger`/`api-docs`, **≤ 4 folders deep**, matching every endpoint in §2 | NFR-01 |
| Environment | **`.env.example` committed with every setting.** `.env`, a password, a key or a token are **never** committed — old commits are scanned too | NFR-05 |
| Gitignore | The starter's `.gitignore` is kept and covers `.env` and every AI tool folder. A `.dockerignore` sits **beside each Dockerfile**, covering `.git` and `.env` | NFR-10 |
| CI/CD | GitHub Actions — install → lint → tests → build, plus the Playwright `e2e/` suite. **Validation only:** no production deployment, no deployment credentials, no production infrastructure | D-P1-28, D-P1-30 |
| Commits | Small and in steps; each message starts with `feat`, `fix`, `refactor`, `docs`, `test` or `chore` | NFR-28 |
| AI tool folders | **Never committed** — no AI tool folder, its skills or its settings; no other learner's repo or documents copied | NFR-21; mentor Code and Git line 5 |

### 7.2 Quality And Testing

| Aspect | Specification | Source |
|--------|--------------|--------|
| Test coverage of rules | Every acceptance criterion and edge case has **at least one test, named after it** | NFR-15 |
| Unit tests | One per business rule in §5, **away from the database and the network** | NFR-15; mentor Test rule 2 |
| API tests | Each endpoint **once with good input, once with bad**, checking **status code and body** | NFR-15; mentor Test rule 3 |
| UI tests | The main flows in a **real browser**, in **their own folder**, listed as a part in `SUBMISSION.md`, with config that starts the app they test | NFR-15; mentor Test rule 4 |
| Regression suite | The QA checkpoints become the suite; **one command** runs every test, before each push. Every bug fixed gets a test that would have caught it | NFR-16 |
| Coverage thresholds | **API 80%, web 65%** — mentor-mandated | NFR-17; D-P1-23 |
| Fresh clone | `make install` and `make test` if a root Makefile has a test target, otherwise the stack's own command in each part's folder | NFR-18 |
| Linter | **No linter rule switched off to hide a warning.** Every test passes and the linter reports no errors before hand-in | NFR-17, NFR-20 |
| Code plainness | Short functions; one shared piece instead of copies; no dead code or debug lines; comments only for *why*. **Complexity ≤ 15** per function; **under 5%** duplication | NFR-19 |
| Dependencies | Packages with **no known high or critical security holes**; the **lock file committed** | NFR-22 |
| Ownership | Every line read and understood before it is committed. **No AI tool as co-author** | NFR-29 |

### 7.3 Extension Baselines

All three extensions are enabled (D-P1-03, D-P1-04, D-P1-05). Their full tables are in `aidlc-docs/aidlc-state.md`. How they bear on this specification:

| Baseline | Mode | Bearing on the SRS |
|----------|------|-------------------|
| **Security Baseline** (SECURITY-01…15) | **14 applicable, 1 N/A** (SECURITY-02 — no load balancer, API gateway or CDN) | Enforced across §1 (TLS, network posture, hashed passwords), §2 (deny-by-default, object-level 404, validation, no stack traces, rate limiting on sign-in), §3 (unique keys, not-null constraints) and §5 (SR-14, SR-15, SR-16) |
| **Resiliency Baseline** (RESILIENCY-01…15) | **Directional design-time guidance** per D-P1-04 condition (a) — it steers the design and does **not** certify production readiness or set availability, RTO or RPO targets | Recorded at design level: structured logging with correlation IDs (SECURITY-03), fail-closed error handling (SECURITY-15), a documented manual rollback procedure, a lightweight incident response/COE process, and a limited set of local resiliency test scenarios. **RESILIENCY-08 is N/A** — there is no cloud region (D-P1-32) |
| **Property-Based Testing** (PBT-01…10) | **Full enforcement**, all ten applicable | The properties this specification must satisfy are named in §4.1: the balance invariant (PBT-03), the letter's round-trip rendering including Bangla text (PBT-02), the year-split summing to the total and being stable across repeated computation (PBT-01, PBT-04), and the working-day count staying in range. **PBT-10 holds**: PBT **complements** the example-based tests; every acceptance criterion still gets a named example test, and a PBT-discovered failure is added as a permanent example-based regression test |

### 7.4 Explicitly Not Specified

| Aspect | Position | Source |
|--------|----------|--------|
| Performance | **No target.** No response-time, page-load, throughput or concurrent-user target; no unsupported SLA | D-P1-23 |
| Availability, RTO, RPO | **None.** Best-effort recovery, single PostgreSQL via Compose, no HA, multi-region or automated failover | D-P1-26 |
| Production readiness | **Not claimed.** Completion is an acceptance state, not an operational state | D-P1-25 |
| Change management | **Exempt — N/A.** No CAB, no change gate; the rationale is documented | D-P1-27 |
| Architecture | **Not specified here.** The component/service structure, module boundaries and the ERD diagram belong to Application Design | D-P1-37 |

---

## 8. Requirement Traceability

### 8.1 Functional And UX Requirements → Specification

| Requirement | API endpoints | Entities | Rules |
|-------------|---------------|---------|-------|
| **FR-01** Apply with a working-day preview | `POST /api/leave-requests`, `POST /api/leave-requests/preview` | LeaveRequest, LeaveRequestYearSplit | SR-01 |
| **FR-02** Manager approves or rejects, own team only | `GET /api/manager/leave-requests`, `GET /api/manager/leave-requests/:id`, `POST /api/manager/leave-requests/:id/approve`, `POST /api/manager/leave-requests/:id/reject` | LeaveRequest | SR-09, SR-10, SR-14, INV-5, INV-6, INV-7 |
| **FR-03** Balance per type per year, changes only on approval, never below zero | `GET /api/balances`, `GET /api/manager/leave-requests/:id`, `POST /api/manager/leave-requests/:id/approve` | LeaveBalance, LeaveRequestYearSplit | SR-03, SR-04, INV-2, INV-3, INV-8 |
| **FR-04** No overlapping requests | `POST /api/leave-requests`, `POST /api/manager/leave-requests/:id/approve` | LeaveRequest | SR-07, INV-4 |
| **FR-05** Cancel own request while pending | `POST /api/leave-requests/:id/cancel` | LeaveRequest | SR-08, INV-7, INV-9 |
| **FR-06** Approved request → downloadable letter | `GET /api/leave-requests/:id/letter` | LeaveTemplate, LeaveRequest | SR-18, SR-19, SR-20, INV-10 |
| **FR-07** Sign-in, role determined server-side | `POST /api/auth/login` | User | SR-15, INV-5 |
| **FR-08** Seeded accounts, fixed team assignments | *(no endpoint — seed data)* | User | SR-17, REL-1, D-P1-39 |
| **FR-09** The leave type list is fixed | `GET /api/leave-types` *(read only)* | LeaveType | SR-11 |
| **FR-10** Leave year, year-end crossing, no carry-forward | `POST /api/leave-requests`, `POST /api/leave-requests/preview`, `POST /api/manager/leave-requests/:id/approve` | LeaveBalance, LeaveRequestYearSplit | SR-02, SR-05, SR-06, §6, INV-1, INV-2 |
| **FR-11** Request limits and retention | `GET /api/leave-requests`, `POST /api/leave-requests/:id/cancel` | LeaveRequest | SR-08, SR-12, SR-13, INV-7, INV-9 |
| **FR-12** Paged, filterable lists | `GET /api/leave-requests`, `GET /api/manager/leave-requests`, `GET /api/hr/leave-requests`, `GET /api/balances`, `GET /api/hr/balances` | all list-bearing entities | — |
| **UX-01** Working days and balance left as soon as both dates are picked | `POST /api/leave-requests/preview` | — | SR-01, SR-04 |
| **UX-02** Error beside the field, plain words, form keeps what was typed | all mutating endpoints — **422** naming the bad field | — | SR-01 (§5, §7.2) |
| **UX-03** Pending first, decide in one step, comment box right there | `GET /api/manager/leave-requests`, `POST /api/manager/leave-requests/:id/{approve,reject}` | — | SR-10, INV-6 |
| **UX-04** Empty lists say what to do; phone and keyboard work | *(client behaviour; list responses carry the data to render empty states)* | — | SR-20, NFR-14 |

### 8.2 The Brief's Six Requirements → Specification

| Brief | Requirement | Specification |
|-------|-------------|---------------|
| **01** Apply with type, start, end, reason; working days before sending | FR-01 | §2.3 apply + preview endpoints; §3.3 LeaveRequest; SR-01 |
| **02** Manager approves/rejects own team only, never own, adds comment | FR-02 | §2.4 manager endpoints; SR-09, SR-10, INV-5 |
| **03** Balance per type per year; changes only on approval; never below zero | FR-03 | §1.4; §3.4 LeaveBalance; SR-03, SR-04, INV-3 |
| **04** Two requests never overlap | FR-04 | §2.3 and §2.4; SR-07, INV-4 |
| **05** Cancel own request while pending, not after | FR-05 | §2.3 cancel endpoint; SR-08 |
| **06** Approved request → letter from a template, downloadable | FR-06 | §2.3 letter endpoint; §3.6 LeaveTemplate; SR-18, SR-19, INV-10 |

### 8.3 The Four Incidents → Specification

| Incident | Failure | Specification that prevents it | Rule |
|----------|---------|--------------------------------|------|
| **I-1** Weekend counted as leave | A balance lost three days instead of one | §3.3 `working_days`; §2.3 preview endpoint; §5 SR-01 | SR-01 |
| **I-2** Overlapping requests approved | One absence claimed twice | §4 INV-4; §2.3 and §2.4 overlap rejection (409) | SR-07 |
| **I-3** Four days approved with three left | The balance went negative | §3.4 `used_days`; §4 INV-3; §5 SR-04 | SR-03, SR-04 |
| **I-4** Letter said "Dear {{name}}" | An official-looking document was wrong | §3.6 LeaveTemplate; §3.3 the request as the single source; §4 INV-10 | SR-18, SR-19, INV-10 |

### 8.4 The "You Decide" Item → Specification

| Item | Specification |
|------|---------------|
| Year-end crossing | **§6** — the choice, the reason, the worked example, and the rules as implemented. **D-P1-02** |

### 8.5 PRD Capability Groups → Specification

| Capability | Where specified | Entities | Rules |
|------------|-----------------|----------|-------|
| **E-01** Leave Types And Balances | §1, §3.2, §3.4, §3.5, §5, §6 | LeaveType, LeaveBalance, LeaveRequestYearSplit | SR-01…SR-06, SR-11 |
| **E-02** Applying For Leave | §2.3 apply + preview, §3.3 | LeaveRequest | SR-01, SR-04 |
| **E-03** Requests And Request Records | §2.3 list/detail/cancel, §3.3, §4 | LeaveRequest | SR-07, SR-08, SR-12, SR-13 |
| **E-04** Manager Decision | §2.4, §3.3, §5 | LeaveRequest | SR-09, SR-10, SR-04, SR-07 |
| **E-05** Approval Letters | §2.3 letter endpoint, §3.6, §3.7 | LeaveTemplate | SR-18, SR-19, SR-20 |
| **E-06** Access, Accounts And The Demo Dataset | §1, §2.1, §2.2, §2.5, §2.6, §3.1 | User | SR-14, SR-15, SR-16, SR-17 |

### 8.6 Decisions → Specification

| Decision | Where it lands |
|----------|----------------|
| D-P1-01 | §1.1, §7.1 |
| D-P1-02 | **§6** — the year-end choice and its reason; SR-05, INV-1, INV-2 |
| D-P1-06, D-P1-12 | §3.2, §5 SR-11, §3.7 |
| D-P1-07 | §3.4 `opening_days`, §5 SR-06, §8.3 |
| D-P1-08 | §3.3 `status`, §5 SR-08, SR-12, INV-7, INV-9 |
| D-P1-09 | §3.4 `used_days`, §5 SR-03, INV-8 |
| D-P1-10 | §1.4, §3.4 `leave_year`, §5 SR-02 |
| D-P1-11 | §2.5, §3.1, §5 SR-16 |
| D-P1-13 | §5.1 — no duration or pending-request limits |
| D-P1-14 | §3.6, §5 SR-18, INV-10 |
| D-P1-15 | §2.3, §2.5, §3.7, §5 SR-19 |
| D-P1-16 | §3.3 `manager_comment`, §5 SR-10, INV-6 |
| D-P1-18 | §2.1, §2.2, §3.1 `role`, §5 SR-15 |
| D-P1-19 | §1.4, §2.6, §3.1 `password_hash` |
| D-P1-20 | §2.6, §3.1 `manager_id`, §4 REL-1, §5 SR-17 |
| D-P1-21 | §3.4, §5 SR-06 |
| D-P1-23 | §7.4 — no performance target |
| D-P1-24 | §3.3, §3.7, §4 REL-10, §5 SR-12, SR-13, INV-9 |
| D-P1-25 | §7.4 — completion is an acceptance state |
| D-P1-26 | §1.4, §7.4 — no RTO/RPO |
| D-P1-27 | §7.4 — change management exempt |
| D-P1-28, D-P1-30 | §7.1 — CI/CD, validation only |
| D-P1-31 | §1.1 — Compose topology |
| D-P1-32 | §7.3 — RESILIENCY-08 N/A |
| D-P1-33, D-P1-34 | §7.3 — incident/COE process and resiliency scenarios |
| D-P1-35 | Recorded in `aidlc-state.md` only — no process documents here |
| D-P1-37 | §3, §4, §7.4 — the Application Design boundary |
| D-P1-38 | This document sits behind **Gate D**, its own separate approval |
| D-P1-39 | §3.1 `manager_id` and the hierarchy note, §2.4's manager-own-request note, §10 Open Item 7 — the finite hierarchy rooted at one top manager, and the demo seed containing no leave request from that top manager (a seed-data choice only) |
| D-P1-40 | §2.3 submit endpoint errors, §5 SR-04 — the submission-side over-balance refusal answers **409** (FR-03, SR-04) |
| D-P1-41 | §2.2 login endpoint errors, §3.1 `is_active` — an inactive account is blocked from every new login attempt and answers **401** |
| D-P1-42 | §2.2 login endpoint note, §3.1 `is_active` — an already-issued token stays effective until normal expiry; leave-related actions and read access continue; visibility is unchanged; active Managers and HR keep their existing access to historical requests and balances; **letters stay owner-only** |

### 8.7 The Mentor's Build Rules → Specification

| Mentor rule | Where specified |
|--------------|-----------------|
| Build 1 — REST API with a committed OpenAPI file, ≤ 4 folders deep | §2.1, §7.1 |
| Build 2 — database, **and write why in the SRS** | **§1** |
| Build 3 — migrations and invented seed data | §1.1, §7.1 |
| Build 4 — one command to start | §7.1 |
| Build 5 — `.env.example` committed; no secrets, old commits scanned too | §1.4, §7.1 |
| Build 6 — hashed passwords, each role only its own actions, every route checked | §2.1, §3.1, §5 SR-15, SR-16 |
| Build 7 — every input checked; 422/401/403/404/409; never a crash or a stack trace | §2.1, §7.3 |
| Build 8 — paged lists, sortable or filterable | §2.1, §3 |
| Build 9 — times in UTC, shown in the company's time zone | §1.4, §2.1 |
| Build 10 — logs never hold passwords, tokens or personal data | §2.1, §7.3 |
| Build 11 — `.gitignore` kept; `.dockerignore` beside each Dockerfile | §7.1 |
| Every-HR 1 — Friday and Saturday are the weekend | §5 SR-01, §6.5 |
| Every-HR 2 — Dhaka time (UTC+6) | §1.4, §6.5 |
| Every-HR 3 — own records; manager their team; anyone else's → 404 | §2.1, §5 SR-14 |
| Every-HR 4 — Bangla and English, saving to printing | §3.1, §3.2, §5 SR-20 |
| Plan 2 — database, and **the "You decide" choice and its reason, in the SRS** | **§1, §6** |
| Plan 4 — the architecture diagram and the ERD go in Application Design, **not** here | §4's preamble, §7.4 |

---

## 9. What This Document Does Not Do

| Not done here | Why | Where it goes |
|--------------|-----|---------------|
| The **ERD diagram** — a Mermaid `erDiagram` of the tables | D-P1-37 keeps diagrams in Application Design | **Application Design** — Gate H |
| The **architecture diagram** — web page, API, database | The mentor's Plan before code line 4 places it in `aidlc-docs/inception/application-design/` | **Application Design** — Gate H |
| **Component, module or service architecture** — NestJS modules, controllers, services and their dependencies | D-P1-37 excludes it explicitly | **Application Design** — Gate H |
| **Personas** | | **Personas** — User Stories stage, Gate F |
| **Epics** | | **Epics** — User Stories stage, Gate F |
| **User stories** with Given / When / Then acceptance criteria | | **User Stories** — User Stories stage, Gate F |
| **QA checkpoints** | Each acceptance criterion becomes a QA checkpoint | **QA Checkpoints** — User Stories stage, Gate F |
| **Screen designs and wireframes** | | **User Stories / Application Design** — Gates F and H |
| **Endpoint implementations, request/response payloads, controllers, services** | This document specifies the API *surface* — the endpoints, their access, their status codes and their constraints. The code that serves them is Construction | **Construction** — after Gates A–H |
| **Migrations, seed scripts, Dockerfiles, the compose file, CI workflows** | | **Construction** — after Gates A–H |
| **Any code, dependency install, migration run, commit, push or publish** | Blocked until the documentation and Application Design approvals are complete | — |

---

## 10. Open Items Carried Forward

Items 1–6 are tracked elsewhere or are later-stage deliverables. Items 7 and 8 are **resolved by D-P1-39 and D-P1-40** and are recorded here for traceability. Item 9 is **resolved by D-P1-41 and D-P1-42** — the sign-in block was decided first, then the remaining inactive-account behaviour; the full record is kept below. Item 10 is **resolved by the user on 2026-12-15** at Gate H — the logout endpoint was added as the seventeenth endpoint, and the full record is kept below.

| # | Item | Status |
|---|------|--------|
| 1 | Public GitHub repository | **Open.** Requires the learner's account. Blocks hand-in, not Gate D. No repository, commit, push or publish without explicit approval |
| 2 | `.aidlc/` vs `_bmad/` in `.gitignore` | **Open.** Must be decided before the first commit, so it sits ahead of Construction rather than behind a gate |
| 3 | Excel counterparts (`srs.xlsx` and the rest) | The mentor requires `.md` **and** Excel in `aidlc-docs/`. Produced with the document set at the point the checker reads them |
| 4 | Architecture diagram and ERD | **Gate H** — Application Design. Deliberately excluded here (D-P1-37) |
| 5 | Personas, epics, user stories, QA checkpoints | **Gates E and F** — User Stories stage. Not authorised |
| 6 | The architect's own reasoning notes, RFCs or decision records | The mentor's Code and Git line 8 says to write **no documents beyond the ones the paper lists** — no extra NOTES.md, SUMMARY.md or CHANGES.md. This SRS is the only architecture-bearing document in this stage |
| 7 | **How the top manager's own leave request is decided** | **Resolved — D-P1-39 (2026-12-13).** The hierarchy in §3.1 is **finite**, rooted at exactly one top manager whose `manager_id` is null, so that manager has **no line manager** to decide their own request. The approved documents did **not** define this: D-P1-20 fixes the team assignment and records that *"no department or shift-supervisor layer exists above the line manager"*; D-P1-11 and the PRD §3 role table leave the HR officer **read-only**, and the PRD records that a **fourth role is a scope change**. The user has now decided: **the demo seed contains no leave request from the single top manager.** This is a **seed-data choice only** and **does not restrict the top manager's right to apply for leave**; it states what the demo dataset contains, not what the account may do. The **HR officer is granted no approval authority**, and **no new role is created**. The self-approval restriction (SR-09, INV-5, INV-5a) is unchanged |
| 8 | **The HTTP status code the submit endpoint returns for an over-balance refusal** | **Resolved — D-P1-40 (2026-12-13).** The rule was always specified — FR-03 requires the balance to be validated *"at approval time as well as at submission"*, and SR-04 refuses an over-balance request at both ends; BR-4 says only *"refused"*. What the approved documents did **not** state was the **code** the submit endpoint returns: §2.3 listed **401**, **422** and **409 on overlap** only. The user has now decided: **409 Conflict** for a submission-side refusal caused by insufficient leave balance. The code was decided by the user and was **not** inferred by analogy from the approval endpoint's 409, which was already specified independently and is **unchanged**. The specification lands in **§2.3** (the submit endpoint's error column and a note explaining the choice) and in **§5 SR-04** (the check now names **409** at both ends). **No requirement, business rule or other API behaviour changed** — 409 was already inside the permitted error set (NFR-07; §2.1) |
| 9 | **What an inactive account (`User.is_active = false`) may still do** | **Resolved — D-P1-41 and D-P1-42 (2026-12-13).** The approved documents said **nothing** about inactive accounts: `User.is_active` existed in §3.1 with the note *"Default true"* and **no behaviour** attached, and no requirement, business rule or PRD statement referred to it. **D-P1-41** decided the first behaviour: **when `is_active = false`, every new login attempt is completely blocked**, and `POST /api/auth/login` answers **401** (§2.2). **D-P1-42** decided the remainder, and **all five previously open questions are now closed**: (a) **an already-issued token stays effective until its normal expiry** — it is not revoked early, and no new token is issued because sign-in is blocked; (b) **an inactive user keeps read access** to their own records and to any record their role already authorizes, while the token remains valid (SR-14); (c) **visibility is unchanged** — an inactive user remains visible in the manager's pending list, in a request's decider information and in search results; (d) **leave-related actions continue** while the token remains valid — applying for leave, approving or rejecting **where the user's existing role already permits it**, cancelling their own request, and downloading **their own** letter; and (e) **active Managers and HR keep their existing access** to an inactive user's **historical requests and balances** — a manager to their own team's records, the HR officer to all employees' requests and balances (SR-16). **Letters remain owner-only** (SR-19; §2.3): deactivation **widens no boundary**, the HR officer's read-only access **does not extend to employees' letters** (SR-16; FR-06), and a manager cannot access an employee's letter either — the user's decision was scoped to the permissions already in force. **No new role, permission, route or entity shape was created**, and no requirement, business rule, endpoint count or other API behaviour changed. The specification lands in **§2.2** (the login endpoint's error column and a note) and **§3.1** (the `is_active` field row and a constraint note). `LeaveTemplate.is_active` (SRS §3.6) is a **different field** on a **different entity** and is **untouched** |

| 10 | **Whether the API exposes a logout endpoint, and what it does** | **Resolved — the user, 2026-12-15 (Gate H, item U-1).** The approved documents said **nothing** about logout: §2.2 listed only the sign-in endpoint, §2.6 named the endpoints that do not exist and **did not** name logout, and §2.7 counted **16** endpoints. The absence was flagged rather than guessed — Gate H raised it as **U-1**, because the Application Design's HttpOnly-cookie decision left a gap the SRS could not close on its own. **The user has decided:** the API exposes **a logout endpoint — the seventeenth** — which **clears the browser's access-token cookie** and persists **nothing**. Specifically: **no server-side JWT revocation**, **no session table**, **no token denylist**, **no refresh-token mechanism** and **no new persistence** of any kind (§3.7's "a session or token table" remains *not modelled*). **A previously captured JWT remains valid until its normal expiry** — logout ends the *browser's* hold on the credential, not the token's validity. **D-P1-42 is unchanged.** The specification lands in **§2.2** (the logout endpoint's row and a note) and **§2.7** (the count, 16 → 17, Authentication 1 → 2). **No requirement, business rule, role, entity, field or relationship changed**, and **no other approved document is affected** |

---

**User Stories** — Gate E (the story plan) and Gate F (the generated personas, epics, user stories with Given / When / Then acceptance criteria, and QA checkpoints), authored by the BMAD agents named in the document-to-stage mapping (D-P1-36).

**Gate E and Gate F do not open until this SRS is approved.** The requirements, BRD, PRD and SRS are all approved documents by then, and they are the inputs the stories are written from.
