# Domain Entities — U-8 Web

**Stage:** Construction — Functional Design
**Unit:** U-8 Web
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-8-web-functional-design-plan.md`

> Every type below is **read from `component-methods.md` §1.1, §1.2, §17**, from `components.md` §3, §6.2, C-15, or from `srs.md` §2.1–§2.5. Nothing is added. Where an approved source is silent, the silence is recorded rather than filled.
>
> **These are the web part's own types — the shapes it holds and renders. They are not domain entities: `web/` holds no leave logic of its own.**

---

## 1. `ApiError` — the failure the client raises

```
class ApiError {
  status: number
  code: string
  message: string
  field?: string
}
```

| Field | Rule | Source |
|-------|------|--------|
| `status` | The HTTP status the API answered | `component-methods.md` §17 |
| `code` | The API's reason code | `component-methods.md` §17 · §1.1 |
| `message` | The API's plain-words message | `component-methods.md` §17 · §1.1 |
| `field` | **Optional** — the offending input, when the API names one | `component-methods.md` §17 · §1.1 |

**Raised by `apiClient.request` and by nothing else.** It is the single failure type the web part handles.

**It carries the API's payload verbatim** — `{ code, message, field? }` — so the web part does not re-interpret, translate or reshape a failure. The status code is the API's; the boundary and C-15 chose it.

### 1.1 The statuses the web part can receive

| Status | What it means | What the web part does |
|--------|---------------|------------------------|
| **200** | Success | Renders the response |
| **201** | Created — submit only | Renders the response |
| **204** | No content — logout only | No body to render |
| **401** | No valid credential, or the session expired | **Routed to the sign-in screen, in one place** |
| **403** | The role is wrong | **Not decided** — no approved source states it |
| **404** | Another user's or team's record, or it does not exist | Renders the API's message |
| **409** | Already decided, self-approval, cancel after a decision, overlap, insufficient balance | Renders the API's message |
| **422** | Invalid input, naming the bad field | Renders the message **beside the control the `field` names**, and the form keeps what was typed |

**Source:** `component-methods.md` §1.2, §1.3 · SRS §2.1–§2.5.

---

## 2. `RequestOptions` — what `apiClient.request` accepts

```
{ method?: 'GET' | 'POST', body?: unknown, query?: Record<string, string | number | undefined> }
```

| Field | Rule | Source |
|-------|------|--------|
| `method` | The HTTP method | `component-methods.md` §17 |
| `body` | The JSON body, for a `POST` | `component-methods.md` §17 |
| `query` | The query parameters | `component-methods.md` §17 |

**`apiClient.request<T>(path, options?)` is the single way the web part reaches the API** — every request goes through it, and there is no second HTTP client and no direct `fetch` in a component.

**No `Authorization` option exists.** The credential is attached by the browser, not by this code (Q8's answer · `component-methods.md` §17).

---

## 3. `QueryResult<T>` — the read hook's output

```
{ data: T | undefined, loading: boolean, error: ApiError | undefined, refetch: () => void }
```

| Field | Rule | Source |
|-------|------|--------|
| `data` | The parsed response | `component-methods.md` §17 |
| `loading` | Whether the request is in flight | `component-methods.md` §17 |
| `error` | The `ApiError`, when the request failed | `component-methods.md` §17 |
| `refetch` | Re-run the query | `component-methods.md` §17 |

**Produced by `useApiQuery<T>(path, deps)`.** It is the only read path; `GET` is reached through it.

---

## 4. `MutationResult<TInput, TOutput>` — the write hook's output

```
{ mutate: (input: TInput) => Promise<TOutput>, pending: boolean, error: ApiError | undefined }
```

| Field | Rule | Source |
|-------|------|--------|
| `mutate` | Issue the write | `component-methods.md` §17 |
| `pending` | Whether the write is in flight | `component-methods.md` §17 |
| `error` | The `ApiError`, when the write failed | `component-methods.md` §17 |

**Produced by `useApiMutation<TInput, TOutput>(path, method: 'POST')`.**

**The method is typed `'POST'`** — every mutating endpoint in the SRS is a `POST`: sign in, sign out, preview, submit, cancel, approve, reject. There is no `PUT`, `PATCH` or `DELETE` on the approved surface.

---

## 5. The state each shell holds

**Only what the approved method shapes imply** — a `QueryResult<T>` for a read, a `MutationResult<TInput, TOutput>` for a write, and the form's own input values.

| Shell | Reads | Writes |
|-------|-------|--------|
| **W-1** | — | `useApiMutation` → `POST /api/auth/login`, `POST /api/auth/logout` |
| **W-2** | `useApiQuery` → `/api/leave-requests`, `/api/leave-requests/:id`, `/api/balances` | `useApiMutation` → `/api/leave-requests/preview`, `/api/leave-requests`, `/api/leave-requests/:id/cancel` |
| **W-3** | `useApiQuery` → `/api/manager/leave-requests`, `/api/manager/leave-requests/:id` | `useApiMutation` → `/api/manager/leave-requests/:id/approve`, `/api/manager/leave-requests/:id/reject` |
| **W-4** | `useApiQuery` → `/api/hr/leave-requests`, `/api/hr/leave-requests/:id`, `/api/hr/balances` | **none** — C-7 exposes no decision |
| **W-5** | — | — |

**No client-side cache of a business figure, no computed balance and no derived team — every figure shown comes from an API response** (`component-methods.md` §17 · `unit-of-work.md` §6.3.8 row 1).

**The web part does not paginate locally.** Every list response is `{ items, page, pageSize, total }`, and W-5's paged list renders the page the API returned. The web part holds no full result set to page through (`component-methods.md` convention 6 · `components.md` §3 W-5).

---

## 6. The API response shapes the web part renders

**These are the API's types, consumed unchanged.** The web part declares no shape of its own for them.

### 6.1 The shared envelopes

| Type | Shape | Source |
|------|-------|--------|
| `PagedResult<T>` | `{ items: T[], page, pageSize, total }` | `component-methods.md` §1.1 |
| `Actor` | `{ id, role }` — the acting user, read from the account record only | `component-methods.md` §1.1 · D-P1-18 |
| `WorkingDate` | a calendar date with no time component | `component-methods.md` §1.1 |
| `LeaveYear` | integer | `component-methods.md` §1.1 |
| `LeaveRequestStatus` | `PENDING` · `APPROVED` · `REJECTED` · `CANCELLED` | SRS §3.3 · D-P1-08 |

### 6.2 The employee shell renders

| Type | Shape | Rendered by |
|------|-------|-------------|
| `LeaveRequestSummary` | `{ id, leaveTypeCode, startDate, endDate, workingDays, status, decidedAt? }` — **no `reason`** | the requests list |
| `LeaveRequestDetail` | the request, `reason`, `decidedById`, `decidedAt`, `managerComment`, `yearSplits` | the request detail |
| `LeaveRequestPreview` | `{ workingDays, yearSplits, balances: { year, current, projected }[] }` | the apply form |
| `LeaveBalanceView` | `{ leaveTypeCode, leaveYear, openingDays, usedDays, remainingDays }` | the balances list |
| `LeaveType` | `{ id, code, nameEn, nameBn }` — exactly three | the apply form's type selector |

### 6.3 The manager shell renders

| Type | Shape | Rendered by |
|------|-------|-------------|
| `TeamRequestSummary` | the summary shape, **no `reason`**, **pending first** | the team list |
| `TeamRequestDetail` | the detail plus **`balances: { year, current, projected }[]`** | the decision view |

### 6.4 The HR shell renders

| Type | Shape | Rendered by |
|------|-------|-------------|
| `LeaveRequestSummary` | the same summary shape | the every-employee list |
| `LeaveRequestDetail` | the same detail shape | the request detail |
| `LeaveBalanceView` | the same balance shape | the every-employee balances list |

**No approved source states whether the HR row carries the employee's identity, and none is invented** — the web part renders whatever the API returns (see U-6's `domain-entities.md` §9).

### 6.5 The auth response

```
SignInResult: { token: string, expiresAt: Instant, user: { id, fullName, role } }
```

**The web part reads `user.role` and nothing else from it.** `token` is never read by the web part's JavaScript — the API sets it as an HttpOnly cookie before returning (Q8's answer · `component-methods.md` §2.2, §17).

**`user.role` selects the shell.** There is no role picker and no "which are you?" step (D-P1-18 · `components.md` W-1).

### 6.6 The letter response

```
LetterPdf: { bytes: Uint8Array, contentType: 'application/pdf', locale }
```

**The only non-JSON body in the system.** The web part treats it as a download, not as JSON (SRS §2.3 · `component-methods.md` §9).

---

## 7. The error payload the web part consumes

```
{ code: string, message: string, field?: string }
```

| Field | Rule | Source |
|-------|------|--------|
| `code` | The reason code — never a status code | `component-methods.md` §1.1 · C-15 |
| `message` | Plain words | `component-methods.md` §1.1 · NFR-07 |
| `field` | **Optional** — names the offending input where there is one | `component-methods.md` §1.1 · NFR-07 |

**The 409 is shared by several distinct reasons, and the reason code distinguishes them in the payload** — already decided, self-approval, cancel after a decision, overlap, insufficient balance (`component-methods.md` §1.2).

**The web part renders `message` and uses `field` to place it.** It does not map a `code` to a status code — that mapping is the API's, done once in C-15.

---

## 8. What this document does not decide

| Not decided | Why |
|-------------|-----|
| **What the web part does with a 403** | The status map fixes 403 as "the role is wrong" and the shells are role-selected from the sign-in response, so a 403 is out of contract for the shell that received it. **No error screen, redirect or toast is designed** |
| **Any client-side form validation rule** | NFR-07 and SECURITY-05 make the server the validator, UX-02 is a rendering obligation, and **no approved source states a client-side rule** |
| **The sign-out control's placement** | `application-design.md` §8.4 records it as Functional Design's to decide; the design places it at W-1 because that is where `component-dependency.md` §7.2's flow starts, and records the placement as a choice, not an approved fact |
| **The concrete `TInput` / `TOutput` bindings of each `useApiMutation` call** | The hook is generic; the approved method shapes fix the endpoints, and the request/response bodies follow the API's contract. The bindings are Construction's work |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; D-UG-01 fixes the authoring unit; **no approved decision fixes the path** |
| The CORS origin value | The **policy** is fixed — only the web container's origin, never `SameSite=None` — but the literal origin is a deployment value |
| The Next.js route and component file layout | `unit-of-work.md` §5.3 records it as Construction's work |
| The default `pageSize` and its maximum | No approved value; the web part renders whatever `pageSize` the API returned |
| Any screen design | Q10's answer forbids it |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `domain-entities.md` for U-8.**
