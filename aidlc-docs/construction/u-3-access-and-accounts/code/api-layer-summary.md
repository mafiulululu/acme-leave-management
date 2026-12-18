# API Layer Summary — U-3 Access and Accounts

**Unit:** `u-3-access-and-accounts`
**Stage:** Construction — Code Generation, **Part 2 (Generation)**, Step 7
**Date:** 2026-12-17
**Plan step:** §3.1 **Step 7 — API Layer Summary**
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/code-generation.md` Step 11 — documentation is **markdown only**, under `aidlc-docs/construction/{unit-name}/code/`

---

## 1. What Step 5 generated

Step 4's artefact records the **behavioural** half — eight files, the services and the pure modules they rest on. This step is the **boundary** half: the two guards, the two controllers, the one DTO, and the three Nest modules that wire them.

| File | What it carries | Traces to |
|---|---|---|
| `api/src/common/guards/role.guard.ts` | C-2 `RoleGuard.canActivate` — authenticate, then read the route's declared role, then compare. **Deny by default.** Also exports `RequireRole`, `Public`, `REQUIRED_ROLE`, `IS_PUBLIC` and `AuthenticatedRequest` | `components.md` C-2 · `component-methods.md` §3 · `business-logic-model.md` §5.1 · `business-rules.md` §1 rows 1, 6, §3.1 · `nfr-requirements.md` §5.4 (SECURITY-06, SECURITY-08) |
| `api/src/common/guards/ownership.guard.ts` | C-2 `OwnershipGuard.resolveOwner` — the **guard half** of the two-layer object check. Exports `ID_PARAM`, `OwnerLoader` and `OwnableRequest` | `components.md` C-2 · `component-methods.md` §3 · `business-logic-model.md` §5.2 · `business-rules.md` §1 rows 7, 8, §3.2 · `domain-entities.md` §1.3, §6.2 |
| `api/src/auth/sign-in.dto.ts` | `SignInDto` — `email` and `password`, and **deliberately no `role` property** | `component-methods.md` §2.2 · `domain-entities.md` §2.1 · SRS §2.2 · plan §6.6 |
| `api/src/auth/auth.controller.ts` | C-1 — `POST /api/auth/login` (200, `@Public()`) and `POST /api/auth/logout` (204, guarded) | `components.md` C-1, §5 rows 1–2 · `component-methods.md` §2.2, §2.3 · SRS §2.2 · `domain-entities.md` §2.3, §3 |
| `api/src/leave-types/leave-types.controller.ts` | C-3 — `GET /api/leave-types` (200), and **no other route** | `components.md` C-3, §5 row 3 · `component-methods.md` §4 · SRS §2.3 · `domain-entities.md` §5.2 · `business-logic-model.md` §6 |
| `api/src/auth/auth.module.ts` | The auth module — imports **only** `PersistenceModule`; exports `AuthService` | `unit-of-work.md` §5.3 · `component-dependency.md` §2 |
| `api/src/identity/identity.module.ts` | The identity module — imports **only** `PersistenceModule`; provides and exports `IdentityService` and `OwnershipGuard` | `unit-of-work.md` §5.3 · `component-dependency.md` §2 |
| `api/src/leave-types/leave-types.module.ts` | The leave-types module — imports **only** `PersistenceModule`; exports `LeaveTypesService` | `unit-of-work.md` §5.3 · `component-dependency.md` §2 |

**Eight files.** Two of them sit at the paths `components.md` **fixes** — `common/guards/role.guard.ts` and `common/guards/ownership.guard.ts` (`unit-of-work.md` §5.3). The other six are placement choices, recorded in plan §2.2.

### 1.1 The three authorised U-1 edits

The user allowed exactly three additive edits to U-1's files at Step 7 (plan §6.2). All three were made, additively, and **no U-1 line was removed**.

| File | Edit |
|---|---|
| `api/src/app.module.ts` | Three imports (`AuthModule`, `IdentityModule`, `LeaveTypesModule`) and three entries in `imports`, after `PersistenceModule` |
| `api/src/main.ts` | CORS enforcement — `WEB_ORIGIN` read with **no default**, the process refusing to start without it, `credentials: true`, one literal origin. **Discharges Open Item 31 item 4** |
| `api/.env.example` | An `--- Access and accounts (U-3) ---` section documenting the ten names this unit reads, each marked REQUIRED or Optional with its reason |

### 1.2 The guard order, and why it is not reorderable

`business-rules.md` §3.1 fixes **401 → 403 → 403**: unauthenticated first, then the role, then the object.

`RoleGuard.canActivate` authenticates **before** it reads the route's role, so a caller with no credential never learns that a role would have been wrong — the 401 is not a probe for the 403. `OwnershipGuard.resolveOwner` runs after `RoleGuard` has attached the actor, so by the time it runs the only question left is the object-level one.

### 1.3 Deny by default — what it means for a route

A route that declares **no** role is **refused**, not admitted. That is what makes the system safe when a route is added without metadata, and it is why every route in this unit declares its roles explicitly:

| Route | Declares | Why |
|---|---|---|
| `POST /api/auth/login` | `@Public()` | The one route that takes no credential |
| `POST /api/auth/logout` | all three roles | Authenticated, any role (NFR-06) |
| `GET /api/leave-types` | all three roles | QA-003 proves only the 401 — there is no role restriction (`domain-entities.md` §5.2) |

### 1.4 The two-layer object check — Q1's answer, "Both"

The user's Q1 answer is that the ownership check is **both** a guard and a service. `OwnershipGuard.resolveOwner` is the guard half; `IdentityService.assertOwns` is the service half. The guard keeps a caller who guesses an id away from the business rules; the service's check is the one that **cannot be skipped**, because it runs immediately before the write (`business-logic-model.md` §5.4).

**U-3 owns no request entity and no repository for one**, so the guard resolves ownership from the route's own `id` parameter and delegates the *record lookup* to the unit that owns the record, through `OwnerLoader`. Each owning unit — U-4, U-5, U-6, U-7 — supplies its own loader. That is why `OwnershipGuard` is **exported, not applied**: no U-3 route has a record to protect.

### 1.5 No status code is chosen here either

`business-rules.md` §4: *"Only the HTTP boundary and C-15 choose a status code."* The guards and services raise the six typed errors U-1 published; C-15 maps them. `status-map.ts` looks an error up **by exact constructor** (`status-map.ts:47`), so **any subclass would fall through to the generic 500** — this layer throws the six exact classes and defines no subclass.

The one place a status *is* declared is the controller's own `@HttpCode` — 200 on login rather than NestJS's POST default of 201, and 204 on logout. That is the HTTP boundary, which is one of the two permitted places.

### 1.6 The DTO, and the user's Step 7 decision

`SignInDto` declares `email` and `password` and **no `role` property** — `component-methods.md` §2.2: *"The role is read, not requested… **There is no role parameter** (D-P1-18)."*

**The consequence the user chose at Step 7** (plan §6.6): U-1's global `ValidationPipe` runs with `whitelist: true, forbidNonWhitelisted: true`, so a body carrying `role` is **refused with 422**, naming the field, rather than having it silently stripped. That keeps the approved design's *"there is no role parameter"* literally true.

**QA-195's assertion is amended accordingly** — from *"the role field is ignored"* to *"the field is refused, and the role is read from the account record."* The amendment is **recorded, not applied**: QA-195 is an approved Gate F row belonging to U-9, and no approved artefact was edited. It is carried to Build and Test, where the checkpoint is executed.

---

## 2. The boundary conditions this step owns

Step 4's artefact accounts for all sixteen in one table and names the step that owns each. Five were deferred out of Step 3; **four of those five are now done.**

| # | Condition | Where it lives | Asserted by |
|---|-----------|----------------|-------------|
| 5 | The cookie is HttpOnly, Secure, `SameSite=Strict`, `Path=/api`, `Max-Age` = the token's expiry | `auth.controller.ts` calls `setCookie` / `clearCookie` from `cookie.ts` | `auth.controller.spec.ts` — **nine** cookie tests |
| 6 | The check is server-side; deny by default | `role.guard.ts` — authenticate, then compare; undeclared role refused | `guards.spec.ts` — **thirty** `RoleGuard` tests |
| 13 | The four absent endpoints stay absent | No controller generated for any of them | `auth.controller.spec.ts` — the **route-inventory** suite |
| 15 | CORS allows only the web origin, never `SameSite=None` | `main.ts` — from `WEB_ORIGIN` with no default | `auth.controller.spec.ts` — five CORS assertions |
| 16 | U-3 authors the initial shared OpenAPI document | **Step 15** — `api/openapi.yaml` | — |

**Row 16 is the only one still open**, and it is Step 15's.

Rows 7 and 8 are now asserted on **both** halves: the guard half here, the service half at Step 3. That is what makes Q1's "Both" answer executable rather than merely stated.

---

## 3. What Step 6 tested

Two example-based Jest suites, **all passing**.

| Suite | Covers | Tests |
|---|---|---|
| `api/tests/auth/auth.controller.spec.ts` | C-1 — boundary conditions 5, 13, 15; the DTO and the 422 refusals | 34 |
| `api/tests/identity/guards.spec.ts` | C-2 — boundary condition 6; rows 7 and 8 on the guard half | 43 |

**No database and no network.** `AuthService` is a stub; the guard's credential is a token this suite issues itself with `issue()` from `token.ts`, so the tests exercise the real verifier and the real cookie reader rather than a mock of them.

### 3.1 What the route-inventory suite does, and why it walks the directory

`boundary condition 13` asserts that **exactly three routes exist** and that none of the four absent ones does — no account-creation, no role-change, no password-reset, no team-assignment route, and no refresh or CSRF endpoint.

It discovers the routes by **walking `api/src/` and reading Nest's own `PATH_METADATA` / `METHOD_METADATA`**, not from a hand-maintained import list. A list would let a new controller be added without this inventory noticing it; the directory walk cannot miss one.

### 3.2 One gap this step closed that no approved artefact named

The route inventory above proves the three routes exist. It does **not** prove they declare a role — and because the guard denies by default, a route whose `@RequireRole` is removed is not merely unprotected, it is **refused for every caller**, including the ones the route-role map admits. The route-inventory test would still pass, because the route is still declared.

A second test therefore asserts that **every non-public route declares a role**, reading `REQUIRED_ROLE` and `IS_PUBLIC` through the same directory walk. This is a consequence of the deny-by-default rule the approved design fixes, not a new requirement.

### 3.3 The four test defects, and what each was

Three failures were **wrong assumptions in the tests**, and one was a real finding. No implementation file was changed to make a test pass.

| Failure | Cause | Resolution |
|---|---|---|
| The DTO "declares exactly email and password" | `Object.getOwnPropertyNames(SignInDto.prototype)` returns only `constructor` — `useDefineForClassFields` is off for this target, so the declared fields live on the instance | The test now reads the instance's own keys **and** asserts `class-validator`'s metadata storage holds no `role` entry, which is the property that actually makes the pipe refuse the field |
| The route rendered as `/api/leave-types//` | `@Get()` records the path as `'/'`, so concatenating prefix and path blindly produced a double slash | Segments are split and filtered to the non-empty ones |
| The `SameSite=None` assertion failed | `main.ts` **documents** the policy it implements in a comment that *names* `SameSite=None` as the thing it refuses, so an assertion over the raw file failed against the very comment stating the rule | The assertion reads the executable source, with comments stripped |
| **The missing role declaration** | §3.2 above — a real coverage gap the step's own review found, not a failing test | A new test was added |

### 3.4 PBT — none at this step

U-3 owns exactly one property, **P-6** on C-1 Auth — `logout` applied twice equals once, category **Idempotence** (`testable-properties-register.md` §3.4). It is generated at **Step 17**, not here.

**C-2 carries a "No PBT properties identified" marker** — *"An ownership comparison is an example-based test, not a property"* (Register §4). The guard suite is that example-based test, and the marker is carried forward unchanged (plan §7.2). `auth.controller.spec.ts` includes one example-based idempotence assertion on logout — clearing a cookie that is already absent produces the identical header — which is **not** P-6 and does not discharge it.

---

## 4. What this step decided, and what it refused to

### 4.1 No dependency was added

`api/package.json` is **byte-unchanged** and **D-CG-02 stands** (plan §6.1). No cookie-parser middleware is installed: `cookie.ts` reads the request's `Cookie` header and writes a `Set-Cookie` response header directly. The guard reads the credential through `readCredential` — cookie first, then `Authorization: Bearer` (plan §6.4).

### 4.2 The two guard paths are fixed, and were honoured

`components.md` fixes both guard files at `common/guards/`. They sit **outside** any `src/{unit-name}/` wrapper, which is why this unit places its files as feature directories beside `domain/` and `persistence/` rather than under a `u-3-access-and-accounts/` wrapper (plan §2.3, following U-2's precedent).

### 4.3 No route, no role, no field was invented

| Not done | Why |
|----------|-----|
| No third endpoint on C-1 | *"There is one sign-in endpoint and one logout endpoint. No refresh endpoint, no password-change endpoint, no account-creation endpoint"* (`components.md` C-1, SRS §2.6) |
| No create, update or delete route on C-3 | *"There is no create, update or delete method"* (`components.md` C-3 · SR-11 · FR-09 · D-P1-06, D-P1-12) |
| No `role` property on the DTO | D-P1-18 — the role is read from the account record and from nowhere else |
| No Swagger UI route, no API-docs endpoint | `logical-components.md` §3 — the OpenAPI document is a committed file, not a served one |
| No CSRF token, no denylist, no refresh mechanism | `logical-components.md` §3 · SRS §3.7 · the user's U-1 decision |
| No status code chosen in a guard or a service | `business-rules.md` §4 |
| No subclass of the six typed errors | `status-map.ts:47` looks an error up by **exact constructor**; a subclass would fall through to the generic 500 |

### 4.4 The five approved positions, as built

| Plan | Position | As generated |
|---|---|---|
| §6.1 | No dependency | Node `crypto` for HS256 and scrypt; cookies as headers; hand-authored OpenAPI YAML; in-process limiter. `package.json` untouched |
| §6.2 | Three additive U-1 edits | §1.1 above — all three made, none removing a U-1 line |
| §6.3 | CORS from `WEB_ORIGIN`, no default | `main.ts` refuses to start without it. **Discharges Open Item 31 item 4** |
| §6.4 | Read cookie, then Bearer | `readCredential` — cookie first, `Authorization: Bearer` second |
| §6.5 | Take U-1's `Actor` | `Actor` and `UserId` imported from `persistence/shared-types` — no local redefinition |

---

## 5. Verification

| Check | Result |
|---|---|
| `npx tsc --noEmit -p tsconfig.json` | **clean** |
| `npx eslint "{src,tests}/**/*.ts"` | **clean** — 0 errors, 0 warnings |
| `npx jest` | **15 suites, 385 tests, all passing** |

The U-1 and U-2 baseline was **10 suites, 255 tests**. U-3 adds **5 suites and 130 tests** — 3 suites / 53 tests at Step 3 and 2 suites / 77 tests at Step 6. **No U-1 or U-2 test was modified, and none regressed.**

The `ERROR [GlobalExceptionFilter]` lines in the test output are U-1's `global-exception.filter.spec.ts` throwing on purpose, to prove the filter maps an unhandled error to the generic failure. They are expected output, not failures.

---

## 6. The unit's own tests, counted

| Suite | Step | Tests |
|---|---|---|
| `tests/auth/auth.service.spec.ts` | 3 | 25 |
| `tests/identity/identity.service.spec.ts` | 3 | 17 |
| `tests/leave-types/leave-types.service.spec.ts` | 3 | 11 |
| `tests/auth/auth.controller.spec.ts` | 6 | 34 |
| `tests/identity/guards.spec.ts` | 6 | 43 |
| **U-3 total** | | **130** |

Step 17 adds the PBT suite for P-6. **U-1's 99 assertions and U-2's 156 tests are unchanged.**

These are U-3's **own** tests. They are **additional to** the 261 numbered checkpoint rows, which belong to U-9 (`unit-of-work.md` §6.2). **U-3 executes none of its 24 checkpoint rows.**

---

## 7. What remains for U-3

| Step | What |
|---|---|
| **15** | `api/openapi.yaml` — the initial shared OpenAPI document (D-UG-01 · NFR-01), 17 paths: three in full, fourteen as stubs for U-4…U-7. Plus the README row for U-3 |
| **17** | The PBT suite for **P-6** — `f(f(x)) = f(x)` on `logout` (PBT-04, PBT-07, PBT-08) |
| **14–16** | The completion message, the explicit Step 15 approval, and the record |

Steps 8–14 and 16 are **NOT APPLICABLE**, recorded as such in plan §3.1 — not skipped. U-3 owns no repository, no frontend, no data model and no deployment artefact.
