# Business Rules — U-7 Letters

**Stage:** Construction — Functional Design
**Unit:** U-7 Letters
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-7-letters-functional-design-plan.md`

> Every rule below is **read from an approved artefact**. Nothing here creates a requirement, an invariant or a field. The unit boundary conditions are `unit-of-work.md` §6.3.7, carried verbatim as executable checks.

---

## 1. The unit boundary conditions — as executable checks

`unit-of-work.md` §6.3.7 states thirteen. Each is restated here as a check that can be verified, with its trace.

| # | Boundary condition (approved) | The executable check | Traces to |
|---|-------------------------------|----------------------|-----------|
| 1 | The letter contains **exactly seven fields**, identical in both languages, and no unresolved placeholder ever appears | `LetterFields` carries exactly seven named values; the `en` and `bn` renderings carry the same seven; `substitute` raises `DomainError` if any `{{...}}` survives | SR-18 · INV-10 · D-P1-14 · `component-methods.md` §14 |
| 2 | The letter is generated **on demand** from the retained approved request; **no PDF copy is stored** at approval time | After any number of approvals, no letter row and no stored PDF exists; every fetch re-renders from the request | SR-19 · D-P1-15 · SRS §3.7 |
| 3 | The letter is **owner-only** — another user answers **404**, and the HR officer answers **404** | A letter fetched by anyone other than the request's employee answers 404; a letter fetched as `HR_OFFICER` answers 404. **The manager entitlement is contradicted by the design layer — see §7** | SR-19 · SR-16 · NFR-13 · D-P1-15 · SRS §2.3, §2.5, §2.6 |
| 4 | The letter stays owner-only even when the owner is inactive and the session still works — the one artefact whose visibility does **not** widen | An inactive owner with an effective token still fetches **their own** letter and nobody else's | D-P1-42 · SRS §3.1 · `components.md` C-8 · `services.md` §4.7 |
| 5 | The template is selected by **locale**, preferring the leave-type-specific template and falling back to the **generic** template for that locale; `LeaveTemplate.leave_type_id` is nullable and null means the generic template | `resolveTemplate` tries `findForType` first, then `findGeneric`, and raises `DomainError` when neither exists; no second fallback and no per-field default | REL-9 · SRS §3.6 · `component-methods.md` §14 · `components.md` C-13 |
| 6 | The template holds **no** request data | The `LeaveTemplate.body` column contains placeholders only — no request field, no letterhead, no address, no signature line | REL-9 · D-P1-14, D-P1-15 |
| 7 | The rendered letter contains no `{{...}}`; the `en` and `bn` renderings carry the same seven fields | A rendered body matches no `{{…}}` pattern, and the two locales' field sets are equal | SR-18 · INV-10 · `component-methods.md` §14 |
| 8 | The manager's comment is **not** in the letter | `manager_comment` is on the request row and is absent from all seven letter fields | SR-10 · D-P1-16 · SRS §3.6 |
| 9 | The renderer is **in-process** — no separate process, no network hop, no fourth container | `LetterRenderer.render` runs inside the `api/` container; the container count stays at three | Q7's answer · D-P1-31 · `component-dependency.md` §9 |
| 10 | Letter generation is **not** a transaction — read-only, and no PDF is stored | `getLetter` opens no transaction, writes no row and stores no bytes | `services.md` §5.4 · D-P1-15 · `component-dependency.md` constraint 10 |
| 11 | The letter endpoint is the **only** route that returns a non-JSON body | `GET /api/leave-requests/:id/letter` answers `application/pdf`; every other route answers JSON | SRS §2.3 · `component-methods.md` §9 |
| 12 | The letter path depends on U-4's request record **one way**; U-4 never calls the letter path | No accessor on U-4's paths calls `LettersService.getLetter`; U-7 reads the request U-4 created | `execution-plan.md` §Multi-Module Coordination · D-P1-15 · `unit-of-work.md` §6.3.4 |
| 13 | C-13 is **wholly** in U-7, including `domain/letter-rules.ts` and the in-process rendering integration — it is not split | `domain/letter-rules.ts` and the rendering integration are both owned by U-7; U-2 holds only C-9 … C-12 | Follow-up 2's answer · `unit-of-work.md` §3.7 |

---

## 2. The seven-field rule

| Rule | Statement | Trace |
|------|-----------|--------|
| Exactly seven | Employee name · leave type · start date · end date · total working days · approval status · approval date | SRS §3.6 · SR-18 |
| Identical in both locales | The `en` and `bn` renderings carry the same seven fields | SRS §3.6 · D-P1-14 · `unit-of-work.md` §6.3.7 rows 1, 7 |
| No letterhead | Explicitly excluded | D-P1-14 · SRS §3.6 |
| No address | Explicitly excluded | D-P1-14 · SRS §3.6 |
| No signature line | Explicitly excluded | D-P1-14 · SRS §3.6 |
| **No manager comment** | The comment is on the request, never in the letter | SR-10 · D-P1-16 |
| No eighth field | `defineFields` produces seven and no more | SRS §3.6 · `component-methods.md` §14 |
| Bilingual by template set | The bilingual requirement is met by the **template set**, not by a translation step inside the renderer | SRS §3.6 · D-P1-14 |

**The `balance` parameter of `defineFields` is part of the approved signature and is drawn on by none of the seven fields.** The design preserves the signature as approved; it does not remove the parameter and does not add an eighth field. See §10.

---

## 3. The template-resolution rules

### 3.1 Exactly one fallback step

| Order | Try | On miss |
|-------|-----|---------|
| 1 | The leave type's template for the locale — `findForType(leaveTypeId, locale)` | fall through |
| 2 | The **generic** template for that locale — `findGeneric(locale)`, the `leave_type_id IS NULL` row | raise `DomainError` |

**There is no second fallback and no per-field default** (SRS §3.6 · `component-methods.md` §14 · `components.md` C-13).

### 3.2 Null means the generic template

`LeaveTemplate.leave_type_id` is **nullable**, and **null means the generic template for that locale** (SRS §3.6 · REL-9).

### 3.3 The chosen template is active

The selected template has `is_active = true` (SRS §3.6). **No approved source states whether the repository accessor applies that filter or the caller does.** See §11.

### 3.4 The null half needs its own constraint

A plain unique index over `(locale, leave_type_id)` treats `NULL` as distinct from every other value, so it would permit **several** generic templates for one locale. The "at most one generic template per locale" rule is therefore an **explicit, separate constraint on the null case** — not something the composite unique index gives for free.

| `locale` | `leave_type_id` | What it is | Allowed |
|----------|-----------------|------------|---------|
| `en` | `null` | The generic English template | ✅ |
| `en` | *Annual Leave* | The English template for Annual Leave | ✅ |
| `en` | *Sick Leave* | The English template for Sick Leave | ✅ |
| `en` | *Sick Leave* *(again)* | A second English Sick Leave template | ❌ **duplicate — refused** |
| `en` | `null` *(again)* | A second generic English template | ❌ **duplicate — refused** |

**Without the null-half constraint, two generic English templates could both be seeded and the render would have no defined way to choose between them** (SRS §3.6 · `application-design.md` §4.4).

### 3.5 The lookup is passed in, not imported

`resolveTemplate(templateRepo: TemplateLookup, leaveTypeId, locale)` takes a narrow `TemplateLookup` interface as a **parameter** rather than importing a repository. This is **the one place a domain-side function is given a narrow interface instead of reaching a repository**, and it is what reconciles `domain/letter-rules.ts`'s location with constraint 2, which forbids a file under `domain/` importing the framework, the database or a repository (D-1 · `component-methods.md` §14 · `component-dependency.md` §11 constraint 2).

---

## 4. The no-unresolved-placeholder rule

**`LetterRules.substitute` raises `DomainError` if any placeholder survives**, so a letter can never be served with a raw `{{...}}` in it.

| Rule | Statement | Trace |
|------|-----------|--------|
| Enforced in one place | The guarantee lives in `substitute` and nowhere else, which is what makes it testable | SR-18 · INV-10 · `component-methods.md` §14 |
| The placeholders are the source | The template holds the placeholders; the render substitutes every one of them | SRS §3.6 · REL-9 |
| The template holds no request data | No request field, no letterhead, no address, no signature line | REL-9 · D-P1-14, D-P1-15 |
| Both locales are checked | The `en` and `bn` renderings carry the same seven fields and neither leaves a placeholder | SR-18 · INV-10 · `unit-of-work.md` §6.3.7 row 7 |

**This is what makes "no unresolved placeholder" a testable property of one place rather than an aspiration spread across the renderer** (SRS §3.6).

---

## 5. The rendering rules

| Rule | Statement | Trace |
|------|-----------|--------|
| In-process | The rendering library lives inside the `api/` container | Q7's answer · `component-methods.md` §14 |
| No separate process | No renderer service, no network hop | Q7's answer · D-P1-31 |
| No fourth container | D-P1-31's three-container shape is intact | D-P1-31 · `component-dependency.md` §9 |
| Stateless | `render(body, locale)` turns a body into bytes and holds nothing between calls | `component-methods.md` §14 |
| Nothing stored | The bytes are returned and discarded; there is no letter store | D-P1-15 · SRS §3.7 |
| Not a transaction | Read-only, and nothing to make atomic | `services.md` §5.4 · `unit-of-work.md` §6.3.7 row 10 |
| The only non-JSON body | This is the only route in the system that answers a non-JSON body | SRS §2.3 · `unit-of-work.md` §6.3.7 row 11 |

**No approved source names the rendering library.** See §11.

---

## 6. The 404 rules

| Condition | Code | Raised by |
|-----------|------|-----------|
| The request does not exist | **404** | `getLetter` |
| The request is **not approved** | **404** | `getLetter` — the same `NotFoundError` |
| The caller may not see it | **404** | `getLetter` — the same `NotFoundError` |
| A letter requested as `HR_OFFICER` | **404** | `getLetter` |
| No valid credential | **401** | the route's guard |
| Successful letter | **200** — `application/pdf` | — |

**`component-methods.md` §9 lists the first three as one `Raises` row**: *"the request does not exist, is not approved, or the caller may not see it"*.

**The three are indistinguishable to the caller**, so the system does not confirm that the record exists (NFR-13 · SR-14).

**The letter is generated from the retained approved request** — there is no stored PDF to fetch (D-P1-15 · SR-19).

---

## 7. The letter entitlement — **a contradiction between approved documents, recorded and not resolved**

### 7.1 The disagreement

| The SRS and the unit's own validation requirement say **owner-only** | The design layer says **owner or the manager's team** |
|---|---|
| SRS §2.3 — access is *"Employee, **owner only**"*, with 404 *"if the request is not approved, if it is another employee's, or if the caller is the HR officer"* | `component-methods.md` §9 — *"An employee may fetch their own approved letter. **A manager may fetch a letter for a request in their team**"* |
| SRS §2.6 — *"Any route that returns another user's letter — **Only the owner may access a letter (D-P1-15)**"* is named as an endpoint that **does not exist** | `services.md` §6.3 — the flow's access check is *"owner, **or the manager's team**"* |
| SRS §5 SR-19 — *"only the owner may access it"* | |
| `unit-of-work.md` §6.3.7 row 3 — *"another user answers 404, and the HR officer answers 404"* | |
| D-P1-15 | |

### 7.2 What this design does

**It follows the SRS and the unit's own validation requirement — owner-only — and invents no manager entitlement.**

**It does not modify any approved artefact, and it does not resolve the contradiction.** The conflict is carried to the final report as a decision for the user.

### 7.3 The HR officer — agreed by every source

**SRS §2.5 states there is no letter endpoint for the HR officer, and a request for a letter as the HR officer answers 404**, exactly as it would for any other employee's record (D-P1-15 · BR-16 · SR-16 · `unit-of-work.md` §6.3.6 row 3, §6.3.7 row 3).

**Every approved source agrees on this.** The disagreement is only about the manager.

### 7.4 An inactive owner's letter does not widen

**D-P1-42 keeps visibility unchanged and letters owner-only: an employee whose account is deactivated, and whose already-issued token is still effective, can still read their own letter — and no one else's.** The letter is **the one artefact whose visibility does not widen** when the account is deactivated (D-P1-42 · SRS §3.1 · `components.md` C-8 · `services.md` §4.7 · `unit-of-work.md` §6.3.7 row 4).

---

## 8. Which reads supply the seven fields — **a gap in the approved contract**

`services.md` §4.7 lists `getLetter`'s **Reads** as `LeaveRequestRepository.findById`, `LeaveBalanceRepository.find`, `LeaveTemplateRepository.findForType` and `LeaveTemplateRepository.findGeneric`.

| Field | Where it comes from |
|-------|---------------------|
| Start date | **On the request row** |
| End date | **On the request row** |
| Total working days | **On the request row** — `working_days` |
| Approval status | **On the request row** — `status` |
| Approval date | **On the request row** — `decided_at` |
| **Employee name** | **Not on the request row.** No approved source lists a `UserRepository` read on this path |
| **Leave type** | **Not on the request row.** No approved source lists a `LeaveTypeRepository` read on this path |

**Five of the seven are on the request row. Two are not, and the approved `Reads` row names no accessor that supplies them.**

**No read is invented.** No `UserRepository` or `LeaveTypeRepository` call is added to the contract (`services.md` §4.7 · `component-methods.md` §9, §14, §15 · SRS §3.6). See §11.

---

## 9. Whether `getLetter` calls C-9 — **a contradiction between approved documents**

| `unit-of-work.md` §3.7 says it does | `services.md` §4.7 says it does not |
|---|---|
| *"U-7 depends on U-2 for C-9's working-day breakdown, which the letter needs to fill its fields."* | The **Calls** row for `getLetter` lists `defineFields`, `resolveTemplate`, `substitute` and `render` — **no C-9 method** |

**The seven fields carry only the *total* working days, which is already on the request row as `working_days`.**

**The design reads the letter's total from the request's `working_days` — the approved field — and adds no C-9 call that no contract lists.** No approved source resolves the two statements, and none is invented (`unit-of-work.md` §3.7 · `services.md` §4.7 · SRS §3.3, §3.6 · `component-methods.md` §9). See §11.

---

## 10. The `defineFields` balance parameter

**The approved signature is `defineFields(request: LeaveRequest, balance: LeaveBalanceView | null): LetterFields`.**

**None of the seven approved fields is a balance figure.** The field set is employee name, leave type, start date, end date, total working days, approval status and approval date.

| What the design does | What it does not do |
|---|---|
| Preserves the signature exactly as approved | Does not remove the parameter |
| Records that no field consumes it | Does not add an eighth field |

**`services.md` §4.7's `Reads` row does list `LeaveBalanceRepository.find` on this path** — the read is in the approved contract, and the parameter is in the approved signature. The design records only that **no approved field draws on it** (`component-methods.md` §14 · SRS §3.6 · SR-18 · `services.md` §4.7).

---

## 11. What this document does not decide

| Not decided | Why |
|-------------|-----|
| **Whether a manager may fetch a letter for a request in their team** | **A genuine contradiction between approved documents.** The SRS (§2.3, §2.6, SR-19), D-P1-15 and the unit's own validation requirement (§6.3.7 row 3) say **owner-only**; `component-methods.md` §9 and `services.md` §6.3 say **owner or the manager's team**. The design follows the SRS and **reports the conflict for the user's decision** — see §7 |
| **Which reads supply the employee name and the leave type name** | `services.md` §4.7's approved `Reads` row names no `UserRepository` or `LeaveTypeRepository` read, and the seven fields require both. **No read is invented** — see §8 |
| **Whether `getLetter` calls C-9** | `unit-of-work.md` §3.7 cites C-9's working-day breakdown as the reason U-7 depends on U-2; `services.md` §4.7's `Calls` row lists no C-9 method, and the only working-day field the letter carries is already on the request row. **No call is invented** — see §9 |
| **What `DomainError` maps to on this path** | `component-methods.md` §1.2's typed-error table does not list `DomainError`. The three `DomainError` raisers here — a field that cannot be produced, no template for the locale, a surviving placeholder — are **not** mapped to a status code by any approved source |
| **Whether `findForType` / `findGeneric` filter on `is_active`** | SRS §3.6 states the chosen template is active, but no approved source states whether the repository accessor applies that filter or the caller does |
| **The default locale when the query parameter is absent** | No approved value |
| The rendering library | Q7's answer fixes that it is **in-process**; no approved source names the library |
| The file paths of C-8 and S-7 | `unit-of-work.md` §5.3 records that no approved document fixes them. `domain/letter-rules.ts` **is** fixed |
| The test-runner choice | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `business-rules.md` for U-7.**
