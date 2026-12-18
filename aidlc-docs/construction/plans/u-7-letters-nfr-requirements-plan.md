# NFR Requirements Plan — U-7 Letters

**Stage:** Construction — NFR Requirements
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-requirements.md`
**Authorized by:** the user's NFR Requirements authorization of 2026-12-15 — all nine units, one continuous execution.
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
| **Carries** | **Three contradictions between approved documents**, recorded and **not resolved** — Open Item 27 items 1, 3 and 4 |
| **The NFR weight this unit carries** | **Rendering, bilingual output and document integrity.** It is the only route that returns a non-JSON body, the only in-process third-party integration, the owner of the Bangla/English obligation, and the unit where the round-trip property (PBT-02) lives |

**Step 1 sources read.** `aidlc-docs/construction/u-7-letters/functional-design/business-logic-model.md`, `business-rules.md`, `domain-entities.md` · `requirements.md` §5, §6.1–§6.4, §8, §9 · `srs.md` §2.1, §2.3, §3.1, §3.3, §3.5, §3.6, §3.7, §4, §4.1, §5, §7.1–§7.4 · `execution-plan.md` NFR Requirements rationale · `aidlc-state.md` SECURITY-01…15, PBT-01…10, Open Item 27.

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
| 1 | Scalability Requirements | What load does letter generation carry? | The approved scope is **~120 employees and 8 managers** (D-P1-23). The letter is rendered **per request and the bytes are returned and discarded** — there is no letter store, no queue and no batch. **No approved source states a generation rate, a concurrency ceiling or a document-size limit**, and none is invented | D-P1-23 · D-P1-15 · SRS §3.7 · `services.md` §4.7, §5.4 · `u-7-…-functional-design-plan.md` Q16 |
| 2 | Scalability Requirements | Is anything stored that could grow? | **No.** No PDF is stored; the template holds only the placeholders. SRS §3.7 excludes the attachment or document store explicitly, so there is no growth surface | D-P1-15 · SRS §3.6, §3.7 · REL-9 · `u-7-…-functional-design-plan.md` Q11, Q16 |
| 3 | Performance Requirements | What performance target does the unit carry? | **None.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. Rendering is **in-process** — no network hop, no separate renderer process and **no fourth container** — which is a topology fact, not a target | D-P1-23 · D-P1-31 · `component-dependency.md` §9 · `u-7-…-functional-design-plan.md` Q15 |
| 4 | Performance Requirements | Is rendering stateless? | **Yes.** `LetterRenderer.render(body, locale)` turns a body into bytes and **holds nothing between calls**. No cache, no warm-up and no worker pool is specified by any approved source, and none is invented | `component-methods.md` §14 · `services.md` §4.7 · `u-7-…-functional-design-plan.md` Q15 |
| 5 | Availability Requirements | What happens when no template exists for the locale? | `resolveTemplate` raises **`DomainError`** — there is exactly **one fallback step** (the leave type's template for the locale, otherwise the generic one), and **no second fallback and no per-field default**. **What `DomainError` maps to as a status code is not listed in `component-methods.md` §1.2's typed-error table** — Open Item 27 item 2, not resolved here | `component-methods.md` §14, §1.2 · SRS §3.6, §4 REL-9 · `unit-of-work.md` §6.3.7 rows 5, 7 · `u-7-…-functional-design-plan.md` Q7, Q9 · Open Item 27 |
| 6 | Availability Requirements | What guarantees a letter is never served half-filled? | `LetterRules.substitute` **raises `DomainError` if any placeholder survives**, so a letter can never be served with a raw `{{...}}` in it. The guarantee is enforced in one place, which is what makes it testable. `defineFields` raises `DomainError` when a field the letter requires cannot be produced | SR-18, INV-10 · `component-methods.md` §14 · `unit-of-work.md` §6.3.7 rows 1, 7 · `u-7-…-functional-design-plan.md` Q9 |
| 7 | Security Requirements | Who may fetch a letter? | **The approved documents do not agree, and the disagreement is recorded, not resolved.** SRS §2.3, §2.6, SR-19, D-P1-15 and `unit-of-work.md` §6.3.7 row 3 say **owner only**; `component-methods.md` §9 and `services.md` §6.3 say **owner or the manager's team**. The design follows the SRS — owner-only — and reports the conflict. **Open Item 27 item 1, the user's call** | SRS §2.3, §2.6, §5 SR-19 · D-P1-15 · `unit-of-work.md` §6.3.7 row 3 · `component-methods.md` §9 · `services.md` §6.3 · `u-7-…-functional-design-plan.md` Q4 · Open Item 27 |
| 8 | Security Requirements | What does the letter answer when the request is not approved? | **404** — the same `NotFoundError` as "does not exist" and as "may not see it". `component-methods.md` §9 lists all three as one `Raises` row. The letter is generated **from the retained approved request** | `component-methods.md` §9 · SRS §2.3 · SR-19 · `unit-of-work.md` §6.3.7 row 2 · `u-7-…-functional-design-plan.md` Q5 |
| 9 | Security Requirements | Does an inactive owner's letter widen? | **No — it is the one artefact whose visibility does not widen.** D-P1-42 keeps visibility unchanged and letters owner-only: an employee whose account is deactivated, and whose already-issued token is still effective, can still read **their own** letter — and no one else's | D-P1-42 · SRS §3.1 · `components.md` C-8 · `services.md` §4.7 · `unit-of-work.md` §6.3.7 row 4 · `u-7-…-functional-design-plan.md` Q6 |
| 10 | Security Requirements | What personal data does the letter carry? | The **seven** fields — employee name, leave type, start date, end date, **total** working days, approval status, approval date — identical in **both** locales. **No letterhead, address or signature line** (D-P1-14), and the **manager's comment is never among them** (D-P1-16). The letter is generated on demand and **never stored**, so it is not a retention surface | SRS §3.6 · SR-18 · D-P1-14, D-P1-16 · `unit-of-work.md` §6.3.7 rows 1, 8 · `u-7-…-functional-design-plan.md` Q2 |
| 11 | Security Requirements | Does the rendering library carry a supply-chain obligation? | **Yes.** NFR-22 — packages with no known high or critical security holes, and the lock file committed. SECURITY-10 additionally requires exact versions or lock files, a configured dependency vulnerability scanner, official or verified registries only, and **no `latest` tags**. **The rendering library itself is not named by any approved source and none is invented** | NFR-22 · SECURITY-10 · `u-7-…-functional-design-plan.md` Q15, §5 |
| 12 | Security Requirements | Is the substitution safe against template injection? | The template holds **placeholders only** — it carries no request data, no letterhead, no address and no signature line. The render substitutes every placeholder and `substitute` **raises if any survives**. **No approved source states an escaping rule for a field value that itself contains placeholder syntax**, and none is invented — recorded as an open parameter | REL-9 · D-P1-14, D-P1-15 · `component-methods.md` §14 · `unit-of-work.md` §6.3.7 row 6 · `u-7-…-functional-design-plan.md` Q11 |
| 13 | Tech Stack Selection | What is the stack at this unit? | **Node.js (NestJS) in `api/`** by D-P1-01. The rendering library lives **inside the `api/` container** — in-process, no separate renderer process, no network hop and **no fourth container**, so D-P1-31's three-container shape is intact | D-P1-01 · D-P1-31 · `component-dependency.md` §9 · `component-methods.md` §14 · `u-7-…-functional-design-plan.md` Q15 |
| 14 | Tech Stack Selection | Which rendering library? | **Not fixed.** Q7's answer fixes that rendering is **in-process**; **no approved source names the library**, and none is invented. The library must support the `application/pdf` output and Bangla script rendering the bilingual obligation requires | `u-7-…-functional-design-plan.md` Q15, §5 · NFR-14 · SRS §2.3, §3.6 |
| 15 | Tech Stack Selection | Which property-based testing framework? | **`fast-check`**, per PBT-09's JavaScript/TypeScript entry, integrated with the project's existing test runner. Recorded in this unit's `tech-stack-decisions.md`. The runner itself remains a Construction-stage implementation detail | PBT-09 · D-P1-01 · `execution-plan.md` NFR Requirements rationale |
| 16 | Reliability Requirements | What is the failure contract on the letter path? | `NotFoundError` (**404**) — the request does not exist, is not approved, or the caller may not see it. `DomainError` — a field cannot be produced, no template exists for the locale, or a placeholder survives substitution. `UnauthenticatedError` (**401**) — no valid credential. **No letter-path method chooses a status code** | `component-methods.md` §1.2, §9, §14 · `u-7-…-functional-design-plan.md` Q17 |
| 17 | Reliability Requirements | What is the response shape, and is it the only non-JSON body? | `LetterPdf: { bytes: Uint8Array, contentType: 'application/pdf', locale }`. This is **the only route in the system that returns a non-JSON body**, which is why the response contract is recorded here rather than in a shared type | `component-methods.md` §9 · SRS §2.3 · `unit-of-work.md` §6.3.7 row 11 · `u-7-…-functional-design-plan.md` Q3 |
| 18 | Maintainability Requirements | What does the round-trip property require? | **PBT-02** — the letter is **template rendering with structured input**, which the rule names explicitly. A rendered letter filled from a request must render back to the same fields, **including Bangla text**. The property is a structural guard against the fourth incident — a letter that rendered *"Dear {{name}}"* because the template was never filled. **PBT-10 holds**: the property complements, never replaces, the named example-based tests | PBT-02, PBT-10 · `aidlc-state.md` PBT-02 note · SRS §7.3 · `u-7-…-functional-design-plan.md` §1 |
| 19 | Maintainability Requirements | What test obligations bind here? | NFR-15 — every acceptance criterion and edge case has at least one test named after it; API tests call each endpoint once with good input and once with bad, checking status code and body. NFR-16 — the checkpoints are the regression suite. NFR-17 — coverage **API 80%, web 65%**. The letter's **9 stories, 36 criteria and 36 checkpoints** carry the bilingual rendering cases | NFR-15, NFR-16, NFR-17 · `unit-of-work-story-map.md` §2 U-7 |
| 20 | Maintainability Requirements | Does the unit own a deliverable document? | **It adds its own endpoint contract to the shared OpenAPI document** authored by U-3 under D-UG-01 — for `GET /api/leave-requests/:id/letter`, including the `locale` query parameter and the `application/pdf` response. **The file path is not fixed by any approved decision** | D-UG-01 · NFR-01 · `unit-of-work-dependency.md` §3.3 · `services.md` §6.3 |
| 21 | Usability Requirements | What usability obligations bind here? | **NFR-14** — names, letters and searches work in **Bangla as well as English**, from saving to printing. The bilingual requirement is met by **the template set**, not by a translation step inside the renderer: the two locales are `en` and `bn`, and the caller chooses the language through `LetterOptions: { locale: 'en' | 'bn' }` passed as a query parameter. **No approved source fixes the default when the parameter is absent, and none is invented** | NFR-14 · SRS §3.6 · D-P1-14 · `component-methods.md` §9, §14 · `services.md` §6.3 · `u-7-…-functional-design-plan.md` Q18, §5 |
| 22 | Usability Requirements | Does the letter carry the manager's comment or a signature? | **Neither.** The comment is never included (D-P1-16), and letterhead, address and managing-director signature are explicitly out of scope (D-P1-14). The seven fields are the whole content | D-P1-14, D-P1-16 · SRS §3.6 · `unit-of-work.md` §6.3.7 rows 1, 8 · `u-7-…-functional-design-plan.md` Q2 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `nfr-requirements.md` | The NFRs that bind this unit by category; the rendering, bilingual and document-integrity obligations in full; the PBT-02 round-trip obligation; the three recorded contradictions; the positions it must not invent; and the open parameters it carries forward |
| `tech-stack-decisions.md` | The NestJS `api/` stack, the in-process rendering topology and its reason, the OpenAPI contract contribution under D-UG-01, and the **PBT-09 `fast-check` selection** — recorded here, not in the approved SRS |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **Whether a manager may fetch a letter for a request in their team** | A genuine contradiction between approved documents — Open Item 27 item 1; **the user's call** |
| **What `DomainError` maps to on the letter path** | `component-methods.md` §1.2's typed-error table does not list it — Open Item 27 item 2 |
| **Which reads supply the employee name and the leave type name** | `services.md` §4.7's approved `Reads` row names no `UserRepository` or `LeaveTypeRepository` read, and two of the seven fields require them — Open Item 27 item 3 |
| **Whether `getLetter` calls C-9** | `unit-of-work.md` §3.7 cites C-9 as the reason U-7 depends on U-2, but `services.md` §4.7's `Calls` row lists no C-9 method — Open Item 27 item 4 |
| **The rendering library** | Q7's answer fixes that it is in-process; no approved source names the library |
| **The default locale when the query parameter is absent** | No approved value |
| **Whether `findForType` / `findGeneric` filter on `is_active`** | SRS §3.6 states the chosen template is active, but no approved source states whether the accessor applies that filter or the caller does |
| **An escaping rule for a field value containing placeholder syntax** | No approved source states one |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **The test-runner choice** | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and allocation, never new rules |
