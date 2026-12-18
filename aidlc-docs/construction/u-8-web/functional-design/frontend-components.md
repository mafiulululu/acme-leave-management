# Frontend Components — U-8 Web

**Stage:** Construction — Functional Design
**Unit:** U-8 Web
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-8-web-functional-design-plan.md`
**Owns:** **W-1** Auth screens · **W-2** Employee shell · **W-3** Manager shell · **W-4** HR shell · **W-5** Shared UI

> **This document contains no screen design.** Q10's answer forbids it, and it is a recorded boundary condition of this unit (`unit-of-work.md` §6.3.8 row 10 · `application-design.md` §8.4). It describes **component hierarchy and structure**, **props and state**, **user interaction flows**, **form validation rules**, and **API integration points** — and nothing about layout, spacing, colour or visual arrangement.
>
> **It writes design, never new rules.** Every rule is read from an approved artefact and cited. Where an approved source is silent, the silence is recorded rather than filled.

---

## 1. The component hierarchy

```
web/
├── apiClient                     ← the single HTTP exit (§3)
├── useApiQuery                   ← the read hook (§3)
├── useApiMutation                ← the write hook (§3)
│
├── W-1  Auth screens             → api only
│     └── sign-in form
│     └── sign-out control
│
├── W-2  Employee shell           → W-5, api
│     ├── requests list
│     ├── request detail
│     ├── apply form  ──▶ preview ──▶ submit
│     ├── cancel action
│     ├── balances list
│     └── letter download
│
├── W-3  Manager shell            → W-5, api
│     ├── team list               (pending first)
│     └── decision view           (comment box + current/projected balance)
│           ├── approve
│           └── reject
│
├── W-4  HR shell                 → W-5, api
│     ├── every-employee requests list
│     ├── request detail
│     └── every-employee balances list
│
└── W-5  Shared UI                → nothing
      ├── empty state
      ├── field-level error
      ├── paged list
      ├── date / number formatting
      └── Bangla / English rendering
```

**Source:** `components.md` §3 · `component-dependency.md` §4 · `component-methods.md` §17.

### 1.1 The hierarchy rules

| Rule | Statement | Source |
|------|-----------|--------|
| W-2, W-3, W-4 → W-5 and api | And nothing else | `component-dependency.md` §4 |
| W-1 → api only | No W-5 dependency | `component-dependency.md` §4 |
| W-5 → nothing | It holds no logic and imports no shell | `component-dependency.md` §4 |
| **The three shells are peers** | No shell depends on another shell | `component-dependency.md` §4 |
| No shared package with `api/` | No `web/` component imports the working-day rule | Q10's answer · `component-dependency.md` §4 |

---

## 2. Which shell is shown — the API decides

**The sign-in response carries `user: { id, fullName, role }`, and the role is read exclusively from the account record.** The sign-in screen has **no role picker** and no "which are you?" step. The response tells the web part which shell to show, and the web part shows it (D-P1-18 · `components.md` W-1 · `unit-of-work.md` §6.3.8 row 3).

| `user.role` | Shell |
|-------------|-------|
| `EMPLOYEE` | W-2 |
| `MANAGER` | W-3 |
| `HR_OFFICER` | W-4 |

**The role is a property of the account record, never a request parameter** (D-P1-18 · SR-15).

---

## 3. The three shared method shapes

### 3.1 `apiClient.request<T>(path, options?)`

```
apiClient.request<T>(path: string, options?: RequestOptions): Promise<T>
```

| | |
|---|---|
| **Input** | `path`, `options` — the method, the body, the query |
| **Output** | `Promise<T>` — the parsed response |
| **Raises** | `ApiError` — with the API's `code`, `message` and `field` |

**Every request the web part makes goes through this one function.** There is no second HTTP client, no direct `fetch` in a component, and no assembled `Authorization` header anywhere in `web/`.

**The credential is attached by the browser, not by this code.** The HttpOnly cookie is sent automatically on a same-origin request; the web part never reads or sets the token (Q8's answer · `component-methods.md` §17).

**A 401 is handled in one place.** The client raises `ApiError` with status 401, and the shell routes to the sign-in screen. This is the behaviour the expiry position requires: an expired session returns the user to sign-in (`component-methods.md` §17 · `application-design.md` §6.8).

### 3.2 `useApiQuery<T>(path, deps)`

```
useApiQuery<T>(path: string, deps: unknown[]): QueryResult<T>
```

**`QueryResult<T>` — `{ data, loading, error, refetch }`.** This is the only read path; `GET` is reached through it.

### 3.3 `useApiMutation<TInput, TOutput>(path, method)`

```
useApiMutation<TInput, TOutput>(path: string, method: 'POST'): MutationResult<TInput, TOutput>
```

**`MutationResult<TInput, TOutput>` — `{ mutate, pending, error }`.**

**The method is typed `'POST'`** — every mutating endpoint in the SRS is a `POST`. There is no `PUT`, `PATCH` or `DELETE` on the approved surface.

---

## 4. Props and state, per component

**The approved method shapes imply exactly two state shapes, plus the form's own input values.** No component holds a client-side cache of a business figure, a computed balance or a derived team — **every figure shown comes from an API response** (`component-methods.md` §17 · `unit-of-work.md` §6.3.8 row 1).

### 4.1 W-1 — Auth screens

| Element | Props | State |
|---------|-------|-------|
| **The sign-in form** | — | `email: string`, `password: string`, `pending: boolean`, `error: ApiError \| undefined` |
| **The sign-out control** | — | `pending: boolean`, `error: ApiError \| undefined` |

**Props: none.** The sign-in form takes no props — it is the entry point.

**No role state.** The form sends `{ email, password }` only; the role is not requested, not held and not chosen (D-P1-18).

**No token state.** The web part never reads or sets the token (Q8's answer · `unit-of-work.md` §6.3.8 row 4).

### 4.2 W-2 — Employee shell

| Element | Props | State |
|---------|-------|-------|
| **The requests list** | `result: QueryResult<PagedResult<LeaveRequestSummary>>` | `query: { page, pageSize, status?, year? }` |
| **The request detail** | `result: QueryResult<LeaveRequestDetail>` | — |
| **The apply form** | `leaveTypes: LeaveType[]` | `leaveTypeId`, `startDate`, `endDate`, `reason`, `preview: QueryResult<LeaveRequestPreview>`, `submit: MutationResult<LeaveRequestDraft, LeaveRequestDetail>` |
| **The cancel action** | `requestId: RequestId` | `cancel: MutationResult<void, LeaveRequestDetail>` |
| **The balances list** | `result: QueryResult<PagedResult<LeaveBalanceView>>` | `query: { page, pageSize, year? }` |
| **The letter download** | `requestId: RequestId`, `locale: Locale` | `pending`, `error` |

**The apply form's `preview` is a `QueryResult`, not a computed value.** It is the result of a server call to `POST /api/leave-requests/preview`. **There is no client-side working-day function anywhere in `web/`** (Q10's answer · UX-01 · `component-methods.md` §5, §17).

**The apply form holds `reason` but the preview does not read it.** SRS §2.3 states the preview takes `leave_type_id`, `start_date` and `end_date`, and that *the reason is not needed to compute the figures*.

### 4.3 W-3 — Manager shell

| Element | Props | State |
|---------|-------|-------|
| **The team list** | `result: QueryResult<PagedResult<TeamRequestSummary>>` | `query: { page, pageSize, status?, year? }` |
| **The decision view** | `result: QueryResult<TeamRequestDetail>` | `comment: string`, `approve: MutationResult<ApprovalInput, TeamRequestDetail>`, `reject: MutationResult<RejectionInput, TeamRequestDetail>` |

**`comment` is one field on the decision step**, used by both approve and reject — optional on approve, required on reject (SR-10 · INV-6 · UX-03 · QA-116).

**The decision view holds no computed balance.** `balances: { year, current, projected }[]` comes from the API; the view renders `current` and `projected` as returned and **projects nothing itself** (`components.md` W-3 · `component-methods.md` §7 · `unit-of-work.md` §3.8 rule 5).

**The team list holds no team state.** There is no `teamId` — the team is a filter on the actor, resolved by the API (`component-methods.md` §7).

### 4.4 W-4 — HR shell

| Element | Props | State |
|---------|-------|-------|
| **The every-employee requests list** | `result: QueryResult<PagedResult<LeaveRequestSummary>>` | `query: { page, pageSize, employeeId?, status?, year?, leaveTypeId? }` |
| **The request detail** | `result: QueryResult<LeaveRequestDetail>` | — |
| **The every-employee balances list** | `result: QueryResult<PagedResult<LeaveBalanceView>>` | `query: { page, pageSize, employeeId?, year? }` |

**No mutation state at all.** W-4 holds no `MutationResult`, because C-7 exposes no decision and no write route (D-P1-39 · `components.md` W-4 · `unit-of-work.md` §6.3.8 row 6).

**The filter is the query.** Unlike W-2 and W-3, whose filter is the actor or the actor's team, W-4's filter is the query — the role is the authorisation (SR-16 · SRS §2.5).

### 4.5 W-5 — Shared UI

| Element | Props | State |
|---------|-------|-------|
| **The empty state** | `message: string` | — |
| **The field-level error** | `message: string`, `field?: string` | — |
| **The paged list** | `items: T[]`, `page`, `pageSize`, `total`, `onPageChange` | — |
| **The date / number formatting** | `value: WorkingDate \| Instant \| number` | — |
| **The Bangla / English rendering** | `nameEn: string`, `nameBn: string`, `locale: Locale` | — |

**W-5 holds no state of its own.** It depends on nothing but itself and renders what it is given (`component-dependency.md` §4 · `components.md` W-5).

**The date and number formatting is presentation, not a rule: the working-day count is displayed, never computed here** (`components.md` W-5).

---

## 5. User interaction flows

### 5.1 Sign in

| # | Step | Endpoint |
|---|------|----------|
| 1 | The user types `email` and `password` | — |
| 2 | The form calls `useApiMutation('POST /api/auth/login')` with `{ email, password }` | `POST /api/auth/login` |
| 3 | The API sets the HttpOnly cookie and returns `{ token, expiresAt, user: { id, fullName, role } }` | — |
| 4 | **The web part reads `user.role` and selects the shell** — W-2, W-3 or W-4 | — |
| 5 | A 401 renders the API's message; the form keeps what was typed | — |

**No role picker. No "which are you?" step.** The response decides (D-P1-18 · `components.md` W-1).

### 5.2 Sign out

| # | Step | Endpoint |
|---|------|----------|
| 1 | The user activates the sign-out control in W-1 | — |
| 2 | The control calls `useApiMutation('POST /api/auth/logout')` | `POST /api/auth/logout` |
| 3 | The API emits the clearing cookie and answers **204** with no body | — |
| 4 | The web part routes to the sign-in screen | — |

**The placement of the control in W-1 is a design choice, not an approved fact** — `application-design.md` §8.4 records the placement as Functional Design's to decide, and the design places it where `component-dependency.md` §7.2's flow already starts. See §9.

**The logout has no Gate F story, criterion or checkpoint** — Open Item 25. No testid obligation is created for it beyond the general rule in §7.

### 5.3 Apply — preview, then submit

| # | Step | Endpoint |
|---|------|----------|
| 1 | The user picks a leave type and both dates | — |
| 2 | **The form calls the preview** with `{ leaveTypeId, startDate, endDate }` | `POST /api/leave-requests/preview` |
| 3 | The form renders `workingDays`, `yearSplits` and `balances: { year, current, projected }[]` | — |
| 4 | The user may change the dates; **step 2 repeats** | `POST /api/leave-requests/preview` |
| 5 | The user types the `reason` and submits | `POST /api/leave-requests` |
| 6 | A **201** renders the created request; a **409** renders the API's message; a **422** renders beside the named field | — |

**The preview creates nothing**, so step 2 may run as often as the dates change (SRS §2.3 · `services.md` §5.4).

**The preview does not refuse on overlap or on insufficient balance** — it reports the figures. `projected` may be negative, and the form renders it as returned, because showing that figure is the point (`component-methods.md` §11 · `unit-of-work.md` §6.3.2 row 6).

**The reason is not needed to compute the figures** — the preview does not read it (SRS §2.3).

**The browser never counts a working day.** There is no client-side working-day function anywhere in `web/` (Q10's answer · UX-01).

### 5.4 Cancel

| # | Step | Endpoint |
|---|------|----------|
| 1 | The user opens their own pending request | `GET /api/leave-requests/:id` |
| 2 | The user activates cancel | `POST /api/leave-requests/:id/cancel` |
| 3 | A **200** renders the request with status `CANCELLED`; a **409** renders the API's message; a **404** renders the API's message | — |

**The record is retained, not deleted** (SR-08 · INV-9 · D-P1-08).

### 5.5 Download the letter

| # | Step | Endpoint |
|---|------|----------|
| 1 | The user opens their own **approved** request | `GET /api/leave-requests/:id` |
| 2 | The user picks a locale and activates the download | `GET /api/leave-requests/:id/letter?locale=en\|bn` |
| 3 | A **200** delivers `application/pdf`; a **404** renders the API's message | — |

**The only non-JSON body in the system** (SRS §2.3 · `component-methods.md` §9).

**No letter control appears in W-4** — the HR officer has no letter endpoint, and a letter requested as the HR officer answers 404 (SRS §2.5 · D-P1-15).

**The manager entitlement for a letter is the subject of a recorded contradiction between approved documents** — see U-7's `business-rules.md` §7. The web part renders no control that the API would refuse; it exposes the download only where the approved access permits it.

### 5.6 Decide — approve or reject

| # | Step | Endpoint |
|---|------|----------|
| 1 | The manager opens the team list — **pending first** | `GET /api/manager/leave-requests` |
| 2 | The manager opens one request | `GET /api/manager/leave-requests/:id` |
| 3 | The decision view renders the reason, the year splits, and `balances: { year, current, projected }[]` | — |
| 4 | The manager types an optional comment and activates **approve** | `POST /api/manager/leave-requests/:id/approve` |
| 5 | **Or** types a required comment and activates **reject** | `POST /api/manager/leave-requests/:id/reject` |
| 6 | A **200** renders the decided request; a **409** renders the API's message; a **422** on a missing comment renders beside the named field | — |

**The comment box sits on the decision step** (UX-03 · QA-116).

**The view projects nothing itself** — `current` and `projected` come from the API (Q6's answer · D-P1-17).

**The list does not widen the team** — the one-level-deep team is the API's answer (Q2's answer · `components.md` W-3).

**The reason is visible in the decision view and not in the list** (SRS §2.4 · D-P1-22).

### 5.7 Browse as HR

| # | Step | Endpoint |
|---|------|----------|
| 1 | The HR officer opens the every-employee list | `GET /api/hr/leave-requests` |
| 2 | The officer filters by employee, status, year or leave type | the same endpoint, with a query |
| 3 | The officer opens one record | `GET /api/hr/leave-requests/:id` |
| 4 | The officer opens the balances list | `GET /api/hr/balances` |

**No decision control and no letter control appear.** C-7 exposes no decision, and the HR officer has no letter endpoint (D-P1-39 · SRS §2.5).

### 5.8 The 401 flow — one place

**`apiClient.request` raises `ApiError` with status 401, and the shell routes to the sign-in screen.** No component handles a 401 on its own, so every shell inherits the same behaviour (`component-methods.md` §17 · `application-design.md` §6.8).

---

## 6. Form validation rules

### 6.1 The server is the only stated validator

| Rule | Statement | Trace |
|------|-----------|--------|
| The server validates every input | NFR-07 · SECURITY-05 | NFR-07 · SECURITY-05 |
| The API is the authority on a 422 | The web part does not decide what is valid | `component-methods.md` convention 3 |
| The error appears beside the field | The 422's `field` selects which control shows the message | UX-02 · NFR-07 |
| In plain words | The API's `message` is rendered as returned | UX-02 |
| **The form keeps what was typed** | The form state is not cleared on a refusal | UX-02 |
| A 409 renders the API's message | Overlap, insufficient balance, already decided, self-approval | `component-methods.md` §1.3 |

### 6.2 No client-side validation rule is stated by any approved source

**NFR-07 and SECURITY-05 make the server the validator. UX-02 is a rendering obligation, not a pre-send check. No approved source states any client-side validation rule, and none is invented.**

**The design records that the server is the only stated validator and leaves client-side validation as an open parameter.** See §9.

### 6.3 What is a rendering obligation, not a validation rule

| Obligation | What it means | Trace |
|------------|---------------|-------|
| Every input has a real label | No placeholder is doing the label's job | E-06-S9 AC-3 · QA-226 |
| The error sits beside the field | The `field` names the control | UX-02 |
| The form keeps what was typed | No state is cleared on a refusal | UX-02 |
| The empty state says what to do | It names the available action | UX-04 · QA-223 |

**None of these is a pre-send check.** They are how a response is rendered.

---

## 7. The `data-testid` obligation and naming table

### 7.1 The four approved rules

| # | Rule | Source |
|---|------|--------|
| 1 | `data-testid` on **interactive elements** — buttons, inputs, links, forms | `code-generation.md` Automation Friendly Code Rules |
| 2 | Naming **`{component}-{element-role}`** | `code-generation.md` |
| 3 | **No dynamic or auto-generated ids** that change between renders | `code-generation.md` |
| 4 | **Values stable across code changes** — changed only when the element's purpose changes | `code-generation.md` |

**U-9's browser-level checkpoints depend on those attributes existing**, which is why the obligation is carried by the unit that owns the UI (`unit-of-work.md` §3.8, §6.3.8 row 9).

### 7.2 The naming table

**`{component}` is the W-number's shell name; `{element-role}` names what the element does.** No value is dynamic, and no value contains an id, an index or a timestamp.

| Component | Element | `data-testid` |
|-----------|---------|---------------|
| **W-1** | The sign-in form | `auth-signin-form` |
| **W-1** | The email input | `auth-email-input` |
| **W-1** | The password input | `auth-password-input` |
| **W-1** | The sign-in submit button | `auth-signin-submit` |
| **W-1** | The sign-out control | `auth-signout-button` |
| **W-2** | The apply form | `employee-apply-form` |
| **W-2** | The leave-type selector | `employee-leave-type-select` |
| **W-2** | The start-date input | `employee-start-date-input` |
| **W-2** | The end-date input | `employee-end-date-input` |
| **W-2** | The reason input | `employee-reason-input` |
| **W-2** | The submit button | `employee-submit-button` |
| **W-2** | The cancel button | `employee-cancel-button` |
| **W-2** | The letter download link | `employee-letter-download` |
| **W-2** | The locale selector for the letter | `employee-letter-locale-select` |
| **W-2** | The requests list | `employee-requests-list` |
| **W-2** | The balances list | `employee-balances-list` |
| **W-3** | The team list | `manager-team-list` |
| **W-3** | The decision view | `manager-decision-view` |
| **W-3** | The comment box | `manager-comment-input` |
| **W-3** | The approve button | `manager-approve-button` |
| **W-3** | The reject button | `manager-reject-button` |
| **W-4** | The every-employee requests list | `hr-requests-list` |
| **W-4** | The every-employee balances list | `hr-balances-list` |
| **W-4** | The employee filter | `hr-employee-filter` |
| **W-5** | The paged list's next-page control | `paged-list-next` |
| **W-5** | The paged list's previous-page control | `paged-list-previous` |
| **W-5** | The empty state | `empty-state` |
| **W-5** | The field-level error | `field-error` |

**This table names the interactive elements the approved components declare.** It adds no element that no approved component holds, and it removes none. **The concrete values are a design naming under the approved `{component}-{element-role}` rule; no approved source fixes the individual strings.**

### 7.3 The six browser-level checkpoints that depend on them

| Checkpoint | Test name | Surface |
|------------|-----------|---------|
| **QA-116** | `qa_e04_s4_comment_box_on_the_decision_step` | `*(web)*` |
| **QA-223** | `qa_e06_s8_empty_message_names_the_available_action` | `*(web)*` |
| **QA-224** | `qa_e06_s9_page_readable_on_a_phone` | `*(web)*` |
| **QA-225** | `qa_e06_s9_page_operable_with_keyboard_alone` | `*(web)*` |
| **QA-226** | `qa_e06_s9_every_input_has_a_real_label` | `*(web)*` |
| **QA-227** | `qa_e06_s9_no_filler_gradients_or_emoji_icons` | `*(web)*` |

**Source:** `qa-checkpoints.md` QA-116, QA-223…QA-227 · `unit-of-work.md` §6.2.

**All six run in U-9**, against the assembled stack, and their definitions, test names and `Proves` columns are unchanged.

---

## 8. API integration points

**Every endpoint the web part calls, and the component that calls it.** The full approved surface is **17 endpoints**, and **the web part calls all 17** — one caller each. `POST /api/auth/logout` is the seventeenth and W-1 calls it; what that endpoint lacks is a **QA checkpoint** (Open Item 25), not a caller.

| # | Endpoint | Component | Hook | Renders |
|---|----------|-----------|------|---------|
| 1 | `POST /api/auth/login` | W-1 | `useApiMutation` | `SignInResult` → the shell selection |
| 2 | `POST /api/auth/logout` | W-1 | `useApiMutation` | **204**, no body |
| 3 | `GET /api/leave-types` | W-2 | `useApiQuery` | `LeaveType[]` — exactly three |
| 4 | `GET /api/leave-requests` | W-2 | `useApiQuery` | `PagedResult<LeaveRequestSummary>` |
| 5 | `GET /api/leave-requests/:id` | W-2 | `useApiQuery` | `LeaveRequestDetail` |
| 6 | `POST /api/leave-requests/preview` | W-2 | `useApiMutation` | `LeaveRequestPreview` |
| 7 | `POST /api/leave-requests` | W-2 | `useApiMutation` | `LeaveRequestDetail` — **201** |
| 8 | `POST /api/leave-requests/:id/cancel` | W-2 | `useApiMutation` | `LeaveRequestDetail` — `CANCELLED` |
| 9 | `GET /api/balances` | W-2 | `useApiQuery` | `PagedResult<LeaveBalanceView>` |
| 10 | `GET /api/leave-requests/:id/letter` | W-2 | `apiClient.request` | `application/pdf` |
| 11 | `GET /api/manager/leave-requests` | W-3 | `useApiQuery` | `PagedResult<TeamRequestSummary>` — pending first |
| 12 | `GET /api/manager/leave-requests/:id` | W-3 | `useApiQuery` | `TeamRequestDetail` |
| 13 | `POST /api/manager/leave-requests/:id/approve` | W-3 | `useApiMutation` | `TeamRequestDetail` — `APPROVED` |
| 14 | `POST /api/manager/leave-requests/:id/reject` | W-3 | `useApiMutation` | `TeamRequestDetail` — `REJECTED` |
| 15 | `GET /api/hr/leave-requests` | W-4 | `useApiQuery` | `PagedResult<LeaveRequestSummary>` |
| 16 | `GET /api/hr/leave-requests/:id` | W-4 | `useApiQuery` | `LeaveRequestDetail` |
| 17 | `GET /api/hr/balances` | W-4 | `useApiQuery` | `PagedResult<LeaveBalanceView>` |

**Source:** SRS §2.1–§2.5 · `components.md` §5 · `services.md` §2.

**All 17 endpoints are called by the web part, and each is called by exactly one component.** No component calls an endpoint another component owns.

### 8.1 The letter is the one exception to the hook shapes

**`GET /api/leave-requests/:id/letter` returns `application/pdf`, not JSON.** It is reached through `apiClient.request`, because `useApiQuery`'s `QueryResult<T>` is a parsed-JSON shape and this response has no JSON body to parse. **The web part treats it as a download.**

**Every other endpoint returns JSON and goes through `useApiQuery` or `useApiMutation`.**

### 8.2 The contract U-8 consumes

**The shared OpenAPI document.** Under **D-UG-01** U-3 authors and publishes the initial document with the 17 endpoints' paths, methods, access rules and status codes; U-4, U-5, U-6 and U-7 add or update their own endpoint contracts; **U-8 consumes it**. The document is a **document artefact**, not a component, service or transaction. **Its file path is not fixed** (D-UG-01 · NFR-01 · `unit-of-work.md` §3.8, §5.6 · `unit-of-work-dependency.md` §3.3).

---

## 9. What this document does not decide

| Not decided | Why |
|-------------|-----|
| **Any screen design** | Q10's answer forbids it — a recorded boundary condition of this unit. No layout, wireframe or visual design is produced |
| **What the web part does with a 403** | The status map fixes 403 as "the role is wrong" and the shells are role-selected from the sign-in response, so a 403 is out of contract for the shell that received it. **No error screen, redirect or toast is designed** |
| **Any client-side form validation rule** | NFR-07 and SECURITY-05 make the server the validator, UX-02 is a rendering obligation, and **no approved source states a client-side rule** |
| **The sign-out control's placement** | `application-design.md` §8.4 records it as Functional Design's to decide; the design places it at W-1 because that is where `component-dependency.md` §7.2's flow starts, and records the placement as a choice, not an approved fact |
| **The individual `data-testid` strings** | The **rule** is fixed — `{component}-{element-role}`, stable, never dynamic. No approved source fixes the individual values; §7.2's table is a design naming under that rule |
| **The concrete `TInput` / `TOutput` bindings of each `useApiMutation` call** | The hook is generic; the approved method shapes fix the endpoints, and the request/response bodies follow the API's contract. The bindings are Construction's work |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; **no approved decision fixes the path** |
| The CORS origin value | The **policy** is fixed — only the web container's origin, never `SameSite=None` — but the literal origin is a deployment value |
| The Next.js route and component file layout | `unit-of-work.md` §5.3 records it as Construction's work |
| The default `pageSize` and its maximum | No approved value; the web part renders whatever `pageSize` the API returned |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `frontend-components.md` for U-8.**
