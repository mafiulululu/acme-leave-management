# Business Rules — U-3 Access and Accounts

**Stage:** Construction — Functional Design
**Unit:** U-3 Access and Accounts
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-3-access-and-accounts-functional-design-plan.md`

> Every rule below is **read from an approved artefact**. Nothing here creates a requirement, an invariant or a field. The unit boundary conditions are `unit-of-work.md` §6.3.3, carried verbatim as executable checks.

---

## 1. The unit boundary conditions — as executable checks

`unit-of-work.md` §6.3.3 states sixteen. Each is restated here as a check that can be verified, with its trace.

| # | Boundary condition (approved) | The executable check | Traces to |
|---|-------------------------------|----------------------|-----------|
| 1 | The role is read **exclusively from the account record**; there is no role choice at sign-in and no endpoint that sets or changes a role | `SignInResult.user.role` equals `User.role`; no endpoint accepts a role parameter; no endpoint writes `User.role` | SR-15 · FR-07 · D-P1-18 · SECURITY-08 |
| 2 | Bad credentials answer **401**; an inactive account answers the **same 401**, so the endpoint does not confirm whether the account exists | A wrong password and an inactive account produce byte-identical status codes and an indistinguishable body | SRS §2.2 · D-P1-41 |
| 3 | An inactive account's block on **new** sign-ins is complete and unconditional — no credential pair signs in and no token is issued | For every credential pair, an account with `is_active = false` issues no token and sets no cookie | D-P1-41 |
| 4 | A token issued **before** deactivation stays effective until its normal expiry; deactivation is **not** a revocation switch | A token issued while active continues to authenticate after `is_active` becomes false, until its `exp` | D-P1-42 |
| 5 | The credential is set as an **HttpOnly** cookie with `Secure`, `SameSite=Strict`, `Path=/api` and a `Max-Age` equal to the token's expiry | Every attribute in the creation column of §2.1 is present, and `Max-Age` equals the token's expiry in seconds | `components.md` C-1 responsibility 4 · Q8's answer |
| 6 | Every route is checked on the server; each role is allowed only its own actions; **deny by default** | Every route carries a declared required role; a route with none is refused; the check runs on the server, never only in the browser | NFR-06 · SECURITY-06, SECURITY-08 |
| 7 | A record belonging to another user, or to another team, answers **404** — never 403 | The ownership guard and the service's `assertOwns` both raise `NotFoundError`; no path answers 403 for an ownership failure | NFR-13 · SR-14 · SECURITY-06 |
| 8 | The object-level check is applied at **two** layers — the guard at the route boundary and the service immediately before the write | Both the guard and `IdentityService.assertOwns` run on every route that reaches a specific record, and the service's check runs **before** the write | `components.md` C-2 · Q1's answer |
| 9 | The team view is **one level deep** — direct employees' requests and directly subordinate managers' own requests; the subtree does **not** propagate | `resolveTeam` issues one query on `manager_id` and no recursive traversal; a subordinate manager's own direct reports never appear in the result | `components.md` C-2 · Q2's answer · D-P1-20 |
| 10 | `manager_id` is **required** for `EMPLOYEE`, **optional** for `MANAGER`, and **null** for `HR_OFFICER`; a `MANAGER` with a null `manager_id` is the root | Every `EMPLOYEE` row has a non-null `manager_id`; every `HR_OFFICER` row has a null one; exactly one `MANAGER` row has a null one | SRS §3.1 · REL-1 · SR-17 |
| 11 | Exactly three leave types — Annual, Sick, Casual — fixed at runtime; no route creates, renames or modifies one | `GET /api/leave-types` returns exactly three entries; no endpoint writes a `LeaveType` row | SR-11 · FR-09 · D-P1-06, D-P1-12 |
| 12 | The leave type's English **and** Bangla names are returned | Every returned type carries both `nameEn` and `nameBn`, both non-empty | SRS §3.2 · NFR-14 |
| 13 | The endpoints that do not exist stay absent — account creation, role change, password reset, team assignment | No route exists for any of the four; a request to one answers 404 | SRS §2.6 · D-P1-19, D-P1-20 |
| 14 | Rate limiting is applied to the sign-in endpoint | Repeated sign-in attempts from one source are throttled. **The threshold and the refusal code are not fixed** — see §6 | SECURITY-11 |
| 15 | The CORS policy accepts only the web container's origin, and the cookie is never `SameSite=None` | The API's CORS configuration names exactly one origin; no configuration path sets `SameSite=None` | Q8's answer · `component-dependency.md` constraint 6 |
| 16 | **U-3 authors the initial shared OpenAPI document**; the other API units add or update their own endpoint contracts in it, and U-8 consumes it | The document exists, names all 17 endpoints, and is authored by U-3 | **D-UG-01** · NFR-01 · SRS §2.7, §7.1 |

---

## 2. The cookie rules

### 2.1 The clearing cookie must repeat the creation cookie's identity

| Attribute | At creation | At clearing | Why |
|-----------|-------------|-------------|-----|
| **Name** | `CookieName` | the **same** constant | A browser identifies a cookie by **(name, domain, path)** |
| **`Path`** | `/api` | the **same** constant | A mismatch creates a **second, distinct** cookie and the original survives |
| **`Domain`** | `CookieDomain` | the **same** constant | As above — the logout would silently fail to end the session |
| **`Max-Age`** | the token's lifetime | **`0`** | The unambiguous immediate-expiry form |
| **`Expires`** | the token's expiry | **a date in the past** | Belt-and-braces for a client that does not honour `Max-Age` |
| **Value** | the JWT | **empty string** | — |
| **`HttpOnly`** | `true` | `true` | `HttpOnly` restricts **script** from reading, not the server from clearing |
| **`Secure`** | `true` | `true` | — |
| **`SameSite`** | `Strict` | `Strict` | — |

Source: `component-methods.md` §2.1 · `component-dependency.md` constraint 11 · `unit-of-work.md` §6.3.3.

### 2.2 The cookie's `Max-Age` equals the token's expiry

The browser discards the cookie **exactly when the API would refuse the token** (`component-methods.md` §2.1, §2.2). **The duration itself is an open parameter** — see §6.

### 2.3 No CSRF token — deliberate

| Control | Statement |
|---------|-----------|
| `SameSite=Strict` | A cross-site request does not carry the cookie at all, so it is unauthenticated and answers **401** |
| A closed CORS policy | Only the web container's origin is accepted |
| **The consequence** | The API must **never** be configured with a permissive CORS origin and must **never** use `SameSite=None` |

Source: `components.md` §6.2 · Q8's answer · `component-dependency.md` constraint 6.

### 2.4 No revocation of any kind

| Not present | Why |
|-------------|-----|
| A session table | SRS §3.7 keeps it not modelled |
| A token denylist | The decision rules it out |
| A refresh-token mechanism | The decision adds no persistence |

**A JWT captured before the logout stays valid until its normal expiry.** D-P1-42 is unchanged: deactivation is not a revocation switch and neither is logout (`component-methods.md` §2.3 · `unit-of-work.md` §6.3.3).

---

## 3. The access rules

### 3.1 The guard order

| # | Step | Refusal |
|---|------|---------|
| 1 | Authenticate | **401** |
| 2 | Read the required role declared on the route | — |
| 3 | Compare the actor's role | **403** |
| 4 | Deny by default — no declared role means refused | **403** |

**The guard authenticates first, then checks the role.** The order is what makes 401 and 403 distinguishable.

### 3.2 Why another user's record answers 404, not 403

**So the system does not confirm that the record exists.** The guard's `resolveOwner` and the service's `assertOwns` raise the **same** `NotFoundError` for "does not exist" and for "may not see it" — the two are indistinguishable to the caller (NFR-13 · SR-14 · SRS §2.1 · `component-methods.md` §3).

### 3.3 The object-level check runs twice

| Layer | Method | When |
|-------|--------|------|
| The route boundary | `OwnershipGuard.resolveOwner` | Before the service is entered |
| The service | `IdentityService.assertOwns` | **Immediately before the write** |

**The service's check is the one that cannot be skipped** (Q1's answer · `component-methods.md` §3).

### 3.4 The team is one level deep

| Group | Definition | In the team view |
|-------|------------|------------------|
| `directReports` | Every user whose `manager_id` is this manager | **Yes** — their own requests |
| `subordinateManagers` | The subset of those whose role is `MANAGER` | **Yes** — their **own** requests only |
| A subordinate manager's own direct reports | Two levels down | **No** — the subtree does not propagate |

**The implementation is a single query on `manager_id`, not a recursive traversal** (Q2's answer · `component-methods.md` §3).

### 3.5 Deactivation changes no visibility

**D-P1-42 fixes that deactivation grants and removes no permission and leaves visibility unchanged.** An inactive user remains visible in the manager's pending list and in decider information. A token issued before deactivation stays effective until its normal expiry (`unit-of-work.md` §6.3.3 row 4 · SRS §3.1).

---

## 4. The status-code rules for this unit's three endpoints

| Condition | Code |
|-----------|------|
| No token, expired token, bad credentials, inactive account | **401** |
| A valid token but the wrong role for the route | **403** |
| The record belongs to another user or team — or does not exist | **404** |
| A malformed login body | **422**, naming the bad field |
| Successful sign-in | **200** |
| Successful logout | **204**, no body |
| Successful leave-type list | **200** |

**Only the HTTP boundary and C-15 choose a status code.** No guard, service or rule in this unit chooses one (`component-methods.md` conventions 2, 3).

---

## 5. The logout coverage gap — stated in full, not filled

**`POST /api/auth/logout` has no Gate F story, no acceptance criterion and no QA checkpoint.**

| | |
|---|---|
| **Gate F coverage** | **NONE** |
| **`qa-checkpoints.md` §5** | Records **sixteen of seventeen** endpoints covered; the seventeenth is this one |
| **Why the gap exists** | The endpoint was added at **Gate H** on 2026-12-15 by the user's **U-1 decision B**, **after Gate F had already closed**. Gate F could not cover an endpoint that did not yet exist. The user's decision was **Option 1 — count only, mark it untested** |
| **What this unit does** | **Documents the endpoint's approved contract** (§8 of the logic model) and **states the coverage as absent**. **It creates no story, no criterion and no checkpoint** |
| **Carried as** | **Open Item 25** in `aidlc-state.md` |

**Documenting a contract is not creating coverage.** A reader who would otherwise assume coverage sees the absence in the same place as the contract.

**The 261 numbered rows + QA-192a … QA-192e = 266 checkpoint rows are unchanged.** No checkpoint was added, removed or renumbered, and none was created for this endpoint.

---

## 6. What this document does not decide

| Not decided | Why |
|-------------|-----|
| **The token's lifetime** | No approved value. The design fixes only that the cookie's `Max-Age` equals the token's expiry |
| **The rate-limit threshold and its refusal code** | SECURITY-11 requires rate limiting; no approved source fixes the numbers |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| The CORS origin value | The **policy** is fixed; the literal origin is a deployment value |
| The file paths of C-1 and C-3 | `unit-of-work.md` §5.3 records that no approved document fixes them |
| Whether the Gate F endpoint-coverage tables in `stories.md` §10 and `qa-checkpoints.md` §5 are amended from sixteen to seventeen | `application-design.md` §8.3 reports them as affected and left unmodified — **the user's call** |
| **Coverage for `POST /api/auth/logout`** | Open Item 25. No story, criterion or checkpoint is created |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `business-rules.md` for U-3.**
