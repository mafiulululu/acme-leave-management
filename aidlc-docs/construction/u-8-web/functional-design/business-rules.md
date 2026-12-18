# Business Rules — U-8 Web

**Stage:** Construction — Functional Design
**Unit:** U-8 Web
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-8-web-functional-design-plan.md`

> Every rule below is **read from an approved artefact**. Nothing here creates a requirement, an invariant or a field. The unit boundary conditions are `unit-of-work.md` §6.3.8, carried verbatim as executable checks.

---

## 1. The unit boundary conditions — as executable checks

`unit-of-work.md` §6.3.8 states ten. Each is restated here as a check that can be verified, with its trace.

| # | Boundary condition (approved) | The executable check | Traces to |
|---|-------------------------------|----------------------|-----------|
| 1 | `web/` holds **no leave logic of its own** — no working-day count, no balance projection, no team widening | No function under `web/` counts working days, subtracts a balance, or walks a manager tree; every figure shown comes from an API response | `components.md` §3 · Q4's answer · Q10's answer · `component-dependency.md` §4 |
| 2 | The live preview is a **server call** to `POST /api/leave-requests/preview`; the web part renders what comes back | The apply form sends `{ leaveTypeId, startDate, endDate }` and renders `workingDays`, `yearSplits` and `balances`; no client-side count exists | UX-01 · `components.md` W-2 · `component-methods.md` §5, §17 |
| 3 | The sign-in screen has **no role picker** — the role is read from the account record and the response tells the web part which shell to show | The sign-in form sends only `{ email, password }`; the shell is selected from `user.role` in the response | D-P1-18 · `components.md` W-1 · SR-15 |
| 4 | The credential **never** reaches the web part's JavaScript — the token is an HttpOnly cookie set by the API | No code under `web/` reads `document.cookie`, sets a cookie, or assembles an `Authorization` header | Q8's answer · `components.md` W-1 · `component-methods.md` §17 |
| 5 | The web container holds **no database credentials** and never connects to PostgreSQL | No database connection string, driver or credential appears anywhere under `web/` | D-3 · SECURITY-07 · `component-dependency.md` §11 constraint 3 |
| 6 | The HR shell exposes **no decision controls** | W-4 renders no approve, reject or cancel control, because C-7 exposes no decision | D-P1-39 · `components.md` W-4 |
| 7 | Empty lists say what to do; phone and keyboard work | An empty `items` array renders W-5's empty state naming the available action; every page is readable without horizontal scrolling on a phone and operable with the keyboard alone | UX-04 · SR-20 · NFR-14 · E-06-S9 AC-1, AC-2 |
| 8 | Times are returned in UTC and rendered in **Dhaka time (UTC+6)** on the client | A timestamp the API returns in UTC is displayed in UTC+6; a `date` is displayed as a date, with no conversion | NFR-08, NFR-12 · SRS §2.1 · `component-methods.md` convention 4, 5 |
| 9 | Interactive elements carry `data-testid` attributes named `{component}-{element-role}`, with stable values — U-9's browser-level checkpoints depend on them | Every button, input, link and form carries a `data-testid` matching `{component}-{element-role}`, with no dynamic or auto-generated id and no value that changes between renders | `code-generation.md` Automation Friendly Code Rules |
| 10 | **No screen design is created in this unit** | `frontend-components.md` describes hierarchy, props, state, flows, validation position and API integration points — and no layout, no wireframe, no visual design | Q10's answer · `application-design.md` §8.4 |

---

## 2. The no-leave-logic boundary

| Not in `web/` | Why |
|---------------|-----|
| A working-day count | Q10's answer fixes the rule as backend-only; the preview endpoint is the only route to the figures |
| A balance subtraction | `BalanceEngine.project` computes `current` and `projected`; the web part renders them |
| A team widening | `IdentityService.resolveTeam` decides the team; the web part renders what the API returned |
| A decision | `ManagerService.approve` / `reject` decide; the web part sends the request |
| A status transition | `RequestLifecycle` decides; the web part renders the status it was given |
| A shared package with `api/` | There is no shared package between `api/` and `web/` |

**There is no client-side working-day function anywhere in `web/`.** This is what makes *"one rule wherever it is displayed"* enforceable rather than aspirational (NFR-19 · `component-dependency.md` §4).

---

## 3. The dependency rules

### 3.1 The web matrix

| | W-1 | W-2 | W-3 | W-4 | W-5 | api |
|---|---|---|---|---|---|---|
| **W-1** Auth screens | — | | | | | → api |
| **W-2** Employee shell | | — | | | → W-5 | → api |
| **W-3** Manager shell | | | — | | → W-5 | → api |
| **W-4** HR shell | | | | — | → W-5 | → api |
| **W-5** Shared UI | | | | | — | |

**Source:** `component-dependency.md` §4.

**W-5 depends on nothing but itself.** It holds no logic — it renders what it is given.

**No `web/` component depends on another `web/` component except through W-5.** The three shells are peers.

### 3.2 The container rules

| Rule | Statement | Trace |
|------|-----------|--------|
| Over HTTP only | `web/` → `api` on the internal service name, over the Compose network | D-3 · `component-dependency.md` §6.1, §10 |
| One direction | **The API never calls `web/`** — no callback, no webhook, no server-initiated push | `component-dependency.md` §10 |
| No database credentials | The web container holds none | D-3 · SECURITY-07 · `component-dependency.md` §11 constraint 3 |
| No fourth container | `web`, `api`, PostgreSQL — three | D-P1-01, D-P1-31 |

---

## 4. The credential rules

| Rule | Statement | Trace |
|------|-----------|--------|
| Attached by the browser | The HttpOnly cookie is sent automatically on a same-origin request | Q8's answer · `component-methods.md` §17 |
| Never read by the code | The web part never reads or sets the token | Q8's answer · `components.md` §3 W-1 |
| No `Authorization` header | None is assembled anywhere in `web/` | `component-methods.md` §17 |
| **No CSRF token** | Its absence is deliberate — `SameSite=Strict` means a cross-site request does not carry the cookie at all, so it is unauthenticated and answers 401 | `components.md` §6.2 · Q8's answer |
| **The CORS consequence** | The API must **not** be configured with a permissive CORS origin and must **not** use `SameSite=None` — otherwise the `SameSite=Strict` protection is defeated | `component-dependency.md` §11 constraint 6 |
| The literal origin | A deployment value — the **policy** is fixed, the value is not | `components.md` §6.2 |

---

## 5. The 401 rule

**A 401 is handled in one place.** `apiClient.request` raises `ApiError` with status 401, and the shell routes to the sign-in screen. **No component handles a 401 on its own**, so every shell inherits the same behaviour (`component-methods.md` §17 · `application-design.md` §6.8).

**This is the behaviour the expiry position requires: an expired session returns the user to sign-in.**

---

## 6. The error-rendering rules

| Rule | Statement | Trace |
|------|-----------|--------|
| The payload | `{ code, message, field? }` | `component-methods.md` §1.1 · `components.md` C-15 |
| `ApiError` carries all three | `code`, `message` and `field` | `component-methods.md` §17 |
| Beside the field | The error appears beside the control the `field` names, in plain words | UX-02 · NFR-07 |
| The form keeps what was typed | The form state is **not** cleared on a 422 | UX-02 |
| No `field` | The message renders in the form-level error area | UX-02 |
| The server is the authority | NFR-07 and SECURITY-05 make the server the validator | NFR-07 · SECURITY-05 |
| **403 — not decided** | No approved source states what the web part does with a 403, and no screen is invented | `component-methods.md` §1.3 · SRS §8.1 |

---

## 7. The time-rendering rules

| Rule | Statement | Trace |
|------|-----------|--------|
| UTC in, Dhaka out | The API returns UTC; the web part renders in Dhaka time (UTC+6) | NFR-08, NFR-12 · SRS §2.1 |
| Presentation, not a rule | The conversion belongs here, not in the API | `unit-of-work.md` §6.3.8 row 8 |
| A `date` is not converted | A working date has no time-of-day, so no timezone conversion applies to `startDate` or `endDate` | `component-methods.md` convention 4 · SRS §3.3, §3.5 |
| Numbers and dates are formatted in W-5 | Presentation pieces shared by more than one shell | `components.md` §3 W-5 |

---

## 8. The rendering rules per shell

### 8.1 W-1 — Auth screens

| Rule | Statement | Trace |
|------|-----------|--------|
| No role picker | The role comes from the account record | D-P1-18 · `components.md` W-1 |
| No "which are you?" step | There is no such step | D-P1-18 |
| The response decides the shell | `user.role` selects W-2, W-3 or W-4 | `components.md` W-1 |
| No token handling | The API sets and clears the cookie | Q8's answer |
| The sign-out control lives here | **A design choice, not an approved fact** — see §11 | `application-design.md` §8.4 · `component-dependency.md` §7.2 |

### 8.2 W-2 — Employee shell

| Rule | Statement | Trace |
|------|-----------|--------|
| The preview is a server call | It sends the dates and renders the response | UX-01 · `components.md` W-2 |
| No client-side count | There is no working-day function in `web/` | Q10's answer · `component-dependency.md` §4 |
| The preview may be called as often as the dates change | It creates nothing | SRS §2.3 · `services.md` §5.4 |
| `projected` may be negative | The figure is rendered as returned; showing it is the point | `component-methods.md` §11 · `unit-of-work.md` §6.3.2 row 6 |
| The list carries no reason | `LeaveRequestSummary` has none | SRS §3.3 · D-P1-22 |
| The detail carries the reason and the comment | `LeaveRequestDetail` has both | SRS §3.3 · D-P1-22 |
| The letter is `application/pdf` | The only non-JSON body in the system | SRS §2.3 |

### 8.3 W-3 — Manager shell

| Rule | Statement | Trace |
|------|-----------|--------|
| Pending first | The ordering is part of the endpoint's contract and the shell renders it as returned | SRS §2.4 · FR-11 |
| No team widening | The shell renders exactly what the API returned | `components.md` W-3 · `unit-of-work.md` §3.8 rule 4 |
| No projection | The shell shows `current` and `projected` as the API returned them | `components.md` W-3 · `component-methods.md` §7 |
| The comment box is on the decision step | UX-03 · QA-116 | UX-03 |
| The reason is visible only in the decision view | SRS §2.4 fixes it; the list carries none | SRS §2.4 · D-P1-22 |
| The comment is optional on approve, required on reject | The server is the authority on the 422 | SR-10 · INV-6 |

### 8.4 W-4 — HR shell

| Rule | Statement | Trace |
|------|-----------|--------|
| No decision controls | C-7 exposes no decision | D-P1-39 · `components.md` W-4 |
| No letter control | The HR officer has no letter endpoint | SRS §2.5 · D-P1-15 |
| Filterable and paged | The query is the filter | SR-16 · FR-12 |
| All four statuses are observable | The shell renders whatever the API returned | SRS §3.3 · SR-12 · INV-9 |

### 8.5 W-5 — Shared UI

| Piece | Rule | Trace |
|-------|------|--------|
| The empty state | Says what to do next | UX-04 · `components.md` W-5 |
| The field-level error | Renders beside the control the `field` names | UX-02 · `components.md` W-5 |
| The paged list | Renders the page the API returned; **no local pagination** | `component-methods.md` convention 6 · `components.md` W-5 |
| The date and number formatting | Presentation, not a rule | `components.md` W-5 |
| The Bangla/English rendering | Renders the name the API returned | `components.md` W-5 · NFR-14 |

**W-5 depends on nothing but itself and holds no logic — it renders what it is given.**

---

## 9. The E-06-S9 acceptance criteria — this unit's whole Gate F baseline

**U-8's Gate F baseline is one story, E-06-S9, with four acceptance criteria and four checkpoints.**

| AC | Criterion | Checkpoint |
|----|-----------|------------|
| **AC-1** | Any page on a phone-sized screen is readable without horizontal scrolling | QA-224 |
| **AC-2** | Every control is reachable and operable with the keyboard alone | QA-225 |
| **AC-3** | Every input has a real label, and no placeholder is doing the label's job | QA-226 |
| **AC-4** | One consistent style, with no filler text, no random gradients and no emoji used as icons | QA-227 |

**Source:** `unit-of-work-story-map.md` §2 U-8 · `qa-checkpoints.md` QA-224…QA-227.

**All four trace to UX-04** and the mentor's Code and Git rule 6.

**The criteria are carried verbatim.** Moving where a checkpoint *runs* is not moving what it *proves*: all four run in U-9, against the assembled stack, and their definitions, test names and `Proves` columns are unchanged.

---

## 10. The `data-testid` obligation

**`code-generation.md`'s Automation Friendly Code Rules fix four things.**

| # | Rule |
|---|------|
| 1 | `data-testid` on **interactive elements** — buttons, inputs, links, forms |
| 2 | Naming **`{component}-{element-role}`** |
| 3 | **No dynamic or auto-generated ids** that change between renders |
| 4 | **Values stable across code changes** — changed only when the element's purpose changes |

**U-9's browser-level checkpoints depend on those attributes existing**, which is why the obligation is carried by the unit that owns the UI (`unit-of-work.md` §3.8, §6.3.8 row 9).

**The naming table itself is in `frontend-components.md` §7.**

---

## 11. What this document does not decide

| Not decided | Why |
|-------------|-----|
| **What the web part does with a 403** | The status map fixes 403 as "the role is wrong" and the shells are role-selected from the sign-in response, so a 403 is out of contract for the shell that received it. **No error screen, redirect or toast is designed** |
| **Any client-side form validation rule** | NFR-07 and SECURITY-05 make the server the validator, UX-02 is a rendering obligation, and **no approved source states a client-side rule** |
| **The sign-out control's placement** | `application-design.md` §8.4 records it as Functional Design's to decide; the design places it at W-1 because that is where `component-dependency.md` §7.2's flow starts, and records the placement as a choice, not an approved fact |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; **no approved decision fixes the path** |
| The CORS origin value | The **policy** is fixed — only the web container's origin, never `SameSite=None` — but the literal origin is a deployment value |
| The Next.js route and component file layout | `unit-of-work.md` §5.3 records it as Construction's work |
| The default `pageSize` and its maximum | No approved value; the web part renders whatever `pageSize` the API returned |
| Any screen design | Q10's answer forbids it |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `business-rules.md` for U-8.**
