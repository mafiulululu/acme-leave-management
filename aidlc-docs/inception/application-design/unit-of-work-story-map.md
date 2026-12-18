# Unit Of Work Story Map — Project 1: Leave Management (Acme Textiles)

**Stage:** Inception — Units Generation (Part 2 — Generation)
**Date:** 2026-12-15
**Status:** Generated from the approved Unit of Work Plan — awaiting the user's explicit approval at Step 17
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/inception/units-generation.md`
**Derived from:** `aidlc-docs/inception/plans/unit-of-work-plan.md` (APPROVED 2026-12-15 — §5.2 the settled nine-unit map, §5.3 this artefact's required content, §4 the ten answers and the three follow-ups); `aidlc-docs/inception/user-stories/stories.md`; `aidlc-docs/inception/user-stories/qa-checkpoints.md`; `aidlc-docs/inception/user-stories/epics.md`; `aidlc-docs/inception/application-design/components.md`; `aidlc-docs/inception/application-design/services.md`; `aidlc-docs/inception/requirements/srs.md`.

---

## 1. Purpose And The Assignment Rule

### 1.1 What this document does

It assigns **every one of the 58 approved Gate F stories to exactly one of the nine approved units**, and carries each story's epic, its acceptance criteria, its `Traces to:` identifiers and its QA checkpoints through by reference.

**It creates nothing.** No story, acceptance criterion, QA checkpoint, business rule, invariant, relationship, entity, role or endpoint is created, removed or renumbered. The 58 stories, the **261** acceptance criteria and the **261** numbered QA checkpoints are the approved Gate F set, read verbatim out of `stories.md` and `qa-checkpoints.md`.

### 1.2 The rule

> **A story is assigned to the unit that owns the component serving the story's AC-1 surface.**

The **surface** is the `Endpoint` column of the story's **AC-1** checkpoint in `qa-checkpoints.md` §2. The **component** is read from `components.md` §2's endpoint map — the approved table that fixes which of the 15 `api/` components serves which of the 17 endpoints. The **unit** is read from the approved nine-unit map in `unit-of-work-plan.md` §5.2.

**Why AC-1.** The Gate F format rule (`stories.md` §1) is that a criterion's `Given` names a concrete seeded state and its `When` names **one action by one actor**. AC-1 is therefore the criterion that names the story's entry point, and the register already records which surface that entry point is exercised against. The rule is mechanical, repeatable and checkable against the approved artefacts — it needs no judgement and no new fact.

**What the rule deliberately does not do.**

| It does not | Why |
|-------------|-----|
| Assign a story to a unit because that unit *reads* something the story mentions | A unit's reads are not its ownership. U-4, U-5, U-6 and U-7 all read the balance; only **U-5** writes it |
| Split a story across units | The plan requires **exactly one** unit per story. A story that touches several surfaces is assigned by AC-1 and its other criteria are carried by reference |
| Re-derive or re-word a criterion | Q8's answer forbids replacing or independently redefining the approved Gate F coverage. Every criterion below is verbatim |
| Invent coverage for `POST /api/auth/logout` | The endpoint has no Gate F story, criterion or checkpoint. §5 states the gap; nothing is created to fill it |

### 1.3 The endpoint surfaces that decide a story

Every **endpoint** surface that appears as some story's AC-1 surface, mapped to the component that owns it and the unit that owns that component. All 15 are read from `components.md` §2 endpoint map — **no component is invented, and no endpoint is re-pathed**.

| Surface | Component | Unit | Stories it decides | Source |
|---------|-----------|------|--------------------|--------|
| `POST /api/auth/login` | **C-1** | **U-3** | E-06-S1, E-06-S2 | `components.md` §2 endpoint map, row C-1 |
| `GET /api/leave-types` | **C-3** | **U-3** | E-01-S1 | `components.md` §2 endpoint map, row C-3 |
| `GET /api/leave-requests` | **C-4** | **U-4** | E-03-S1, E-03-S10, E-06-S7 | `components.md` §2 endpoint map, row C-4 |
| `GET /api/leave-requests/:id` | **C-4** | **U-4** | E-03-S2, E-03-S3, E-03-S4, E-04-S6, E-06-S3, E-06-S15, E-06-S16 | `components.md` §2 endpoint map, row C-4 |
| `POST /api/leave-requests` | **C-4** | **U-4** | E-01-S3, E-01-S4, E-01-S6, E-02-S2, E-02-S3, E-02-S4, E-02-S5, E-03-S9 | `components.md` §2 endpoint map, row C-4 |
| `POST /api/leave-requests/preview` | **C-4** | **U-4** | E-02-S1, E-02-S6 | `components.md` §2 endpoint map, row C-4 |
| `POST /api/leave-requests/:id/cancel` | **C-4** | **U-4** | E-03-S6, E-03-S7 | `components.md` §2 endpoint map, row C-4 |
| `GET /api/balances` | **C-5** | **U-4** | E-01-S2 | `components.md` §2 endpoint map, row C-5 |
| `GET /api/manager/leave-requests` | **C-6** | **U-5** | E-04-S1, E-06-S4, E-06-S8 | `components.md` §2 endpoint map, row C-6 |
| `GET /api/manager/leave-requests/:id` | **C-6** | **U-5** | E-03-S5, E-04-S2, E-04-S3 | `components.md` §2 endpoint map, row C-6 |
| `POST .../approve` | **C-6** | **U-5** | E-04-S4, E-04-S7, E-04-S8, E-04-S9, E-04-S10, E-04-S11 | `POST /api/manager/leave-requests/:id/approve`, abbreviated |
| `POST .../reject` | **C-6** | **U-5** | E-04-S5 | `POST /api/manager/leave-requests/:id/reject`, abbreviated |
| `GET /api/hr/leave-requests` | **C-7** | **U-6** | E-06-S5, E-06-S10 | `components.md` §2 endpoint map, row C-7 |
| `GET /api/leave-requests/:id/letter` | **C-8** | **U-7** | E-05-S1 | `components.md` §2 endpoint map, row C-8 |
| `GET .../letter` | **C-8** | **U-7** | E-05-S2, E-05-S3, E-05-S4, E-05-S5, E-05-S6, E-05-S7, E-05-S8, E-06-S6 | the same route as the row above, abbreviated in the register |

**Three endpoint surfaces appear in the register but never as an AC-1 surface**, so no story is assigned by them: `POST .../cancel`, `GET /api/hr/leave-requests/:id`, `GET /api/hr/balances`. Each occurs only as a **later** criterion inside a story whose AC-1 surface is one of the rows above, so the assignment rule already places that story. Their checkpoints are carried in §2 with the story that owns them, unchanged — no checkpoint is dropped and no endpoint is left uncovered.

### 1.4 The five non-endpoint surfaces that decide a story, and how each was resolved

The register uses **eight** non-endpoint surfaces. **Only 5 of them ever appear as a story's AC-1 surface**, so only those 5 can decide an assignment. Each is resolved against the approved design, and each resolution cites an approved component or an approved SRS section.

| Surface | Stories decided by it | Resolved to | Why |
|---------|----------------------|-------------|-----|
| `*(seed)*` | E-01-S5, E-01-S7, E-06-S11, E-06-S14 | **C-14 → U-1** | The seed is not a runtime component — `components.md` C-1 records that the password policy is *"D-P1-19 and the seed, not a runtime component"*. The rows it creates are written through the six repositories C-14 owns, and the U-1 row of the plan already holds *"the repository layer, the entity mapping, the migration shapes"*. **Q3 answer adds that migration design and shape may be documented in U-1.** U-1 is the only unit that owns data |
| `*(storage)*` | E-06-S13 | **C-14 → U-1** | AC-1 of E-06-S13 examines the **stored** password value of a seeded account and requires it to be a hash. What is stored is the `User` row, and the shape and accessors of that row belong to C-14 — *"the repository layer, the entity mapping"*, per the U-1 row of the plan. No approved component owns storage except C-14 |
| `*(model)*` | E-03-S8 | **C-12 → U-2** | AC-1 of E-03-S8 proves that the status of a request is one of exactly four — **C-12 responsibility 1**, *"Hold the four statuses — `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED`"*. A model-shaped rule with no route is a **domain rule**, and the Q2 answer keeps the pure domain rules in one dedicated unit |
| `*(no route)*` | E-06-S12 | **C-1 → U-3** | SRS §2.6 names the routes that do not exist, and the first four are account-creation, role-change, password-reset and team-assignment — all auth-boundary absences. The own *"Does not own"* line of `components.md` C-1 places the account policy at *"D-P1-19 and the seed"*, and C-1 is the boundary that would expose the route |
| `*(web)*` | E-06-S9 | **W-1 … W-5 → U-8** | `components.md` §3 fixes the five `web/` components, and the Q4 answer makes `web/` **one** unit. The `Proves` column of the checkpoint names UX-04 and speaks of *"any page of the system"*, which is the `web/` part as a whole |

**The other three non-endpoint surfaces never decide a story.** `*(repo)*`, `*(runtime)*` and `*(model + API)*` appear only as **later** criteria inside stories whose AC-1 surface is an endpoint or one of the five above, so the assignment rule already places those stories. Their checkpoints are carried in §2 with the story that owns them, unchanged.

**Two of those three are deliberately left un-owned rather than given a component.** `*(repo)*` and `*(runtime)*` name the **code repository** and the **logs of the running application** — QA-244 and QA-245 prove that no plain-text password is committed, and QA-246 proves the logs hold no passwords or tokens (NFR-09). **No approved component owns logging or the committed contents of the repository**, so no component is cited for them and none is invented. They are carried with their stories and are not re-homed. The third, `*(model + API)*`, names two surfaces at once and appears only as a later criterion; its two rows (QA-171 and QA-230) are carried with the stories that own them.

### 1.5 Where the checkpoints run — Q5's approved rule, applied

**This section does not assign a story.** It records where the approved checkpoints are **executed**, which Q5's answer decides. Q5's answer, verbatim:

> *"Domain-rule checkpoints belong with their owning domain-rule unit and must run without a database or network. API-level and browser-level end-to-end checkpoints belong in U-9, built after the required units are ready. Each unit must also carry its own appropriate unit tests. Preserve the approved QA checkpoint definitions and traceability."*

Applied to the 261 numbered checkpoints:

| Kind | How many | Where it runs | Why |
|------|----------|---------------|-----|
| **Domain-rule checkpoints** | **2** — QA-090 and QA-150, the register's two `*(model)*` rows | **U-2 — Pure Domain Rules** | Q5's answer places them with their owning domain-rule unit, and they must run with no database and no network (NFR-15, mentor Test rule 2) |
| **Browser-level checkpoints** | **6** — QA-116 and QA-223 … QA-227, the register's `*(web)*` rows | **U-9 — End-to-End**, after U-8 | Q5's answer places browser-level end-to-end checkpoints in U-9 |
| **API-level checkpoints** | the remaining **253** | **U-9 — End-to-End**, after the units they exercise are ready | Q5's answer places API-level end-to-end checkpoints in U-9 |
| **Each unit's own unit tests** | additional to the 261 | **the unit itself** | Q5's answer — *"Each unit must also carry its own appropriate unit tests"*. These are new tests the unit writes for its own boundary conditions; they do **not** replace, renumber or redefine any of the 261 approved checkpoints |

**The 261 checkpoint definitions and their traceability are untouched.** Moving where a checkpoint *runs* is not moving what it *proves*: every `Proves` column, every test name and every criterion↔checkpoint pairing in §2 is verbatim from `qa-checkpoints.md`.

### 1.6 What the rule produces

| Unit | Stories | Share |
|------|---------|-------|
| **U-1 — Foundations and Data Access** | **5** | 8.6% |
| **U-2 — Pure Domain Rules** | **1** | 1.7% |
| **U-3 — Access and Accounts** | **4** | 6.9% |
| **U-4 — Employee Leave** | **23** | 39.7% |
| **U-5 — Manager Decisions** | **13** | 22.4% |
| **U-6 — HR Records** | **2** | 3.4% |
| **U-7 — Letters** | **9** | 15.5% |
| **U-8 — Web** | **1** | 1.7% |
| **U-9 — End-to-End** | **0** | — |
| | **58** | **100%** |

**Two results need stating plainly rather than being smoothed over.**

**U-9 holds no story.** That is a consequence of the approved map, not a gap in the assignment. U-9 is *"the `e2e/` suite and the cross-unit regression runs"* and the plan records it as **`*(not a component)*`**. It owns no component, so no story's AC-1 surface can resolve to it. What U-9 owns is the **execution** of the API-level and browser-level checkpoints, per Q5's answer — see `unit-of-work.md` §6.2. All 58 stories are assigned; U-9's share of the work is the regression suite, not a story.

**U-2 holds one story and a large validation load.** The four pure domain modules are exercised through the API-level checkpoints of the stories in U-4, U-5, U-6 and U-7 — the preview, the submission, the decision view and the letter all call the same `domain/` functions. Q5's answer places the **domain-rule checkpoints with U-2**, where they run with no database and no network (NFR-15). U-2's story count is therefore not a measure of its work.

---

## 2. The Story Map — All 58 Stories, Each In Exactly One Unit

Stories are grouped by unit in U-1 … U-9 order, and within a unit in story-id order. Each story carries its epic, its assignment basis, its story-level `Traces to:` line, every acceptance criterion with its own `Traces to:` line, and every QA checkpoint.

### U-1 — Foundations and Data Access

**5 stories.**

#### E-01-S5 — Have my leave year run from 1 January to 31 December

**Epic.** E-01 — Leave Types And Balances

*PRD capability group E-01 · Requirements FR-03, FR-09, FR-10 · Goals G-3 · Incident I-3*

**Assigned to U-1 — Foundations and Data Access.** Component **C-14**. AC-1's surface is `*(seed)*` and its `Proves` column names **SR-02** — a balance row's `leave_year` is the calendar year and the three key columns are unique together. That is the `LeaveBalance` **row shape**, which C-14 owns, and the rows themselves are created by the seed.

**Story traces to:** FR-10 · SR-02 · BR-2

**Acceptance criteria — 2.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given the leave year is the calendar year, when a balance row is created for 2028, then its leave year is **2028** and it covers 1 January to 31 December 2028. | SR-02 · FR-10 · BR-2 · D-P1-10 |
| **AC-2** | Given a request from 1 January 2029 to 31 January 2029, when it is submitted, then it draws on the **2029** balance and not on the 2028 balance. | SR-02 · FR-10 · BR-2 |

**QA checkpoints — 2.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-019** | AC-1 | `qa_e01_s5_leave_year_is_calendar_year` | SR-02 · FR-10 · D-P1-10 | *(seed)* |
| **QA-020** | AC-2 | `qa_e01_s5_request_draws_on_its_own_year_balance` | SR-02 · FR-10 | `POST /api/leave-requests` |

#### E-01-S7 — Start each new year with the opening balance, keeping last year's as history

**Epic.** E-01 — Leave Types And Balances

*PRD capability group E-01 · Requirements FR-03, FR-09, FR-10 · Goals G-3 · Incident I-3*

**Assigned to U-1 — Foundations and Data Access.** Component **C-14**. AC-1's surface is `*(seed)*` and its `Proves` column names **SR-06 · BR-6 · D-P1-07** — a new year's balance row starts at the fixed opening value. Those rows are the seed, written through C-14's `LeaveBalanceRepository`.

**Story traces to:** FR-10 · SR-06 · BR-6

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given the start of calendar year 2029, when a new year's balance row is created for an employee and leave type, then it starts at the fixed opening value — Annual 10, Sick 10, Casual 5. | SR-06 · BR-6 · FR-10 · D-P1-07 |
| **AC-2** | Given a 2028 balance that has been used down, when the 2029 balance is created, then the 2028 balance is unchanged. | SR-06 · FR-10 · BR-6 |
| **AC-3** | Given a request approved in 2028, when the employee's records are read in 2029, then that request is still retrievable. | SR-12 · SR-06 · FR-10 · FR-11 |
| **AC-4** | Given the opening balances shown to a user, when the balance is displayed, then it is labelled as an illustrative demo value rather than confirmed HR policy. | SR-06 · FR-03 · BR-6 · D-P1-07 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-026** | AC-1 | `qa_e01_s7_new_year_starts_at_opening_value` | SR-06 · BR-6 · D-P1-07 | *(seed)* |
| **QA-027** | AC-2 | `qa_e01_s7_prior_year_balance_unchanged` | SR-06 · FR-10 | *(seed)* |
| **QA-028** | AC-3 | `qa_e01_s7_previous_year_request_still_retrievable` | SR-12 · FR-11 | `GET /api/leave-requests` |
| **QA-029** | AC-4 | `qa_e01_s7_opening_balance_labelled_illustrative` | SR-06 · FR-03 · D-P1-07 | `GET /api/balances` |

#### E-06-S11 — Sign in with the seeded accounts and no others

**Epic.** E-06 — Access, Accounts And The Demo Dataset

*PRD capability group E-06 · Requirements FR-07, FR-08, FR-12, UX-04 · Goals G-2, G-3*

**Assigned to U-1 — Foundations and Data Access.** Component **C-14**. AC-1's surface is `*(seed)*` and its `Proves` column names **FR-08 · SR-17 · BR-17 · D-P1-19** — the seed holds exactly the seeded accounts and roles. Those are the `User` rows, created by the seed through C-14's `UserRepository`.

**Story traces to:** FR-08 · SR-17 · BR-17 · REL-1

**Acceptance criteria — 5.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given the seed has loaded one HR officer, eight managers and the demo employees, when the accounts are listed, then exactly those roles and counts are present. | FR-08 · SR-17 · BR-17 · D-P1-19 |
| **AC-2** | Given every seeded employee, when their record is read, then it names exactly one line manager. | SR-17 · REL-1 · BR-17 · FR-08 |
| **AC-3** | Given the seeded hierarchy, when it is read, then it forms a finite tree rooted at exactly one top manager whose `manager_id` is null. | SR-17 · REL-1 · INV-5a · D-P1-39 |
| **AC-4** | Given the HR officer's account, when it is read, then its `manager_id` is null. | SR-17 · REL-1 · BR-17 · FR-08 |
| **AC-5** | Given the demo seed data, when it is examined, then it contains **no leave request** from the single top manager. | D-P1-39 · SR-17 · REL-1 |

**QA checkpoints — 5.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-232** | AC-1 | `qa_e06_s11_seed_holds_exactly_the_seeded_accounts` | FR-08 · SR-17 · BR-17 · D-P1-19 | *(seed)* |
| **QA-233** | AC-2 | `qa_e06_s11_every_employee_has_exactly_one_manager` | SR-17 · REL-1 · BR-17 | *(seed)* |
| **QA-234** | AC-3 | `qa_e06_s11_hierarchy_is_a_finite_tree_with_one_root` | SR-17 · REL-1 · INV-5a | *(seed)* |
| **QA-235** | AC-4 | `qa_e06_s11_hr_officer_has_no_manager` | SR-17 · REL-1 · BR-17 | *(seed)* |
| **QA-236** | AC-5 | `qa_e06_s11_seed_has_no_top_manager_request` | D-P1-39 · SR-17 | *(seed)* |

#### E-06-S13 — Have my password stored only as a hash, never in plain text

**Epic.** E-06 — Access, Accounts And The Demo Dataset

*PRD capability group E-06 · Requirements FR-07, FR-08, FR-12, UX-04 · Goals G-2, G-3*

**Assigned to U-1 — Foundations and Data Access.** Component **C-14**. AC-1's surface is `*(storage)*` and its `Proves` column names **FR-08 · mentor Build 5** — a seeded account's stored password value is a hash. That is the `User` row's storage, which C-14 owns.

**Story traces to:** FR-08 · mentor Build 5 · mentor Build 6

**Acceptance criteria — 5.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a seeded account, when its stored password value is examined, then it is a hash and **not** the plain-text password. | FR-08 · mentor Build 5 · SRS §3.1 |
| **AC-2** | Given an account is created in the seed, then its password is at least **8 characters** long. | FR-08 · SRS §3.1 |
| **AC-3** | Given the seed data and the repository, when they are examined, then no plain-text password appears in either. | FR-08 · mentor Build 5 · NFR-05 |
| **AC-4** | Given the initial passwords, when their source is examined, then it is local environment configuration and the passwords are not committed or exposed in the README. | FR-08 · mentor Build 5 · NFR-05 |
| **AC-5** | Given the application's logs, when they are examined, then they hold no passwords and no tokens. | NFR-09 · BR-9 · mentor Build 10 |

**QA checkpoints — 5.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-242** | AC-1 | `qa_e06_s13_password_stored_as_a_hash` | FR-08 · mentor Build 5 | *(storage)* |
| **QA-243** | AC-2 | `qa_e06_s13_password_minimum_length_eight` | FR-08 · SRS §3.1 | *(seed)* |
| **QA-244** | AC-3 | `qa_e06_s13_no_plaintext_password_in_seed_or_repo` | FR-08 · mentor Build 5 · NFR-05 | *(repo)* |
| **QA-245** | AC-4 | `qa_e06_s13_initial_passwords_come_from_environment_only` | FR-08 · mentor Build 5 · NFR-05 | *(repo)* |
| **QA-246** | AC-5 | `qa_e06_s13_logs_hold_no_passwords_or_tokens` | NFR-09 · BR-9 · mentor Build 10 | *(runtime)* |

#### E-06-S14 — Have my team assignment fixed in the seed data, with no runtime change

**Epic.** E-06 — Access, Accounts And The Demo Dataset

*PRD capability group E-06 · Requirements FR-07, FR-08, FR-12, UX-04 · Goals G-2, G-3*

**Assigned to U-1 — Foundations and Data Access.** Component **C-14**. AC-1's surface is `*(seed)*` and its `Proves` column names **SR-17 · REL-1 · BR-17** — every account has a fixed manager. That is the seeded `manager_id` column on the `User` row, which C-14 owns.

**Story traces to:** FR-08 · SR-17 · REL-1 · BR-17

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given the seeded accounts, when the hierarchy is read, then every employee names exactly one line manager and every manager except the top one names one too. | SR-17 · REL-1 · BR-17 · FR-08 |
| **AC-2** | Given any signed-in role, when any route that would change a team assignment is called, then no such route is exposed. | SR-17 · FR-08 · D-P1-20 · SRS §2.6 |
| **AC-3** | Given a user's record, when it is read, then its `manager_id` is never equal to its own `id`. | INV-5a · SR-17 · REL-1 |
| **AC-4** | Given the HR officer is signed in, when they call a route that would write a team assignment, then it is refused with a **403** status code. | SR-16 · D-P1-20 · FR-08 · NFR-06 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-247** | AC-1 | `qa_e06_s14_every_account_has_a_fixed_manager` | SR-17 · REL-1 · BR-17 | *(seed)* |
| **QA-248** | AC-2 | `qa_e06_s14_no_team_assignment_change_route` | SR-17 · FR-08 · D-P1-20 | *(no route)* |
| **QA-249** | AC-3 | `qa_e06_s14_no_user_manages_themselves` | INV-5a · SR-17 · REL-1 | *(seed)* |
| **QA-250** | AC-4 | `qa_e06_s14_hr_write_to_assignment_403` | SR-16 · D-P1-20 · NFR-06 | *(no route)* |

### U-2 — Pure Domain Rules

**1 story.**

#### E-03-S8 — See my request kept with its four possible statuses

**Epic.** E-03 — Requests And Request Records

*PRD capability group E-03 · Requirements FR-04, FR-05, FR-11, FR-12, UX-04 · Goals G-1, G-3 · Incident I-2*

**Assigned to U-2 — Pure Domain Rules.** Component **C-12**. AC-1's surface is `*(model)*` and its `Proves` column names **SR-08 · BR-12 · D-P1-08** — a request's status is one of exactly four. That is C-12's first responsibility, *"Hold the four statuses — `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED`"*.

**Story traces to:** FR-11 · SR-08 · SR-12 · INV-9 · BR-12

**Acceptance criteria — 5.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a request is read, then its status is one of exactly four — **PENDING, APPROVED, REJECTED, CANCELLED**. | SR-08 · FR-11 · BR-12 · D-P1-08 |
| **AC-2** | Given a request is cancelled, when it is read later, then it is still retrievable with status **CANCELLED** and has not been deleted. | SR-12 · INV-9 · FR-11 · BR-12 |
| **AC-3** | Given a request is rejected, when it is read later, then it is still retrievable with status **REJECTED** and has not been deleted. | SR-12 · INV-9 · FR-11 · BR-12 |
| **AC-4** | Given the request list is read, when a cancelled request is listed, then it appears with status **CANCELLED**. | SR-12 · FR-11 · SR-08 |
| **AC-5** | Given any request in any status, when it is read, then the status reflects the request's current and final state. | SR-08 · INV-7 · FR-11 · SR-13 |

**QA checkpoints — 5.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-090** | AC-1 | `qa_e03_s8_exactly_four_statuses` | SR-08 · BR-12 · D-P1-08 | *(model)* |
| **QA-091** | AC-2 | `qa_e03_s8_cancelled_request_retained` | SR-12 · INV-9 · BR-12 | `GET /api/leave-requests/:id` |
| **QA-092** | AC-3 | `qa_e03_s8_rejected_request_retained` | SR-12 · INV-9 · BR-12 | `GET /api/leave-requests/:id` |
| **QA-093** | AC-4 | `qa_e03_s8_cancelled_listed_with_status` | SR-12 · SR-08 | `GET /api/leave-requests` |
| **QA-094** | AC-5 | `qa_e03_s8_status_is_current_and_final` | SR-08 · INV-7 | `GET /api/leave-requests/:id` |

### U-3 — Access and Accounts

**4 stories.**

#### E-01-S1 — See the fixed list of leave types

**Epic.** E-01 — Leave Types And Balances

*PRD capability group E-01 · Requirements FR-03, FR-09, FR-10 · Goals G-3 · Incident I-3*

**Assigned to U-3 — Access and Accounts.** Component **C-3**. AC-1's surface is `GET /api/leave-types`, served by C-3.

**Story traces to:** FR-09 · SR-11 · BR-11

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given the seeded database holds exactly three leave types, when Rumana opens the leave-type list, then she sees exactly three entries — Annual Leave, Sick Leave and Casual Leave. | SR-11 · FR-09 · BR-11 |
| **AC-2** | Given any signed-in user, when they call the leave-type list endpoint, then the request is answered with the three types and a **200** status code. | SR-11 · NFR-07 · FR-09 |
| **AC-3** | Given a request to the leave-type list endpoint with no valid access token, when it is called, then it is refused with a **401** status code. | SR-11 · NFR-07 · NFR-13 |
| **AC-4** | Given the three seeded leave types, when any route is called that would create, rename or modify a leave type, then no such route is exposed and the types remain exactly three. | SR-11 · BR-11 · D-P1-06, D-P1-12 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-001** | AC-1 | `qa_e01_s1_exactly_three_leave_types` | SR-11 · BR-11 · FR-09 | `GET /api/leave-types` |
| **QA-002** | AC-2 | `qa_e01_s1_leave_types_return_200` | SR-11 · NFR-07 | `GET /api/leave-types` |
| **QA-003** | AC-3 | `qa_e01_s1_leave_types_unauthenticated_401` | SR-15 · NFR-07 | `GET /api/leave-types` |
| **QA-004** | AC-4 | `qa_e01_s1_no_leave_type_mutation_route` | SR-11 · BR-11 · D-P1-06 | *(no route)* |

#### E-06-S1 — Sign in with email and password

**Epic.** E-06 — Access, Accounts And The Demo Dataset

*PRD capability group E-06 · Requirements FR-07, FR-08, FR-12, UX-04 · Goals G-2, G-3*

**Assigned to U-3 — Access and Accounts.** Component **C-1**. AC-1's surface is `POST /api/auth/login`, served by C-1.

**Story traces to:** FR-07 · SR-15 · BR-15

**Acceptance criteria — 5.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a seeded account's correct email and password, when they are submitted to the login endpoint, then it is answered with a **200** status code and an access token. | SR-15 · FR-07 · BR-15 |
| **AC-2** | Given a correct email with a wrong password, when they are submitted, then the request is refused with a **401** status code and **no** token is issued. | NFR-07 · FR-07 · mentor Build 7 |
| **AC-3** | Given a malformed login body, when it is submitted, then the request is refused with a **422** status code naming the bad field. | NFR-07 · FR-07 · mentor Build 7 |
| **AC-4** | Given a signed-in user's details, when the login response is read, then it carries the user's identity and their role. | SR-15 · FR-07 · BR-15 |
| **AC-5** | Given a seeded account whose `is_active` value is **false**, when its correct email and password are submitted to the login endpoint, then the request is refused with the **same 401 status code** as for invalid credentials and **no** token is issued. | SR-15 · FR-07 · NFR-07 · **D-P1-41** |

**QA checkpoints — 10.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-188** | AC-1 | `qa_e06_s1_login_with_correct_credentials_200` | SR-15 · FR-07 · BR-15 | `POST /api/auth/login` |
| **QA-189** | AC-2 | `qa_e06_s1_login_wrong_password_401` | NFR-07 · FR-07 | `POST /api/auth/login` |
| **QA-190** | AC-3 | `qa_e06_s1_login_malformed_body_422` | NFR-07 · FR-07 | `POST /api/auth/login` |
| **QA-191** | AC-4 | `qa_e06_s1_login_response_carries_identity_and_role` | SR-15 · FR-07 | `POST /api/auth/login` |
| **QA-192a** | *(§6 — the inactive-account contract; not an acceptance criterion)* | `qa_e06_s1_login_inactive_account_401` | **Every new login attempt for an inactive account is blocked with 401** (D-P1-41) | `POST /api/auth/login` |
| **QA-192b** | *(§6 — the inactive-account contract; not an acceptance criterion)* | `qa_e06_s1_inactive_existing_token_still_works_until_expiry` | A token issued **before** deactivation stays effective until its normal expiry (D-P1-42) | `GET /api/leave-requests` |
| **QA-192c** | *(§6 — the inactive-account contract; not an acceptance criterion)* | `qa_e06_s1_inactive_leave_actions_continue_under_the_same_role` | Leave-related actions continue while the token remains valid, **where the existing role already permits them** (D-P1-42) | `POST /api/leave-requests` |
| **QA-192d** | *(§6 — the inactive-account contract; not an acceptance criterion)* | `qa_e06_s1_inactive_visibility_is_unchanged` | An inactive user remains visible in the manager's pending list and in decider information (D-P1-42) | `GET /api/manager/leave-requests` |
| **QA-192e** | *(§6 — the inactive-account contract; not an acceptance criterion)* | `qa_e06_s1_inactive_user_letter_stays_owner_only` | Letters stay owner-only; deactivation widens no boundary (D-P1-42; SR-19, SR-16) | `GET /api/leave-requests/:id/letter` |
| **QA-261** | AC-5 | `qa_e06_s1_login_inactive_account_401_no_token` | SR-15 · FR-07 · NFR-07 · **D-P1-41** | `POST /api/auth/login` |

#### E-06-S2 — Have my role read from my account, not chosen at sign-in

**Epic.** E-06 — Access, Accounts And The Demo Dataset

*PRD capability group E-06 · Requirements FR-07, FR-08, FR-12, UX-04 · Goals G-2, G-3*

**Assigned to U-3 — Access and Accounts.** Component **C-1**. AC-1's surface is `POST /api/auth/login`, served by C-1.

**Story traces to:** FR-07 · SR-15 · REL-4

**Acceptance criteria — 5.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Rumana signs in, when the login response is read, then the role shown is **EMPLOYEE** — the role stored on her account record. | SR-15 · REL-4 · FR-07 · D-P1-18 |
| **AC-2** | Given Tanvir Hasan signs in, when the login response is read, then the role shown is **MANAGER**. | SR-15 · REL-4 · FR-07 · D-P1-18 |
| **AC-3** | Given Nusrat Jahan signs in, when the login response is read, then the role shown is **HR_OFFICER**. | SR-15 · REL-4 · FR-07 · D-P1-18 |
| **AC-4** | Given the login request body carries a role field, when the request is submitted, then the role field is ignored and the role comes from the account record. | SR-15 · REL-4 · FR-07 · D-P1-18 |
| **AC-5** | Given a signed-in user, when any route that would set or change a role is called, then no such route is exposed. | SR-15 · BR-15 · FR-07 · SRS §2.6 |

**QA checkpoints — 5.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-192** | AC-1 | `qa_e06_s2_employee_role_read_from_account` | SR-15 · REL-4 · D-P1-18 | `POST /api/auth/login` |
| **QA-193** | AC-2 | `qa_e06_s2_manager_role_read_from_account` | SR-15 · REL-4 · D-P1-18 | `POST /api/auth/login` |
| **QA-194** | AC-3 | `qa_e06_s2_hr_officer_role_read_from_account` | SR-15 · REL-4 · D-P1-18 | `POST /api/auth/login` |
| **QA-195** | AC-4 | `qa_e06_s2_role_in_request_body_is_ignored` | SR-15 · REL-4 · D-P1-18 | `POST /api/auth/login` |
| **QA-196** | AC-5 | `qa_e06_s2_no_route_sets_a_role` | SR-15 · BR-15 · SRS §2.6 | *(no route)* |

#### E-06-S12 — Be refused any attempt to create an account or change a role

**Epic.** E-06 — Access, Accounts And The Demo Dataset

*PRD capability group E-06 · Requirements FR-07, FR-08, FR-12, UX-04 · Goals G-2, G-3*

**Assigned to U-3 — Access and Accounts.** Component **C-1**. AC-1's surface is `*(no route)*` and its `Proves` column names **FR-08 · D-P1-19 · BR-15** — no account-creation route is exposed. SRS §2.6 places that absence at the auth boundary, and C-1's own *"Does not own"* line records that the password policy is *"D-P1-19 and the seed, not a runtime component"*.

**Story traces to:** FR-07 · FR-08 · SR-15 · BR-15

**Acceptance criteria — 5.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given any signed-in role, when any account-creation route is called, then no such route is exposed and the request is refused with a **404** status code. | FR-08 · D-P1-19 · BR-15 · SRS §2.6 |
| **AC-2** | Given any signed-in role, when any route that would set or change a role is called, then no such route is exposed and the request is refused with a **404** status code. | SR-15 · FR-07 · BR-15 · SRS §2.6 |
| **AC-3** | Given any signed-in role, when any password-reset route is called, then no such route is exposed. | FR-08 · D-P1-19 · SRS §2.6 |
| **AC-4** | Given any signed-in role, when any route that would manage a team assignment is called, then no such route is exposed. | FR-08 · D-P1-20 · SR-17 · SRS §2.6 |
| **AC-5** | Given the seeded accounts are unchanged, when they are listed, then their count and roles are unchanged. | FR-08 · SR-17 · BR-17 · D-P1-19 |

**QA checkpoints — 5.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-237** | AC-1 | `qa_e06_s12_no_account_creation_route` | FR-08 · D-P1-19 · BR-15 | *(no route)* |
| **QA-238** | AC-2 | `qa_e06_s12_no_role_change_route` | SR-15 · FR-07 · BR-15 | *(no route)* |
| **QA-239** | AC-3 | `qa_e06_s12_no_password_reset_route` | FR-08 · D-P1-19 | *(no route)* |
| **QA-240** | AC-4 | `qa_e06_s12_no_team_assignment_route` | FR-08 · D-P1-20 · SR-17 | *(no route)* |
| **QA-241** | AC-5 | `qa_e06_s12_seeded_accounts_unchanged` | FR-08 · SR-17 · D-P1-19 | *(seed)* |

### U-4 — Employee Leave

**23 stories.**

#### E-01-S2 — See my balance per leave type per leave year

**Epic.** E-01 — Leave Types And Balances

*PRD capability group E-01 · Requirements FR-03, FR-09, FR-10 · Goals G-3 · Incident I-3*

**Assigned to U-4 — Employee Leave.** Component **C-5**. AC-1's surface is `GET /api/balances`, served by C-5.

**Story traces to:** FR-03 · SR-02 · BR-2 · INV-2

**Acceptance criteria — 5.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Rumana holds an Annual Leave balance of 10 days and a Casual Leave balance of 5 days for leave year 2028, when she opens her balances, then she sees those two balances, each labelled with its leave type and its leave year. | SR-02 · FR-03 · BR-2 · INV-2 |
| **AC-2** | Given a balance row for a leave type and a calendar year, when the balances are read, then the remaining value shown is **opening days minus used days** for that exact leave type and calendar year. | SR-02 · INV-2 · FR-03 |
| **AC-3** | Given a signed-in employee, when they call the balances endpoint, then it is answered with their own balances and a **200** status code. | SR-02 · NFR-07 · FR-03 |
| **AC-4** | Given a signed-in user with no valid access token, when the balances endpoint is called, then it is refused with a **401** status code. | SR-02 · NFR-07 · SR-14 |
| **AC-5** | Given Rumana holds a balance for 2028, when she opens the balances, then no balance row is shown for a leave type and calendar year she does not hold one for. | INV-2 · SR-02 · FR-03 |

**QA checkpoints — 5.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-005** | AC-1 | `qa_e01_s2_balance_per_type_per_year` | SR-02 · FR-03 · INV-2 | `GET /api/balances` |
| **QA-006** | AC-2 | `qa_e01_s2_remaining_is_opening_minus_used` | SR-02 · INV-2 | `GET /api/balances` |
| **QA-007** | AC-3 | `qa_e01_s2_balances_return_200` | SR-02 · NFR-07 | `GET /api/balances` |
| **QA-008** | AC-4 | `qa_e01_s2_balances_unauthenticated_401` | SR-02 · NFR-07 | `GET /api/balances` |
| **QA-009** | AC-5 | `qa_e01_s2_no_balance_for_unheld_combination` | INV-2 · SR-02 | `GET /api/balances` |

#### E-01-S3 — Have my balance move only when a request is approved

**Epic.** E-01 — Leave Types And Balances

*PRD capability group E-01 · Requirements FR-03, FR-09, FR-10 · Goals G-3 · Incident I-3*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `POST /api/leave-requests`, served by C-4.

**Story traces to:** FR-03 · SR-03 · INV-8 · BR-3 · A-4

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Rumana has 10 Annual Leave days in 2028 and 0 used, when she submits a request for 3 working days, then her 2028 Annual Leave balance still shows 10 days left. | SR-03 · INV-8 · FR-03 · BR-3 |
| **AC-2** | Given Rumana has 10 Annual Leave days in 2028 and 0 used, when her manager rejects that request, then her 2028 Annual Leave balance still shows 10 days left. | SR-03 · INV-8 · FR-03 · A-4 |
| **AC-3** | Given Rumana has 10 Annual Leave days in 2028 and 0 used, when she cancels that pending request, then her 2028 Annual Leave balance still shows 10 days left. | SR-03 · INV-8 · FR-03 · A-4 |
| **AC-4** | Given Rumana has 10 Annual Leave days in 2028 and 0 used, when her manager approves that 3-working-day request, then her 2028 Annual Leave balance shows **7** days left. | SR-03 · INV-8 · FR-03 · BR-3 · A-4 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-010** | AC-1 | `qa_e01_s3_submission_does_not_move_balance` | SR-03 · INV-8 | `POST /api/leave-requests` |
| **QA-011** | AC-2 | `qa_e01_s3_rejection_does_not_move_balance` | SR-03 · INV-8 | `POST .../reject` |
| **QA-012** | AC-3 | `qa_e01_s3_cancellation_does_not_move_balance` | SR-03 · INV-8 | `POST .../cancel` |
| **QA-013** | AC-4 | `qa_e01_s3_approval_moves_balance_by_working_days` | SR-03 · INV-8 · A-4 | `POST .../approve` |

#### E-01-S4 — Be refused a request longer than my balance

**Epic.** E-01 — Leave Types And Balances

*PRD capability group E-01 · Requirements FR-03, FR-09, FR-10 · Goals G-3 · Incident I-3*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `POST /api/leave-requests`, served by C-4.

**Story traces to:** FR-03 · SR-04 · INV-3 · BR-4 · A-4

**Acceptance criteria — 5.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Rumana has 3 Annual Leave days left in 2028, when she submits a request for 4 working days, then the submission is refused with a **409** status code. | SR-04 · FR-03 · INV-3 · BR-4 · **D-P1-40** |
| **AC-2** | Given Rumana has 3 Annual Leave days left in 2028 and a request for 4 working days has been refused at submission, when her 2028 Annual Leave balance is read, then it still shows **3** days left and no days were reserved. | SR-03 · SR-04 · INV-8 · FR-03 |
| **AC-3** | Given a request is refused at submission because the working days exceed the balance, when the refusal is returned, then it names insufficient balance as the reason. | SR-04 · FR-03 · NFR-07 |
| **AC-4** | Given Rumana has 3 Annual Leave days left in 2028 and 0 used, when her manager approves a 4-working-day request for her, then the approval is refused with a **409** status code. | SR-04 · FR-03 · INV-3 · BR-4 · A-4 |
| **AC-5** | Given an approval is refused because the balance is insufficient, when the employee's balance is read afterwards, then it is unchanged. | SR-03 · INV-3 · INV-8 · SR-04 |

**QA checkpoints — 5.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-014** | AC-1 | `qa_e01_s4_over_balance_refused_at_submission_409` | SR-04 · INV-3 · BR-4 · **D-P1-40** | `POST /api/leave-requests` |
| **QA-015** | AC-2 | `qa_e01_s4_over_balance_reserves_nothing` | SR-03 · SR-04 · INV-8 | `POST /api/leave-requests` |
| **QA-016** | AC-3 | `qa_e01_s4_over_balance_refusal_names_reason` | SR-04 · NFR-07 | `POST /api/leave-requests` |
| **QA-017** | AC-4 | `qa_e01_s4_over_balance_refused_at_approval_409` | SR-04 · INV-3 · A-4 | `POST .../approve` |
| **QA-018** | AC-5 | `qa_e01_s4_balance_unchanged_after_refused_approval` | SR-03 · INV-3 · INV-8 | `POST .../approve` |

#### E-01-S6 — Have my request split across the years it touches

**Epic.** E-01 — Leave Types And Balances

*PRD capability group E-01 · Requirements FR-03, FR-09, FR-10 · Goals G-3 · Incident I-3*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `POST /api/leave-requests`, served by C-4.

**Story traces to:** FR-10 · SR-05 · REL-6 · INV-1 · INV-2 · BR-5

**Acceptance criteria — 5.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given the seeded employee has 10 Annual Leave days in leave year 2028 and 10 in 2029, when they submit a request from 28 December 2028 to 3 January 2029, then the request is split into 2 working days in 2028 and 3 working days in 2029 — **5 in total**. | SR-01, INV-1 · FR-10 · BRD A-1 · SRS §6.2 |
| **AC-2** | Given a request that does not cross the year end, when its split is read, then it has exactly one portion row. | REL-6 · INV-1 · SR-05 |
| **AC-3** | Given a request split into two portions, when the split rows are read, then the sum of their working days equals the request's own working days. | INV-1 · SR-05 · FR-10 |
| **AC-4** | Given a request split into two portions, when each portion is read, then each portion names the balance of the employee's own leave type and that portion's calendar year. | REL-6, REL-7, INV-2 · SR-05 · FR-10 |
| **AC-5** | Given a request that does not cross the year end, when the request is approved, then only one year is touched by the deduction. | SR-05 · SR-03 · INV-8 · FR-10 |

**QA checkpoints — 5.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-021** | AC-1 | `qa_e01_s6_year_crossing_split_2_and_3_2028` | SR-01, INV-1 · FR-10 · SRS §6.2 | `POST /api/leave-requests` |
| **QA-022** | AC-2 | `qa_e01_s6_single_year_request_has_one_split_row` | REL-6 · INV-1 | `GET /api/leave-requests/:id` |
| **QA-023** | AC-3 | `qa_e01_s6_split_sums_to_request_working_days` | INV-1 · SR-05 | `GET /api/leave-requests/:id` |
| **QA-024** | AC-4 | `qa_e01_s6_each_portion_names_its_own_balance` | REL-6, REL-7, INV-2 | `GET /api/leave-requests/:id` |
| **QA-025** | AC-5 | `qa_e01_s6_single_year_approval_touches_one_year` | SR-05 · SR-03 · INV-8 | `POST .../approve` |

#### E-02-S1 — Preview my working days and balance left before sending

**Epic.** E-02 — Applying For Leave

*PRD capability group E-02 · Requirements FR-01, UX-01, UX-02 · Goals G-1 · Incident I-1*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `POST /api/leave-requests/preview`, served by C-4.

**Story traces to:** FR-01 · UX-01 · SR-01 · BR-1 · A-1 · I-1

**Acceptance criteria — 7.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Rumana picks Thursday 28 December 2028 and Monday 3 January 2029 for an Annual Leave request, when the preview is requested, then it shows **3 working days** for a request that starts on 28 December 2028 — Friday 29 December and Saturday 30 December are not counted. | SR-01 · FR-01 · UX-01 · BR-1 · **I-1** |
| **AC-2** | Given Rumana has 10 Annual Leave days in 2028 and 0 used, when the preview is requested for a 3-working-day range in 2028, then it shows the balance left after it — **7 days**. | UX-01 · FR-03 · BR-1 · A-1 |
| **AC-3** | Given the preview is requested, when the response is returned, then it names the working days and the balance left, and creates **no** leave request. | UX-01 · FR-01 · SR-03 |
| **AC-4** | Given both dates are picked, when the preview is requested, then the working days and balance left are shown without the request being sent. | UX-01 · FR-01 |
| **AC-5** | Given the same date range is previewed and then submitted, when both are compared, then they show the same working-day count. | SR-01 · FR-01 · INV-1 |
| **AC-6** | Given a preview request with no valid access token, when it is called, then it is refused with a **401** status code. | NFR-07 · FR-01 · SR-15 |
| **AC-7** | Given a preview request with a missing end date, when it is called, then it is refused with a **422** status code naming `end_date`. | NFR-07 · UX-02 · FR-01 |

**QA checkpoints — 7.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-030** | AC-1 | `qa_e02_s1_weekend_excluded_from_preview` | SR-01 · FR-01 · UX-01 · **I-1** | `POST /api/leave-requests/preview` |
| **QA-031** | AC-2 | `qa_e02_s1_preview_shows_balance_left` | UX-01 · FR-03 · A-1 | `POST /api/leave-requests/preview` |
| **QA-032** | AC-3 | `qa_e02_s1_preview_creates_no_request` | UX-01 · SR-03 | `POST /api/leave-requests/preview` |
| **QA-033** | AC-4 | `qa_e02_s1_preview_appears_once_both_dates_picked` | UX-01 · FR-01 | `POST /api/leave-requests/preview` |
| **QA-034** | AC-5 | `qa_e02_s1_preview_and_submit_agree` | SR-01 · INV-1 | `POST /api/leave-requests/preview` |
| **QA-035** | AC-6 | `qa_e02_s1_preview_unauthenticated_401` | NFR-07 · SR-15 | `POST /api/leave-requests/preview` |
| **QA-036** | AC-7 | `qa_e02_s1_preview_missing_end_date_422` | NFR-07 · UX-02 | `POST /api/leave-requests/preview` |

#### E-02-S2 — Submit a request with type, dates and reason

**Epic.** E-02 — Applying For Leave

*PRD capability group E-02 · Requirements FR-01, UX-01, UX-02 · Goals G-1 · Incident I-1*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `POST /api/leave-requests`, served by C-4.

**Story traces to:** FR-01 · SR-01 · INV-1

**Acceptance criteria — 6.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Rumana submits an Annual Leave request from 3 January 2029 to 5 January 2029 with a reason, when the request is accepted, then it is created with status **PENDING** and a recorded working-day count of **3**. | FR-01 · SR-01 · INV-1 |
| **AC-2** | Given a request is created, when it is read back, then it carries the leave type, the start date, the end date and the reason. | FR-01 · SR-01 · REL-3 |
| **AC-3** | Given a request is created, when it is read back, then its working-day count excludes Friday and Saturday. | SR-01 · FR-01 · NFR-11 |
| **AC-4** | Given a valid submission, when it is accepted, then the response carries a **201** status code. | FR-01 · NFR-07 |
| **AC-5** | Given a submission with no valid access token, when it is called, then it is refused with a **401** status code. | NFR-07 · FR-01 · SR-15 |
| **AC-6** | Given a submission with an end date earlier than the start date, when it is called, then it is refused with a **422** status code naming `end_date`. | NFR-07 · UX-02 · SRS §3.3 |

**QA checkpoints — 6.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-037** | AC-1 | `qa_e02_s2_submission_creates_pending_request` | FR-01 · SR-01 · INV-1 | `POST /api/leave-requests` |
| **QA-038** | AC-2 | `qa_e02_s2_request_carries_type_dates_reason` | FR-01 · REL-3 | `GET /api/leave-requests/:id` |
| **QA-039** | AC-3 | `qa_e02_s2_working_days_exclude_friday_saturday` | SR-01 · NFR-11 | `POST /api/leave-requests` |
| **QA-040** | AC-4 | `qa_e02_s2_valid_submission_returns_201` | FR-01 · NFR-07 | `POST /api/leave-requests` |
| **QA-041** | AC-5 | `qa_e02_s2_submission_unauthenticated_401` | NFR-07 · SR-15 | `POST /api/leave-requests` |
| **QA-042** | AC-6 | `qa_e02_s2_end_date_before_start_date_422` | NFR-07 · UX-02 | `POST /api/leave-requests` |

#### E-02-S3 — See an error beside the field that caused it, keeping what I typed

**Epic.** E-02 — Applying For Leave

*PRD capability group E-02 · Requirements FR-01, UX-01, UX-02 · Goals G-1 · Incident I-1*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `POST /api/leave-requests`, served by C-4.

**Story traces to:** UX-02 · NFR-07

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Rumana has typed a reason of "Fever — going to the doctor", when she enters an end date earlier than the start date and submits, then the error appears beside the end-date field and the message reads in plain words that the end date must be on or after the start date. | UX-02 · NFR-07 |
| **AC-2** | Given a submission is refused with a **422**, when the form is re-read, then the typed reason, the chosen leave type and the typed dates are all still there. | UX-02 · NFR-07 |
| **AC-3** | Given a submission is refused with a **422**, when the response is read, then it names the offending field rather than returning a general failure. | UX-02 · NFR-07 |
| **AC-4** | Given a submission is refused, when the error is returned, then it is a clear message and **never** a crash or a stack trace. | NFR-07 · BR-9 · mentor Build 7 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-043** | AC-1 | `qa_e02_s3_error_beside_offending_field` | UX-02 · NFR-07 | `POST /api/leave-requests` |
| **QA-044** | AC-2 | `qa_e02_s3_form_keeps_what_was_typed` | UX-02 · NFR-07 | `POST /api/leave-requests` |
| **QA-045** | AC-3 | `qa_e02_s3_422_names_the_bad_field` | UX-02 · NFR-07 | `POST /api/leave-requests` |
| **QA-046** | AC-4 | `qa_e02_s3_error_is_never_a_stack_trace` | NFR-07 · BR-9 | `POST /api/leave-requests` |

#### E-02-S4 — Be refused a request longer than my balance, and told why

**Epic.** E-02 — Applying For Leave

*PRD capability group E-02 · Requirements FR-01, UX-01, UX-02 · Goals G-1 · Incident I-1*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `POST /api/leave-requests`, served by C-4.

**Story traces to:** FR-03 · SR-04 · A-4 · I-3

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Rumana has 3 Annual Leave days left in 2028, when she submits a request for 4 working days, then the submission is refused with a **409** status code. | SR-04 · FR-03 · INV-3 · BR-4 · **D-P1-40** |
| **AC-2** | Given a submission is refused because the working days exceed the balance, when the response body is read, then it names insufficient balance as the reason. | SR-04 · FR-03 · NFR-07 · A-4 |
| **AC-3** | Given Rumana has 3 Annual Leave days left in 2028, when her 4-working-day submission is refused, then her balance still shows **3** days left and no days are reserved. | SR-03 · SR-04 · INV-8 · FR-03 |
| **AC-4** | Given a request within the balance is submitted by the same employee on the same dates, then it is accepted — the refusal is caused by the balance and not by the request itself. | SR-04 · FR-03 · A-4 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-047** | AC-1 | `qa_e02_s4_over_balance_submission_409` | SR-04 · INV-3 · BR-4 · **I-3** | `POST /api/leave-requests` |
| **QA-048** | AC-2 | `qa_e02_s4_over_balance_submission_names_reason` | SR-04 · NFR-07 | `POST /api/leave-requests` |
| **QA-049** | AC-3 | `qa_e02_s4_over_balance_submission_reserves_nothing` | SR-03 · SR-04 | `POST /api/leave-requests` |
| **QA-050** | AC-4 | `qa_e02_s4_within_balance_request_accepted` | SR-04 · A-4 | `POST /api/leave-requests` |

#### E-02-S5 — Be refused a request that overlaps another of mine, and told why

**Epic.** E-02 — Applying For Leave

*PRD capability group E-02 · Requirements FR-01, UX-01, UX-02 · Goals G-1 · Incident I-1*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `POST /api/leave-requests`, served by C-4.

**Story traces to:** FR-04 · SR-07 · INV-4 · A-5 · I-2

**Acceptance criteria — 5.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Rumana holds an approved Annual Leave request from 3 January 2029 to 7 January 2029, when she submits a request from 5 January 2029 to 9 January 2029, then the submission is refused with a **409** status code. | SR-07 · FR-04 · INV-4 · BR-7 · **I-2** |
| **AC-2** | Given Rumana holds an approved request ending 7 January 2029, when she submits a request starting on **7 January 2029** — the last day of the approved one — then the submission is refused with a **409** status code. | SR-07 · FR-04 · INV-4 · A-5 · **I-2** |
| **AC-3** | Given a submission is refused for overlap, when the response body is read, then it names the overlapping request as the reason. | SR-07 · FR-04 · NFR-07 · A-5 |
| **AC-4** | Given Rumana holds an approved request from 3 January 2029 to 7 January 2029, when she submits a request from 8 January 2029 to 10 January 2029, then it is accepted — the refusal is caused by the overlap and not by the request itself. | SR-07 · FR-04 · A-5 |
| **AC-5** | Given a submission is refused for overlap, when the employee's balances are read, then no days were reserved or moved. | SR-03 · SR-07 · INV-8 · FR-03 |

**QA checkpoints — 5.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-051** | AC-1 | `qa_e02_s5_overlap_refused_409` | SR-07 · INV-4 · BR-7 · **I-2** | `POST /api/leave-requests` |
| **QA-052** | AC-2 | `qa_e02_s5_overlap_on_last_day_refused_409` | SR-07 · INV-4 · A-5 · **I-2** | `POST /api/leave-requests` |
| **QA-053** | AC-3 | `qa_e02_s5_overlap_refusal_names_reason` | SR-07 · NFR-07 | `POST /api/leave-requests` |
| **QA-054** | AC-4 | `qa_e02_s5_non_overlapping_request_accepted` | SR-07 · A-5 | `POST /api/leave-requests` |
| **QA-055** | AC-5 | `qa_e02_s5_overlap_refusal_moves_no_days` | SR-03 · SR-07 · INV-8 | `POST /api/leave-requests` |

#### E-02-S6 — See my year-crossing request split into one portion per leave year before sending it

**Epic.** E-02 — Applying For Leave

*PRD capability group E-02 · Requirements FR-01, UX-01, UX-02 · Goals G-1 · Incident I-1*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `POST /api/leave-requests/preview`, served by C-4.

**Story traces to:** FR-10 · SR-02 · REL-6 · INV-1

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Rumana has 10 Annual Leave days in 2028 and 10 in 2029, when she previews a request from 28 December 2028 to 3 January 2029, then the preview shows **2 working days in 2028** and **3 working days in 2029**. | SR-01, INV-1, REL-6 · FR-10 · SRS §6.2 |
| **AC-2** | Given a preview of a request that does not cross the year end, then the preview shows a single portion for one leave year. | REL-6 · SR-02 · FR-10 |
| **AC-3** | Given a year-crossing request is submitted, when its split is read, then it holds one portion row per calendar year the request touches. | REL-6 · INV-1 · FR-10 |
| **AC-4** | Given a request within the balance in every year it touches is submitted, then it is accepted — the split itself is not a refusal. | SR-05 · FR-10 · BR-5 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-056** | AC-1 | `qa_e02_s6_preview_shows_year_split` | SR-01, INV-1, REL-6 · SRS §6.2 | `POST /api/leave-requests/preview` |
| **QA-057** | AC-2 | `qa_e02_s6_single_year_preview_shows_one_portion` | REL-6 · SR-02 | `POST /api/leave-requests/preview` |
| **QA-058** | AC-3 | `qa_e02_s6_submitted_year_crossing_holds_split_rows` | REL-6 · INV-1 | `GET /api/leave-requests/:id` |
| **QA-059** | AC-4 | `qa_e02_s6_split_alone_is_not_a_refusal` | SR-05 · BR-5 | `POST /api/leave-requests` |

#### E-03-S1 — See my own requests, paged and filtered

**Epic.** E-03 — Requests And Request Records

*PRD capability group E-03 · Requirements FR-04, FR-05, FR-11, FR-12, UX-04 · Goals G-1, G-3 · Incident I-2*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `GET /api/leave-requests`, served by C-4.

**Story traces to:** FR-11 · FR-12 · SR-12 · REL-2

**Acceptance criteria — 5.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Rumana holds three requests, when she opens her request list, then all three are listed and no one else's request appears. | SR-12 · FR-11 · SR-14 · REL-2 |
| **AC-2** | Given Rumana holds requests in more than one status, when she filters the list by status, then only the requests with the chosen status are returned. | FR-12 · SR-12 · mentor Build 8 |
| **AC-3** | Given Rumana holds more requests than fit on one page, when she opens her request list, then the list is paged and the response names the total and the page. | FR-12 · mentor Build 8 · SR-12 |
| **AC-4** | Given a signed-in employee, when they call the request-list endpoint, then it is answered with **200** status code. | FR-12 · NFR-07 |
| **AC-5** | Given a request to the request-list endpoint with no valid access token, when it is called, then it is refused with a **401** status code. | NFR-07 · NFR-13 · SR-15 |

**QA checkpoints — 5.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-060** | AC-1 | `qa_e03_s1_list_shows_only_my_requests` | SR-12 · SR-14 · REL-2 | `GET /api/leave-requests` |
| **QA-061** | AC-2 | `qa_e03_s1_list_filtered_by_status` | FR-12 · mentor Build 8 | `GET /api/leave-requests` |
| **QA-062** | AC-3 | `qa_e03_s1_list_is_paged` | FR-12 · mentor Build 8 | `GET /api/leave-requests` |
| **QA-063** | AC-4 | `qa_e03_s1_list_returns_200` | FR-12 · NFR-07 | `GET /api/leave-requests` |
| **QA-064** | AC-5 | `qa_e03_s1_list_unauthenticated_401` | NFR-07 · SR-15 | `GET /api/leave-requests` |

#### E-03-S2 — Open one request and see its working days

**Epic.** E-03 — Requests And Request Records

*PRD capability group E-03 · Requirements FR-04, FR-05, FR-11, FR-12, UX-04 · Goals G-1, G-3 · Incident I-2*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `GET /api/leave-requests/:id`, served by C-4.

**Story traces to:** FR-11 · SR-01

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Rumana holds a request from 3 January 2029 to 5 January 2029, when she opens it, then it shows **3 working days**. | SR-01 · FR-11 · NFR-11 |
| **AC-2** | Given Rumana opens her own request, then the working days shown exclude Friday and Saturday. | SR-01 · FR-11 · NFR-11 |
| **AC-3** | Given a signed-in employee, when they open one of their own requests, then the request-detail endpoint is answered with a **200** status code. | FR-11 · NFR-07 |
| **AC-4** | Given a signed-in employee, when they open **another employee's** request, then it is refused with a **404** status code — never 403. | SR-14 · FR-11 · NFR-13 · BR-14 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-065** | AC-1 | `qa_e03_s2_detail_shows_working_days` | SR-01 · FR-11 | `GET /api/leave-requests/:id` |
| **QA-066** | AC-2 | `qa_e03_s2_detail_working_days_exclude_weekend` | SR-01 · NFR-11 | `GET /api/leave-requests/:id` |
| **QA-067** | AC-3 | `qa_e03_s2_own_detail_returns_200` | FR-11 · NFR-07 | `GET /api/leave-requests/:id` |
| **QA-068** | AC-4 | `qa_e03_s2_other_employee_detail_404` | SR-14 · NFR-13 · BR-14 | `GET /api/leave-requests/:id` |

#### E-03-S3 — Open one request and see its balance impact

**Epic.** E-03 — Requests And Request Records

*PRD capability group E-03 · Requirements FR-04, FR-05, FR-11, FR-12, UX-04 · Goals G-1, G-3 · Incident I-2*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `GET /api/leave-requests/:id`, served by C-4.

**Story traces to:** FR-11 · SR-03 · INV-2

**Acceptance criteria — 3.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Rumana holds a pending request for 3 working days of Annual Leave, when she opens it, then the balance impact shown is **3 working days against her Annual Leave balance for that leave year**. | FR-11 · SR-03 · INV-2 |
| **AC-2** | Given the request is still pending, when its balance impact is shown, then it is shown as an impact and **no days have been deducted**. | SR-03 · INV-8 · FR-03 · FR-11 |
| **AC-3** | Given the request has been approved, when its balance impact is shown, then the days are shown as deducted from the employee's balance for that leave type and leave year. | SR-03 · INV-8 · FR-03 · FR-11 |

**QA checkpoints — 3.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-069** | AC-1 | `qa_e03_s3_detail_shows_balance_impact` | FR-11 · SR-03 · INV-2 | `GET /api/leave-requests/:id` |
| **QA-070** | AC-2 | `qa_e03_s3_pending_impact_is_not_deducted` | SR-03 · INV-8 | `GET /api/leave-requests/:id` |
| **QA-071** | AC-3 | `qa_e03_s3_approved_impact_is_deducted` | SR-03 · INV-8 | `GET /api/leave-requests/:id` |

#### E-03-S4 — Open one request and see its decision history

**Epic.** E-03 — Requests And Request Records

*PRD capability group E-03 · Requirements FR-04, FR-05, FR-11, FR-12, UX-04 · Goals G-1, G-3 · Incident I-2*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `GET /api/leave-requests/:id`, served by C-4.

**Story traces to:** FR-11 · SR-13 · INV-7 · BR-13

**Acceptance criteria — 7.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a request rejected by Tanvir Hasan with the comment "Cover is short that week", when Rumana opens it, then the record shows the status **REJECTED**, the decider, the decision time and the comment. | SR-13 · FR-11 · BR-13 · INV-7 |
| **AC-2** | Given a request rejected with a comment, when the HR officer reads that record, then the comment and the decider are shown to the HR officer. | SR-13 · SR-16 · FR-11 · BR-13 |
| **AC-3** | Given a request that is still pending, when it is read, then it shows **no** decider and **no** decision time. | INV-7 · SR-08 · FR-11 |
| **AC-4** | Given a request that has been decided, when it is read, then it shows **both** a decider and a decision time. | INV-7 · SR-13 · FR-11 |
| **AC-5** | Given a rejected request, when it is read, then it carries a non-empty manager comment. | INV-6 · SR-10 · FR-11 · SR-13 |
| **AC-6** | Given a request that was cancelled, when it is read, then it is still retrievable by its owner with status **CANCELLED**. | SR-12 · INV-9 · FR-11 |
| **AC-7** | Given a request that was rejected, when it is read, then it is still retrievable by its owner with status **REJECTED**. | SR-12 · INV-9 · FR-11 |

**QA checkpoints — 7.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-072** | AC-1 | `qa_e03_s4_detail_shows_decision_history` | SR-13 · BR-13 · INV-7 | `GET /api/leave-requests/:id` |
| **QA-073** | AC-2 | `qa_e03_s4_hr_sees_comment_and_decider` | SR-13 · SR-16 | `GET /api/hr/leave-requests/:id` |
| **QA-074** | AC-3 | `qa_e03_s4_pending_has_no_decider` | INV-7 · SR-08 | `GET /api/leave-requests/:id` |
| **QA-075** | AC-4 | `qa_e03_s4_decided_has_decider_and_time` | INV-7 · SR-13 | `GET /api/leave-requests/:id` |
| **QA-076** | AC-5 | `qa_e03_s4_rejected_always_has_comment` | INV-6 · SR-10 | `GET /api/leave-requests/:id` |
| **QA-077** | AC-6 | `qa_e03_s4_cancelled_request_still_retrievable` | SR-12 · INV-9 | `GET /api/leave-requests/:id` |
| **QA-078** | AC-7 | `qa_e03_s4_rejected_request_still_retrievable` | SR-12 · INV-9 | `GET /api/leave-requests/:id` |

#### E-03-S6 — Cancel my own pending request

**Epic.** E-03 — Requests And Request Records

*PRD capability group E-03 · Requirements FR-04, FR-05, FR-11, FR-12, UX-04 · Goals G-1, G-3 · Incident I-2*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `POST /api/leave-requests/:id/cancel`, served by C-4.

**Story traces to:** FR-05 · SR-08 · BR-8 · A-6

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Rumana holds a request with status **PENDING**, when she cancels it, then the cancel endpoint is answered with a **200** status code and the request's status becomes **CANCELLED**. | SR-08 · FR-05 · BR-8 · A-6 |
| **AC-2** | Given Rumana cancels her pending request, when her balances are read, then they are unchanged. | SR-03 · INV-8 · FR-03 · FR-05 |
| **AC-3** | Given Rumana holds a pending request, when the cancel endpoint is called with no valid access token, then it is refused with a **401** status code. | NFR-07 · SR-08 · SR-15 |
| **AC-4** | Given a request belongs to Shahidul Islam, when Rumana calls the cancel endpoint for it, then it is refused with a **404** status code. | SR-08 · SR-14 · FR-05 · NFR-13 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-083** | AC-1 | `qa_e03_s6_cancel_pending_request` | SR-08 · FR-05 · BR-8 · A-6 | `POST /api/leave-requests/:id/cancel` |
| **QA-084** | AC-2 | `qa_e03_s6_cancel_leaves_balance_unchanged` | SR-03 · INV-8 | `POST /api/leave-requests/:id/cancel` |
| **QA-085** | AC-3 | `qa_e03_s6_cancel_unauthenticated_401` | NFR-07 · SR-15 | `POST /api/leave-requests/:id/cancel` |
| **QA-086** | AC-4 | `qa_e03_s6_cancel_other_employee_404` | SR-08 · SR-14 | `POST /api/leave-requests/:id/cancel` |

#### E-03-S7 — Be refused a cancel once a decision exists

**Epic.** E-03 — Requests And Request Records

*PRD capability group E-03 · Requirements FR-04, FR-05, FR-11, FR-12, UX-04 · Goals G-1, G-3 · Incident I-2*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `POST /api/leave-requests/:id/cancel`, served by C-4.

**Story traces to:** FR-05 · SR-08 · INV-9 · A-6

**Acceptance criteria — 3.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Rumana's request has status **APPROVED**, when she calls the cancel endpoint, then it is refused with a **409** status code. | SR-08 · FR-05 · INV-9 · A-6 |
| **AC-2** | Given Rumana's request has status **REJECTED**, when she calls the cancel endpoint, then it is refused with a **409** status code. | SR-08 · FR-05 · INV-9 · A-6 |
| **AC-3** | Given a cancel is refused because a decision exists, when the request is read, then its status and its decider are unchanged. | INV-7 · INV-9 · SR-08 · FR-11 |

**QA checkpoints — 3.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-087** | AC-1 | `qa_e03_s7_cancel_after_approval_409` | SR-08 · INV-9 · A-6 | `POST /api/leave-requests/:id/cancel` |
| **QA-088** | AC-2 | `qa_e03_s7_cancel_after_rejection_409` | SR-08 · INV-9 · A-6 | `POST /api/leave-requests/:id/cancel` |
| **QA-089** | AC-3 | `qa_e03_s7_refused_cancel_leaves_status_unchanged` | INV-7 · INV-9 | `POST /api/leave-requests/:id/cancel` |

#### E-03-S9 — Be refused a request that overlaps another of mine

**Epic.** E-03 — Requests And Request Records

*PRD capability group E-03 · Requirements FR-04, FR-05, FR-11, FR-12, UX-04 · Goals G-1, G-3 · Incident I-2*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `POST /api/leave-requests`, served by C-4.

**Story traces to:** FR-04 · SR-07 · INV-4 · BR-7 · A-5

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Rumana holds a pending request from 3 January 2029 to 7 January 2029, when she submits a request from 7 January 2029 to 9 January 2029, then the submission is refused with a **409** status code. | SR-07 · FR-04 · INV-4 · BR-7 · A-5 |
| **AC-2** | Given the overlap refusal is returned, when the response body is read, then it names the overlap as the reason. | SR-07 · FR-04 · NFR-07 |
| **AC-3** | Given the overlap refusal is returned, when the balances are read, then no days were reserved or moved. | SR-03 · SR-07 · INV-8 · FR-03 |
| **AC-4** | Given two requests of **different** employees overlap in date, when the second is submitted, then it is accepted — the overlap rule applies to one employee's own requests. | SR-07 · FR-04 · INV-4 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-095** | AC-1 | `qa_e03_s9_overlap_on_last_day_refused` | SR-07 · INV-4 · BR-7 · A-5 | `POST /api/leave-requests` |
| **QA-096** | AC-2 | `qa_e03_s9_overlap_refusal_names_reason` | SR-07 · NFR-07 | `POST /api/leave-requests` |
| **QA-097** | AC-3 | `qa_e03_s9_overlap_refusal_moves_no_days` | SR-03 · SR-07 · INV-8 | `POST /api/leave-requests` |
| **QA-098** | AC-4 | `qa_e03_s9_different_employees_may_overlap` | SR-07 · INV-4 | `POST /api/leave-requests` |

#### E-03-S10 — See an empty list say what to do next

**Epic.** E-03 — Requests And Request Records

*PRD capability group E-03 · Requirements FR-04, FR-05, FR-11, FR-12, UX-04 · Goals G-1, G-3 · Incident I-2*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `GET /api/leave-requests`, served by C-4.

**Story traces to:** UX-04

**Acceptance criteria — 3.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Rumana has never submitted a request, when she opens her request list, then it shows a message that says what to do next rather than an empty screen. | UX-04 · FR-11 |
| **AC-2** | Given an empty list is shown, when its message is read, then it names the action the employee can take. | UX-04 |
| **AC-3** | Given an empty list is shown, when it is read, then it names **no** request record that does not exist. | UX-04 · SR-12 · FR-11 |

**QA checkpoints — 3.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-099** | AC-1 | `qa_e03_s10_empty_request_list_says_what_to_do` | UX-04 · FR-11 | `GET /api/leave-requests` |
| **QA-100** | AC-2 | `qa_e03_s10_empty_message_names_the_action` | UX-04 | `GET /api/leave-requests` |
| **QA-101** | AC-3 | `qa_e03_s10_empty_list_invents_no_record` | UX-04 · SR-12 | `GET /api/leave-requests` |

#### E-04-S6 — Have my comment shown to the employee and HR, but not in the letter

**Epic.** E-04 — Manager Decision

*PRD capability group E-04 · Requirements FR-02, UX-03 · Goals G-2 · Incidents I-2, I-3*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `GET /api/leave-requests/:id`, served by C-4.

**Story traces to:** FR-02 · FR-06 · SR-10 · BR-10

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a request was rejected with the comment "Cover is short that week", when Rumana opens the request, then she sees that comment. | SR-10 · FR-02 · BR-10 |
| **AC-2** | Given a request was rejected with a comment, when the HR officer reads that record, then the comment is shown to the HR officer. | SR-10 · SR-16 · BR-10 · FR-02 |
| **AC-3** | Given an approved request carries a manager comment, when the owner downloads the letter, then the letter contains **no** comment. | SR-10 · FR-06 · BR-10 · INV-10 |
| **AC-4** | Given an approved request carries a manager comment, when the request record is read, then the comment is still stored on the request. | SR-10 · FR-11 · BR-13 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-130** | AC-1 | `qa_e04_s6_employee_sees_the_comment` | SR-10 · BR-10 | `GET /api/leave-requests/:id` |
| **QA-131** | AC-2 | `qa_e04_s6_hr_sees_the_comment` | SR-10 · SR-16 · BR-10 | `GET /api/hr/leave-requests/:id` |
| **QA-132** | AC-3 | `qa_e04_s6_letter_carries_no_comment` | SR-10 · FR-06 · BR-10 | `GET /api/leave-requests/:id/letter` |
| **QA-133** | AC-4 | `qa_e04_s6_comment_still_stored_on_request` | SR-10 · SR-13 | `GET /api/leave-requests/:id` |

#### E-06-S3 — See only my own records; anyone else's answer 404

**Epic.** E-06 — Access, Accounts And The Demo Dataset

*PRD capability group E-06 · Requirements FR-07, FR-08, FR-12, UX-04 · Goals G-2, G-3*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `GET /api/leave-requests/:id`, served by C-4.

**Story traces to:** FR-12 · SR-14 · BR-14 · NFR-13 · A-8

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a request belongs to Shahidul Islam, when Rumana opens it, then it is refused with a **404** status code. | SR-14 · BR-14 · NFR-13 · BRD A-8 |
| **AC-2** | Given another employee's record is refused, then the refusal is **404** and never **403**, so the system does not confirm that the record exists. | SR-14 · NFR-13 · BR-14 · FR-12 |
| **AC-3** | Given Rumana opens her own request list, then it contains only requests she owns. | SR-14 · REL-2 · FR-12 · BRD A-8 |
| **AC-4** | Given any signed-in user calls a record-scoped route for a record that is not theirs and is not within their role's access, then the answer is **404**. | SR-14 · SR-16 · NFR-13 · FR-12 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-197** | AC-1 | `qa_e06_s3_other_employee_record_404` | SR-14 · BR-14 · NFR-13 · A-8 | `GET /api/leave-requests/:id` |
| **QA-198** | AC-2 | `qa_e06_s3_refusal_is_404_never_403` | SR-14 · NFR-13 · BR-14 | `GET /api/leave-requests/:id` |
| **QA-199** | AC-3 | `qa_e06_s3_own_list_holds_only_own_requests` | SR-14 · REL-2 · A-8 | `GET /api/leave-requests` |
| **QA-200** | AC-4 | `qa_e06_s3_out_of_scope_record_is_404` | SR-14 · SR-16 · NFR-13 | `GET /api/leave-requests/:id` |

#### E-06-S7 — Have every list paged, sortable or filterable

**Epic.** E-06 — Access, Accounts And The Demo Dataset

*PRD capability group E-06 · Requirements FR-07, FR-08, FR-12, UX-04 · Goals G-2, G-3*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `GET /api/leave-requests`, served by C-4.

**Story traces to:** FR-12 · mentor Build 8

**Acceptance criteria — 6.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given the employee's own request list holds more entries than fit on one page, when it is requested, then it is paged and the response names the total and the page. | FR-12 · mentor Build 8 · SR-12 |
| **AC-2** | Given the manager's pending list holds more entries than fit on one page, when it is requested, then it is paged. | FR-12 · mentor Build 8 · SR-09 |
| **AC-3** | Given the HR officer's request list holds more entries than fit on one page, when it is requested, then it is paged. | FR-12 · mentor Build 8 · SR-16 |
| **AC-4** | Given the balances list holds more entries than fit on one page, when it is requested, then it is paged. | FR-12 · mentor Build 8 · SR-02 |
| **AC-5** | Given any list endpoint, when it is called with a filter for a status, an employee or a leave type, then the returned entries are restricted to that filter. | FR-12 · mentor Build 8 · SR-16 |
| **AC-6** | Given any list endpoint, when it is called with a page number, then the returned entries are that page of the sorted result. | FR-12 · mentor Build 8 · NFR-01 |

**QA checkpoints — 6.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-214** | AC-1 | `qa_e06_s7_employee_list_is_paged` | FR-12 · mentor Build 8 | `GET /api/leave-requests` |
| **QA-215** | AC-2 | `qa_e06_s7_manager_list_is_paged` | FR-12 · mentor Build 8 | `GET /api/manager/leave-requests` |
| **QA-216** | AC-3 | `qa_e06_s7_hr_list_is_paged` | FR-12 · mentor Build 8 | `GET /api/hr/leave-requests` |
| **QA-217** | AC-4 | `qa_e06_s7_balances_list_is_paged` | FR-12 · mentor Build 8 | `GET /api/balances` |
| **QA-218** | AC-5 | `qa_e06_s7_list_filter_restricts_the_result` | FR-12 · mentor Build 8 · SR-16 | `GET /api/hr/leave-requests` |
| **QA-219** | AC-6 | `qa_e06_s7_page_number_returns_that_page` | FR-12 · mentor Build 8 | `GET /api/leave-requests` |

#### E-06-S15 — Have my request linked to my leave type and my balances

**Epic.** E-06 — Access, Accounts And The Demo Dataset

*PRD capability group E-06 · Requirements FR-07, FR-08, FR-12, UX-04 · Goals G-2, G-3*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `GET /api/leave-requests/:id`, served by C-4.

**Story traces to:** FR-03 · SR-11 · REL-3 · REL-5 · REL-7 · REL-8

**Acceptance criteria — 5.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a request is created, when it is read, then it names exactly one leave type. | REL-3 · SR-11 · FR-03 |
| **AC-2** | Given a balance row is read, then it names exactly one leave type and one calendar year, and the three are unique together. | REL-5, REL-8 · SR-02 · FR-03 |
| **AC-3** | Given a request is approved, then each of its year portions is deducted from the balance of that employee's leave type and that portion's year. | REL-7 · SR-05 · INV-2 · FR-10 |
| **AC-4** | Given a request touches a leave year for which the employee holds no balance row, then the request is refused rather than approved against a missing balance. | INV-2 · SR-05 · FR-03 · INV-3 |
| **AC-5** | Given an approval is refused, when the balances are read, then no balance changed. | SR-03 · INV-8 · INV-3 · FR-03 |

**QA checkpoints — 5.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-251** | AC-1 | `qa_e06_s15_request_names_exactly_one_leave_type` | REL-3 · SR-11 · FR-03 | `GET /api/leave-requests/:id` |
| **QA-252** | AC-2 | `qa_e06_s15_balance_keyed_by_type_and_year` | REL-5, REL-8 · SR-02 | `GET /api/balances` |
| **QA-253** | AC-3 | `qa_e06_s15_portion_deducts_from_its_own_balance` | REL-7 · SR-05 · INV-2 | `POST .../approve` |
| **QA-254** | AC-4 | `qa_e06_s15_missing_balance_for_a_touched_year_refuses` | INV-2 · SR-05 · INV-3 | `POST .../approve` |
| **QA-255** | AC-5 | `qa_e06_s15_refused_approval_changes_no_balance` | SR-03 · INV-8 · INV-3 | `POST .../approve` |

#### E-06-S16 — Have my request's year portions kept with the request itself

**Epic.** E-06 — Access, Accounts And The Demo Dataset

*PRD capability group E-06 · Requirements FR-07, FR-08, FR-12, UX-04 · Goals G-2, G-3*

**Assigned to U-4 — Employee Leave.** Component **C-4**. AC-1's surface is `GET /api/leave-requests/:id`, served by C-4.

**Story traces to:** FR-10 · SR-05 · REL-6 · REL-10 · INV-1

**Acceptance criteria — 5.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a request that crosses the year end, when its split rows are read, then there is one row per calendar year the request touches. | REL-6 · INV-1 · FR-10 · SR-05 |
| **AC-2** | Given a request that does not cross the year end, when its split rows are read, then it has exactly one row. | REL-6 · SR-05 · FR-10 |
| **AC-3** | Given a request's split rows, when their working days are summed, then the sum equals the request's own working days. | INV-1 · SR-05 · FR-10 |
| **AC-4** | Given a request's split rows are read, then each row names the balance it deducts from — the employee's own leave type and that portion's year. | REL-7 · INV-2 · SR-05 · FR-03 |
| **AC-5** | Given the request is read, then its year portions are present — they are owned by the request and removed only with it, which never happens through the application. | REL-10 · INV-9 · SR-12 · FR-11 |

**QA checkpoints — 5.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-256** | AC-1 | `qa_e06_s16_one_split_row_per_touched_year` | REL-6 · INV-1 · FR-10 | `GET /api/leave-requests/:id` |
| **QA-257** | AC-2 | `qa_e06_s16_single_year_request_has_one_split_row` | REL-6 · SR-05 | `GET /api/leave-requests/:id` |
| **QA-258** | AC-3 | `qa_e06_s16_split_sum_equals_request_working_days` | INV-1 · SR-05 | `GET /api/leave-requests/:id` |
| **QA-259** | AC-4 | `qa_e06_s16_each_portion_names_its_balance` | REL-7 · INV-2 · SR-05 | `GET /api/leave-requests/:id` |
| **QA-260** | AC-5 | `qa_e06_s16_split_rows_survive_with_the_request` | REL-10 · INV-9 · SR-12 | `GET /api/leave-requests/:id` |

### U-5 — Manager Decisions

**13 stories.**

#### E-03-S5 — See the reason on the request details, not on the list

**Epic.** E-03 — Requests And Request Records

*PRD capability group E-03 · Requirements FR-04, FR-05, FR-11, FR-12, UX-04 · Goals G-1, G-3 · Incident I-2*

**Assigned to U-5 — Manager Decisions.** Component **C-6**. AC-1's surface is `GET /api/manager/leave-requests/:id`, served by C-6.

**Story traces to:** FR-02

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Tanvir Hasan opens the details of a team member's request, then the reason is shown there. | FR-02 · D-P1-22 · SR-13 |
| **AC-2** | Given Tanvir Hasan opens his team's pending list, then no request in that list shows the leave reason. | FR-02 · D-P1-22 · mentor Build 8 |
| **AC-3** | Given Tanvir Hasan opens his team's pending list, then each entry shows the employee's name, the leave type, the dates and the requested working days. | FR-02 · UX-03 · D-P1-22 |
| **AC-4** | Given a request's reason, when the HR officer reads that record, then the reason is visible to the HR officer. | FR-02 · SR-16 · SRS §3.3 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-079** | AC-1 | `qa_e03_s5_reason_visible_in_details` | FR-02 · D-P1-22 | `GET /api/manager/leave-requests/:id` |
| **QA-080** | AC-2 | `qa_e03_s5_reason_absent_from_pending_list` | FR-02 · D-P1-22 | `GET /api/manager/leave-requests` |
| **QA-081** | AC-3 | `qa_e03_s5_pending_list_shows_name_type_dates_working_days` | FR-02 · UX-03 · D-P1-22 | `GET /api/manager/leave-requests` |
| **QA-082** | AC-4 | `qa_e03_s5_hr_sees_the_reason` | FR-02 · SR-16 | `GET /api/hr/leave-requests/:id` |

#### E-04-S1 — See my team's pending requests first

**Epic.** E-04 — Manager Decision

*PRD capability group E-04 · Requirements FR-02, UX-03 · Goals G-2 · Incidents I-2, I-3*

**Assigned to U-5 — Manager Decisions.** Component **C-6**. AC-1's surface is `GET /api/manager/leave-requests`, served by C-6.

**Story traces to:** FR-02 · UX-03 · SR-09

**Acceptance criteria — 5.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Tanvir Hasan has two pending requests and one already-approved request from his team, when he opens his pending list, then the two pending requests are listed and the approved one is not in that list. | UX-03 · FR-02 · SR-09 |
| **AC-2** | Given Tanvir Hasan opens his pending list, then every request in it belongs to a member of his own team. | SR-09 · FR-02 · BR-9 · BRD A-2 |
| **AC-3** | Given Tanvir Hasan opens his pending list, when it is returned, then the response carries a **200** status code. | FR-02 · NFR-07 |
| **AC-4** | Given Rumana, who is an employee, calls the manager pending-list endpoint, then it is refused with a **403** status code. | SR-09 · NFR-06 · FR-02 · NFR-07 |
| **AC-5** | Given a request to the manager pending-list endpoint with no valid access token, when it is called, then it is refused with a **401** status code. | NFR-07 · SR-09 · SR-15 |

**QA checkpoints — 5.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-102** | AC-1 | `qa_e04_s1_pending_list_excludes_decided` | UX-03 · SR-09 | `GET /api/manager/leave-requests` |
| **QA-103** | AC-2 | `qa_e04_s1_pending_list_is_own_team_only` | SR-09 · BR-9 · A-2 | `GET /api/manager/leave-requests` |
| **QA-104** | AC-3 | `qa_e04_s1_pending_list_returns_200` | FR-02 · NFR-07 | `GET /api/manager/leave-requests` |
| **QA-105** | AC-4 | `qa_e04_s1_employee_calling_manager_list_403` | SR-09 · NFR-06 | `GET /api/manager/leave-requests` |
| **QA-106** | AC-5 | `qa_e04_s1_manager_list_unauthenticated_401` | NFR-07 · SR-15 | `GET /api/manager/leave-requests` |

#### E-04-S2 — See the requested working days before deciding

**Epic.** E-04 — Manager Decision

*PRD capability group E-04 · Requirements FR-02, UX-03 · Goals G-2 · Incidents I-2, I-3*

**Assigned to U-5 — Manager Decisions.** Component **C-6**. AC-1's surface is `GET /api/manager/leave-requests/:id`, served by C-6.

**Story traces to:** FR-02 · SR-01

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a team member's request from 3 January 2029 to 5 January 2029, when Tanvir Hasan opens its details, then it shows **3 working days**. | SR-01 · FR-02 · NFR-11 |
| **AC-2** | Given the request's range covers a Friday and a Saturday, when the working days are shown, then neither the Friday nor the Saturday is counted. | SR-01 · FR-02 · NFR-11 · **I-1** |
| **AC-3** | Given a signed-in manager, when they open a request of their own team, then the request-detail endpoint is answered with a **200** status code. | FR-02 · NFR-07 |
| **AC-4** | Given a request of **another** team, when Tanvir Hasan opens its details, then it is refused with a **404** status code. | SR-09 · SR-14 · FR-02 · NFR-13 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-107** | AC-1 | `qa_e04_s2_detail_shows_requested_working_days` | SR-01 · FR-02 | `GET /api/manager/leave-requests/:id` |
| **QA-108** | AC-2 | `qa_e04_s2_detail_working_days_exclude_weekend` | SR-01 · NFR-11 · **I-1** | `GET /api/manager/leave-requests/:id` |
| **QA-109** | AC-3 | `qa_e04_s2_own_team_detail_returns_200` | FR-02 · NFR-07 | `GET /api/manager/leave-requests/:id` |
| **QA-110** | AC-4 | `qa_e04_s2_other_team_detail_404` | SR-09 · SR-14 | `GET /api/manager/leave-requests/:id` |

#### E-04-S3 — See the current and projected balance per affected year before deciding

**Epic.** E-04 — Manager Decision

*PRD capability group E-04 · Requirements FR-02, UX-03 · Goals G-2 · Incidents I-2, I-3*

**Assigned to U-5 — Manager Decisions.** Component **C-6**. AC-1's surface is `GET /api/manager/leave-requests/:id`, served by C-6.

**Story traces to:** FR-02 · SR-05 · INV-3 · A-2

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a team member holds 5 Annual Leave days left in 2028 and requests 3 working days, when Tanvir Hasan opens the details, then he sees the current balance of **5** and the projected balance of **2**. | FR-02 · SR-05 · INV-3 · BRD A-2 |
| **AC-2** | Given a request crosses the year end, when Tanvir Hasan opens the details, then the working-day breakdown and the remaining balance are shown **per affected year**. | FR-02 · SR-05 · INV-1 · FR-10 |
| **AC-3** | Given the request is still pending, when the projected balance is shown, then it is a projection and the employee's actual balance is still the current one. | SR-03 · INV-8 · FR-02 · FR-03 |
| **AC-4** | Given a request that would take the balance below zero, when the projected balance is shown, then it shows a value below zero. | INV-3 · SR-04 · FR-02 · FR-03 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-111** | AC-1 | `qa_e04_s3_current_and_projected_balance_shown` | FR-02 · SR-05 · INV-3 · A-2 | `GET /api/manager/leave-requests/:id` |
| **QA-112** | AC-2 | `qa_e04_s3_multi_year_balance_shown_per_year` | FR-02 · SR-05 · INV-1 | `GET /api/manager/leave-requests/:id` |
| **QA-113** | AC-3 | `qa_e04_s3_projection_does_not_move_balance` | SR-03 · INV-8 | `GET /api/manager/leave-requests/:id` |
| **QA-114** | AC-4 | `qa_e04_s3_projection_may_be_below_zero` | INV-3 · SR-04 | `GET /api/manager/leave-requests/:id` |

#### E-04-S4 — Approve a request in one step, with the comment box there

**Epic.** E-04 — Manager Decision

*PRD capability group E-04 · Requirements FR-02, UX-03 · Goals G-2 · Incidents I-2, I-3*

**Assigned to U-5 — Manager Decisions.** Component **C-6**. AC-1's surface is `POST .../approve`, served by C-6.

**Story traces to:** FR-02 · UX-03 · SR-10 · A-2

**Acceptance criteria — 8.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a team member's pending request, when Tanvir Hasan approves it with an optional comment, then the approve endpoint is answered with a **200** status code and the request's status becomes **APPROVED**. | FR-02 · SR-10 · UX-03 · BRD A-2 |
| **AC-2** | Given the decision screen is shown, then the comment box is visible **on the decision step itself**, with no second page and no modal in between. | UX-03 · FR-02 |
| **AC-3** | Given a request is approved, when the employee's balance is read, then it has moved down by the request's working days for that leave type and leave year. | SR-03 · INV-8 · FR-03 · BRD A-4 |
| **AC-4** | Given an approval carries a comment, when the request is read, then the comment is stored on the request. | SR-10 · FR-02 · BR-10 |
| **AC-5** | Given a manager calls the approve endpoint with no valid access token, then it is refused with a **401** status code. | NFR-07 · SR-09 · SR-15 |
| **AC-6** | Given Rumana, who is an employee, calls the approve endpoint, then it is refused with a **403** status code. | SR-09 · NFR-06 · FR-02 · NFR-07 |
| **AC-7** | Given a request of **another** team, when Tanvir Hasan calls the approve endpoint, then it is refused with a **404** status code. | SR-09 · SR-14 · FR-02 · NFR-13 |
| **AC-8** | Given a request that has already been decided, when the approve endpoint is called, then it is refused with a **409** status code. | SR-09 · SRS §2.4 · INV-7 |

**QA checkpoints — 8.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-115** | AC-1 | `qa_e04_s4_approve_with_optional_comment` | FR-02 · SR-10 · UX-03 · A-2 | `POST .../approve` |
| **QA-116** | AC-2 | `qa_e04_s4_comment_box_on_the_decision_step` | UX-03 · FR-02 | *(web)* |
| **QA-117** | AC-3 | `qa_e04_s4_approval_moves_the_balance` | SR-03 · INV-8 · A-4 | `POST .../approve` |
| **QA-118** | AC-4 | `qa_e04_s4_approval_comment_is_stored` | SR-10 · BR-10 | `POST .../approve` |
| **QA-119** | AC-5 | `qa_e04_s4_approve_unauthenticated_401` | NFR-07 · SR-15 | `POST .../approve` |
| **QA-120** | AC-6 | `qa_e04_s4_employee_calling_approve_403` | SR-09 · NFR-06 | `POST .../approve` |
| **QA-121** | AC-7 | `qa_e04_s4_approve_other_team_404` | SR-09 · SR-14 | `POST .../approve` |
| **QA-122** | AC-8 | `qa_e04_s4_approve_already_decided_409` | SR-09 · INV-7 | `POST .../approve` |

#### E-04-S5 — Reject a request, with a comment required

**Epic.** E-04 — Manager Decision

*PRD capability group E-04 · Requirements FR-02, UX-03 · Goals G-2 · Incidents I-2, I-3*

**Assigned to U-5 — Manager Decisions.** Component **C-6**. AC-1's surface is `POST .../reject`, served by C-6.

**Story traces to:** FR-02 · UX-03 · SR-10 · INV-6 · A-3

**Acceptance criteria — 7.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a team member's pending request, when Tanvir Hasan rejects it with the comment "Cover is short that week", then the reject endpoint is answered with a **200** status code and the request's status becomes **REJECTED**. | FR-02 · SR-10 · INV-6 · BRD A-3 |
| **AC-2** | Given Tanvir Hasan calls the reject endpoint with no comment, then it is refused with a **422** status code and the request's status stays **PENDING**. | SR-10 · INV-6 · NFR-07 · BRD A-3 |
| **AC-3** | Given a request is rejected, when the employee's balance is read, then it is unchanged. | SR-03 · INV-8 · FR-03 · FR-02 |
| **AC-4** | Given a request is rejected, when it is read, then it carries a non-empty manager comment. | INV-6 · SR-10 · FR-11 |
| **AC-5** | Given a manager calls the reject endpoint with no valid access token, then it is refused with a **401** status code. | NFR-07 · SR-09 · SR-15 |
| **AC-6** | Given a request of **another** team, when Tanvir Hasan calls the reject endpoint, then it is refused with a **404** status code. | SR-09 · SR-14 · FR-02 · NFR-13 |
| **AC-7** | Given a request that has already been decided, when the reject endpoint is called, then it is refused with a **409** status code. | SR-09 · SRS §2.4 · INV-7 |

**QA checkpoints — 7.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-123** | AC-1 | `qa_e04_s5_reject_with_comment` | FR-02 · SR-10 · INV-6 · A-3 | `POST .../reject` |
| **QA-124** | AC-2 | `qa_e04_s5_reject_without_comment_422` | SR-10 · INV-6 · A-3 | `POST .../reject` |
| **QA-125** | AC-3 | `qa_e04_s5_rejection_leaves_balance_unchanged` | SR-03 · INV-8 | `POST .../reject` |
| **QA-126** | AC-4 | `qa_e04_s5_rejected_request_carries_comment` | INV-6 · SR-10 | `POST .../reject` |
| **QA-127** | AC-5 | `qa_e04_s5_reject_unauthenticated_401` | NFR-07 · SR-15 | `POST .../reject` |
| **QA-128** | AC-6 | `qa_e04_s5_reject_other_team_404` | SR-09 · SR-14 | `POST .../reject` |
| **QA-129** | AC-7 | `qa_e04_s5_reject_already_decided_409` | SR-09 · INV-7 | `POST .../reject` |

#### E-04-S7 — Be stopped from approving a request longer than the balance

**Epic.** E-04 — Manager Decision

*PRD capability group E-04 · Requirements FR-02, UX-03 · Goals G-2 · Incidents I-2, I-3*

**Assigned to U-5 — Manager Decisions.** Component **C-6**. AC-1's surface is `POST .../approve`, served by C-6.

**Story traces to:** FR-02 · FR-03 · SR-04 · INV-3 · A-2 · A-4

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a team member holds 3 Annual Leave days left and a 4-working-day request, when Tanvir Hasan approves it, then the approval is refused with a **409** status code. | SR-04 · FR-03 · INV-3 · BR-4 · BRD A-4 · **I-3** |
| **AC-2** | Given the approval is refused for insufficient balance, when the employee's balance is read, then it is unchanged and still shows **3** days left. | SR-03 · INV-3 · INV-8 · FR-03 |
| **AC-3** | Given the approval is refused for insufficient balance, when the request is read, then its status is still **PENDING**. | INV-7 · SR-08 · FR-11 |
| **AC-4** | Given a request whose working days equal the remaining balance exactly, when it is approved, then the approval succeeds and the balance reaches **0**. | SR-04 · INV-3 · FR-03 · SR-03 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-134** | AC-1 | `qa_e04_s7_approve_over_balance_409` | SR-04 · INV-3 · BR-4 · A-4 · **I-3** | `POST .../approve` |
| **QA-135** | AC-2 | `qa_e04_s7_refused_approval_leaves_balance_unchanged` | SR-03 · INV-3 · INV-8 | `POST .../approve` |
| **QA-136** | AC-3 | `qa_e04_s7_refused_approval_leaves_request_pending` | INV-7 · SR-08 | `POST .../approve` |
| **QA-137** | AC-4 | `qa_e04_s7_approval_exactly_at_balance_succeeds` | SR-04 · INV-3 · SR-03 | `POST .../approve` |

#### E-04-S8 — Be stopped from approving a request that overlaps another

**Epic.** E-04 — Manager Decision

*PRD capability group E-04 · Requirements FR-02, UX-03 · Goals G-2 · Incidents I-2, I-3*

**Assigned to U-5 — Manager Decisions.** Component **C-6**. AC-1's surface is `POST .../approve`, served by C-6.

**Story traces to:** FR-02 · FR-04 · SR-07 · INV-4 · A-2 · A-5

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a team member holds an approved request from 3 January 2029 to 7 January 2029 and a second pending request from 5 January 2029 to 9 January 2029, when Tanvir Hasan approves the second, then the approval is refused with a **409** status code. | SR-07 · FR-04 · INV-4 · BR-7 · BRD A-5 · **I-2** |
| **AC-2** | Given the second request starts on the **last day** of the approved one, when it is approved, then the approval is refused with a **409** status code. | SR-07 · FR-04 · INV-4 · A-5 · **I-2** |
| **AC-3** | Given the approval is refused for overlap, when the employee's balance is read, then it is unchanged. | SR-03 · INV-8 · SR-07 · FR-03 |
| **AC-4** | Given the approval is refused for overlap, when the request is read, then its status is still **PENDING**. | INV-7 · SR-08 · FR-11 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-138** | AC-1 | `qa_e04_s8_approve_overlap_409` | SR-07 · INV-4 · BR-7 · A-5 · **I-2** | `POST .../approve` |
| **QA-139** | AC-2 | `qa_e04_s8_approve_overlap_on_last_day_409` | SR-07 · INV-4 · A-5 · **I-2** | `POST .../approve` |
| **QA-140** | AC-3 | `qa_e04_s8_overlap_refusal_leaves_balance_unchanged` | SR-03 · INV-8 · SR-07 | `POST .../approve` |
| **QA-141** | AC-4 | `qa_e04_s8_overlap_refusal_leaves_request_pending` | INV-7 · SR-08 | `POST .../approve` |

#### E-04-S9 — Be stopped from approving a request that crosses a short year

**Epic.** E-04 — Manager Decision

*PRD capability group E-04 · Requirements FR-02, UX-03 · Goals G-2 · Incidents I-2, I-3*

**Assigned to U-5 — Manager Decisions.** Component **C-6**. AC-1's surface is `POST .../approve`, served by C-6.

**Story traces to:** FR-02 · FR-10 · SR-05 · A-2

**Acceptance criteria — 5.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a team member holds 10 Annual Leave days in 2028 and only **1** in 2029, when Tanvir Hasan approves that employee's request from 28 December 2028 to 3 January 2029, then the approval is refused. | SR-05 · FR-10 · BR-5 · SRS §6.2 Case B |
| **AC-2** | Given the approval is refused because a year is short, when both years' balances are read, then **neither** balance changed. | SR-05 · SR-03 · INV-8 · INV-3 |
| **AC-3** | Given the approval is refused because a year is short, when the request is read, then its status is still **PENDING**. | INV-7 · SR-08 · FR-11 |
| **AC-4** | Given a team member holds 10 days in **both** 2028 and 2029, when Tanvir Hasan approves that same request, then the approval succeeds, 2 working days are deducted from 2028 and 3 from 2029. | SR-05 · SR-01 · INV-1 · SRS §6.2 Case A |
| **AC-5** | Given the approval is refused because a year is short, when the refusal is returned, then it says the whole request is refused and **not** partially approved. | SR-05 · FR-10 · BR-5 · NFR-07 |

**QA checkpoints — 5.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-142** | AC-1 | `qa_e04_s9_approve_short_year_refused` | SR-05 · FR-10 · SRS §6.2 Case B | `POST .../approve` |
| **QA-143** | AC-2 | `qa_e04_s9_short_year_refusal_changes_no_balance` | SR-05 · SR-03 · INV-8 · INV-3 | `POST .../approve` |
| **QA-144** | AC-3 | `qa_e04_s9_short_year_refusal_leaves_request_pending` | INV-7 · SR-08 | `POST .../approve` |
| **QA-145** | AC-4 | `qa_e04_s9_multi_year_approval_splits_the_deduction` | SR-05 · SR-01 · INV-1 · SRS §6.2 Case A | `POST .../approve` |
| **QA-146** | AC-5 | `qa_e04_s9_short_year_refusal_says_no_partial_approval` | SR-05 · FR-10 · BR-5 | `POST .../approve` |

#### E-04-S10 — Be stopped from deciding my own request

**Epic.** E-04 — Manager Decision

*PRD capability group E-04 · Requirements FR-02, UX-03 · Goals G-2 · Incidents I-2, I-3*

**Assigned to U-5 — Manager Decisions.** Component **C-6**. AC-1's surface is `POST .../approve`, served by C-6.

**Story traces to:** FR-02 · SR-09 · INV-5 · INV-5a · BR-9 · A-2

**Acceptance criteria — 5.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Tanvir Hasan has submitted his own leave request, when he calls the approve endpoint for it, then it is refused with a **409** status code. | SR-09 · INV-5 · BR-9 · FR-02 · BRD A-2 |
| **AC-2** | Given Tanvir Hasan has submitted his own leave request, when he calls the reject endpoint for it, then it is refused with a **409** status code. | SR-09 · INV-5 · BR-9 · FR-02 · BRD A-2 |
| **AC-3** | Given the self-approval is refused, when the request is read, then it carries **no** decider and its status is still **PENDING**. | INV-5, INV-7 · SR-08 · FR-11 |
| **AC-4** | Given a request record, when it is read, then its decider is never the same person as its owner. | INV-5, INV-5a · REL-4 · BR-9 |
| **AC-5** | Given a manager's own request is decided, when the decision history is read, then it names the deciding manager — not the requester. | SR-13 · INV-5 · FR-11 · BR-13 |

**QA checkpoints — 5.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-147** | AC-1 | `qa_e04_s10_self_approval_409` | SR-09 · INV-5 · BR-9 · A-2 | `POST .../approve` |
| **QA-148** | AC-2 | `qa_e04_s10_self_rejection_409` | SR-09 · INV-5 · BR-9 · A-2 | `POST .../reject` |
| **QA-149** | AC-3 | `qa_e04_s10_self_decision_leaves_no_decider` | INV-5, INV-7 · SR-08 | `POST .../approve` |
| **QA-150** | AC-4 | `qa_e04_s10_decider_never_equals_owner` | INV-5, INV-5a · REL-4 | *(model)* |
| **QA-151** | AC-5 | `qa_e04_s10_manager_request_named_by_its_decider` | SR-13 · INV-5 | `GET /api/leave-requests/:id` |

#### E-04-S11 — Be stopped from deciding another team's request

**Epic.** E-04 — Manager Decision

*PRD capability group E-04 · Requirements FR-02, UX-03 · Goals G-2 · Incidents I-2, I-3*

**Assigned to U-5 — Manager Decisions.** Component **C-6**. AC-1's surface is `POST .../approve`, served by C-6.

**Story traces to:** FR-02 · SR-14 · SR-09 · A-2

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a request belongs to another manager's team, when Tanvir Hasan calls the approve endpoint for it, then it is refused with a **404** status code. | SR-09 · SR-14 · FR-02 · BRD A-2 |
| **AC-2** | Given a request belongs to another manager's team, when Tanvir Hasan calls the reject endpoint for it, then it is refused with a **404** status code. | SR-09 · SR-14 · FR-02 · BRD A-2 |
| **AC-3** | Given a request of another team is refused with **404**, then the refusal does not confirm that the record exists. | SR-14 · NFR-13 · BR-14 · FR-02 |
| **AC-4** | Given a request of another team, when Tanvir Hasan opens its details, then it is refused with a **404** status code. | SR-09 · SR-14 · FR-02 · NFR-13 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-152** | AC-1 | `qa_e04_s11_approve_other_team_404` | SR-09 · SR-14 · A-2 | `POST .../approve` |
| **QA-153** | AC-2 | `qa_e04_s11_reject_other_team_404` | SR-09 · SR-14 · A-2 | `POST .../reject` |
| **QA-154** | AC-3 | `qa_e04_s11_other_team_404_does_not_confirm_existence` | SR-14 · NFR-13 · BR-14 | `POST .../approve` |
| **QA-155** | AC-4 | `qa_e04_s11_other_team_detail_404` | SR-09 · SR-14 | `GET /api/manager/leave-requests/:id` |

#### E-06-S4 — See my team's records as a manager, and no other team's

**Epic.** E-06 — Access, Accounts And The Demo Dataset

*PRD capability group E-06 · Requirements FR-07, FR-08, FR-12, UX-04 · Goals G-2, G-3*

**Assigned to U-5 — Manager Decisions.** Component **C-6**. AC-1's surface is `GET /api/manager/leave-requests`, served by C-6.

**Story traces to:** FR-12 · SR-14 · SR-09 · A-8

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Tanvir Hasan's team contains Rumana and Shahidul Islam, when he opens his team's list, then it contains requests from both of them and from nobody else. | SR-09 · SR-14 · FR-12 · BRD A-8 |
| **AC-2** | Given a request belongs to another manager's team, when Tanvir Hasan opens it, then it is refused with a **404** status code. | SR-09 · SR-14 · NFR-13 · BRD A-8 |
| **AC-3** | Given Tanvir Hasan opens a request of his own team, then the response carries a **200** status code. | SR-09 · FR-12 · NFR-07 |
| **AC-4** | Given a manager's own request, when it appears in the team's list, then it is visible to the manager but the manager cannot decide it. | SR-09 · INV-5 · BR-9 · FR-02 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-201** | AC-1 | `qa_e06_s4_manager_sees_own_team_only` | SR-09 · SR-14 · A-8 | `GET /api/manager/leave-requests` |
| **QA-202** | AC-2 | `qa_e06_s4_other_team_detail_404` | SR-09 · SR-14 · A-8 | `GET /api/manager/leave-requests/:id` |
| **QA-203** | AC-3 | `qa_e06_s4_own_team_detail_returns_200` | SR-09 · FR-12 | `GET /api/manager/leave-requests/:id` |
| **QA-204** | AC-4 | `qa_e06_s4_manager_sees_own_request_but_cannot_decide_it` | SR-09 · INV-5 · BR-9 | `GET /api/manager/leave-requests` |

#### E-06-S8 — See an empty list say what to do next

**Epic.** E-06 — Access, Accounts And The Demo Dataset

*PRD capability group E-06 · Requirements FR-07, FR-08, FR-12, UX-04 · Goals G-2, G-3*

**Assigned to U-5 — Manager Decisions.** Component **C-6**. AC-1's surface is `GET /api/manager/leave-requests`, served by C-6.

**Story traces to:** UX-04

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a manager's pending list is empty, when it is shown, then it says what to do rather than showing an empty screen. | UX-04 · SR-09 · FR-12 |
| **AC-2** | Given the HR officer's request list is empty, when it is shown, then it says what to do rather than showing an empty screen. | UX-04 · SR-16 · FR-12 |
| **AC-3** | Given the balances list is empty, when it is shown, then it says what to do rather than showing an empty screen. | UX-04 · SR-02 · FR-03 |
| **AC-4** | Given an empty list is shown, when its message is read, then it names the action available to that user. | UX-04 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-220** | AC-1 | `qa_e06_s8_empty_manager_list_says_what_to_do` | UX-04 · SR-09 | `GET /api/manager/leave-requests` |
| **QA-221** | AC-2 | `qa_e06_s8_empty_hr_list_says_what_to_do` | UX-04 · SR-16 | `GET /api/hr/leave-requests` |
| **QA-222** | AC-3 | `qa_e06_s8_empty_balances_list_says_what_to_do` | UX-04 · SR-02 | `GET /api/balances` |
| **QA-223** | AC-4 | `qa_e06_s8_empty_message_names_the_available_action` | UX-04 | *(web)* |

### U-6 — HR Records

**2 stories.**

#### E-06-S5 — Have the HR officer read every record and balance, and change nothing

**Epic.** E-06 — Access, Accounts And The Demo Dataset

*PRD capability group E-06 · Requirements FR-07, FR-08, FR-12, UX-04 · Goals G-2, G-3*

**Assigned to U-6 — HR Records.** Component **C-7**. AC-1's surface is `GET /api/hr/leave-requests`, served by C-7.

**Story traces to:** FR-12 · SR-16 · BR-16 · A-9

**Acceptance criteria — 5.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Nusrat Jahan signs in, when she calls the HR request-list endpoint, then it is answered with a **200** status code and every employee's requests, paged and filterable by status, employee and leave type. | SR-16 · FR-12 · BR-16 · BN-3 |
| **AC-2** | Given Nusrat Jahan signs in, when she calls the HR balances endpoint, then it is answered with a **200** status code and every employee's balances, per leave type per leave year. | SR-16 · FR-03 · BR-16 · BN-3 |
| **AC-3** | Given Nusrat Jahan calls the HR request-detail endpoint for one employee's request, then it is answered with a **200** status code and shows the decision history. | SR-16 · SR-13 · FR-11 · BR-16 |
| **AC-4** | Given the HR officer is signed in, when any create, approve, reject, cancel or modify route is called, then no such route is exposed to that role and the request is refused with a **403** status code. | SR-16 · D-P1-11 · BRD A-9 · NFR-06 |
| **AC-5** | Given the HR officer is signed in, when the balances are read, then no balance is changed by the read. | SR-03 · INV-8 · SR-16 · FR-03 |

**QA checkpoints — 5.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-205** | AC-1 | `qa_e06_s5_hr_reads_every_request` | SR-16 · FR-12 · BR-16 · BN-3 | `GET /api/hr/leave-requests` |
| **QA-206** | AC-2 | `qa_e06_s5_hr_reads_every_balance` | SR-16 · FR-03 · BR-16 | `GET /api/hr/balances` |
| **QA-207** | AC-3 | `qa_e06_s5_hr_reads_one_request_with_history` | SR-16 · SR-13 · FR-11 | `GET /api/hr/leave-requests/:id` |
| **QA-208** | AC-4 | `qa_e06_s5_hr_has_no_write_route` | SR-16 · D-P1-11 · A-9 · NFR-06 | `POST .../approve` |
| **QA-209** | AC-5 | `qa_e06_s5_hr_read_changes_no_balance` | SR-03 · INV-8 · SR-16 | `GET /api/hr/balances` |

#### E-06-S10 — Find records by a name typed in Bangla or English

**Epic.** E-06 — Access, Accounts And The Demo Dataset

*PRD capability group E-06 · Requirements FR-07, FR-08, FR-12, UX-04 · Goals G-2, G-3*

**Assigned to U-6 — HR Records.** Component **C-7**. AC-1's surface is `GET /api/hr/leave-requests`, served by C-7.

**Story traces to:** BR-20 · SR-20 · NFR-14

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a record's name is stored in Bangla, when that name is typed into the search field, then the matching record is returned. | SR-20 · BR-20 · NFR-14 |
| **AC-2** | Given a record's name is stored in English, when that name is typed into the search field, then the matching record is returned. | SR-20 · BR-20 · NFR-14 |
| **AC-3** | Given a name is typed in Bangla, when it is saved, then it round-trips unchanged through saving and printing. | SR-20 · NFR-14 · BR-20 |
| **AC-4** | Given a search is run by a manager, when the results are returned, then they are restricted to that manager's own team. | SR-09 · SR-14 · SR-20 · FR-12 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-228** | AC-1 | `qa_e06_s10_bangla_search_finds_the_record` | SR-20 · BR-20 · NFR-14 | `GET /api/hr/leave-requests` |
| **QA-229** | AC-2 | `qa_e06_s10_english_search_finds_the_record` | SR-20 · BR-20 · NFR-14 | `GET /api/hr/leave-requests` |
| **QA-230** | AC-3 | `qa_e06_s10_bangla_name_round_trips` | SR-20 · NFR-14 · BR-20 | *(model + API)* |
| **QA-231** | AC-4 | `qa_e06_s10_manager_search_is_limited_to_own_team` | SR-09 · SR-14 · SR-20 | `GET /api/manager/leave-requests` |

### U-7 — Letters

**9 stories.**

#### E-05-S1 — Download the letter for my approved request

**Epic.** E-05 — Approval Letters

*PRD capability group E-05 · Requirement FR-06 · Goal G-4 · Incident I-4*

**Assigned to U-7 — Letters.** Component **C-8**. AC-1's surface is `GET /api/leave-requests/:id/letter`, served by C-8.

**Story traces to:** FR-06 · SR-19 · BR-19

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Rumana's request has status **APPROVED**, when she calls the letter endpoint for it, then it is answered with a **200** status code and a PDF body. | SR-19 · FR-06 · BR-19 |
| **AC-2** | Given Rumana's request is still **PENDING**, when she calls the letter endpoint for it, then it is refused with a **404** status code. | SR-19 · FR-06 · SRS §2.3 |
| **AC-3** | Given a signed-in employee calls the letter endpoint with no valid access token, then it is refused with a **401** status code. | SR-19 · NFR-07 · SR-15 |
| **AC-4** | Given the letter is returned, when it is downloaded, then it is a PDF and it is the **only** route that returns a non-JSON body. | SR-19 · FR-06 · SRS §2.3 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-156** | AC-1 | `qa_e05_s1_letter_returns_200_pdf` | SR-19 · FR-06 · BR-19 | `GET /api/leave-requests/:id/letter` |
| **QA-157** | AC-2 | `qa_e05_s1_letter_for_pending_request_404` | SR-19 · FR-06 | `GET /api/leave-requests/:id/letter` |
| **QA-158** | AC-3 | `qa_e05_s1_letter_unauthenticated_401` | NFR-07 · SR-15 | `GET /api/leave-requests/:id/letter` |
| **QA-159** | AC-4 | `qa_e05_s1_letter_is_the_only_non_json_route` | SR-19 · FR-06 | `GET /api/leave-requests/:id/letter` |

#### E-05-S2 — Get the letter with exactly its seven fields in my chosen language

**Epic.** E-05 — Approval Letters

*PRD capability group E-05 · Requirement FR-06 · Goal G-4 · Incident I-4*

**Assigned to U-7 — Letters.** Component **C-8**. AC-1's surface is `GET .../letter`, served by C-8.

**Story traces to:** FR-06 · SR-18 · SR-20 · NFR-14 · BR-18 · A-7

**Acceptance criteria — 5.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a letter is rendered, when it is read, then it carries exactly **seven** fields — employee name, leave type, start date, end date, total working days, approval status, approval date. | SR-18 · BR-18 · FR-06 · BRD A-7 |
| **AC-2** | Given Rumana chooses English, when the letter is rendered, then it is in English with those seven fields. | SR-18 · SR-20 · FR-06 |
| **AC-3** | Given Rumana chooses Bangla, when the letter is rendered, then it is in Bangla with the **same seven** fields. | SR-18 · SR-20 · NFR-14 · FR-06 |
| **AC-4** | Given the letter is rendered in English and in Bangla, when the two are compared, then they carry the same seven fields. | SR-18 · BR-18 · FR-06 |
| **AC-5** | Given a letter is rendered, when it is read, then it contains **no** letterhead, **no** address and **no** signature line. | SR-18 · D-P1-14 · BR-18 · FR-06 |

**QA checkpoints — 5.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-160** | AC-1 | `qa_e05_s2_letter_has_exactly_seven_fields` | SR-18 · BR-18 · A-7 | `GET .../letter` |
| **QA-161** | AC-2 | `qa_e05_s2_english_letter_is_english` | SR-18 · SR-20 | `GET .../letter` |
| **QA-162** | AC-3 | `qa_e05_s2_bangla_letter_has_same_seven_fields` | SR-18 · SR-20 · NFR-14 | `GET .../letter` |
| **QA-163** | AC-4 | `qa_e05_s2_both_locales_carry_the_same_fields` | SR-18 · BR-18 | `GET .../letter` |
| **QA-164** | AC-5 | `qa_e05_s2_letter_has_no_letterhead_address_or_signature` | SR-18 · D-P1-14 | `GET .../letter` |

#### E-05-S3 — Get the letter with no unresolved placeholder

**Epic.** E-05 — Approval Letters

*PRD capability group E-05 · Requirement FR-06 · Goal G-4 · Incident I-4*

**Assigned to U-7 — Letters.** Component **C-8**. AC-1's surface is `GET .../letter`, served by C-8.

**Story traces to:** FR-06 · SR-18 · INV-10 · A-7 · I-4

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a letter is rendered, when its text is read, then it contains **no** `{{...}}` placeholder. | INV-10 · SR-18 · FR-06 · **I-4** |
| **AC-2** | Given a letter is rendered, when its text is read, then it does not begin with the text "Dear {{name}}". | INV-10 · SR-18 · FR-06 · **I-4** |
| **AC-3** | Given a letter is rendered, when each of the seven fields is read, then each carries a value drawn from the retained approved request. | INV-10 · SR-18 · SR-19 · FR-06 |
| **AC-4** | Given the request was approved with a manager comment, when the letter is rendered, then no `{{...}}` placeholder appears anywhere in it. | INV-10 · SR-10 · FR-06 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-165** | AC-1 | `qa_e05_s3_letter_contains_no_placeholder` | INV-10 · SR-18 · **I-4** | `GET .../letter` |
| **QA-166** | AC-2 | `qa_e05_s3_letter_does_not_say_dear_placeholder_name` | INV-10 · SR-18 · **I-4** | `GET .../letter` |
| **QA-167** | AC-3 | `qa_e05_s3_letter_fields_come_from_the_request` | INV-10 · SR-19 | `GET .../letter` |
| **QA-168** | AC-4 | `qa_e05_s3_letter_with_comment_has_no_placeholder` | INV-10 · SR-10 | `GET .../letter` |

#### E-05-S4 — Get the letter with my name correct in both scripts

**Epic.** E-05 — Approval Letters

*PRD capability group E-05 · Requirement FR-06 · Goal G-4 · Incident I-4*

**Assigned to U-7 — Letters.** Component **C-8**. AC-1's surface is `GET .../letter`, served by C-8.

**Story traces to:** FR-06 · SR-20 · NFR-14 · A-7

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given the seeded employee's name is stored as **রুমানা বেগম**, when the Bangla letter is rendered, then it shows **রুমানা বেগম** — not the English form and not an empty or corrupted value. | SR-20 · NFR-14 · FR-06 · BRD A-7 |
| **AC-2** | Given the same employee's name is stored in English, when the English letter is rendered, then it shows the English form. | SR-20 · NFR-14 · FR-06 |
| **AC-3** | Given the Bangla name is saved, when it is read back, then it is unchanged — the name round-trips through saving and printing. | SR-20 · NFR-14 · BR-20 |
| **AC-4** | Given a Bangla name is typed into the search field, when the search is run, then the matching record is found. | SR-20 · BR-20 · NFR-14 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-169** | AC-1 | `qa_e05_s4_bangla_name_prints_correctly` | SR-20 · NFR-14 · A-7 | `GET .../letter` |
| **QA-170** | AC-2 | `qa_e05_s4_english_name_prints_correctly` | SR-20 · NFR-14 | `GET .../letter` |
| **QA-171** | AC-3 | `qa_e05_s4_bangla_name_round_trips` | SR-20 · NFR-14 · BR-20 | *(model + API)* |
| **QA-172** | AC-4 | `qa_e05_s4_bangla_search_finds_the_record` | SR-20 · BR-20 · NFR-14 | `GET /api/hr/leave-requests` |

#### E-05-S5 — See the working-day breakdown by calendar year on a multi-year letter

**Epic.** E-05 — Approval Letters

*PRD capability group E-05 · Requirement FR-06 · Goal G-4 · Incident I-4*

**Assigned to U-7 — Letters.** Component **C-8**. AC-1's surface is `GET .../letter`, served by C-8.

**Story traces to:** FR-06 · FR-10 · SR-05 · INV-1

**Acceptance criteria — 3.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a request from 28 December 2028 to 3 January 2029 was approved, when the letter is rendered, then it shows **2 working days in 2028** and **3 working days in 2029**. | SR-05, INV-1 · FR-10 · SRS §6.2 |
| **AC-2** | Given a request that does not cross the year end, when the letter is rendered, then it shows the total working days for that single leave year. | SR-05 · FR-06 · FR-10 |
| **AC-3** | Given a multi-year letter, when its breakdown is read, then the portions sum to the request's total working days. | INV-1 · SR-05 · FR-10 |

**QA checkpoints — 3.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-173** | AC-1 | `qa_e05_s5_multi_year_letter_shows_the_split` | SR-05, INV-1 · SRS §6.2 | `GET .../letter` |
| **QA-174** | AC-2 | `qa_e05_s5_single_year_letter_shows_total_days` | SR-05 · FR-10 | `GET .../letter` |
| **QA-175** | AC-3 | `qa_e05_s5_letter_portions_sum_to_the_total` | INV-1 · SR-05 | `GET .../letter` |

#### E-05-S6 — Get the letter generated on demand, with no copy stored

**Epic.** E-05 — Approval Letters

*PRD capability group E-05 · Requirement FR-06 · Goal G-4 · Incident I-4*

**Assigned to U-7 — Letters.** Component **C-8**. AC-1's surface is `GET .../letter`, served by C-8.

**Story traces to:** FR-06 · SR-19

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a request was approved, when the letter is requested twice, then each response is generated from the retained approved request. | SR-19 · FR-06 · BR-19 |
| **AC-2** | Given an approved request has had its letter downloaded, when the stored data is examined, then **no** PDF copy of the letter is held for that request. | SR-19 · BR-19 · D-P1-15 · FR-06 |
| **AC-3** | Given an approved request's letter is rendered, when the request record is read, then the letter's seven fields come from that record rather than from a separately stored document. | SR-19 · INV-10 · FR-06 · P-5 |
| **AC-4** | Given a request is rejected, when the letter endpoint is called for it, then it is refused with a **404** status code and **no** file is produced. | SR-19 · FR-06 · SRS §2.3 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-176** | AC-1 | `qa_e05_s6_letter_generated_each_time_from_the_request` | SR-19 · FR-06 · BR-19 | `GET .../letter` |
| **QA-177** | AC-2 | `qa_e05_s6_no_stored_pdf_copy_exists` | SR-19 · BR-19 · D-P1-15 | *(storage)* |
| **QA-178** | AC-3 | `qa_e05_s6_letter_fields_come_from_the_request_record` | SR-19 · INV-10 · P-5 | `GET .../letter` |
| **QA-179** | AC-4 | `qa_e05_s6_rejected_request_letter_404_no_file` | SR-19 · FR-06 | `GET .../letter` |

#### E-05-S7 — Be refused another employee's letter

**Epic.** E-05 — Approval Letters

*PRD capability group E-05 · Requirement FR-06 · Goal G-4 · Incident I-4*

**Assigned to U-7 — Letters.** Component **C-8**. AC-1's surface is `GET .../letter`, served by C-8.

**Story traces to:** FR-06 · SR-14 · SR-19

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given a request belongs to Shahidul Islam, when Tanvir Hasan calls the letter endpoint for it, then it is refused with a **404** status code. | SR-19 · SR-14 · FR-06 · NFR-13 |
| **AC-2** | Given a request belongs to any employee, when Nusrat Jahan the HR officer calls the letter endpoint for it, then it is refused with a **404** status code. | SR-16, SR-19 · FR-06 · BR-16 · D-P1-15 |
| **AC-3** | Given the HR officer requests a letter, then the refusal does not confirm that the record exists. | SR-14 · NFR-13 · BR-14 · FR-06 |
| **AC-4** | Given the request's owner calls the letter endpoint for their own approved request, then it is answered with a **200** status code. | SR-19 · FR-06 · SR-14 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-180** | AC-1 | `qa_e05_s7_manager_cannot_open_another_letter` | SR-19 · SR-14 · FR-06 | `GET .../letter` |
| **QA-181** | AC-2 | `qa_e05_s7_hr_cannot_open_any_letter` | SR-16, SR-19 · BR-16 · D-P1-15 | `GET .../letter` |
| **QA-182** | AC-3 | `qa_e05_s7_letter_refusal_does_not_confirm_existence` | SR-14 · NFR-13 · BR-14 | `GET .../letter` |
| **QA-183** | AC-4 | `qa_e05_s7_owner_can_open_their_own_letter` | SR-19 · FR-06 | `GET .../letter` |

#### E-05-S8 — Get the letter in the template for my leave type, or the generic one

**Epic.** E-05 — Approval Letters

*PRD capability group E-05 · Requirement FR-06 · Goal G-4 · Incident I-4*

**Assigned to U-7 — Letters.** Component **C-8**. AC-1's surface is `GET .../letter`, served by C-8.

**Story traces to:** FR-06 · SR-18 · REL-9

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given an active Annual Leave template exists for the requested locale, when an Annual Leave letter is rendered, then the **leave-type-specific** template is used. | REL-9 · SR-18 · FR-06 |
| **AC-2** | Given no active template exists for that leave type in that locale, when the letter is rendered, then the **generic** template for that locale is used. | REL-9 · SR-18 · FR-06 |
| **AC-3** | Given the chosen template, when it is rendered, then it is one whose `is_active` value is **true**. | REL-9 · SRS §3.6 · FR-06 |
| **AC-4** | Given the chosen template is rendered, when the letter is read, then it holds the same seven fields as every other rendering. | SR-18 · INV-10 · FR-06 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-184** | AC-1 | `qa_e05_s8_leave_type_specific_template_is_used` | REL-9 · SR-18 | `GET .../letter` |
| **QA-185** | AC-2 | `qa_e05_s8_generic_template_is_the_fallback` | REL-9 · SR-18 | `GET .../letter` |
| **QA-186** | AC-3 | `qa_e05_s8_chosen_template_is_active` | REL-9 · SRS §3.6 | `GET .../letter` |
| **QA-187** | AC-4 | `qa_e05_s8_template_rendering_has_the_seven_fields` | SR-18 · INV-10 | `GET .../letter` |

#### E-06-S6 — Have the HR officer refused a letter

**Epic.** E-06 — Access, Accounts And The Demo Dataset

*PRD capability group E-06 · Requirements FR-07, FR-08, FR-12, UX-04 · Goals G-2, G-3*

**Assigned to U-7 — Letters.** Component **C-8**. AC-1's surface is `GET .../letter`, served by C-8.

**Story traces to:** FR-06 · SR-16 · A-9

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given Nusrat Jahan calls the letter endpoint for any employee's approved request, then it is refused with a **404** status code. | SR-16, SR-19 · FR-06 · BR-16 · D-P1-15 |
| **AC-2** | Given the HR officer can read every employee's request record, when the record is read, then it carries no letter content. | SR-16 · BR-16 · FR-06 · INV-10 |
| **AC-3** | Given the HR officer's read access, when the refusal is returned, then it does not confirm that the letter exists. | SR-14 · NFR-13 · BR-14 · FR-06 |
| **AC-4** | Given the request's owner calls the letter endpoint for their own approved request, then it is answered with a **200** status code. | SR-19 · FR-06 · SR-16 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-210** | AC-1 | `qa_e06_s6_hr_letter_404` | SR-16, SR-19 · FR-06 · BR-16 | `GET .../letter` |
| **QA-211** | AC-2 | `qa_e06_s6_hr_record_carries_no_letter_content` | SR-16 · BR-16 · FR-06 | `GET /api/hr/leave-requests/:id` |
| **QA-212** | AC-3 | `qa_e06_s6_hr_letter_refusal_does_not_confirm_existence` | SR-14 · NFR-13 · BR-14 | `GET .../letter` |
| **QA-213** | AC-4 | `qa_e06_s6_owner_letter_still_200` | SR-19 · FR-06 · SR-16 | `GET .../letter` |

### U-8 — Web

**1 story.**

#### E-06-S9 — Work every page on a phone and with the keyboard alone

**Epic.** E-06 — Access, Accounts And The Demo Dataset

*PRD capability group E-06 · Requirements FR-07, FR-08, FR-12, UX-04 · Goals G-2, G-3*

**Assigned to U-8 — Web.** Component **W-1 … W-5**. AC-1's surface is `*(web)*` and its `Proves` column names **UX-04** — *"any page of the system"*. That is the `web/` part as a whole, W-1 … W-5.

**Story traces to:** UX-04 · mentor Code and Git 6

**Acceptance criteria — 4.**

| # | Criterion | Traces to |
|---|-----------|-----------|
| **AC-1** | Given any page of the system, when it is viewed on a phone-sized screen, then its content is readable without horizontal scrolling. | UX-04 · mentor Code and Git 6 |
| **AC-2** | Given any page of the system, when it is operated with the keyboard alone, then every control is reachable and operable without a mouse. | UX-04 · mentor Code and Git 6 |
| **AC-3** | Given any page of the system, when it is read, then every input has a real label and no placeholder is doing the label's job. | UX-04 · mentor Code and Git 6 |
| **AC-4** | Given any page of the system, when it is read, then it uses one consistent style, with no filler text, no random gradients and no emoji used as icons. | UX-04 · mentor Code and Git 6 |

**QA checkpoints — 4.**

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| **QA-224** | AC-1 | `qa_e06_s9_page_readable_on_a_phone` | UX-04 · mentor Code and Git 6 | *(web)* |
| **QA-225** | AC-2 | `qa_e06_s9_page_operable_with_keyboard_alone` | UX-04 · mentor Code and Git 6 | *(web)* |
| **QA-226** | AC-3 | `qa_e06_s9_every_input_has_a_real_label` | UX-04 · mentor Code and Git 6 | *(web)* |
| **QA-227** | AC-4 | `qa_e06_s9_no_filler_gradients_or_emoji_icons` | UX-04 · mentor Code and Git 6 | *(web)* |

### U-9 — End-to-End

**No story is assigned to U-9.** U-9 owns no component — the plan's map records it as `*(not a component — `components.md` §4)*` — so no story's AC-1 surface resolves to it. U-9 holds the `e2e/` suite and the cross-unit regression runs, and Q5's answer places the **API-level and browser-level end-to-end checkpoints** there, built after the required units are ready. See `unit-of-work.md` §6.2 and §6.3.9.

---

## 3. The Reverse Index — Unit → Stories

| Unit | Stories | Story ids |
|------|---------|-----------|
| **U-1 — Foundations and Data Access** | 5 | E-01-S5, E-01-S7, E-06-S11, E-06-S13, E-06-S14 |
| **U-2 — Pure Domain Rules** | 1 | E-03-S8 |
| **U-3 — Access and Accounts** | 4 | E-01-S1, E-06-S1, E-06-S2, E-06-S12 |
| **U-4 — Employee Leave** | 23 | E-01-S2, E-01-S3, E-01-S4, E-01-S6, E-02-S1, E-02-S2, E-02-S3, E-02-S4, E-02-S5, E-02-S6, E-03-S1, E-03-S2, E-03-S3, E-03-S4, E-03-S6, E-03-S7, E-03-S9, E-03-S10, E-04-S6, E-06-S3, E-06-S7, E-06-S15, E-06-S16 |
| **U-5 — Manager Decisions** | 13 | E-03-S5, E-04-S1, E-04-S2, E-04-S3, E-04-S4, E-04-S5, E-04-S7, E-04-S8, E-04-S9, E-04-S10, E-04-S11, E-06-S4, E-06-S8 |
| **U-6 — HR Records** | 2 | E-06-S5, E-06-S10 |
| **U-7 — Letters** | 9 | E-05-S1, E-05-S2, E-05-S3, E-05-S4, E-05-S5, E-05-S6, E-05-S7, E-05-S8, E-06-S6 |
| **U-8 — Web** | 1 | E-06-S9 |
| **U-9 — End-to-End** | 0 | *(none — see §1.6)* |
| | **58** | |

**Every story appears exactly once.** The forward map in §2 and this reverse index are the same assignment read in two directions; neither adds nor removes a story.

---

## 4. The Criterion And Checkpoint Accounting

### 4.1 The totals

| Quantity | Count | Source |
|----------|-------|--------|
| Epics | **6** | `epics.md` §3 — E-01 … E-06 |
| Stories | **58** | `stories.md` — E-01: 7, E-02: 6, E-03: 10, E-04: 11, E-05: 8, E-06: 16 |
| Acceptance criteria | **261** | `stories.md` — one `Traces to:` line on every criterion |
| Numbered QA checkpoints | **261** | `qa-checkpoints.md` §2 register — QA-001 … QA-261 |
| §6 inactive-account rows | **5** | `qa-checkpoints.md` §6 — QA-192a … QA-192e |
| Total checkpoint rows | **266** | §2 + §6 |
| Criteria ↔ §2 checkpoints | **261 ↔ 261** | bijection — every criterion has exactly one checkpoint, and every §2 checkpoint names exactly one criterion |
| Stories assigned to a unit | **58 of 58** | §2 above |
| Stories assigned to more than one unit | **0** | §3 above |
| Stories with no unit | **0** | §3 above |

### 4.2 The per-story criterion and checkpoint counts

| Story | Unit | Criteria | §2 checkpoints | §6 rows | Total rows |
|-------|------|----------|----------------|---------|------------|
| **E-01-S1** | U-3 | 4 | 4 | — | 4 |
| **E-01-S2** | U-4 | 5 | 5 | — | 5 |
| **E-01-S3** | U-4 | 4 | 4 | — | 4 |
| **E-01-S4** | U-4 | 5 | 5 | — | 5 |
| **E-01-S5** | U-1 | 2 | 2 | — | 2 |
| **E-01-S6** | U-4 | 5 | 5 | — | 5 |
| **E-01-S7** | U-1 | 4 | 4 | — | 4 |
| **E-02-S1** | U-4 | 7 | 7 | — | 7 |
| **E-02-S2** | U-4 | 6 | 6 | — | 6 |
| **E-02-S3** | U-4 | 4 | 4 | — | 4 |
| **E-02-S4** | U-4 | 4 | 4 | — | 4 |
| **E-02-S5** | U-4 | 5 | 5 | — | 5 |
| **E-02-S6** | U-4 | 4 | 4 | — | 4 |
| **E-03-S1** | U-4 | 5 | 5 | — | 5 |
| **E-03-S2** | U-4 | 4 | 4 | — | 4 |
| **E-03-S3** | U-4 | 3 | 3 | — | 3 |
| **E-03-S4** | U-4 | 7 | 7 | — | 7 |
| **E-03-S5** | U-5 | 4 | 4 | — | 4 |
| **E-03-S6** | U-4 | 4 | 4 | — | 4 |
| **E-03-S7** | U-4 | 3 | 3 | — | 3 |
| **E-03-S8** | U-2 | 5 | 5 | — | 5 |
| **E-03-S9** | U-4 | 4 | 4 | — | 4 |
| **E-03-S10** | U-4 | 3 | 3 | — | 3 |
| **E-04-S1** | U-5 | 5 | 5 | — | 5 |
| **E-04-S2** | U-5 | 4 | 4 | — | 4 |
| **E-04-S3** | U-5 | 4 | 4 | — | 4 |
| **E-04-S4** | U-5 | 8 | 8 | — | 8 |
| **E-04-S5** | U-5 | 7 | 7 | — | 7 |
| **E-04-S6** | U-4 | 4 | 4 | — | 4 |
| **E-04-S7** | U-5 | 4 | 4 | — | 4 |
| **E-04-S8** | U-5 | 4 | 4 | — | 4 |
| **E-04-S9** | U-5 | 5 | 5 | — | 5 |
| **E-04-S10** | U-5 | 5 | 5 | — | 5 |
| **E-04-S11** | U-5 | 4 | 4 | — | 4 |
| **E-05-S1** | U-7 | 4 | 4 | — | 4 |
| **E-05-S2** | U-7 | 5 | 5 | — | 5 |
| **E-05-S3** | U-7 | 4 | 4 | — | 4 |
| **E-05-S4** | U-7 | 4 | 4 | — | 4 |
| **E-05-S5** | U-7 | 3 | 3 | — | 3 |
| **E-05-S6** | U-7 | 4 | 4 | — | 4 |
| **E-05-S7** | U-7 | 4 | 4 | — | 4 |
| **E-05-S8** | U-7 | 4 | 4 | — | 4 |
| **E-06-S1** | U-3 | 5 | 5 | 5 | 10 |
| **E-06-S2** | U-3 | 5 | 5 | — | 5 |
| **E-06-S3** | U-4 | 4 | 4 | — | 4 |
| **E-06-S4** | U-5 | 4 | 4 | — | 4 |
| **E-06-S5** | U-6 | 5 | 5 | — | 5 |
| **E-06-S6** | U-7 | 4 | 4 | — | 4 |
| **E-06-S7** | U-4 | 6 | 6 | — | 6 |
| **E-06-S8** | U-5 | 4 | 4 | — | 4 |
| **E-06-S9** | U-8 | 4 | 4 | — | 4 |
| **E-06-S10** | U-6 | 4 | 4 | — | 4 |
| **E-06-S11** | U-1 | 5 | 5 | — | 5 |
| **E-06-S12** | U-3 | 5 | 5 | — | 5 |
| **E-06-S13** | U-1 | 5 | 5 | — | 5 |
| **E-06-S14** | U-1 | 4 | 4 | — | 4 |
| **E-06-S15** | U-4 | 5 | 5 | — | 5 |
| **E-06-S16** | U-4 | 5 | 5 | — | 5 |
| | | **261** | **261** | **5** | **266** |

### 4.3 The per-unit criterion and checkpoint counts

| Unit | Stories | Criteria | §2 checkpoints | §6 rows | Total rows |
|------|--------|----------|----------------|---------|------------|
| **U-1 — Foundations and Data Access** | 5 | 20 | 20 | — | 20 |
| **U-2 — Pure Domain Rules** | 1 | 5 | 5 | — | 5 |
| **U-3 — Access and Accounts** | 4 | 19 | 19 | 5 | 24 |
| **U-4 — Employee Leave** | 23 | 106 | 106 | — | 106 |
| **U-5 — Manager Decisions** | 13 | 62 | 62 | — | 62 |
| **U-6 — HR Records** | 2 | 9 | 9 | — | 9 |
| **U-7 — Letters** | 9 | 36 | 36 | — | 36 |
| **U-8 — Web** | 1 | 4 | 4 | — | 4 |
| **U-9 — End-to-End** | 0 | 0 | 0 | — | 0 |
| | **58** | **261** | **261** | **5** | **266** |

### 4.4 The endpoint coverage carried through

`qa-checkpoints.md` §5 records that **sixteen of the SRS's seventeen endpoints** have a good-input and a bad-input checkpoint. The seventeenth is `POST /api/auth/logout`, and it is **not covered** — see §5. Nothing in this document changes that count, and no checkpoint was created to change it.

| # | Endpoint | Component | Unit | Covered at Gate F |
|---|----------|-----------|------|-------------------|
| 1 | `POST /api/auth/login` | C-1 | U-3 | Yes |
| 2 | `POST /api/auth/logout` | C-1 | U-3 | **No — see §5** |
| 3 | `GET /api/leave-types` | C-3 | U-3 | Yes |
| 4 | `GET /api/leave-requests` | C-4 | U-4 | Yes |
| 5 | `GET /api/leave-requests/:id` | C-4 | U-4 | Yes |
| 6 | `POST /api/leave-requests/preview` | C-4 | U-4 | Yes |
| 7 | `POST /api/leave-requests` | C-4 | U-4 | Yes |
| 8 | `POST /api/leave-requests/:id/cancel` | C-4 | U-4 | Yes |
| 9 | `GET /api/balances` | C-5 | U-4 | Yes |
| 10 | `GET /api/manager/leave-requests` | C-6 | U-5 | Yes |
| 11 | `GET /api/manager/leave-requests/:id` | C-6 | U-5 | Yes |
| 12 | `POST /api/manager/leave-requests/:id/approve` | C-6 | U-5 | Yes |
| 13 | `POST /api/manager/leave-requests/:id/reject` | C-6 | U-5 | Yes |
| 14 | `GET /api/hr/leave-requests` | C-7 | U-6 | Yes |
| 15 | `GET /api/hr/leave-requests/:id` | C-7 | U-6 | Yes |
| 16 | `GET /api/hr/balances` | C-7 | U-6 | Yes |
| 17 | `GET /api/leave-requests/:id/letter` | C-8 | U-7 | Yes |

**Seventeen endpoints. Sixteen covered at Gate F. One not covered.** The endpoint count, the component count (**15** `api/` + **5** `web/`), the service count (**7**) and the transaction count (**3**) are all unchanged from the approved Gate H design.

---

## 5. The Logout Coverage Gap

**`POST /api/auth/logout` has no Gate F story, no acceptance criterion and no QA checkpoint.** This section states the gap. **It does not fill it.**

| Aspect | Position |
|--------|----------|
| **Why the gap exists** | The endpoint was added at **Gate H** on 2026-12-15 by the user's **U-1 decision B**, **after Gate F had already closed**. Gate F could not cover an endpoint that did not yet exist |
| **The user's decision** | **Option 1 — count only, mark it untested.** Recorded in `aidlc-state.md` Open Item 23 and Open Item 25 |
| **Where the endpoint lives** | **C-1 Auth**, served by **S-1 `AuthService.logout`**, in **U-3 — Access and Accounts**. `components.md` §2 row C-1 and the §4 endpoint map row 2 |
| **What is specified** | SRS §2.2 — the seventeenth endpoint. `components.md` C-1's *logout contract* table |
| **What is designed** | `component-methods.md` §2.1 — the cookie definition. `services.md` — `AuthService.logout`, and §5.4's *"Logout — it writes nothing"* |
| **What is missing** | A Gate F story. An acceptance criterion. A QA checkpoint. **None of the three exists, and none was created here** |
| **Carried as** | **Open Item 25** in `aidlc-state.md` |

### 5.1 The approved endpoint contract — stated, not covered

Q7's answer directs that the gap be stated **in the unit that owns the endpoint**, with the endpoint's approved contract documented and its coverage stated as absent. The contract is below. **Documenting a contract is not creating coverage** — no criterion and no checkpoint accompanies it.

| Aspect | The approved contract |
|--------|------------------------|
| **Method and path** | `POST /api/auth/logout` |
| **Access** | **Authenticated** — like every other route (NFR-06, deny by default) |
| **Success** | **204** — the access-token cookie is cleared from the browser |
| **Errors** | **401** when no valid credential is presented |
| **Body** | None. The request takes no body and the response has none |
| **Server state** | **None.** It writes nothing, reads nothing beyond the credential check, and opens no transaction |
| **Idempotent** | Yes. Clearing a cookie that is already absent is not an error; a valid credential always yields **204** |
| **Revocation** | **None.** No session table, no token denylist, no refresh-token mechanism, no new persistence. A JWT captured before the logout stays valid until its normal expiry |
| **Cookie clearing** | The clearing cookie must match the creation cookie in **name**, **`Path`** (`/api`) and **`Domain`**, with `Max-Age=0` or an `Expires` date in the past, an empty value, and `HttpOnly`, `Secure` and `SameSite=Strict` preserved. A `Path` or `Domain` mismatch creates a **second** cookie and leaves the original in place |
| **D-P1-42** | **Unchanged.** Deactivation is not a revocation switch and neither is logout. Both leave an already-issued token effective until its normal expiry |

### 5.2 What this means for U-3

U-3 owns the endpoint. **U-3's validation requirements therefore do not close it.** `unit-of-work.md` §6.3.3 records the contract and records the absence of coverage in the same place, so that a reader who would otherwise assume coverage sees the gap. This is Q7's answer option **A**; the same gap is raised at the Units Generation approval boundary as option **C** requires.

---

## 6. What This Document Does Not Do

| Not done | Why |
|----------|-----|
| Create a story | The 58 are the approved Gate F set. Q7's answer forbids inventing one for the logout |
| Create an acceptance criterion | The 261 are the approved set. No criterion was added, removed or renumbered |
| Create a QA checkpoint | The 261 numbered rows plus QA-192a … QA-192e are the approved set. No checkpoint was added, removed or renumbered |
| Re-word a criterion or a `Traces to:` line | Every criterion and every trace below is verbatim from `stories.md`. Q8's answer forbids replacing or independently redefining the approved Gate F coverage |
| Change a unit boundary | The nine-unit map is the approved §5.2 map. U-1 … U-9, with C-5 and S-4 in U-4, C-13 wholly in U-7, and the ids inline. **No tenth unit** |
| Change a dependency | U-7 depends on U-4; U-4 does not depend on U-7; U-5 and U-6 depend only on U-1, U-2 and U-3. See `unit-of-work-dependency.md` |
| Decide the build order | The build order is **derived and presented for approval** in `unit-of-work-dependency.md` §4. This document does not assume it |
| Assign people | Q9's answer — this is a single-developer learning project, and no approved source names a team. Ownership here is **technical**, at the module and unit level |
| Pull in Functional Design, Construction or Operations work | Q10's answer — a unit contains only its approved component ownership and unit-level scope |
| Modify any approved artefact | `stories.md`, `qa-checkpoints.md`, `epics.md`, `personas.md`, the four requirement documents, the five Gate H design documents and the three other plan documents are **read-only inputs**. None was written |

---

**End of the Unit of Work Story Map — 58 stories, each assigned to exactly one unit; 261 acceptance criteria and 266 checkpoint rows carried through by reference; the logout coverage gap stated and not filled.**
