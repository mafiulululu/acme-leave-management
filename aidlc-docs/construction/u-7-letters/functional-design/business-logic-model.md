# Business Logic Model — U-7 Letters

**Stage:** Construction — Functional Design
**Unit:** U-7 Letters
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-7-letters-functional-design-plan.md`
**Owns:** **C-8** Letters · **C-13** Letter Rendering *(domain rule + integration)* — **wholly, and not split** · **S-7** `LettersService`
**Owns the file:** `domain/letter-rules.ts` — named by `components.md` C-13
**Transactions:** *(none)* — read-only, and no PDF is stored (D-P1-15)
**Depends on:** U-1, U-2, U-3, **U-4**
**Carries:** **three contradictions between approved documents**, recorded and **not resolved** — see §9, §10, §11

> This document writes **design**, never **new rules**. Every rule is read from an approved artefact and cited. Where an approved source is silent, the silence is recorded rather than filled.

---

## 1. What this unit is

U-7 is the leave letter — **its content, its template resolution and its in-process rendering**.

| Method | Endpoint | Kind |
|--------|----------|------|
| `getLetter` | `GET /api/leave-requests/:id/letter` | Query — **the only route in the system that returns a non-JSON body** |

| Domain function | Component | Output |
|-----------------|-----------|--------|
| `LetterRules.defineFields(request, balance)` | C-13 | `LetterFields` — the seven named values |
| `LetterRules.resolveTemplate(templateRepo, leaveTypeId, locale)` | C-13 | `LeaveTemplate` |
| `LetterRules.substitute(template, fields)` | C-13 | `string` — the letter body |
| `LetterRenderer.render(body, locale)` | C-13 | `LetterPdf` — the bytes |

**One endpoint. One service method.** No endpoint is served by two services, and no service method serves two endpoints.

**C-13 is wholly in U-7.** Follow-up 2's answer assigned the entire component — `domain/letter-rules.ts` **and** the in-process rendering integration — to U-7. U-2 holds only C-9 … C-12. The benefit recorded is that U-2's purity is literally true under D-1, and the renderer stays with its only consumer, C-8 (`unit-of-work.md` §3.7, §6.3.7 row 13).

---

## 2. `LettersService.getLetter(actor, requestId, options)`

| | |
|---|---|
| **Endpoint** | `GET /api/leave-requests/:id/letter?locale=en\|bn` |
| **Input** | `actor: Actor`, `requestId: RequestId`, `options: LetterOptions` — `{ locale: 'en' \| 'bn' }` |
| **Reads** | `LeaveRequestRepository.findById`, `LeaveBalanceRepository.find`, `LeaveTemplateRepository.findForType`, `LeaveTemplateRepository.findGeneric` |
| **Calls** | `LetterRules.defineFields`, `LetterRules.resolveTemplate`, `LetterRules.substitute`, `LetterRenderer.render` |
| **Transaction** | **None** — read-only, and no PDF is stored (D-P1-15) |
| **Raises** | `NotFoundError` (404) — the request does not exist, is not approved, or the caller may not see it; `DomainError` — a field cannot be produced, no template exists for the locale, or a placeholder survives |
| **Output** | `LetterPdf: { bytes: Uint8Array, contentType: 'application/pdf', locale }` |
| **Success status** | **200** — the response body is `application/pdf` |

### 2.1 The six steps — `services.md` §6.3's sequence

| # | Step | Refusal |
|---|------|---------|
| 1 | `LeaveRequestRepository.findById(requestId)` | — |
| 2 | **The access check** — owner, or the manager's team (see §9) | **404** |
| 3 | `LetterRules.defineFields(request, balance)` → the seven fields | `DomainError` |
| 4 | `LetterRules.resolveTemplate(templateRepo, leaveTypeId, locale)` → the type's template for the locale, or the generic one | `DomainError` |
| 5 | `LetterRules.substitute(template, fields)` → the body, **checked for a surviving placeholder** | `DomainError` |
| 6 | `LetterRenderer.render(body, locale)` → in-process PDF bytes | — |

**Nothing is stored.** The bytes are returned and discarded. There is no letter store, and SRS §3.7 excludes the attachment or document store explicitly (D-P1-15 · SRS §3.7 · `services.md` §4.7, §5.4).

---

## 3. `LetterRules.defineFields(request, balance)` — the seven fields

```
defineFields(request: LeaveRequest, balance: LeaveBalanceView | null): LetterFields
```

### 3.1 The seven approved fields

| # | Field | Source |
|---|-------|--------|
| 1 | **Employee name** | SRS §3.6 · SR-18 |
| 2 | **Leave type** | SRS §3.6 · SR-18 |
| 3 | **Start date** | SRS §3.6 · SR-18 |
| 4 | **End date** | SRS §3.6 · SR-18 |
| 5 | **Total working days** | SRS §3.6 · SR-18 |
| 6 | **Approval status** | SRS §3.6 · SR-18 |
| 7 | **Approval date** | SRS §3.6 · SR-18 |

**Identical in both locales.** The `en` and `bn` renderings carry the same seven fields (`unit-of-work.md` §6.3.7 rows 1, 7).

**No letterhead, address or signature line** (D-P1-14).

**The manager's comment is not among them** (D-P1-16 · SRS §3.6 · `unit-of-work.md` §6.3.7 row 8).

**Raises `DomainError`** when a field the letter requires cannot be produced (`component-methods.md` §14).

### 3.2 The `balance` parameter is part of the approved signature and is not drawn on

**The approved signature is `defineFields(request: LeaveRequest, balance: LeaveBalanceView | null): LetterFields`.** **None of the seven approved fields is a balance figure** — the field set is name, type, start date, end date, total working days, status and approval date.

**The design preserves the signature as approved and records that no field consumes it.** It does not remove the parameter and does not add an eighth field (`component-methods.md` §14 · SRS §3.6 · SR-18). See §11.

---

## 4. `LetterRules.resolveTemplate(templateRepo, leaveTypeId, locale)` — one fallback step

```
resolveTemplate(templateRepo: TemplateLookup, leaveTypeId: LeaveTypeId, locale: Locale): Promise<LeaveTemplate>
```

### 4.1 The algorithm

| # | Step | Refusal |
|---|------|---------|
| 1 | `templateRepo.findForType(leaveTypeId, locale)` — the leave type's template for the locale | — |
| 2 | If it exists, return it | — |
| 3 | Otherwise `templateRepo.findGeneric(locale)` — the generic template for that locale (`leave_type_id IS NULL`) | — |
| 4 | If it exists, return it | — |
| 5 | Otherwise raise `DomainError` — no template exists for the locale, generic or specific | `DomainError` |

**The fallback is exactly one step.** There is **no second fallback and no per-field default** (SRS §3.6 · `component-methods.md` §14 · `components.md` C-13 · `unit-of-work.md` §6.3.7 row 5).

**`LeaveTemplate.leave_type_id` is nullable, and null means the generic template** (SRS §3.6 · REL-9).

**The chosen template is active** — `is_active = true` (SRS §3.6). **No approved source states whether the repository accessor applies that filter or the caller does.** See §12.

### 4.2 Why the null half needs a separate constraint

A plain unique index over `(locale, leave_type_id)` treats `NULL` as distinct from every other value, so it would permit **several** generic templates for one locale. The "at most one generic template per locale" rule is therefore an **explicit, separate constraint on the null case** — not something the composite unique index gives for free. **Without it, two generic English templates could both be seeded and the render would have no defined way to choose between them** (SRS §3.6 · `application-design.md` §4.4).

### 4.3 The lookup is passed in, not imported

**This is the one place a domain-side function is given a narrow interface instead of reaching a repository.** `resolveTemplate` takes a narrow `TemplateLookup` interface as a parameter rather than importing a repository. This keeps the *rule* — which template, in which order — separable from *how* the template is fetched, and it is what reconciles the file's `domain/` location with constraint 2, which forbids a file under `domain/` importing the framework, the database or a repository (`component-methods.md` §14 · `component-dependency.md` §11 constraint 2 · D-1).

---

## 5. `LetterRules.substitute(template, fields)` — the no-unresolved-placeholder guarantee

```
substitute(template: LeaveTemplate, fields: LetterFields): string
```

| | |
|---|---|
| **Input** | `template`, `fields` |
| **Output** | `string` — the letter body |
| **Raises** | `DomainError` — an unresolved placeholder remains |

**`substitute` raises `DomainError` if any placeholder survives**, so a letter can never be served with a raw `{{...}}` in it. **The guarantee is enforced in one place, which is what makes it testable** (SR-18, INV-10 · `component-methods.md` §14 · `unit-of-work.md` §6.3.7 rows 1, 7).

**The template holds the placeholders — the *source* — and the render substitutes every one of them.** The template carries no request data, no letterhead, no address and no signature line (SRS §3.6, §4 REL-9 · D-P1-14, D-P1-15 · `unit-of-work.md` §6.3.7 row 6).

---

## 6. `LetterRenderer.render(body, locale)` — in-process and stateless

```
render(body: string, locale: Locale): Promise<LetterPdf>
```

| | |
|---|---|
| **Input** | `body: string`, `locale: Locale` |
| **Output** | `LetterPdf` — `{ bytes, contentType: 'application/pdf' }` |

**In-process.** The rendering library lives inside the `api/` container. There is **no separate renderer process, no network hop and no fourth container** — D-P1-31's three-container shape is intact, and `component-dependency.md` §9 confirms there is no fourth external dependency (Q7's answer · `component-methods.md` §14 · `services.md` §4.7 · `unit-of-work.md` §6.3.7 row 9).

**Stateless.** It turns a body into bytes and holds nothing between calls.

**No approved source names the rendering library.** See §12.

---

## 7. The template holds no request data

| Rule | Statement | Trace |
|------|-----------|--------|
| The template is the shape | The letter's *shape* is one artefact and its *rendering* is another | SRS §3.6 |
| The placeholders are the source | The render substitutes every one of them | SRS §3.6 · REL-9 |
| No request data | The template carries none | REL-9 · D-P1-14, D-P1-15 |
| No letterhead | Explicitly excluded | D-P1-14 · SRS §3.6 |
| No address | Explicitly excluded | D-P1-14 · SRS §3.6 |
| No signature line | Explicitly excluded | D-P1-14 · SRS §3.6 |
| Bilingual by template set | The bilingual requirement is met by the **template set**, not by a translation step inside the renderer | SRS §3.6 · D-P1-14 |

**This is what makes "no unresolved placeholder" a testable property of one place** (SRS §3.6).

---

## 8. When the request is not approved

**404** — the same `NotFoundError` as "does not exist" and as "may not see it". `component-methods.md` §9 lists all three as one `Raises` row: *"the request does not exist, is not approved, or the caller may not see it"* (SR-19 · SRS §2.3 · `unit-of-work.md` §6.3.7 row 2).

**The letter is generated from the retained approved request** — there is no stored PDF to fetch (D-P1-15).

**The 404 is indistinguishable.** The system does not confirm that the record exists (NFR-13 · SR-14).

---

## 9. Who may fetch a letter — **a contradiction between approved documents, recorded and not resolved**

**The approved documents do not agree.**

| The SRS and the unit's own validation requirement say **owner-only** | The design layer says **owner or the manager's team** |
|---|---|
| SRS §2.3 — the access is *"Employee, **owner only**"*, with 404 *"if the request is not approved, if it is another employee's, or if the caller is the HR officer"* | `component-methods.md` §9 — *"An employee may fetch their own approved letter. **A manager may fetch a letter for a request in their team**"* |
| SRS §2.6 — *"Any route that returns another user's letter — **Only the owner may access a letter (D-P1-15)**"* is named as an endpoint that does not exist | `services.md` §6.3 — the flow's access check is *"owner, **or the manager's team**"* |
| SRS §5 SR-19 — *"only the owner may access it"* | |
| `unit-of-work.md` §6.3.7 row 3 — *"another user answers 404, and the HR officer answers 404"* | |
| D-P1-15 | |

**This design follows the SRS and the unit's own validation requirement — owner-only — and does not invent a manager entitlement.**

**The contradiction is carried to the final report as a decision for the user.** No approved artefact was modified, and no entitlement was added or removed.

### 9.1 The HR officer answers 404 — this one is agreed

**SRS §2.5 states there is no letter endpoint for the HR officer, and a request for a letter as the HR officer answers 404**, exactly as it would for any other employee's record (D-P1-15 · BR-16 · SR-16 · `unit-of-work.md` §6.3.6 row 3, §6.3.7 row 3).

**Every approved source agrees on this.** The disagreement is only about the manager.

### 9.2 An inactive owner's letter does not widen

**D-P1-42 keeps visibility unchanged and letters owner-only: an employee whose account is deactivated, and whose already-issued token is still effective, can still read their own letter — and no one else's.** The letter is the **one artefact whose visibility does not widen** when the account is deactivated (D-P1-42 · SRS §3.1 · `components.md` C-8 · `services.md` §4.7 · `unit-of-work.md` §6.3.7 row 4).

---

## 10. Which reads supply the seven fields — **a gap in the approved contract, recorded and not filled**

**`services.md` §4.7 lists `getLetter`'s reads as `LeaveRequestRepository.findById`, `LeaveBalanceRepository.find`, `LeaveTemplateRepository.findForType` and `LeaveTemplateRepository.findGeneric`.**

| Of the seven fields | Where it comes from |
|---|---|
| Start date | **On the request row** |
| End date | **On the request row** |
| Total working days | **On the request row** — `working_days` |
| Approval status | **On the request row** — `status` |
| Approval date | **On the request row** — `decided_at` |
| **Employee name** | **Not on the request row.** No approved source lists a `UserRepository` read on this path |
| **Leave type** | **Not on the request row.** No approved source lists a `LeaveTypeRepository` read on this path |

**Five of the seven are on the request row. Two are not, and the approved `Reads` row names no accessor that supplies them.**

**The design records the gap and invents no read.** No `UserRepository` or `LeaveTypeRepository` call is added to the contract (`services.md` §4.7 · `component-methods.md` §9, §14, §15 · SRS §3.6). See §12.

---

## 11. Whether `getLetter` calls C-9 — **a contradiction between approved documents, recorded and not resolved**

| `unit-of-work.md` §3.7 says it does | `services.md` §4.7 says it does not |
|---|---|
| *"U-7 depends on U-2 for C-9's working-day breakdown, which the letter needs to fill its fields."* | The **Calls** row for `getLetter` lists `LetterRules.defineFields`, `LetterRules.resolveTemplate`, `LetterRules.substitute` and `LetterRenderer.render` — **no C-9 method** |

**The seven fields carry only the *total* working days, which is already on the request row as `working_days`.** No approved source resolves the two statements.

**The design reads the letter's total from the request's `working_days` — the approved field — and adds no C-9 call that no contract lists.** The contradiction is recorded and carried to the final report (`unit-of-work.md` §3.7 · `services.md` §4.7 · SRS §3.3, §3.6 · `component-methods.md` §9). See §12.

---

## 12. The dependency direction

| Rule | Statement | Trace |
|------|-----------|--------|
| One way | The letter path depends on U-4's request record **one way** | `execution-plan.md` §Multi-Module Coordination · D-P1-15 |
| U-4 never calls the letter path | No accessor on U-4's paths calls `LettersService.getLetter` | `unit-of-work.md` §6.3.7 row 12 · `unit-of-work.md` §6.3.4 |
| U-7 depends on U-4 | It reads the request record U-4 created | `unit-of-work-dependency.md` §4.2–§4.4 · D-UG-02 |
| U-7 runs in wave 4 | After U-4, in the approved build order | D-UG-02 |

---

## 13. The status codes this unit answers

| Condition | Code | Raised by |
|-----------|------|-----------|
| No valid credential | **401** | the route's guard |
| The request does not exist | **404** | `getLetter` |
| The request is not approved | **404** | `getLetter` — the same `NotFoundError` |
| The caller may not see it | **404** | `getLetter` — the same `NotFoundError` |
| A letter requested as `HR_OFFICER` | **404** | `getLetter` |
| A field cannot be produced | — | `LetterRules.defineFields` raises `DomainError` |
| No template exists for the locale | — | `LetterRules.resolveTemplate` raises `DomainError` |
| A placeholder survives substitution | — | `LetterRules.substitute` raises `DomainError` |
| Successful letter | **200** — `application/pdf` | — |

**No letter-path method chooses a status code.** The boundary and C-15 do (`component-methods.md` §1.2, §9, §14).

**The 404 is shared by three distinct reasons**, and all three raise the same `NotFoundError`, so they are indistinguishable to the caller (NFR-13 · SR-14).

---

## 14. What this model does not decide

| Not decided | Why |
|-------------|-----|
| **Whether a manager may fetch a letter for a request in their team** | **A genuine contradiction between approved documents.** The SRS (§2.3, §2.6, SR-19), D-P1-15 and the unit's own validation requirement (§6.3.7 row 3) say **owner-only**; `component-methods.md` §9 and `services.md` §6.3 say **owner or the manager's team**. The design follows the SRS and **reports the conflict for the user's decision** — see §9 |
| **Which reads supply the employee name and the leave type name** | `services.md` §4.7's approved `Reads` row names no `UserRepository` or `LeaveTypeRepository` read, and the seven fields require both. **No read is invented** — see §10 |
| **Whether `getLetter` calls C-9** | `unit-of-work.md` §3.7 cites C-9's working-day breakdown as the reason U-7 depends on U-2; `services.md` §4.7's `Calls` row lists no C-9 method, and the only working-day field the letter carries is already on the request row. **No call is invented** — see §11 |
| **What `DomainError` maps to on this path** | `component-methods.md` §1.2's typed-error table does not list `DomainError`. The three `DomainError` raisers here — a field that cannot be produced, no template for the locale, a surviving placeholder — are **not** mapped to a status code by any approved source |
| **Whether `findForType` / `findGeneric` filter on `is_active`** | SRS §3.6 states the chosen template is active, but no approved source states whether the repository accessor applies that filter or the caller does |
| **The default locale when the query parameter is absent** | No approved value |
| The rendering library | Q7's answer fixes that it is **in-process**; no approved source names the library |
| The file paths of C-8 and S-7 | `unit-of-work.md` §5.3 records that no approved document fixes them. `domain/letter-rules.ts` **is** fixed |
| The test-runner choice | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `business-logic-model.md` for U-7.**
