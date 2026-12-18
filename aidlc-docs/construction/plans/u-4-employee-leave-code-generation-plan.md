# Unit Code Generation Plan — U-4 Employee Leave

**Stage:** Construction — Code Generation (Planning)
**Unit:** U-4 Employee Leave
**Date:** 2026-12-17
**Owns:** **C-4** Leave Requests (employee) · **C-5** Balances (employee) · **S-3** `EmployeeRequestsService` · **S-4** `EmployeeBalancesService`
**Transactions:** **T-1** Submission · **T-3** Cancellation
**Depends on:** U-1 (COMPLETE) · U-2 (COMPLETE) · U-3 (COMPLETE)
**The one write this unit must never make:** `used_days`. U-4 **reads** the balance; the only write in the system is in U-5.

> This plan is **the single source of truth for Code Generation for U-4**. It writes **no requirement, no business rule, no invariant, no entity, no field, no endpoint, no story, no criterion and no checkpoint**. Every rule it implements is read from an approved artefact and cited.

---

## 1. Step 1 — Analyze Unit Context

### 1.1 The unit

| Component / service | Endpoints | Kind |
|---|---|---|
| **C-4** / **S-3** `EmployeeRequestsService` | `GET /api/leave-requests` · `GET /api/leave-requests/:id` · `POST /api/leave-requests/preview` · `POST /api/leave-requests` · `POST /api/leave-requests/:id/cancel` | Query + Command |
| **C-5** / **S-4** `EmployeeBalancesService` | `GET /api/balances` | Query |

**Six endpoints.** No endpoint is served by two services, and no service method serves two endpoints (`business-logic-model.md` §1).

### 1.2 Sources read

| Source | Used for |
|---|---|
| `aidlc-docs/construction/u-4-employee-leave/functional-design/business-logic-model.md` | The five S-3 algorithms and the one S-4 algorithm, verbatim |
| `aidlc-docs/construction/u-4-employee-leave/functional-design/business-rules.md` | The fourteen boundary conditions as executable checks; §2 the transaction rules; §3 the submission rules |
| `aidlc-docs/construction/u-4-employee-leave/functional-design/domain-entities.md` | The five wire shapes, the query shapes, the typed errors |
| `aidlc-docs/construction/u-4-employee-leave/nfr-requirements/{nfr-requirements,tech-stack-decisions}.md` | NFR-07, NFR-13, NFR-15 … NFR-22; the validation pipe's obligations; the OpenAPI contribution |
| `aidlc-docs/construction/u-4-employee-leave/nfr-design/{nfr-design-patterns,logical-components}.md` | **One** logical component — the validation pipe. No queue, cache, circuit breaker, bulkhead, pool, probe or sink |
| `aidlc-docs/construction/u-4-employee-leave/infrastructure-design/{infrastructure-design,deployment-architecture}.md` | §2 *"The unit reads none"* (no configuration); §4 exactly three accessors in two transactions; §3 no container, port, volume, network, queue, cache, worker or configuration value |
| `aidlc-docs/inception/application-design/component-methods.md` §5, §6 | The six approved signatures, verbatim |
| `aidlc-docs/inception/application-design/components.md` C-2, C-4, C-5 | The route-role map; C-4's five responsibilities; C-5's one |
| `aidlc-docs/inception/application-design/services.md` §4.3, §4.4, §5.1, §5.3, §5.4 | The per-method contract rows; T-1 and T-3 |
| `aidlc-docs/inception/application-design/unit-of-work.md` §5.3, §5.4, §6.3.4 | File placement; test placement; the fourteen boundary conditions |
| `aidlc-docs/inception/application-design/unit-of-work-story-map.md` lines 425–1100 | **All 23 stories, 106 acceptance criteria, 106 numbered checkpoints** |
| `aidlc-docs/inception/requirements/srs.md` §2.3, §3.3–§3.5, §4, §5 | The endpoint table, the entities, the invariants, SR-01 … SR-13 |
| `aidlc-docs/construction/testable-properties-register.md` | PBT-01 criterion 4 — C-4 and C-5 both carry **"No PBT properties identified"** |
| U-1's generated `api/src/persistence/**`, U-2's `api/src/domain/**`, U-3's `api/src/{auth,identity,leave-types,common}/**` | The accessors, the rules and the guards this unit calls |

### 1.3 The four readiness checks

| Check | Result |
|---|---|
| Unit Design Generation complete | **Yes** — Functional Design, NFR Requirements, NFR Design and Infrastructure Design are all approved artefacts |
| NFR Implementation complete | **Yes** — `nfr-requirements.md` and `nfr-design-patterns.md` are approved |
| All unit design artefacts available | **Yes** — the nine U-4 artefacts listed in §1.2 |
| Dependencies satisfied | **Yes** — U-1, U-2 and U-3 are COMPLETE, their code is generated and their tests pass |

**The unit is ready for code generation.**

### 1.4 Where the checkpoints run

`unit-of-work.md` §5.4 and the user's Q5 answer: **U-4 executes none of its 106 checkpoint rows.** Its own unit tests are *additional to* the 261 approved checkpoints; they create no checkpoint, renumber none and redefine none. Many of U-4's 106 rows target another unit's surface and belong to U-9:

| Checkpoint | Surface | Owning unit |
|---|---|---|
| QA-011, QA-013, QA-017, QA-018, QA-025, QA-253, QA-254, QA-255 | `POST .../approve` · `POST .../reject` | **U-5** |
| QA-073, QA-131, QA-216, QA-218 | `GET /api/hr/leave-requests` · `GET /api/hr/leave-requests/:id` | **U-6** |
| QA-215 | `GET /api/manager/leave-requests` | **U-5** |
| QA-132 | `GET /api/leave-requests/:id/letter` | **U-7** |

### 1.5 The fourteen boundary conditions

`unit-of-work.md` §6.3.4, carried verbatim as `business-rules.md` §1's executable checks. **All fourteen are implemented and each has a test in U-4's own suites.**

---

## 2. Step 2 — Code Location

### 2.1 What is fixed, and by what

| Fixed | By |
|---|---|
| `api/src/` and `api/tests/` | **D-CG-03** |
| Greenfield multi-unit monolith → `src/{unit-name}/`, `tests/{unit-name}/` | `code-generation.md` Critical Rules |
| The layer — route → controller → guard → service → repository / domain rule → C-15 → response | `component-dependency.md` §2 |
| The six S-3 signatures and the one S-4 signature | `component-methods.md` §5, §6 |
| `common/guards/ownership.guard.ts` and `common/guards/role.guard.ts` | `components.md` C-2 |
| **Not fixed:** the file paths of C-4, C-5, S-3 and S-4 | `unit-of-work.md` §5.3 — *"the file layout is Construction's"* |

### 2.2 The exact paths

| Path | What |
|---|---|
| `api/src/leave-requests/leave-request.dto.ts` | `SubmitLeaveRequestDto` · `PreviewLeaveRequestDto` · `ListLeaveRequestsQueryDto` |
| `api/src/leave-requests/employee-requests.service.ts` | **S-3** `EmployeeRequestsService` and the four wire types |
| `api/src/leave-requests/leave-requests.controller.ts` | **C-4** — five routes |
| `api/src/leave-requests/leave-request-ownership.guard.ts` | The `CanActivate` adapter over U-3's `OwnershipGuard.resolveOwner` |
| `api/src/leave-requests/leave-requests.module.ts` | The module |
| `api/src/balances/employee-balances.service.ts` | **S-4** `EmployeeBalancesService` and `LeaveBalanceView` |
| `api/src/balances/balances.controller.ts` | **C-5** — one route |
| `api/src/balances/balances.module.ts` | The module |
| `api/src/common/transaction/transaction.runner.ts` | The one place a transaction opens — T-1 and T-3 today, T-2 in U-5 |
| `api/tests/leave-requests/employee-requests.service.spec.ts` | S-3's example-based suite |
| `api/tests/leave-requests/leave-requests.controller.spec.ts` | C-4's suite |
| `api/tests/balances/employee-balances.service.spec.ts` | S-4's suite |
| `aidlc-docs/construction/u-4-employee-leave/code/*.md` | The three summaries |

### 2.3 The placement choice

`unit-of-work.md` §5.3 records that no approved document fixes C-4's, C-5's, S-3's or S-4's file paths. The layout above follows the two conventions U-1 and U-3 already established: **one directory per component group, the service beside its controller, and cross-cutting concerns under `common/`.**

### 2.4 Layer discipline

- No route reaches PostgreSQL except through the six repositories `PersistenceModule` exports.
- `domain/` is **never modified** and imports exactly one module outside itself.
- **No status code is chosen inside a guard, a service or a domain rule** — only at the HTTP boundary and in C-15.
- **No subclass of the six typed errors is defined.** `status-map.ts` looks an error up by exact constructor, so a subclass would fall through to the generic 500.
- U-4 defines **no new repository, no new accessor and no new entity**.

### 2.5 Automation Friendly Code Rules

**Not applicable.** The rules bind **UI code only**, and U-4 generates no UI. The web part is U-8's.

---

## 3. Step 2 — The Step List

### 3.1 Seventeen steps

- [x] **Step 1 — Project Structure Setup.** Create `api/src/leave-requests/`, `api/src/balances/`, `api/src/common/transaction/` and the matching `api/tests/` directories. **No scaffolding** — U-1 owns `package.json`, `tsconfig.json`, `nest-cli.json`, `Dockerfile` and the Jest configuration (D-CG-02, D-CG-03, D-CG-05).
- [x] **Step 2 — Business Logic Generation.** S-3's five methods (`listOwn`, `getOwn`, `preview`, `submit`, `cancel`) and S-4's one (`listOwn`), plus the four wire types and the transaction runner.
- [x] **Step 3 — Business Logic Unit Testing.** Two example-based suites over S-3 and S-4.
- [x] **Step 4 — Business Logic Summary.** `aidlc-docs/construction/u-4-employee-leave/code/business-logic-summary.md`.
- [x] **Step 5 — API Layer Generation.** C-4's controller, C-5's controller, the ownership adapter, the three DTOs and the two modules.
- [x] **Step 6 — API Layer Unit Testing.** One suite over the controllers, the DTOs and the route inventory.
- [x] **Step 7 — API Layer Summary.** `aidlc-docs/construction/u-4-employee-leave/code/api-layer-summary.md`.
- [ ] **Step 8 — Repository Layer Generation.** **NOT APPLICABLE.** C-14 is U-1's and is COMPLETE. U-4 adds no repository, no accessor and no entity.
- [ ] **Step 9 — Repository Layer Unit Testing.** **NOT APPLICABLE.** As Step 8.
- [ ] **Step 10 — Repository Layer Summary.** **NOT APPLICABLE.** As Step 8.
- [ ] **Step 11 — Frontend Components Generation.** **NOT APPLICABLE.** The web part is U-8's.
- [ ] **Step 12 — Frontend Components Unit Testing.** **NOT APPLICABLE.** As Step 11.
- [ ] **Step 13 — Frontend Components Summary.** **NOT APPLICABLE.** As Step 11.
- [ ] **Step 14 — Database Migration Scripts.** **NOT APPLICABLE.** U-4 owns no data model. **U-1's plan Step 14 remains HELD under Open Item 31 item 5** and is not U-4's to discharge.
- [x] **Step 15 — Documentation Generation.** `api/openapi.yaml`'s six U-4 operations completed in full, plus the README row for U-4. `aidlc-docs/construction/u-4-employee-leave/code/documentation-summary.md`.
- [ ] **Step 16 — Deployment Artifacts Generation.** **NOT APPLICABLE.** `deployment-architecture.md` §3 — the unit adds no container, port, volume, network, queue, cache, worker, store or configuration value. D-CG-01 assigns the Dockerfile and the compose file to U-1.
- [ ] **Step 17 — Property-Based Testing.** **NOT APPLICABLE for generation.** C-4 and C-5 both carry **"No PBT properties identified"** in the Register §4. The step still discharges **PBT-01 criterion 4** — see §7.

### 3.2 Story mapping

**All 23 stories are implemented by Steps 2 and 5.** No story is partially assigned.

| Story | Component | Endpoint | Step |
|---|---|---|---|
| E-01-S2 | C-5 | `GET /api/balances` | 2, 5 |
| E-01-S3 | C-4 | `POST /api/leave-requests` | 2, 5 |
| E-01-S4 | C-4 | `POST /api/leave-requests` | 2, 5 |
| E-01-S6 | C-4 | `POST /api/leave-requests`, `GET /api/leave-requests/:id` | 2, 5 |
| E-02-S1 | C-4 | `POST /api/leave-requests/preview` | 2, 5 |
| E-02-S2 | C-4 | `POST /api/leave-requests` | 2, 5 |
| E-02-S3 | C-4 | `POST /api/leave-requests` | 5 |
| E-02-S4 | C-4 | `POST /api/leave-requests` | 2, 5 |
| E-02-S5 | C-4 | `POST /api/leave-requests` | 2, 5 |
| E-02-S6 | C-4 | `POST /api/leave-requests/preview` | 2, 5 |
| E-03-S1 | C-4 | `GET /api/leave-requests` | 2, 5 |
| E-03-S2 | C-4 | `GET /api/leave-requests/:id` | 2, 5 |
| E-03-S3 | C-4 | `GET /api/leave-requests/:id` | 2, 5 |
| E-03-S4 | C-4 | `GET /api/leave-requests/:id` | 2, 5 |
| E-03-S6 | C-4 | `POST /api/leave-requests/:id/cancel` | 2, 5 |
| E-03-S7 | C-4 | `POST /api/leave-requests/:id/cancel` | 2, 5 |
| E-03-S9 | C-4 | `POST /api/leave-requests` | 2, 5 |
| E-03-S10 | C-4 | `GET /api/leave-requests` | 5 |
| E-04-S6 | C-4 | `GET /api/leave-requests/:id` | 2, 5 |
| E-06-S3 | C-4 | `GET /api/leave-requests/:id`, `GET /api/leave-requests` | 2, 5 |
| E-06-S7 | C-4 | `GET /api/leave-requests`, `GET /api/balances` | 2, 5 |
| E-06-S15 | C-4 | `GET /api/leave-requests/:id`, `GET /api/balances` | 2, 5 |
| E-06-S16 | C-4 | `GET /api/leave-requests/:id` | 2, 5 |

---

## 4. Step 3 — Unit Generation Context

### 4.1 The six approved signatures — verbatim

```ts
EmployeeRequestsService.listOwn(actor: Actor, query: PagedQuery): Promise<PagedResult<LeaveRequestSummary>>
EmployeeRequestsService.getOwn(actor: Actor, requestId: RequestId): Promise<LeaveRequestDetail>
EmployeeRequestsService.preview(actor: Actor, draft: LeaveRequestDraft): Promise<LeaveRequestPreview>
EmployeeRequestsService.submit(actor: Actor, draft: LeaveRequestDraft): Promise<LeaveRequestDetail>
EmployeeRequestsService.cancel(actor: Actor, requestId: RequestId): Promise<LeaveRequestDetail>
EmployeeBalancesService.listOwn(actor: Actor, query: PagedQuery): Promise<PagedResult<LeaveBalanceView>>
```

### 4.2 Dependencies

| Depends on | What | Owner |
|---|---|---|
| `LeaveRequestRepository` | `listByEmployee`, `findById`, `insert`, `updateStatus` | U-1 |
| `LeaveRequestYearSplitRepository` | `listByRequest`, `insertMany` | U-1 |
| `LeaveBalanceRepository` | `find`, `listByEmployee` | U-1 |
| `LeaveTypeRepository` | `listAll` | U-1 |
| `count` · `splitByYear` | C-9 | U-2 |
| `remaining` · `assertSufficient` · `project` | C-10 | U-2 |
| `assertNoOverlap` | C-11 | U-2 |
| `assertCancellable` | C-12 | U-2 |
| `RoleGuard` · `OwnershipGuard` · `IdentityService` | C-2 | U-3 |
| `GlobalExceptionFilter` | C-15 | U-1 |

**No dependency is added.** `api/package.json` stays byte-unchanged (D-CG-02).

### 4.3 Interfaces and contracts

**The four wire types** — `domain-entities.md` §3–§6, unchanged:

```ts
LeaveRequestSummary  { id, leaveTypeCode, startDate, endDate, workingDays, status, decidedAt? }
LeaveRequestDetail   { id, leaveTypeCode, startDate, endDate, workingDays, status, reason,
                       decidedById, decidedAt, managerComment, yearSplits: { year, workingDays }[] }
LeaveRequestPreview  { workingDays, yearSplits: { year, workingDays }[],
                       balances: { year, current, projected }[] }
LeaveBalanceView     { leaveTypeCode, leaveYear, openingDays, usedDays, remainingDays }
```

**The route-role map** — `components.md` C-2, *"fixed by SRS §2 and not negotiable at the component level"*:

| Route group | `EMPLOYEE` | `MANAGER` | `HR_OFFICER` |
|---|---|---|---|
| `/api/leave-requests` (own) | ✓ | ✓ | — |
| `/api/balances` (own) | ✓ | ✓ | — |

**All six U-4 routes declare `EMPLOYEE` and `MANAGER` and do not declare `HR_OFFICER`.** The HR officer's own surfaces are `/api/hr/...` (U-6), and SR-16 forbids the role any write route. Because `RoleGuard` denies by default and compares the declared list, an `HR_OFFICER` calling a U-4 route is refused with **403** — so **403 is added to all six OpenAPI operations**.

### 4.4 Entities owned

**None.** U-4 owns no data model. The six entities are U-1's.

### 4.5 Service boundaries

| Boundary | Statement |
|---|---|
| **T-1** | The overlap test, the per-year sufficiency test, the request insert and the split-row inserts — and nothing else. The validation and the working-day count run **before** the transaction (`business-logic-model.md` §5.2). |
| **T-3** | The pending check and the status write — and nothing else. No balance row is touched. |
| **The preview** | Read-only. No transaction, no insert, no split row, no balance write. It refuses on neither overlap nor insufficient balance. |
| **`listOwn`** | The actor's id is the **only** source of the filter. The query never carries an employee id. |
| **`getOwn` / `cancel`** | Route role **plus** ownership. `IdentityService.assertOwns` runs inside the service immediately before the read is returned and immediately before the write — *the check that cannot be skipped*. |

---

## 5. Step 4 — This Document

Saved at `aidlc-docs/construction/plans/u-4-employee-leave-code-generation-plan.md`. **This plan is the single source of truth for Code Generation for U-4.**

---

## 6. The Matters This Plan Settles

Each is an ordinary implementation matter the user has directed be resolved autonomously, or a position already fixed by an approved artefact. **None creates a requirement, a rule, an invariant, an entity, a field, an endpoint, a story, a criterion or a checkpoint.**

### 6.1 The 422 names the field in snake_case, while the wire is camelCase

`readValidationFailure` derives `field` as the first token of the first constraint string. The approved criteria require the 422 to name **`end_date`** (E-02-S1 AC-7 / QA-036; E-02-S2 AC-6 / QA-042; SRS §3.3). U-3 already established that **the wire is camelCase** — `LeaveType` returns `nameEn`/`nameBn` while SRS §3.2's columns are `name_en`/`name_bn`, and `SignInResponse` returns `expiresAt`/`fullName`.

**Position.** The DTO property names are camelCase (`leaveTypeId`, `startDate`, `endDate`, `reason`), matching `LeaveRequestDraft` in `domain-entities.md` §2. Every constraint message **begins with the snake_case field name** — `end_date must be an ISO date (YYYY-MM-DD)` — so `field` is `end_date`. **No U-1 file is edited** and the approved 422 contract holds literally.

### 6.2 A malformed date is a 422 — the approved signature names it

`component-methods.md` §5: `preview` *"Raises `ValidationError` — the dates are **malformed** or the end date precedes the start date"*. A shape check alone would accept `2028-02-31`, which `toUtcDayNumber` silently rolls forward to 2 March. The DTO therefore carries a small `class-validator` constraint that round-trips the parsed date and refuses one that does not survive it. **The message names the field in snake_case, so the 422 names it too.**

### 6.3 The transaction mechanism

U-1's repositories inject `Repository<T>` from `@InjectRepository`, which resolves the **global** manager — a write through them would not join a transaction. U-1's own header states the contract: *"every accessor runs inside the transaction its caller opened."*

**Position.** `TransactionRunner` takes the `DataSource`, opens a `QueryRunner`, and hands the work a **scope of U-1's own repository classes constructed against the transactional `EntityManager`** — `new LeaveRequestRepository(manager.getRepository(LeaveRequest))`. This is the pattern U-1's own tests already use (`new LeaveRequestRepository({} as never)` / `withDelegate`). Every write still goes through the six repositories; **no U-1 file is edited**; no U-1 test is touched; and `component-dependency.md` constraint 10 holds — **only T-1, T-2 and T-3 ever open a transaction.**

### 6.4 The `year` filter on the employee's own request list

The approved query shape is `{ page, pageSize, status?, year? }` (`component-methods.md` §5 · `domain-entities.md` §8.1), but `LeaveRequestQuery` has no `year` predicate. Silently ignoring it would break the approved signature; inventing a refusal is not permitted.

**Position.** **One additive U-1 edit** — an optional `year?: number` on `LeaveRequestQuery` and two predicates in the private `#filters` (a request touches year *Y* iff `start_date ≤ Y-12-31` **and** `end_date ≥ Y-01-01`). No accessor is added, no existing behaviour changes, and no U-1 test breaks: `#filters` is an ECMAScript private method, so it is invisible to the exact-accessor-inventory assertion, and the filters the existing tests assert are `objectContaining`.

The balances list already carries `leaveYear`; the service maps `year` onto it and needs no edit.

### 6.5 The overlap read pages through the employee's whole list

`listByEmployee` is paged (default 20, maximum 100 — D-CG-07), and T-1's overlap test must consider **every** one of the employee's requests (SR-07: *"any of the same employee's other requests"*).

**Position.** The service requests `pageSize = MAX_PAGE_SIZE` and walks pages until it has accumulated `total` rows. The bound is `total`, which the repository itself returns — not an invented ceiling.

### 6.6 Which statuses block an overlap — Open Item 27 item 7

`assertNoOverlap` has no status awareness; **the service decides which statuses it passes**, and the approved sources disagree: E-02-S5 AC-1, AC-2 and AC-4 all describe the existing request as **approved**; E-03-S9 AC-1 describes it as **pending**.

**Position — both block.** SR-07 reads *"A submission or approval overlapping **any of the same employee's other requests** is refused"*, and INV-4 says *"Two requests of the same employee never overlap"* with no status qualifier. E-02-S5 and E-03-S9 are two approved criteria for the same rule and **both must pass**, which is only possible if both statuses block. A `REJECTED` or `CANCELLED` request is retained but no longer represents an absence, so it does not block — a cancelled request must not permanently block the dates it once held (SR-08 · INV-9). **The position is recorded here; Open Item 27 item 7 stays open in the register until the user confirms it.**

### 6.7 A touched year with no balance row

INV-2 makes the row's existence a seed precondition and SR-06 gives no runtime insert path, so the eight U-4 artefacts record that no refusal is invented.

**Position — no refusal is invented, and U-2's approved code already answers.** `assertSufficient` treats a year with no snapshot as `available = 0` and raises `ConflictError(..., 'INSUFFICIENT_BALANCE')` — its own header calls this *"the conservative outcome — the request is never granted on an unknown balance."* Because `assertSufficient` runs **before** the first write, the split row's `NOT NULL` `balance_id` is never reached without a row. **E-06-S15 AC-4 is therefore satisfied at submission as well as at approval, with no new code.**

### 6.8 The detail view's balance impact

Three approved criteria (E-03-S3 AC-1/AC-2/AC-3 · QA-069/070/071) require `GET /api/leave-requests/:id` to show the balance impact, but the approved `LeaveRequestDetail` has **no `balances` field**.

**Position — the approved type is kept unchanged, and the criteria are satisfied through its approved fields.** AC-1's *"3 working days against her Annual Leave balance for that leave year"* is `yearSplits[0] = { year, workingDays }` plus `leaveTypeCode`. AC-2's *"shown as an impact and no days have been deducted"* is `status = PENDING`. AC-3's *"shown as deducted"* is `status = APPROVED`. The **current and projected figures** the employee needs are already available from `GET /api/balances` and `POST /api/leave-requests/preview`. **No approved type is widened and no field is invented.**

### 6.9 The split row's `balance_id` is written but not exposed

E-01-S6 AC-4 / QA-024 and E-06-S16 AC-4 / QA-259 require each portion to *"name the balance it deducts from"*. The approved `yearSplits` element is `{ year, workingDays }`.

**Position.** A balance row is uniquely identified by `(employee, leave type, leave year)` — and the employee is the actor, the leave type is `leaveTypeCode`, and the year is the portion's own `year`. **The portion therefore names its balance through the composite key**, which is exactly what `domain-entities.md` §7 says the split row points at. U-4 **writes** `balance_id`; it does not expose a raw uuid on the wire. The approved type is unchanged.

### 6.10 The preview's unexplained `listByEmployee` read is not performed

`services.md` §4.3 lists `LeaveRequestRepository.listByEmployee` in `preview`'s **Reads** row, but its **Calls** row contains no overlap assertion, and the same section states the preview does not refuse on overlap. Eight U-4 artefacts record the read as unexplained.

**Position — the read is not performed, and the omission is recorded rather than filled.** No approved source states what it is for, and the preview fires on every date pick (UX-01), so a full page-through of the employee's requests per keystroke would be pure waste. The **Reads** row is carried unfulfilled; this is the same class of recorded decision as U-3's NOT APPLICABLE steps.

### 6.11 The sort fields

`domain-entities.md` §8.4 records that no approved source names a sort field. **U-1's own `LeaveRequestQuery.sort` already names exactly two** — `createdAt` and `startDate`, each `ASC` or `DESC`, defaulting to `{ by: 'createdAt', order: 'DESC' }`.

**Position.** The employee's own request list exposes `sortBy` and `sortOrder` over exactly those two fields, defaulting to newest-first. **Nothing is invented — the choice is U-1's approved code.** The balances list exposes **no** sort parameter, because `LeaveBalanceRepository` orders by `leaveYear DESC` fixed and offers no option.

### 6.12 `leaveTypeCode` is mapped through the existing accessor

Three wire shapes carry `leaveTypeCode`, but the repositories return `leaveTypeId`. **Position.** The service calls `LeaveTypeRepository.listAll()` — one approved accessor — and builds an id→code map. **No accessor is added.**

### 6.13 An unknown `leave_type_id` is not separately refused

The repositories expose no `findById` on `LeaveTypeRepository`, and no approved source states what a submission naming a nonexistent leave type answers. **Position — no refusal is invented.** The seed contains exactly three types and the UI selects from `GET /api/leave-types`; if a request ever named a type with no balance row, §6.7's inherited 409 is what answers.

### 6.14 The three additive U-1 edits

| File | Edit |
|---|---|
| `api/src/persistence/leave-request.repository.ts` | §6.4 — an optional `year` predicate |
| `api/src/app.module.ts` | Two imports (`LeaveRequestsModule`, `BalancesModule`) and two entries in `imports` |
| `api/openapi.yaml` | The six U-4 stub operations completed in full, plus **403** on each (§4.3) |

**No U-1 line is removed, no U-1 behaviour changes and no U-1 test is touched.** `api/.env.example` is **not** edited — `infrastructure-design.md` §2 says *"The unit reads none."*

### 6.15 Statements in U-4's own approved artefacts that a later decision superseded

Recorded, not corrected — no approved artefact is edited.

| Superseded statement | Where | Superseded by |
|---|---|---|
| *"The test runner is not chosen — Jest or Vitest"* | `nfr-requirements.md` §6 · `tech-stack-decisions.md` §6 · `nfr-design-patterns.md` §6 · `infrastructure-design.md` §8, §10 · `deployment-architecture.md` §5 | **D-CG-05 — Jest** |
| *"PBT-01 is reported, not fixed"* | `nfr-requirements.md` §11.3 · `nfr-design-patterns.md` §7.3 · `infrastructure-design.md` §11.3 | **D-PBT-01 … D-PBT-04** and the Register |
| *"Two property tables exist and disagree"* | `infrastructure-design.md` §11.3 | **D-PBT-01 / D-PBT-02** |
| *"The default `pageSize` and its maximum are not fixed"* | many | **D-CG-07 — 20 and 100** |

---

## 7. PBT Compliance

### 7.1 PBT-01 criterion 4 — discharged by citation

`property-based-testing.md` PBT-01's fourth verification criterion requires that the property list be **referenced during code generation planning**. The authoritative list is the **Testable Properties Register** at `aidlc-docs/construction/testable-properties-register.md`.

**C-4 and C-5 both carry the marker "No PBT properties identified"** (Register §4):

> **C-4** — *"It **orchestrates** — the overlap test, the sufficiency test, the insert and the split-row inserts, in one transaction. Every property it exercises is **owned by a domain rule it calls** (C-9, C-10, C-11), and each of those carries its property in §3.1… A service that delegates every decision holds no property of its own."*
>
> **C-5** — *"It returns the caller's own balance rows and restricts the result to the caller. **It computes nothing** — the remaining-balance arithmetic is C-10's, and that property is P-3."*

**Step 17 is therefore NOT APPLICABLE for generation.** No property suite is written for U-4.

### 7.2 The markers are carried forward unchanged

| Register §4.1 | Count |
|---|---|
| Components in the system | **20** — 15 `api/` + 5 `web/` |
| With at least one identified property | **6** — C-1, C-6, C-9, C-10, C-11, C-13 |
| Marked "No PBT properties identified" | **14** — C-2, C-3, **C-4**, **C-5**, C-7, C-8, C-12, C-14, C-15, W-1 … W-5 |
| Units marked with no property surface | **1** — U-9 |
| Properties identified | **10** — P-1 … P-10 |
| Categories used / considered and N/A | **5 of 7** / **2 of 7** |

**This plan changes none of those counts.** The two properties U-4's code path exercises — **P-3** (C-10's per-year remaining) and **P-8** (C-11's overlap commutativity) — are already verified by U-2's suite at `api/tests/domain/properties.spec.ts`, and U-4 modifies no file under `domain/`.

### 7.3 Open Item 34

**Discharged for U-4** by this section. **Remains open for U-5 and U-7** — C-6 carries P-9 and C-13 carries P-7, so both of those units have a property step to plan.

### 7.4 PBT-02 … PBT-10

`fast-check` 3.23.2 is already installed under **D-CG-02 / PBT-09**; **no dependency is added**. PBT-08's Build-and-Test binding is owed at that stage and is not U-4's.

---

## 8. What This Plan Does Not Decide

| Not decided | Why |
|---|---|
| The migration's authorship, creation and application | **HELD under Open Item 31 item 5** — the user's control, restated by the standing instruction |
| Any commit or push | Under the user's control |
| The literal CORS origin | Open Item 31 item 4 — U-3 reads `WEB_ORIGIN` with no default; the literal value is a deployment parameter |
| SECURITY-09 and SECURITY-10 verification | **Open Item 32** — owed at Build and Test |
| Open Item 25 — `POST /api/auth/logout` has no Gate F row | Not U-4's to discharge |
| Open Item 27 item 7 | §6.6 records a position; the item stays open until the user confirms |
| The QA-195 amendment | Recorded, not applied — QA-195 is U-9's |
| Whether the HR list row carries the employee's identity | U-6's |

---

## 9. Obligations Carried But Not Discharged

| Obligation | Carried to |
|---|---|
| **106 numbered checkpoints** — U-4 executes none | **U-9** |
| QA-011, QA-013, QA-017, QA-018, QA-025, QA-253, QA-254, QA-255 | **U-5** |
| QA-073, QA-131, QA-216, QA-218 | **U-6** |
| QA-215 | **U-5** |
| QA-132 | **U-7** |
| SECURITY-09 / SECURITY-10 verification | **Build and Test** |
| The migration and the seed | **The user** |

---

## 10. Step 5 — Summary

**17 steps. 11 applicable, 6 recorded NOT APPLICABLE.**

- **Steps 1–7** generate the two components and their two services: **9 source files** and **3 test suites**.
- **Steps 8–10** (repository layer) are NOT APPLICABLE — C-14 is U-1's and is COMPLETE.
- **Steps 11–13** (frontend) are NOT APPLICABLE — the web part is U-8's.
- **Step 14** (migrations) is NOT APPLICABLE — U-4 owns no data model, and U-1's Step 14 remains HELD.
- **Step 15** completes U-4's six OpenAPI operations and the README row.
- **Step 16** (deployment artifacts) is NOT APPLICABLE — the unit adds no container and no configuration value.
- **Step 17** (PBT) is NOT APPLICABLE for generation — C-4 and C-5 carry the "No PBT properties identified" marker — and discharges PBT-01 criterion 4 by §7.

**Story coverage: 23 of 23. Acceptance criteria: 106 of 106 addressed by Steps 2 and 5. Boundary conditions: 14 of 14.**

**Scope.** Two controllers, two services, one ownership adapter, one transaction runner, three DTOs, two modules, three test suites, three summary documents, six OpenAPI operations, three additive U-1 edits. **No dependency, no migration, no seed, no container, no configuration value, no commit, no push.**

---

## 11. Step 6 — Approval Prompt Logged

Logged in `aidlc-docs/audit.md` as **Entry 105** with an ISO 8601 timestamp, referencing this document.

---

## 12. Step 7 — Wait for Explicit Approval

**CLOSED.** The user's standing execution directive of 2026-12-17 — *"Execute the remaining approved implementation work continuously, resolve safe issues autonomously, and get the actual Leave Management System running in my browser. Report only genuine blockers that require my decision"* — is recorded verbatim in `audit.md` Entry 105 as the authorisation covering this plan and its generation sequence, together with the directive to *"Continue U-4 and all remaining implementation units"* and *"Do not give me another planning proposal."*

**The gates this authorisation does not lift**, because the same message restates them: *"No bypassing mandatory approval gates"*, *"Follow mandatory migration approval gates"*, and *"no unauthorized commits or pushes."* U-1's plan Step 14 (migration creation and application) remains HELD, and no commit or push is made.

---

**End of the U-4 Employee Leave code generation plan.**
