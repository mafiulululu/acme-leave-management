# Tech Stack Decisions — U-7 Letters

**Stage:** Construction — NFR Requirements
**Unit:** U-7 Letters
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-7-letters-nfr-requirements-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-7-letters/nfr-requirements/nfr-requirements.md`

> This document records **the stack this unit runs on and why**, and **the PBT-09 framework selection**. It creates no requirement, no decision and no target. The approved SRS is **not modified** to carry anything recorded here.

---

## 1. The stack this unit runs on

| Layer | Choice | Source |
|---|---|---|
| **Language** | TypeScript | D-P1-01 |
| **Framework** | Node.js (NestJS) in `api/` | D-P1-01 |
| **Database** | PostgreSQL, reached through U-1's repositories — **read only** | D-P1-01 · SRS §1.1, §7.1 |
| **Where the renderer lives** | **Inside the `api/` container** — in-process | D-P1-31 · `component-dependency.md` §9 · `component-methods.md` §14 |
| **The rendering library** | **Not fixed by any approved source, and none is invented** | See §6 |
| **Write accessor** | **None.** No transaction, no store, no queue | D-P1-15 · `services.md` §4.7, §5.4 |

**The stack is not chosen at this stage and is not re-opened here.** D-P1-01 fixed it at Requirements Analysis.

---

## 2. Why the renderer is in-process — a topology fact, not a target

| Fact | Source |
|---|---|
| **The letter is rendered per request and the bytes are returned and discarded** — there is no letter store, no queue and no batch | D-P1-15 · SRS §3.7 · `services.md` §4.7, §5.4 |
| **There are exactly three containers** — `web`, `api`, PostgreSQL — and **no fourth** | D-P1-01, D-P1-31 |
| **Rendering is in-process**: no network hop and no separate renderer process, which is what keeps the three-container shape intact | D-P1-31 · `component-dependency.md` §9 |
| **`LetterRenderer.render(body, locale)` turns a body into bytes and holds nothing between calls** — no cache, no warm-up and no worker pool is specified by any approved source, and none is invented | `component-methods.md` §14 · `services.md` §4.7 |
| **This is a topology fact, not a performance target.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |

**The in-process shape is fixed. The library that implements it is not named by any approved source, and none is invented here.** The library must support `application/pdf` output and the **Bangla script rendering** the bilingual obligation requires (NFR-14 · SRS §2.3, §3.6).

---

## 3. The unit's structural choice — the template set, not a translation step

| Decision | Position | Source |
|---|---|---|
| **Bilingual output is delivered by the template set** | The two locales are `en` and `bn`; the caller chooses through `LetterOptions: { locale: 'en' \| 'bn' }`, passed as a query parameter. **There is no translation step inside the renderer** | NFR-14 · SRS §3.6 · D-P1-14 · `component-methods.md` §9, §14 · `services.md` §6.3 |
| **There is exactly one fallback step** | `resolveTemplate` takes the leave type's template for the locale, otherwise the generic one — **no second fallback and no per-field default** — and raises `DomainError` when neither exists | `component-methods.md` §14 · SRS §3.6, §4 REL-9 · `unit-of-work.md` §6.3.7 rows 5, 7 |
| **The template holds placeholders only** | It carries no request data, no letterhead, no address and no signature line | REL-9 · D-P1-14, D-P1-15 · `component-methods.md` §14 |
| **A letter can never be served half-filled** | `LetterRules.substitute` **raises `DomainError` if any placeholder survives**, so a raw `{{...}}` can never reach the caller. The guarantee is enforced in one place, which is what makes it testable | SR-18, INV-10 · `component-methods.md` §14 · `unit-of-work.md` §6.3.7 rows 1, 6, 7 |
| **The seven fields are the whole content** | Employee name, leave type, start date, end date, **total** working days, approval status, approval date — identical in **both** locales. The manager's comment is never among them | SRS §3.6 · SR-18 · D-P1-14, D-P1-16 |

**Why it matters.** The mentor's fourth-incident class of defect is an artefact that reaches the user with an unfilled placeholder in it. This unit's structure makes that state unreachable: the substitution raises rather than returning a partial document.

---

## 4. The deliverable this unit contributes — its own endpoint contract

| Aspect | Position | Source |
|---|---|---|
| **The document** | The shared OpenAPI document authored by U-3 under D-UG-01 | D-UG-01 · NFR-01 |
| **This unit's contribution** | The path, method, access rule, status codes and response for its **one** endpoint — including the `locale` query parameter and the `application/pdf` response | `unit-of-work-dependency.md` §3.3 · `services.md` §6.3 |
| **The file path** | **Not fixed by any approved decision**, and none is invented | See §6 |

| Endpoint | Method |
|---|---|
| `/api/leave-requests/:id/letter` | `GET` |

**This is the only route in the system that returns a non-JSON body.** `LetterPdf: { bytes: Uint8Array, contentType: 'application/pdf', locale }` is the response contract (`component-methods.md` §9 · SRS §2.3 · `unit-of-work.md` §6.3.7 row 11).

**The access rule this unit's contract carries is not settled.** SRS §2.3, §2.6, §5 SR-19, D-P1-15 and `unit-of-work.md` §6.3.7 row 3 say **owner only**; `component-methods.md` §9 and `services.md` §6.3 say **owner or the manager's team**. The design follows the SRS and reports the conflict — **Open Item 27 item 1, the user's call**.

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

### 5.5 This unit's own PBT surface — PBT-02 lives here

| Rule | What it requires at this unit |
|---|---|
| **PBT-02** Round-trip properties | The letter is **template rendering with structured input**, which the rule names explicitly. A rendered letter filled from a request must render back to the same fields, **including Bangla text**. The property is a structural guard against the fourth incident — a letter that rendered *"Dear {{name}}"* because the template was never filled |
| **PBT-10** Complementary testing strategy | The property **complements, never replaces**, the named example-based tests. Every acceptance criterion and edge case keeps at least one test named after it |

**The obligation is recorded here; the property itself is Code Generation work.** PBT-09 binds at this stage regardless, because the framework selection is a project-level obligation.

---

## 6. What this document does not decide

| Not decided | Why |
|---|---|
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and allocation, never new rules |
| Any performance target | D-P1-23 records that none is defined |
| Any availability, RTO or RPO target | D-P1-26 records that none is defined |
| The stack | Fixed by D-P1-01 at Requirements Analysis; not re-opened here |
| **The rendering library** | The in-process topology is fixed; **no approved source names the library**, and none is invented |
| **Whether a manager may fetch a letter for a request in their team** | A genuine contradiction between approved documents — Open Item 27 item 1; **the user's call** |
| **What `DomainError` maps to on the letter path** | `component-methods.md` §1.2's typed-error table does not list it — Open Item 27 item 2 |
| **Which reads supply the employee name and the leave type name** | `services.md` §4.7's approved `Reads` row names no `UserRepository` or `LeaveTypeRepository` read, and two of the seven fields require them — Open Item 27 item 3 |
| **Whether `getLetter` calls C-9** | `unit-of-work.md` §3.7 cites C-9 as the reason U-7 depends on U-2, but `services.md` §4.7's `Calls` row lists no C-9 method — Open Item 27 item 4 |
| **The default locale when the query parameter is absent** | No approved value |
| **Whether `findForType` / `findGeneric` filter on `is_active`** | SRS §3.6 states the chosen template is active, but no approved source states whether the accessor applies that filter or the caller does |
| **An escaping rule for a field value containing placeholder syntax** | No approved source states one |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **The test runner** | Construction-stage implementation detail |
| **The `fast-check` version** | No dependency file is written at this stage |

---

**End of `tech-stack-decisions.md` for U-7.**
