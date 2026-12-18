# Domain Entities — U-1 Foundations and Data Access

**Stage:** Construction — Functional Design
**Unit:** U-1 Foundations and Data Access
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-1-foundations-and-data-access-functional-design-plan.md`

> Every entity, field and constraint below is **read from `srs.md` §3** and `application-design.md` §4.1–§4.5. Nothing is added. Where an approved source is silent, the silence is recorded, not filled.

---

## 1. The six entities

All six are declared in SRS §3 and confirmed by the ERD in `application-design.md` §4.1. **Every primary key is `uuid`.**

### 1.1 `User` — SRS §3.1

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| `id` | `uuid` | Primary key | — |
| `email` | string | **Unique, not null** | The sign-in identifier |
| `password_hash` | string | **Not null**; **never** plain text; minimum length 8 at creation | Initial passwords come from local environment configuration and are never committed (D-P1-19) |
| `full_name` | string | **Not null** | **Bangla and English**; renders correctly in both scripts (NFR-14) |
| `role` | enum | **Not null.** One of `EMPLOYEE`, `MANAGER`, `HR_OFFICER` | **Read from the account record only.** No role choice at sign-in, no route that changes it (D-P1-18) |
| `manager_id` | `uuid` | **Nullable.** **Required** when `role = EMPLOYEE`; **optional** when `role = MANAGER` — null only for the single **top manager**; **must be null** when `role = HR_OFFICER` | Each employee belongs to exactly one line manager (D-P1-20) |
| `is_active` | boolean | **Default true** | A false value blocks every **new** login attempt (D-P1-41). It does **not** revoke an already-issued token and grants/removes no permission |
| `created_at` | `timestamptz` | **Not null**, stored in UTC | NFR-08 |

**Constraints.** `manager_id ≠ id` — no user manages themselves (INV-5a). The hierarchy is a **finite tree** rooted at exactly one top manager (REL-1 · SR-17).

### 1.2 `LeaveType` — SRS §3.2

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| `id` | `uuid` | Primary key | — |
| `code` | string | **Unique, not null** | The literal code strings are a seed value with no approved value |
| `name_en` | string | **Not null** | e.g. *Annual Leave* |
| `name_bn` | string | **Not null** | Bangla name (NFR-14) |

**Exactly three leave types** — Annual, Sick, Casual — **fixed at runtime**. No route creates, renames or modifies one (SR-11 · FR-09 · D-P1-06, D-P1-12).

### 1.3 `LeaveRequest` — SRS §3.3

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| `id` | `uuid` | Primary key | — |
| `employee_id` | `uuid` | **Not null** → `User` | The requester. The object's owner, for access checks |
| `leave_type_id` | `uuid` | **Not null** → `LeaveType` | — |
| `start_date` | `date` | **Not null** | — |
| `end_date` | `date` | **Not null**; **must be on or after** `start_date` | Otherwise **422**, naming `end_date` |
| `reason` | text | **Not null** | Visible to the requester and the HR officer. **Not** shown in the manager's pending list — only in the details view (D-P1-22) |
| `working_days` | integer | **Not null**; **≥ 0** | The computed working-day count, excluding Friday and Saturday (NFR-11) |
| `status` | enum | **Not null.** One of `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED` | Exactly four statuses (D-P1-08). Always the current and final state |
| `decided_by_id` | `uuid` | **Nullable** → `User`. **Not null** once `status` is `APPROVED` or `REJECTED` | The manager who decided. **The manager's own request may not be decided by them** — the server refuses it |
| `decided_at` | `timestamptz` | **Nullable**; **not null** once decided | Stored in UTC (NFR-08) |
| `manager_comment` | text | **Nullable** | **Required when `status = REJECTED`**; optional when approved. **Never included in the approval letter** (D-P1-16) |
| `created_at` | `timestamptz` | **Not null**, stored in UTC | — |

**Constraints.** The record is **never deleted through the application** (D-P1-08, D-P1-24). A cancelled or rejected request is retained with its final status. Two requests of the **same employee** may not overlap — checked at submission and again at approval (FR-04).

### 1.4 `LeaveBalance` — SRS §3.4

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| `id` | `uuid` | Primary key | — |
| `employee_id` | `uuid` | **Not null** → `User` | — |
| `leave_type_id` | `uuid` | **Not null** → `LeaveType` | — |
| `leave_year` | integer | **Not null**; **1…9999** | The calendar year (D-P1-10) |
| `opening_days` | integer | **Not null**; **≥ 0** | Seed-loaded. **Annual 10, Sick 10, Casual 5** — illustrative demo values, not confirmed Acme Textiles HR policy (D-P1-07) |
| `used_days` | integer | **Not null**; **default 0**; **≥ 0** | Moves **only on approval** (D-P1-09) |

**Constraints.** **Unique on `(employee_id, leave_type_id, leave_year)`.** The remaining balance is `opening_days − used_days` and **may never be below zero**. The decrement happens **inside the approval transaction**, so a concurrent approval cannot drive it negative. No balance is reserved at submission, so a rejection or cancellation releases nothing.

**The opening balance is written once by the seed.** At the start of each calendar year each employee's balance for each leave type starts from the fixed opening value — **no carry-forward** (D-P1-21 · BR-6). **There is no runtime insert path for a balance row** (SR-06).

### 1.5 `LeaveRequestYearSplit` — SRS §3.5

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| `id` | `uuid` | Primary key | — |
| `leave_request_id` | `uuid` | **Not null** → `LeaveRequest` | — |
| `leave_year` | integer | **Not null** | The calendar year this portion falls in |
| `working_days` | integer | **Not null**; **≥ 0** | Working days in this portion |
| `balance_id` | `uuid` | **Not null** → `LeaveBalance` | The balance this portion is deducted from |

**Constraints.** **Unique on `(leave_request_id, leave_year)`.** The sum of `working_days` across a request's split rows **equals** the request's `working_days` (INV-1). A request that does not cross the year end has **exactly one** split row.

**`balance_id` is not null, and it comes from T-1's step 6** — the per-year `LeaveBalanceRepository.find(employeeId, leaveTypeId, leaveYear)`. That read is therefore not only the sufficiency read: **it is also where each split row's `balance_id` comes from.** The split row points at the balance its year would be deducted from, and the approval later deducts from exactly that row (REL-7).

### 1.6 `LeaveTemplate` — SRS §3.6

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| `id` | `uuid` | Primary key | — |
| `locale` | enum | **Not null.** One of `en`, `bn` | The language chosen by the employee at generation time (D-P1-14) |
| `leave_type_id` | `uuid` | **Nullable** → `LeaveType` | When set, the leave-type-specific template; when **null**, the generic template for that locale |
| `body` | text | **Not null** | Contains **placeholders** for the seven fields — the placeholders are the *source*, and the render substitutes every one of them |
| `is_active` | boolean | **Not null**, default true | — |

**Uniqueness.** `(locale, leave_type_id)` is unique, where a **null** `leave_type_id` means the generic template for that locale.

| `locale` | `leave_type_id` | What it is | Allowed |
|----------|-----------------|------------|---------|
| `en` | `null` | The generic English template | ✅ |
| `en` | *Annual Leave* | The English template for Annual Leave | ✅ |
| `en` | *Sick Leave* | The English template for Sick Leave | ✅ |
| `en` | *Sick Leave* *(again)* | A second English Sick Leave template | ❌ **duplicate — refused** |
| `en` | `null` *(again)* | A second generic English template | ❌ **duplicate — refused** |

**The null half is a separate constraint, on purpose.** A plain unique index over `(locale, leave_type_id)` treats `NULL` as distinct from every other value, so it would permit **several** generic templates for one locale. The "at most one generic template per locale" rule is therefore an explicit, separate constraint on the null case. Without it, two generic English templates could both be seeded and the render would have no defined way to choose between them (SRS §3.6 · `application-design.md` §4.4).

---

## 2. The six repository row shapes

A repository returns the **persistence row shape**. Convention 1 forbids a row reaching a **controller**; a repository returning a row to a **service** is the designed path, and the service maps it to a plain result object (`component-methods.md` convention 1).

| Repository | Row shape it returns | The columns it needs |
|------------|----------------------|----------------------|
| **UserRepository** | `User` row | All §1.1 columns. `password_hash` is returned only to the sign-in path and is never part of a result object |
| **LeaveTypeRepository** | `LeaveType` row | All §1.2 columns |
| **LeaveRequestRepository** | `LeaveRequest` row | All §1.3 columns |
| **LeaveBalanceRepository** | `LeaveBalance` row | All §1.4 columns |
| **LeaveRequestYearSplitRepository** | `LeaveRequestYearSplit` row | All §1.5 columns |
| **LeaveTemplateRepository** | `LeaveTemplate` row | All §1.6 columns |

**The row is not the wire shape.** SRS §2 fixes the API *surface* — paths, access, status codes — and the request and response bodies are the service's plain result objects, defined in the units that own them (`component-methods.md` §0).

---

## 3. The accessor signatures

Read from `component-methods.md` §15. **All 24 rows are listed there.**

### 3.1 `UserRepository` — 6 accessors

| Signature | Purpose | Read / write |
|-----------|---------|--------------|
| `findById(id): Promise<UserRow \| null>` | One account | read |
| `findByEmail(email): Promise<UserRow \| null>` | The sign-in lookup | read |
| `findDirectReports(managerId): Promise<UserRow[]>` | Every user whose `manager_id` is this manager | read |
| `findSubordinateManagers(managerId): Promise<UserRow[]>` | The subset of the direct reports whose role is `MANAGER` | read |
| `findLineManager(userId): Promise<UserRow \| null>` | A manager's own line manager | read |
| `insert(user): Promise<UserRow>` | Create a user — **used only by the seed**, not by any endpoint | write |

### 3.2 `LeaveTypeRepository` — 1 accessor

| Signature | Purpose | Read / write |
|-----------|---------|--------------|
| `listAll(): Promise<LeaveTypeRow[]>` | The three leave types | read |

### 3.3 `LeaveRequestRepository` — 7 accessors

| Signature | Purpose | Read / write |
|-----------|---------|--------------|
| `insert(request): Promise<LeaveRequestRow>` | Create the request — inside T-1 | write |
| `findById(id): Promise<LeaveRequestRow \| null>` | One request | read |
| `listByEmployee(employeeId, query): Promise<PagedResult<LeaveRequestRow>>` | The employee's own, paged — inside T-1's overlap test | read |
| `listByTeam(employeeIds, query): Promise<PagedResult<LeaveRequestRow>>` | The team's, paged — one level deep | read |
| `listAll(query): Promise<PagedResult<LeaveRequestRow>>` | Every employee's — the HR read | read |
| `updateDecision(requestId, status, decidedById, decidedAt, comment): Promise<LeaveRequestRow>` | The approval and rejection write | write |
| `updateStatus(requestId, status): Promise<LeaveRequestRow>` | The cancellation write — inside T-3 | write |

**There is no delete accessor.** The absence is the enforcement of INV-9 (SRS §1.4, §3.3, §4 REL-10).

### 3.4 `LeaveBalanceRepository` — 5 accessors

| Signature | Purpose | Read / write |
|-----------|---------|--------------|
| `find(employeeId, leaveTypeId, leaveYear): Promise<LeaveBalanceRow \| null>` | One balance | read |
| `findForUpdate(employeeId, leaveTypeId, leaveYear): Promise<LeaveBalanceRow \| null>` | One balance, **with the row lock** — inside T-2 | read (locking) |
| `listByEmployee(employeeId, query): Promise<PagedResult<LeaveBalanceRow>>` | The employee's own balances | read |
| `listAll(query): Promise<PagedResult<LeaveBalanceRow>>` | Every employee's balances — the HR read | read |
| `incrementUsedDays(balanceId, days): Promise<void>` | The deduction — inside T-2 | write |

### 3.5 `LeaveRequestYearSplitRepository` — 3 accessors

| Signature | Purpose | Read / write |
|-----------|---------|--------------|
| `insert(split): Promise<SplitRow>` | One split row — inside T-1 | write |
| `insertMany(splits): Promise<SplitRow[]>` | All the split rows — inside T-1 | write |
| `listByRequest(requestId): Promise<SplitRow[]>` | The request's year splits | read |

### 3.6 `LeaveTemplateRepository` — 2 accessors

| Signature | Purpose | Read / write |
|-----------|---------|--------------|
| `findForType(leaveTypeId, locale): Promise<TemplateRow \| null>` | The type's template for the locale | read |
| `findGeneric(locale): Promise<TemplateRow \| null>` | The generic template for the locale — the null `leave_type_id` row | read |

### 3.7 The accessor count — a recorded discrepancy

| Where | What it says |
|-------|--------------|
| `component-methods.md` §15's tables | 6 + 1 + 7 + 5 + 3 + 2 = **24** accessor rows |
| `component-methods.md` §18's method inventory | "C-14 Repositories — 6 repositories, **21** accessors" |

**§18's total does not equal the sum of §15's own tables.** This design lists **all 24 rows exactly as §15 states them**, because §15 is the section that names each accessor, and records the discrepancy. **No accessor is added, removed or renamed** to reconcile the two, and neither approved artefact is modified. Correcting §18's figure is a narrowly scoped correction to an approved Gate H artefact and is **the user's decision**.

### 3.8 The two accessors that carry a name beyond a plain read

`findForUpdate` and `incrementUsedDays` are named methods rather than options on a general read, **so the lock and the deduction cannot be reached by accident from anywhere else** (`component-methods.md` §15).

---

## 4. The shared value types this unit publishes

Fixed once in `component-methods.md` §1.1 and used by every unit.

| Type | Shape | Meaning |
|------|-------|---------|
| `Actor` | `{ id: UserId, role: Role }` | The acting user. `role` is one of `EMPLOYEE`, `MANAGER`, `HR_OFFICER` and is read from the account record only (D-P1-18) |
| `WorkingDate` | a calendar date with no time component | A leave day has no time-of-day |
| `LeaveYear` | integer | A calendar year |
| `Instant` | a `timestamptz` value, always UTC on storage | A point in time; rendered in Dhaka time by the web part |
| `PagedQuery` | `{ page, pageSize, ...filters }` | The query every list method takes |
| `PagedResult<T>` | `{ items: T[], page, pageSize, total }` | The shape every list method returns (FR-12) |
| `DomainError` | a typed error carrying a **reason code** and optional **field** | The boundary maps the reason code to a status code; the reason code is never a status code |

**`Money` — not used.** No monetary quantity appears anywhere in the design. The system counts **days**.

### 4.1 The six typed domain errors

| Domain error | Status | Where it arises |
|--------------|--------|-----------------|
| `UnauthenticatedError` | **401** | No credential, an expired token, bad credentials, an inactive account |
| `ForbiddenRoleError` | **403** | A valid token, the wrong role for the route |
| `NotFoundError` | **404** | The record belongs to another user or team — **or does not exist** |
| `ValidationError` | **422** | Invalid input, naming the bad field |
| `ConflictError` | **409** | Already decided; self-approval; cancel after a decision; overlap; insufficient balance |
| `UnprocessableError` | **422** | A rejection with no comment — a missing required field, not a conflict |

**The 409 is shared by three distinct reasons**, and the reason code distinguishes them in the error payload.

### 4.2 The error payload

```
{ code: string, message: string, field?: string }
```

`field` is present **only** where there is an offending input — the 422 cases.

---

## 5. The identifier and enum types

| Type | Values | Source |
|------|--------|--------|
| `UserId`, `LeaveTypeId`, `RequestId`, `BalanceId`, `SplitId`, `TemplateId` | `uuid` | `application-design.md` §4.1 |
| `Role` | `EMPLOYEE` · `MANAGER` · `HR_OFFICER` | SRS §3.1 · D-P1-18 |
| `LeaveRequestStatus` | `PENDING` · `APPROVED` · `REJECTED` · `CANCELLED` | SRS §3.3 · D-P1-08 |
| `Locale` | `en` · `bn` | SRS §3.6 · D-P1-14 |

**The `uuid` generation strategy is not fixed by any approved source.** The ERD fixes the type; the strategy is an open parameter.

---

## 6. What this document does not decide

| Not decided | Why |
|-------------|-----|
| The literal `code` strings of the three leave types | SRS §3.2 fixes `code` as unique and not null and names the three types; the literal strings are seed values with no approved value |
| The `uuid` generation strategy | No approved source fixes it |
| The transaction isolation level | No approved value; the row lock is the approved mechanism |
| The hashing algorithm | SECURITY-12 requires only that it be adaptive |
| The default `pageSize` and its maximum | No approved value; U-1 publishes the `PagedResult<T>` shape, not a number |
| The file paths inside `persistence/` | `unit-of-work.md` §5.3 records that no approved document fixes them |
| The §18 accessor-count figure (21 vs the 24 rows §15 lists) | A correction to an approved Gate H artefact is **the user's decision** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `domain-entities.md` for U-1.**
