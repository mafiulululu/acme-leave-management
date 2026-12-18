# Tech Stack Decisions — U-3 Access and Accounts

**Stage:** Construction — NFR Requirements
**Unit:** U-3 Access and Accounts
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-3-access-and-accounts-nfr-requirements-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-3-access-and-accounts/nfr-requirements/nfr-requirements.md`

> This document records **the stack this unit runs on and why**, **the deliverable it owns**, and **the PBT-09 framework selection**. It creates no requirement, no decision and no target. The approved SRS is **not modified** to carry anything recorded here.

---

## 1. The stack this unit runs on

| Layer | Choice | Source |
|---|---|---|
| **Language** | TypeScript | D-P1-01 |
| **Framework** | Node.js (NestJS) in `api/` | D-P1-01 |
| **The two guard files** | `common/guards/ownership.guard.ts` · `common/guards/role.guard.ts` | `components.md` C-2 |
| **Session store** | **None.** No session table, no token denylist, no refresh-token mechanism | SRS §2.2 notes · `services.md` §5.4 |
| **Cache** | **None specified** | `components.md` C-1, C-2 |
| **Identity provider** | **None specified.** Authentication is email + password against the account record | D-P1-18 · SRS §2.2 |
| **Database** | PostgreSQL, reached through U-1's repositories | D-P1-01 · `unit-of-work.md` §3.3 |

**The stack is not chosen at this stage and is not re-opened here.** D-P1-01 fixed it at Requirements Analysis.

---

## 2. Why no session store

| Reason | Source |
|---|---|
| **The token is the session.** The API sets it as an HttpOnly cookie before returning; the browser attaches it on a same-origin request; the API validates it server-side on every request | `component-methods.md` §2.1, §2.2 · SECURITY-08 |
| **The cookie's `Max-Age` equals the token's own expiry**, so the browser discards the cookie exactly when the API would refuse the token | `component-methods.md` §2.1 · `components.md` C-1 responsibility 4 |
| **Logout revokes nothing** — it clears the cookie. A token captured before logout stays valid until its normal expiry. This is the approved Gate H decision, recorded here, not re-opened | SRS §2.2 notes · `services.md` §5.4 |
| **The absence is what keeps the unit stateless.** There is no session state to lose, so the unit carries no availability obligation of its own | D-P1-26 · SRS §2.2 |

**The token's lifetime is not fixed by any approved source**, and none is invented here.

---

## 3. The deliverable this unit owns — the shared OpenAPI document

| Aspect | Position | Source |
|---|---|---|
| **The obligation** | The API's OpenAPI file is **committed**, named `openapi` / `swagger` / `api-docs` (`.yaml`, `.yml` or `.json`), **at most four folders deep**, and **matches every endpoint** — all **17** | NFR-01 · SRS §2.7, §7.1 |
| **Who authors it** | **This unit.** D-UG-01 assigns U-3 the initial shared document | D-UG-01 |
| **Who adds to it** | U-4, U-5, U-6 and U-7 each add or update their own endpoint contracts | D-UG-01 · `unit-of-work-dependency.md` §3.3 |
| **Who consumes it** | U-8 — the web part depends on **the API's HTTP contract, not on a unit** | D-UG-01 · `unit-of-work.md` §3.8 |
| **The file path** | **Not fixed by any approved decision**, and none is invented | See §6 |

**NFR-01 fixes the name, the depth and the content. D-UG-01 fixes the authoring unit. No approved decision fixes the path.**

---

## 4. The property-based testing framework — PBT-09

### 4.1 The selection

**`fast-check`.**

### 4.2 Why it is not a new open question

| Fact | Source |
|---|---|
| PBT-09's own language table names **`fast-check`** for JavaScript/TypeScript, noting it integrates with **Jest, Vitest or Mocha** | `property-based-testing.md` PBT-09 |
| The project is **TypeScript** — NestJS in `api/`, Next.js in `web/` | D-P1-01 |
| The framework must support **custom generators, automatic shrinking and seed-based reproducibility**, and integrate with the project's existing test runner | `property-based-testing.md` PBT-09 verification |
| `fast-check` satisfies all four | `property-based-testing.md` PBT-09 |

**The choice is fixed by D-P1-01 plus PBT-09's own language table, so it is not a new open question.**

### 4.3 Where it is recorded

PBT-09 requires that *"the selection is recorded in the tech stack decisions"*. The Gate G correction of 2026-12-15 established that this means **this artefact** — `aidlc-docs/construction/{unit-name}/nfr-requirements/tech-stack-decisions.md` — and that **the approved SRS is not modified to carry it**.

The mentor's Build line 2 obliges the **database choice and its reason** to be written into the SRS, already satisfied at SRS §1.1 and §1.2. **It says nothing about the test framework.**

### 4.4 What PBT-09 also requires, and where it lands

| PBT-09 verification criterion | Where it is satisfied |
|---|---|
| A PBT framework is selected and documented in tech stack decisions | **This document, §4.1** |
| The framework is included in project dependencies (`package.json`, etc.) | **Code Generation** — this stage writes no dependency file |
| The framework supports custom generators, shrinking and seed-based reproducibility | The framework's own capabilities; §4.2 |
| If the project uses multiple languages, each language with PBT-applicable code has a framework selected | The project is TypeScript throughout — **one** framework covers it |

---

## 5. What this unit does not decide at the tech-stack level

| Not decided | Why |
|---|---|
| **The JWT library, the hashing library, the rate-limiting library** | No approved source names one. SECURITY-08 requires server-side validation, SECURITY-12 requires adaptive hashing and SECURITY-11 requires rate limiting — **the obligation is recorded, the library is not chosen** |
| **The token's lifetime, issuer, audience and signing algorithm** | No approved value |
| **The rate-limit threshold, window and refusal code** | No approved value |
| **The CORS origin value** | The policy is fixed; the literal origin is a deployment value |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **The test runner** | Construction-stage implementation detail |
| **The `fast-check` version** | No dependency file is written at this stage |

---

## 6. What this document does not decide

| Not decided | Why |
|---|---|
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and allocation, never new rules |
| Any performance target | D-P1-23 records that none is defined |
| Any availability, RTO or RPO target | D-P1-26 records that none is defined |
| The stack | Fixed by D-P1-01 at Requirements Analysis; not re-opened here |
| **Coverage for `POST /api/auth/logout`** | **Open Item 25.** No story, criterion or checkpoint is created, and this document does not fill the gap |
| Whether the Gate F endpoint-coverage tables are amended from sixteen to seventeen | `application-design.md` §8.3 reports them as affected and left unmodified — **the user's call** |

---

**End of `tech-stack-decisions.md` for U-3.**
