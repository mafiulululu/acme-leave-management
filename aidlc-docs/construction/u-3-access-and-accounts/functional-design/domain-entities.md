# Domain Entities — U-3 Access and Accounts

**Stage:** Construction — Functional Design
**Unit:** U-3 Access and Accounts
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-3-access-and-accounts-functional-design-plan.md`

> Every type below is **read from `component-methods.md` §1.1, §2, §3, §4** or from `srs.md` §2.2, §3.1, §3.2. Nothing is added. Where an approved source is silent, the silence is recorded rather than filled.

---

## 1. The shared value types this unit publishes

### 1.1 `Actor`

| | |
|---|---|
| **Shape** | `{ id: UserId, role: Role }` |
| **Source** | `component-methods.md` §1.1 |
| **`role`** | One of `EMPLOYEE`, `MANAGER`, `HR_OFFICER` — read from the account record only (D-P1-18) |
| **Convention** | Every method that touches a request or a balance receives the acting user **explicitly**. There is no ambient "current user" |

### 1.2 `Role`

| | |
|---|---|
| **Values** | `EMPLOYEE` · `MANAGER` · `HR_OFFICER` |
| **Source** | SRS §3.1 · D-P1-18 |
| **Constraint** | Read from the account record only. No route sets or changes it |

### 1.3 `OwnedResource`

| | |
|---|---|
| **Shape** | `{ ownerId: UserId }` — the resource's owner, as the guard resolves it |
| **Source** | `component-methods.md` §3 |
| **Used by** | `OwnershipGuard.resolveOwner(request): Promise<OwnedResource>` and `IdentityService.assertOwns(actor, resource)` |
| **The rule** | The guard raises `NotFoundError` when the record does not exist **or** the actor may not see it — **the two are indistinguishable to the caller** |

### 1.4 `TeamMembership`

| | |
|---|---|
| **Shape** | `{ directReports: UserId[], subordinateManagers: UserId[] }` |
| **Source** | `component-methods.md` §3 |
| **`directReports`** | Every user whose `manager_id` is the acting manager |
| **`subordinateManagers`** | The subset of those whose role is `MANAGER` |
| **What the team view shows** | The **own** requests of both groups — and **nothing** from a subordinate manager's own team |
| **The implementation** | A single query on `manager_id`, not a recursive traversal (Q2's answer) |

### 1.5 `UserId`

| | |
|---|---|
| **Shape** | `uuid` |
| **Source** | `application-design.md` §4.1 |

---

## 2. The sign-in types

### 2.1 `SignInCredentials`

```
{ email: string, password: string }
```

| Field | Rule |
|-------|------|
| `email` | The sign-in identifier; `User.email` is unique and not null |
| `password` | Verified against `User.password_hash`. **Never stored in plain text** |

**Source:** `component-methods.md` §2.2 · SRS §2.2.

### 2.2 `SignInResult`

```
{
  token: string,
  expiresAt: Instant,
  user: { id: UserId, fullName: string, role: Role }
}
```

| Field | Rule |
|-------|------|
| `token` | The JWT. **The API sets it as an HttpOnly cookie before returning** — the web part never reads it |
| `expiresAt` | The token's expiry instant. The cookie's `Max-Age` **equals** this |
| `user.id` | The account's `uuid` |
| `user.fullName` | Bangla and English; renders correctly in both scripts (NFR-14) |
| `user.role` | **Read from the account record.** There is no role parameter (D-P1-18) |

**Source:** `component-methods.md` §2.2 · SRS §2.2 · D-P1-18.

### 2.3 The response shape the API returns

`POST /api/auth/login` answers **200** with the authenticated user's identity and role. The cookie is set in the same response (`Set-Cookie`).

### 2.4 The refusals

| Condition | Code | Note |
|-----------|------|------|
| The credential does not match | **401** | `UnauthenticatedError` |
| The account is inactive | **401** | **The same code** — the endpoint does not confirm whether the account exists (D-P1-41) |
| The input is malformed | **422** | `ValidationError`, naming the bad field |

**No token is issued on either 401.**

---

## 3. The logout types

### 3.1 The request

**No body and no parameters.** `AuthService.logout()` takes nothing (`component-methods.md` §2.3 · SRS §2.2).

### 3.2 The response

**204 No Content. No body.** The clearing cookie is set in the response header.

### 3.3 The single header it produces

```
Set-Cookie: <CookieName>=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT;
            Path=/api; HttpOnly; Secure; SameSite=Strict
```

### 3.4 The refusal

| Condition | Code |
|-----------|------|
| No valid credential presented | **401** — raised by the route's guard, so the method is never reached |

---

## 4. The cookie constant set

**One definition, used by both operations** — so the cookie set at sign-in and the cookie cleared at logout are guaranteed to match (`component-methods.md` §2.1).

```
CookieName   = the access-token cookie's name      (a single constant)
CookiePath   = "/api"
CookieDomain = as configured for the deployment
```

| Attribute | At creation | At clearing |
|-----------|-------------|-------------|
| **Name** | `CookieName` | `CookieName` — the same constant |
| **`Path`** | `/api` | `/api` — the same constant |
| **`Domain`** | `CookieDomain` | `CookieDomain` — the same constant |
| **`Max-Age`** | the token's remaining lifetime in seconds | **`0`** |
| **`Expires`** | the token's expiry instant | **a date in the past** |
| **Value** | the JWT | **empty string** |
| **`HttpOnly`** | `true` | `true` |
| **`Secure`** | `true` | `true` |
| **`SameSite`** | `Strict` | `Strict` |

**The identity triple is (name, domain, path).** A mismatch creates a **second, distinct** cookie and the original survives — the browser would then send **both** on every request, and the logout would silently fail.

**The token's lifetime is an open parameter.** No approved source fixes the duration; only the equality between `Max-Age` and the token's expiry is fixed.

---

## 5. `LeaveType`

### 5.1 The wire shape

```
{ id: LeaveTypeId, code: string, nameEn: string, nameBn: string }
```

| Field | Source | Rule |
|-------|--------|------|
| `id` | SRS §3.2 | `uuid` |
| `code` | SRS §3.2 | Unique, not null. **The literal code strings are a seed value with no approved value** |
| `nameEn` | SRS §3.2 | Not null — e.g. *Annual Leave* |
| `nameBn` | SRS §3.2 | Not null — the Bangla name (NFR-14) |

**Exactly three entries** — Annual, Sick, Casual. **No create, update or delete method exists**, because no such endpoint exists (SR-11 · FR-09 · D-P1-06, D-P1-12 · `component-methods.md` §4).

### 5.2 The endpoint

| Method | Path | Access | Success | Errors |
|--------|------|--------|---------|--------|
| `GET` | `/api/leave-types` | **Authenticated, any role** | **200** | **401** |

**QA-003 proves only the 401 for no valid token** — there is no role restriction on this route (`unit-of-work-story-map.md` §2 E-01-S1 · SRS §2.3).

---

## 6. The guard inputs

### 6.1 The route's declared role

| | |
|---|---|
| **Shape** | Route metadata carrying the required role — or none |
| **Rule** | The required role is declared **on the route**, so the check sits in one place per route group |
| **Deny by default** | A route with **no** declared role is refused |

### 6.2 The guard outputs

| Guard | Output | Raises |
|-------|--------|--------|
| `RoleGuard.canActivate(context)` | `true` | `UnauthenticatedError` (401), `ForbiddenRoleError` (403) |
| `OwnershipGuard.resolveOwner(request)` | `Promise<OwnedResource>` | `NotFoundError` (404) — the record does not exist **or** the actor may not see it |

### 6.3 The service-layer check

| | |
|---|---|
| `IdentityService.assertOwns(actor: Actor, resource: OwnedResource): void` | Nothing, or it raises `NotFoundError` |
| `IdentityService.resolveTeam(actor: Actor): Promise<TeamMembership>` | The membership, or it raises `ForbiddenRoleError` |

---

## 7. The error payload this unit's endpoints answer

```
{ code: string, message: string, field?: string }
```

| Element | Rule |
|---------|------|
| `code` | The **reason code**, never a status code |
| `message` | Plain words, no internal detail |
| `field` | Present **only** where there is an offending input — the 422 cases |

**Source:** `component-methods.md` §1.1, §1.2, §16 · SRS §2.1 · NFR-07.

---

## 8. The three endpoints this unit contributes to the OpenAPI document

**D-UG-01: U-3 authors and publishes the initial shared OpenAPI document.** U-4, U-5, U-6 and U-7 add or update their own endpoint contracts in it; U-8 consumes it.

| Method | Path | Access | Success | Errors |
|--------|------|--------|---------|--------|
| `POST` | `/api/auth/login` | Public | **200** — access token + the authenticated user's identity and role | **401** bad credentials; **401** inactive account; **422** malformed body |
| `POST` | `/api/auth/logout` | Authenticated | **204** — the cookie is cleared | **401** no valid credential |
| `GET` | `/api/leave-types` | Authenticated | **200** — the three fixed types | **401** |

**The document is a document artefact — not a component, not a service, not a transaction.** Its file path is not fixed by any approved decision (NFR-01 · `unit-of-work.md` §5.6).

---

## 9. What this document does not decide

| Not decided | Why |
|-------------|-----|
| **The token's lifetime** | No approved value. Only the equality between `Max-Age` and the token's expiry is fixed |
| **The rate-limit threshold and its refusal code** | SECURITY-11 requires rate limiting; no approved source fixes the numbers |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| The literal `code` strings of the three leave types | SRS §3.2 fixes `code` as unique and not null and names the three types; the literal strings are seed values with no approved value |
| The CORS origin value | The **policy** is fixed; the literal origin is a deployment value |
| The file paths of C-1 and C-3 | `unit-of-work.md` §5.3 records that no approved document fixes them. The two guard files **are** fixed |
| **Coverage for `POST /api/auth/logout`** | Open Item 25. No story, criterion or checkpoint is created |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `domain-entities.md` for U-3.**
