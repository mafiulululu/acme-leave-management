# NFR Requirements Plan — U-3 Access and Accounts

**Stage:** Construction — NFR Requirements
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-requirements.md`
**Authorized by:** the user's NFR Requirements authorization of 2026-12-15 — all nine units, one continuous execution.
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
| **The NFR weight this unit carries** | **Authentication and authorisation.** It is where SECURITY-06, SECURITY-08, SECURITY-11 and SECURITY-12 land, where the rate-limit and token-lifetime open parameters sit, and where the OpenAPI deliverable obligation is owned |

**Step 1 sources read.** `aidlc-docs/construction/u-3-access-and-accounts/functional-design/business-logic-model.md`, `business-rules.md`, `domain-entities.md` · `requirements.md` §6.1–§6.4, §8, §9 · `srs.md` §1.4, §2.1, §2.2, §2.7, §3.1, §3.2, §7.1–§7.4 · `execution-plan.md` NFR Requirements rationale · `aidlc-state.md` SECURITY-01…15, PBT-01…10, Open Item 25.

---

## 2. Steps

- [x] **Step 1** — Analyze Functional Design
- [x] **Step 2** — Create this plan
- [x] **Step 3** — Generate context-appropriate questions (§3)
- [x] **Step 4** — Store this plan
- [x] **Step 5** — Collect and analyze answers (§3)
- [x] **Step 6** — Generate the two mandatory artefacts (§4)
- [ ] **Steps 7–9** — held at the nine-unit boundary

---

## 3. Questions and answers

| # | Category | Question | [Answer]: | Source |
|---|----------|----------|-----------|--------|
| 1 | Scalability Requirements | What load does the access boundary carry? | The approved scope is **~120 employees and 8 managers** (D-P1-23). Every request in the system passes this boundary — the role guard and the ownership guard — but **no approved source states a request rate, a session ceiling or a concurrent-session limit**, and none is invented | D-P1-23 · `components.md` C-1, C-2 · `unit-of-work.md` §3.3 |
| 2 | Scalability Requirements | Is the team resolution bounded? | **Yes, structurally.** `resolveTeam` reads `directReports` and `subordinateManagers` as **one query on `manager_id`** — the subordinate managers' own teams are **not** traversed. The team view is one level deep, so the read is bounded by the approved design rather than by a number | `component-methods.md` §3 · `components.md` C-2 · `unit-of-work.md` §6.3.3 row 9 · `u-3-…-functional-design-plan.md` Q10 |
| 3 | Performance Requirements | What performance target does the unit carry? | **None.** D-P1-23 records that no response-time, throughput, latency or concurrent-user target is defined. The access checks are per-request and in-process; no caching layer, session store or token cache is specified by any approved source, and none is invented | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| 4 | Performance Requirements | Does sign-in carry a work-factor obligation? | Only the **adaptive hashing** one — SECURITY-12 requires adaptive hashing, which is what makes a stolen hash expensive to attack. **The algorithm is not fixed by any approved source and none is invented**, so no work factor is stated either | SECURITY-12 · SRS §1.4, §3.1 · D-P1-19 · `u-3-…-functional-design-plan.md` Q9 |
| 5 | Availability Requirements | Does the unit carry an availability obligation? | The project's position applies unchanged: **none defined** — D-P1-26 records no guaranteed recovery objectives and best-effort recovery. Two design facts bind here: there is **no session table, no token denylist and no refresh-token mechanism**, so there is no server-side session state to lose; and logout **revokes nothing**, so a token captured before logout stays valid until its normal expiry | D-P1-26 · SRS §2.2 notes · `services.md` §5.4 · `u-3-…-functional-design-plan.md` Q2 |
| 6 | Availability Requirements | Is there a session-recovery path? | **No.** D-P1-19 excludes runtime account creation and **password reset**. A user who loses a credential has no approved recovery path, and none is invented | D-P1-19 · `requirements.md` §8 · `aidlc-state.md` Open Item 7 |
| 7 | Security Requirements | What is the authentication model? | **Email address + password**, with the role taken **exclusively from the account record** — no role choice at sign-in, and no route that sets or changes a role (D-P1-18). The API sets the token as an **HttpOnly cookie before returning**; the response body is `{ token, expiresAt, user: { id, fullName, role } }` | SRS §2.1, §2.2 · D-P1-18 · `component-methods.md` §2.2 · `u-3-…-functional-design-plan.md` Q3 |
| 8 | Security Requirements | What is the token's lifetime? | **Not fixed by any approved source.** The design fixes only that the cookie's `Max-Age` **equals the token's own expiry**, so the browser discards the cookie exactly when the API would refuse the token. **The duration itself is an open parameter and is not invented here** | `component-methods.md` §2.1, §2.2 · `components.md` C-1 responsibility 4 · `u-3-…-functional-design-plan.md` Q5 |
| 9 | Security Requirements | What cookie attributes are required? | The clearing cookie must repeat the **name**, **`Path`** (`/api`) and **`Domain`** — the same three constants as creation — with `Max-Age=0`, an `Expires` date in the past, an **empty value**, and `HttpOnly`, `Secure`, `SameSite=Strict` preserved. A `Path` or `Domain` mismatch creates a **second** cookie and the logout silently fails | `component-methods.md` §2.1 · `component-dependency.md` §11 constraint 11 · `unit-of-work.md` §6.3.3 · `u-3-…-functional-design-plan.md` Q6 |
| 10 | Security Requirements | Is there a CSRF token? | **No.** `components.md` §6.2 records its absence as deliberate. `SameSite=Strict` on the cookie is the mitigation the approved design carries, together with a **closed** CORS policy accepting only the web container's origin — never `SameSite=None`, never a wildcard on an authenticated endpoint. **The literal CORS origin is a deployment value with no approved value** | `components.md` §6.2 · SECURITY-08 · `component-dependency.md` §11 constraint 6 · `u-3-…-functional-design-plan.md` Q15 |
| 11 | Security Requirements | What does the role guard enforce, and in what order? | The required role is declared **on the route**. The guard authenticates first (**401**), then checks the role (**403**). **Deny by default** — a route with no declared role is refused | NFR-06 · SECURITY-06, SECURITY-08 · `component-methods.md` §3 · `unit-of-work.md` §6.3.3 row 6 |
| 12 | Security Requirements | What does the ownership guard enforce? | **Object-level authorization.** A record belonging to another user or another team answers **404, never 403**, so the system does not confirm the record exists. `resolveOwner` and `assertOwns` raise the **same** `NotFoundError` for "does not exist" and for "may not see it" — the two are indistinguishable to the caller | NFR-13 · SR-14 · SRS §2.1 · SECURITY-08 · `component-methods.md` §3 |
| 13 | Security Requirements | What is the JWT validation obligation? | SECURITY-08 requires the token to be **validated server-side on every request** — signature, expiration, audience and issuer. **No approved source fixes an issuer, an audience value or a signing algorithm**, and none is invented | SECURITY-08 · SRS §2.1, §2.2 · `component-methods.md` §2 |
| 14 | Security Requirements | What is the password-policy obligation? | Minimum length **8**, stored **only as secure hashes**, initial passwords from **local environment configuration** and never committed or exposed in the README. SECURITY-12 additionally requires a **check against breached password lists**, **brute-force protection via lockout, progressive delays or CAPTCHA**, and **MFA support for administrative accounts**. **No approved source states whether MFA applies here, and none is invented** — the project has three roles and no separate administrative tier | D-P1-19 · SRS §1.4, §3.1 · SECURITY-12 · `aidlc-state.md` SECURITY-12 |
| 15 | Security Requirements | What does rate limiting on sign-in answer? | **Not fixed.** SECURITY-11 requires rate limiting on the sign-in endpoint and SRS §2.1 records that it is applied there. **No approved source fixes the threshold, the window or the refusal code**, and none is invented — recorded as an open parameter | SECURITY-11 · SRS §2.1 · `unit-of-work.md` §6.3.3 row 14 · `u-3-…-functional-design-plan.md` Q16 |
| 16 | Security Requirements | What is the misuse scenario the design must address? | SECURITY-11 requires the design to address **at least one misuse/abuse scenario**. The approved design carries two: **credential stuffing against the sign-in endpoint** — countered by rate limiting and by the identical 401 for bad credentials and for an inactive account, so the endpoint does not confirm whether an account exists — and **cross-tenant record enumeration** — countered by the 404-not-403 rule, so a caller cannot probe for the existence of another user's record | SECURITY-11 · SRS §2.1, §2.2 · `component-methods.md` §3 · `unit-of-work.md` §6.3.3 |
| 17 | Tech Stack Selection | What is the stack at this boundary? | **Node.js (NestJS) in `api/`** by D-P1-01, with the guards in `common/guards/ownership.guard.ts` and `common/guards/role.guard.ts` as `components.md` names them. No session store, no cache and no identity provider is specified by any approved source | D-P1-01 · `components.md` C-1, C-2 · SRS §7.1 |
| 18 | Tech Stack Selection | Which property-based testing framework? | **`fast-check`**, per PBT-09's JavaScript/TypeScript entry, integrated with the project's existing test runner. Recorded in this unit's `tech-stack-decisions.md`. The runner itself remains a Construction-stage implementation detail | PBT-09 · D-P1-01 · `execution-plan.md` NFR Requirements rationale |
| 19 | Maintainability Requirements | What deliverable obligation does this unit own? | **NFR-01** — the API's **OpenAPI file is committed**, named `openapi` / `swagger` / `api-docs` (`.yaml`, `.yml` or `.json`), **at most four folders deep**, and **matches every endpoint** — all 17. **D-UG-01** assigns U-3 the authoring of the initial shared document. **The file path is not fixed by any approved decision and none is invented** | NFR-01 · D-UG-01 · SRS §2.7, §7.1 · `unit-of-work.md` §5.6 · `u-3-…-functional-design-plan.md` Q14 |
| 20 | Maintainability Requirements | What test obligation does the unit carry? | NFR-15 — every acceptance criterion and edge case has at least one test named after it; API tests call each endpoint **once with good input and once with bad**, checking status code and body. NFR-16 — the QA checkpoints are the regression suite, one command before each push. NFR-17 — coverage **API 80%, web 65%**. **The unit carries Open Item 25: `POST /api/auth/logout` has no Gate F story, criterion or checkpoint, and none is created here** | NFR-15, NFR-16, NFR-17 · `aidlc-state.md` Open Item 25 · `u-3-…-functional-design-plan.md` Q19 |
| 21 | Usability Requirements | Does the unit carry a usability obligation? | **No UI** — C-1, C-2 and C-3 are `api/` components; the sign-in **screen** is W-1 in U-8. The usability-adjacent fact that binds here is that the sign-in response carries `user: { id, fullName, role }`, which is what lets the web part select a shell **without a role picker** | D-P1-18 · `components.md` §3 W-1 · `unit-of-work.md` §3.3, §3.8 · `u-3-…-functional-design-plan.md` Q20 |
| 22 | Reliability Requirements | What is the failure contract at this boundary? | A missing, malformed or expired credential answers **401** and the method is never reached. Sign-in steps 2 and 3 — credential verification and the `is_active` check — **both** answer the **same 401**, and no token is issued on either refusal. Logout is **idempotent**: a valid credential always yields **204**, and clearing a cookie that is already absent is not an error | SRS §2.2 · D-P1-41 · `component-methods.md` §2.2, §2.3 · `u-3-…-functional-design-plan.md` Q1, Q7 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `nfr-requirements.md` | The NFRs that bind this unit by category; the SECURITY-06/08/11/12 obligations it carries in full; the positions it must not invent; and the open parameters it carries forward |
| `tech-stack-decisions.md` | The NestJS `api/` boundary and the two guard files, the OpenAPI deliverable obligation, and the **PBT-09 `fast-check` selection** — recorded here, not in the approved SRS |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **The token's lifetime** | No approved value; the design fixes only that the cookie's `Max-Age` equals the token's expiry |
| **The rate-limit threshold, window and refusal code** | SECURITY-11 requires rate limiting; no approved source fixes the numbers |
| **The hashing algorithm and its work factor** | SECURITY-12 requires adaptive hashing; no approved value |
| **Whether MFA applies to any role** | SECURITY-12 requires MFA support for administrative accounts; no approved source states whether this project has an administrative tier |
| **The JWT issuer, audience and signing algorithm** | SECURITY-08 requires server-side validation of all four; no approved source fixes the values |
| **The breached-password list and the brute-force mechanism** | SECURITY-12 requires both; no approved source names a source or a mechanism |
| **The CORS origin value** | The **policy** is fixed — only the web container's origin, never `SameSite=None` — but the literal origin is a deployment value |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; no approved decision fixes the path |
| **Coverage for `POST /api/auth/logout`** | **Open Item 25.** No story, criterion or checkpoint is created |
| **The test-runner choice** | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and allocation, never new rules |
