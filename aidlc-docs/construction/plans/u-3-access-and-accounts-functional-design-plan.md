# Functional Design Plan — U-3 Access and Accounts

**Stage:** Construction — Functional Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/functional-design.md`
**Authorized by:** the user's Construction authorization of 2026-12-15 — all nine units, one continuous execution.
**Unit slug:** `u-3-access-and-accounts` — a directory-placement choice only.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The access boundary: who is calling, may they see this thing, and what are the three fixed leave types |
| **Owns** | **C-1** Auth · **C-2** Identity & Access · **C-3** Leave Types · **S-1** `AuthService` · **S-2** `LeaveTypesService` |
| **Owns the document** | **The initial shared OpenAPI document — D-UG-01.** U-3 authors and publishes it; U-4, U-5, U-6 and U-7 add or update their own endpoint contracts; U-8 consumes it |
| **Owns the files** | `common/guards/ownership.guard.ts`, `common/guards/role.guard.ts` — both named by `components.md` C-2 |
| **Transactions** | *(none)* — `services.md` §5.4 records logout explicitly as not a transaction |
| **Depends on** | U-1, U-2 |
| **Gate F baseline** | 4 stories · 19 acceptance criteria · 19 numbered checkpoints **plus the 5 §6 inactive-account rows QA-192a…QA-192e = 24 checkpoint rows** |
| **Unit boundary conditions** | 16 — `unit-of-work.md` §6.3.3 |
| **Carries** | **Open Item 25** — the logout coverage gap, stated and **not filled** |

**Step 1 sources read.** `unit-of-work.md` §3.3, §4.2, §5.3, §6.3.3 · `unit-of-work-story-map.md` §1.3, §1.4, §2 U-3, §5 · `srs.md` §2.1, §2.2, §2.6, §3.1, §3.2, §5 · `components.md` C-1, C-2, C-3, §5, §6 · `component-methods.md` §1.2, §1.3, §2, §3, §4 · `services.md` §4.1, §4.2, §5.4, §6.4 · `component-dependency.md` §6.3, §7.1, §7.2, §11 constraints 6, 11, 12 · `application-design.md` §6.8, §7.8.

---

## 2. Steps

- [x] **Step 1** — Analyze unit context
- [x] **Step 2** — Create this plan
- [x] **Step 3** — Generate context-appropriate questions (§3)
- [x] **Step 4** — Store this plan
- [x] **Step 5** — Collect and analyze answers (§3)
- [x] **Step 6** — Generate the functional design artefacts (§4)
- [ ] **Steps 7–9** — held at the nine-unit boundary

---

## 3. Questions and answers

| # | Category | Question | [Answer]: | Source |
|---|----------|----------|-----------|--------|
| 1 | Business Logic Modeling | In what order does `signIn` check, and which check wins? | 1) read the account by email · 2) verify the credential · 3) check `is_active` · 4) issue the token and set the cookie. Steps 2 and 3 **both** answer the **same 401**, so the endpoint does not confirm whether the account exists. No token is issued on either refusal | SRS §2.2 · D-P1-41 · `component-methods.md` §2.2 · `unit-of-work.md` §6.3.3 rows 2–3 |
| 2 | Business Logic Modeling | What does `logout` do, in order? | 1) the route's guard authenticates — a missing, malformed or expired credential answers **401** and the method is never reached · 2) the method emits the **clearing cookie** · 3) the controller answers **204**. **No repository call, no domain rule, no transaction, no `is_active` check** | `component-methods.md` §2.3 · `services.md` §4.1, §5.4, §6.4 |
| 3 | Domain Model | What is the shape of the sign-in response? | `{ token, expiresAt, user: { id, fullName, role } }`. The API sets the token as an HttpOnly cookie **before** returning. The `role` comes from the account record; there is **no role parameter** | `component-methods.md` §2.2 · SRS §2.2 · D-P1-18 |
| 4 | Domain Model | What is the shape of the logout response? | **204 No Content**, no body. The request takes no body and no parameters | SRS §2.2 · `unit-of-work.md` §6.3.3 |
| 5 | Business Rules | What is the token's lifetime? | **Not fixed by any approved source.** The design records only that the cookie's `Max-Age` **equals the token's own expiry**, so the browser discards the cookie exactly when the API would refuse the token. The duration itself is an **open parameter** — see §5 | `component-methods.md` §2.1, §2.2 · `components.md` C-1 responsibility 4 |
| 6 | Business Rules | What exactly must the clearing cookie repeat? | The **name**, **`Path`** (`/api`) and **`Domain`** — the same three constants as creation — with `Max-Age=0`, an `Expires` date in the past, an **empty value**, and `HttpOnly`, `Secure`, `SameSite=Strict` preserved. A `Path` or `Domain` mismatch creates a **second** cookie and the logout silently fails | `component-methods.md` §2.1 · `component-dependency.md` §11 constraint 11 · `unit-of-work.md` §6.3.3 |
| 7 | Business Rules | Is logout idempotent? | **Yes.** A valid credential always yields **204**; clearing a cookie that is already absent is not an error | SRS §2.2 · `component-methods.md` §2.3 |
| 8 | Business Rules | What does the role guard check, and where is the required role declared? | The route's required role is declared **on the route**, so the check sits in one place per route group. The guard authenticates first (**401**), then checks the role (**403**). **Deny by default** — a route with no declared role is refused | NFR-06 · SECURITY-06, SECURITY-08 · `component-methods.md` §3 · `unit-of-work.md` §6.3.3 row 6 |
| 9 | Business Rules | Why does another user's record answer **404** and not 403? | So the system does not confirm that the record exists. The guard's `resolveOwner` and the service's `assertOwns` raise the **same** `NotFoundError` for "does not exist" and for "may not see it" — the two are indistinguishable to the caller | NFR-13 · SR-14 · SRS §2.1 · `component-methods.md` §3 |
| 10 | Business Rules | What is the team, exactly? | `directReports` = every user whose `manager_id` is this manager. `subordinateManagers` = the subset of those whose role is `MANAGER`. The team view shows the **own** requests of both groups. **The subordinate managers' own teams are not traversed** — one query on `manager_id`, not a recursive traversal | Q2 answer · `component-methods.md` §3 · `components.md` C-2 · `unit-of-work.md` §6.3.3 row 9 |
| 11 | Business Rules | Does the team membership filter on `is_active`? | **No.** D-P1-42 fixes that visibility is **unchanged** by deactivation — an inactive user remains visible in the manager's pending list and in decider information | D-P1-42 · SRS §3.1 · `unit-of-work.md` §6.3.3 row 4 |
| 12 | Business Rules | Does `GET /api/leave-types` require a role? | **Authenticated, any role.** SRS §2.3 lists the access as "Authenticated"; QA-003 proves only the **401** for no valid token | SRS §2.3 · `unit-of-work-story-map.md` §2 E-01-S1 |
| 13 | Data Flow | What does the initial shared OpenAPI document contain? | The **17** endpoints' paths, methods, access rules and status codes, and the payload schemas this unit and its dependents define. **U-3 authors and publishes it; U-4, U-5, U-6 and U-7 add or update their own endpoint contracts; U-8 consumes it.** The document is a **document artefact**, not a component, service or transaction | **D-UG-01** · NFR-01 · SRS §2.7 · `unit-of-work.md` §3.3, §6.3.3 row 16 · `unit-of-work-dependency.md` §3.3 |
| 14 | Data Flow | Where does the OpenAPI file live? | **Not fixed.** NFR-01 fixes only that it is committed, named `openapi` / `swagger` / `api-docs` (`.yaml`, `.yml` or `.json`), **at most four folders deep**, and matches every endpoint. **No approved decision fixes its file path and none is invented** | NFR-01 · `unit-of-work.md` §5.6 |
| 15 | Integration Points | Is there a CSRF token? | **No** — `components.md` §6.2 records its absence as deliberate. `SameSite=Strict` on the cookie is the mitigation the approved design carries | `components.md` §6.2 · Q8 answer |
| 16 | Error Handling | What does rate limiting on sign-in answer? | **Not fixed.** SECURITY-11 requires rate limiting on the sign-in endpoint; no approved source fixes the limit or the code. The design records the **requirement** and leaves the threshold and the refusal code as an **open parameter** — see §5 | SECURITY-11 · SRS §2.1 · `unit-of-work.md` §6.3.3 row 14 |
| 17 | Error Handling | What does a malformed login body answer? | **422** naming the bad field — `ValidationError`, raised by the validation pipe and mapped by C-15 | SRS §2.2 · NFR-07 · `unit-of-work-story-map.md` §2 E-06-S1 AC-3 |
| 18 | Business Scenarios | What happens to a token issued before deactivation? | It **stays effective until its normal expiry**. Deactivation is not a revocation switch, and neither is logout. An inactive user keeps read access and leave actions their role already permitted, and visibility is unchanged | D-P1-42 · SRS §3.1 · `unit-of-work.md` §6.3.3 row 4 |
| 19 | Business Scenarios | Does the logout endpoint have Gate F coverage? | **No.** No story, no acceptance criterion, no QA checkpoint. The gap is **stated here and not filled** — carried as **Open Item 25** | `unit-of-work-story-map.md` §5 · `unit-of-work.md` §6.3.3 · `aidlc-state.md` Open Item 25 |
| 20 | Frontend Components | Does this unit have UI? | **No.** C-1, C-2 and C-3 are `api/` components; the sign-in **screen** is W-1 in U-8. No `frontend-components.md` is produced | `unit-of-work.md` §3.3, §3.8 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `business-logic-model.md` | `signIn`, `logout`, `canActivate`, `resolveOwner`, `resolveTeam`, `assertOwns` and `list` in full, plus the cookie contract and the initial OpenAPI document's authoring obligation |
| `business-rules.md` | The 16 unit boundary conditions of §6.3.3 as executable checks, plus the logout coverage gap stated in full |
| `domain-entities.md` | `Actor`, `SignInCredentials`, `SignInResult`, `TeamMembership`, `OwnedResource`, `LeaveType`, the cookie constant set, and the guard inputs |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **The token's lifetime** | No approved value. The design fixes only that the cookie's `Max-Age` equals the token's expiry |
| **The rate-limit threshold and its refusal code** | SECURITY-11 requires rate limiting; no approved source fixes the numbers |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| The CORS origin value | The **policy** is fixed — only the web container's origin, never `SameSite=None` — but the literal origin is a deployment value |
| The file paths of C-1 and C-3 | `unit-of-work.md` §5.3 records that no approved document fixes them |
| Whether the Gate F endpoint-coverage tables in `stories.md` §10 and `qa-checkpoints.md` §5 are amended from sixteen to seventeen | `application-design.md` §8.3 reports them as affected and left unmodified — **the user's call** |
| **Coverage for `POST /api/auth/logout`** | Open Item 25. No story, criterion or checkpoint is created |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |
