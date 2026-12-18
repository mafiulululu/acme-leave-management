# NFR Requirements — U-3 Access and Accounts

**Stage:** Construction — NFR Requirements
**Unit:** U-3 Access and Accounts
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-3-access-and-accounts-nfr-requirements-plan.md`
**Owns:** **C-1** Auth · **C-2** Identity & Access · **C-3** Leave Types · **S-1** `AuthService` · **S-2** `LeaveTypesService`
**Owns the document:** the initial shared OpenAPI document — D-UG-01
**Transactions:** *(none)* · **Depends on:** U-1, U-2

> This document writes **allocation and references**, never **new rules**. Every non-functional requirement below is read from an approved artefact and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.
>
> **The governing workflow** is `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-requirements.md`. Its eight question categories are the section order below.

---

## 1. What this document is

The approved Gate G plan records this stage as *"largely a confirmation and a per-unit allocation rather than an invention"*: the 29 NFRs are already specified at `requirements.md` §6.1, and the technology is already fixed by D-P1-01. **This document allocates the applicable ones to this unit and records the positions the stage must not invent.**

| | |
|---|---|
| **The NFR weight this unit carries** | **Authentication and authorisation** — where SECURITY-06, SECURITY-08, SECURITY-11 and SECURITY-12 land, where the rate-limit and token-lifetime open parameters sit, and where the OpenAPI deliverable obligation is owned |
| **Gate F baseline** | 4 stories · 19 acceptance criteria · 19 numbered checkpoints **plus the 5 §6 inactive-account rows QA-192a…QA-192e = 24 checkpoint rows** |
| **Unit boundary conditions** | 16 — `unit-of-work.md` §6.3.3 |
| **Carries** | **Open Item 25** — the logout coverage gap, stated and **not filled** |
| **What it allocates** | NFR-01, NFR-06, NFR-07, NFR-13, NFR-15, NFR-16, NFR-17, NFR-19, NFR-20, NFR-22 |
| **Extension rules it carries** | SECURITY-06, -08, -11, -12 · PBT-09 |

---

## 2. Scalability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Design load** | **~120 employees and 8 managers** | D-P1-23 |
| **Request rate, session ceiling, concurrent-session limit** | **None defined by any approved source**, and none invented | D-P1-23 · `components.md` C-1, C-2 |
| **Team resolution is bounded structurally** | `resolveTeam` reads `directReports` and `subordinateManagers` as **one query on `manager_id`** — the subordinate managers' own teams are **not** traversed. The team view is one level deep, so the read is bounded by the approved design rather than by a number | `component-methods.md` §3 · `components.md` C-2 · `unit-of-work.md` §6.3.3 row 9 |
| **Every request passes this boundary** | The role guard and the ownership guard sit on every route in the system. That is a design fact, not a load target | `components.md` C-1, C-2 |

---

## 3. Performance Requirements

| Requirement | Position | Source |
|---|---|---|
| **Response time, throughput, latency, concurrent users** | **None defined.** D-P1-23 records that none exists. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **Caching** | The access checks are per-request and in-process. **No caching layer, session store or token cache is specified by any approved source**, and none is invented | `components.md` C-1, C-2 |
| **The work-factor obligation on sign-in** | Only the **adaptive hashing** one — SECURITY-12 requires adaptive hashing, which is what makes a stolen hash expensive to attack. **The algorithm is not fixed and none is invented**, so no work factor is stated either | SECURITY-12 · SRS §1.4, §3.1 · D-P1-19 |

---

## 4. Availability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Availability, RTO, RPO** | **None defined.** D-P1-26 records no guaranteed recovery objectives and best-effort recovery | D-P1-26 · `requirements.md` §6.3 |
| **No server-side session state to lose** | There is **no session table, no token denylist and no refresh-token mechanism**, so there is no session state to lose | SRS §2.2 notes · `services.md` §5.4 |
| **Logout revokes nothing** | A token captured before logout stays valid until its normal expiry. This is a recorded design fact of the approved Gate H decision, not a defect to fix here | SRS §2.2 notes · `services.md` §5.4 |
| **No session-recovery path** | D-P1-19 excludes runtime account creation and **password reset**. A user who loses a credential has **no approved recovery path**, and none is invented | D-P1-19 · `requirements.md` §8 |

---

## 5. Security Requirements

### 5.1 Authentication — SECURITY-12, D-P1-18, D-P1-19

| Obligation | Source |
|---|---|
| **Email address + password**, with the role taken **exclusively from the account record** — no role choice at sign-in, and no route that sets or changes a role | D-P1-18 · SRS §2.1, §2.2 |
| The API sets the token as an **HttpOnly cookie before returning**; the response body is `{ token, expiresAt, user: { id, fullName, role } }` | `component-methods.md` §2.2 |
| Passwords stored **only as secure hashes**, minimum length **8**, initial passwords from **local environment configuration** | D-P1-19 · SRS §1.4, §3.1 |
| **Adaptive hashing** and a **check against breached password lists** | SECURITY-12 |
| **Brute-force protection** via lockout, progressive delays or CAPTCHA | SECURITY-12 |
| **MFA support for administrative accounts** | SECURITY-12 |
| **The hashing algorithm, the breached-password list, the brute-force mechanism and whether MFA applies here are not fixed by any approved source**, and none is invented — the project has three roles and no separate administrative tier | See §10 |

### 5.2 The token and the cookie — SECURITY-08

| Obligation | Source |
|---|---|
| The token is **validated server-side on every request** — signature, expiration, audience and issuer | SECURITY-08 |
| The cookie's `Max-Age` **equals the token's own expiry**, so the browser discards the cookie exactly when the API would refuse the token | `component-methods.md` §2.1, §2.2 · `components.md` C-1 responsibility 4 |
| The clearing cookie repeats the **name**, **`Path`** (`/api`) and **`Domain`** — the same three constants as creation — with `Max-Age=0`, an `Expires` date in the past, an **empty value**, and `HttpOnly`, `Secure`, `SameSite=Strict` preserved. A `Path` or `Domain` mismatch creates a **second** cookie and the logout silently fails | `component-methods.md` §2.1 · `component-dependency.md` §11 constraint 11 · `unit-of-work.md` §6.3.3 |
| **The token's lifetime, the issuer, the audience value and the signing algorithm are not fixed by any approved source**, and none is invented | See §10 |

### 5.3 CSRF and CORS — SECURITY-08

| Obligation | Source |
|---|---|
| **No CSRF token.** `components.md` §6.2 records its absence as **deliberate** | `components.md` §6.2 |
| The mitigation is `SameSite=Strict` — a cross-site request does not carry the cookie at all, so it is unauthenticated and answers 401 | `components.md` §6.2 · `component-dependency.md` §11 constraint 6 |
| The CORS policy is **closed**: only the web container's origin, **never `SameSite=None`**, and **never `Access-Control-Allow-Origin: *` on an authenticated endpoint** | SECURITY-08 · `component-dependency.md` §11 constraint 6 |
| **The literal CORS origin is a deployment value with no approved value** | See §10 |

### 5.4 Authorisation — SECURITY-06, SECURITY-08, NFR-06, NFR-13

| Obligation | Source |
|---|---|
| **The role guard authenticates first (401), then checks the role (403).** The required role is declared **on the route**, and a route with no declared role is refused — **deny by default** | NFR-06 · SECURITY-06, SECURITY-08 · `component-methods.md` §3 · `unit-of-work.md` §6.3.3 row 6 |
| **The ownership guard is the object-level check.** A record belonging to another user or another team answers **404, never 403**, so the system does not confirm the record exists | NFR-13 · SR-14 · SRS §2.1 · SECURITY-08 |
| `resolveOwner` and `assertOwns` raise the **same** `NotFoundError` for "does not exist" and for "may not see it" — the two are indistinguishable to the caller | `component-methods.md` §3 |
| **Least privilege** — each of the three roles is scoped to its own actions; the HR officer gains no approval authority | SECURITY-06 · D-P1-11, D-P1-12, D-P1-39 · PRD §3 |

### 5.5 Secure design — SECURITY-11

| Obligation | Source |
|---|---|
| **Rate limiting is applied to the sign-in endpoint** | SECURITY-11 · SRS §2.1 · `unit-of-work.md` §6.3.3 row 14 |
| **At least one misuse/abuse scenario is addressed.** The approved design carries two: **credential stuffing against sign-in** — countered by rate limiting and by the identical 401 for bad credentials and for an inactive account, so the endpoint does not confirm whether an account exists — and **cross-tenant record enumeration** — countered by the 404-not-403 rule, so a caller cannot probe for another user's record | SECURITY-11 · SRS §2.1, §2.2 · `component-methods.md` §3 |
| **The rate-limit threshold, window and refusal code are not fixed by any approved source**, and none is invented | See §10 |

### 5.6 The failure contract at this boundary

| Obligation | Source |
|---|---|
| A missing, malformed or expired credential answers **401** and the method is never reached | SRS §2.2 · `component-methods.md` §2 |
| Sign-in steps 2 and 3 — credential verification and the `is_active` check — **both** answer the **same 401**, and no token is issued on either refusal | D-P1-41 · `component-methods.md` §2.2 |
| Logout is **idempotent**: a valid credential always yields **204**, and clearing a cookie that is already absent is not an error | `component-methods.md` §2.3 |

---

## 6. Tech Stack Selection

| Decision | Position | Source |
|---|---|---|
| **Language and framework** | **Node.js (NestJS) in `api/`** | D-P1-01 |
| **The two guard files** | `common/guards/ownership.guard.ts` · `common/guards/role.guard.ts` — both named by `components.md` C-2 | `components.md` C-2 |
| **Session store, cache, identity provider** | **None specified by any approved source**, and none invented | `components.md` C-1, C-2 |
| **The property-based testing framework** | **`fast-check`** — see `tech-stack-decisions.md` | PBT-09 · D-P1-01 |
| **The test runner** | **Not chosen here** — Jest or Vitest remains a Construction-stage implementation detail | `execution-plan.md` |

---

## 7. Reliability Requirements

| Requirement | Position | Source |
|---|---|---|
| **The 401 contract** | A missing, malformed or expired credential answers 401 before the method is reached; bad credentials and an inactive account are **indistinguishable** | SRS §2.2 · D-P1-41 · `component-methods.md` §2.2 |
| **The 403 contract** | The role is wrong. The check follows authentication, never precedes it | `component-methods.md` §3 · SRS §2.1 |
| **The 404 contract** | The object is not visible. It is **the same answer** as "does not exist" | NFR-13 · SR-14 · `component-methods.md` §3 |
| **Logout idempotence** | A valid credential always yields 204; clearing an absent cookie is not an error | `component-methods.md` §2.3 |
| **The inactive account** | An inactive account is blocked from every new login attempt and answers 401 (D-P1-41). An **already-issued token stays effective until normal expiry**, leave actions and read access continue, visibility is unchanged, and active Managers and HR keep their existing access (D-P1-42) | D-P1-41, D-P1-42 · SRS §2.2, §3.1 |

---

## 8. Maintainability Requirements

| Requirement | Position | Source |
|---|---|---|
| **The OpenAPI deliverable** | NFR-01 — the API's OpenAPI file is **committed**, named `openapi` / `swagger` / `api-docs` (`.yaml`, `.yml` or `.json`), **at most four folders deep**, and **matches every endpoint** — all 17. **D-UG-01 assigns this unit the authoring of the initial shared document**; U-4, U-5, U-6 and U-7 add or update their own endpoint contracts; U-8 consumes it | NFR-01 · D-UG-01 · SRS §2.7, §7.1 · `unit-of-work.md` §5.6 |
| **The file path** | **Not fixed by any approved decision**, and none is invented | See §10 |
| **Named tests** | Every acceptance criterion and edge case has at least one test named after it; API tests call each endpoint **once with good input and once with bad**, checking status code and body | NFR-15 · mentor Test rules 1, 3 |
| **The regression suite** | The QA checkpoints are the regression suite, run by **one command** before each push | NFR-16 |
| **Coverage** | **API 80%, web 65%** | NFR-17 |
| **Code quality** | Complexity **≤ 15** per function; **under 5%** duplication; one shared piece instead of copies | NFR-19 |
| **Linter discipline** | **No linter rule is switched off** | NFR-20 |
| **Supply chain** | Packages with no known high or critical security holes; the lock file committed | NFR-22 |
| **Open Item 25 — carried, not filled** | `POST /api/auth/logout` has **no Gate F story, no acceptance criterion and no QA checkpoint**. `qa-checkpoints.md` §5 records **sixteen of seventeen** endpoints covered. **No checkpoint is created here** | `qa-checkpoints.md` §5 · `aidlc-state.md` Open Item 25 |

---

## 9. Usability Requirements

| Requirement | Position | Source |
|---|---|---|
| **UI** | **None at this unit** — C-1, C-2 and C-3 are `api/` components. The sign-in **screen** is W-1 in U-8 | `components.md` §3 W-1 · `unit-of-work.md` §3.3, §3.8 |
| **The fact that binds usability here** | The sign-in response carries `user: { id, fullName, role }`, which is what lets the web part select a shell **without a role picker** | D-P1-18 · `component-methods.md` §2.2 |
| **The 401's usability role** | An expired session returns the user to sign-in — the single-place routing U-8 performs on a 401 | `component-methods.md` §2 · `application-design.md` §6.8 |

---

## 10. The positions this stage must not invent

| Not invented | Why |
|---|---|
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
| **A session store, token denylist or refresh-token mechanism** | No approved source specifies one |

---

## 11. Extension compliance

### 11.1 Security Compliance

| Rule | Status at this unit |
|---|---|
| SECURITY-01 Encryption at rest and in transit | **Not this unit's** — U-1's store |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 Application-level logging | **Not this unit's** — U-1's boundary; NFR-09 binds project-wide |
| SECURITY-04 HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| SECURITY-05 Input validation | **Not this unit's primary surface** — U-4 owns the 422 contract; this unit's inputs are the sign-in body |
| **SECURITY-06** Least-privilege access policies | **Applicable — obligations allocated in §5.4** |
| SECURITY-07 Restrictive network configuration | **Not this unit's** — U-1's Compose posture |
| **SECURITY-08** Application-level access control | **Applicable — obligations allocated in §5.2, §5.3, §5.4** |
| SECURITY-09 Security hardening | **Not this unit's** — U-1's error boundary |
| SECURITY-10 Software supply chain | **Applicable project-wide** — obligations allocated in §8 |
| **SECURITY-11** Secure design principles | **Applicable — obligations allocated in §5.5** |
| **SECURITY-12** Authentication and credential management | **Applicable — obligations allocated in §5.1**; the storage half is U-1's |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary; the repeated-authentication-failure alert obligation is satisfied through U-1's logging |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15 |

**No security rule is non-compliant at this unit.** Four rules — SECURITY-06, -08, -11 and -12 — are allocated here in full; the rest bind at the units that own the surface.

### 11.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 … RESILIENCY-15 | **No rule-level surface at this unit.** The unit holds no state of its own: there is no session table, no token denylist and no refresh-token mechanism. RESILIENCY-08 is **N/A** project-wide |
| RESILIENCY-02, -03, -04, -09, -11, -14, -15 | **Guidance** — answered by Q26–Q33, steering design only, no certified target |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 11.3 PBT Compliance

| Rule | Status at this unit |
|---|---|
| **PBT-09** Framework selection | **Compliant** — `fast-check` selected and recorded in `tech-stack-decisions.md` |
| PBT-01, -02, -03, -04, -05, -06, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See the U-2 plan's Q17 and U-2's `nfr-requirements.md` §8.1.

---

**End of `nfr-requirements.md` for U-3.**
