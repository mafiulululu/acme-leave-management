# Functional Design Plan — U-7 Letters

**Stage:** Construction — Functional Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/functional-design.md`
**Authorized by:** the user's Construction authorization of 2026-12-15 — all nine units, one continuous execution.
**Unit slug:** `u-7-letters` — a directory-placement choice only.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The leave letter — its content, its template resolution and its in-process rendering |
| **Owns** | **C-8** Letters · **C-13** Letter Rendering *(domain rule + integration)* — **wholly, and not split** · **S-7** `LettersService` |
| **Owns the files** | `domain/letter-rules.ts` — named by `components.md` C-13 |
| **Transactions** | *(none)* — read-only, and no PDF is stored (D-P1-15) |
| **Depends on** | U-1, U-2, U-3, **U-4** |
| **Gate F baseline** | 9 stories · 36 acceptance criteria · 36 numbered checkpoints — `unit-of-work-story-map.md` §2, U-7 |
| **Unit boundary conditions** | 13 — `unit-of-work.md` §6.3.7 |
| **Carries** | **Three contradictions between approved documents**, recorded in §3 and **not resolved** — see questions 4, 12 and 13 |

**Step 1 sources read.** `unit-of-work.md` §3.7, §4.2, §5.3, §5.4, §6.3.7 · `unit-of-work-story-map.md` §1.2–§1.6, §2 U-7, §3, §4 · `srs.md` §2.1, §2.3, §2.6, §3.1, §3.3, §3.5, §3.6, §3.7, §4, §4.1, §5, §5.1, §7.2, §8.1 · `components.md` C-8, C-13, C-14, §5, §6, §7.1, §7.2 · `component-methods.md` §1, §1.1–§1.3, §9, §14, §15 · `services.md` §2, §4.7, §5.4, §6.3, §8 · `component-dependency.md` §3.1, §6, §7.5, §9, §11 · `application-design.md` §4.1, §4.3, §4.4, §5.1, §6.7, §8.1.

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
| 1 | Business Logic Modeling | What does `getLetter` do, in order? | The six steps of `services.md` §6.3: **1** `LeaveRequestRepository.findById` · **2** the access check · **3** `LetterRules.defineFields` → the seven fields · **4** `LetterRules.resolveTemplate` → the type's template for the locale, or the generic one · **5** `LetterRules.substitute` → the body, checked for a surviving placeholder · **6** `LetterRenderer.render` → in-process PDF bytes. The response is `application/pdf`. **Nothing is stored** | `services.md` §4.7, §6.3 · `component-methods.md` §9, §14 |
| 2 | Domain Model | What are the **seven** fields? | Employee name · leave type · start date · end date · **total** working days · approval status · approval date. Identical in **both** locales. **No letterhead, address or signature line** (D-P1-14). The manager's comment is **not** among them (D-P1-16) | SRS §3.6 · SR-18 · D-P1-14, D-P1-16 · `unit-of-work.md` §6.3.7 rows 1, 8 |
| 3 | Domain Model | What is the response shape? | `LetterPdf: { bytes: Uint8Array, contentType: 'application/pdf', locale }`. This is the **only** route in the system that returns a non-JSON body | `component-methods.md` §9 · SRS §2.3 · `unit-of-work.md` §6.3.7 row 11 |
| 4 | Business Rules | Who may fetch a letter? | **The approved documents do not agree, and the disagreement is recorded, not resolved.** **The SRS and the unit's own validation requirement say owner-only:** SRS §2.3 lists the access as *"Employee, **owner only**"* with 404 *"if it is another employee's, or if the caller is the HR officer"*; SRS §2.6 names *"Any route that returns another user's letter — Only the owner may access a letter (D-P1-15)"* as an endpoint that does not exist; SR-19 says *"only the owner may access it"*; `unit-of-work.md` §6.3.7 row 3 says *"another user answers 404, and the HR officer answers 404"*. **The design layer says owner-or-team-manager:** `component-methods.md` §9 says *"An employee may fetch their own approved letter. A manager may fetch a letter for a request in their team"*, and `services.md` §6.3's flow names *"access check — owner, or the manager's team"*. **This design follows the SRS and the unit's validation requirement — owner-only — and does not invent a manager entitlement.** The contradiction is carried to the final report as a decision for the user | SRS §2.3, §2.6, §5 SR-19 · D-P1-15 · `unit-of-work.md` §6.3.7 row 3 · `component-methods.md` §9 · `services.md` §6.3 |
| 5 | Business Rules | What does the letter answer when the request is **not approved**? | **404** — the same `NotFoundError` as "does not exist" and as "may not see it". `component-methods.md` §9 lists all three as one `Raises` row: *"the request does not exist, is not approved, or the caller may not see it"*. The letter is generated **from the retained approved request** | `component-methods.md` §9 · SRS §2.3 · SR-19 · `unit-of-work.md` §6.3.7 row 2 |
| 6 | Business Rules | Does an inactive owner's letter widen? | **No — it is the one artefact whose visibility does not widen.** D-P1-42 keeps visibility unchanged and letters owner-only: an employee whose account is deactivated, and whose already-issued token is still effective, can still read **their own** letter — and no one else's | D-P1-42 · SRS §3.1 · `components.md` C-8 · `services.md` §4.7 · `unit-of-work.md` §6.3.7 row 4 |
| 7 | Business Rules | How is the template resolved? | **Exactly one fallback step.** The leave type's template for the locale if it exists; otherwise the **generic** template for that locale (`leave_type_id IS NULL`). There is **no second fallback and no per-field default**. `LeaveTemplate.leave_type_id` is nullable and null means the generic template. The chosen template is **active** (`is_active = true`) | SRS §3.6, §4 REL-9 · `component-methods.md` §14 · `components.md` C-13 · `unit-of-work.md` §6.3.7 row 5 |
| 8 | Business Rules | How is the "at most one generic template per locale" rule enforced? | By a **separate constraint on the null half**, not by the composite unique index. A plain unique index over `(locale, leave_type_id)` treats `NULL` as distinct from every other value, so it would permit several generic templates for one locale. The null-half constraint is stated separately for exactly that reason. Without it, two generic English templates could both be seeded and the render would have no defined way to choose between them | SRS §3.6 · `application-design.md` §4.4 |
| 9 | Business Rules | What guarantees that no placeholder survives? | `LetterRules.substitute` **raises `DomainError` if any placeholder survives**, so a letter can never be served with a raw `{{...}}` in it. The guarantee is enforced in one place, which is what makes it testable. `resolveTemplate` raises `DomainError` when no template exists for the locale, generic or specific; `defineFields` raises `DomainError` when a field the letter requires cannot be produced | SR-18, INV-10 · `component-methods.md` §14 · `unit-of-work.md` §6.3.7 rows 1, 7 |
| 10 | Data Flow | Is the lookup imported or passed in? | **Passed in.** `LetterRules.resolveTemplate(templateRepo: TemplateLookup, leaveTypeId, locale)` takes a narrow `TemplateLookup` interface as a parameter rather than importing a repository. This is the **one place** a domain-side function is given a narrow interface instead of reaching a repository, and it is what keeps the *rule* — which template, in which order — separable from *how* the template is fetched. **It is also what reconciles the file's `domain/` location with constraint 2**, which forbids a file under `domain/` importing the framework, the database or a repository | `component-methods.md` §14 · `component-dependency.md` §11 constraint 2 · D-1 |
| 11 | Data Flow | Does the template hold request data? | **No.** REL-9 and D-P1-14/D-P1-15 fix that the template holds the placeholders — the *source* — and the render substitutes every one of them. The template carries no request data, no letterhead, no address and no signature line | SRS §3.6, §4 REL-9 · `unit-of-work.md` §6.3.7 row 6 |
| 12 | Data Flow | Which reads supply the seven fields? | **The approved `Reads` row does not name them, and this is recorded, not filled.** `services.md` §4.7 lists `getLetter`'s reads as `LeaveRequestRepository.findById`, `LeaveBalanceRepository.find`, `LeaveTemplateRepository.findForType` and `LeaveTemplateRepository.findGeneric`. Of the seven fields, **five** are on the request row — start date, end date, total working days, approval status, approval date. **Employee name** and **leave type** are not on the request row, and **no approved source lists a `UserRepository` or `LeaveTypeRepository` read on this path**. The design therefore records the gap and **invents no read** — see §5 | `services.md` §4.7 · `component-methods.md` §9, §14, §15 · SRS §3.6 |
| 13 | Data Flow | Why does U-7 depend on U-2, and does `getLetter` call C-9? | **`unit-of-work.md` §3.7 says it does; `services.md` §4.7's contract says it does not, and the two are recorded as they stand.** `unit-of-work.md` §3.7 states the cost of keeping C-13 whole: *"U-7 depends on U-2 for C-9's working-day breakdown, which the letter needs to fill its fields."* But the seven fields carry only the **total** working days, which is already on the request row as `working_days`, and `services.md` §4.7's **Calls** row for `getLetter` lists no C-9 method. **No approved source resolves this.** The design reads the letter's total from the request's `working_days` — the approved field — and adds no C-9 call that no contract lists | `unit-of-work.md` §3.7 · `services.md` §4.7 · SRS §3.3, §3.6 · `component-methods.md` §9 |
| 14 | Data Flow | What does `defineFields` take as its second parameter, and does the letter use it? | The approved signature is `defineFields(request: LeaveRequest, balance: LeaveBalanceView | null): LetterFields`. **None of the seven approved fields is a balance figure** — the field set is name, type, start date, end date, total working days, status and approval date. The balance parameter is therefore part of the approved signature and is **not drawn on by any of the seven fields**. The design preserves the signature as approved and records that no field consumes it — it does not remove the parameter and does not add an eighth field | `component-methods.md` §14 · SRS §3.6 · SR-18 |
| 15 | Integration Points | How is the PDF rendered? | **In-process.** The rendering library lives inside the `api/` container. There is no separate renderer process, no network hop and **no fourth container** — D-P1-31's three-container shape is intact, and `component-dependency.md` §9 confirms there is no fourth external dependency. `LetterRenderer.render(body, locale)` is **stateless**: it turns a body into bytes and holds nothing between calls | Q7 answer · D-P1-31 · `component-methods.md` §14 · `services.md` §4.7 · `unit-of-work.md` §6.3.7 row 9 |
| 16 | Integration Points | Is any PDF stored? | **No.** The letter is rendered per request and the bytes are returned and discarded. There is no letter store, and SRS §3.7 excludes the attachment or document store explicitly. Letter generation is therefore **not a transaction** — it is read-only and there is nothing to make atomic | D-P1-15 · SRS §3.7 · `services.md` §5.4 · `unit-of-work.md` §6.3.7 rows 2, 10 |
| 17 | Error Handling | What does the letter path raise? | `NotFoundError` (404) — the request does not exist, is not approved, or the caller may not see it. `DomainError` — a field cannot be produced, no template exists for the locale, or a placeholder survives substitution. `UnauthenticatedError` (401) — no valid credential. **No letter-path method chooses a status code** | `component-methods.md` §1.2, §9, §14 |
| 18 | Business Scenarios | How does the caller choose the language? | `LetterOptions: { locale: 'en' | 'bn' }`, passed as a query parameter — `services.md` §6.3 shows `GET /api/leave-requests/:id/letter?locale=bn`. SRS §3.6 fixes that the locale is *"the language chosen by the employee at generation time (D-P1-14)"*. The two locales are `en` and `bn`, and the bilingual requirement is met by **the template set**, not by a translation step inside the renderer. **No approved source fixes the default when the parameter is absent** — see §5 | SRS §3.6 · D-P1-14 · `component-methods.md` §9, §14 · `services.md` §6.3 |
| 19 | Business Scenarios | Is C-13 split between units? | **No — it is wholly in U-7.** Follow-up 2's answer assigned the **entire** component — `domain/letter-rules.ts` **and** the in-process rendering integration — to U-7. U-2 holds only C-9 … C-12. The benefit recorded is that U-2's purity is literally true under D-1, and the renderer stays with its only consumer, C-8 | Follow-up 2's answer · `unit-of-work.md` §3.7, §6.3.7 row 13 |
| 20 | Frontend Components | Does this unit have UI? | **No.** C-8 and C-13 are `api/` components; the letter download control is in W-2 in U-8. No `frontend-components.md` is produced | `unit-of-work.md` §3.7, §3.8 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `business-logic-model.md` | `getLetter` in full, plus `defineFields`, `resolveTemplate`, `substitute` and `render`; the one-step template fallback; the no-unresolved-placeholder guarantee; and the `TemplateLookup` narrow-interface contract |
| `business-rules.md` | The 13 unit boundary conditions of §6.3.7 as executable checks, traced to SR/INV/REL ids, plus the three recorded contradictions stated in full and left unresolved |
| `domain-entities.md` | `LetterFields` (the seven), `LetterOptions`, `LetterPdf`, `Locale`, `TemplateLookup`, `LeaveTemplate`, and the shared value types this unit consumes |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Whether a manager may fetch a letter for a request in their team** | **A genuine contradiction between approved documents.** The SRS (§2.3, §2.6, SR-19), D-P1-15 and the unit's own validation requirement (§6.3.7 row 3) say **owner-only**; `component-methods.md` §9 and `services.md` §6.3 say **owner or the manager's team**. The design follows the SRS and **reports the conflict for the user's decision** — see question 4 |
| **Which reads supply the employee name and the leave type name** | `services.md` §4.7's approved `Reads` row names no `UserRepository` or `LeaveTypeRepository` read, and the seven fields require both. **No read is invented** — see question 12 |
| **Whether `getLetter` calls C-9** | `unit-of-work.md` §3.7 cites C-9's working-day breakdown as the reason U-7 depends on U-2; `services.md` §4.7's `Calls` row lists no C-9 method, and the only working-day field the letter carries is already on the request row. **No call is invented** — see question 13 |
| **Whether `findForType` / `findGeneric` filter on `is_active`** | SRS §3.6 states the chosen template is active, but no approved source states whether the repository accessor applies that filter or the caller does |
| **The default locale when the query parameter is absent** | No approved value |
| The rendering library | Q7's answer fixes that it is **in-process**; no approved source names the library |
| The file paths of C-8 and S-7 | `unit-of-work.md` §5.3 records that no approved document fixes them. `domain/letter-rules.ts` **is** fixed |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |
