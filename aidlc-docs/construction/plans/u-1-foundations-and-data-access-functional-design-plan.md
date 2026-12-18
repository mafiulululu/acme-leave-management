# Functional Design Plan — U-1 Foundations and Data Access

**Stage:** Construction — Functional Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/functional-design.md`
**Authorized by:** the user's Construction authorization of 2026-12-15 — all nine units, one continuous execution, no per-unit approval stop.
**Unit slug:** `u-1-foundations-and-data-access`. The workflow's `{unit-name}` placeholder is not fixed by any approved document; this slug is a **directory-placement choice only** and carries no design meaning. It is used identically in the plan path and the artefact path.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The floor everything else stands on: the data access, the entity mapping, the migration shapes and the one place where a failure becomes a response |
| **Owns** | **C-14** Repositories *(persistence)* — six repositories, 21 accessors · **C-15** Error Handling *(cross-cutting)* — the global exception filter, the error payload shape, the status-code mapping, fail-closed behaviour |
| **Services** | *(none)* |
| **Transactions** | *(none)* — `component-dependency.md` constraint 10 |
| **Depends on** | *(nothing)* |
| **Gate F baseline** | 5 stories · 20 acceptance criteria · 20 numbered checkpoints — `unit-of-work-story-map.md` §2, U-1 |
| **Unit boundary conditions** | 12 — `unit-of-work.md` §6.3.1 |

**Step 1 sources read.** `unit-of-work.md` §3.1, §4.2, §5.3, §5.4, §6.3.1 · `unit-of-work-story-map.md` §2 U-1, §3, §4.3 · `srs.md` §1, §2.1, §3, §4, §4.1, §5 · `components.md` C-14, C-15 · `component-methods.md` §1, §1.1, §1.2, §1.3, §15, §16 · `services.md` §5.4, §8 · `component-dependency.md` §2, §3, §9, §11 · `application-design.md` §4.1–§4.5, §8.1.

---

## 2. Steps

- [x] **Step 1** — Analyze unit context
- [x] **Step 2** — Create this plan
- [x] **Step 3** — Generate context-appropriate questions (§3 below)
- [x] **Step 4** — Store this plan
- [x] **Step 5** — Collect and analyze answers (§3 — every answer is derived from an approved source, or is recorded as an open parameter)
- [x] **Step 6** — Generate the functional design artefacts (§4)
- [ ] **Steps 7–9** — completion message, explicit approval, audit/state recording. **Held at the nine-unit boundary** by the user's authorization; the single completion report is issued once, after U-9.

---

## 3. Questions and answers

Every question below was generated against the eight workflow categories. **No question is left unanswered** and **no answer invents a requirement**: each is either read from an approved artefact, or recorded as an open parameter with no approved value.

| # | Category | Question | [Answer]: | Source |
|---|----------|----------|-----------|--------|
| 1 | Business Logic Modeling | What does C-15 do with an exception that is **not** one of the six typed domain errors? | It answers a **generic failure** carrying the fixed error payload with **no** stack trace, **no** database message and **no** internal detail. The SRS enumerates 401/403/404/409/422 for *specified* conditions and separately requires that an unhandled error "fails closed"; the generic failure is the remaining case and is the only place a non-enumerated code may appear. **Recorded as a derivation, not a new status mapping** — flagged in the final report | SRS §2.1 · `components.md` C-15 responsibility 3 · SECURITY-05, SECURITY-15 · `component-methods.md` §16 |
| 2 | Domain Model | Does a repository return a database row or a domain object? | A repository returns the **persistence row shape**. Convention 1 forbids a row reaching a **controller**; a repository returning a row to a **service** is the designed path, and the service maps it to a plain result object | `component-methods.md` convention 1, §15 |
| 3 | Domain Model | What is the identifier type? | The ERD fixes `uuid` primary keys on all six entities. The Functional Design records `uuid` as the declared identifier type; no approved source fixes a generation strategy, so none is invented | `application-design.md` §4.1 |
| 4 | Business Rules | Which constraints are enforced by the **database** and which by the **application**? | Database: `email` unique · `LeaveType.code` unique · `(employee_id, leave_type_id, leave_year)` unique · `(leave_request_id, leave_year)` unique · `(locale, leave_type_id)` unique plus the **separate null-half constraint** · `manager_id ≠ id` as a storage-level CHECK · `end_date ≥ start_date` · `working_days ≥ 0` · `opening_days ≥ 0`, `used_days ≥ 0`. Application (inside the transaction): INV-1 (splits sum to the total) · INV-3 (never below zero, via T-2's lock-and-check) · INV-4 (no overlap) · INV-5, INV-6, INV-7 (decided fields). **The split is the SRS's own**: row-shape rules are structural, rule-shaped rules are checked | SRS §3.1–§3.6, §4.1 · `application-design.md` §4.3, §4.4 · `unit-of-work.md` §6.3.1 rows 1–3 |
| 5 | Business Rules | Does a repository translate a database constraint violation into a typed domain error? | **No.** C-14 knows the shape of a row and how to lock it, and **no business rule**; a violation therefore surfaces as an unhandled error and C-15 answers the generic failure. This is safe because no runtime insert path can reach a unique violation: the only inserts are T-1's request and split rows, and the split rows are unique by construction (`splitByYear` emits one row per touched year) | `components.md` C-14 · `unit-of-work.md` §6.3.1 row 12 · `component-methods.md` §10 `splitByYear` |
| 6 | Data Flow | What transaction isolation does the persistence layer run at? | **Not fixed by any approved source.** The design uses PostgreSQL's default isolation together with the **explicit `SELECT … FOR UPDATE` row lock** inside T-2, which is what makes the check-and-deduct one atomic operation. The isolation level itself is recorded as an **open parameter** — the row lock, not the isolation level, is the mechanism the approved T-2 order fixes | SRS §1.2 reason 1 · `services.md` §5.2 · `component-methods.md` §7 `approve` |
| 7 | Data Flow | What does `findForUpdate` lock, and when? | The `LeaveBalance` rows for **each year the request touches**, and it is called at **step 3 of T-2 — before the read at step 4**. The lock precedes the read by the user's Q5 answer; a read taken before the lock would defeat the arrangement | `services.md` §5.2 · `component-methods.md` §7 `approve`, §15 |
| 8 | Integration Points | What is the seed's shape, and who runs it? | The seed creates: the **three** leave types; **one** HR officer, **eight** managers and the demo employees; the fixed `manager_id` assignments forming a finite tree rooted at one top manager; the opening balance rows at the fixed values; and the `en`/`bn` template set. Passwords are read from **local environment configuration** and hashed before insert. **Migration and seed creation and application remain under the user's control** — this unit documents shapes only | D-P1-19, D-P1-20, D-P1-39, D-P1-07, D-P1-21 · `unit-of-work.md` §3.1, §6.3.1 · SRS §1.1, §3.4 |
| 9 | Integration Points | Which hashing algorithm? | **Not fixed.** SECURITY-12 requires **adaptive hashing**; the specific algorithm is an implementation choice with no approved value and none is invented | `aidlc-state.md` SECURITY-12 · SRS §1.4, §3.1 |
| 10 | Error Handling | What is the error payload, and when does it carry a field? | `{ code, message, field? }`. `field` is present **only** where there is an offending input — the 422 cases. `code` is the **reason code**, never a status code; the status is chosen by the boundary or by C-15 from the fixed §1.2 map | `component-methods.md` §1.1, §1.2, §16 · SRS §2.1 · NFR-07 |
| 11 | Error Handling | Does the validation pipe's 422 pass through C-15 or the boundary? | **C-15** — responsibility 4 is *"apply the validation pipe's 422 for malformed input"*. The boundary chooses the code for normal outcomes; C-15 chooses it for typed errors and for the validation pipe. Those are the only two places a status code is chosen | `components.md` C-15 · `application-design.md` §2.3 note |
| 12 | Business Scenarios | What happens to a timestamp at the persistence boundary? | Every timestamp column is `timestamptz` and stores **UTC**. Rendering in Dhaka time (UTC+6) is a presentation concern and belongs to U-8, not here | NFR-08, NFR-12 · `component-methods.md` convention 5 · `unit-of-work.md` §6.3.1 row 7 |
| 13 | Business Scenarios | What does "no delete path" mean concretely? | `LeaveRequestRepository` exposes **no delete accessor**, and no other repository exposes one for a request or a split row. The absence is the enforcement — not a soft-delete flag | SRS §1.4, §3.3, §4 REL-10 · `component-methods.md` §15 · `unit-of-work.md` §6.3.1 row 6 |
| 14 | Frontend Components | Does this unit have UI? | **No.** No `frontend-components.md` is produced | `unit-of-work.md` §3.1 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `aidlc-docs/construction/u-1-foundations-and-data-access/functional-design/business-logic-model.md` | The persistence access paths, the transaction-participation contract, the seed and migration **shapes**, and C-15's failure-to-response algorithm |
| `aidlc-docs/construction/u-1-foundations-and-data-access/functional-design/business-rules.md` | The 12 unit boundary conditions of §6.3.1 as executable checks, plus the constraint-enforcement split of question 4 |
| `aidlc-docs/construction/u-1-foundations-and-data-access/functional-design/domain-entities.md` | The six entity declarations, the six repository row shapes, the 21 accessor signatures, and the shared value types this unit publishes |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| The migration **files** and their application | Q3's answer keeps creation and application under the user's control during Construction |
| The hashing algorithm | No approved value; SECURITY-12 requires only that it be adaptive |
| The transaction isolation level | No approved value; the row lock is the approved mechanism |
| The file paths inside `persistence/` and the location of C-15 | `unit-of-work.md` §5.3 records that no approved document fixes them and none is invented |
| The test-runner choice | `execution-plan.md` records it as a Construction-stage implementation detail |
| The `code` string values of the three leave types | SRS §3.2 fixes `code` as unique and not null and names the three types; the literal code strings are a seed value with no approved value |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |
