# NFR Requirements Plan — U-8 Web

**Stage:** Construction — NFR Requirements
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-requirements.md`
**Authorized by:** the user's NFR Requirements authorization of 2026-12-15 — all nine units, one continuous execution.
**Unit slug:** `u-8-web` — a directory-placement choice only.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The five `web/` components. **It holds no leave logic of its own** |
| **Owns** | **W-1** Auth screens · **W-2** Employee shell · **W-3** Manager shell · **W-4** HR shell · **W-5** Shared UI |
| **Services** | *(none)* — `web/` has no service layer; it calls the API over HTTP |
| **Transactions** | *(none)* |
| **Depends on** | **The API's HTTP contract — not on a unit.** Under **D-UG-01** the initial shared OpenAPI document is authored by **U-3**; U-4, U-5, U-6 and U-7 add or update their own endpoint contracts; **U-8 consumes it** |
| **Gate F baseline** | 1 story · 4 acceptance criteria · 4 numbered checkpoints — `unit-of-work-story-map.md` §2, U-8 (E-06-S9) |
| **Unit boundary conditions** | 10 — `unit-of-work.md` §6.3.8 |
| **Carries** | The `data-testid` obligation U-9's browser-level checkpoints depend on |
| **The NFR weight this unit carries** | **Usability, accessibility and browser-side security.** It is the only unit with UI, so it is where SECURITY-04's HTTP security headers, the `web` coverage threshold, E-06-S9's four acceptance criteria and the `data-testid` automation obligation land |

**Step 1 sources read.** `aidlc-docs/construction/u-8-web/functional-design/business-logic-model.md`, `business-rules.md`, `domain-entities.md`, `frontend-components.md` · `requirements.md` §5, §6.1–§6.4, §8, §9 · `srs.md` §2.1–§2.5, §3.1, §3.3, §3.6, §5, §7.1–§7.4, §8.1 · `execution-plan.md` NFR Requirements rationale · `aidlc-state.md` SECURITY-01…15, PBT-01…10, Open Item 27.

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
| 1 | Scalability Requirements | What load does the web part carry? | The approved scope is **~120 employees and 8 managers** (D-P1-23). `web/` holds **no client-side cache of a business figure, no computed balance and no derived team** — every figure shown comes from an API response — and it **does not paginate locally**: W-5's paged list renders the page the API returned. **No approved source states a client bundle budget, a render budget or a concurrent-user target**, and none is invented | D-P1-23 · `component-methods.md` §17 · `components.md` §3 W-5 · `unit-of-work.md` §6.3.8 row 1 · `u-8-…-functional-design-plan.md` Q24, Q25 |
| 2 | Scalability Requirements | Does the web part hold a full result set? | **No.** Every list response is `{ items, page, pageSize, total }`, and the web part holds no full result set to page through. **The default `pageSize` and its maximum are not fixed by any approved source**, and the web part renders whatever `pageSize` the API returned | `component-methods.md` §1 convention 6 · `components.md` §3 W-5 · SRS §2.1 · `u-8-…-functional-design-plan.md` Q25, §5 |
| 3 | Performance Requirements | What performance target does the unit carry? | **None.** D-P1-23 records that no response-time, **page-load**, throughput or concurrent-user target is defined. The absence is explicit — page-load is named in the decision itself | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| 4 | Performance Requirements | Does the unit avoid duplicated computation? | **Yes, structurally.** There is **no client-side working-day function anywhere in `web/`**, and no `web/` component imports the working-day rule — there is **no shared package between `api/` and `web/`**. The apply form sends `{ leaveTypeId, startDate, endDate }` to `POST /api/leave-requests/preview` and renders the response | `application-design.md` §6.10 · `components.md` §3 W-2 · `component-dependency.md` §4 · `unit-of-work.md` §6.3.8 row 2 · `u-8-…-functional-design-plan.md` Q6, Q10 |
| 5 | Availability Requirements | What happens when the API is unreachable? | **The approved sources do not state a web-side behaviour, and none is invented.** `apiClient.request` raises `ApiError` with the API's `code`, `message` and `field`; the design records the single-place 401 routing — `apiClient.request` raises `ApiError` with status 401 and the shell routes to the sign-in screen. **No retry, no offline mode and no degraded read is specified** | `component-methods.md` §17 · `application-design.md` §6.8 · `u-8-…-functional-design-plan.md` Q2, Q4 |
| 6 | Availability Requirements | What does the web part do with a 403? | **The approved sources do not say, and the design does not invent a screen.** The status map fixes 403 as "the role is wrong", and the approved UX requirements name UX-01 through UX-04 only. The shells are role-selected from the sign-in response, so a 403 is an out-of-contract state for the shell that received it. **No error screen, redirect or toast is designed** — Open Item 27 item 8 | `component-methods.md` §1.3 · SRS §8.1 · `unit-of-work.md` §3.8 · `u-8-…-functional-design-plan.md` Q15, §5 · Open Item 27 |
| 7 | Security Requirements | What HTTP security headers does this unit owe? | **SECURITY-04 is Applicable — HTML-serving endpoints in `web/`.** Its verification requires `Content-Security-Policy` at minimum `default-src 'self'`; `Strict-Transport-Security: max-age=31536000; includeSubDomains`; `X-Content-Type-Options: nosniff`; `X-Frame-Options: DENY` or `SAMEORIGIN`; `Referrer-Policy: strict-origin-when-cross-origin`; and **no `unsafe-inline` or `unsafe-eval` without a documented justification**. **The approved SRS carries no CSP, HSTS, `X-Frame-Options`, `Referrer-Policy` or `nosniff` statement**, so these are the rule's own verification criteria — recorded here as obligations, with **no value invented beyond what the rule itself states** | SECURITY-04 · `aidlc-state.md` SECURITY-04 · SRS §2.1, §7.1 (silent on headers) |
| 8 | Security Requirements | How does the credential reach the API? | **The browser attaches it, not the code.** The HttpOnly cookie is sent automatically on a same-origin request; **the web part never reads or sets the token**, and **no `Authorization` header is assembled anywhere in `web/`**. No code under `web/` reads `document.cookie` or `localStorage` for the credential | `component-methods.md` §17 · `components.md` §3 W-1 · `unit-of-work.md` §6.3.8 row 4 · `u-8-…-functional-design-plan.md` Q3 |
| 9 | Security Requirements | Is there a CSRF token in the web part? | **No.** `components.md` §6.2 records its absence as deliberate. The controls are `SameSite=Strict` — a cross-site request does not carry the cookie at all, so it is unauthenticated and answers 401 — and a **closed** CORS policy accepting only the web container's origin. **The consequence is a configuration constraint:** the API must not be configured with a permissive CORS origin and must not use `SameSite=None`. **The literal origin is a deployment value with no approved value** | `components.md` §6.2 · `component-dependency.md` §11 constraint 6 · SECURITY-08 · `u-8-…-functional-design-plan.md` Q21, §5 |
| 10 | Security Requirements | Does the web container hold database credentials? | **Never.** D-3 and SECURITY-07 fix that `web/` depends on the API over HTTP only and holds **no database credentials**, so there are none to leak. The web container is one of exactly three containers | D-3 · SECURITY-07 · `component-dependency.md` §11 constraint 3 · `unit-of-work.md` §6.3.8 row 5 · `u-8-…-functional-design-plan.md` Q12 |
| 11 | Security Requirements | What is the CORS posture? | **Never `Access-Control-Allow-Origin: *` on an authenticated endpoint** (SECURITY-08). The policy is fixed — only the web container's origin, never `SameSite=None` — and the literal origin is a deployment value. The API never calls `web/`: no callback, no webhook, no server-initiated push | SECURITY-08 · `component-dependency.md` §6.1, §10, §11 constraint 6 · `u-8-…-functional-design-plan.md` Q11, Q21 |
| 12 | Security Requirements | Does the web part validate input before sending? | **The server validates every input** (NFR-07, SECURITY-05), and the API is the authority on a 422. **No approved source states any client-side validation rule, and none is invented.** UX-02 requires that the form keeps what was typed and shows the error beside the field — a rendering obligation, not a pre-send check — Open Item 27 item 9 | NFR-07 · SECURITY-05 · UX-02 · SRS §2.1, §8.1 · `u-8-…-functional-design-plan.md` Q23, §5 · Open Item 27 |
| 13 | Tech Stack Selection | What is the stack at this unit? | **React (Next.js) in `web/`** by D-P1-01, with the three method shapes `apiClient.request<T>`, `useApiQuery<T>` and `useApiMutation<TInput, TOutput>`. **The Next.js route and component file layout is recorded as Construction's work** in `unit-of-work.md` §5.3 | D-P1-01 · `component-methods.md` §17 · `unit-of-work.md` §5.3 · `u-8-…-functional-design-plan.md` Q2, §5 |
| 14 | Tech Stack Selection | Which property-based testing framework? | **`fast-check`**, per PBT-09's JavaScript/TypeScript entry, integrated with the project's existing test runner. Recorded in this unit's `tech-stack-decisions.md`. **The runner itself remains a Construction-stage implementation detail.** The `e2e/` suite is fixed as **Playwright** by D-P1-01, and belongs to U-9 | PBT-09 · D-P1-01 · `execution-plan.md` NFR Requirements rationale · `u-9-…-functional-design-plan.md` §5 |
| 15 | Reliability Requirements | Where is a 401 handled? | **In one place.** `apiClient.request` raises `ApiError` with status 401, and the shell routes to the sign-in screen. This is the behaviour the expiry position requires: an expired session returns the user to sign-in | `component-methods.md` §17 · `application-design.md` §6.8 · `u-8-…-functional-design-plan.md` Q4 |
| 16 | Reliability Requirements | How does a field-level error reach the form? | The API's error payload is `{ code, message, field? }`, and `ApiError` carries all three. A 422's `field` selects which control shows the message, and the form state is not cleared | NFR-07 · UX-02 · SRS §2.1, §8.1 · `component-methods.md` §1.1, §17 · `u-8-…-functional-design-plan.md` Q14 |
| 17 | Maintainability Requirements | What coverage threshold binds here? | **NFR-17 — web 65%.** The API threshold is 80%. The coverage report is written **for each part**, and before hand-in every test passes and the linter reports no errors | NFR-17 · D-P1-23 · SRS §7.2 · mentor Test rule 8 |
| 18 | Maintainability Requirements | What is the `data-testid` obligation? | `code-generation.md`'s Automation Friendly Code Rules: **`data-testid` on interactive elements** — buttons, inputs, links, forms; **naming `{component}-{element-role}`**; **no dynamic or auto-generated ids** that change between renders; and **values stable across code changes**, changed only when the element's purpose changes. **U-9's browser-level checkpoints depend on those attributes existing.** The individual `data-testid` strings are a Code Generation detail | `code-generation.md` Automation Friendly Code Rules · `unit-of-work.md` §3.8, §6.3.8 row 9 · `u-8-…-functional-design-plan.md` Q17 |
| 19 | Maintainability Requirements | What code-quality obligation binds here? | NFR-19 — short functions, one shared piece instead of copies, no dead code or debug lines, comments only for *why*, **complexity ≤ 15** per function, **under 5%** duplication. NFR-20 — no linter rule switched off. NFR-21 — **no AI tool folder, its skills or its settings is committed** | NFR-19, NFR-20, NFR-21 · `requirements.md` §6.1 |
| 20 | Usability Requirements | What are this unit's four approved acceptance criteria? | **E-06-S9** — the whole of U-8's Gate F baseline, and its only story: **AC-1** any page on a phone-sized screen is readable without horizontal scrolling · **AC-2** every control is reachable and operable with the keyboard alone · **AC-3** every input has a real label and no placeholder is doing the label's job · **AC-4** one consistent style, with no filler text, no random gradients and no emoji used as icons. All four trace to **UX-04** and mentor Code and Git 6, and are checkpointed as **QA-224…QA-227** | `unit-of-work-story-map.md` §2 U-8 · `qa-checkpoints.md` QA-224…QA-227 · UX-04 · `u-8-…-functional-design-plan.md` Q16 |
| 21 | Usability Requirements | What else does the mentor's usability rule require? | **NFR-14** — names, letters and searches work in **Bangla as well as English**, from saving to printing. W-5 holds the **Bangla/English rendering**, the date and number formatting, the empty state, the field-level error and the paged list — **presentation, not a rule**: the working-day count is displayed, never computed there. Screens have real labels, one style, readable on a phone, usable with the keyboard | NFR-14 · `components.md` §3 W-5 · `component-dependency.md` §4 · `unit-of-work.md` §3.8 rule 7 · `u-8-…-functional-design-plan.md` Q9 |
| 22 | Usability Requirements | How are times rendered? | The API returns **UTC**; the web part renders in **Dhaka time (UTC+6)**. The rendering is presentation and belongs here, not in the API | NFR-08, NFR-12 · SRS §2.1 · `unit-of-work.md` §6.3.8 row 8 · `u-8-…-functional-design-plan.md` Q13 |
| 23 | Maintainability Requirements | Where does the sign-out control live? | **`application-design.md` §8.4 records that the sign-out control's placement in the `web/` shell is Functional Design's to decide, and no approved source fixes it.** W-1 is the auth screens and `services.md` §6.4's sign-out flow starts at *"web (W-1, the sign-out control)"*. The design places the control where the flow already starts — **W-1** — and records the placement as a **choice, not an approved fact** — Open Item 27 item 10 | `application-design.md` §8.4 · `services.md` §6.4 · `components.md` §3 W-1 · `u-8-…-functional-design-plan.md` Q20, §5 · Open Item 27 |
| 24 | Usability Requirements | Is a screen design created here? | **No.** Q10's answer forbids it — a recorded boundary condition of this unit. `frontend-components.md` describes component hierarchy, props and state, interaction flows, form validation rules and API integration points, and **no screen design** | `unit-of-work.md` §6.3.8 row 10 · `application-design.md` §8.4 · `u-8-…-functional-design-plan.md` Q18 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `nfr-requirements.md` | The NFRs that bind this unit by category; the SECURITY-04/07/08 obligations in full; the usability and accessibility obligations from E-06-S9 and UX-04; the `data-testid` automation obligation; the positions it must not invent; and the open parameters it carries forward |
| `tech-stack-decisions.md` | The React (Next.js) `web/` stack and its reason, the OpenAPI contract it consumes under D-UG-01, and the **PBT-09 `fast-check` selection** — recorded here, not in the approved SRS |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Any performance target, including page-load** | D-P1-23 records that none is defined — page-load is named in the decision itself |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **What the web part does with a 403** | The status map fixes 403 as "the role is wrong" and the shells are role-selected from the sign-in response — Open Item 27 item 8; **the user's call** |
| **Any client-side form validation rule** | NFR-07 and SECURITY-05 make the server the validator, UX-02 is a rendering obligation, and no approved source states a client-side rule — Open Item 27 item 9 |
| **The sign-out control's placement** | `application-design.md` §8.4 records it as Functional Design's to decide; the design places it at W-1 and records the placement as a choice — Open Item 27 item 10 |
| **The CORS origin value** | The **policy** is fixed — only the web container's origin, never `SameSite=None` — but the literal origin is a deployment value |
| **The Next.js route and component file layout** | `unit-of-work.md` §5.3 records it as Construction's work |
| **The individual `data-testid` strings** | Code Generation detail; the **naming rule** is fixed |
| **The default `pageSize` and its maximum** | No approved value; the web part renders whatever `pageSize` the API returned |
| **Any screen design** | Q10's answer forbids it |
| **The test-runner choice** | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and allocation, never new rules |
