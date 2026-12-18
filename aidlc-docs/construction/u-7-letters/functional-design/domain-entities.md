# Domain Entities — U-7 Letters

**Stage:** Construction — Functional Design
**Unit:** U-7 Letters
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-7-letters-functional-design-plan.md`

> Every type below is **read from `component-methods.md` §1.1, §9, §14, §15** or from `srs.md` §2.3, §3.3, §3.6, §4 REL-9. Nothing is added. Where an approved source is silent, the silence is recorded rather than filled.

---

## 1. The shared value types this unit consumes

| Type | Shape | Source |
|------|-------|--------|
| `Actor` | `{ id: UserId, role: Role }` | `component-methods.md` §1.1 |
| `WorkingDate` | a calendar date with no time component | `component-methods.md` §1.1 |
| `LeaveYear` | integer | `component-methods.md` §1.1 |
| `LeaveRequestStatus` | `PENDING` · `APPROVED` · `REJECTED` · `CANCELLED` | SRS §3.3 · D-P1-08 |
| `LeaveRequest` | the request as `defineFields` receives it | `component-methods.md` §14 |
| `LeaveBalanceView` | `{ leaveTypeCode, leaveYear, openingDays, usedDays, remainingDays }` | `component-methods.md` §6 |

**Convention 7.** Every method that touches a request receives the `Actor` **explicitly**. There is no ambient "current user".

---

## 2. `LetterFields` — the seven fields

```
{
  employeeName: string,
  leaveType: string,
  startDate: WorkingDate,
  endDate: WorkingDate,
  totalWorkingDays: number,
  approvalStatus: LeaveRequestStatus,
  approvalDate: Instant
}
```

| # | Field | The approved name | Source |
|---|-------|-------------------|--------|
| 1 | Employee name | `employeeName` | SRS §3.6 · SR-18 |
| 2 | Leave type | `leaveType` | SRS §3.6 · SR-18 |
| 3 | Start date | `startDate` | SRS §3.6 · SR-18 |
| 4 | End date | `endDate` | SRS §3.6 · SR-18 |
| 5 | **Total** working days | `totalWorkingDays` | SRS §3.6 · SR-18 |
| 6 | Approval status | `approvalStatus` | SRS §3.6 · SR-18 |
| 7 | Approval date | `approvalDate` | SRS §3.6 · SR-18 |

**SRS §3.6 fixes the seven field *names* in prose** — *"employee name, leave type, start date, end date, total working days, approval status, approval date"*. **The identifier spellings above are a design naming of those seven approved fields; no field is added, removed or renamed.**

**Identical in both locales** — the `en` and `bn` renderings carry the same seven fields (SRS §3.6 · D-P1-14 · `unit-of-work.md` §6.3.7 rows 1, 7).

**No letterhead, address or signature line** (D-P1-14 · SRS §3.6).

**The manager's comment is not among them** (SR-10 · D-P1-16 · SRS §3.6 · `unit-of-work.md` §6.3.7 row 8).

### 2.1 Where each field comes from

| Field | Source |
|-------|--------|
| `startDate` | **The request row** |
| `endDate` | **The request row** |
| `totalWorkingDays` | **The request row** — `working_days` |
| `approvalStatus` | **The request row** — `status` |
| `approvalDate` | **The request row** — `decided_at` |
| **`employeeName`** | **Not on the request row.** No approved source lists a `UserRepository` read on this path |
| **`leaveType`** | **Not on the request row.** No approved source lists a `LeaveTypeRepository` read on this path |

**Five of the seven are on the request row. Two are not, and `services.md` §4.7's approved `Reads` row names no accessor that supplies them. No read is invented.** See §9.

### 2.2 The `balance` parameter is not drawn on

**The approved signature is `defineFields(request: LeaveRequest, balance: LeaveBalanceView | null): LetterFields`.** None of the seven fields is a balance figure, so **no field consumes the parameter**.

**The design preserves the signature as approved; it does not remove the parameter and does not add an eighth field** (`component-methods.md` §14 · SRS §3.6 · SR-18).

---

## 3. `LetterOptions` — the caller's language choice

```
{ locale: 'en' | 'bn' }
```

| Field | Rule | Source |
|-------|------|--------|
| `locale` | One of `en`, `bn` — *"the language chosen by the employee at generation time"* | SRS §3.6 · D-P1-14 · `component-methods.md` §9, §14 |

**Passed as a query parameter** — `services.md` §6.3 shows `GET /api/leave-requests/:id/letter?locale=bn`.

**No approved source fixes the default when the parameter is absent.** See §9.

---

## 4. `LetterPdf` — the response shape

```
{ bytes: Uint8Array, contentType: 'application/pdf', locale: Locale }
```

| Field | Rule | Source |
|-------|------|--------|
| `bytes` | The rendered PDF bytes | `component-methods.md` §9, §14 |
| `contentType` | **`'application/pdf'`** — fixed | `component-methods.md` §9, §14 |
| `locale` | The locale the letter was rendered in | `component-methods.md` §9 |

**This is the only route in the system that returns a non-JSON body** (SRS §2.3 · `unit-of-work.md` §6.3.7 row 11).

**Nothing is stored.** The bytes are returned and discarded; there is no letter store (D-P1-15 · SRS §3.7).

---

## 5. `Locale`

```
'en' | 'bn'
```

| Rule | Statement | Source |
|------|-----------|--------|
| Exactly two | The two locales are `en` and `bn` | SRS §3.6 |
| The template's own column | `LeaveTemplate.locale` is an enum, **not null**, one of `en`, `bn` | SRS §3.6 |
| Bilingual by template set | The bilingual requirement is met by the **template set**, not by a translation step inside the renderer | SRS §3.6 · D-P1-14 |

---

## 6. `LeaveTemplate` — the entity

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| `id` | identifier | Primary key | — |
| `locale` | enum | **Not null**. One of `en`, `bn` | The language chosen by the employee at generation time (D-P1-14) |
| `leave_type_id` | identifier | **Nullable** → `LeaveType` | When set, the leave-type-specific template; when **null**, the generic template for that locale |
| `body` | text | **Not null** | The template text. Contains **placeholders** for the seven fields — the placeholders are the *source*, and the render substitutes every one of them |
| `is_active` | boolean | **Not null**, default true | — |

**Source:** SRS §3.6.

### 6.1 The uniqueness table

The pair **`(locale, leave_type_id)`** is unique, where a **null** `leave_type_id` means the generic template for that locale. This lets a generic template and a leave-type-specific template coexist for the same language, while preventing a duplicate of either kind.

| `locale` | `leave_type_id` | What it is | Allowed |
|----------|-----------------|------------|---------|
| `en` | `null` | The generic English template | ✅ |
| `en` | *Annual Leave* | The English template used when the request's leave type is Annual Leave | ✅ |
| `en` | *Sick Leave* | The English template used for Sick Leave | ✅ |
| `en` | *Sick Leave* *(again)* | A second English Sick Leave template | ❌ **duplicate — refused** |
| `en` | `null` *(again)* | A second generic English template | ❌ **duplicate — refused** |

### 6.2 The null half is stated separately on purpose

A plain unique index over `(locale, leave_type_id)` treats `NULL` as distinct from every other value, so it would permit **several** generic templates for the same locale. The "at most one generic template per locale" rule is therefore an **explicit, separate constraint on the null case** — not something the composite unique index gives for free. **Without it, two generic English templates could both be seeded and the render would have no defined way to choose between them** (SRS §3.6 · `application-design.md` §4.4).

### 6.3 Template selection

The render picks the **leave-type-specific** template for the request's locale when one exists, and falls back to the **generic** template for that locale when it does not. The chosen template is **active** (`is_active = true`). This is a resolution rule for picking between existing rows — it introduces no new template content and no new letter policy (SRS §3.6 · D-P1-14).

### 6.4 The template holds no request data

| Rule | Statement | Source |
|------|-----------|--------|
| The placeholders are the source | The render substitutes every one of them | SRS §3.6 · REL-9 |
| No request data | The template carries none | REL-9 · D-P1-14, D-P1-15 |
| No letterhead, address or signature line | Explicitly excluded | D-P1-14 · SRS §3.6 |

---

## 7. `TemplateLookup` — the narrow interface

```
interface TemplateLookup {
  findForType(leaveTypeId: LeaveTypeId, locale: Locale): Promise<LeaveTemplate | null>
  findGeneric(locale: Locale): Promise<LeaveTemplate | null>
}
```

| Rule | Statement | Source |
|------|-----------|--------|
| **Passed in, not imported** | `resolveTemplate(templateRepo: TemplateLookup, leaveTypeId, locale)` takes the lookup as a parameter | `component-methods.md` §14 |
| The one exception | This is **the one place** a domain-side function is given a narrow interface instead of reaching a repository | `component-methods.md` §14 |
| Why | It keeps the *rule* — which template, in which order — separable from *how* the template is fetched | `component-methods.md` §14 |
| What it reconciles | `domain/letter-rules.ts`'s location with constraint 2, which forbids a file under `domain/` importing the framework, the database or a repository | D-1 · `component-dependency.md` §11 constraint 2 |
| The two methods | `findForType` and `findGeneric` — the two accessors `LeaveTemplateRepository` declares | `component-methods.md` §15 |

**`LeaveTemplateRepository` declares exactly two accessors** — `findForType(leaveTypeId, locale)` and `findGeneric(locale)`, the null `leave_type_id` row. The narrow interface mirrors them exactly; no accessor is added.

---

## 8. The signatures this unit publishes

| Function | Signature | Output | Raises |
|----------|-----------|--------|--------|
| `LetterRules.defineFields` | `(request: LeaveRequest, balance: LeaveBalanceView \| null) => LetterFields` | `LetterFields` — the seven | `DomainError` — a field the letter requires cannot be produced |
| `LetterRules.resolveTemplate` | `(templateRepo: TemplateLookup, leaveTypeId: LeaveTypeId, locale: Locale) => Promise<LeaveTemplate>` | `LeaveTemplate` | `DomainError` — no template exists for the locale, generic or specific |
| `LetterRules.substitute` | `(template: LeaveTemplate, fields: LetterFields) => string` | `string` — the letter body | `DomainError` — an unresolved placeholder remains |
| `LetterRenderer.render` | `(body: string, locale: Locale) => Promise<LetterPdf>` | `LetterPdf` | — |

**Source:** `component-methods.md` §14.

**`substitute`'s `DomainError` is the no-unresolved-placeholder guarantee**, enforced in one place (SR-18 · INV-10 · `unit-of-work.md` §6.3.7 rows 1, 7).

**`render` is stateless** — it turns a body into bytes and holds nothing between calls (`component-methods.md` §14).

---

## 9. The endpoint

| Method | Path | Access | Success | Errors |
|--------|------|--------|---------|--------|
| `GET` | `/api/leave-requests/:id/letter?locale=en\|bn` | Employee, **owner only** | **200** — the approval letter as a **downloadable PDF** | **401**; **404** if the request is not approved, if it is another employee's, or if the caller is the HR officer |

**Source:** SRS §2.3.

**One endpoint. One service method.** No endpoint is served by two services, and no service method serves two endpoints.

**The only non-JSON body in the system** — every other route answers JSON (SRS §2.3 · `unit-of-work.md` §6.3.7 row 11).

**The access column is the subject of a recorded contradiction** — see §10.

---

## 10. The typed errors this unit raises

| Error | Status | Raised by | Reason |
|-------|--------|-----------|--------|
| `UnauthenticatedError` | **401** | the route's guard | no valid credential |
| `NotFoundError` | **404** | `getLetter` | the request does not exist, is not approved, or the caller may not see it |
| `DomainError` | **not mapped** | `defineFields` | a field the letter requires cannot be produced |
| `DomainError` | **not mapped** | `resolveTemplate` | no template exists for the locale, generic or specific |
| `DomainError` | **not mapped** | `substitute` | an unresolved placeholder remains |

**No letter-path method chooses a status code.** The boundary and C-15 do (`component-methods.md` conventions 2, 3 · §1.2, §9, §14).

**`component-methods.md` §1.2's typed-error table does not list `DomainError`**, so the three `DomainError` raisers here are **not mapped to a status code by any approved source**. No mapping is invented. See §11.

**The 404 is shared by three distinct reasons** and all three raise the same `NotFoundError`, so they are indistinguishable to the caller (NFR-13 · SR-14).

---

## 11. What this document does not decide

| Not decided | Why |
|-------------|-----|
| **Whether a manager may fetch a letter for a request in their team** | **A genuine contradiction between approved documents.** The SRS (§2.3, §2.6, SR-19), D-P1-15 and the unit's own validation requirement (§6.3.7 row 3) say **owner-only**; `component-methods.md` §9 and `services.md` §6.3 say **owner or the manager's team**. The design follows the SRS and **reports the conflict for the user's decision** |
| **Which reads supply the employee name and the leave type name** | `services.md` §4.7's approved `Reads` row names no `UserRepository` or `LeaveTypeRepository` read, and the seven fields require both. **No read is invented** |
| **Whether `getLetter` calls C-9** | `unit-of-work.md` §3.7 cites C-9's working-day breakdown as the reason U-7 depends on U-2; `services.md` §4.7's `Calls` row lists no C-9 method, and the only working-day field the letter carries is already on the request row. **No call is invented** |
| **What `DomainError` maps to on this path** | `component-methods.md` §1.2's typed-error table does not list `DomainError`, so the three raisers here are **not mapped to a status code by any approved source** |
| **The identifier spellings of the seven `LetterFields` properties** | SRS §3.6 fixes the seven field *names* in prose; the property spellings here are a design naming of those approved fields, and no field is added, removed or renamed |
| **Whether `findForType` / `findGeneric` filter on `is_active`** | SRS §3.6 states the chosen template is active, but no approved source states whether the repository accessor applies that filter or the caller does |
| **The default locale when the query parameter is absent** | No approved value |
| The rendering library | Q7's answer fixes that it is **in-process**; no approved source names the library |
| The file paths of C-8 and S-7 | `unit-of-work.md` §5.3 records that no approved document fixes them. `domain/letter-rules.ts` **is** fixed |
| The test-runner choice | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `domain-entities.md` for U-7.**
