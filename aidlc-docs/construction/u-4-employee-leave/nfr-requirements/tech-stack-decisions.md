# Tech Stack Decisions — U-4 Employee Leave

**Stage:** Construction — NFR Requirements
**Unit:** U-4 Employee Leave
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-4-employee-leave-nfr-requirements-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-4-employee-leave/nfr-requirements/nfr-requirements.md`

> This document records **the stack this unit runs on and why**, and **the PBT-09 framework selection**. It creates no requirement, no decision and no target. The approved SRS is **not modified** to carry anything recorded here.

---

## 1. The stack this unit runs on

| Layer | Choice | Source |
|---|---|---|
| **Language** | TypeScript | D-P1-01 |
| **Framework** | Node.js (NestJS) in `api/` | D-P1-01 |
| **Database** | PostgreSQL, reached through U-1's repositories | D-P1-01 · `unit-of-work.md` §3.4 |
| **Data layer** | The NestJS data layer in `api/` | D-P1-01 · SRS §7.1 |
| **Validation** | The approved validation pipe; **no library beyond it is named by any approved source** | SRS §2.1 · `components.md` C-4, C-5 |
| **ORM** | **None named.** No approved source names one beyond the NestJS data layer | D-P1-01 · SRS §1.1, §7.1 |

**The stack is not chosen at this stage and is not re-opened here.** D-P1-01 fixed it at Requirements Analysis.

---

## 2. Why the validation pipe, and what it must do

| Obligation | Source |
|---|---|
| **Every input is validated on the server** and answered with a clear error — 422 naming the bad fields, 401, 403, 404 or 409. **Never a crash or a stack trace** | NFR-07 · mentor Build line 7 |
| **Type, length and format validation**, **sanitization**, **parameterized queries** and **request body size limits** | SECURITY-05 |
| A malformed body or a missing field answers **422 naming the bad field**; `end_date` before `start_date` answers **422 naming `end_date`** | SRS §2.1, §2.3 · `component-methods.md` §5 |
| **The payload shape** is `{ code, message, field? }` — the optional `field` is what lets UX-02 put the error beside the field that caused it | `component-methods.md` §1.1 · UX-02 |

**The pipe is the approved mechanism. The library is not named by any approved source, and none is chosen here.** The body-size limit and the field-length ceilings are likewise unfixed — SECURITY-05 requires both, and no approved source states a value.

---

## 3. The unit's structural choice — one calculation, not two

| Decision | Position | Source |
|---|---|---|
| **`preview` and `submit` share the same functions** | `submit` calls `WorkingDayEngine.count` and `WorkingDayEngine.splitByYear` exactly as `preview` does. There is **no dry-run flag** | `services.md` §4.3, §5.4, §6.1 · `application-design.md` §6.4 |
| **The preview takes no transaction** | It creates nothing and does not refuse | `services.md` §5.4 · `application-design.md` §6.4 |
| **The preview is not request-scoped** | No `LeaveRequest` exists when the preview is shown, so no `:id` is bound to it | `component-methods.md` §5 · `unit-of-work.md` §6.3.4 row 7 |
| **No figure is computed in the browser** | The working-day rule is backend-only; there is no shared package between `api/` and `web/` | `application-design.md` §6.10 · `components.md` §3 W-2 · `unit-of-work.md` §6.3.4 row 13 |

**Why it matters.** NFR-19 requires *"one shared piece instead of copies"*. Two implementations of the working-day count that happen to agree would satisfy the letter of the requirement and break the invariant that the figure is identical wherever it is displayed. **The shared functions are what make "one rule wherever it is displayed" enforceable rather than aspirational.**

---

## 4. The deliverable this unit contributes — its own endpoint contracts

| Aspect | Position | Source |
|---|---|---|
| **The document** | The shared OpenAPI document authored by U-3 under D-UG-01 | D-UG-01 · NFR-01 |
| **This unit's contribution** | The paths, methods, access rules, status codes and payload schemas for its **six** endpoints | `unit-of-work-dependency.md` §3.3 |
| **The file path** | **Not fixed by any approved decision**, and none is invented | See §6 |

| Endpoint | Method |
|---|---|
| `/api/leave-requests` | `GET`, `POST` |
| `/api/leave-requests/:id` | `GET` |
| `/api/leave-requests/preview` | `POST` |
| `/api/leave-requests/:id/cancel` | `POST` |
| `/api/balances` | `GET` |

**Every mutating endpoint on the approved surface is a `POST`.** There is no `PUT`, `PATCH` or `DELETE` anywhere in the system.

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

---

## 6. What this document does not decide

| Not decided | Why |
|---|---|
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and allocation, never new rules |
| Any performance target | D-P1-23 records that none is defined |
| Any availability, RTO or RPO target | D-P1-26 records that none is defined |
| The stack | Fixed by D-P1-01 at Requirements Analysis; not re-opened here |
| **The validation library, the ORM, the migration tool** | No approved source names one beyond the NestJS data layer and the approved validation pipe |
| **The request body size limit and field-length ceilings** | SECURITY-05 requires both; no approved value |
| **The default `pageSize` and its maximum** | No approved value |
| **Which sort fields the lists accept** | SRS §2.1 requires sortability; no approved source names a field |
| **A rate limit or debounce on the preview endpoint** | No approved source places one |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **The test runner** | Construction-stage implementation detail |
| **The `fast-check` version** | No dependency file is written at this stage |

---

**End of `tech-stack-decisions.md` for U-4.**
