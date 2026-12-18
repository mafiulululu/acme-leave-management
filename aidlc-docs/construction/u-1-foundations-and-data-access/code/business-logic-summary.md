# Business Logic Summary — U-1 Foundations and Data Access

**Unit:** `u-1-foundations-and-data-access`
**Stage:** Construction — Code Generation, **Part 2 (Generation)**, Step 4
**Date:** 2026-12-17
**Plan step:** §3.1 **Step 4 — Business Logic Summary**
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/code-generation.md` Step 11 — documentation is **markdown only**, under `aidlc-docs/construction/{unit-name}/code/`

---

## 1. What Step 2 generated

Step 2's scope is the **structural half** of U-1: the entity mapping and the six row shapes. **U-1 owns no domain rule and generated none** — `components.md` C-14 records *"No repository knows a business rule… Whether a deduction is allowed is C-10's answer, not the repository's"*, and `business-rules.md` §1 row 12 makes that a boundary condition.

| File | What it carries | Traces to |
|---|---|---|
| `api/src/persistence/enums.ts` | `Role` (3 values) · `LeaveRequestStatus` (4 values) · `Locale` (2 values) · the three Postgres enum type names | SRS §3 · `domain-entities.md` §2 |
| `api/src/persistence/shared-types.ts` | The shared value types — `UserId`, `LeaveTypeId`, `RequestId`, `BalanceId`, `SplitId`, `TemplateId`, `Actor`, `WorkingDate`, `LeaveYear`, `Instant`, `PagedQuery`, `PagedResult<T>` · `DEFAULT_PAGE_SIZE`, `MAX_PAGE_SIZE`, `normalisePagedQuery`, `newId` | `domain-entities.md` §4, §5 · `component-methods.md` §1.1 · D-CG-07 |
| `api/src/persistence/user.entity.ts` | `@Entity('users')` — `uuid` PK, `email` unique, `password_hash`, `full_name`, `role`, `manager_id` nullable + indexed, `is_active`, `created_at` timestamptz | `domain-entities.md` §3.1 · `business-logic-model.md` §6 |
| `api/src/persistence/leave-type.entity.ts` | `@Entity('leave_types')` — `uuid` PK, `code` unique, `name_en`, `name_bn` | `domain-entities.md` §3.2 |
| `api/src/persistence/leave-request.entity.ts` | `@Entity('leave_requests')` — `uuid` PK, `employee_id`, `leave_type_id`, `start_date`/`end_date` as `date`, `reason`, `working_days`, `status`, `decided_by_id`, `decided_at`, `manager_comment`, `created_at` | `domain-entities.md` §3.3 |
| `api/src/persistence/leave-balance.entity.ts` | `@Entity('leave_balances')` — `uuid` PK, the unique triple `(employee_id, leave_type_id, leave_year)`, `opening_days`, `used_days` default 0 | `domain-entities.md` §3.4 · `business-rules.md` §1 row 1 |
| `api/src/persistence/leave-request-year-split.entity.ts` | `@Entity('leave_request_year_splits')` — `uuid` PK, the unique pair `(leave_request_id, leave_year)`, `working_days`, **`balance_id` not null** | `domain-entities.md` §3.5 · `business-rules.md` §1 row 2 |
| `api/src/persistence/leave-template.entity.ts` | `@Entity('leave_templates')` — `uuid` PK, the unique pair `(locale, leave_type_id)`, `leave_type_id` nullable, `body`, `is_active` | `domain-entities.md` §3.6 · `business-logic-model.md` §4.3 |
| `api/src/persistence/index.ts` | The barrel re-export | — |

**Six entities. No seventh.** No session table, no token denylist, no refresh-token mechanism — `deployment-architecture.md` §4, `component-dependency.md` §11 constraint 12.

## 2. The type decisions the mapping encodes

| Decision | Value | Source |
|---|---|---|
| Every primary key | `uuid` | `application-design.md` §4.1 |
| The primary-key **strategy** | application-generated uuid v4 — `crypto.randomUUID()` | **D-CG-07** |
| A working date | `date` — carried as an ISO `YYYY-MM-DD` string | `component-methods.md` convention 4 · SRS §3.3, §3.5 |
| A point in time | `timestamptz`, UTC on storage | `component-methods.md` convention 5 · `business-logic-model.md` §6.2 |
| `Money` | **deliberately absent** — the system counts days, not money | `domain-entities.md` §4 |

## 3. The constraints the mapping declares, and the ones it deliberately does not

**Declared at the mapping level**, because they are row-shape facts the store enforces:

- `users.email` unique · `leave_types.code` unique
- `(employee_id, leave_type_id, leave_year)` unique on `leave_balances`
- `(leave_request_id, leave_year)` unique on `leave_request_year_splits`
- `(locale, leave_type_id)` unique on `leave_templates`
- `leave_request_year_splits.balance_id` **not null** — it comes from T-1 step 6

**Deliberately not declared here.** `domain-entities.md` §4.4 records four constraints that are **storage-level CHECKs** — `manager_id ≠ id`, `manager_id` null for `HR_OFFICER`, `end_date ≥ start_date`, `working_days ≥ 0`, `opening_days ≥ 0`, `used_days ≥ 0`, and the **null-half constraint** on `leave_templates` (a plain unique index treats `NULL` as distinct, so it would permit several generic templates per locale). **These belong to the migration DDL, which is Step 14 — HELD under the user's own instruction.** No migration file exists. `app.module.ts` sets `synchronize: false` and `migrationsRun: false`, so nothing outside the user's control can create schema.

**The mapping therefore declares the unique indexes and the not-null columns that are properties of the entity shape, and leaves every CHECK constraint to the migration the user owns.** The rationales are recorded in the entities' JSDoc so the migration author has them in one place.

## 4. What Step 3 tested — 99 assertions across three suites

Step 3 generated `api/tests/persistence/row-shapes.spec.ts`, covering `business-rules.md` §1's row-shape boundary conditions.

| Boundary condition | What the suite asserts |
|---|---|
| **1** — a balance row exists for exactly one `(employee, leave type, year)` triple | the three columns the unique constraint is built over; a new year starts at `used_days = 0` with the fixed opening value |
| **2** — no two split rows of one request carry the same `leave_year` | the two columns the unique constraint is built over; a non-null `balance_id` |
| **3** — `User.manager_id` is never equal to `User.id` | a new user's id is distinct from any `manager_id` it is given; `manager_id` null for `HR_OFFICER`; null for the single top manager |
| **4** — the hierarchy is a finite tree rooted at one top manager | a three-level tree whose root is the only manager with a null `manager_id` |
| **5** — a new year carries the fixed opening value and `used_days = 0` | `it.each` over Annual 10 / Sick 10 / Casual 5 |
| **7** — every timestamp column is `timestamptz` storing UTC | `createdAt` is a `Date` whose `toISOString()` ends in `Z`; `decided_at` and `decided_by_id` stay null until a decision; a new request starts `PENDING` |

**Plus the enum and paging shapes** — exactly three roles, four statuses, two locales; the template uniqueness shape with a null `leave_type_id` meaning the generic template; a leave-type `code` with no approved literal value; and the `PagedResult` shape — default page 1, default size 20, cap at 100, page never below 1, offset computed from page × size, and a non-numeric size falling back to the default. **Plus the D-CG-07 primary-key strategy** — a uuid v4 by regex, distinct on every call.

**These are U-1's own unit tests, additional to the 261 approved checkpoints**, per `unit-of-work.md` §6.2. **No checkpoint was created, renumbered or redefined.**

## 5. Which values remain open parameters

| Open | Why |
|---|---|
| The literal `code` strings of the three leave types | Seed values with no approved value — `business-logic-model.md` §7.1 |
| The number of demo employees | D-P1-19 fixes one HR officer and eight managers; the employee count has no approved figure |
| The index strategy | SRS §1.2 reason 5 names the paged-list implementation; no approved source names an index |
| The hashing algorithm and work factor | SECURITY-12 requires adaptive hashing; no approved value |
| The transaction isolation level | No approved value; the row lock is the approved mechanism |

**The four parameters D-CG-07 closed** — the uuid strategy, the paging default and maximum, the generic-failure payload, and the three environment variable names — are recorded at plan §6.6 and are no longer open.

## 6. What this step did not do

- **No domain rule.** No `domain/` file was generated. `component-dependency.md` §11 constraint 2 is honoured by absence.
- **No migration.** Step 14 is HELD.
- **No seed.** `business-logic-model.md` §7 records the seed's shapes as U-1's, and states that *"its creation and application remain under the user's control."* No step created, applied or ran a seed.
- **No approved artefact was modified.**
