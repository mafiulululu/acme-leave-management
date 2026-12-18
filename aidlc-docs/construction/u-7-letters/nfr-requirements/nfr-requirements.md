# NFR Requirements — U-7 Letters

**Stage:** Construction — NFR Requirements
**Unit:** U-7 Letters
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-7-letters-nfr-requirements-plan.md`
**Owns:** **C-8** Letters · **C-13** Letter Rendering *(domain rule + integration)* — **wholly, and not split** · **S-7** `LettersService`
**Owns the files:** `domain/letter-rules.ts` — named by `components.md` C-13
**Transactions:** *(none)* — read-only, and no PDF is stored (D-P1-15) · **Depends on:** U-1, U-2, U-3, **U-4**

> This document writes **allocation and references**, never **new rules**. Every non-functional requirement below is read from an approved artefact and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.
>
> **The governing workflow** is `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-requirements.md`. Its eight question categories are the section order below.

---

## 1. What this document is

The approved Gate G plan records this stage as *"largely a confirmation and a per-unit allocation rather than an invention"*: the 29 NFRs are already specified at `requirements.md` §6.1, and the technology is already fixed by D-P1-01. **This document allocates the applicable ones to this unit and records the positions the stage must not invent.**

| | |
|---|---|
| **The NFR weight this unit carries** | **Rendering, bilingual output and document integrity** — the only route that returns a non-JSON body, the only in-process third-party integration, the owner of the Bangla/English obligation, and the unit where the round-trip property (PBT-02) lives |
| **Gate F baseline** | 9 stories · 36 acceptance criteria · 36 numbered checkpoints |
| **Unit boundary conditions** | 13 — `unit-of-work.md` §6.3.7 |
| **Carries** | **Three contradictions between approved documents**, recorded and **not resolved** — Open Item 27 items 1, 3 and 4 |
| **What it allocates** | NFR-14, NFR-15, NFR-16, NFR-17, NFR-19, NFR-20, NFR-22 |
| **Extension rules it carries** | SECURITY-10 · PBT-02, PBT-09 |

---

## 2. Scalability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Design load** | **~120 employees and 8 managers** | D-P1-23 |
| **What letter generation carries** | The letter is rendered **per request and the bytes are returned and discarded** — there is no letter store, no queue and no batch | D-P1-15 · SRS §3.7 · `services.md` §4.7, §5.4 |
| **Generation rate, concurrency ceiling, document-size limit** | **None defined by any approved source**, and none invented | D-P1-23 · `u-7-…-functional-design-plan.md` Q16 |
| **Is anything stored that could grow?** | **No.** No PDF is stored; the template holds only the placeholders. SRS §3.7 excludes the attachment or document store explicitly, so **there is no growth surface** | D-P1-15 · SRS §3.6, §3.7 · REL-9 |

---

## 3. Performance Requirements

| Requirement | Position | Source |
|---|---|---|
| **Response time, page-load, throughput, concurrent users** | **None defined.** D-P1-23 records that none exists. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **Rendering is in-process** | No network hop, no separate renderer process and **no fourth container** — which is a **topology fact, not a target** | D-P1-31 · `component-dependency.md` §9 |
| **Rendering is stateless** | `LetterRenderer.render(body, locale)` turns a body into bytes and **holds nothing between calls**. **No cache, no warm-up and no worker pool is specified by any approved source**, and none is invented | `component-methods.md` §14 · `services.md` §4.7 |

---

## 4. Availability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Availability, RTO, RPO** | **None defined.** D-P1-26 records no guaranteed recovery objectives and best-effort recovery | D-P1-26 · `requirements.md` §6.3 |
| **When no template exists for the locale** | `resolveTemplate` raises **`DomainError`** — there is exactly **one fallback step** (the leave type's template for the locale, otherwise the generic one), and **no second fallback and no per-field default** | `component-methods.md` §14 · SRS §3.6, §4 REL-9 · `unit-of-work.md` §6.3.7 rows 5, 7 |
| **What `DomainError` maps to as a status code** | **Not listed in `component-methods.md` §1.2's typed-error table** — Open Item 27 item 2, **not resolved here** | `component-methods.md` §14, §1.2 · Open Item 27 |
| **A letter can never be served half-filled** | `LetterRules.substitute` **raises `DomainError` if any placeholder survives**, so a letter can never be served with a raw `{{...}}` in it. The guarantee is enforced in one place, which is what makes it testable. `defineFields` raises `DomainError` when a field the letter requires cannot be produced | SR-18, INV-10 · `component-methods.md` §14 · `unit-of-work.md` §6.3.7 rows 1, 7 |

---

## 5. Security Requirements

### 5.1 Who may fetch a letter — Open Item 27 item 1

**The approved documents do not agree, and the disagreement is recorded, not resolved.**

| Position | Source |
|---|---|
| **Owner only** | SRS §2.3, §2.6, §5 SR-19 · D-P1-15 · `unit-of-work.md` §6.3.7 row 3 |
| **Owner or the manager's team** | `component-methods.md` §9 · `services.md` §6.3 |

**The design follows the SRS — owner-only — and reports the conflict.** Open Item 27 item 1, **the user's call**.

### 5.2 What the letter answers when the request is not approved

**404** — the same `NotFoundError` as "does not exist" and as "may not see it". `component-methods.md` §9 lists all three as one `Raises` row. The letter is generated **from the retained approved request**.

### 5.3 Deactivation

**No — this is the one artefact whose visibility does not widen.** D-P1-42 keeps visibility unchanged and letters owner-only: an employee whose account is deactivated, and whose already-issued token is still effective, can still read **their own** letter — and no one else's.

### 5.4 What personal data the letter carries

| Fact | Source |
|---|---|
| The **seven** fields — employee name, leave type, start date, end date, **total** working days, approval status, approval date — identical in **both** locales | SRS §3.6 · SR-18 |
| **No letterhead, address or signature line** | D-P1-14 |
| **The manager's comment is never among them** | D-P1-16 |
| The letter is generated on demand and **never stored**, so it is not a retention surface | D-P1-15 · SRS §3.7 |

### 5.5 Supply chain — SECURITY-10, NFR-22

| Obligation | Source |
|---|---|
| Packages with **no known high or critical security holes**; the **lock file is committed** | NFR-22 |
| Exact versions or lock files; a **configured dependency vulnerability scanner**; official or verified registries only; **no `latest` tags** | SECURITY-10 |
| **The rendering library itself is not named by any approved source, and none is invented** | See §10 |

### 5.6 Template injection

| Fact | Source |
|---|---|
| The template holds **placeholders only** — it carries no request data, no letterhead, no address and no signature line | REL-9 · D-P1-14, D-P1-15 · `component-methods.md` §14 |
| The render substitutes every placeholder, and `substitute` **raises if any survives** | `component-methods.md` §14 · `unit-of-work.md` §6.3.7 row 6 |
| **No approved source states an escaping rule for a field value that itself contains placeholder syntax, and none is invented** — recorded as an open parameter | See §10 |

---

## 6. Tech Stack Selection

| Decision | Position | Source |
|---|---|---|
| **Language and framework** | **Node.js (NestJS) in `api/`** | D-P1-01 |
| **Where the renderer lives** | **Inside the `api/` container** — in-process, no separate renderer process, no network hop and **no fourth container**, so D-P1-31's three-container shape is intact | D-P1-31 · `component-dependency.md` §9 · `component-methods.md` §14 |
| **The rendering library** | **Not fixed.** The in-process topology is fixed; **no approved source names the library**, and none is invented. The library must support `application/pdf` output and **Bangla script rendering** the bilingual obligation requires | NFR-14 · SRS §2.3, §3.6 |
| **The property-based testing framework** | **`fast-check`** — see `tech-stack-decisions.md` | PBT-09 · D-P1-01 |
| **The test runner** | **Not chosen here** — Jest or Vitest remains a Construction-stage implementation detail | `execution-plan.md` |

---

## 7. Reliability Requirements

| Requirement | Position | Source |
|---|---|---|
| **The failure contract on the letter path** | `NotFoundError` (**404**) — the request does not exist, is not approved, or the caller may not see it. `DomainError` — a field cannot be produced, no template exists for the locale, or a placeholder survives substitution. `UnauthenticatedError` (**401**) — no valid credential. **No letter-path method chooses a status code** | `component-methods.md` §1.2, §9, §14 |
| **The response shape — the only non-JSON body in the system** | `LetterPdf: { bytes: Uint8Array, contentType: 'application/pdf', locale }`. This is **the only route in the system that returns a non-JSON body**, which is why the response contract is recorded here rather than in a shared type | `component-methods.md` §9 · SRS §2.3 · `unit-of-work.md` §6.3.7 row 11 |
| **The document-integrity guarantee** | A letter can never be served with a raw `{{...}}` in it — `substitute` raises if any placeholder survives | SR-18, INV-10 · `component-methods.md` §14 |

---

## 8. Maintainability Requirements

| Requirement | Position | Source |
|---|---|---|
| **The round-trip property — PBT-02** | The letter is **template rendering with structured input**, which the rule names explicitly. A rendered letter filled from a request must render back to the same fields, **including Bangla text**. The property is a structural guard against the fourth incident — a letter that rendered *"Dear {{name}}"* because the template was never filled. **PBT-10 holds**: the property complements, never replaces, the named example-based tests | PBT-02, PBT-10 · `aidlc-state.md` PBT-02 note · SRS §7.3 |
| **Named tests** | Every acceptance criterion and edge case has at least one test named after it; API tests call each endpoint once with good input and once with bad, checking status code and body | NFR-15 · mentor Test rules 1, 3 |
| **The regression suite** | The QA checkpoints are the regression suite, run by one command before each push | NFR-16 |
| **Coverage** | **API 80%, web 65%** | NFR-17 |
| **The baseline this unit carries** | **9 stories, 36 criteria and 36 checkpoints** — carrying the bilingual rendering cases | `unit-of-work-story-map.md` §2 U-7 |
| **Code quality** | Complexity **≤ 15** per function; **under 5%** duplication | NFR-19 |
| **Linter discipline** | **No linter rule is switched off** | NFR-20 |
| **Supply chain** | Packages with no known high or critical security holes; the lock file committed | NFR-22 |
| **The deliverable it contributes** | It adds its own endpoint contract to the shared OpenAPI document authored by U-3 under D-UG-01 — for `GET /api/leave-requests/:id/letter`, including the `locale` query parameter and the `application/pdf` response. **The file path is not fixed by any approved decision** | D-UG-01 · NFR-01 · `unit-of-work-dependency.md` §3.3 · `services.md` §6.3 |

### 8.1 The two carried contradictions — Open Item 27 items 3 and 4

| # | The gap | Source |
|---|---|---|
| **3** | `services.md` §4.7's approved `Reads` row names **no `UserRepository` or `LeaveTypeRepository` read**, yet **two of the seven fields** — the employee name and the leave type name — require them | `services.md` §4.7 · SRS §3.6 · Open Item 27 |
| **4** | `unit-of-work.md` §3.7 cites **C-9** as the reason U-7 depends on U-2, but `services.md` §4.7's `Calls` row lists **no C-9 method** | `unit-of-work.md` §3.7 · `services.md` §4.7 · Open Item 27 |

**Neither is resolved here.** This stage writes references and allocation, never new rules.

---

## 9. Usability Requirements

| Requirement | Position | Source |
|---|---|---|
| **NFR-14 — the bilingual obligation** | Names, letters and searches work in **Bangla as well as English**, from saving to printing. The obligation is met by **the template set**, not by a translation step inside the renderer: the two locales are `en` and `bn`, and the caller chooses the language through `LetterOptions: { locale: 'en' \| 'bn' }` passed as a query parameter | NFR-14 · SRS §3.6 · D-P1-14 · `component-methods.md` §9, §14 · `services.md` §6.3 |
| **The default locale when the parameter is absent** | **No approved source fixes it, and none is invented** | See §10 |
| **The manager's comment and a signature** | **Neither.** The comment is never included (D-P1-16), and letterhead, address and managing-director signature are explicitly out of scope (D-P1-14). **The seven fields are the whole content** | D-P1-14, D-P1-16 · SRS §3.6 |
| **UI** | **None at this unit** — C-8 and C-13 are `api/` components. The employee downloads the letter from W-2 in U-8 | `components.md` §3 W-2 · `unit-of-work.md` §3.7 |

---

## 10. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **Whether a manager may fetch a letter for a request in their team** | A genuine contradiction between approved documents — Open Item 27 item 1; **the user's call** |
| **What `DomainError` maps to on the letter path** | `component-methods.md` §1.2's typed-error table does not list it — Open Item 27 item 2 |
| **Which reads supply the employee name and the leave type name** | `services.md` §4.7's approved `Reads` row names no `UserRepository` or `LeaveTypeRepository` read, and two of the seven fields require them — Open Item 27 item 3 |
| **Whether `getLetter` calls C-9** | `unit-of-work.md` §3.7 cites C-9 as the reason U-7 depends on U-2, but `services.md` §4.7's `Calls` row lists no C-9 method — Open Item 27 item 4 |
| **The rendering library** | The in-process topology is fixed; no approved source names the library |
| **The default locale when the query parameter is absent** | No approved value |
| **Whether `findForType` / `findGeneric` filter on `is_active`** | SRS §3.6 states the chosen template is active, but no approved source states whether the accessor applies that filter or the caller does |
| **An escaping rule for a field value containing placeholder syntax** | No approved source states one |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **The test-runner choice** | Construction-stage implementation detail |

---

## 11. Extension compliance

### 11.1 Security Compliance

| Rule | Status at this unit |
|---|---|
| SECURITY-01 Encryption | **Not this unit's** — U-1's store |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 Application-level logging | **Not this unit's** — U-1's boundary; NFR-09 binds project-wide |
| SECURITY-04 HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| SECURITY-05 Input validation | **Not this unit's primary surface** — U-4 owns the 422 contract; this unit's input is the `locale` query parameter |
| SECURITY-06 Least-privilege access policies | **Not this unit's** — U-3's role boundary |
| SECURITY-07 Restrictive network configuration | **Not this unit's** — U-1's Compose posture |
| SECURITY-08 Application-level access control | **Applicable in part** — the letter's entitlement rule is recorded in §5.1 and §5.2; the guard itself is U-3's |
| SECURITY-09 Security hardening | **Not this unit's** — U-1's error boundary |
| **SECURITY-10** Software supply chain security | **Applicable — obligations allocated in §5.5** |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in boundary |
| SECURITY-12 Authentication and credential management | **Not this unit's** — U-3's, with U-1's storage half |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15 |

**No security rule is non-compliant at this unit.** SECURITY-10 is allocated here in full; the rendering library's own supply-chain posture binds through it.

### 11.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 … RESILIENCY-15 | **No rule-level surface at this unit.** Rendering is stateless and in-process; no PDF is stored. RESILIENCY-08 is **N/A** project-wide |
| RESILIENCY-02, -03, -04, -09, -11, -14, -15 | **Guidance** — answered by Q26–Q33, steering design only, no certified target |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 11.3 PBT Compliance

| Rule | Status at this unit |
|---|---|
| **PBT-02** Round-trip properties | **Applicable — this is the unit it lives in.** Template rendering with structured input; the letter must render back to the same fields, including Bangla text. Binds at Code Generation (Generation) |
| **PBT-09** Framework selection | **Compliant** — `fast-check` selected and recorded in `tech-stack-decisions.md` |
| **PBT-10** Complementary testing strategy | **Applicable** — the property complements, never replaces, the named example-based tests |
| PBT-01, -03, -04, -05, -06, -07, -08 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See the U-2 plan's Q17 and U-2's `nfr-requirements.md` §8.1.

---

**End of `nfr-requirements.md` for U-7.**
