# API Layer Summary — U-4 Employee Leave

**Unit:** `u-4-employee-leave`
**Stage:** Construction — Code Generation, **Part 2 (Generation)**, Step 7
**Date:** 2026-12-17
**Plan step:** §3.1 **Step 7 — API Layer Summary**
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/code-generation.md` Step 11 — documentation is **markdown only**, under `aidlc-docs/construction/{unit-name}/code/`

---

## 1. What Step 5 generated

Step 4's artefact records the **behavioural** half — the two services, the four wire types and the transaction runner. This step is the **boundary** half: the two controllers, the ownership adapter, the three DTOs and the two Nest modules that wire them.

| File | What it carries | Traces to |
|---|---|---|
| `api/src/leave-requests/leave-request.dto.ts` | `SubmitLeaveRequestDto` · `PreviewLeaveRequestDto` · `ListLeaveRequestsQueryDto` · `isRealIsoDate` · `IsIsoDate` | `component-methods.md` §5 · `domain-entities.md` §2, §8 · `business-rules.md` §1 row 9 · SRS §2.3, §3.3, §3.4 · NFR-07, UX-02 · plan §6.1, §6.2, §6.11 |
| `api/src/leave-requests/leave-requests.controller.ts` | **C-4** — `GET /` · `POST /` · `POST /preview` · `GET /:id` · `POST /:id/cancel` | `components.md` C-4, §5 row C-4 · `component-methods.md` §5 · `business-logic-model.md` §8, §9 · `domain-entities.md` §2–§5, §8.1, §8.3, §10 · SRS §2.3 · plan §2.2, §4.3, §6.1, §6.2 |
| `api/src/leave-requests/leave-request-ownership.guard.ts` | `LeaveRequestOwnershipGuard` — the `CanActivate` adapter over U-3's `OwnershipGuard.resolveOwner` | `component-methods.md` §3 · `business-logic-model.md` §9 · `business-rules.md` §1 rows 7, 8, §3.2 · `domain-entities.md` §1.3 · plan §2.2, §4.4 |
| `api/src/leave-requests/leave-requests.module.ts` | The module — imports `PersistenceModule` and `IdentityModule`; exports `EmployeeRequestsService` **and** `TransactionRunner` | `unit-of-work.md` §5.3 · `component-dependency.md` §2 · plan §2.2 |
| `api/src/balances/balance-query.dto.ts` | `ListBalancesQueryDto` — `page`, `pageSize`, `year`, and **no sort** | `domain-entities.md` §8.2 · SRS §3.4 · plan §6.11 |
| `api/src/balances/balances.controller.ts` | **C-5** — `GET /`, and **no second route** | `components.md` C-5, §5 row C-5 · `component-methods.md` §6 · `business-logic-model.md` §7 · `domain-entities.md` §6, §8.2 · SRS §2.4 · plan §2.2, §4.3 |
| `api/src/balances/balances.module.ts` | The module — imports **only** `PersistenceModule`; exports `EmployeeBalancesService` | `unit-of-work.md` §5.3 · `component-dependency.md` §2 · plan §2.2 |

**Seven files.** None of them sits at a path an approved artefact fixes — `unit-of-work.md` §5.3 records that C-4's, C-5's, S-3's and S-4's file paths are Construction's. The layout follows the convention U-1 and U-3 established: one directory per component group, the service beside its controller, cross-cutting concerns under `common/` (plan §2.3).

### 1.1 The one additive U-1 edit at this step

| File | Edit |
|---|---|
| `api/src/app.module.ts` | Two imports (`BalancesModule`, `LeaveRequestsModule`) and two entries in `imports`, after `LeaveTypesModule` |

**No U-1 line was removed.** `api/.env.example` was **not** edited — `infrastructure-design.md` §2 says *"The unit reads none."*

### 1.2 The six routes, their status codes and why

| Route | Declares | Status | Why that status |
|---|---|---|---|
| `GET /api/leave-requests` | `EMPLOYEE`, `MANAGER` | **200** | NestJS's own default for `@Get()` |
| `POST /api/leave-requests` | `EMPLOYEE`, `MANAGER` | **201** | NestJS's default for `@Post()` — **nothing overrides it**, which is the SRS §2.3 answer |
| `POST /api/leave-requests/preview` | `EMPLOYEE`, `MANAGER` | **200** | `@HttpCode(HttpStatus.OK)` — it creates nothing, so 201 would be a lie |
| `GET /api/leave-requests/:id` | `EMPLOYEE`, `MANAGER` | **200** | NestJS's default |
| `POST /api/leave-requests/:id/cancel` | `EMPLOYEE`, `MANAGER` | **200** | `@HttpCode(HttpStatus.OK)` — it changes a status and deletes nothing, so 201 would claim a creation |
| `GET /api/balances` | `EMPLOYEE`, `MANAGER` | **200** | NestJS's default |

**Two `@HttpCode` declarations and no third.** `submit` deliberately carries none, so the 201 the SRS fixes is the framework's own default rather than a number this unit chose.

### 1.3 The route-role map, as generated

`components.md` C-2 fixes the map and states it is *"not negotiable at the component level"*. **All six routes declare `EMPLOYEE` and `MANAGER` and do not declare `HR_OFFICER`.**

`RoleGuard` **denies by default**, so a route declaring no role would be refused for every caller including the ones the map admits. Every route here declares its roles explicitly, and the controller spec asserts that across a directory walk (§3.2).

Because the guard compares the declared list, an `HR_OFFICER` calling any of the six is refused with **403** — so **403 is added to all six OpenAPI operations** at Step 15. The HR officer's own surfaces are `/api/hr/...` (U-6), and SR-16 forbids that role any write route.

### 1.4 The ownership adapter — the guard half of Q1's "Both"

U-3 exports `OwnershipGuard` **unapplied**, because the record loader belongs to the unit that owns the record. U-4 owns the leave request, so this unit supplies the loader and applies the guard to **exactly the two routes that address a record by id** — `GET /:id` and `POST /:id/cancel`.

**The other three routes carry no object-level check**, because none of them addresses a record: `listOwn` filters by the actor's own id, `submit` creates a record for the actor, and `preview` addresses nothing at all.

**No team ids are passed.** The route-role map gives a manager their *own* records on `/api/leave-requests`; the team surface is U-5's `/api/manager/leave-requests`. The default empty list is therefore the correct one here — and a manager reaching another employee's record through this route is refused with the same **404** as any other caller.

**The guard order is 401 → 403 → 404.** `RoleGuard` sits on the class, so it authenticates and checks the role before the ownership guard ever reads the id (`business-rules.md` §3.1). A caller with no credential never learns that a role would have been wrong, and never reaches the object-level check.

### 1.5 The uuid pre-check, and the 500 it prevents

Every primary key is `uuid` (`application-design.md` §4.1). A path id that is **not** a uuid names no record, so it answers the same **404** as a record that does not exist.

Without a pre-check the value would reach the driver, which refuses the cast against the `uuid` column, and the refusal would surface as an unmapped database error — **a generic 500 for a condition the approved contract answers with 404**. `LeaveRequestOwnershipGuard` therefore tests the id's shape before it calls `findById`, and returns `null` — which `resolveOwner` turns into `NotFoundError`.

This is **not** a new status-code decision: the guard raises `NotFoundError` and C-15 maps it, exactly as every other 404 in the system.

### 1.6 No status code is chosen outside the HTTP boundary

`business-rules.md` §4: *"Only the HTTP boundary and C-15 choose a status code."* The two `@HttpCode` declarations in §1.2 are the HTTP boundary, which is one of the two permitted places. The guard, the services and the domain rules choose none.

`status-map.ts` looks an error up **by exact constructor** (`status-map.ts:47`), so **any subclass would fall through to the generic 500** — this layer throws the six exact classes and defines no subclass.

### 1.7 The DTOs, and the snake_case 422

`readValidationFailure` derives the error payload's `field` as the **first whitespace-delimited token of the first constraint string**. The approved criteria require the 422 to name **`end_date`** (E-02-S1 AC-7 / QA-036 · E-02-S2 AC-6 / QA-042 · SRS §3.3).

U-3 already established that **the wire is camelCase** — `LeaveType` returns `nameEn`/`nameBn` while SRS §3.2's columns are `name_en`/`name_bn`. The DTO property names are therefore camelCase, and **every constraint message begins with the snake_case field name** — `end_date must be a real calendar date in YYYY-MM-DD form` — so `field` is `end_date`. **No U-1 file is edited and the approved 422 contract holds literally** (plan §6.1).

### 1.8 The date rule, and why a shape check is not enough

`component-methods.md` §5 says a refusal covers *"the dates are **malformed** or the end date precedes the start date"*. A pattern check alone would accept `2028-02-31`, which matches `^\d{4}-\d{2}-\d{2}$` and is then **silently rolled forward to 2 March** inside `toUtcDayNumber`.

`isRealIsoDate` therefore parses the value and **reads it back**: a value that does not survive the round trip is refused. `2028-02-29` is accepted (2028 is a leap year) and `2029-02-29` is refused — the suite asserts twelve cases including both, plus a timestamp form, a non-ISO order, a bare integer, an empty string and `null`.

**`endDate ≥ startDate` is deliberately not a DTO constraint.** That comparison is C-9's `count`, which raises `ValidationError(..., 'end_date')` itself, so the rule stays in exactly one place (SRS §3.3 · SR-01). The DTO refuses a date that is not a real date; the domain refuses a range that runs backwards.

### 1.9 The query DTOs, and what they deliberately omit

| DTO | Declares | Deliberately absent | Why |
|---|---|---|---|
| `ListLeaveRequestsQueryDto` | `page`, `pageSize`, `status`, `year`, `sortBy`, `sortOrder` | **any employee id** | The actor's id is the only source of the filter, so a caller cannot widen the result by asking (`components.md` C-4 · `business-rules.md` §5.1) |
| `ListBalancesQueryDto` | `page`, `pageSize`, `year` | **any employee id**, **any sort** | The same filter rule; and `LeaveBalanceRepository` orders by `leaveYear DESC` **fixed**, so a sort parameter would be a control the repository ignores |

`page` and `pageSize` are declared as integers and **not bounded here** — D-CG-07's clamp (`normalisePagedQuery`, default 20, maximum 100) is the single authority on the default and the maximum, so a validator range would contradict it. `year` **is** bounded `1…9999`, because SRS §3.4 fixes that range and D-CG-07 says nothing about it.

The two sort fields are **U-1's own** — `LeaveRequestQuery.sort` already names exactly `createdAt` and `startDate`, each `ASC` or `DESC`. Nothing was invented (plan §6.11).

### 1.10 `preview` passes `reason: ''`

`PreviewLeaveRequestDto` has no `reason` — SRS §2.3 says the reason is not needed to compute the figures. The approved signature is `preview(actor, draft: LeaveRequestDraft)`, and `LeaveRequestDraft` carries all four fields. The controller therefore supplies `reason: ''` rather than widening the approved signature with an optional parameter. The service reads the field for no purpose; the empty string is a shape accommodation, not a value.

### 1.11 The `pagedQueryOf` helpers, and why they copy

`PagedQuery` has an index signature, so every filter is typed `unknown`. A DTO is a **class**, so it carries no index signature and TypeScript will not assign it to `PagedQuery` directly.

Both controllers therefore copy the supplied fields into a literal, and **only the supplied ones** — an absent filter stays absent rather than becoming `undefined`, so `LeaveRequestRepository.#filters` never turns a filter the caller did not send into a predicate. The pipe has already refused anything outside the DTO with 422, so the copy is a shape conversion and **not a second validation**.

---

## 2. The boundary conditions this step owns

Step 4's artefact accounts for all fourteen in one table and names the step that owns each. Five of them have a boundary half, and all five are now done.

| # | Condition | Where the boundary half lives | Asserted by |
|---|-----------|-------------------------------|-------------|
| 7 | The preview creates nothing and is not request-scoped | `preview` declares `@HttpCode(200)` and the path carries no `{id}` | `leave-requests.controller.spec.ts` — *"preview declares 200, because it creates nothing"*, and the route inventory proves the path |
| 9 | Overlap and insufficient balance answer **409**; a malformed body answers **422** naming the bad field | The DTOs' constraint messages, which carry the snake_case name | *"refuses an impossible date with 422 naming end_date"*, *"refuses a missing reason with 422 naming reason"*, *"refuses a leave type that is not a uuid with 422 naming leave_type_id"* |
| 10 | A request from another employee answers **404**, never 403 | `LeaveRequestOwnershipGuard` — the guard half; `IdentityService.assertOwns` is the service half | *"refuses another employee's record with 404, never 403"*, *"refuses a record that does not exist with the same 404"* |
| 11 | Every list is paged, sortable and filterable | The two query DTOs and the two `pagedQueryOf` helpers | *"accepts the approved shape and coerces the numbers"*, *"accepts the two sort fields U-1 already declares, and refuses a third"*, *"refuses a sort — the repository orders by leaveYear DESC fixed"* |
| 12 | The balance read never returns another employee's balance | `ListBalancesQueryDto` carries no employee id | *"refuses a query carrying an employee id"* — on both DTOs |

**Rows 7, 9, 10, 11 and 12 are the five with a boundary half.** Row 10's other half — the check that cannot be skipped — is the service's, asserted at Step 3. Row 13 binds U-8 and row 14 is the service's.

---

## 3. What Step 6 tested

One example-based Jest suite, **all passing**.

| Suite | Covers | Tests |
|---|---|---|
| `api/tests/leave-requests/leave-requests.controller.spec.ts` | C-4 and C-5; the three DTOs; the ownership adapter; the route-role map; the route inventory | 59 |

**No database and no network.** Both services are stubs; the guards are **real** — the ownership adapter runs U-3's actual `OwnershipGuard`, so `resolveOwner` is exercised rather than mocked.

The DTO tests run **U-1's global `ValidationPipe`, configured exactly as `main.ts` configures it** — `whitelist`, `forbidNonWhitelisted`, `transform`, `errorHttpStatusCode: 422`, and the same `exceptionFactory`. They are not a re-implementation of the pipe's rules.

These are U-4's **own** tests. They are **additional to** the 261 numbered checkpoint rows, which belong to U-9 (`unit-of-work.md` §6.2). **U-4 executes none of its 106 checkpoint rows.**

### 3.1 The metatype, and the twenty tests it cost

`ValidationPipe.transform(value, metadata)` reads the target class from **`metadata.metatype`**. Without it the pipe has no class to validate against and **returns the plain object** — unvalidated and untransformed. The framework derives the metatype from the route handler's parameter type; a unit test must supply it explicitly.

The first version of this suite called `transform(value, { type: 'body' })`, so every "accepts a well-formed body" test resolved to a plain `Object`, and every refusal test resolved instead of rejecting — **20 failures from one missing field**. The helper now supplies the metatype the route's parameter binding supplies:

```ts
function validate(
  value: unknown,
  metatype: new () => object,
  type: 'body' | 'query' = 'body',
): Promise<object> {
  const metadata: ArgumentMetadata = { type, metatype };
  return globalPipe().transform(value, metadata);
}
```

**The pipe configuration was not relaxed and no implementation file was changed to make a test pass.** The tests had been calling the pipe in a way the framework never calls it.

### 3.2 What the route-inventory suite does, and why it walks the directory

The inventory asserts that **exactly six U-4 routes exist**, that balances carries **no write route**, and that **no delete route exists anywhere** — records are retained (INV-9 · SR-12).

It discovers the routes by **walking `api/src/` and reading Nest's own `PATH_METADATA` / `METHOD_METADATA`**, not from a hand-maintained import list. A list would let a new controller be added without this inventory noticing it; the directory walk cannot miss one.

### 3.3 Two gaps this step closed that no approved artefact named

The route inventory proves the six routes exist. It does **not** prove they declare a role — and because the guard denies by default, a route whose `@RequireRole` is removed is not merely unprotected, it is **refused for every caller**, including the ones the route-role map admits. The inventory test would still pass, because the route is still declared.

Two further tests therefore assert that **every one of the six routes declares a role**, and that `RoleGuard` is applied on both controller classes — so the 401 precedes the ownership 404. Both are consequences of the deny-by-default rule the approved design fixes, not new requirements.

A third asserts the ownership adapter is applied on **exactly the two id-addressed routes**, which is what makes §1.4's "the other three carry no check" a tested fact rather than a comment.

### 3.4 The one U-3 test this unit necessarily touched

`tests/auth/auth.controller.spec.ts` carried an assertion named *"exposes exactly the three U-3 routes and no other"*, which walked the whole `api/src/` tree and compared the route list exactly. U-4's six approved routes necessarily invalidate it.

The minimal, name-faithful fix was to give `declaredHandlers` and `declaredRoutes` an **optional `only` narrowing**, and to scope **that one assertion** to the directories U-3 owns:

```ts
it('exposes exactly the three U-3 routes and no other', () => {
  expect(declaredRoutes(['auth', 'identity', 'leave-types'])).toEqual([...]);
});
```

**Every other assertion in that block stays tree-wide** — the absent-endpoint checks and the "every non-public route declares a role" check still walk the whole tree, so U-4's routes are now covered by them too. U-3's suite is **34/34 passing**, and **no U-3 assertion was weakened**.

### 3.5 The fixture that was wrong, not the guard

The ownership adapter's *"admits the owner"* test used the fixture id `'r1'`, and the guard refused it with `NotFoundError` — correctly, because §1.5's uuid pre-check refuses a non-uuid before it reaches the driver.

**The fixture changed; the guard did not.** The record id is now a real uuid, and the test that asserts `findById` is called proves the pre-check passed it through. The *"refuses an id that is not a uuid without reaching the driver"* test still uses `'not-a-uuid'` and still asserts `findById` was never called.

### 3.6 PBT — none at this step

**C-4 and C-5 both carry "No PBT properties identified" markers** (Register §4), and this step honours them. The suite above is the example-based test those markers call for, and the markers are carried forward unchanged (plan §7.2). **Step 17 is NOT APPLICABLE for generation.**

---

## 4. What this step decided, and what it refused to

### 4.1 No dependency was added

`api/package.json` is **byte-unchanged** and **D-CG-02 stands** (plan §6.1). The DTOs use the `class-validator` and `class-transformer` U-1 already installed; the adapter uses NestJS's own `CanActivate`; the inventory walk uses Node's `fs` and Nest's metadata constants.

### 4.2 No route, no role, no field was invented

| Not done | Why |
|----------|-----|
| No seventh route on C-4, no second on C-5 | `components.md` §5's endpoint map fixes six for U-4 and no more |
| No write route on balances | The balance moves only on approval, and that write is U-5's (`business-rules.md` §5 · SR-03 · D-P1-09). **The absence of the method is the enforcement** |
| No delete route anywhere | Records are retained (INV-9 · SR-12 · D-P1-08, D-P1-24) |
| No `HR_OFFICER` on any of the six | The route-role map fixes `EMPLOYEE` and `MANAGER`; SR-16 forbids the HR officer any write route |
| No team ids on the ownership adapter | The team surface is U-5's `/api/manager/leave-requests` |
| No cross-field `endDate ≥ startDate` constraint | That rule is C-9's `count`, which raises the approved `ValidationError(..., 'end_date')` itself |
| No `page`/`pageSize` range validator | D-CG-07's clamp is the single authority on the default and the maximum |
| No Swagger UI route, no API-docs endpoint | `logical-components.md` §3 — the OpenAPI document is a committed file, not a served one |
| No status code chosen in a guard or a service | `business-rules.md` §4 |
| No subclass of the six typed errors | `status-map.ts:47` looks an error up by **exact constructor** |

### 4.3 The five approved positions, as built

| Plan | Position | As generated |
|---|---|---|
| §6.1 | The 422 names the field in snake_case while the wire stays camelCase | §1.7 — every constraint message begins with the snake_case name; no U-1 file edited |
| §6.2 | A malformed date is a 422 the approved signature names | §1.8 — `isRealIsoDate` round-trips the parsed value |
| §6.11 | The sort fields | §1.9 — U-1's own `createdAt`/`startDate`; none on balances |
| §6.14 | Two additive U-1 edits at this step | §1.1 — `app.module.ts` only; the `openapi.yaml` edit is Step 15's |
| §4.3 | 403 on all six OpenAPI operations | **Step 15** — §1.3 records the requirement |

---

## 5. Verification

| Check | Result |
|---|---|
| `npx tsc --noEmit -p tsconfig.json` | **clean** |
| `npx eslint "{src,tests}/**/*.ts"` | **clean** — 0 errors, 0 warnings |
| `npx jest` | **19 suites, 509 tests, all passing** |

The baseline before U-4 was **16 suites, 395 tests** (U-1 99 · U-2 156 · U-3 140). U-4 adds **3 suites and 114 tests** — 2 suites / 55 tests at Step 3 and 1 suite / 59 tests at Step 6. **No U-1 or U-2 test was modified; U-3's one tree-wide assertion was scoped to its own directories (§3.4) and its suite still passes 34/34.**

---

## 6. The unit's own tests, counted

| Suite | Step | Tests |
|---|---|---|
| `tests/leave-requests/employee-requests.service.spec.ts` | 3 | 42 |
| `tests/balances/employee-balances.service.spec.ts` | 3 | 13 |
| `tests/leave-requests/leave-requests.controller.spec.ts` | 6 | 59 |
| **U-4 total** | | **114** |

**U-1's 99 assertions, U-2's 156 tests and U-3's 140 tests are unchanged.**

These are U-4's **own** tests. They are **additional to** the 261 numbered checkpoint rows, which belong to U-9 (`unit-of-work.md` §6.2). **U-4 executes none of its 106 checkpoint rows.**

---

## 7. What remains for U-4

| Step | What |
|---|---|
| **15** | `api/openapi.yaml` — the **six U-4 operations completed in full**: request schemas, response schemas, parameters and status codes, **plus 403 on each** (§1.3). And the README row for U-4. `aidlc-docs/construction/u-4-employee-leave/code/documentation-summary.md` |
| **8–14, 16** | **NOT APPLICABLE**, recorded as such in plan §3.1 — not skipped. U-4 owns no repository, no frontend, no data model and no deployment artefact |
| **17** | **NOT APPLICABLE for generation** — C-4 and C-5 carry the "No PBT properties identified" marker. PBT-01 criterion 4 is discharged by plan §7 |

**U-1's plan Step 14 — migration creation and application — remains HELD under Open Item 31 item 5.** It is not U-4's to discharge, and the standing instruction restates the gate rather than lifting it. No commit and no push has been made.
