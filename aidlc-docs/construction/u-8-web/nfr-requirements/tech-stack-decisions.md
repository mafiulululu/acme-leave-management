# Tech Stack Decisions — U-8 Web

**Stage:** Construction — NFR Requirements
**Unit:** U-8 Web
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-8-web-nfr-requirements-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-8-web/nfr-requirements/nfr-requirements.md`

> This document records **the stack this unit runs on and why**, and **the PBT-09 framework selection**. It creates no requirement, no decision and no target. The approved SRS is **not modified** to carry anything recorded here.

---

## 1. The stack this unit runs on

| Layer | Choice | Source |
|---|---|---|
| **Language** | TypeScript | D-P1-01 |
| **Framework** | React (Next.js) in `web/` | D-P1-01 |
| **Database** | **None — and the container must never reach one.** `web/` holds no database credential, no driver and no connection string | D-3 · SECURITY-07 · `component-dependency.md` §11 constraint 3 · `unit-of-work.md` §6.3.8 row 5 |
| **The way out** | `apiClient.request<T>(path, options?)` — **the single way the web part reaches the API**. There is no second HTTP client and no direct `fetch` in a component | `component-methods.md` §17 |
| **Read path** | `useApiQuery<T>(path, deps)` — the only read path | `component-methods.md` §17 |
| **Write path** | `useApiMutation<TInput, TOutput>(path, method: 'POST')` — the only write path | `component-methods.md` §17 |
| **Browser automation** | **Playwright**, fixed by D-P1-01 — and it belongs to **U-9**, not here | D-P1-01 |
| **Service layer** | **None.** `web/` has no service, no repository and no transaction | `components.md` §3 · `unit-of-work.md` §3.8 |

**The stack is not chosen at this stage and is not re-opened here.** D-P1-01 fixed it at Requirements Analysis.

---

## 2. Why the stack at this unit is a boundary, not a second implementation

| Fact | Source |
|---|---|
| **`web/` holds no leave logic of its own** — no working-day count, no balance projection, no team widening, no decision, no status transition | `components.md` §3 · `unit-of-work.md` §6.3.8 row 1 |
| **There is no client-side working-day function anywhere in `web/`**, and no `web/` component imports the working-day rule | `application-design.md` §6.10 · `component-dependency.md` §4 · `unit-of-work.md` §6.3.8 row 2 |
| **There is no shared package between `api/` and `web/`** | `component-dependency.md` §4 |
| **The live preview is a server call** to `POST /api/leave-requests/preview`; the form sends `{ leaveTypeId, startDate, endDate }` and renders `workingDays`, `yearSplits` and `balances` | UX-01 · SRS §2.3 · `components.md` §3 W-2 · `component-methods.md` §5, §17 |
| **W-5 depends on nothing but itself** and holds no logic — it renders what it is given | `components.md` §3 W-5 · `component-dependency.md` §4 · `unit-of-work.md` §3.8 rule 7 |
| **The three shells are peers** — no shell depends on another shell; every shell depends on W-5 and `api` and on nothing else | `component-dependency.md` §4 |

**Why it matters.** This is what makes *"one rule wherever it is displayed"* enforceable rather than aspirational. A figure computed in the browser would be a second implementation of a rule the SRS fixes once — and the mentor's fourth-incident class of defect is exactly a check that passes against data a second path then changes. The boundary removes the second path.

---

## 3. The unit's structural choice — the credential never reaches the JavaScript

| Decision | Position | Source |
|---|---|---|
| **The browser attaches the credential, not the code** | The HttpOnly cookie is sent automatically on a same-origin request | `component-methods.md` §17 · `components.md` §3 W-1 |
| **The web part never reads or sets the token** | No code under `web/` reads `document.cookie` or `localStorage` for the credential | `unit-of-work.md` §6.3.8 row 4 |
| **No `Authorization` header is assembled anywhere in `web/`** | `RequestOptions` is `{ method?, body?, query? }` — it has no credential option | `component-methods.md` §17 |
| **There is no CSRF token, and its absence is deliberate** | `SameSite=Strict` means a cross-site request does not carry the cookie at all, so it is unauthenticated and answers **401** | `components.md` §6.2 |
| **The consequence is a configuration constraint** | The API must **not** be configured with a permissive CORS origin and must **not** use `SameSite=None`, or the `SameSite=Strict` protection is defeated | `component-dependency.md` §11 constraint 6 · SECURITY-08 |
| **The shell is selected by the API** | `user.role` in the sign-in response selects W-2, W-3 or W-4. **There is no role picker and no "which are you?" step** | D-P1-18 · `components.md` §3 W-1 · `unit-of-work.md` §6.3.8 row 3 |

**Why it matters.** An `HttpOnly` cookie is the one credential mechanism that keeps the token out of the JavaScript that a script-injection would reach. Choosing it means the browser-side stack carries **no secret at all** — which is why SECURITY-12's obligations sit at U-3's sign-in boundary and U-1's store, and why this unit's obligation is the negative one: it never reads the credential.

---

## 4. The deliverable this unit consumes — it contributes no contract of its own

| Aspect | Position | Source |
|---|---|---|
| **The document** | The shared OpenAPI document authored by U-3 under D-UG-01 | D-UG-01 · NFR-01 |
| **Who contributes to it** | **U-3** authors the initial document; **U-4, U-5, U-6 and U-7** add or update their own endpoint contracts | D-UG-01 · `unit-of-work-dependency.md` §3.3 |
| **This unit's relationship** | **It consumes the document.** It contributes no endpoint, because it exposes none — `web/` is a client | D-UG-01 · `unit-of-work.md` §3.8 |
| **The file path** | **Not fixed by any approved decision**, and none is invented | See §6 |

**The seventeen endpoints this unit calls** are the API's, and their contracts are contributed by the units that own them. This unit's own deliverable is narrower: the `data-testid` attributes U-9's browser-level checkpoints depend on, and the four E-06-S9 acceptance criteria that run against the assembled stack.

| Obligation this unit owns for U-9 | Source |
|---|---|
| `data-testid` on **interactive elements** — buttons, inputs, links, forms | `code-generation.md` Automation Friendly Code Rules · `unit-of-work.md` §6.3.8 row 9 |
| Naming **`{component}-{element-role}`** | `code-generation.md` |
| **No dynamic or auto-generated ids** that change between renders | `code-generation.md` |
| **Values stable across code changes** — changed only when the element's purpose changes | `code-generation.md` |

**The naming rule is fixed; the individual strings are a Code Generation detail.**

---

## 5. The property-based testing framework — PBT-09

### 5.1 The selection

**`fast-check`.**

### 5.2 Why it is not a new open question

| Fact | Source |
|---|---|
| PBT-09's own language table names **`fast-check`** for JavaScript/TypeScript, noting it integrates with **Jest, Vitest or Mocha** | `property-based-testing.md` PBT-09 |
| The project is **TypeScript** — NestJS in `api/`, Next.js in `web/` | D-P1-01 |
| The framework must support **custom generators, automatic shrinking and seed-based reproducibility**, and integrate with the project's existing test runner | `property-based-testing.md` PBT-09 verification |
| `fast-check` satisfies all four | `property-based-testing.md` PBT-09 |

**The choice is fixed by D-P1-01 plus PBT-09's own language table, so it is not a new open question.**

### 5.3 Where it is recorded

PBT-09 requires that *"the selection is recorded in the tech stack decisions"*. The Gate G correction of 2026-12-15 established that this means **this artefact** — `aidlc-docs/construction/{unit-name}/nfr-requirements/tech-stack-decisions.md` — and that **the approved SRS is not modified to carry it**.

The mentor's Build line 2 obliges the **database choice and its reason** to be written into the SRS, already satisfied at SRS §1.1 and §1.2. **It says nothing about the test framework.**

### 5.4 What PBT-09 also requires, and where it lands

| PBT-09 verification criterion | Where it is satisfied |
|---|---|
| A PBT framework is selected and documented in tech stack decisions | **This document, §5.1** |
| The framework is included in project dependencies (`package.json`, etc.) | **Code Generation** — this stage writes no dependency file |
| The framework supports custom generators, shrinking and seed-based reproducibility | The framework's own capabilities; §5.2 |
| If the project uses multiple languages, each language with PBT-applicable code has a framework selected | The project is TypeScript throughout — **one** framework covers it |

### 5.5 This unit's own PBT surface

**There is none of its own.** `web/` holds no leave logic — no working-day count, no balance projection, no team widening, no decision — so there is no round-trip, invariant, idempotence or state-machine property to write here. **PBT-09 binds at this stage regardless**, because the framework selection is a project-level obligation — so it is recorded here as in every other unit.

**The property surfaces live elsewhere:** U-7 holds PBT-02 (the letter round trip), U-2 holds PBT-03 and PBT-04 (the balance and the year-split), U-5 holds PBT-06 (the lifecycle state machine).

---

## 6. What this document does not decide

| Not decided | Why |
|---|---|
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and allocation, never new rules |
| Any performance target, **including page-load** | D-P1-23 records that none is defined — page-load is named in the decision itself |
| Any availability, RTO or RPO target | D-P1-26 records that none is defined |
| The stack | Fixed by D-P1-01 at Requirements Analysis; not re-opened here |
| **A client bundle budget, a render budget or a concurrent-user target** | No approved source states one |
| **What the web part does with a 403** | The status map fixes 403 as "the role is wrong" and the shells are role-selected from the sign-in response — Open Item 27 item 8; **the user's call** |
| **Any client-side form validation rule** | NFR-07 and SECURITY-05 make the server the validator, UX-02 is a rendering obligation — Open Item 27 item 9 |
| **The sign-out control's placement** | `application-design.md` §8.4 records it as Functional Design's to decide — Open Item 27 item 10 |
| **The CORS origin value** | The **policy** is fixed — only the web container's origin, never `SameSite=None` — but the literal origin is a deployment value |
| **The Next.js route and component file layout** | `unit-of-work.md` §5.3 records it as Construction's work |
| **The individual `data-testid` strings** | A Code Generation detail; the naming rule is fixed |
| **The concrete `TInput` / `TOutput` bindings of each `useApiMutation` call** | The hook is generic; the endpoints are fixed and the bodies follow the API's contract |
| **The default `pageSize` and its maximum** | No approved value; the web part renders whatever `pageSize` the API returned |
| **Any screen design** | A recorded boundary condition of this unit |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **The test runner** | Construction-stage implementation detail |
| **The `fast-check` version** | No dependency file is written at this stage |

---

**End of `tech-stack-decisions.md` for U-8.**
