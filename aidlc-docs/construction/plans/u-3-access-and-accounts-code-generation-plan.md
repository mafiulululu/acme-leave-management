# Code Generation Plan — U-3 Access and Accounts

**Stage:** Construction — Code Generation, **Part 1 (Planning)** and **Part 2 (Generation)**
**Date:** 2026-12-17
**Status:** Part 1 approved 2026-12-17. **Part 2 Steps 1–7, 15 and 17 executed.** The six NOT APPLICABLE steps are recorded as such. The workflow's closing sequence (Part 2, Steps 12–16) is open.
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/code-generation.md` Part 1, Steps 1–9, and Part 2, Steps 10–16
**Authorized by:** the user's message of 2026-12-17 — *"Continue the approved implementation workflow from U-3 onward. Keep all mandatory requirements, implementation steps and approval gates…"* (recorded verbatim in `aidlc-docs/audit.md` Entry 101 §1)
**Unit slug:** `u-3-access-and-accounts` — identical to the slug the Functional Design, NFR Requirements, NFR Design and Infrastructure Design plans used. The workflow's `{unit-name}` placeholder is not fixed by any approved document; this slug is a **directory-placement choice only**.

> **This plan is the single source of truth for U-3's Code Generation.** Under `code-generation.md` Part 2's Generation Phase Rules, generation executes **only** what is written here, in this step order, with no deviation. Nothing outside this plan may be generated, renamed or reordered. Where this plan records a step as NOT APPLICABLE, that is a recorded decision, not an omission.

---

## 1. Step 1 — Analyze Unit Context

### 1.1 The unit

U-3 is the access boundary. From `functional-design/business-logic-model.md` §1:

> *"U-3 is the access boundary: **who is calling, may they see this thing, and what are the three fixed leave types.**"*

It owns **C-1** Auth · **C-2** Identity & Access · **C-3** Leave Types · **S-1** `AuthService` · **S-2** `LeaveTypesService`. It owns the initial shared OpenAPI document (**D-UG-01**). It owns the two files `common/guards/ownership.guard.ts` and `common/guards/role.guard.ts`. It runs **no transaction**. It depends on **U-1** and **U-2**. It carries **Open Item 25**.

### 1.2 Step 1 sources read

| Source | Read |
|--------|------|
| `aidlc-docs/inception/application-design/unit-of-work.md` | §5.1–§5.6, §6.1–§6.3.3, and lines 205–220 (the eleven component responsibilities) |
| `aidlc-docs/inception/application-design/unit-of-work-story-map.md` | §2, U-3 — 4 stories, 19 ACs, 24 checkpoint rows |
| `aidlc-docs/inception/application-design/unit-of-work-dependency.md` | U-3's dependency rows, wave row 2, §3.3, the milestone row, the downstream table |
| `aidlc-docs/inception/application-design/components.md` | C-1 (lines 54–113), C-2 (115–158), C-3 (160–173), §5 endpoint map (465–489), §6.1–§6.2 |
| `aidlc-docs/inception/application-design/component-methods.md` | §2.1–§2.3, §3, §4 (lines 79–248) |
| `aidlc-docs/inception/application-design/component-dependency.md` | lines 30–45, §7.1–§7.2 (185–225) |
| `aidlc-docs/inception/application-design/services.md` | §4.1, §4.2, §5.4 |
| `aidlc-docs/inception/requirements/srs.md` | §2.2, §2.6, §2.7 |
| `aidlc-docs/construction/u-3-access-and-accounts/functional-design/` | `business-logic-model.md`, `business-rules.md`, `domain-entities.md` — all three in full |
| `aidlc-docs/construction/u-3-access-and-accounts/nfr-requirements/` | `nfr-requirements.md`, `tech-stack-decisions.md` — both in full |
| `aidlc-docs/construction/u-3-access-and-accounts/nfr-design/` | `nfr-design-patterns.md`, `logical-components.md` — both in full |
| `aidlc-docs/construction/u-3-access-and-accounts/infrastructure-design/` | `infrastructure-design.md`, `deployment-architecture.md` — both in full |
| `aidlc-docs/construction/testable-properties-register.md` | §3.1–§8 (lines 100–241) |
| `aidlc-docs/aidlc-state.md` | Open Items 25–38 |
| `api/` | `package.json`, `src/main.ts`, `src/app.module.ts`, `src/common/errors/*`, `src/persistence/*`, and the full 41-file `src` + `tests` tree |

### 1.3 Step 1 — the four checks

| # | Check | Finding |
|---|-------|---------|
| 1 | Unit context and dependencies understood | **Yes.** U-3 depends on U-1 (the six repositories, C-15) and U-2 (the four rule modules). Neither is upstream-blocked. U-1 and U-2 are both COMPLETE. |
| 2 | Unit's stories and acceptance criteria identified | **Yes.** 4 stories, 19 acceptance criteria, 24 checkpoint rows — §4.1 below. |
| 3 | Unit's components and interfaces identified | **Yes.** Three components, two services, seven approved signatures — §4.3 below. |
| 4 | Unit's data models and ownership identified | **Yes — none.** U-3 owns **no** entity, no table, no column and no migration. `domain-entities.md` §1–§9 declares value types and wire shapes only, and states *"This unit declares no request entity."* |

### 1.4 Where the approved checkpoints run — U-3 executes none of them

`unit-of-work.md` §6.2: 2 domain-rule checkpoints in U-2, 6 browser-level in U-9, the remaining **253** in U-9. U-3's 24 checkpoint rows are among those 253.

| Checkpoint | Criterion | Test name | Proves | Surface |
|------------|-----------|-----------|--------|---------|
| QA-001 | E-01-S1 AC-1 | `qa_e01_s1_exactly_three_leave_types` | exactly three rows | `GET /api/leave-types` |
| QA-002 | E-01-S1 AC-2 | `qa_e01_s1_leave_types_return_200` | 200 | `GET /api/leave-types` |
| QA-003 | E-01-S1 AC-3 | `qa_e01_s1_leave_types_unauthenticated_401` | 401 | `GET /api/leave-types` |
| QA-004 | E-01-S1 AC-4 | `qa_e01_s1_no_leave_type_mutation_route` | no mutation route exists | `*(no route)*` |
| QA-188 | E-06-S1 AC-1 | `qa_e06_s1_login_with_correct_credentials_200` | 200 + cookie | `POST /api/auth/login` |
| QA-189 | E-06-S1 AC-2 | `qa_e06_s1_login_wrong_password_401` | 401 | `POST /api/auth/login` |
| QA-190 | E-06-S1 AC-3 | `qa_e06_s1_login_malformed_body_422` | 422 | `POST /api/auth/login` |
| QA-191 | E-06-S1 AC-4 | `qa_e06_s1_login_response_carries_identity_and_role` | body shape | `POST /api/auth/login` |
| QA-192a | E-06-S1 AC-5 | `qa_e06_s1_login_inactive_account_401` | 401 | `POST /api/auth/login` |
| QA-192b | E-06-S1 AC-5 | `qa_e06_s1_inactive_existing_token_still_works_until_expiry` | D-P1-42 | `GET /api/leave-requests` |
| QA-192c | E-06-S1 AC-5 | `qa_e06_s1_inactive_leave_actions_continue_under_the_same_role` | D-P1-42 | `POST /api/leave-requests` |
| QA-192d | E-06-S1 AC-5 | `qa_e06_s1_inactive_visibility_is_unchanged` | D-P1-42 | `GET /api/manager/leave-requests` |
| QA-192e | E-06-S1 AC-5 | `qa_e06_s1_inactive_user_letter_stays_owner_only` | D-P1-42 | `GET /api/leave-requests/:id/letter` |
| QA-261 | E-06-S1 AC-5 | `qa_e06_s1_login_inactive_account_401_no_token` | no token issued | `POST /api/auth/login` |
| QA-192 | E-06-S2 AC-1 | `qa_e06_s2_employee_role_read_from_account` | EMPLOYEE | `POST /api/auth/login` |
| QA-193 | E-06-S2 AC-2 | `qa_e06_s2_manager_role_read_from_account` | MANAGER | `POST /api/auth/login` |
| QA-194 | E-06-S2 AC-3 | `qa_e06_s2_hr_officer_role_read_from_account` | HR_OFFICER | `POST /api/auth/login` |
| QA-195 | E-06-S2 AC-4 | `qa_e06_s2_role_in_request_body_is_ignored` | role field not honoured | `POST /api/auth/login` |
| QA-196 | E-06-S2 AC-5 | `qa_e06_s2_no_route_sets_a_role` | no route sets a role | `*(no route)*` |
| QA-237 | E-06-S12 AC-1 | `qa_e06_s12_no_account_creation_route` | absent | `*(no route)*` |
| QA-238 | E-06-S12 AC-2 | `qa_e06_s12_no_role_change_route` | absent | `*(no route)*` |
| QA-239 | E-06-S12 AC-3 | `qa_e06_s12_no_password_reset_route` | absent | `*(no route)*` |
| QA-240 | E-06-S12 AC-4 | `qa_e06_s12_no_team_assignment_route` | absent | `*(no route)*` |
| QA-241 | E-06-S12 AC-5 | `qa_e06_s12_seeded_accounts_unchanged` | seed unchanged | `*(seed)*` |

**U-3 executes none of these 24 rows.** They belong to U-9. U-3's own unit tests are **additional to** the 261 numbered rows (`unit-of-work.md` §6.2). **19 numbered rows + QA-192a…QA-192e = 24 checkpoint rows**, unchanged.

### 1.5 The sixteen boundary conditions U-3 implements

From `functional-design/business-rules.md` §1, identical to `unit-of-work.md` §6.3.3. Every one becomes an executable check in U-3's own tests.

| # | Condition | Traces to |
|---|-----------|-----------|
| 1 | The role is read from the account record only | SR-15 · FR-07 · D-P1-18 · SECURITY-08 |
| 2 | Bad credentials and an inactive account answer the **same** 401 | SRS §2.2 · D-P1-41 |
| 3 | The inactive block is complete and unconditional | D-P1-41 |
| 4 | A pre-deactivation token stays effective until expiry | D-P1-42 |
| 5 | The cookie is HttpOnly, Secure, `SameSite=Strict`, `Path=/api`, `Max-Age` = the token's expiry | `components.md` C-1 resp 4 · Q8 |
| 6 | The check is server-side; deny by default | NFR-06 · SECURITY-06/08 |
| 7 | Another user's or another team's record answers 404, never 403 | NFR-13 · SR-14 · SECURITY-06 |
| 8 | The object check is two-layer — guard and service | C-2 · Q1 |
| 9 | The team is one level deep | C-2 · Q2 · D-P1-20 |
| 10 | `manager_id` is required, optional or null per the account | SRS §3.1 · REL-1 · SR-17 |
| 11 | Exactly three leave types; no mutation route | SR-11 · FR-09 · D-P1-06/12 |
| 12 | English **and** Bangla names | SRS §3.2 · NFR-14 |
| 13 | The four absent endpoints stay absent | SRS §2.6 · D-P1-19/20 |
| 14 | Rate limiting on sign-in — **threshold and refusal code not fixed** | SECURITY-11 |
| 15 | CORS allows only the web origin, never `SameSite=None` | Q8 · `component-dependency.md` constraint 6 |
| 16 | U-3 authors the initial shared OpenAPI document | D-UG-01 · NFR-01 · SRS §2.7, §7.1 |

---

## 2. Step 2 — Code location

### 2.1 What is fixed, and by what

| Fixed by | What |
|----------|------|
| D-P1-01 | The folder layout — NestJS in `api/`, Next.js in `web/`, Playwright in `e2e/` |
| D-CG-03 | `api/src/` and `api/tests/` — the convention for U-2 … U-9 |
| `code-generation.md` Code Location Rules | Greenfield multi-unit monolith → `src/{unit-name}/`, `tests/{unit-name}/`, applied **inside** the D-P1-01 layout (`unit-of-work.md` §5.2) |
| `components.md` | The two guard files: `common/guards/ownership.guard.ts`, `common/guards/role.guard.ts` (`unit-of-work.md` §5.3 — **Fixed**) |
| `component-methods.md` | The seven signatures |
| D-CG-01 | U-1 authors the Dockerfile and the compose file |
| D-CG-02 | U-1 authors `api/package.json` |

**Not fixed by any approved document:** the file paths of C-1, C-2's non-guard files, C-3, S-1, S-2, and the OpenAPI document. `unit-of-work.md` §5.6 is the governing statement — *"The file paths of C-1 … C-8 and S-1 … S-7"*. (`business-rules.md` §6, `business-logic-model.md` §9 and `domain-entities.md` §9 list only *"The file paths of C-1 and C-3"*; `deployment-architecture.md` §5 lists *"C-1, C-2, C-3, S-1 and S-2"*. This plan uses the wider and accurate §5.6 scope.)

### 2.2 The exact paths this plan proposes

| # | Path | What goes there | Status |
|---|------|-----------------|--------|
| 1 | `api/src/common/guards/role.guard.ts` | C-2 `RoleGuard.canActivate` | **Fixed** by `components.md` |
| 2 | `api/src/common/guards/ownership.guard.ts` | C-2 `OwnershipGuard.resolveOwner` | **Fixed** by `components.md` |
| 3 | `api/src/auth/auth.controller.ts` | C-1 — `POST /api/auth/login`, `POST /api/auth/logout` | Placement choice |
| 4 | `api/src/auth/auth.service.ts` | S-1 `AuthService` — `signIn`, `logout` | Placement choice |
| 5 | `api/src/auth/sign-in.dto.ts` | The sign-in request body | Placement choice |
| 6 | `api/src/auth/auth.module.ts` | The unit's Nest module | Placement choice |
| 7 | `api/src/identity/identity.service.ts` | C-2 `IdentityService` — `resolveTeam`, `assertOwns` | Placement choice |
| 8 | `api/src/identity/identity.module.ts` | The identity module | Placement choice |
| 9 | `api/src/leave-types/leave-types.controller.ts` | C-3 — `GET /api/leave-types` | Placement choice |
| 10 | `api/src/leave-types/leave-types.service.ts` | S-2 `LeaveTypesService.list` | Placement choice |
| 11 | `api/src/leave-types/leave-types.module.ts` | The leave-types module | Placement choice |
| 12 | `api/openapi.yaml` | The shared OpenAPI document (D-UG-01 · NFR-01) | Placement choice |
| 13 | `api/tests/auth/auth.service.spec.ts` | S-1 tests | Placement choice |
| 14 | `api/tests/auth/auth.controller.spec.ts` | C-1 tests | Placement choice |
| 15 | `api/tests/identity/identity.service.spec.ts` | C-2 service tests | Placement choice |
| 16 | `api/tests/identity/guards.spec.ts` | C-2 guard tests | Placement choice |
| 17 | `api/tests/leave-types/leave-types.service.spec.ts` | S-2 tests | Placement choice |
| 18 | `api/tests/auth/logout-idempotence.property.spec.ts` | P-6 — the PBT suite | Placement choice |
| 19 | `api/src/app.module.ts` | **Modified** — U-3's modules added to `imports` | **U-1 file** |
| 20 | `api/src/main.ts` | **Modified** — CORS enabled | **U-1 file** |
| 21 | `api/.env.example` | **Modified** — U-3's configuration names appended | **U-1 file** |

`api/openapi.yaml` satisfies NFR-01 on every count: the name is one of `openapi`/`swagger`/`api-docs`; the extension is one of `.yaml`/`.yml`/`.json`; the depth is **one** folder from `api/`, well inside the four-folder limit; it is committed with the code.

### 2.3 The one placement choice this plan makes — no new directory tree

`unit-of-work.md` §5.2 names the greenfield multi-unit monolith pattern `src/{unit-name}/`. U-2 did not use it either: it placed `domain/` at `api/src/domain/` because D-CG-03 and the approved component inventory already name `domain/`, `persistence/` and `common/errors/`. U-3 follows U-2's precedent — it creates **feature directories** (`auth/`, `identity/`, `leave-types/`) beside `domain/` and `persistence/`, not a `u-3-access-and-accounts/` wrapper. Reason: the two guard paths are **fixed** by `components.md` at `common/guards/`, which is outside any `src/{unit-name}/` wrapper, so a wrapper would split the unit's own files across two conventions.

### 2.4 The layer discipline this plan must not break

From `component-dependency.md` §2 and `unit-of-work.md` §5.5:

- Every route → C-1/C-2 → the guard → S-1/S-2 → U-1's repositories / U-2's rules → every failure → C-15 → the response (`logical-components.md` §2).
- **No route reaches PostgreSQL except through the six repositories `PersistenceModule` exports.** U-3 injects `UserRepository` and `LeaveTypeRepository`; it injects no `Repository<T>`, no `DataSource`, no query builder.
- **`domain/` is not modified.** U-3 imports U-2's rules read-only where a rule applies; U-2's files are untouched.
- **No status code is chosen inside a rule or a service.** Only the HTTP boundary and C-15 choose one (`business-rules.md` §4).
- **`UnauthenticatedError`'s constructor accepts a custom reason code** (default `'UNAUTHENTICATED'`) — `api/src/common/errors/domain-errors.ts:36`. **`statusForTypedError` looks the error up by exact constructor** — `api/src/common/errors/status-map.ts:47` — so **any subclass falls through to the generic 500**. U-3 therefore throws the six exact classes and defines no subclass of them.

### 2.5 The Automation Friendly Code Rules — not applicable to U-3

`code-generation.md`'s Automation Friendly Code Rules (`data-testid`, `{component}-{element-role}` naming, no dynamic IDs, stable values) bind **UI code only**. U-3 generates no UI — the two guard files, three controllers, three services and one YAML document contain no interactive element. U-8 owns the web part and carries these rules. Recorded as NOT APPLICABLE, exactly as U-2's §2.5 recorded it.

---

## 3. Step 2 — The detailed unit code generation plan

### 3.1 The step list

Seventeen steps, numbered sequentially, each a `[ ]` checkbox. Steps that do not apply are recorded as NOT APPLICABLE — **not** skipped.

- [x] **Step 1 — Project Structure Setup.** Create `api/src/auth/`, `api/src/identity/`, `api/src/leave-types/`, `api/src/common/guards/` and the matching `api/tests/` directories. **No project scaffolding** — U-1 owns `package.json`, `tsconfig.json`, `nest-cli.json`, `Dockerfile` and the Jest configuration (D-CG-02, D-CG-03, D-CG-05).
- [x] **Step 2 — Business Logic Generation.** S-1 `AuthService.signIn` and `AuthService.logout`; S-2 `LeaveTypesService.list`; C-2 `IdentityService.resolveTeam` and `IdentityService.assertOwns`; the ownership predicate. The 16 boundary conditions of §1.5.
- [x] **Step 3 — Business Logic Unit Testing.** Example-based Jest suites for S-1, S-2 and C-2's service — one suite per §2.2 rows 13, 15, 17.
- [x] **Step 4 — Business Logic Summary.** One markdown artefact under `aidlc-docs/construction/u-3-access-and-accounts/code/`.
- [x] **Step 5 — API Layer Generation.** C-1's controller (`POST /api/auth/login`, `POST /api/auth/logout`), C-3's controller (`GET /api/leave-types`), C-2's two guards, the sign-in DTO, and the three modules. **Applicable** — unlike U-2, U-3 owns endpoints.
- [x] **Step 6 — API Layer Unit Testing.** Jest suites for the controllers and the guards — §2.2 rows 14, 16.
- [x] **Step 7 — API Layer Summary.** One markdown artefact under `aidlc-docs/construction/u-3-access-and-accounts/code/`.
- [ ] **Step 8 — Repository Layer Generation.** **NOT APPLICABLE.** C-14 is U-1's and is COMPLETE. U-3 adds no repository, no accessor and no entity.
- [ ] **Step 9 — Repository Layer Unit Testing.** **NOT APPLICABLE.** Same reason.
- [ ] **Step 10 — Repository Layer Summary.** **NOT APPLICABLE.** Same reason.
- [ ] **Step 11 — Frontend Components Generation.** **NOT APPLICABLE.** The web part is U-8's.
- [ ] **Step 12 — Frontend Components Unit Testing.** **NOT APPLICABLE.** U-8's.
- [ ] **Step 13 — Frontend Components Summary.** **NOT APPLICABLE.** U-8's.
- [ ] **Step 14 — Database Migration Scripts.** **NOT APPLICABLE.** U-3 owns no data model (Step 1 check 4). U-1's Step 14 remains HELD under Open Item 31 item 5 and is not U-3's to discharge.
- [x] **Step 15 — Documentation Generation.** `api/openapi.yaml` — the initial shared OpenAPI document (D-UG-01 · NFR-01), 17 operations across 16 paths. Plus the README row for U-3.
- [ ] **Step 16 — Deployment Artifacts Generation.** **NOT APPLICABLE.** `deployment-architecture.md` §3: *"The unit adds **no container, no port, no volume, no network, no queue, no cache, no worker, no store and no configuration value.**"* D-CG-01 assigns the Dockerfile and the compose file to U-1.
- [x] **Step 17 — PBT steps.** P-6 on C-1 `logout` — the Idempotence property `f(f(x)) = f(x)`. §7 below.

### 3.2 Story mapping references

| Story | Title | ACs | Checkpoints | Which steps touch it | Story traces to |
|-------|-------|-----|-------------|----------------------|-----------------|
| **E-01-S1** | The three fixed leave types | 4 | 4 | 2, 3, 5, 6, 15 | FR-09 · SR-11 · BR-11 |
| **E-06-S1** | Sign in, and the inactive account | 5 | 10 | 2, 3, 5, 6, 15, 17 | FR-07 · SR-15 · BR-15 |
| **E-06-S2** | The role comes from the account record | 5 | 5 | 2, 3, 5, 6, 15 | FR-07 · SR-15 · REL-4 |
| **E-06-S12** | The four absent endpoints stay absent | 5 | 5 | 2, 5, 15 | FR-07 · FR-08 · SR-15 · BR-15 |

Every story traces to an approved requirement ID. No story is invented and none is dropped.

---

## 4. Step 3 — Unit generation context

### 4.1 Stories implemented by this unit

The four stories of §3.2, with their acceptance criteria:

**E-01-S1 — the three fixed leave types (C-3).** 4 ACs. AC-4 verbatim: *"when any route is called that would create, rename or modify a leave type, then no such route is exposed and the types remain exactly three."*

**E-06-S1 — sign in, and the inactive account (C-1).** 5 ACs. The inactive-account block is complete and unconditional — SRS §2.2: *"The block is complete and unconditional: no credential pair signs in, and the endpoint issues no token"* and *"Only new sign-ins are blocked."*

**E-06-S2 — the role comes from the account record (C-1).** 5 ACs. AC-4 verbatim: *"Given the login request body carries a role field, when the request is submitted, then the role field is ignored and the role comes from the account record."* **See §6 matter 6 — this plan puts the interaction with U-1's global validation pipe to the user.**

**E-06-S12 — the four absent endpoints stay absent (C-1).** 5 ACs. No account-creation route, no role-change route, no password-reset route, no team-assignment route; the seeded accounts are unchanged.

### 4.2 Dependencies on other units and services

From `unit-of-work-dependency.md`:

| Depends on | For what | State |
|------------|----------|-------|
| **U-1** | `UserRepository.findByEmail` (the sign-in lookup), `UserRepository.findDirectReports` and `findSubordinateManagers` (`resolveTeam`), `UserRepository.findLineManager`; `LeaveTypeRepository.listAll`; C-15's `GlobalExceptionFilter` and the six typed errors | COMPLETE |
| **U-2** | `domain/value-types.ts` and the four rule modules, where a rule applies | COMPLETE |

*"C-1 and C-2 read the account record through C-14's `UserRepository` and the leave types through `LeaveTypeRepository`; C-2's ownership and team predicates are rules, not data."*

**Downstream of U-3:** U-4, U-5, U-6, U-7 and U-8. *"None of them is upstream of U-3."* They consume C-2's guard, the ownership predicate and C-3's three fixed leave types.

**Verified against the code:** `UserRepository` has exactly six accessors — `findById`, `findByEmail`, `findDirectReports`, `findSubordinateManagers`, `findLineManager`, `insert` — and **no `listAll`**. `LeaveTypeRepository` has exactly one accessor, `listAll`, and no insert, update or delete. **U-3 needs no accessor U-1 did not build.**

### 4.3 Expected interfaces and contracts

The seven approved signatures, verbatim from `component-methods.md` §2.2, §2.3, §3, §4:

| Component | Signature | Raises |
|-----------|-----------|--------|
| **S-1** `AuthService` | `signIn(credentials: SignInCredentials): Promise<SignInResult>` | `UnauthenticatedError` — the credential does not match **or** the account is inactive (D-P1-41); `ValidationError` — the input is malformed |
| **S-1** `AuthService` | `logout(): Promise<void>` | `UnauthenticatedError` (401, raised by the route's guard so the method is never reached) |
| **C-2** `RoleGuard` | `canActivate(context): boolean` | `UnauthenticatedError` 401, then `ForbiddenRoleError` 403 |
| **C-2** `OwnershipGuard` | `resolveOwner(request): Promise<OwnedResource>` | `NotFoundError` 404 |
| **C-2** `IdentityService` | `resolveTeam(actor: Actor): Promise<TeamMembership>` | — |
| **C-2** `IdentityService` | `assertOwns(actor: Actor, resource: OwnedResource): void` | `NotFoundError` 404 — the **same** error `resolveOwner` raises |
| **S-2** `LeaveTypesService` | `list(actor: Actor): Promise<LeaveType[]>` | — |

**The types these signatures name** (`domain-entities.md` §1–§5):

| Type | Shape |
|------|-------|
| `Actor` | `{ id: UserId, role: Role }` — `component-methods.md` §1.1. **See §6 matter 5 — which `Actor` U-3 takes is put to the user.** |
| `Role` | `EMPLOYEE` · `MANAGER` · `HR_OFFICER`, read from the account record only (D-P1-18) |
| `OwnedResource` | `{ ownerId: UserId }` |
| `TeamMembership` | `{ directReports: UserId[], subordinateManagers: UserId[] }` |
| `SignInCredentials` | `{ email: string, password: string }` |
| `SignInResult` | `{ token: string, expiresAt: Instant, user: { id: UserId, fullName: string, role: Role } }` |
| `LeaveType` | `{ id: LeaveTypeId, code: string, nameEn: string, nameBn: string }` |

**The cookie contract** (`component-methods.md` §2.1, `domain-entities.md` §4):

| Attribute | Creation | Clearing |
|-----------|----------|----------|
| `CookieName` | the token's name — **value open** | the **same** name |
| `CookiePath` | `/api` | `/api` |
| `CookieDomain` | as configured | the **same** domain |
| `Max-Age` | the token's expiry | `0` |
| `Expires` | — | `Thu, 01 Jan 1970 00:00:00 GMT` |
| Flags | `HttpOnly; Secure; SameSite=Strict` | `HttpOnly; Secure; SameSite=Strict` |

The identity triple is **(name, domain, path)**. A mismatch on any one of the three is *"the one thing that would break it"* (`components.md` C-1). The exact clearing header, verbatim from `business-logic-model.md` §4.3:

```
Set-Cookie: <CookieName>=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/api; HttpOnly; Secure; SameSite=Strict
```

**The endpoints** (`components.md` §5, `srs.md` §2.7):

| # | Endpoint | Component | Method | Answers |
|---|----------|-----------|--------|---------|
| 1 | `POST /api/auth/login` | C-1 | `AuthService.signIn` | 200 + `Set-Cookie`; 401; 422 |
| 2 | `POST /api/auth/logout` | C-1 | `AuthService.logout` | **204, no body**; 401 from the guard |
| 3 | `GET /api/leave-types` | C-3 | `LeaveTypesService.list` | 200, exactly three rows; 401 |

**The error payload** (`domain-entities.md` §7): `{ code, message, field? }` — `field` present only on 422. C-15 already writes this shape.

### 4.4 Database entities owned by this unit

**None.** U-3 owns no entity, no table, no column, no index and no migration. It reads U-1's `users` table through `UserRepository` and U-1's `leave_types` table through `LeaveTypeRepository`. It writes **nothing** — `services.md` §5.4: logout *"writes nothing — no session row, no revocation row, no audit row."*

### 4.5 Service boundaries and responsibilities

**S-1 `AuthService`** (`services.md` §4.1): reads `UserRepository.findByEmail`; calls **no domain rule** — *"the credential check is a repository-backed comparison"*; **Transaction: None**; raises `UnauthenticatedError`. `logout` reads nothing, writes nothing, **Transaction: None**, is **idempotent** — *"Calling it twice, or with no cookie present, changes nothing and returns the same 204"* — and *"does not change the inactive-account contract."*

**S-2 `LeaveTypesService`** (`services.md` §4.2): reads `LeaveTypeRepository.listAll`; calls no domain rule; **Transaction: None**; raises nothing; *"Exactly three rows (SR-11). There is no write path."*

**C-2** (`components.md` lines 115–158): five responsibilities — authenticate the request from the cookie or the bearer header (SRS §2.1, NFR-06); apply the role check (NFR-06, SECURITY-08, D-P1-18); apply the object-level ownership check, 404 never 403 (NFR-13, SR-14, SECURITY-06); reject an expired token (SRS §2.1); resolve the acting user (D-P1-18).

**The route-role map** (`components.md` C-2):

| Route | EMPLOYEE | MANAGER | HR_OFFICER |
|-------|----------|---------|------------|
| `/api/leave-requests` (own) | ✓ | ✓ | ✓ |
| `/api/balances` (own) | ✓ | ✓ | ✓ |
| `/api/leave-types` | ✓ | ✓ | ✓ |
| `/api/manager/leave-requests` | — | ✓ | — |
| `/api/hr/...` | — | — | ✓ |
| `/api/leave-requests/:id/letter` | ✓ owner | ✓ owner or team | ✓ |

The team-membership rule is Q2 — **one query, not a recursive traversal**. The null-half rule for `manager_id` is D-P1-39: exactly one top manager, and the demo seed contains no leave request from that top manager.

**The guard order** (`business-rules.md` §3.1): **401 → 403 → 403** — unauthenticated first, then the role, then the object.

**What U-3 does not introduce** (`logical-components.md` §3, `deployment-architecture.md` §4): no session store, no queue, no broker, no worker, no cache, no circuit breaker, no bulkhead, no connection pool, no health probe, no log sink, no backup component, no secrets manager, no observability stack, no load balancer, no API gateway, no CDN, no fourth container, no published port, no database connection of its own, no denylist, no refresh mechanism, no CSRF token, no rate-limiter counter **store**, no documentation server, no Swagger UI route, no API-docs endpoint, no fixture store, no test-data service, no deployment step.

---

## 5. Step 4 — This document

This plan is saved at `aidlc-docs/construction/plans/u-3-access-and-accounts-code-generation-plan.md`, per `code-generation.md` Step 4. It is the **single source of truth** for U-3's Code Generation.

---

## 6. Where the approved artefacts leave a question, and the position this plan takes

Seven matters. Each is recorded because an approved source is silent, or because two approved sources disagree. Each carries the position this plan takes, and each is put to the user at Step 7 — **approval of this plan approves the position.** None creates a requirement, a rule, an invariant, an entity, a field, an endpoint, a story, a criterion or a checkpoint.

### 6.1 Matter 1 — Dependencies. The plan adds none.

U-3 must sign and verify a token, verify a password hash, read and write a cookie, rate-limit sign-in, and author an OpenAPI document. `api/package.json` declares **no** JWT library, **no** hashing library, **no** cookie parser, **no** rate-limiting library and **no** OpenAPI tooling. `tech-stack-decisions.md` §5 confirms the silence: *"The JWT library, the hashing library, the rate-limiting library — No approved source names one."* D-CG-02 assigned `api/package.json` to U-1.

**Position.** U-3 adds **no dependency at all** and does not touch `api/package.json`. Node's built-in `crypto` supplies both primitives the unit needs — `createHmac('sha256', …)` for the token signature and `scrypt` for the credential check, which is memory-hard and tunable and therefore satisfies SECURITY-12's "adaptive" requirement. Cookies are read from the request's `Cookie` header and written as a `Set-Cookie` response header, so no cookie middleware is needed. The OpenAPI document is hand-authored YAML, so no OpenAPI tooling is needed. The rate limiter is an in-process counter, so no library and no store is needed.

This keeps D-CG-02 intact, adds no supply-chain surface (NFR-22), and removes a blocker between this unit and a running application.

### 6.2 Matter 2 — The three U-1 files U-3 must modify

U-3 cannot be wired in without touching U-1's files, and the standing instruction is not to modify U-1.

| File | The edit | Why it is unavoidable |
|------|----------|-----------------------|
| `api/src/app.module.ts` | add U-3's three modules to `imports` | the file's own comment says *"Later units add their own modules to `imports`"* |
| `api/src/main.ts` | enable CORS for the web origin | the file's own comment says *"enforcing it is U-3's (SECURITY-08 · Open Item 31 item 4)"* |
| `api/.env.example` | append U-3's configuration names | the environment contract must name the variables the unit reads |

**Position.** U-3 makes exactly these three edits and **no other edit to any U-1 file**. Each is additive: no U-1 line is removed, no U-1 behaviour is changed, no U-1 test is touched. `api/package.json`, `tsconfig.json`, `nest-cli.json`, `Dockerfile`, `docker-compose.yml`, `src/persistence/**`, `src/common/errors/**`, `src/domain/**` and every U-1 test file are **untouched**.

### 6.3 Matter 3 — The literal CORS origin (Open Item 31 item 4)

`unit-of-work.md` §6.3.3 row 15 assigns the CORS **policy** to U-3, and `infrastructure-design.md` §10 records that *"no approved source assigns the unit that writes the literal origin value."* `main.ts` already defers it to U-3.

**Position.** U-3 writes the enforcement in `main.ts` and reads the literal origin from `process.env.WEB_ORIGIN`. There is **no default and no fallback**. The application **refuses to start** when `WEB_ORIGIN` is unset. The policy is fixed and closed — that origin only, never `SameSite=None`, never `*` on an authenticated endpoint, credentials allowed — and the literal deployment value remains the user's, supplied through the environment. This **discharges Open Item 31 item 4 for U-3.**

### 6.4 Matter 4 — Cookie only, or cookie and bearer header

Three approved Inception artefacts permit a bearer header: `component-dependency.md:37` (`│ HTTP /api  (cookie or bearer)`), `components.md:125` (C-2 responsibility 1 — *"Authenticate the request from the cookie or the bearer header"*), and `unit-of-work.md:212` (U-3 responsibility 7, same wording). Against them, `component-methods.md` §2.1/§2.2 and all three U-3 Functional Design artefacts describe the credential **exclusively** as an HttpOnly cookie.

**Position.** U-3 **reads both** — the cookie first, then an `Authorization: Bearer` header — because three approved artefacts state it and none forbids it, and because U-9's API-level checkpoints will need the header form. The cookie remains the **only credential the API ever issues**: `signIn` writes a cookie and returns the token in the body, and no endpoint mints a bearer credential. This satisfies both readings; it does not weaken either.

### 6.5 Matter 5 — Which `Actor` type U-3's guards and services take

U-1 published `Actor { readonly id: UserId; readonly role: Role }` in `api/src/persistence/shared-types.ts` with `Role` imported from `./enums` — a TypeScript **enum**. U-2 declared its own `Actor` in `api/src/domain/value-types.ts` with `Role` as a **string-literal union**, and its header explains why: a nominal enum would make U-1's entity unassignable and force a cast at every call site.

**Position.** U-3's guards and services take **U-1's `Actor`** from `persistence/shared-types.ts`. U-3 sits above U-1 and reads U-1's `User` entity, whose `role` column is the enum; taking U-1's type means no conversion at the repository boundary. U-2's literal union accepts the enum's values, so passing U-1's `Actor` into a U-2 rule needs no cast — the compatibility U-2's header designed for is preserved. **`domain/` is not modified and gains no import.**

### 6.6 Matter 6 — `forbidNonWhitelisted: true` against E-06-S2 AC-4 / QA-195

`api/src/main.ts` installs the global pipe with `whitelist: true, forbidNonWhitelisted: true`. A sign-in body carrying a `role` property therefore answers **422**, not "silently ignored". QA-195 `qa_e06_s2_role_in_request_body_is_ignored` asserts the latter. `component-methods.md` §2.2 is explicit: *"There is no role parameter (D-P1-18)."*

**Position — (a), recommended.** The sign-in DTO declares **no** `role` property. A body carrying one is refused with 422 by U-1's pipe, unchanged. The role still comes from the account record and only from the account record, which is the property the criterion exists to protect; the outcome is stricter than "ignored", not weaker. **This plan does not weaken U-1's global pipe and does not add a property the approved design says does not exist.** The consequence is that QA-195's assertion must change from *"the field is ignored"* to *"the field is refused and the role is read from the account record"* — a change to an approved checkpoint row, which only the user may authorise.

**Alternative — (b).** Declare `role` on the DTO as an explicitly-ignored property so the pipe strips it and the request succeeds. This keeps QA-195's assertion verbatim, but declares a parameter `component-methods.md` §2.2 says does not exist.

**The plan takes (a) and puts the choice to the user at Step 7.**

### 6.7 Matter 7 — The rate limiter's threshold, window and refusal code (SECURITY-11)

`business-rules.md` §1 row 14: rate limiting on sign-in, **threshold and refusal code not fixed**. `nfr-requirements.md` §5.5: threshold, window and refusal code open. `deployment-architecture.md` §4: the unit adds no rate-limiter counter **store**. And the approved error map has **no 429** — `status-map.ts`'s `codeForStatus` maps only 401/403/404/409/422 and defaults everything else to `INTERNAL_ERROR`, so a 429 `HttpException` would be mislabelled.

**Position.** An in-process fixed-window counter keyed on the submitted email and the client address, living in the sign-in path. The threshold and the window are read from configuration with **no default**. When the limiter trips it answers **401 `UNAUTHENTICATED`** — the same refusal as bad credentials. That is the only refusal the SRS enumerates for sign-in, it needs no change to U-1's error map, and it does not confirm whether the account exists, which is boundary condition 2's whole point. **When the configuration is unset the limiter is inert, and the plan records SECURITY-11 as unresolved until a value is supplied.** The counter is process-local and disappears on restart, which is what *"no store"* means.

### 6.8 The open parameters this plan does not fix

Recorded so that no step invents one. Each is read from configuration or left to the unit that owns it.

| Open parameter | Source that records it as open |
|----------------|-------------------------------|
| The JWT library | `tech-stack-decisions.md` §5 — position: Node `crypto` |
| The hashing library and algorithm | `tech-stack-decisions.md` §5; `user.entity.ts` comment — position: Node `crypto` scrypt |
| The hashing work factor | `nfr-requirements.md` §5.1 — position: configuration |
| The breached-password list | `nfr-requirements.md` §5.1 — **no approved source names one; not implemented** |
| The brute-force mechanism | `nfr-requirements.md` §5.1 — position: §6.7 |
| Whether MFA applies | `nfr-requirements.md` §5.1 — **no approved source says it does; not implemented** |
| The rate-limiting library | `tech-stack-decisions.md` §5 — position: none, §6.1 |
| The rate-limit threshold, window and refusal code | `business-rules.md` §1 row 14 — position: §6.7 |
| The OpenAPI tooling | `tech-stack-decisions.md` §3 — position: hand-authored YAML |
| The OpenAPI file path | `tech-stack-decisions.md` §3 — position: `api/openapi.yaml` |
| The token lifetime | `business-logic-model.md` §2.3 — position: configuration |
| The token issuer and audience | `nfr-requirements.md` §5.2 — position: configuration, both validated |
| The signing algorithm | `nfr-requirements.md` §5.2 — position: HS256 |
| The JWT signing secret | `nfr-requirements.md` §5.2 — position: configuration, no default, refuse to start without it |
| The CORS origin literal | `infrastructure-design.md` §10 — position: §6.3 |
| The cookie name and `Domain` | `domain-entities.md` §4 — position: configuration |
| Every environment variable name | no approved source names one — position: U-3's own, appended to `.env.example` |
| The published `web` and `api` port numbers | D-CG-09 fixes `api` at 3001; `web` is U-8's |
| The network name and subnet | `infrastructure-design.md` — not U-3's |
| Container CPU and memory limits | `infrastructure-design.md` — not U-3's |
| The base image and version tag | D-CG-08 fixes `node:26-alpine` |
| The default and maximum page size | D-CG-07 fixes 20 and 100 |
| The index strategy | U-1's |
| The `fast-check` version | `tech-stack-decisions.md` §5 — installed at 3.23.2 |
| The dependency scanner and SBOM tool | Open Item 38 — SECURITY-10, still open |
| The secrets-manager product | `logical-components.md` §3 — not introduced |
| The observability platform, log destination, retention and alert channel | `logical-components.md` §3, `infrastructure-design.md` §7 — not introduced |
| The logout coverage gap | **Open Item 25** — carried, §8 |
| The literal `code` strings of the three leave types | `domain-entities.md` §5.1 — *"a seed value with no approved value"* |
| The sixteen→seventeen endpoint table amendment | `unit-of-work.md` §6.3.3 — carried |

### 6.9 Two names that appear in approved artefacts but not in the approved inventory

Recorded, not resolved. Neither is a new component.

- **`C-2 AuthGuard.canActivate`** appears at `component-dependency.md:214` and `services.md:304`. The approved inventory names **`RoleGuard.canActivate`** (`component-methods.md` §3). **Position:** U-3 generates `RoleGuard` — the inventory's name. The two artefacts are describing the same guard.
- **`C-1 AuthController`** and **`C-1 AuthController.logout`** appear at `component-dependency.md:193`, `component-dependency.md:216` and `services.md:306`. No approved artefact otherwise fixes a controller name. **Position:** U-3 names the class `AuthController` — the name three approved artefacts already use.

### 6.10 Four superseded statements in U-3's own approved artefacts

Recorded so that no step follows a stale instruction. None is edited — the artefacts are preserved unchanged.

| Stale statement | Where | Superseded by |
|-----------------|-------|---------------|
| The test runner is *"Not chosen here — Jest or Vitest"* / *"Construction-stage implementation detail"* | `nfr-requirements.md` §6, §10; `tech-stack-decisions.md` §5; `infrastructure-design.md` §8, §10; `deployment-architecture.md` §5 — **five places** | **D-CG-05** fixed Jest at U-1 |
| *"PBT-01 is reported, not fixed"* | `nfr-requirements.md` §11.3; `nfr-design-patterns.md` §7.3; `infrastructure-design.md` §11.3 — **three places** | D-PBT-01 … D-PBT-04 and the Register |
| *"Two property tables exist and disagree, and which is authoritative is not decided"* | `infrastructure-design.md` §11.3 | D-PBT-01 / D-PBT-02 |
| The unfixed-paths list names only *"C-1 and C-3"* | `business-rules.md` §6; `business-logic-model.md` §9; `domain-entities.md` §9 | `unit-of-work.md` §5.6 — the wider, governing scope |

---

## 7. PBT compliance — PBT-01 … PBT-10

### 7.1 The property list this plan references — PBT-01 criterion 4

**This section discharges Open Item 34 for U-3.** Open Item 34 read: *"DISCHARGED FOR U-1 on 2026-12-17; OPEN for U-2, U-3, U-5 and U-7."* U-2's plan discharged it for U-2; this plan discharges it for U-3.

**Source:** `aidlc-docs/construction/testable-properties-register.md` — cited by path, as PBT-01 criterion 4 requires.

**The one property U-3 owns** — Register §3.4:

| ID | Component | Property | Category | Evidence |
|----|-----------|----------|----------|----------|
| **P-6** | **C-1** Auth | `logout` applied twice yields the same result as once — a valid credential always answers 204, and clearing an absent cookie is not an error | **Idempotence** | `components.md` §88 · `services.md` §116 · `component-methods.md` §157 · `unit-of-work.md` §753 · `business-logic-model.md` §3.3 — **five approved artefacts state the idempotence claim explicitly** |

Register §3.4: *"P-6 is the clearest idempotence property in the system… the rule's PBT-04 verification requires that 'Every operation documented as idempotent has a PBT asserting `f(f(x)) = f(x)`', so this property binds at Code Generation (Generation) by the rule's own text."*

**Step 17 generates it.** The suite is `api/tests/auth/logout-idempotence.property.spec.ts`; the framework is `fast-check` (PBT-09, already installed at 3.23.2).

### 7.2 The markers carried forward — Register §4

Fourteen components carry a "No PBT properties identified" marker with a rationale. U-3 owns two of them and **carries both forward unchanged**:

- **C-2** — *"It computes no transformation… An ownership comparison is an example-based test, not a property."*
- **C-3** — *"It returns three fixed rows and has no write path… A constant set of three rows has no input space to generate over."*

The other twelve — C-4, C-5, C-7, C-8, C-12, C-14, C-15, W-1, W-2, W-3, W-4, W-5 — belong to other units and are untouched by U-3.

### 7.3 The counts, unchanged

Register §4.1: **20** components · **6** with properties (C-1, C-6, C-9, C-10, C-11, C-13) · **14** marked · **1** unit marker (U-9) · **10** properties · **5 of 7** categories · **2** not applicable. **The count is 14 from 2026-12-17.** U-3 changes none of them.

### 7.4 Rule-by-rule assessment at Code Generation (Planning)

Code Generation (Planning) enforces **PBT-01 through PBT-10**. All blocking by default; extension in Full mode (D-P1-05).

| Rule | Status at this stage | Evidence |
|------|----------------------|----------|
| **PBT-01** | **Compliant** | Criterion 1 — a "Testable Properties" section per component: §7.1 above. Criterion 2 — each property names one of the seven categories: P-6 names **Idempotence**. Criterion 3 — property-less components marked with a rationale: §7.2. Criterion 4 — **the property list is referenced during code generation planning**: this section cites the Register by path. |
| **PBT-02** Round-trip | Not applicable at this unit | No U-3 operation has an inverse. |
| **PBT-03** Invariant | Not applicable at this unit | No U-3 property is an invariant. |
| **PBT-04** Idempotency | **Binds at Generation** | P-6 — `f(f(x)) = f(x)` on `logout`. Step 17. |
| **PBT-05** Oracle | Not applicable at this unit | No U-3 property has an independent oracle. |
| **PBT-06** Stateful | Not applicable at this unit | U-3 introduces no state machine and no store. |
| **PBT-07** Generator Quality | Binds at Generation | Step 17's generator must produce valid credentials, absent cookies and repeated calls. |
| **PBT-08** Shrinking / Reproducibility / CI | Binds at Generation and Build and Test | The suite must shrink, reproduce from a seed, and run in the one-command regression suite (NFR-16). |
| **PBT-09** Framework selection | **Compliant** | `fast-check`, selected in `tech-stack-decisions.md` §4 and already installed. |
| **PBT-10** Complementary strategy | **Compliant** | Example-based suites (Steps 3, 6) **and** the PBT suite (Step 17). Neither replaces the other. |

**No blocking PBT finding at this stage.**

---

## 8. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| Any business rule, requirement, actor, workflow, entity, field, endpoint, story, acceptance criterion or checkpoint | The three authoritative inputs are the only source. This plan adds none. |
| The logout coverage gap — Open Item 25 | `unit-of-work.md` §6.3.3 recorded Option 1: count only, mark it untested. Still the user's to close. |
| Whether `api/openapi.yaml` documents U-4 … U-7's schemas | U-3 authors the **initial** document (D-UG-01). It writes its three paths in full and the other fourteen as stubs; each owning unit completes its own. |
| The seed | No seed exists. Its shapes are approved; its creation and application are the user's. |
| The migration | U-1's Step 14 is HELD under Open Item 31 item 5. Not U-3's to discharge. |
| SECURITY-09 and SECURITY-10 | `infrastructure-design.md` §11.1: *"N/A at this stage — not a blocking finding"*, *"The rule is not compliant and not resolved."* Verification is **MANDATORY at Code Generation (Generation) and Build and Test** (Open Item 32). A failure is a blocking security finding and the stage must present only "Request Changes". |
| Anything belonging to U-4 … U-9 | Each has its own plan and its own gate. |

---

## 9. The obligations this plan carries but cannot discharge

| Obligation | Owed at | Source |
|------------|---------|--------|
| SECURITY-09 / SECURITY-10 verification | Code Generation (Generation) and Build and Test | Open Item 32 · `infrastructure-design.md` §11.1 |
| The one-command regression suite (NFR-16) | Build and Test | `nfr-requirements.md` §8 |
| API coverage 80% (NFR-17) | Build and Test | `nfr-requirements.md` §8 |
| Complexity ≤ 15 and under 5% duplication (NFR-19) | Build and Test | `nfr-requirements.md` §8 |
| No linter rule switched off (NFR-20) | Code Generation (Generation) | `nfr-requirements.md` §8 |
| Supply-chain hygiene (NFR-22) | Build and Test | `nfr-requirements.md` §8 |
| The OpenAPI document matching all 17 endpoints (NFR-01) | Step 15, then each owning unit | `nfr-requirements.md` §8 · D-UG-01 |
| The literal `code` strings of the three leave types | The seed | `domain-entities.md` §5.1 |
| The password-hash format the seed must produce | The seed | This plan — U-3 defines the verifier, so the seed must match it. §10. |
| The dependency scanner and SBOM tool | Build and Test | Open Item 38 · SECURITY-10 |

---

## 10. Step 5 — Summary of the unit plan

U-3 generates the access boundary: **C-1** Auth, **C-2** Identity & Access, **C-3** Leave Types, **S-1** `AuthService`, **S-2** `LeaveTypesService`, the two fixed guard files, and the initial shared OpenAPI document. **Seventeen steps**: seven applicable generation/testing/summary steps, six recorded NOT APPLICABLE, one documentation step, one PBT step. **No repository layer** (U-1's), **no frontend** (U-8's), **no migration** (U-3 owns no data model), **no deployment artefact** (the unit adds no container, port, volume or configuration value).

**Four stories · 19 acceptance criteria · 24 checkpoint rows**, all traced to approved requirement IDs. U-3 executes **none** of the 24; they belong to U-9. U-3's own tests are additional to the 261.

**One PBT property** — P-6, Idempotence on `logout`, evidenced by five approved artefacts. **Fourteen markers** carried forward, two of them U-3's own (C-2, C-3). **No blocking PBT finding.**

**No new dependency.** Node's built-in `crypto` supplies the token signature and the credential check; cookies are read and written as headers; the OpenAPI document is hand-authored YAML. `api/package.json` is untouched, so D-CG-02 stands.

**Three U-1 files are edited** — `app.module.ts`, `main.ts`, `.env.example` — each additively, and no other U-1 file is touched.

**Seven matters** go to the user at Step 7, each with a position this plan takes: dependencies (none), the three U-1 edits, the CORS origin (Open Item 31 item 4 — discharged for U-3), cookie-and-bearer, which `Actor`, the validation pipe against QA-195, and the rate limiter's threshold and refusal code.

**One contract U-3 defines for a unit that does not exist yet:** the stored password-hash format. Because U-3 writes the verifier and the seed does not yet exist, U-3 fixes the format as a **self-describing string** — `scrypt$<N>$<r>$<p>$<saltHex>$<hashHex>` — so the cost parameters travel with the hash and the verifier never needs configuration to read a stored value. The seed, whenever it is authored, must produce the same format. This is a format contract between two units, not a business rule.

---

## 11. Step 6 — Approval prompt logged

`code-generation.md` Step 6: *"Before asking for approval, log the prompt with timestamp in `aidlc-docs/audit.md`. Include reference to the complete unit code generation plan. Use ISO 8601 timestamp format."*

**Logged as `aidlc-docs/audit.md` Entry 101**, appended — never overwritten, per `core-workflow.md` lines 476–482. **100 entries → 101.** The entry names this plan by path and records the seven matters of §6.

---

## 12. Step 7 — CLOSED by the user's explicit approval

`code-generation.md` Step 7: *"Wait for explicit approval. Approval must cover the entire plan and generation sequence. If user requests changes, update the plan and repeat approval process."*

**CLOSED 2026-12-17.** The user's approval is recorded verbatim in `aidlc-docs/audit.md` Entry 102. It covers the entire plan and the generation sequence, and it answers the three matters the plan could not decide alone:

| Matter | The user's answer | What it authorises |
|--------|------------------|--------------------|
| §6.2 — the three U-1 edits | **Allowed** | U-3 makes exactly three additive edits: `api/src/app.module.ts`, `api/src/main.ts`, `api/.env.example`. No U-1 line removed, no U-1 behaviour changed, no U-1 test touched. |
| §6.6 — QA-195 against the validation pipe | **Refuse with 422; amend QA-195** | The sign-in DTO declares **no** `role` property, so U-1's `forbidNonWhitelisted: true` pipe refuses a body carrying one with 422. **QA-195's assertion is amended** from *"the role field is ignored"* to *"the field is refused, and the role is read from the account record."* The role still comes from the account record and only from the account record. |
| The plan and the generation sequence | **Approved** | All 17 steps, and the positions in §6.1, §6.3, §6.4, §6.5 and §6.7. |

The remaining four matters were approved as the plan states them: **§6.1** no dependency is added and `api/package.json` is untouched; **§6.3** U-3 enforces CORS from `WEB_ORIGIN` with no default and refuses to start without it, discharging Open Item 31 item 4; **§6.4** U-3 reads the cookie first and then an `Authorization: Bearer` header, while the cookie remains the only credential the API ever issues; **§6.5** U-3 takes U-1's `Actor` from `persistence/shared-types.ts` and does not modify `domain/`; **§6.7** the rate limiter's threshold and window come from configuration with no default, and on trip it answers 401 `UNAUTHENTICATED`.

**QA-195's amendment is recorded, not applied.** The checkpoint row belongs to U-9's approved Gate F baseline; U-3 does not edit an approved artefact. The amendment is carried to the user at Build and Test.
