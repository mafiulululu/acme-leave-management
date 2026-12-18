# Business Logic Model — U-8 Web

**Stage:** Construction — Functional Design
**Unit:** U-8 Web
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-8-web-functional-design-plan.md`
**Owns:** **W-1** Auth screens · **W-2** Employee shell · **W-3** Manager shell · **W-4** HR shell · **W-5** Shared UI
**Services:** *(none)* — `web/` has no service layer; it calls the API over HTTP
**Transactions:** *(none)*
**Depends on:** **the API's HTTP contract — not on a unit.** Under **D-UG-01** the initial shared OpenAPI document is authored by **U-3**; U-4, U-5, U-6 and U-7 add or update their own endpoint contracts in it; **U-8 consumes it**
**Carries:** the `data-testid` obligation U-9's browser-level checkpoints depend on

> This document writes **design**, never **new rules**. Every rule is read from an approved artefact and cited. Where an approved source is silent, the silence is recorded rather than filled.

---

## 1. What this unit is

U-8 is the five `web/` components. **It holds no leave logic of its own** — no working-day count, no balance projection, no team widening, no decision. Every authoritative rule and calculation stays in the backend. Q4's answer places presentation in the frontend and leaves every rule behind the API; **that sentence is U-8's whole boundary** (`components.md` §3 · Q4's answer · Q10's answer · `unit-of-work.md` §3.8, §6.3.8 row 1).

| Component | Kind | Serves |
|-----------|------|--------|
| **W-1** Auth screens | Page | Sign-in |
| **W-2** Employee shell | Page group | The employee's requests list, request detail, balances, the apply form with its live preview, the cancel action, the letter download |
| **W-3** Manager shell | Page group | The pending-first team list, the decision view with the comment box and the current/projected balance, approve, reject |
| **W-4** HR shell | Page group | Every employee's records and balances, filterable |
| **W-5** Shared UI | Component group | The empty state, the field-level error, the paged list, the date and number formatting, the Bangla/English rendering |

**Source:** `components.md` §3.

**No service layer.** `web/` has no service, no repository and no transaction. It reaches the API over HTTP and renders what comes back.

---

## 2. The three method shapes

`web/` holds no leave logic, so its methods are thin. **Three shapes appear** (`component-methods.md` §17).

### 2.1 `apiClient.request<T>(path, options?)` — the single way out

```
apiClient.request<T>(path: string, options?: RequestOptions): Promise<T>
```

| | |
|---|---|
| **Input** | `path`, `options` — the method, the body, the query |
| **Output** | `Promise<T>` — the parsed response |
| **Raises** | `ApiError` — with the API's `code`, `message` and `field` |

**Every request the web part makes goes through this one function.** There is no second HTTP client, no direct `fetch` in a component, and no assembled `Authorization` header anywhere in `web/`.

### 2.2 `useApiQuery<T>(path, deps)` — the read hook

```
useApiQuery<T>(path: string, deps: unknown[]): QueryResult<T>
```

| | |
|---|---|
| **Output** | `QueryResult<T>` — `{ data, loading, error, refetch }` |

**`GET` is reached through `useApiQuery`.** It is the only read path.

### 2.3 `useApiMutation<TInput, TOutput>(path, method)` — the write hook

```
useApiMutation<TInput, TOutput>(path: string, method: 'POST'): MutationResult<TInput, TOutput>
```

| | |
|---|---|
| **Output** | `MutationResult<TInput, TOutput>` — `{ mutate, pending, error }` |

**The method is typed `'POST'`.** Every mutating endpoint in the SRS is a `POST` — submit, cancel, approve, reject, sign in, sign out. There is no `PUT`, `PATCH` or `DELETE` on the approved surface.

---

## 3. How the credential reaches the API

**The browser attaches it, not the code.** The HttpOnly cookie is sent automatically on a same-origin request; **the web part never reads or sets the token**. No `Authorization` header is assembled anywhere in `web/` (Q8's answer · `component-methods.md` §17 · `components.md` §3 W-1 · `unit-of-work.md` §6.3.8 row 4).

**The credential never reaches the web part's JavaScript.** The token is set as a cookie by the API and the browser holds it in the cookie store. The web part's code never reads it, which is what `HttpOnly` buys.

---

## 4. Where a 401 is handled

**In one place.** `apiClient.request` raises `ApiError` with status 401, and the shell routes to the sign-in screen. This is the behaviour the expiry position requires: **an expired session returns the user to sign-in** (`component-methods.md` §17 · `application-design.md` §6.8).

**No component handles a 401 on its own.** The routing decision is made once, at the client, so every shell inherits it.

---

## 5. Which shell is shown — the API decides

**The sign-in response carries `user: { id, fullName, role }`, and the role is read exclusively from the account record.** The sign-in screen has **no role picker** and no "which are you?" step. The response tells the web part which shell to show, and the web part shows it (D-P1-18 · `components.md` §3 W-1 · `unit-of-work.md` §6.3.8 row 3).

| `user.role` | Shell |
|-------------|-------|
| `EMPLOYEE` | W-2 |
| `MANAGER` | W-3 |
| `HR_OFFICER` | W-4 |

**The role is a property of the account record, never a request parameter** (D-P1-18).

**A manager who submits their own leave uses the employee endpoints** — there is no endpoint for the manager's own request (SRS §2.4 · BR-9).

---

## 6. What each shell renders

### 6.1 W-1 — Auth screens

| Renders | Rule |
|---------|------|
| The sign-in form | `POST /api/auth/login` with `{ email, password }` |
| The sign-out control | `POST /api/auth/logout` — **the placement is a design choice, see §11** |
| **No role picker** | The role comes from the account record (D-P1-18) |
| **No token handling** | The cookie is set and cleared by the API |

### 6.2 W-2 — Employee shell

| Surface | Endpoint | Renders |
|---------|----------|---------|
| The requests list | `GET /api/leave-requests` | `PagedResult<LeaveRequestSummary>` — **no reason** |
| One request | `GET /api/leave-requests/:id` | `LeaveRequestDetail` — the reason, the year splits, the decider's comment |
| The apply form | `POST /api/leave-requests/preview` | `LeaveRequestPreview` — `workingDays`, `yearSplits`, `balances` |
| Submit | `POST /api/leave-requests` | `LeaveRequestDetail` — **201** |
| Cancel | `POST /api/leave-requests/:id/cancel` | `LeaveRequestDetail` with status `CANCELLED` |
| Balances | `GET /api/balances` | `PagedResult<LeaveBalanceView>` |
| The letter download | `GET /api/leave-requests/:id/letter?locale=` | `application/pdf` — **the only non-JSON body** |

**The live preview is a server call.** UX-01 requires the working days and the balance left to appear as soon as both dates are picked. The web part sends `{ leaveTypeId, startDate, endDate }` to `POST /api/leave-requests/preview` and renders the response. **It does not count the days itself, and there is no client-side working-day function anywhere in `web/`** (UX-01 · SRS §2.3 · `components.md` §3 W-2 · `component-methods.md` §5, §17 · `unit-of-work.md` §6.3.8 row 2).

**The preview creates nothing**, so the form may call it as often as the dates change.

**The preview does not refuse on overlap or on insufficient balance** — it reports the figures. The web part renders `projected` even when it is negative, because showing that figure is the point.

### 6.3 W-3 — Manager shell

| Surface | Endpoint | Renders |
|---------|----------|---------|
| The team list | `GET /api/manager/leave-requests` | `PagedResult<TeamRequestSummary>` — **pending first** |
| The decision view | `GET /api/manager/leave-requests/:id` | `TeamRequestDetail` — including `balances: { year, current, projected }[]` |
| Approve | `POST /api/manager/leave-requests/:id/approve` | `TeamRequestDetail` with status `APPROVED` |
| Reject | `POST /api/manager/leave-requests/:id/reject` | `TeamRequestDetail` with status `REJECTED` and the comment |

**The team list is the one-level-deep team.** It renders exactly the requests the API returns; **the web part does not widen the team and does not compute a subtree.** The boundary between the manager and their subordinate managers is the API's, not the browser's (`components.md` §3 W-3 · `unit-of-work.md` §3.8 rule 4).

**The decision view shows the current and the projected balance as the API returned them**, per affected year. **It projects nothing itself** (`components.md` §3 W-3 · `component-methods.md` §7 · `unit-of-work.md` §3.8 rule 5).

**The comment box sits on the decision step** (UX-03 · QA-116). The comment is optional on approve and required on reject; the server is the authority on the 422.

**The leave reason is visible in the decision view and not in the list** — SRS §2.4 fixes that (D-P1-22), and the web part renders only what the API returned.

### 6.4 W-4 — HR shell

| Surface | Endpoint | Renders |
|---------|----------|---------|
| Every employee's requests | `GET /api/hr/leave-requests` | `PagedResult<LeaveRequestSummary>` |
| One employee's request | `GET /api/hr/leave-requests/:id` | `LeaveRequestDetail` |
| Every employee's balances | `GET /api/hr/balances` | `PagedResult<LeaveBalanceView>` |

**No decision controls appear here.** C-7 exposes no decision, so the shell exposes none (D-P1-39 · `components.md` §3 W-4 · `unit-of-work.md` §6.3.8 row 6).

**No letter download control appears here either** — SRS §2.5 states the HR officer has no letter endpoint, and a letter requested as the HR officer answers 404.

### 6.5 W-5 — Shared UI

| Piece | What it does |
|-------|--------------|
| The empty state | Says what to do next (UX-04) |
| The field-level error | Renders the API's `message` beside the control the API's `field` names (UX-02) |
| The paged list | Renders the page the API returned — `{ items, page, pageSize, total }` |
| The date and number formatting | **Presentation, not a rule** |
| The Bangla/English rendering | Renders the name the API returned |

**W-5 depends on nothing but itself** and holds no logic — it renders what it is given (`components.md` §3 W-5 · `component-dependency.md` §4 · `unit-of-work.md` §3.8 rule 7).

**The date and number formatting is presentation, not a rule: the working-day count is displayed, never computed here.**

---

## 7. The web dependency rules

| Rule | Statement | Source |
|------|-----------|--------|
| W-2 → W-5 and api | And nothing else | `component-dependency.md` §4 |
| W-3 → W-5 and api | And nothing else | `component-dependency.md` §4 |
| W-4 → W-5 and api | And nothing else | `component-dependency.md` §4 |
| W-1 → api only | No W-5 dependency | `component-dependency.md` §4 |
| W-5 → nothing | It holds no logic and imports no shell | `component-dependency.md` §4 |
| **The three shells are peers** | No shell depends on another shell | `component-dependency.md` §4 |
| **No shared package** | No `web/` component imports the working-day rule; there is no shared package between `api/` and `web/` | Q10's answer · `component-dependency.md` §4 |

---

## 8. How the web part reaches the API

| Rule | Statement | Source |
|------|-----------|--------|
| Over HTTP | `web/` → `api` on the internal service name, over the Compose network | `component-dependency.md` §6.1, §10 |
| One direction | **The API never calls `web/`** — no callback, no webhook, no server-initiated push | `component-dependency.md` §10 |
| JSON everywhere except the letter | The letter is `application/pdf` | SRS §2.3 |
| No database credentials | The web container holds none and never connects to PostgreSQL | D-3 · SECURITY-07 · `component-dependency.md` §11 constraint 3 · `unit-of-work.md` §6.3.8 row 5 |
| Three containers | `web`, `api`, PostgreSQL — and no fourth | D-P1-01, D-P1-31 |

---

## 9. How times are rendered

**The API returns UTC; the web part renders in Dhaka time (UTC+6).** The rendering is presentation and belongs here, not in the API (NFR-08, NFR-12 · SRS §2.1 · `unit-of-work.md` §6.3.8 row 8).

**A working date is a `date`, not a timestamp** — a leave day has no time-of-day, so no timezone conversion applies to `startDate` or `endDate` (`component-methods.md` convention 4 · SRS §3.3, §3.5).

---

## 10. How a field-level error reaches the form

**The API's error payload is `{ code, message, field? }`, and `ApiError` carries all three.**

**UX-02 requires the error to appear beside the field, in plain words, with the form keeping what was typed** — so a 422's `field` selects which control shows the message, and **the form state is not cleared** (NFR-07 · UX-02 · SRS §2.1, §8.1 · `component-methods.md` §1.1, §17).

| The API's `field` | Where the message appears |
|---|---|
| present | Beside the control it names |
| absent | The form-level error area |

**The server is the authority on every 422.** NFR-07 and SECURITY-05 make the server the validator, and **no approved source states any client-side validation rule** — see §11.

### 10.1 What the web part does with a 403 — not decided

**The approved sources do not say, and the design does not invent a screen.** The status map fixes 403 as "the role is wrong", and the approved UX requirements name UX-01 through UX-04 only. The shells are role-selected from the sign-in response, so **a 403 is an out-of-contract state for the shell that received it.** No error screen, redirect or toast is designed (`component-methods.md` §1.3 · SRS §8.1 · `unit-of-work.md` §3.8). See §11.

---

## 11. What this model does not decide

| Not decided | Why |
|-------------|-----|
| **What the web part does with a 403** | The status map fixes 403 as "the role is wrong" and the shells are role-selected from the sign-in response, so a 403 is out of contract for the shell that received it. **No error screen, redirect or toast is designed** — see §10.1 |
| **Any client-side form validation rule** | NFR-07 and SECURITY-05 make the server the validator, UX-02 is a rendering obligation, and **no approved source states a client-side rule** |
| **The sign-out control's placement** | `application-design.md` §8.4 records it as Functional Design's to decide; the design places it at W-1 because that is where `services.md` §6.4's and `component-dependency.md` §7.2's flow starts, and records the placement as a choice, not an approved fact |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; **no approved decision fixes the path** |
| The CORS origin value | The **policy** is fixed — only the web container's origin, never `SameSite=None` — but the literal origin is a deployment value |
| The Next.js route and component file layout | `unit-of-work.md` §5.3 records it as Construction's work |
| The default `pageSize` and its maximum | No approved value; the web part renders whatever `pageSize` the API returned |
| Any screen design | Q10's answer forbids it |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `business-logic-model.md` for U-8.**
