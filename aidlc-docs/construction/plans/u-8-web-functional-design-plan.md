# Functional Design Plan — U-8 Web

**Stage:** Construction — Functional Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/functional-design.md`
**Authorized by:** the user's Construction authorization of 2026-12-15 — all nine units, one continuous execution.
**Unit slug:** `u-8-web` — a directory-placement choice only.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The five `web/` components. **It holds no leave logic of its own** |
| **Owns** | **W-1** Auth screens · **W-2** Employee shell · **W-3** Manager shell · **W-4** HR shell · **W-5** Shared UI |
| **Services** | *(none)* — `web/` has no service layer; it calls the API over HTTP |
| **Transactions** | *(none)* |
| **Depends on** | **The API's HTTP contract — not on a unit.** Under **D-UG-01** the initial shared OpenAPI document is authored by **U-3**; U-4, U-5, U-6 and U-7 add or update their own endpoint contracts in it; **U-8 consumes it** |
| **Gate F baseline** | 1 story · 4 acceptance criteria · 4 numbered checkpoints — `unit-of-work-story-map.md` §2, U-8 (E-06-S9) |
| **Unit boundary conditions** | 10 — `unit-of-work.md` §6.3.8 |
| **Carries** | The `data-testid` obligation U-9's browser-level checkpoints depend on |
| **The artefact this unit adds beyond the standard three** | `frontend-components.md` — the **only** unit in the nine that produces it |

**Step 1 sources read.** `unit-of-work.md` §3.8, §4.2, §5.3, §5.4, §6.3.8 · `unit-of-work-story-map.md` §1.2–§1.6, §2 U-8 (E-06-S9), §3, §4 · `srs.md` §2.1–§2.5, §3.1, §3.3, §3.6, §5, §7.1, §7.2, §7.4, §8.1 · `components.md` §3 (W-1…W-5), §4, §5, §6.2 · `component-methods.md` §1, §1.1, §17 · `services.md` §4.7, §6.1–§6.4 · `component-dependency.md` §1 D-3, §2, §4, §6.1, §7.1–§7.5, §10, §11 constraints 3, 6, 8 · `application-design.md` §5.1, §6.8, §6.10, §8.1, §8.4 · `code-generation.md` Automation Friendly Code Rules · `unit-of-work-dependency.md` §3.3, §4.2–§4.4.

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
| 1 | Business Logic Modeling | What does `web/` do, and what does it not do? | It calls the API over HTTP and **holds no leave logic of its own** — no working-day count, no balance projection, no team widening, no decision. Every authoritative rule and calculation stays in the backend. Q4's answer places presentation in the frontend and leaves every rule behind the API; **that sentence is U-8's whole boundary** | `components.md` §3 · Q4 answer · Q10 answer · `unit-of-work.md` §3.8, §6.3.8 row 1 |
| 2 | Business Logic Modeling | What are the three method shapes? | `apiClient.request<T>(path, options?)` — the single way the web part reaches the API, raising `ApiError` with the API's `code`, `message` and `field`; `useApiQuery<T>(path, deps)` → `{ data, loading, error, refetch }`; `useApiMutation<TInput, TOutput>(path, method: 'POST')` → `{ mutate, pending, error }`. **The write hook's method is typed `'POST'`** — the only two writes on the approved surface that are not `POST` are none: every mutating endpoint in the SRS is a `POST`. `GET` is reached through `useApiQuery` | `component-methods.md` §17 |
| 3 | Business Logic Modeling | How does the credential reach the API? | **The browser attaches it, not the code.** The HttpOnly cookie is sent automatically on a same-origin request; **the web part never reads or sets the token**. No `Authorization` header is assembled anywhere in `web/` | Q8 answer · `component-methods.md` §17 · `components.md` §3 W-1 · `unit-of-work.md` §6.3.8 row 4 |
| 4 | Business Logic Modeling | Where is a 401 handled? | **In one place.** `apiClient.request` raises `ApiError` with status 401, and the shell routes to the sign-in screen. This is the behaviour the expiry position requires: an expired session returns the user to sign-in | `component-methods.md` §17 · `application-design.md` §6.8 |
| 5 | Domain Model | Which shell does the web part show, and who decides? | **The API's response decides.** The sign-in response carries `user: { id, fullName, role }`, the role is read **exclusively from the account record**, and **the sign-in screen has no role picker** and no "which are you?" step. The response tells the web part which shell to show, and the web part shows it | D-P1-18 · `components.md` §3 W-1 · `unit-of-work.md` §6.3.8 row 3 |
| 6 | Domain Model | What does the apply form send to the preview, and what does it render? | It sends `{ leaveTypeId, startDate, endDate }` to `POST /api/leave-requests/preview` and renders the response — `workingDays`, `yearSplits` and `balances: { year, current, projected }[]`. **It does not count the days itself, and there is no client-side working-day function anywhere in `web/`.** The preview creates nothing, so the form may call it as often as the dates change | UX-01 · SRS §2.3 · `components.md` §3 W-2 · `component-methods.md` §5, §17 · `unit-of-work.md` §6.3.8 row 2 |
| 7 | Business Rules | What does the manager shell render? | Exactly what the API returned. The team list is **the one-level-deep team** — it does not widen the team and does not compute a subtree. The decision view shows the **current and the projected** balance per affected year **as the API returned them**; it projects nothing itself. The comment box sits on the decision step (QA-116) | `components.md` §3 W-3 · `component-methods.md` §7 · `unit-of-work.md` §3.8 rules 4–5 |
| 8 | Business Rules | What does the HR shell expose? | Every employee's records and balances, filterable — and **no decision controls at all**, because C-7 exposes no decision. The shell exposes what the component exposes | D-P1-39 · `components.md` §3 W-4 · `unit-of-work.md` §6.3.8 row 6 |
| 9 | Business Rules | What does W-5 hold? | The empty state, the field-level error, the paged list, the date and number formatting, and the Bangla/English rendering. **W-5 depends on nothing but itself** and holds no logic — it renders what it is given. The date and number formatting is **presentation, not a rule**: the working-day count is displayed, never computed there | `components.md` §3 W-5 · `component-dependency.md` §4 · `unit-of-work.md` §3.8 rule 7 |
| 10 | Business Rules | Which `web/` components depend on which? | **W-2, W-3 and W-4 each depend on W-5 and on the API, and on nothing else.** The three shells are peers; no shell depends on another shell. W-1 depends on the API only. **No `web/` component imports the working-day rule** — there is no shared package between `api/` and `web/` | `component-dependency.md` §4 |
| 11 | Data Flow | How does the web part reach the API? | Over HTTP, `web/` → `api` on the internal service name, over the Compose network. **The API never calls `web/`** — no callback, no webhook, no server-initiated push. A JSON body is returned for everything **except the letter**, which is `application/pdf` | `component-dependency.md` §6.1, §10 |
| 12 | Data Flow | Does the web container touch PostgreSQL? | **Never.** D-3 and SECURITY-07 fix that `web/` depends on the API over HTTP only and holds **no database credentials**, so there are none to leak. The web container is one of exactly three containers | D-3 · SECURITY-07 · `component-dependency.md` §11 constraint 3 · `unit-of-work.md` §6.3.8 row 5 |
| 13 | Data Flow | How are times rendered? | The API returns **UTC**; the web part renders in **Dhaka time (UTC+6)**. The rendering is presentation and belongs here, not in the API | NFR-08, NFR-12 · SRS §2.1 · `unit-of-work.md` §6.3.8 row 8 |
| 14 | Error Handling | How does a field-level error reach the form? | The API's error payload is `{ code, message, field? }`, and `ApiError` carries all three. UX-02 requires the error to appear **beside the field, in plain words, with the form keeping what was typed** — so a 422's `field` selects which control shows the message, and the form state is not cleared | NFR-07 · UX-02 · SRS §2.1, §8.1 · `component-methods.md` §1.1, §17 |
| 15 | Error Handling | What does the web part do with a 403? | **The approved sources do not say, and the design does not invent a screen.** The status map fixes 403 as "the role is wrong", and the approved UX requirements name UX-01 through UX-04 only. The shells are role-selected from the sign-in response, so a 403 is an out-of-contract state for the shell that received it. **No error screen, redirect or toast is designed** — recorded in §5 | `component-methods.md` §1.3 · SRS §8.1 · `unit-of-work.md` §3.8 |
| 16 | Business Scenarios | What are this unit's four approved acceptance criteria? | **E-06-S9** — the whole of U-8's Gate F baseline, and it is the only story: **AC-1** any page on a phone-sized screen is readable without horizontal scrolling · **AC-2** every control is reachable and operable with the keyboard alone · **AC-3** every input has a real label and no placeholder is doing the label's job · **AC-4** one consistent style, with no filler text, no random gradients and no emoji used as icons. All four trace to **UX-04** and mentor Code and Git 6 | `unit-of-work-story-map.md` §2 U-8 · `qa-checkpoints.md` QA-224…QA-227 |
| 17 | Business Scenarios | What is the `data-testid` obligation, exactly? | `code-generation.md`'s Automation Friendly Code Rules: **`data-testid` on interactive elements** (buttons, inputs, links, forms); **naming `{component}-{element-role}`**; **no dynamic or auto-generated ids** that change between renders; and **values stable across code changes**, changed only when the element's purpose changes. **U-9's browser-level checkpoints depend on those attributes existing**, which is why the obligation is carried by the unit that owns the UI | `code-generation.md` Automation Friendly Code Rules · `unit-of-work.md` §3.8, §6.3.8 row 9 |
| 18 | Business Scenarios | Is a screen design created here? | **No.** Q10's answer forbids it — it is a recorded boundary condition of this unit. The Functional Design describes component hierarchy, props and state, interaction flows, form validation rules and API integration points, and **no screen design** | Q10 answer · `unit-of-work.md` §6.3.8 row 10 · `application-design.md` §8.4 |
| 19 | Integration Points | What contract does U-8 consume, and who writes it? | **The shared OpenAPI document.** Under **D-UG-01** U-3 authors and publishes the initial document with the 17 endpoints' paths, methods, access rules and status codes; U-4, U-5, U-6 and U-7 add or update their own endpoint contracts; **U-8 consumes it**. The document is a **document artefact**, not a component, service or transaction. **Its file path is not fixed** — NFR-01 fixes only that it is committed, named `openapi`/`swagger`/`api-docs`, `.yaml`/`.yml`/`.json`, at most four folders deep, and matches every endpoint | **D-UG-01** · NFR-01 · `unit-of-work.md` §3.8, §5.6 · `unit-of-work-dependency.md` §3.3 |
| 20 | Integration Points | Where does the sign-out control live? | **`application-design.md` §8.4 records that the sign-out control's placement in the `web/` shell is Functional Design's to decide, and no approved source fixes it.** W-1 is the auth screens and `services.md` §6.4's sign-out flow starts at *"web (W-1, the sign-out control)"*. The design therefore places the control where the flow already starts — **W-1** — and records that the placement is a design choice, not an approved fact | `application-design.md` §8.4 · `services.md` §6.4 · `components.md` §3 W-1 |
| 21 | Integration Points | Is there a CSRF token in the web part? | **No.** `components.md` §6.2 records its absence as deliberate. The controls are `SameSite=Strict` — a cross-site request does not carry the cookie at all, so it is unauthenticated and answers 401 — and a **closed** CORS policy accepting only the web container's origin. **The consequence is a configuration constraint:** the API must not be configured with a permissive CORS origin and must not use `SameSite=None`. **The literal origin is a deployment value** | `components.md` §6.2 · Q8 answer · `component-dependency.md` §11 constraint 6 |
| 22 | Frontend Components | What does `frontend-components.md` contain? | Exactly what the workflow's Step 6 requires: **component hierarchy and structure**, **props and state definitions for each component**, **user interaction flows**, **form validation rules**, and **API integration points** — which backend endpoint each component uses. It carries the `data-testid` naming table and **no screen design** | `functional-design.md` Step 6 · Q10 answer · `unit-of-work.md` §6.3.8 row 10 |
| 23 | Frontend Components | Does `web/` validate a form before sending it? | **The server validates every input** (NFR-07, SECURITY-05), and the API is the authority on a 422. **No approved source states any client-side validation rule**, and none is invented. UX-02 requires that the form keeps what was typed and shows the error beside the field — which is a rendering obligation, not a pre-send check. The design records that the server is the only stated validator and leaves client-side validation as an open parameter | NFR-07 · SECURITY-05 · UX-02 · SRS §2.1, §8.1 |
| 24 | Frontend Components | What state does each shell hold? | Only what the approved method shapes imply: `QueryResult<T> = { data, loading, error, refetch }` for a read and `MutationResult<TInput, TOutput> = { mutate, pending, error }` for a write, plus the form's own input values. **No client-side cache of a business figure, no computed balance and no derived team** — every figure shown comes from an API response | `component-methods.md` §17 · `unit-of-work.md` §6.3.8 row 1 |
| 25 | Frontend Components | Does the web part paginate locally? | **No.** Every list response is `{ items, page, pageSize, total }`, and W-5's paged list renders the page the API returned. The web part holds no full result set to page through | `component-methods.md` §1 convention 6 · `components.md` §3 W-5 · SRS §2.1 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `business-logic-model.md` | `apiClient.request`, `useApiQuery` and `useApiMutation` in full; the single-place 401 routing; the cookie-attachment rule; the preview-is-a-server-call contract; and the five shells' rendering obligations |
| `business-rules.md` | The 10 unit boundary conditions of §6.3.8 as executable checks, plus E-06-S9's four acceptance criteria as stated, the `data-testid` obligation in full, and the no-leave-logic boundary |
| `domain-entities.md` | `ApiError`, `RequestOptions`, `QueryResult<T>`, `MutationResult<TInput, TOutput>`, the API's error payload as the web part consumes it, and the response shapes each shell renders |
| `frontend-components.md` | The W-1…W-5 hierarchy; each component's props and state; the interaction flows; the form-validation position; the endpoint each component calls; and the `data-testid` naming table. **No screen design** |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **What the web part does with a 403** | The status map fixes 403 as "the role is wrong" and the shells are role-selected from the sign-in response, so a 403 is out of contract for the shell that received it. **No error screen, redirect or toast is designed** — see question 15 |
| **Any client-side form validation rule** | NFR-07 and SECURITY-05 make the server the validator, UX-02 is a rendering obligation, and **no approved source states a client-side rule** — see question 23 |
| **The sign-out control's placement** | `application-design.md` §8.4 records it as Functional Design's to decide; the design places it at W-1 because that is where `services.md` §6.4's flow starts, and records the placement as a choice, not an approved fact — see question 20 |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; **no approved decision fixes the path** |
| The CORS origin value | The **policy** is fixed — only the web container's origin, never `SameSite=None` — but the literal origin is a deployment value |
| The Next.js route and component file layout | `unit-of-work.md` §5.3 records it as Construction's work |
| The default `pageSize` and its maximum | No approved value; the web part renders whatever `pageSize` the API returned |
| Any screen design | Q10's answer forbids it |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |
