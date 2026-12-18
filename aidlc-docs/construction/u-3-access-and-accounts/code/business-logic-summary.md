# Business Logic Summary — U-3 Access and Accounts

**Unit:** `u-3-access-and-accounts`
**Stage:** Construction — Code Generation, **Part 2 (Generation)**, Step 4
**Date:** 2026-12-17
**Plan step:** §3.1 **Step 4 — Business Logic Summary**
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/code-generation.md` Step 11 — documentation is **markdown only**, under `aidlc-docs/construction/{unit-name}/code/`

---

## 1. What Step 2 generated

Step 2's scope is the **access boundary** — who is calling, may they see this thing, and what are the three fixed leave types (`business-logic-model.md` §1). U-3 owns **C-1** Auth, **C-2** Identity & Access, **C-3** Leave Types, **S-1** `AuthService` and **S-2** `LeaveTypesService`, and this step generates the **behavioural half** — the services and the pure modules they rest on. The controllers, the guards and the modules are Step 5.

| File | What it carries | Traces to |
|---|---|---|
| `api/src/auth/auth.config.ts` | The configuration names U-3 reads, `requireEnv` (no default, no fallback), `optionalPositiveInteger`, and the cookie constants `COOKIE_PATH`, `COOKIE_FLAGS`, `CLEARED_EXPIRES` | `nfr-requirements.md` §5.1, §5.2, §5.5 · `domain-entities.md` §4 · `business-logic-model.md` §4.1, §4.3 · plan §6.8 |
| `api/src/auth/token.ts` | `issue` and `verify` — HS256 over Node's built-in `crypto`, validating signature, expiry, issuer **and** audience (SECURITY-08), with a **constant-time** signature comparison | `components.md` C-1 responsibility 3 · `nfr-requirements.md` §5.2 · `business-logic-model.md` §2.2, §2.3, §4.4 · plan §6.1, §6.8 |
| `api/src/auth/password.ts` | `hash` and `verify` over Node's built-in `scrypt`, with the **self-describing** stored format `scrypt$<N>$<r>$<p>$<saltHex>$<hashHex>` and a **constant-time** key comparison | `nfr-requirements.md` §5.1 (SECURITY-12) · `user.entity.ts`'s `password_hash` comment · plan §6.1, §10 |
| `api/src/auth/cookie.ts` | The cookie contract as **one definition used by both operations** — `creationHeader`, `clearingHeader`, `setCookie`, `clearCookie`, `readCredential` (cookie first, then `Authorization: Bearer`), and a hand-written `Cookie` header reader | `component-methods.md` §2.1 · `domain-entities.md` §4 · `business-logic-model.md` §4.1–§4.3 · plan §6.1, §6.4 |
| `api/src/auth/sign-in-rate-limiter.ts` | `SignInRateLimiter` — an in-process fixed-window counter, **no store**, inert until both parameters are configured, refusing with the **same 401** as bad credentials | `business-rules.md` §1 row 14 · `nfr-requirements.md` §5.5 (SECURITY-11) · `deployment-architecture.md` §4 · plan §6.7 |
| `api/src/auth/auth.service.ts` | S-1 — `signIn(credentials): Promise<SignInResult>` and `logout(): Promise<void>` | `component-methods.md` §2.2, §2.3 · `services.md` §4.1 · `business-logic-model.md` §2, §3 |
| `api/src/identity/identity.service.ts` | C-2 — `resolveTeam(actor): Promise<TeamMembership>`, `assertOwns(actor, resource): void`, `assertOwnsOrInTeam(actor, resource, team): void` | `component-methods.md` §3 · `business-logic-model.md` §5.3, §5.4 · `business-rules.md` §3 · `components.md` C-2 |
| `api/src/leave-types/leave-types.service.ts` | S-2 — `list(actor): Promise<LeaveTypeView[]>`, and **no other method** | `component-methods.md` §4 · `services.md` §4.2 · `business-logic-model.md` §6 · `domain-entities.md` §5 · `components.md` C-3 |

**Eight files.** No controller, no guard, no module, no DTO, no entity, no repository, no migration, no deployment artefact — those belong to Steps 5 and 14, or to U-1.

### 1.1 The signatures, unchanged

`component-methods.md` §2.2, §2.3, §3 and §4 state seven signatures. **None was added, removed, renamed or re-parameterised.**

| Component | Signature | Raises |
|---|---|---|
| **S-1** | `signIn(credentials: SignInCredentials): Promise<SignInResult>` | `UnauthenticatedError` — the credential does not match **or** the account is inactive (D-P1-41) |
| **S-1** | `logout(): Promise<void>` | *(never — the route's guard raises the 401, so the method is never reached)* |
| **C-2** | `resolveTeam(actor: Actor): Promise<TeamMembership>` | `ForbiddenRoleError` — the actor is not a `MANAGER` |
| **C-2** | `assertOwns(actor: Actor, resource: OwnedResource): void` | `NotFoundError` — the **same** error the guard raises |
| **S-2** | `list(actor: Actor): Promise<LeaveType[]>` | *(never)* |

Two additions are recorded rather than hidden. `signIn` takes an **optional second parameter** `clientAddress`, which the approved signature does not name; it exists only to key the rate limiter, it defaults to the empty string, and it changes no behaviour of the approved signature. `assertOwnsOrInTeam` is the **team half** of the ownership check the route-role map requires — `/api/leave-requests/:id/letter` is *"owner or team"* (`components.md` C-2) — and it answers the same 404 as `assertOwns` so the two are indistinguishable to the caller.

**The two guard signatures — `RoleGuard.canActivate(context)` and `OwnershipGuard.resolveOwner(request)` — are Step 5's**, because the guards are the API layer.

### 1.2 No status code is chosen here

`business-rules.md` §4: *"Only the HTTP boundary and C-15 choose a status code."* Every refusal in these eight files is one of the six typed errors U-1 published, and nothing here picks a number.

`status-map.ts` looks an error up **by exact constructor** (`status-map.ts:47`), so **any subclass would fall through to the generic 500**. These files therefore throw the six exact classes and define no subclass of them.

---

## 2. The sixteen boundary conditions, as executable checks

`business-rules.md` §1 and `unit-of-work.md` §6.3.3 list sixteen. Every one is implemented in Step 2 and asserted in Step 3.

| # | Condition | Where it lives | Asserted by |
|---|-----------|----------------|-------------|
| 1 | The role is read from the account record only | `auth.service.ts` — `user.role` comes from the row | `auth.service.spec.ts` — three `it.each` rows, and *"accepts no role parameter"* |
| 2 | Bad credentials and an inactive account answer the **same** 401 | `auth.service.ts` — one `REFUSAL_MESSAGE` constant, used for all three refusals | `auth.service.spec.ts` — *"makes the three refusals indistinguishable"* |
| 3 | The inactive block is complete and unconditional | `auth.service.ts` — the `isActive` check after the credential check | `auth.service.spec.ts` — *"refuses an inactive account even when the password is correct"* |
| 4 | A pre-deactivation token stays effective until expiry | `token.ts` — `verify` checks `exp` and nothing else; **no** `is_active` lookup exists anywhere in the token path | `auth.service.spec.ts` — *"performs no is_active check"* |
| 5 | The cookie is HttpOnly, Secure, `SameSite=Strict`, `Path=/api`, `Max-Age` = the token's expiry | `cookie.ts` + `auth.config.ts` | **Step 6** — the controller and cookie suites |
| 6 | The check is server-side; deny by default | `token.ts` `verify` — signature, expiry, issuer, audience; `alg: none` refused | **Step 6** — the guard suites |
| 7 | Another user's or another team's record answers 404, never 403 | `identity.service.ts` `assertOwns`, `assertOwnsOrInTeam` | `identity.service.spec.ts` — *"raises NotFoundError — not ForbiddenRoleError"* |
| 8 | The object check is two-layer | `identity.service.ts` — the guard half is Step 5's, the service half is `assertOwns` | `identity.service.spec.ts` — *"the object check is two-layer"* |
| 9 | The team is one level deep | `identity.service.ts` `resolveTeam` — one call per accessor, no traversal | `identity.service.spec.ts` — *"resolves with a single query per accessor"* |
| 10 | `manager_id` required, optional or null | `resolveTeam` — an empty team resolves, it does not raise | `identity.service.spec.ts` — *"a top manager with no reports resolves an empty team"* |
| 11 | Exactly three leave types; no mutation route | `leave-types.service.ts` — `list` and nothing else | `leave-types.service.spec.ts` — *"the service exposes only list"* |
| 12 | English **and** Bangla names | `leave-types.service.ts` — both fields mapped | `leave-types.service.spec.ts` — *"carries the Bangla script through unchanged"* |
| 13 | The four absent endpoints stay absent | No controller is generated for any of them | **Step 6** — the route-inventory suite |
| 14 | Rate limiting on sign-in — threshold and refusal code not fixed | `sign-in-rate-limiter.ts` | `auth.service.spec.ts` — three rate-limit tests |
| 15 | CORS allows only the web origin, never `SameSite=None` | `main.ts` — **Step 5**, from `WEB_ORIGIN` with no default | **Step 6** |
| 16 | U-3 authors the initial shared OpenAPI document | **Step 15** — `api/openapi.yaml` | — |

Rows 5, 6, 13, 15 and 16 are **not** this step's; they are recorded here so the sixteen are accounted for in one place, and each names the step that owns it.

---

## 3. What Step 3 tested

Three example-based Jest suites, **all passing**.

| Suite | Covers | Tests |
|---|---|---|
| `api/tests/auth/auth.service.spec.ts` | S-1 — boundary conditions 1, 2, 3, 5, 14, and the open parameters | 25 |
| `api/tests/identity/identity.service.spec.ts` | C-2 — boundary conditions 4, 7, 8, 9, 10 | 17 |
| `api/tests/leave-types/leave-types.service.spec.ts` | S-2 — boundary conditions 11, 12 | 11 |

**No database and no network.** `UserRepository` and `LeaveTypeRepository` are stubs exposing only the accessors the services call, so the suites assert the service's own logic and not the repository's I/O — which U-1 already tested and U-9 will exercise against a real database.

These are U-3's **own** tests. They are **additional to** the 261 numbered checkpoint rows, which belong to U-9 (`unit-of-work.md` §6.2). **U-3 executes none of its 24 checkpoint rows.**

### 3.1 One defect the suite caught, and the fix

The rate limiter's window was read from `AUTH_RATE_LIMIT_WINDOW_SECONDS` and assigned to a field in **milliseconds**, so a 60-second window expired after **60 milliseconds**. A sign-in attempt spends real time in scrypt, so consecutive attempts landed in different windows and the limiter never accumulated — it was silently inert even when configured.

The test that caught it asserts the property that matters: once the threshold is exceeded, the refusal **never reaches the account lookup**, so the limiter cannot confirm whether the email exists. The fix converts seconds to milliseconds at construction. **No other implementation file was changed to make a test pass.**

### 3.2 PBT — none at this step

U-3 owns exactly one property, **P-6** on C-1 Auth — `logout` applied twice equals once, category **Idempotence** (`testable-properties-register.md` §3.4). It is generated at **Step 17**, not here.

**C-2 and C-3 carry "No PBT properties identified" markers** and this step honours them: *"An ownership comparison is an example-based test, not a property"* and *"A constant set of three rows has no input space to generate over"* (Register §4). The two suites above are the example-based tests those markers call for, and the markers are carried forward unchanged (plan §7.2).

---

## 4. What this step decided, and what it refused to

### 4.1 No dependency was added

`api/package.json` is **byte-unchanged** and **D-CG-02 stands**. The plan's §6.1 — the user's approved position — is that U-3 adds nothing: Node's built-in `crypto` supplies the HS256 signature (`createHmac`) and the scrypt credential check; cookies are read from the request's `Cookie` header and written as a `Set-Cookie` response header, so no cookie middleware is installed; the OpenAPI document is hand-authored YAML, so no OpenAPI tooling is needed; and the rate limiter is an in-process counter, so no library and no store is needed.

### 4.2 No open parameter was invented

Every value is read from the environment, and the ones the unit cannot run without have **no default**:

| Variable | Required | Why |
|---|---|---|
| `AUTH_TOKEN_SECRET` | **yes** | A token signed with a known secret is a forgeable credential; a fallback would be a default credential (SECURITY-09) |
| `AUTH_TOKEN_LIFETIME_SECONDS` | **yes** | No approved source fixes a duration — only the equality between `Max-Age` and the token's expiry is fixed |
| `AUTH_TOKEN_ISSUER` | **yes** | Validated on every verification (SECURITY-08) |
| `AUTH_TOKEN_AUDIENCE` | **yes** | Validated on every verification (SECURITY-08) |
| `AUTH_COOKIE_NAME`, `AUTH_COOKIE_DOMAIN` | no | The identity triple is (name, domain, path); `Path` is fixed at `/api` |
| `AUTH_HASH_COST` | no | No approved source fixes a work factor; the default is Node's own documented scrypt parameter |
| `AUTH_RATE_LIMIT_THRESHOLD`, `AUTH_RATE_LIMIT_WINDOW_SECONDS` | no | **Both unset means the limiter is inert and SECURITY-11 stays recorded as unresolved.** Inventing a number would be inventing a security control's value |
| `WEB_ORIGIN` | **yes** | **Step 5** — no default, the application refuses to start without it. Discharges Open Item 31 item 4 |

**Not implemented, because no approved source says they apply:** a breached-password list, and MFA. `nfr-requirements.md` §5.1 records both as open.

### 4.3 One contract U-3 defines for a unit that does not yet exist

Because U-3 writes the password verifier and **the seed does not exist**, the stored hash format is fixed as a **self-describing string** — `scrypt$<N>$<r>$<p>$<saltHex>$<hashHex>` — so the cost parameters travel with the hash, the verifier never needs configuration to read a stored value, and the cost can be raised later without invalidating an existing row.

**The seed, whenever it is authored, must produce this format.** `api/src/auth/password.ts` exports `hash()` for exactly that purpose. This is a format contract between two units, not a business rule (plan §10).

### 4.4 What the services deliberately do not do

| Not done | Why |
|----------|-----|
| No token revocation, session table, denylist or refresh token | SRS §3.7 keeps the session/token table **not modelled**; the user's U-1 decision rules it out |
| No database read or write in `logout` | *"It writes nothing — no session row, no revocation row, no audit row"* (`services.md` §5.4) |
| No transaction in either service | `services.md` §4.1 records **Transaction: None** for both |
| No `is_active` check in `logout` | Logout is voluntary and unconditional; an inactive account's token stays effective until its expiry (D-P1-42) |
| No `is_active` filter in `resolveTeam` | D-P1-42 fixes that visibility is unchanged by deactivation |
| No create, update or delete on `LeaveTypesService` | No such endpoint exists; the absence of the methods is the enforcement (SR-11 · FR-09 · D-P1-06, D-P1-12) |
| No filter or reordering in `list` | The repository's rows are returned as they come; no business rule belongs here |
| No status code chosen anywhere | `business-rules.md` §4 — only the HTTP boundary and C-15 choose one |

---

## 5. The unit's own tests, counted

| Suite | Tests |
|---|---|
| `tests/auth/auth.service.spec.ts` | 25 |
| `tests/identity/identity.service.spec.ts` | 17 |
| `tests/leave-types/leave-types.service.spec.ts` | 11 |
| **Step 3 total** | **53** |

Steps 5, 6 and 17 add the controller, guard, cookie and PBT suites. **U-1's 99 assertions and U-2's 156 tests are unchanged.**
