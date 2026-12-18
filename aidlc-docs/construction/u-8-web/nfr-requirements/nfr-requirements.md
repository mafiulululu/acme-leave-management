# NFR Requirements — U-8 Web

**Stage:** Construction — NFR Requirements
**Unit:** U-8 Web
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-8-web-nfr-requirements-plan.md`
**Owns:** **W-1** Auth screens · **W-2** Employee shell · **W-3** Manager shell · **W-4** HR shell · **W-5** Shared UI
**Services:** *(none)* — `web/` has no service layer; it calls the API over HTTP · **Transactions:** *(none)* · **Depends on:** **the API's HTTP contract — not on a unit.** Under D-UG-01 the initial shared OpenAPI document is authored by U-3; U-4, U-5, U-6 and U-7 add their own endpoint contracts; **U-8 consumes it**

> This document writes **allocation and references**, never **new rules**. Every non-functional requirement below is read from an approved artefact and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.
>
> **The governing workflow** is `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-requirements.md`. Its eight question categories are the section order below.

---

## 1. What this document is

The approved Gate G plan records this stage as *"largely a confirmation and a per-unit allocation rather than an invention"*: the 29 NFRs are already specified at `requirements.md` §6.1, and the technology is already fixed by D-P1-01. **This document allocates the applicable ones to this unit and records the positions the stage must not invent.**

| | |
|---|---|
| **The NFR weight this unit carries** | **Usability, accessibility and browser-side security.** It is the only unit with UI, so it is where SECURITY-04's HTTP security headers, the `web` coverage threshold, E-06-S9's four acceptance criteria and the `data-testid` automation obligation land |
| **Gate F baseline** | 1 story · 4 acceptance criteria · 4 numbered checkpoints — `unit-of-work-story-map.md` §2 U-8 (E-06-S9) |
| **Unit boundary conditions** | 10 — `unit-of-work.md` §6.3.8 |
| **Carries** | The `data-testid` obligation U-9's browser-level checkpoints depend on |
| **The absence that is a design fact** | **There is no client-side working-day function anywhere in `web/`**, and no shared package between `api/` and `web/` |
| **What it allocates** | NFR-07, NFR-08, NFR-12, NFR-14, NFR-15, NFR-16, NFR-17, NFR-19, NFR-20, NFR-21, NFR-22 |
| **Extension rules it carries** | SECURITY-04, -05, -07, -08, -10 · PBT-09 |

---

## 2. Scalability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Design load** | **~120 employees and 8 managers** | D-P1-23 |
| **What the web part holds** | **No client-side cache of a business figure, no computed balance and no derived team — every figure shown comes from an API response.** It holds only what the approved method shapes imply: a `QueryResult<T>` for a read, a `MutationResult<TInput, TOutput>` for a write, and the form's own input values | `component-methods.md` §17 · `unit-of-work.md` §6.3.8 row 1 · `u-8-…-functional-design/domain-entities.md` §5 |
| **Does the web part hold a full result set?** | **No.** Every list response is `{ items, page, pageSize, total }`, and W-5's paged list renders the page the API returned. **There is no local pagination** — the web part holds no full result set to page through | `component-methods.md` §1 convention 6 · `components.md` §3 W-5 · SRS §2.1 |
| **The default `pageSize` and its maximum** | **Not fixed by any approved source**, and none is invented. The web part renders whatever `pageSize` the API returned | See §10 |
| **Client bundle budget, render budget, concurrent-user target** | **None defined by any approved source**, and none invented | D-P1-23 · `u-8-…-functional-design-plan.md` Q24, Q25 |

---

## 3. Performance Requirements

| Requirement | Position | Source |
|---|---|---|
| **Response time, page-load, throughput, concurrent users** | **None defined.** D-P1-23 records that none exists, and **names page-load in the decision itself**. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **Duplicated computation** | **Avoided structurally.** There is **no client-side working-day function anywhere in `web/`**, no `web/` component imports the working-day rule, and **there is no shared package between `api/` and `web/`**. The apply form sends `{ leaveTypeId, startDate, endDate }` to `POST /api/leave-requests/preview` and renders the response | `application-design.md` §6.10 · `components.md` §3 W-2 · `component-dependency.md` §4 · `unit-of-work.md` §6.3.8 row 2 · NFR-19 |
| **The preview may be called as often as the dates change** | It creates nothing, so the call is free of side effects. **This is a correctness property, not a performance target** | SRS §2.3 · `services.md` §5.4 |

---

## 4. Availability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Availability, RTO, RPO** | **None defined.** D-P1-26 records no guaranteed recovery objectives and best-effort recovery | D-P1-26 · `requirements.md` §6.3 |
| **When the API is unreachable** | **The approved sources do not state a web-side behaviour, and none is invented.** `apiClient.request` raises `ApiError` with the API's `code`, `message` and `field`. **No retry, no offline mode and no degraded read is specified** | `component-methods.md` §17 · `application-design.md` §6.8 |
| **A 401 is handled in one place** | `apiClient.request` raises `ApiError` with status 401 and the shell routes to the sign-in screen. **No component handles a 401 on its own**, so every shell inherits the same behaviour. This is what the expiry position requires: **an expired session returns the user to sign-in** | `component-methods.md` §17 · `application-design.md` §6.8 |
| **What the web part does with a 403** | **The approved sources do not say, and no screen is invented.** The status map fixes 403 as "the role is wrong", and the approved UX requirements name UX-01 through UX-04 only. The shells are role-selected from the sign-in response, so a 403 is an **out-of-contract state** for the shell that received it. **No error screen, redirect or toast is designed** — Open Item 27 item 8 | `component-methods.md` §1.3 · SRS §8.1 · `unit-of-work.md` §3.8 · Open Item 27 |

---

## 5. Security Requirements

### 5.1 HTTP security headers — SECURITY-04

**SECURITY-04 is Applicable at this unit: the HTML-serving endpoints are `web/`'s.** Its verification criteria are recorded here as obligations. **The approved SRS carries no CSP, HSTS, `X-Frame-Options`, `Referrer-Policy` or `nosniff` statement**, so these are the rule's own criteria — **no value is invented beyond what the rule itself states.**

| Obligation the rule states | Source |
|---|---|
| `Content-Security-Policy` with at minimum `default-src 'self'` | SECURITY-04 · `aidlc-state.md` SECURITY-04 |
| `Strict-Transport-Security: max-age=31536000; includeSubDomains` | SECURITY-04 |
| `X-Content-Type-Options: nosniff` | SECURITY-04 |
| `X-Frame-Options: DENY` or `SAMEORIGIN` | SECURITY-04 |
| `Referrer-Policy: strict-origin-when-cross-origin` | SECURITY-04 |
| **No `unsafe-inline` or `unsafe-eval` without a documented justification** | SECURITY-04 |

### 5.2 The credential — it never reaches the web part's JavaScript

| Obligation | Source |
|---|---|
| **The browser attaches it, not the code.** The HttpOnly cookie is sent automatically on a same-origin request | `component-methods.md` §17 · `components.md` §3 W-1 |
| **The web part never reads or sets the token.** No code under `web/` reads `document.cookie` or `localStorage` for the credential | `unit-of-work.md` §6.3.8 row 4 · `component-methods.md` §17 |
| **No `Authorization` header is assembled anywhere in `web/`** — `RequestOptions` has no such option | `component-methods.md` §17 · `u-8-…-functional-design/domain-entities.md` §2 |
| `SignInResult` carries `token`, and **the web part reads `user.role` and nothing else from it** — the API sets the token as an HttpOnly cookie before returning | `component-methods.md` §2.2, §17 · `u-8-…-functional-design/domain-entities.md` §6.5 |

### 5.3 CSRF and CORS — SECURITY-08

| Obligation | Source |
|---|---|
| **There is no CSRF token, and its absence is deliberate.** The controls are `SameSite=Strict` — a cross-site request does not carry the cookie at all, so it is unauthenticated and answers **401** — and a **closed** CORS policy accepting only the web container's origin | `components.md` §6.2 · `component-dependency.md` §11 constraint 6 · SECURITY-08 |
| **Never `Access-Control-Allow-Origin: *` on an authenticated endpoint** | SECURITY-08 |
| **The consequence is a configuration constraint:** the API must **not** be configured with a permissive CORS origin and must **not** use `SameSite=None`, or the `SameSite=Strict` protection is defeated | `component-dependency.md` §11 constraint 6 |
| **The literal origin is a deployment value with no approved value** — the **policy** is fixed, the value is not | See §10 |
| **The API never calls `web/`** — no callback, no webhook, no server-initiated push | `component-dependency.md` §6.1, §10 |

### 5.4 Network posture — SECURITY-07

| Obligation | Source |
|---|---|
| **The web container holds no database credentials and never connects to PostgreSQL** — so there are none to leak. No connection string, driver or credential appears anywhere under `web/` | D-3 · SECURITY-07 · `component-dependency.md` §11 constraint 3 · `unit-of-work.md` §6.3.8 row 5 |
| **`web/` reaches `api` over HTTP only**, on the internal service name over the Compose network | D-3 · `component-dependency.md` §6.1, §10 |
| **Exactly three containers** — `web`, `api`, PostgreSQL — and no fourth | D-P1-01, D-P1-31 |

### 5.5 Input validation — NFR-07, SECURITY-05

| Obligation | Source |
|---|---|
| **The server validates every input**, and the API is the authority on a 422 | NFR-07 · SECURITY-05 |
| **No approved source states any client-side validation rule, and none is invented.** UX-02 requires that the form keeps what was typed and shows the error beside the field — **a rendering obligation, not a pre-send check** — Open Item 27 item 9 | NFR-07 · SECURITY-05 · UX-02 · SRS §2.1, §8.1 · Open Item 27 |
| A 422's `field` selects which control shows the message, and **the form state is not cleared** | NFR-07 · UX-02 · `component-methods.md` §1.1, §17 |

### 5.6 Supply chain — SECURITY-10, NFR-22, NFR-21

| Obligation | Source |
|---|---|
| Packages with **no known high or critical security holes**; the **lock file is committed** | NFR-22 |
| Exact versions or lock files; a **configured dependency vulnerability scanner**; official or verified registries only; **no `latest` tags** | SECURITY-10 |
| **No AI tool folder, its skills or its settings is committed** | NFR-21 |

---

## 6. Tech Stack Selection

| Decision | Position | Source |
|---|---|---|
| **Language and framework** | **React (Next.js) in `web/`** | D-P1-01 |
| **The three method shapes** | `apiClient.request<T>(path, options?)` — the single way out · `useApiQuery<T>(path, deps)` — the only read path · `useApiMutation<TInput, TOutput>(path, method: 'POST')` — the only write path | `component-methods.md` §17 |
| **The mutating method is typed `'POST'`** | Every mutating endpoint in the SRS is a `POST` — sign in, sign out, preview, submit, cancel, approve, reject. **There is no `PUT`, `PATCH` or `DELETE` on the approved surface** | SRS §2.1–§2.5 · `component-methods.md` §17 |
| **The Next.js route and component file layout** | **Recorded as Construction's work**, and not fixed here | `unit-of-work.md` §5.3 |
| **The property-based testing framework** | **`fast-check`** — see `tech-stack-decisions.md` | PBT-09 · D-P1-01 |
| **The test runner** | **Not chosen here** — Jest or Vitest remains a Construction-stage implementation detail | `execution-plan.md` |
| **The browser-automation framework** | **Playwright**, fixed by D-P1-01 — and it belongs to **U-9** | D-P1-01 |

---

## 7. Reliability Requirements

| Requirement | Position | Source |
|---|---|---|
| **The failure type the web part handles** | **`ApiError` — raised by `apiClient.request` and by nothing else.** `{ status, code, message, field? }`. It carries the API's payload verbatim, so the web part does not re-interpret, translate or reshape a failure | `component-methods.md` §17 · `u-8-…-functional-design/domain-entities.md` §1 |
| **The statuses the web part can receive** | **200** success · **201** created, submit only · **204** no content, logout only · **401** routed to sign-in, in one place · **403** **not decided** · **404** another user's or team's record, or it does not exist · **409** already decided, self-approval, cancel after a decision, overlap, insufficient balance · **422** invalid input naming the bad field | `component-methods.md` §1.2, §1.3 · SRS §2.1–§2.5 |
| **Where a field-level error appears** | Beside the control the `field` names; with no `field`, in the form-level error area. **The form keeps what was typed** | NFR-07 · UX-02 · SRS §8.1 |
| **The web part does not map a `code` to a status** | That mapping is the API's, done once in C-15. The 409 is shared by several distinct reasons, and **the reason `code` distinguishes them in the payload** | `component-methods.md` §1.1, §1.2 · `components.md` C-15 |
| **The shell is selected by the API, not by the browser** | `user.role` in the sign-in response selects W-2, W-3 or W-4. **There is no role picker and no "which are you?" step** | D-P1-18 · `components.md` §3 W-1 · `unit-of-work.md` §6.3.8 row 3 |

---

## 8. Maintainability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Named tests** | Every acceptance criterion and edge case has at least one test named after it; API tests call each endpoint once with good input and once with bad, checking status code and body | NFR-15 · mentor Test rules 1, 3 |
| **The regression suite** | The QA checkpoints are the regression suite, run by one command before each push | NFR-16 |
| **Coverage** | **API 80%, web 65%** — **this unit is where the 65% binds**. The coverage report is written for each part, and before hand-in every test passes and the linter reports no errors | NFR-17 · SRS §7.2 · mentor Test rule 8 |
| **The baseline this unit carries** | **1 story, 4 criteria, 4 checkpoints** — E-06-S9, the whole of U-8's Gate F baseline | `unit-of-work-story-map.md` §2 U-8 · `qa-checkpoints.md` QA-224…QA-227 |
| **Code quality** | Short functions, one shared piece instead of copies, no dead code or debug lines, comments only for *why*; complexity **≤ 15** per function; **under 5%** duplication | NFR-19 |
| **Linter discipline** | **No linter rule is switched off** | NFR-20 |
| **Repository hygiene** | **No AI tool folder, its skills or its settings is committed** | NFR-21 |
| **Supply chain** | Packages with no known high or critical security holes; the lock file committed | NFR-22 |
| **The `data-testid` obligation** | `code-generation.md`'s Automation Friendly Code Rules fix four things: **`data-testid` on interactive elements** — buttons, inputs, links, forms; **naming `{component}-{element-role}`**; **no dynamic or auto-generated ids** that change between renders; and **values stable across code changes**, changed only when the element's purpose changes. **U-9's browser-level checkpoints depend on those attributes existing** | `code-generation.md` Automation Friendly Code Rules · `unit-of-work.md` §3.8, §6.3.8 row 9 |
| **The individual `data-testid` strings** | **A Code Generation detail** — the **naming rule** is fixed, the values are not | See §10 |
| **The deliverable it consumes** | The shared OpenAPI document authored by U-3 under D-UG-01, with the endpoint contracts U-4, U-5, U-6 and U-7 add. **This unit contributes no contract of its own — it consumes them.** **The file path is not fixed by any approved decision** | D-UG-01 · NFR-01 · `unit-of-work-dependency.md` §3.3 |

---

## 9. Usability Requirements

| Requirement | Position | Source |
|---|---|---|
| **E-06-S9 — this unit's whole Gate F baseline** | **AC-1** any page on a phone-sized screen is readable without horizontal scrolling (QA-224) · **AC-2** every control is reachable and operable with the keyboard alone (QA-225) · **AC-3** every input has a real label, and no placeholder is doing the label's job (QA-226) · **AC-4** one consistent style, with no filler text, no random gradients and no emoji used as icons (QA-227). **All four trace to UX-04** and the mentor's Code and Git rule 6 | `unit-of-work-story-map.md` §2 U-8 · `qa-checkpoints.md` QA-224…QA-227 · UX-04 |
| **UX-01 — the live preview** | The working days and the balance left appear as soon as both dates are picked. **The preview is a server call**: the form sends the dates and renders `workingDays`, `yearSplits` and `balances`. **It counts nothing itself** | UX-01 · SRS §2.3 · `components.md` §3 W-2 · `component-methods.md` §5, §17 |
| **`projected` may be negative** | The figure is rendered as returned — **showing it is the point** | `component-methods.md` §11 · `unit-of-work.md` §6.3.2 row 6 |
| **UX-02 — the error beside the field** | The API's `message` appears beside the control the `field` names, in plain words, and **the form keeps what was typed** | UX-02 · NFR-07 · SRS §8.1 |
| **UX-03 — the comment box on the decision step** | The comment box sits on the decision step (QA-116). The comment is optional on approve and required on reject; **the server is the authority on the 422** | UX-03 · SR-10 · INV-6 |
| **UX-04 — empty lists, phone and keyboard** | Empty lists say what to do next; every page works on a phone and with the keyboard alone. W-5 holds the empty state | UX-04 · SR-20 · `components.md` §3 W-5 |
| **NFR-14 — bilingual** | Names, letters and searches work in **Bangla as well as English**, from saving to printing. W-5 holds the Bangla/English rendering and **renders the name the API returned** — presentation, not a rule | NFR-14 · `components.md` §3 W-5 · `component-dependency.md` §4 · `unit-of-work.md` §3.8 rule 7 |
| **How times are rendered** | The API returns **UTC**; the web part renders in **Dhaka time (UTC+6)**. A working date is a `date`, not a timestamp, so **no timezone conversion applies to `startDate` or `endDate`** | NFR-08, NFR-12 · SRS §2.1 · `component-methods.md` convention 4 · `unit-of-work.md` §6.3.8 row 8 |
| **What the shells do not do** | W-3 does not widen the team and does not project a balance; W-4 exposes **no decision control** and **no letter control**; **no shell paginates locally** | `components.md` §3 W-3, W-4 · SRS §2.5 · D-P1-39 · `component-methods.md` convention 6 |
| **No screen design** | `frontend-components.md` describes hierarchy, props, state, flows, validation position and API integration points — **and no layout, no wireframe, no visual design**. This is a recorded boundary condition of the unit | `unit-of-work.md` §6.3.8 row 10 · `application-design.md` §8.4 |

---

## 10. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target, including page-load** | D-P1-23 records that none is defined — **page-load is named in the decision itself** |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **A client bundle budget, a render budget or a concurrent-user target** | No approved source states one |
| **What the web part does with a 403** | The status map fixes 403 as "the role is wrong" and the shells are role-selected from the sign-in response — Open Item 27 item 8; **the user's call** |
| **Any client-side form validation rule** | NFR-07 and SECURITY-05 make the server the validator, UX-02 is a rendering obligation, and no approved source states a client-side rule — Open Item 27 item 9 |
| **The sign-out control's placement** | `application-design.md` §8.4 records it as Functional Design's to decide; the design places it at W-1 and records the placement as a choice, not an approved fact — Open Item 27 item 10 |
| **The CORS origin value** | The **policy** is fixed — only the web container's origin, never `SameSite=None` — but the literal origin is a deployment value |
| **The Next.js route and component file layout** | `unit-of-work.md` §5.3 records it as Construction's work |
| **The individual `data-testid` strings** | A Code Generation detail; the **naming rule** is fixed |
| **The concrete `TInput` / `TOutput` bindings of each `useApiMutation` call** | The hook is generic; the approved method shapes fix the endpoints, and the bodies follow the API's contract — Construction's work |
| **The default `pageSize` and its maximum** | No approved value; the web part renders whatever `pageSize` the API returned |
| **Any screen design** | A recorded boundary condition of this unit |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; no approved decision fixes the path |
| **The test-runner choice** | Construction-stage implementation detail |

---

## 11. Extension compliance

### 11.1 Security Compliance

| Rule | Status at this unit |
|---|---|
| SECURITY-01 Encryption | **Not this unit's** — U-1's store |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 Application-level logging | **Not this unit's** — U-1's boundary; NFR-09 binds project-wide |
| **SECURITY-04** HTTP security headers | **Applicable — obligations allocated in §5.1.** The HTML-serving endpoints are `web/`'s |
| **SECURITY-05** Input validation | **Applicable in part** — the server is the validator and the API owns the 422 contract (§5.5); **no client-side rule is invented** |
| SECURITY-06 Least-privilege access policies | **Not this unit's** — U-3's role boundary |
| **SECURITY-07** Restrictive network configuration | **Applicable in part** — the web container holds no database credential and reaches the API over HTTP only (§5.4); the Compose posture is U-1's |
| **SECURITY-08** Application-level access control | **Applicable in part** — the CORS and `SameSite=Strict` posture is recorded in §5.3; the guard itself is U-3's |
| SECURITY-09 Security hardening | **Not this unit's** — U-1's error boundary |
| **SECURITY-10** Software supply chain security | **Applicable — obligations allocated in §5.6** |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in boundary |
| SECURITY-12 Authentication and credential management | **Not this unit's** — U-3's, with U-1's storage half. **This unit's obligation is the negative one recorded in §5.2** — it never reads or sets the credential |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15 |

**No security rule is non-compliant at this unit.** Five rules — SECURITY-04, -05, -07, -08 and -10 — are allocated here, **SECURITY-04 in full**.

### 11.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 … RESILIENCY-15 | **No rule-level surface at this unit.** `web/` holds no state of its own — no cache of a business figure, no computed balance, no derived team — and the one failure path it owns is the single-place 401 routing. RESILIENCY-08 is **N/A** project-wide |
| RESILIENCY-02, -03, -04, -09, -11, -14, -15 | **Guidance** — answered by Q26–Q33, steering design only, no certified target |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 11.3 PBT Compliance

| Rule | Status at this unit |
|---|---|
| **PBT-09** Framework selection | **Compliant** — `fast-check` selected and recorded in `tech-stack-decisions.md` |
| PBT-01, -02, -03, -04, -05, -06, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**This unit holds no property surface of its own.** `web/` holds no leave logic — no working-day count, no balance projection, no team widening, no decision — so there is no round-trip, invariant, idempotence or state-machine property to write here. **PBT-09 binds at this stage regardless**, because the framework selection is a project-level obligation.

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See the U-2 plan's Q17 and U-2's `nfr-requirements.md` §8.1.

---

**End of `nfr-requirements.md` for U-8.**
