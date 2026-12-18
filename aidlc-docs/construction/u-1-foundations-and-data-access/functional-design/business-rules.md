# Business Rules — U-1 Foundations and Data Access

**Stage:** Construction — Functional Design
**Unit:** U-1 Foundations and Data Access
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-1-foundations-and-data-access-functional-design-plan.md`

> Every rule below is **read from an approved artefact**. Nothing here creates a requirement, an invariant, an entity or a field. The unit boundary conditions are `unit-of-work.md` §6.3.1, carried verbatim as executable checks.

---

## 1. The unit boundary conditions — as executable checks

`unit-of-work.md` §6.3.1 states twelve. Each is restated here as a check that can be verified, with its trace.

| # | Boundary condition (approved) | The executable check | Traces to |
|---|-------------------------------|----------------------|-----------|
| 1 | The balance row's `leave_year` is the calendar year, and `(employee_id, leave_type_id, leave_year)` is unique together | A balance row exists for exactly one `(employee, leave type, calendar year)` triple, and no two rows share one | SR-02 · INV-10 *(design-layer label; the SRS's own row for this is SR-02)* |
| 2 | The split rows are unique per `(request, year)` | No two split rows of one request carry the same `leave_year` | INV-9 *(design-layer label)* |
| 3 | A user's `manager_id` may never point at the user holding the row | `User.manager_id ≠ User.id` for every row | INV-5a |
| 4 | The `User` hierarchy is a **finite tree** rooted at exactly one top manager whose `manager_id` is null; self-reference is prohibited | Following `manager_id` from any user reaches a root in finitely many steps; exactly one row has `role = MANAGER` and `manager_id IS NULL`; no row points at itself | REL-1 · SR-17 · D-P1-39 |
| 5 | A new year's balance row starts at the fixed opening value — Annual 10, Sick 10, Casual 5 — and a prior year's balance is unchanged and remains as history | A new year's row carries the fixed `opening_days` and `used_days = 0`; no prior-year row's `opening_days` or `used_days` changed when the new year was seeded | SR-06 · D-P1-07, D-P1-21 |
| 6 | A request is never deleted through the application; the application is granted **no delete path** | No repository exposes a delete accessor for a request or a split row. **The absence is the enforcement** — not a soft-delete flag | SR-12 · INV-9 · D-P1-08, D-P1-24 |
| 7 | Every timestamp column stores UTC | Every timestamp column is `timestamptz`, and no write stores a non-UTC value | NFR-08 |
| 8 | Passwords are stored **only** as secure hashes, never in plain text; initial passwords come from local environment configuration and are never committed or exposed in the README | `User.password_hash` never equals a plain-text password; no password appears in a committed file; the seed reads the password from local environment configuration | D-P1-19 · SECURITY-12 · NFR-05, NFR-09 |
| 9 | Each repository exposes **only** the accessors its module needs — no generic `update(entity)`, no query builder that would let a caller bypass a rule | Every accessor is a named method listed in `component-methods.md` §15. No generic update, no arbitrary query | `components.md` C-14 |
| 10 | `find for update` exists on the balance repository and takes the row lock T-2 needs | `LeaveBalanceRepository.findForUpdate(employeeId, leaveTypeId, leaveYear)` exists and locks the balance row | `components.md` C-14 · `services.md` §5.2 |
| 11 | A typed domain error maps to its status code; an unhandled error produces a generic failure, never a stack trace or a database message | Each of the six typed errors answers its fixed status; any other exception answers the fixed error payload with no stack trace and no database message | `components.md` C-15 · NFR-07 · SECURITY-05, SECURITY-15 |
| 12 | No repository knows a business rule | No accessor decides a rule. A constraint violation surfaces as an unhandled error, not as a typed domain error | `components.md` C-14 |

**Migration application is out of scope for U-1's validation.** Q3's answer keeps creation and application under the user's control during Construction.

---

## 2. The constraint-enforcement split — as a rule

The SRS's own distinction: **row-shape rules are structural and the database enforces them; rule-shaped rules are checked inside a transaction.**

### 2.1 The database enforces

| Constraint | Trace |
|------------|-------|
| `User.email` unique | SRS §3.1 |
| `LeaveType.code` unique | SRS §3.2 |
| `(employee_id, leave_type_id, leave_year)` unique | SRS §3.4 · SR-02 |
| `(leave_request_id, leave_year)` unique | SRS §3.5 |
| `(locale, leave_type_id)` unique **plus the separate null-half constraint** | SRS §3.6 · `application-design.md` §4.4 |
| `manager_id ≠ id` as a storage-level CHECK | INV-5a |
| `end_date ≥ start_date` | SRS §3.3 |
| `working_days ≥ 0` on the request and on the split row | SRS §3.3, §3.5 |
| `opening_days ≥ 0` and `used_days ≥ 0` | SRS §3.4 |

### 2.2 The application enforces, inside a transaction

| Invariant | Where | Trace |
|-----------|-------|-------|
| **INV-1** — the split rows sum to the request's `working_days` | T-1, by construction of `splitByYear` | SRS §4.1 |
| **INV-3** — the remaining balance is never below zero | T-2, by the lock at step 3 and the check at step 5 | SRS §4.1 |
| **INV-4** — two requests of the same employee never overlap | T-1, and again in T-2 | SRS §4.1 · SR-07 |
| **INV-5**, **INV-6**, **INV-7** — the decided fields | T-2, before **and** after the write | SRS §4.1 |

### 2.3 The rule that a repository does not translate

**A repository does not translate a database constraint violation into a typed domain error.** C-14 knows the shape of a row and how to lock it, and **no business rule**; a violation therefore surfaces as an unhandled error and C-15 answers the generic failure (`components.md` C-14 · `unit-of-work.md` §6.3.1 row 12).

**Why this is safe.** No runtime insert path can reach a unique violation:

| The only runtime inserts | Why they cannot violate a unique constraint |
|--------------------------|---------------------------------------------|
| T-1's `LeaveRequestRepository.insert` | The request's `id` is a fresh `uuid`; no unique constraint covers the request's non-key columns |
| T-1's `LeaveRequestYearSplitRepository.insertMany` | The split rows are unique by construction — `splitByYear` emits **exactly one entry per touched year**, and the rows are written from that list |
| T-2's `LeaveRequestRepository.updateDecision` | An update, not an insert |
| T-3's `LeaveRequestRepository.updateStatus` | An update, not an insert |
| T-2's `LeaveBalanceRepository.incrementUsedDays` | An update, not an insert |

`UserRepository.insert` is **used only by the seed**, which is not a runtime path (`component-methods.md` §15).

---

## 3. The error rules — as a rule

### 3.1 Only two places choose a status code

| Place | What it chooses for |
|-------|---------------------|
| **The HTTP boundary component** | Normal outcomes — 200 / 201 / 204 |
| **C-15** | Typed domain errors, the validation pipe's 422, and the generic failure |

**No domain rule ever chooses a status code**, and no repository does either (`component-methods.md` conventions 2 and 3 · `components.md` C-15 · `application-design.md` §2.3 note).

### 3.2 The payload rule

`{ code, message, field? }` — fixed once.

| Element | Rule |
|---------|------|
| `code` | The **reason code**, never a status code |
| `message` | Plain words, no internal detail |
| `field` | Present **only** where there is an offending input — the 422 cases. Absent on a 404 and on a 409 |

### 3.3 The fail-closed rule

An unhandled error answers a **generic failure**: the fixed payload, with **no** stack trace, **no** database message and **no** internal detail (SECURITY-05, SECURITY-15 · `components.md` C-15 responsibility 3).

**The generic failure's literal status code is not fixed by any approved source.** The SRS enumerates 401/403/404/409/422 for *specified* conditions and separately requires that an unhandled error fails closed; the generic failure is the remaining case. This design records it as a **derivation**, not as a new status mapping.

---

## 4. The lock rule

**The balance row is locked before it is read.** `LeaveBalanceRepository.findForUpdate` is called at step 3 of T-2 and the "latest balance" read at step 4 happens **after** it (`services.md` §5.2 · `component-methods.md` §7).

**The balance row is read twice, deliberately.** A read taken before the lock would let another transaction change the balance in between, so the check would have been made against a value that no longer held. Locking first means the step-4 read **cannot** return a value another transaction has already changed (`application-design.md` §6.5).

**There is no pre-check outside the transaction.** With every check inside, the check and the deduction see the same data (Q5's answer · `services.md` §5.2 · `unit-of-work.md` §6.3.5 row 3).

**The mechanism is the row lock, not the isolation level.** The isolation level itself is an **open parameter** — see §7.

---

## 5. The `used_days` rule this unit carries

U-1 owns the accessor; **U-5 owns the call**.

| Rule | Statement | Trace |
|------|-----------|-------|
| The sole writer | `LeaveBalanceRepository.incrementUsedDays` is called from **exactly one place** — S-5's `approve` | `services.md:248` · `unit-of-work.md` §6.3.5 row 14 |
| What moves | `used_days` changes **only** on the transition to `APPROVED`, and by exactly the sum of that request's split rows | INV-8 · SR-03 · D-P1-09 |
| The guard | `opening_days − used_days ≥ 0` at every commit | INV-3 · `component-methods.md` §7 `approve` step 9 |
| The signature | `incrementUsedDays(balanceId, days)` — **one balance row per call** | `component-methods.md` §15 |

**U-1 never calls the accessor.** Nothing in this unit decides when a deduction happens.

---

## 6. The timestamp and date rules

| Rule | Statement | Trace |
|------|-----------|-------|
| Storage | Every timestamp column is `timestamptz` and stores **UTC** | NFR-08 · `unit-of-work.md` §6.3.1 row 7 |
| A working date | A `date`, with **no time component** — a leave day has no time-of-day | `component-methods.md` convention 4 · SRS §3.3, §3.5 |
| Rendering | Dhaka time (UTC+6) rendering is **presentation and belongs to U-8**, not here | NFR-12 · `unit-of-work.md` §6.3.8 row 8 |

---

## 7. What this document does not decide

| Not decided | Why |
|-------------|-----|
| The migration files and their application | Q3's answer keeps creation and application under the user's control during Construction |
| The hashing algorithm | No approved value; SECURITY-12 requires only that it be adaptive |
| The transaction isolation level | No approved value; the row lock is the approved mechanism |
| The generic failure's literal status code | A derivation from the fail-closed requirement, not an approved mapping |
| The file paths inside `persistence/` and the location of C-15 | `unit-of-work.md` §5.3 records that no approved document fixes them |
| The literal `code` strings of the three leave types | No approved value |
| The `uuid` generation strategy | The ERD fixes the type; no approved source fixes the strategy |
| The test-runner choice | Construction-stage implementation detail |
| The §18 accessor-count figure (21 vs the 24 rows §15 lists) | A correction to an approved Gate H artefact is **the user's decision** |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `business-rules.md` for U-1.**
