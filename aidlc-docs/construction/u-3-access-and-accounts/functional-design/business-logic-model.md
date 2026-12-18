# Business Logic Model — U-3 Access and Accounts

**Stage:** Construction — Functional Design
**Unit:** U-3 Access and Accounts
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-3-access-and-accounts-functional-design-plan.md`
**Owns:** **C-1** Auth · **C-2** Identity & Access · **C-3** Leave Types · **S-1** `AuthService` · **S-2** `LeaveTypesService`
**Owns the document:** the initial shared OpenAPI document — **D-UG-01**
**Owns the files:** `common/guards/ownership.guard.ts`, `common/guards/role.guard.ts`
**Transactions:** *(none)* · **Depends on:** U-1, U-2
**Carries:** **Open Item 25** — the logout coverage gap, stated and **not filled**

> This document writes **design**, never **new rules**. Every rule is read from an approved artefact and cited. Where an approved source is silent, the silence is recorded rather than filled.

---

## 1. What this unit is

U-3 is the access boundary: **who is calling, may they see this thing, and what are the three fixed leave types.**

| Component / service | What it does |
|---------------------|--------------|
| **C-1** Auth | Signs in, issues the credential, clears it |
| **C-2** Identity & Access | The role guard, the ownership guard, the team resolution and the service-layer ownership check |
| **C-3** Leave Types | Lists the three fixed types |
| **S-1** `AuthService` | `signIn`, `logout` |
| **S-2** `LeaveTypesService` | `list` |

**Three endpoints:** `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/leave-types`.

---

## 2. `AuthService.signIn(credentials): Promise<SignInResult>`

### 2.1 The order, and which check wins

| # | Step | Refusal |
|---|------|---------|
| 1 | Read the account by email — `UserRepository.findByEmail` | — |
| 2 | Verify the credential against `password_hash` | **401** |
| 3 | Check `is_active` | **401** — the **same** code |
| 4 | Issue the token and set the cookie | — |

**Steps 2 and 3 both answer the same 401, so the endpoint does not confirm whether the account exists** (SRS §2.2 · D-P1-41 · `unit-of-work.md` §6.3.3 rows 2–3).

**No token is issued on either refusal.** An inactive account's block on new sign-ins is complete and unconditional — no credential pair signs in and no token is issued (D-P1-41 · `unit-of-work.md` §6.3.3 row 3).

**The order matters for the refusal's indistinguishability.** Because step 2 and step 3 answer identically, a caller cannot tell from the status code whether the email exists, whether the password was wrong, or whether the account is inactive.

### 2.2 The response

```
SignInResult: {
  token: string,
  expiresAt: Instant,
  user: { id: UserId, fullName: string, role: Role }
}
```

**The API sets the token as an HttpOnly cookie before returning.** The attributes are exactly those in §4.1's creation column — `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api`, and `Max-Age` equal to the token's own expiry, so the browser discards the cookie exactly when the API would refuse the token (`component-methods.md` §2.1, §2.2).

**The role is read, not requested.** `user.role` comes from the account record. **There is no role parameter** (D-P1-18 · SR-15 · FR-07).

### 2.3 The token's lifetime — an open parameter

**No approved source fixes the duration.** The design records only the **equality**: the cookie's `Max-Age` **equals the token's own expiry**. The duration itself is an open parameter — see §9.

---

## 3. `AuthService.logout(): Promise<void>`

### 3.1 The operation, in order

| # | Step |
|---|------|
| 1 | The route's guard authenticates the request — a missing, malformed or expired credential answers **401** and the method is never reached |
| 2 | The method emits the **clearing cookie** — the same name, `Domain` and `Path` as the live cookie, with `Max-Age=0`, a past `Expires`, and an empty value |
| 3 | The controller answers **204** |

### 3.2 What it does not do

| Not done | Why |
|----------|-----|
| **No token revocation** | The decision rules it out. The token remains valid until its normal expiry |
| **No session table, denylist or refresh token** | SRS §3.7 keeps *"a session or token table"* not modelled, and the decision adds no persistence |
| **No database read or write** | The operation persists nothing. It reads nothing beyond the guard's credential check |
| **No transaction** | `services.md` §5.4 records it explicitly as **not** a transaction — there is no state to make atomic |
| **No `is_active` check** | Logout is voluntary and unconditional. An inactive account's token stays effective until its expiry (D-P1-42), so refusing to let it log out would add nothing |

### 3.3 Idempotent

**A valid credential always yields 204.** Clearing a cookie that is already absent is not an error — the browser simply has nothing to delete and the response is the same (`component-methods.md` §2.3 · SRS §2.2).

### 3.4 The endpoint has no Gate F coverage

**`POST /api/auth/logout` has no story, no acceptance criterion and no QA checkpoint.** `qa-checkpoints.md` §5 records **sixteen of seventeen** endpoints covered; the seventeenth is this one. The gap is stated here and **not filled** — carried as **Open Item 25**. See §8.

---

## 4. The cookie contract

### 4.1 One definition, used by both operations

```
CookieName   = the access-token cookie's name      (a single constant)
CookiePath   = "/api"
CookieDomain = as configured for the deployment
```

| Attribute | Value at creation | Value at clearing |
|-----------|-------------------|-------------------|
| **Name** | `CookieName` | **`CookieName`** — the same constant |
| **`Path`** | `/api` | **`/api`** — the same constant |
| **`Domain`** | `CookieDomain` | **`CookieDomain`** — the same constant |
| **`Max-Age`** | the token's remaining lifetime in seconds | **`0`** |
| **`Expires`** | the token's expiry instant | **a date in the past** |
| **Value** | the JWT | **empty string** |
| **`HttpOnly`** | `true` | `true` |
| **`Secure`** | `true` | `true` |
| **`SameSite`** | `Strict` | `Strict` |

### 4.2 Why every one of these must match

A browser identifies a cookie by the triple **(name, domain, path)**. A `Set-Cookie` whose name, domain or path differs does not *replace* the stored cookie — it creates a **second, distinct** cookie, and the original survives. The browser would then send **both** on every request, and the logout would silently fail to end the session (`component-methods.md` §2.1 · `component-dependency.md` constraint 11).

**`HttpOnly` does not prevent the clearing.** `HttpOnly` restricts **script** from reading the cookie. It does not restrict the **server** from instructing the browser to delete it. The `Set-Cookie` response header is processed by the browser's cookie store regardless of `HttpOnly`.

**Why `Max-Age=0` and a past `Expires`, both.** `Max-Age=0` is the unambiguous, immediate-expiry form; the past `Expires` date is the belt-and-braces form for any client that does not honour `Max-Age`.

### 4.3 The header it produces

```
Set-Cookie: <CookieName>=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT;
            Path=/api; HttpOnly; Secure; SameSite=Strict
```

### 4.4 Consistency with the JWT design

The token's `exp` claim remains the credential's authoritative bound. Logout only ever shortens the *browser's* hold on the credential; it can never extend it. The cookie's `Max-Age` was the token's expiry at creation, so the clearing cookie's zero `Max-Age` ends the browser's copy **no later than** the token would have expired in any case.

### 4.5 No CSRF token — deliberate

`components.md` §6.2 records the absence of a CSRF token as deliberate. The controls are `SameSite=Strict` — a cross-site request does not carry the cookie at all, so it is unauthenticated and answers 401 — plus a **closed** CORS policy accepting only the web container's origin.

**The consequence is a configuration constraint:** the API must never be configured with a permissive CORS origin and must never use `SameSite=None` (`component-dependency.md` constraint 6).

---

## 5. C-2 — Identity & Access

### 5.1 `RoleGuard.canActivate(context): boolean`

| | |
|---|---|
| **Input** | `context` — the execution context, carrying the route metadata and the request |
| **Output** | `true`, or it raises `UnauthenticatedError` / `ForbiddenRoleError` |

**The algorithm.**

| # | Step | Refusal |
|---|------|---------|
| 1 | Authenticate — is there a valid, unexpired credential? | **401** |
| 2 | Read the required role **declared on the route** | — |
| 3 | Compare the actor's role with the required role | **403** |
| 4 | **Deny by default** — a route with no declared role is refused | **403** |

**The route's required role is declared on the route**, so the check sits in one place per route group rather than scattered into the services (NFR-06 · SECURITY-06, SECURITY-08 · `component-methods.md` §3 · `unit-of-work.md` §6.3.3 row 6).

**The guard authenticates first, then checks the role.** The order is what makes 401 and 403 distinguishable — a caller with no credential never learns that a role would have been wrong.

### 5.2 `OwnershipGuard.resolveOwner(request): Promise<OwnedResource>`

| | |
|---|---|
| **Input** | `request` — the execution context |
| **Output** | The resolved resource, or it raises `NotFoundError` |
| **Raises** | `NotFoundError` — the record does not exist **or** the actor may not see it |

**The two are indistinguishable to the caller.** This is the reason a record belonging to another user answers **404** and not 403 — the system does not confirm that the record exists (NFR-13 · SR-14 · SECURITY-06 · SRS §2.1).

### 5.3 `IdentityService.resolveTeam(actor): Promise<TeamMembership>`

| | |
|---|---|
| **Input** | `actor: Actor` — the acting manager |
| **Output** | `TeamMembership: { directReports: UserId[], subordinateManagers: UserId[] }` |
| **Raises** | `ForbiddenRoleError` — the actor is not a `MANAGER` |

**The algorithm.**

| # | Step |
|---|------|
| 1 | `UserRepository.findDirectReports(actor.id)` — every user whose `manager_id` is this manager |
| 2 | `UserRepository.findSubordinateManagers(actor.id)` — the subset of those whose role is `MANAGER` |
| 3 | Return both lists |

**The team is one level deep.** `directReports` is every user whose `manager_id` is this manager. `subordinateManagers` is the subset of those whose role is `MANAGER`. The requests in the team view are the **own** requests of the direct reports and of the directly subordinate managers. **The subordinate managers' own teams are not traversed** — the subtree does not propagate. The implementation is therefore **a single query on `manager_id`, not a recursive traversal** (Q2's answer · `component-methods.md` §3 · `components.md` C-2 · `unit-of-work.md` §6.3.3 row 9).

**It does not filter on `is_active`.** D-P1-42 fixes that visibility is **unchanged** by deactivation — an inactive user remains visible in the manager's pending list and in decider information (`unit-of-work.md` §6.3.3 row 4).

### 5.4 `IdentityService.assertOwns(actor, resource): void`

| | |
|---|---|
| **Input** | `actor: Actor`, `resource: OwnedResource` |
| **Output** | Nothing, or it raises `NotFoundError` |

**This is the user's Q1 answer — "Both".** The guard answers 404 at the route boundary; this method re-checks inside the service, **immediately before the write**. The guard's job is to keep a caller who guesses an id away from the business rules; this method's job is to make the write itself safe. The two are the same concept at two moments, and **the service's check is the one that cannot be skipped** (`component-methods.md` §3 · `unit-of-work.md` §6.3.3 row 8).

---

## 6. C-3 — Leave Types

### 6.1 `LeaveTypesService.list(actor): Promise<LeaveType[]>`

| | |
|---|---|
| **Input** | `actor: Actor` |
| **Output** | `LeaveType[]` — `{ id, code, nameEn, nameBn }` — **exactly three entries** |
| **Endpoint** | `GET /api/leave-types` |
| **Access** | **Authenticated, any role.** QA-003 proves only the **401** for no valid token |

**There is no create, update or delete method**, because there is no such endpoint. The three types are fixed at runtime — Annual, Sick, Casual (SR-11 · FR-09 · D-P1-06, D-P1-12 · `component-methods.md` §4).

**Both names are returned** — English and Bangla (SRS §3.2 · NFR-14 · `unit-of-work.md` §6.3.3 row 12).

---

## 7. The initial shared OpenAPI document — D-UG-01

### 7.1 What U-3 owns

**U-3 authors and publishes the initial shared OpenAPI document.** It contains the **17** endpoints' paths, methods, access rules and status codes, and the payload schemas this unit and its dependents define.

**U-4, U-5, U-6 and U-7 add or update their own endpoint contracts in it. U-8 consumes it.**

**The document is a document artefact — not a component, not a service, not a transaction** (D-UG-01 · NFR-01 · SRS §2.7 · `unit-of-work.md` §3.3, §6.3.3 row 16 · `unit-of-work-dependency.md` §3.3).

### 7.2 The three endpoints U-3 contributes

| Method | Path | Access | Success | Errors |
|--------|------|--------|---------|--------|
| `POST` | `/api/auth/login` | Public | **200** — access token + the authenticated user's identity and role | **401** bad credentials; **401** inactive account; **422** malformed body |
| `POST` | `/api/auth/logout` | Authenticated | **204** — the cookie is cleared | **401** no valid credential |
| `GET` | `/api/leave-types` | Authenticated | **200** — the three fixed types | **401** |

### 7.3 The file path — not fixed

NFR-01 fixes only that the document is **committed**, named `openapi` / `swagger` / `api-docs` (`.yaml`, `.yml` or `.json`), **at most four folders deep**, and matches every endpoint. **No approved decision fixes its file path and none is invented** (NFR-01 · `unit-of-work.md` §5.6).

---

## 8. The logout coverage gap — stated, not filled

`POST /api/auth/logout` has **no Gate F story, no acceptance criterion and no QA checkpoint**.

| Aspect | The approved contract |
|--------|------------------------|
| **Method and path** | `POST /api/auth/logout` |
| **Component and service** | **C-1 Auth**, served by **S-1 `AuthService.logout`** — `components.md` §5 endpoint map row 2 |
| **Access** | **Authenticated** — like every other route (NFR-06, deny by default) |
| **Success** | **204** — the access-token cookie is cleared from the browser |
| **Errors** | **401** when no valid credential is presented |
| **Body** | None. The request takes no body and the response has none |
| **Server state** | **None.** It writes nothing, reads nothing beyond the credential check, and opens no transaction |
| **Idempotent** | Yes — clearing a cookie that is already absent is not an error |
| **Revocation** | **None.** No session table, no token denylist, no refresh-token mechanism. A JWT captured before the logout stays valid until its normal expiry — SRS §3.7 keeps the session/token table **not modelled** |
| **Cookie clearing** | Must match creation in **name**, **`Path`** (`/api`) and **`Domain`**, with `Max-Age=0`, a past `Expires`, an empty value, and `HttpOnly`, `Secure`, `SameSite=Strict` preserved |
| **D-P1-42** | **Unchanged.** Deactivation is not a revocation switch and neither is logout |
| **Gate F coverage** | **NONE.** `qa-checkpoints.md` §5 records **sixteen of seventeen** endpoints covered; the seventeenth is this one |

**Why the gap exists.** The endpoint was added at **Gate H** on 2026-12-15 by the user's **U-1 decision B**, **after Gate F had already closed**. Gate F could not cover an endpoint that did not yet exist. The user's decision was **Option 1 — count only, mark it untested**.

**Documenting a contract is not creating coverage.** No criterion and no checkpoint accompanies it. **This unit does not fill the gap** — carried as **Open Item 25**.

---

## 9. What this model does not decide

| Not decided | Why |
|-------------|-----|
| **The token's lifetime** | No approved value. The design fixes only that the cookie's `Max-Age` equals the token's expiry |
| **The rate-limit threshold and its refusal code** | SECURITY-11 requires rate limiting on the sign-in endpoint; no approved source fixes the limit or the code |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| The CORS origin value | The **policy** is fixed — only the web container's origin, never `SameSite=None` — but the literal origin is a deployment value |
| The file paths of C-1 and C-3 | `unit-of-work.md` §5.3 records that no approved document fixes them. The two guard files **are** fixed |
| Whether the Gate F endpoint-coverage tables in `stories.md` §10 and `qa-checkpoints.md` §5 are amended from sixteen to seventeen | `application-design.md` §8.3 reports them as affected and left unmodified — **the user's call** |
| **Coverage for `POST /api/auth/logout`** | Open Item 25. No story, criterion or checkpoint is created |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `business-logic-model.md` for U-3.**
