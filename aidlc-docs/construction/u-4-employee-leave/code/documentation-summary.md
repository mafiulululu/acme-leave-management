# Documentation Summary — U-4 Employee Leave

**Unit:** `u-4-employee-leave`
**Stage:** Construction — Code Generation, **Part 2 (Generation)**, Step 15
**Date:** 2026-12-17
**Plan step:** §3.1 **Step 15 — Documentation Generation**
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/code-generation.md` Step 11 — documentation is **markdown only**, under `aidlc-docs/construction/{unit-name}/code/`; the OpenAPI document itself is application code and lives at the workspace root

---

## 1. What Step 15 generated

| File | What it is | Traces to |
|---|---|---|
| `api/openapi.yaml` | The **six U-4 operations completed in full** — request schemas, response schemas, parameters, status codes and the `403` each requires | `components.md` §5 rows C-4, C-5 · `component-methods.md` §5, §6 · `domain-entities.md` §2–§8, §10 · SRS §2.3, §2.4, §3.3–§3.5 · NFR-01 · plan §3.1 Step 15, §4.3, §6.14 |
| `README.md` (workspace root) | The **U-4 row** in the Layout table, a new "U-4 — Employee Leave" section, and the test counts refreshed | NFR-01 · plan §3.1 Step 15 |

**No other file was touched.** `api/package.json` remains byte-unchanged (D-CG-02) — the document is hand-authored YAML and no OpenAPI tooling was installed (plan §6.1).

---

## 2. The six operations, now full

`components.md` §5 maps all 17 SRS endpoints to a boundary component and a service method. U-3 authored the document with **its three in full and fourteen as stubs**. U-4 completes **its six**, leaving eight.

| Owning unit | Operations | Now written as |
|---|---|---|
| **U-3** Access and Accounts | 3 | **Full** |
| **U-4** Employee Leave | 6 | **Full** |
| **U-5** Manager Decisions | 4 | Stub — method, path, access rule, status codes |
| **U-6** HR Records | 3 | Stub |
| **U-7** Letters | 1 | Stub |

**16 paths still carry 17 operations.** `/api/leave-requests` is one path with two operations (`GET` and `POST`), which is why the two counts differ — the SRS counts **operations**, and its total of 17 is unchanged.

### 2.1 The six contracts

| Operation | What the document fixes |
|---|---|
| `GET /api/leave-requests` | Six query parameters — `page`, `pageSize`, `status`, `year`, `sortBy`, `sortOrder`. The description states that **the actor's id is the only source of the filter** and that a query carrying an employee id is refused with 422. `page`/`pageSize` carry **no maximum** — D-CG-07's clamp is the single authority. `PagedLeaveRequestSummary` |
| `POST /api/leave-requests` | `SubmitLeaveRequest` — `additionalProperties: false`, **four fields and no fifth**. **201** is NestJS's own default, so nothing overrides it. **409** for both overlap and insufficient balance, with the `code` distinguishing them. The description states T-1's boundary, that both refusals precede the first write, that no balance row is touched, that sufficiency is per year, and that **both `PENDING` and `APPROVED` block an overlap** |
| `POST /api/leave-requests/preview` | `PreviewLeaveRequest` — the draft **without `reason`**. **200, not 201**, because it creates nothing. The description states that it refuses on neither overlap nor insufficient balance, that `projected` **may be negative on purpose**, and that the figures are the same ones the submission produces |
| `GET /api/leave-requests/{id}` | `LeaveRequestDetail` — **eleven fields and no twelfth**. The description states the 404-never-403 rule, that a non-uuid id answers the same 404 without reaching the driver, that the balance impact is expressed through the approved fields rather than a widened type, and that the split row's `balance_id` is **written but not exposed** |
| `POST /api/leave-requests/{id}/cancel` | `LeaveRequestDetail` with status `CANCELLED`. **200, not 201** — it changes a status and creates nothing. **409** with `code: ALREADY_DECIDED` once a decision exists. The description states that T-3 touches no balance row, that nothing is released because nothing was reserved, and that cancellation is a **status change, not a deletion** |
| `GET /api/balances` | `PagedLeaveBalanceView`. The description states that `remainingDays` comes from `BalanceEngine.remaining` and never from an expression in the service, that there is **no sort parameter** because the repository orders by `leaveYear DESC` fixed, and that there is **no write route on this path** |

### 2.2 `403` on all six — and why

The route-role map is fixed by SRS §2 and is not negotiable at the component level: **all six U-4 routes declare `EMPLOYEE` and `MANAGER` and do not declare `HR_OFFICER`**. `RoleGuard` compares the declared list and **denies by default**, so an `HR_OFFICER` calling any of the six is refused with **403** — the HR officer's own surfaces are `/api/hr/...` (U-6), and SR-16 forbids that role any write route.

**`403` was therefore added to all six operations**, which is the requirement plan §4.3 records. The `Forbidden` response is already shared, so each operation references it rather than restating it.

### 2.3 The nine schemas and four parameters this step added

| Component | What it is | Why it is shared or why it is new |
|---|---|---|
| `schemas.WorkingDate` | `type: string`, `format: date`, `pattern: ^\d{4}-\d{2}-\d{2}$` | **One definition instead of ten copies** (NFR-19). Its description carries the round-trip rule — `2028-02-31` is refused rather than silently rolling forward |
| `schemas.LeaveRequestStatus` | The four-value enum | SRS §3.3 · `persistence/enums.ts`. Read from the record; no route sets it except the cancellation and the manager's decision |
| `schemas.YearSplit` | `{ year, workingDays }` | `domain-entities.md` §4, §5 · `component-methods.md` §10. Shared by the detail and the preview. Its description carries INV-1 and the composite-key naming of the balance |
| `schemas.SubmitLeaveRequest` | The four-field draft, `additionalProperties: false` | `domain-entities.md` §2. The description states that `endDate ≥ startDate` is **not** restated as a schema constraint, because that rule is C-9's `count` and lives in exactly one place |
| `schemas.PreviewLeaveRequest` | The three-field draft | SRS §2.3 — the reason is not needed to compute the figures |
| `schemas.LeaveRequestSummary` | The list row | `domain-entities.md` §4. `decidedAt` is **absent, not null**, while undecided |
| `schemas.LeaveRequestDetail` | The detail view, **eleven fields** | `domain-entities.md` §5. Its description states that it carries **no `balances` field** and why the approved criteria are satisfied without one |
| `schemas.LeaveRequestPreview` | `{ workingDays, yearSplits, balances }` | `domain-entities.md` §3. `projected` carries **no minimum** — it may be negative (D-P1-17) |
| `schemas.LeaveBalanceView` | The five-field balance row | `domain-entities.md` §6. `remainingDays` carries **no minimum**, because it is `openingDays − usedDays` from the engine |
| `schemas.PagedLeaveRequestSummary` · `PagedLeaveBalanceView` | The paged envelope | FR-12 · NFR-01. `page` and `pageSize` are **the values the clamp applied**, not the values the caller asked for |
| `parameters.Page` · `PageSize` | The two paging parameters | **Shared by four operations.** Neither declares a maximum — D-CG-07's clamp is the single authority, so a schema range would contradict it |
| `parameters.LeaveYear` | `year`, `1…9999` | SRS §3.4. Its description carries the **touch** rule on the request list — a year-crossing request appears under both of its years — and the mapping onto `leaveYear` on the balance list |

`parameters.RecordId` was **widened, not replaced**: its description now states that a non-uuid id answers the same 404 without reaching the driver. The schema is unchanged.

### 2.4 One existing schema was extended

`ErrorPayload.code`'s enum gained **`OVERLAP`**, **`INSUFFICIENT_BALANCE`** and **`ALREADY_DECIDED`** — the three reason codes `component-methods.md` §1.2 names as sharing the 409. They are **not** new codes invented here: `assertNoOverlap` raises `OVERLAP`, `assertSufficient` raises `INSUFFICIENT_BALANCE`, and `assertCancellable` raises `ALREADY_DECIDED`, all three in U-2's approved code. The description now states that several distinct reasons share the 409 and that `code` is what tells them apart (D-P1-40), and that U-5 reuses two of the three and adds none of its own.

`ErrorPayload.field`'s description now states the **snake_case** convention the 422 carries.

### 2.5 The document's header

`info.version` moves `0.3.0` → **`0.4.0`** — U-4 is the fourth unit generated. It is a document version, not a release version; no approved source fixes one. The description's unit table now shows U-4 as **Full**, and the `Employee` tag's description changes from *"Stub contracts"* to *"Full contracts"*.

---

## 3. What this step decided, and what it refused to

### 3.1 Decided — presentation only

| Decision | Choice | Why it is not an invention |
|---|---|---|
| `403` on all six operations | Referenced from the shared `Forbidden` response | Plan §4.3 — the route-role map does not admit `HR_OFFICER`, and `RoleGuard` denies by default |
| `additionalProperties: false` on both request bodies | The document's statement of U-1's `forbidNonWhitelisted: true` pipe | The same convention U-3 established on `SignInRequest`. A body carrying an employee id is **refused with 422**, because the actor's id is the only source of the employee |
| `page`/`pageSize` declared with `minimum: 1` and **no maximum** | D-CG-07's clamp is the single authority | A schema range would contradict the clamp — the same reason the DTOs declare no range |
| `LeaveRequestPreview.balances[].projected` with **no minimum** | It may be negative on purpose | D-P1-17 — the projection reports what the balance *would* be |
| `LeaveBalanceView.remainingDays` with **no minimum** | It is `openingDays − usedDays` from the engine | The engine's own arithmetic is the authority; a schema floor would assert a rule the engine does not |
| `info.version` `0.4.0` | U-4 is the fourth unit generated | A document version, not a release version |

### 3.2 Refused

| Not done | Why |
|---|---|
| No schema for any of the eight remaining stub operations | The schemas belong to the unit that owns the endpoint. Inventing one here would pre-empt U-5 … U-7's own design |
| No `balances` field on `LeaveRequestDetail` | The approved type has eleven fields and no twelfth. The three criteria that require the balance impact are satisfied through the fields it does have (plan §6.8) |
| No raw `balance_id` on the wire | The portion names its balance through the composite key `(employee, leave type, leave year)` (plan §6.9 · `domain-entities.md` §7) |
| No `endDate ≥ startDate` schema constraint | That rule is C-9's `count`, which raises `ValidationError(..., 'end_date')` itself — one rule, one place (SRS §3.3 · SR-01) |
| No sort parameter on `GET /api/balances` | `LeaveBalanceRepository` orders by `leaveYear DESC` **fixed**; a parameter it would ignore would be an invented control |
| No third sort field on the request list | `domain-entities.md` §8.4 records that no approved source names one; the two exposed are U-1's own `LeaveRequestQuery.sort` union |
| No `HR_OFFICER` on any of the six | The route-role map fixes `EMPLOYEE` and `MANAGER`; SR-16 forbids the HR officer any write route |
| No literal leave-type `code` values | `domain-entities.md` §9 — the literal strings are a seed value with no approved value |
| No Swagger UI route, no API-docs endpoint | `logical-components.md` §3 — the document is a **committed file, not a served one** |
| No OpenAPI tooling, generator or validator dependency | Plan §6.1 — **no dependency was added**; `package.json` is untouched and D-CG-02 stands |
| No requirement, rule, entity, field, endpoint or status code invented | The three authoritative inputs and the approved artefacts are the only source |

---

## 4. Verification

The document is hand-authored YAML with no generator behind it, so it is checked **structurally**, by parsing it and asserting against the approved endpoint map. `js-yaml` is already in `api/node_modules` as a transitive dependency of the installed toolchain; **no package was added and no package file was edited**.

| Check | Result |
|---|---|
| Parses as YAML | **Yes** |
| `openapi` version | `3.0.3` — unchanged |
| **All 17 SRS operations present** | **Yes** — 16 paths, 17 operations |
| **No operation outside the 17** | **None** |
| Local `$ref`s resolve | **26 of 26**, none broken |
| Response keys | Every one is a three-digit status code |
| **The six U-4 operations carry `403`** | **6 of 6** |
| `POST /api/leave-requests` answers **201** | Yes — and `preview` and `cancel` answer **200** |
| `GET /api/leave-requests/{id}` and `.../cancel` answer **404** | Yes — both, and neither answers 403 for another employee's record |
| `SubmitLeaveRequest` declares exactly four fields | **Yes** — `additionalProperties: false` |
| `PreviewLeaveRequest` declares exactly three | **Yes** — `additionalProperties: false` |
| `LeaveRequestDetail` declares exactly eleven | **Yes** — `additionalProperties: false` |
| `LeaveBalanceView` declares exactly five | **Yes** — `additionalProperties: false` |
| `npx tsc --noEmit -p tsconfig.json` | **clean** |
| `npx eslint "{src,tests}/**/*.ts"` | **clean** — 0 errors, 0 warnings |
| `npx jest` | **19 suites, 509 tests, all passing** |

The OpenAPI document is not collected by Jest, so the suite count is unchanged by this step. **No U-1, U-2 or U-3 test was modified and none regressed.**

---

## 5. What remains for U-4

**Plan §3.1's seventeen generation steps are all closed.** Steps 1–7 and 15 are executed; Steps 8–14, 16 and 17 are **NOT APPLICABLE**, recorded as such rather than skipped. U-4 owns no repository, no frontend, no data model and no deployment artefact, and C-4 and C-5 both carry the "No PBT properties identified" marker.

What remains is the workflow's own closing sequence — `code-generation.md` Part 2, Steps 12–16, which are not generation steps and are numbered in a separate space from plan §3.1's:

| Workflow step | What |
|---|---|
| **12** | Update progress — plan §3.1's checkboxes, and `aidlc-state.md` |
| **13** | Continue or complete — every applicable step is done, so this completes |
| **14** | The completion message |
| **15** | Wait for explicit approval — the workflow forbids proceeding without it |
| **16** | Record the approval in `audit.md` and `aidlc-state.md` |

### 5.1 The obligations U-4 carries but does not discharge

| Obligation | Carried to |
|---|---|
| **106 numbered checkpoints** — U-4 executes none | **U-9** |
| QA-011, QA-013, QA-017, QA-018, QA-025, QA-253, QA-254, QA-255, QA-215 | **U-5** |
| QA-073, QA-131, QA-216, QA-218 | **U-6** |
| QA-132 | **U-7** |
| Boundary condition 13 — the working-day count is backend-only | **U-8** (the web part) |
| SECURITY-09 / SECURITY-10 verification | **Build and Test** (Open Item 32) |
| **The migration and the seed** | **The user** — HELD under Open Item 31 item 5 |

**Open Item 27 item 7 — which statuses block an overlap — stays open.** The document records the position the code implements; the item is not closed until the user confirms it.
