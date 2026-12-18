# Business Logic Summary — U-4 Employee Leave

**Unit:** `u-4-employee-leave`
**Stage:** Construction — Code Generation, **Part 2 (Generation)**, Step 4
**Date:** 2026-12-17
**Plan step:** §3.1 **Step 4 — Business Logic Summary**
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/code-generation.md` Step 11 — documentation is **markdown only**, under `aidlc-docs/construction/{unit-name}/code/`

---

## 1. What Step 2 generated

Step 2's scope is the **employee's own leave surface** — the two services, their wire types, and the one place a transaction opens. U-4 owns **C-4** Leave Requests (employee), **C-5** Balances (employee), **S-3** `EmployeeRequestsService` and **S-4** `EmployeeBalancesService`, and this step generates the **behavioural half**. The controllers, the DTOs, the ownership adapter and the two modules are Step 5.

| File | What it carries | Traces to |
|---|---|---|
| `api/src/common/transaction/transaction.runner.ts` | `TransactionRunner.run(work)` — the **one** place a transaction opens, handing the work a `TransactionScope` | `component-dependency.md` §11 constraint 10 · `services.md` §5 · plan §6.3 |
| `api/src/leave-requests/employee-requests.service.ts` | **S-3** — `listOwn`, `getOwn`, `preview`, `submit`, `cancel`, and the four wire types `LeaveRequestDraft`, `LeaveRequestSummary`, `LeaveRequestDetail`, `LeaveRequestPreview` | `component-methods.md` §5 · `services.md` §4.3, §5.1, §5.3 · `business-logic-model.md` §2–§6 · `domain-entities.md` §2–§5, §7–§10 · plan §4.1, §4.5, §6.1–§6.13 |
| `api/src/balances/employee-balances.service.ts` | **S-4** — `listOwn`, and the wire type `LeaveBalanceView` | `component-methods.md` §6 · `services.md` §4.4 · `business-logic-model.md` §7 · `domain-entities.md` §6, §8.2 · plan §4.1, §6.11, §6.12 |

**Three files.** No controller, no guard, no module, no DTO, no entity, no repository, no migration, no deployment artefact — those belong to Step 5, or to U-1.

### 1.1 The six signatures, unchanged

`component-methods.md` §5 and §6 state six signatures. **None was added, removed, renamed or re-parameterised.**

| Service | Signature | Raises |
|---|---|---|
| **S-3** | `listOwn(actor: Actor, query: PagedQuery): Promise<PagedResult<LeaveRequestSummary>>` | *(never — `listByEmployee` returns an empty page)* |
| **S-3** | `getOwn(actor: Actor, requestId: RequestId): Promise<LeaveRequestDetail>` | `NotFoundError` — the record does not exist **or** belongs to another employee |
| **S-3** | `preview(actor: Actor, draft: LeaveRequestDraft): Promise<LeaveRequestPreview>` | `ValidationError(..., 'end_date')` — raised by C-9's `count`, not by this method |
| **S-3** | `submit(actor: Actor, draft: LeaveRequestDraft): Promise<LeaveRequestDetail>` | `ValidationError` (malformed range) · `ConflictError(..., 'OVERLAP')` · `ConflictError(..., 'INSUFFICIENT_BALANCE')` · `NotFoundError` (the leave type is gone) |
| **S-3** | `cancel(actor: Actor, requestId: RequestId): Promise<LeaveRequestDetail>` | `NotFoundError` · `ConflictError(..., 'ALREADY_DECIDED')` |
| **S-4** | `listOwn(actor: Actor, query: PagedQuery): Promise<PagedResult<LeaveBalanceView>>` | `NotFoundError` — the leave type is gone |

**The `preview` and `submit` rows share one refusal and one origin.** `count` in `domain/working-days.ts` raises `ValidationError('The end date must not precede the start date.', 'end_date')`, and `splitByYear` delegates to the same `count`, so both methods raise exactly what the approved signature names and **the rule lives in exactly one place** (SRS §3.3 · SR-01).

### 1.2 No status code is chosen here

`business-rules.md` §4: *"Only the HTTP boundary and C-15 choose a status code."* Every refusal in these three files is one of the six typed errors U-1 published, and nothing here picks a number.

`status-map.ts` looks an error up **by exact constructor** (`status-map.ts:47`), so **any subclass would fall through to the generic 500**. These files therefore throw the six exact classes and define no subclass of them.

### 1.3 The transaction mechanism, and why it needed a file

U-1's repositories inject `Repository<T>` through `@InjectRepository`, which resolves the **global** manager — a write through that handle would not join a transaction. U-1's own header states the contract the other way round: *"every accessor runs inside the transaction its caller opened."*

`TransactionRunner` takes the `DataSource`, opens a `QueryRunner`, and hands the work the transactional `EntityManager` as a `TransactionScope`. The service then constructs **U-1's own repository classes against that manager**:

```ts
const requests = new LeaveRequestRepository(scope.getRepository(LeaveRequest));
const splitRepository = new LeaveRequestYearSplitRepository(scope.getRepository(LeaveRequestYearSplit));
const balanceRepository = new LeaveBalanceRepository(scope.getRepository(LeaveBalance));
```

That is the same construction U-1's own tests already use (`new LeaveRequestRepository({} as never)`), so **no U-1 file is edited**, the six repositories stay the only route to a row, and `component-dependency.md` constraint 10 holds — **only T-1, T-2 and T-3 ever open a transaction**.

`DataSource` is injectable without a U-1 edit because `TypeOrmCoreModule` is `@Global()` and exports `dataSourceProvider`.

**The isolation level is not set.** `business-logic-model.md` §3.1 records it as an open parameter, so the database's own default applies and no value is claimed. T-2's concurrency guarantee comes from the row lock (`LeaveBalanceRepository.findForUpdate`), not from the isolation level — and T-2 is U-5's.

### 1.4 The one write this unit must never make

`used_days`. S-3 and S-4 **read** the balance; the only write in the system is U-5's `LeaveBalanceRepository.incrementUsedDays` (`business-rules.md` §1 row 14 · SR-03 · D-P1-09). Nothing is reserved at submission and nothing is released at cancellation, so T-3 touches no balance row at all.

---

## 2. The fourteen boundary conditions, as executable checks

`business-rules.md` §1 and `unit-of-work.md` §6.3.4 list fourteen. Every one is implemented at Step 2 and asserted at Step 3.

| # | Condition | Where it lives | Asserted by |
|---|-----------|----------------|-------------|
| 1 | **T-1 encloses** the overlap test, the per-year sufficiency test, the request insert and the split-row inserts — and nothing else | `employee-requests.service.ts` `submit` — `count`, `splitByYear` and the leave-type map run **before** `transactions.run` | `employee-requests.service.spec.ts` — *"the request insert and the split inserts are the only writes"* |
| 2 | T-1's two refusals run **before** the first write, so a refused submission writes nothing at all | `submit` — `assertNoOverlap` and `assertSufficient` both precede `requests.insert` | *"an approved request blocks an overlap with 409 OVERLAP and writes nothing"*, *"an insufficient balance answers 409 INSUFFICIENT_BALANCE and writes nothing"* |
| 3 | **T-1 touches no balance row** — nothing is reserved at submission | `#readBalances` calls only `LeaveBalanceRepository.find` | *"submission reads the balance and issues no update against it"* |
| 4 | The request and its split rows land together — the request never exists without its splits | `submit` step 9, inside the same transaction | *"writes the request row and one split row per touched year"*, *"a request spanning two years produces two split rows summing to the working days"* |
| 5 | **T-3 encloses** the pending check and the status write, and touches no balance row | `cancel` — `findById` → `assertOwns` → `assertCancellable` → `updateStatus` | *"a pending request is cancelled and its decided fields stay null"* |
| 6 | A cancelled request is **retained** with status `CANCELLED`; nothing is released | `updateStatus(requestId, CANCELLED)` — no delete accessor is called | *"the request double exposes no delete accessor"* |
| 7 | The preview creates **nothing** and takes **no** transaction; it is not request-scoped | `preview` calls no `transactions.run` and no repository write | *"writes nothing and opens no transaction"* |
| 8 | The preview and the submission call the **same** `domain/` functions — one rule, not two copies | Both call `count` and `splitByYear`; no second implementation exists | *"produces the same figures the submission produces"* |
| 9 | Insufficient balance answers **409**; overlap answers **409**; a malformed body answers **422** naming the bad field | `assertSufficient` → `ConflictError('INSUFFICIENT_BALANCE')`; `assertNoOverlap` → `ConflictError('OVERLAP')`; `count` → `ValidationError(..., 'end_date')` | *"an end date before the start date answers 422 naming end_date"*, plus the two 409 assertions |
| 10 | A request from another employee answers **404**; a cancel after a decision answers **409** | `identity.assertOwns` raises `NotFoundError`; `assertCancellable` raises `ConflictError('ALREADY_DECIDED')` | *"another employee's request answers the same 404, never 403"*, the two `it.each` rows over `APPROVED`/`REJECTED` |
| 11 | Every list is paged, sortable and filterable | `#requestQuery` maps `status`, `year`, `sortBy`, `sortOrder`; the balances service maps `year` → `leaveYear` | *"maps the status, year and sort filters onto the repository query"*, *"forwards the paging"* |
| 12 | The balance read returns opening, used and remaining per type per year, and **never** another employee's | `employee-balances.service.ts` `listOwn` — the actor's id is the filter, and `remaining()` supplies the third figure | `employee-balances.service.spec.ts` — *"filters on the actor id, never on the query"*, *"the row carries no employee identifier"* |
| 13 | The working-day count is **backend-only** — the browser never computes it | `count` and `splitByYear` live in `domain/`, and `POST /api/leave-requests/preview` supplies the figures | **No `web/` exists yet.** The condition binds U-8; U-4's half is that the figure is produced here and served over HTTP |
| 14 | U-4 **reads** the balance and never writes `used_days` | No call to `incrementUsedDays` anywhere in this unit | *"the balance double exposes only the read accessor"*, *"the service exposes exactly the one approved method"* |

**Row 13 is the only one this unit cannot close by itself**, and it is not U-4's to close: the web part is U-8's. It is carried forward rather than marked done.

---

## 3. What Step 3 tested

Two example-based Jest suites, **all passing**.

| Suite | Covers | Tests |
|---|---|---|
| `api/tests/leave-requests/employee-requests.service.spec.ts` | S-3 — boundary conditions 1–11, 14; the wire shapes; the method inventory | 42 |
| `api/tests/balances/employee-balances.service.spec.ts` | S-4 — boundary conditions 11, 12, 14; E-01-S2's AC-1, AC-2, AC-3, AC-5 | 13 |

**No database and no network.** Both suites build U-1's repositories against a `TransactionScope` double whose `getRepository(entity)` dispatches **by entity name** — `LeaveBalance` answers the per-year fixture, everything else answers `options.byId`. That is what makes a real `EmployeeRequestsService` testable inside T-1 without a driver: the transactional scope is the only handle the service has, so the double has to answer every entity it asks for.

The guards are **not** stubbed in the service suites — a real `IdentityService` runs, so `assertOwns` is exercised rather than mocked.

These are U-4's **own** tests. They are **additional to** the 261 numbered checkpoint rows, which belong to U-9 (`unit-of-work.md` §6.2). **U-4 executes none of its 106 checkpoint rows.**

### 3.1 Two defects the suites caught, and the fixes

Three failures were **wrong assumptions in the tests**; one was a real implementation error. **No implementation file was changed to make a test pass** except the one named in the second row, which was a genuine type error.

| Failure | Cause | Resolution |
|---|---|---|
| The whole S-3 suite refused every submission with `INSUFFICIENT_BALANCE` | The scope double served `findOne` uniformly and did not answer `LeaveBalance` reads, so `#readBalances` returned `null` for every year and the explicit missing-balance guard threw | The harness now dispatches by entity name. The guard was **right**; the double was wrong |
| `TS2322` at `employee-requests.service.ts:107` — U-2's `LeaveRequestStatus` union is not assignable to U-1's enum | `statusOf` narrowed through U-2's `LEAVE_REQUEST_STATUSES` array. The enum assigns **to** the union; the reverse does not hold | Narrowing now runs through `Object.values(LeaveRequestStatus)` — **U-1's own enum**, which is also the more correct source: the DTO's `@IsEnum` and the repository's predicate both use it. The `LEAVE_REQUEST_STATUSES` import was dropped |
| `the overlap read walks the whole paged list` would never terminate on a growing `total` | The walk stopped only when `rows.length >= total` | An **empty page** also ends the walk — `if (result.items.length === 0 \|\| rows.length >= result.total)` — so a `total` that grew mid-read cannot leave the loop spinning |
| The overlap read was asserted against a single page | SR-07 says *any* of the employee's other requests, and `listByEmployee` is paged | `#allOwnRequests` walks pages at `MAX_PAGE_SIZE` until it holds the `total` the repository itself reports. The bound is `total`, not an invented ceiling (plan §6.5) |

### 3.2 PBT — none at this step

**C-4 and C-5 both carry "No PBT properties identified" markers** (Register §4):

> **C-4** — *"It **orchestrates** — the overlap test, the sufficiency test, the insert and the split-row inserts, in one transaction. Every property it exercises is **owned by a domain rule it calls** (C-9, C-10, C-11), and each of those carries its property in §3.1… A service that delegates every decision holds no property of its own."*
>
> **C-5** — *"It returns the caller's own balance rows and restricts the result to the caller. **It computes nothing** — the remaining-balance arithmetic is C-10's, and that property is P-3."*

The two suites above are the example-based tests those markers call for, and the markers are carried forward unchanged (plan §7.2). **Step 17 is NOT APPLICABLE for generation.**

The two properties U-4's code path exercises — **P-3** (C-10's per-year remaining) and **P-8** (C-11's overlap commutativity) — are already verified by U-2's `api/tests/domain/properties.spec.ts`, and U-4 modifies no file under `domain/`.

`remainingDays` is asserted here **only as the delegation it is** — `remaining(row.openingDays, row.usedDays)` — never as an arithmetic expression, so the figure the employee sees is produced by the same rule the sufficiency test uses (INV-3).

---

## 4. What this step decided, and what it refused to

### 4.1 No dependency was added

`api/package.json` is **byte-unchanged** and **D-CG-02 stands** (plan §6.1). The transaction mechanism uses TypeORM's own `QueryRunner` and `EntityManager`; the wire types are plain interfaces; the date rule is a `class-validator` constraint written against the already-installed `class-validator` and `class-transformer`.

### 4.2 No open parameter was invented

`infrastructure-design.md` §2 says of this unit: *"The unit reads none"* — **no configuration value at all**. `api/.env.example` was **not** edited. Nothing in these three files reads `process.env`.

### 4.3 The approved types were kept exactly as approved

| Not done | Why |
|----------|-----|
| No `balances` field on `LeaveRequestDetail` | Three approved criteria (E-03-S3 AC-1/AC-2/AC-3 · QA-069/070/071) require the detail view to show the balance impact, but the approved type has **no such field**. The criteria are satisfied through the fields it does have — `yearSplits[0]`, `leaveTypeCode`, and `status` for "impact, not deducted" versus "deducted". The current and projected figures are already available from `GET /api/balances` and `POST /api/leave-requests/preview` (plan §6.8) |
| No raw `balance_id` on the wire | E-01-S6 AC-4 and E-06-S16 AC-4 require each portion to *"name the balance it deducts from"*. A balance row is uniquely identified by `(employee, leave type, leave year)` — the employee is the actor, the type is `leaveTypeCode`, the year is the portion's own `year` — so the portion **names** its balance through the composite key. U-4 **writes** `balance_id`; it does not expose a raw uuid (plan §6.9) |
| No refusal invented for an unknown `leave_type_id` | `LeaveTypeRepository` exposes no `findById`, and no approved source states what a submission naming a nonexistent leave type answers. The seed contains exactly three types and the UI selects from `GET /api/leave-types` (plan §6.13) |
| No second sort field | `domain-entities.md` §8.4 records that no approved source names one. The two fields `listOwn` exposes — `createdAt` and `startDate` — are **U-1's own** `LeaveRequestQuery.sort` union (plan §6.11) |
| No sort at all on the balances list | `LeaveBalanceRepository` orders by `leaveYear DESC` **fixed** and offers no option, so exposing a parameter the repository would ignore would be inventing a control |
| No status code chosen anywhere | `business-rules.md` §4 |
| No subclass of the six typed errors | `status-map.ts:47` looks an error up by **exact constructor** |

### 4.4 Which statuses block an overlap — the position, and the open item

`assertNoOverlap` has **no status awareness at all**; the service decides which statuses it passes. The approved sources disagree: E-02-S5 AC-1, AC-2 and AC-4 describe the existing request as **approved**; E-03-S9 AC-1 describes it as **pending**.

**Both block.** SR-07 reads *"A submission or approval overlapping **any of the same employee's other requests** is refused"*, and INV-4 says *"Two requests of the same employee never overlap"* with no status qualifier. Two approved criteria for the same rule must both pass, which is only possible if both statuses block. A `REJECTED` or `CANCELLED` request is retained but no longer represents an absence, so it does not block — a cancelled request must not permanently block the dates it once held (SR-08 · INV-9).

**The position is recorded here; Open Item 27 item 7 stays open in the register until the user confirms it** (plan §6.6).

### 4.5 A touched year with no balance row

INV-2 makes the row's existence a seed precondition and SR-06 gives no runtime insert path, so the eight U-4 artefacts record that no refusal is invented.

U-2's approved code already answers: `assertSufficient` treats a year with no snapshot as `available = 0` and raises `ConflictError(..., 'INSUFFICIENT_BALANCE')` — its own header calls this *"the conservative outcome — the request is never granted on an unknown balance."* Because `assertSufficient` runs **before** the first write, the split row's `NOT NULL` `balance_id` is never reached without a row.

**One uniform guard was added on top**, for the one case that rule does not cover: a touched year whose entire portion falls on a weekend has `workingDays = 0`, so `assertSufficient` admits it, and the split row's `balance_id` would then have no row to point at — surfacing as a database error rather than the approved 409. The service raises the same `ConflictError(..., 'INSUFFICIENT_BALANCE')` explicitly (E-06-S15 AC-4 · plan §6.7).

### 4.6 The preview's unexplained read is not performed

`services.md` §4.3 lists `LeaveRequestRepository.listByEmployee` in `preview`'s **Reads** row, but its **Calls** row contains no overlap assertion, and the same section states the preview does not refuse on overlap. Eight U-4 artefacts record the read as unexplained.

**The read is not performed, and the omission is recorded rather than filled.** No approved source states what it is for, and the preview fires on every date pick (UX-01), so a full page-through of the employee's requests per keystroke would be pure waste (plan §6.10). This is the same class of recorded decision as U-3's NOT APPLICABLE steps.

### 4.7 The one additive U-1 edit at this step

| File | Edit |
|---|---|
| `api/src/persistence/leave-request.repository.ts` | An optional `year?: number` on `LeaveRequestQuery`, and two predicates in the private `#filters` — a request touches year *Y* iff `start_date ≤ Y-12-31` **and** `end_date ≥ Y-01-01`, so a year-crossing request appears under both of its years |

**No accessor was added, no existing behaviour changes, and no U-1 test breaks**: `#filters` is an ECMAScript private method, so it is invisible to U-1's exact-accessor-inventory assertion, and the filters the existing tests assert are `objectContaining`. A query that supplies no `year` produces exactly the predicates it produced before.

The balances list needed no edit — it already carries `leaveYear`, and the service maps `year` onto it.

The other two edits in plan §6.14 (`app.module.ts`, `api/openapi.yaml`) belong to Steps 5 and 15.

---

## 5. The unit's own tests, counted

| Suite | Step | Tests |
|---|---|---|
| `tests/leave-requests/employee-requests.service.spec.ts` | 3 | 42 |
| `tests/balances/employee-balances.service.spec.ts` | 3 | 13 |
| **Step 3 total** | | **55** |

Step 6 adds the API-layer suite. **U-1's 99 assertions, U-2's 156 tests and U-3's 140 tests are unchanged.**

---

## 6. Verification

| Check | Result |
|---|---|
| `npx tsc --noEmit -p tsconfig.json` | **clean** |
| `npx eslint "{src,tests}/**/*.ts"` | **clean** — 0 errors, 0 warnings |
| `npx jest` | **19 suites, 509 tests, all passing** |

The baseline before U-4 was **16 suites, 395 tests** (U-1 99 · U-2 156 · U-3 140). U-4 adds **3 suites and 114 tests** — 2 suites / 55 tests at Step 3 and 1 suite / 59 tests at Step 6. **No U-1, U-2 or U-3 test was modified to make a U-4 test pass, and none regressed.**

---

## 7. What remains for U-4

| Step | What |
|---|---|
| **5** | C-4's controller, C-5's controller, the ownership adapter, the three DTOs and the two modules — **done** |
| **6** | One suite over the controllers, the DTOs and the route inventory — **done**, 59 tests |
| **7** | `aidlc-docs/construction/u-4-employee-leave/code/api-layer-summary.md` |
| **15** | `api/openapi.yaml`'s six U-4 operations completed in full, **403 added to each** (§4.3 of the plan), plus the README row for U-4. `documentation-summary.md` |
| **8–14, 16** | **NOT APPLICABLE**, recorded as such in plan §3.1 — not skipped. U-4 owns no repository, no frontend, no data model and no deployment artefact |
| **17** | **NOT APPLICABLE for generation** — C-4 and C-5 carry the "No PBT properties identified" marker. PBT-01 criterion 4 is discharged by plan §7 |

**U-1's plan Step 14 — migration creation and application — remains HELD under Open Item 31 item 5.** It is not U-4's to discharge, and the standing instruction restates the gate rather than lifting it.
