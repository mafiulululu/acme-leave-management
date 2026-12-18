# Business Logic Model — U-1 Foundations and Data Access

**Stage:** Construction — Functional Design
**Unit:** U-1 Foundations and Data Access
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-1-foundations-and-data-access-functional-design-plan.md`
**Owns:** **C-14** Repositories *(persistence)* · **C-15** Error Handling *(cross-cutting)*
**Services:** *(none)* · **Transactions:** *(none)* · **Depends on:** *(nothing)*

> This document writes **design**, never **new rules**. Every rule, invariant, entity, field and accessor is read from an approved artefact and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.

---

## 1. What this unit is

U-1 is the floor everything else stands on. It holds two components and no service:

| Component | Layer | What it does |
|-----------|-------|--------------|
| **C-14** Repositories | persistence | The six repositories and their accessors — the only path from the application to PostgreSQL |
| **C-15** Error Handling | cross-cutting | The global exception filter — the one place a failure becomes a response |

**C-14 knows the shape of a row and how to lock it, and no business rule** (`components.md` C-14 · `unit-of-work.md` §6.3.1 row 12). **C-15 knows the error payload shape and the status mapping, and no business rule.** Neither opens a transaction: U-1 owns none, and `component-dependency.md` constraint 10 fixes that the three transactions are the only transaction boundaries in the system.

---

## 2. The persistence access paths

### 2.1 The shape of an accessor call

Every accessor is a named method. There is **no generic `update(entity)`**, **no query builder** and **no arbitrary query** — `unit-of-work.md` §6.3.1 row 9 requires each repository to expose only the accessors its module needs, and `component-methods.md` §15 states the same: *"Every repository method is listed. There is no generic update and no arbitrary query."*

The consequence is a **narrow waist**: a caller cannot reach a write the approved design did not name. The two accessors that carry a name beyond a plain read are `findForUpdate` and `incrementUsedDays` — they are named methods rather than options on a general read, so the lock and the deduction **cannot be reached by accident from anywhere else** (`component-methods.md` §15).

### 2.2 The accessor inventory

Read from `component-methods.md` §15. **All 24 rows are listed there.**

| Repository | Accessor | Purpose | Read or write |
|------------|----------|---------|---------------|
| **UserRepository** | `findById(id)` | One account | read |
| | `findByEmail(email)` | The sign-in lookup | read |
| | `findDirectReports(managerId)` | Every user whose `manager_id` is this manager | read |
| | `findSubordinateManagers(managerId)` | The subset of the direct reports whose role is `MANAGER` | read |
| | `findLineManager(userId)` | A manager's own line manager | read |
| | `insert(user)` | Create a user — **used only by the seed**, not by any endpoint | write |
| **LeaveTypeRepository** | `listAll()` | The three leave types | read |
| **LeaveRequestRepository** | `insert(request)` | Create the request — inside T-1 | write |
| | `findById(id)` | One request | read |
| | `listByEmployee(employeeId, query)` | The employee's own, paged — inside T-1's overlap test | read |
| | `listByTeam(employeeIds, query)` | The team's, paged — one level deep | read |
| | `listAll(query)` | Every employee's — the HR read | read |
| | `updateDecision(requestId, status, decidedById, decidedAt, comment)` | The approval and rejection write | write |
| | `updateStatus(requestId, status)` | The cancellation write — inside T-3 | write |
| **LeaveBalanceRepository** | `find(employeeId, leaveTypeId, leaveYear)` | One balance | read |
| | `findForUpdate(employeeId, leaveTypeId, leaveYear)` | One balance, **with the row lock** — inside T-2 | read (locking) |
| | `listByEmployee(employeeId, query)` | The employee's own balances | read |
| | `listAll(query)` | Every employee's balances — the HR read | read |
| | `incrementUsedDays(balanceId, days)` | The deduction — inside T-2 | write |
| **LeaveRequestYearSplitRepository** | `insert(split)` | One split row — inside T-1 | write |
| | `insertMany(splits)` | All the split rows — inside T-1 | write |
| | `listByRequest(requestId)` | The request's year splits | read |
| **LeaveTemplateRepository** | `findForType(leaveTypeId, locale)` | The type's template for the locale | read |
| | `findGeneric(locale)` | The generic template for the locale — the null `leave_type_id` row | read |

**6 repositories · 24 accessor rows as listed in §15.**

> **A recorded count discrepancy — not corrected here.** `component-methods.md` §18's method inventory states **"6 repositories, 21 accessors"**, while §15's own tables list **24** (6 + 1 + 7 + 5 + 3 + 2). This design **lists all 24 rows as §15 states them**, because §15 is the section that names each accessor, and records that §18's total does not equal the sum of its own tables. **No accessor is added, removed or renamed** to reconcile the two, and no approved artefact is modified. Correcting §18's figure would be a narrowly scoped correction to an approved Gate H artefact and is **the user's decision**.

### 2.3 The two locking and deducting accessors

**`LeaveBalanceRepository.findForUpdate(employeeId, leaveTypeId, leaveYear)`** — one balance row, **with the row lock**. It is called at **step 3 of T-2, before the read at step 4** (`services.md` §5.2 · `component-methods.md` §7 `approve`).

**Why the lock precedes the read.** A read taken first and locked second would let another transaction change the balance in between, so the check would have been made against a value that no longer held. Locking first means the step-4 read **cannot** return a value another transaction has already changed. The balance row is therefore **read twice, deliberately** (`application-design.md` §6.5).

**`LeaveBalanceRepository.incrementUsedDays(balanceId, days)`** — one balance row per call. It is the **only** accessor in the system that writes `used_days`, and it is called from **exactly one place**: S-5's `approve` (`services.md:248` · `unit-of-work.md` §6.3.5 row 14). U-1 owns the accessor; **U-5 owns the call**. Nothing in this unit decides when the deduction happens.

### 2.4 The delete path that does not exist

`LeaveRequestRepository` exposes **no delete accessor**, and no other repository exposes one for a request or a split row. **The absence is the enforcement** — not a soft-delete flag (`unit-of-work.md` §6.3.1 row 6 · SRS §1.4, §3.3, §4 REL-10).

---

## 3. The transaction-participation contract

U-1 owns **no** transaction. What it owns is the contract a repository honours when a caller's transaction is already open.

| Contract | Statement | Source |
|----------|-----------|--------|
| **Participation, not initiation** | A repository accessor runs inside the transaction its caller opened. It never opens one, never commits one and never rolls one back | `component-dependency.md` constraint 10 · `services.md` §5.4 |
| **Three boundaries only** | T-1 Submission, T-2 Approval and T-3 Cancellation are the only transaction boundaries in the system. A rejection and a logout are explicitly **not** transactions | `component-dependency.md` constraint 10 · `services.md` §5.4 |
| **No ambient state** | There is no ambient "current user". Every method that touches a request or a balance receives the `Actor` explicitly | `component-methods.md` convention 7 |
| **The lock is the mechanism** | The `SELECT … FOR UPDATE` row lock inside T-2 is what makes the check-and-deduct one atomic operation. **The isolation level itself is an open parameter** | SRS §1.2 reason 1 · `services.md` §5.2 |

### 3.1 The isolation level — an open parameter

**No approved source fixes the transaction isolation level.** This design records that the mechanism the approved T-2 order relies on is the **explicit row lock**, not the isolation level, and does not name a level. See §8.

---

## 4. The constraint-enforcement split

The SRS's own distinction is that **row-shape rules are structural** and **rule-shaped rules are checked**. This unit holds the structural half.

### 4.1 Enforced by the database

| Constraint | Where | Source |
|------------|-------|--------|
| `User.email` unique | User table | SRS §3.1 |
| `LeaveType.code` unique | LeaveType table | SRS §3.2 |
| `(employee_id, leave_type_id, leave_year)` unique | LeaveBalance table | SRS §3.4 · SR-02 · INV-10 (design-layer label; the SRS's own row is SR-02) |
| `(leave_request_id, leave_year)` unique | LeaveRequestYearSplit table | SRS §3.5 · `unit-of-work.md` §6.3.1 row 2 |
| `(locale, leave_type_id)` unique **plus the separate null-half constraint** | LeaveTemplate table | SRS §3.6 · `application-design.md` §4.4 |
| `manager_id ≠ id` | User table, storage-level CHECK | INV-5a · `unit-of-work.md` §6.3.1 row 3 |
| `end_date ≥ start_date` | LeaveRequest table | SRS §3.3 |
| `working_days ≥ 0` | LeaveRequest and LeaveRequestYearSplit tables | SRS §3.3, §3.5 |
| `opening_days ≥ 0`, `used_days ≥ 0` | LeaveBalance table | SRS §3.4 |

### 4.2 Enforced by the application, inside a transaction

| Invariant | Where it is checked | Source |
|-----------|--------------------|--------|
| **INV-1** — the split rows sum to the request's `working_days` | T-1, by construction of `splitByYear` | SRS §4.1 |
| **INV-3** — the remaining balance is never below zero | T-2, by the lock at step 3 and the check at step 5 | SRS §4.1 · `services.md` §5.2 |
| **INV-4** — two requests of the same employee never overlap | T-1 and again in T-2 | SRS §4.1 · SR-07 |
| **INV-5**, **INV-6**, **INV-7** — the decided fields | T-2, before **and** after the write | SRS §4.1 · `component-methods.md` §13 |

### 4.3 The null-half constraint, stated separately

A plain unique index over `(locale, leave_type_id)` treats `NULL` as **distinct from every other value**, so it would permit several generic templates for one locale. The "at most one generic template per locale" rule is therefore an **explicit, separate constraint on the null case** — not something the composite index gives for free. Without it, two generic English templates could both be seeded and the render would have no defined way to choose between them (SRS §3.6 · `application-design.md` §4.4).

### 4.4 A repository does not translate a constraint violation

**C-14 knows no business rule, so a constraint violation surfaces as an unhandled error and C-15 answers the generic failure** (`components.md` C-14 · `unit-of-work.md` §6.3.1 row 12).

This is safe because **no runtime insert path can reach a unique violation**: the only inserts are T-1's request row and its split rows, and the split rows are unique by construction — `splitByYear` emits exactly one entry per touched year, and the split rows are written from that list (`component-methods.md` §10 `splitByYear`). `UserRepository.insert` is **used only by the seed**.

---

## 5. The failure-to-response algorithm — C-15

`GlobalExceptionFilter.catch(exception, host)` turns a failure into a response. It is the **only** place besides the HTTP boundary where a status code is chosen.

### 5.1 The algorithm

| # | Step |
|---|------|
| 1 | Receive the exception |
| 2 | If it is one of the **six typed domain errors**, map it to its fixed status per the §1.2 map |
| 3 | If it is the **validation pipe's** malformed-input error, answer **422** naming the field |
| 4 | Otherwise answer a **generic failure** — the fixed error payload, with **no** stack trace, **no** database message and **no** internal detail |
| 5 | Write the response. The body is always `{ code, message, field? }` |

### 5.2 The typed-error map, fixed once

| Domain error | Status | Where it arises |
|--------------|--------|-----------------|
| `UnauthenticatedError` | **401** | No credential, an expired token, bad credentials, an inactive account |
| `ForbiddenRoleError` | **403** | A valid token, the wrong role for the route |
| `NotFoundError` | **404** | The record belongs to another user or team — **or does not exist** |
| `ValidationError` | **422** | Invalid input, naming the bad field |
| `ConflictError` | **409** | Already decided; self-approval; cancel after a decision; overlap; insufficient balance |
| `UnprocessableError` | **422** | A rejection with no comment — a missing required field, not a conflict |

**The 409 is shared by three distinct reasons**, and the **reason code** distinguishes them in the payload. The status is the same because the SRS says so; the reason is different (`component-methods.md` §1.2).

### 5.3 The error payload

```
{ code: string, message: string, field?: string }
```

| Field | Rule |
|-------|------|
| `code` | The **reason code** — never a status code. The status is chosen by the boundary or by C-15 from the fixed map |
| `message` | A plain-words message. No internal detail |
| `field` | Present **only** where there is an offending input — the 422 cases. Absent on a 404 and on a 409 |

Source: `component-methods.md` §1.1, §1.2, §16 · SRS §2.1 · NFR-07.

### 5.4 The generic failure — a derivation, not a new mapping

The SRS enumerates 401/403/404/409/422 for **specified** conditions and separately requires that an unhandled error **fails closed**. The generic failure is the remaining case, and it is the only place a non-enumerated code may appear.

**This is recorded as a derivation from the fail-closed requirement, not as a new status mapping.** No approved source fixes the literal generic status code. See §8.

### 5.5 Where the validation pipe's 422 is decided

**In C-15.** Responsibility 4 is *"apply the validation pipe's 422 for malformed input"*. The boundary chooses the code for normal outcomes; C-15 chooses it for typed errors and for the validation pipe. **Those are the only two places a status code is chosen** (`components.md` C-15 · `application-design.md` §2.3 note).

---

## 6. The migration shapes

U-1 documents the **shapes** the migrations must produce. It creates no migration file.

### 6.1 The six tables and their keys

| Entity | Primary key | The unique constraint that shapes it |
|--------|-------------|--------------------------------------|
| **User** | `uuid` | `email` unique |
| **LeaveType** | `uuid` | `code` unique |
| **LeaveRequest** | `uuid` | — (the no-overlap rule is an application invariant) |
| **LeaveBalance** | `uuid` | `(employee_id, leave_type_id, leave_year)` unique |
| **LeaveRequestYearSplit** | `uuid` | `(leave_request_id, leave_year)` unique |
| **LeaveTemplate** | `uuid` | `(locale, leave_type_id)` unique **plus the null-half constraint** |

**Every primary key is `uuid`** — the ERD fixes `uuid` on all six entities (`application-design.md` §4.1). **No approved source fixes a generation strategy**, so none is invented.

### 6.2 The column-type rules

| Rule | Statement | Source |
|------|-----------|--------|
| **Dates** | A working date is a **`date`** — a leave day has no time-of-day | `component-methods.md` convention 4 · SRS §3.3, §3.5 |
| **Timestamps** | Every timestamp column is **`timestamptz`** and stores **UTC** | NFR-08 · `component-methods.md` convention 5 · `unit-of-work.md` §6.3.1 row 7 |
| **Identifiers** | `uuid` on all six entities | `application-design.md` §4.1 |
| **Enums** | `User.role`, `LeaveRequest.status`, `LeaveTemplate.locale` — stored as the enum values the SRS names | SRS §3.1, §3.3, §3.6 |

**Rendering in Dhaka time (UTC+6) is a presentation concern and belongs to U-8, not here** (NFR-12 · `unit-of-work.md` §6.3.8 row 8).

### 6.3 The `manager_id` shape

`manager_id` is **required** when `role = EMPLOYEE`, **optional** when `role = MANAGER` — null only for the single top manager — and **must be null** when `role = HR_OFFICER`. A `MANAGER` with a null `manager_id` is the root. Self-reference is prohibited by a storage-level CHECK (SRS §3.1 · REL-1 · SR-17 · INV-5a · `unit-of-work.md` §6.3.3 row 10).

**The hierarchy is a finite tree rooted at exactly one top manager.** The tree is fixed in the seed data — **no runtime assignment** (D-P1-20 · REL-1).

---

## 7. The seed shapes

**The seed's shapes are U-1's. Its creation and application remain under the user's control** (`unit-of-work.md` §3.1, §6.3.1 · plan §5).

### 7.1 What the seed creates

| # | What | Shape | Source |
|---|------|-------|--------|
| 1 | The **three** leave types | Annual, Sick, Casual — each with `code`, `name_en`, `name_bn` | D-P1-06, D-P1-12 · SRS §3.2 · SR-11 |
| 2 | **One** HR officer, **eight** managers and the demo employees | `User` rows with `role`, `manager_id`, `is_active = true` | D-P1-19, D-P1-39 · SRS §1.1 |
| 3 | The fixed `manager_id` assignments | A finite tree rooted at **one** top manager whose `manager_id` is null | REL-1 · SR-17 · D-P1-20, D-P1-39 |
| 4 | The opening balance rows | `opening_days` at the fixed values — **Annual 10, Sick 10, Casual 5** — and `used_days = 0` | SR-06 · D-P1-07, D-P1-21 · SRS §3.4 |
| 5 | The `en` / `bn` template set | One generic template per locale (`leave_type_id IS NULL`) plus any leave-type-specific templates | SRS §3.6 · REL-9 · D-P1-14 |

### 7.2 The seed's two constraints

**Passwords** are read from **local environment configuration** and hashed before insert. They are **never** stored in plain text, never committed and never exposed in the README (D-P1-19 · SECURITY-12 · NFR-05, NFR-09 · `unit-of-work.md` §6.3.1 row 8).

**By D-P1-39 the demo seed contains no leave request from the top manager**, so no request is ever awaiting a decider above them. The top manager has no line manager, and the server refuses self-approval, so such a request could never be decided (D-P1-39 · SRS §2.4 · BR-9).

### 7.3 The opening balance is written once, by the seed

At the start of each calendar year each employee's balance for each leave type starts from the fixed opening value — there is **no carry-forward** (D-P1-21 · SRS §3.4). Previous years' approved requests **remain stored as historical records**; rejected, cancelled and pending requests are retained too.

**There is no runtime insert path for a balance row** (SR-06). INV-2 — every request's employee has a balance row for each leave type and each calendar year the request touches — is therefore a **seed precondition**, not a runtime branch.

### 7.4 The values that are not fixed here

| Value | Why not |
|-------|---------|
| The literal `code` strings of the three leave types | SRS §3.2 fixes `code` as unique and not null and names the three types; the literal strings are seed values with no approved value |
| The hashing algorithm | SECURITY-12 requires **adaptive** hashing; no approved source names the algorithm |
| The number of demo employees | D-P1-19 fixes one HR officer and eight managers; the employee count is a seed value with no approved figure |

---

## 8. What this model does not decide

| Not decided | Why |
|-------------|-----|
| The migration **files** and their application | Q3's answer keeps creation and application under the user's control during Construction |
| The hashing algorithm | No approved value; SECURITY-12 requires only that it be adaptive |
| The transaction isolation level | No approved value; the row lock is the approved mechanism |
| The generic failure's literal status code | A derivation from the fail-closed requirement, not an approved mapping |
| The `uuid` generation strategy | The ERD fixes the type; no approved source fixes the strategy |
| The file paths inside `persistence/` and the location of C-15 | `unit-of-work.md` §5.3 records that no approved document fixes them |
| The literal `code` strings of the three leave types | No approved value |
| The test-runner choice | `execution-plan.md` records it as a Construction-stage implementation detail |
| The §18 accessor-count figure (21 vs the 24 rows §15 lists) | A correction to an approved Gate H artefact is **the user's decision**; this design lists §15's rows and does not modify either artefact |

---

**End of `business-logic-model.md` for U-1.**
