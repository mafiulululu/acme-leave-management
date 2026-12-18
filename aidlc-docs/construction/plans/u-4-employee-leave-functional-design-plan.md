# Functional Design Plan — U-4 Employee Leave

**Stage:** Construction — Functional Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/functional-design.md`
**Authorized by:** the user's Construction authorization of 2026-12-15 — all nine units, one continuous execution.
**Unit slug:** `u-4-employee-leave` — a directory-placement choice only.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The employee's own surface — their requests **and** their balances — including the two transactions that write a request |
| **Owns** | **C-4** Leave Requests (employee) · **C-5** Balances (employee) · **S-3** `EmployeeRequestsService` · **S-4** `EmployeeBalancesService` |
| **Transactions** | **T-1** Submission · **T-3** Cancellation — `services.md` §5.1, §5.3 |
| **Depends on** | U-1, U-2, U-3 |
| **Gate F baseline** | 23 stories · 106 acceptance criteria · 106 numbered checkpoints — `unit-of-work-story-map.md` §2, U-4 |
| **Unit boundary conditions** | 14 — `unit-of-work.md` §6.3.4 |
| **The one write it must never make** | `used_days`. U-4 **reads** the balance in `preview`, `submit` and `listOwn`; the only write in the system is in U-5 |

**Step 1 sources read.** `unit-of-work.md` §3.4, §4.2, §5.3, §5.4, §6.2, §6.3.4 · `unit-of-work-story-map.md` §1.2–§1.6, §2 U-4, §3, §4 · `srs.md` §2.1, §2.3, §2.6, §3.1–§3.5, §3.7, §4, §4.1, §5, §5.1, §6, §7.2, §8.1 · `components.md` C-4, C-5, C-9–C-12, §5 · `component-methods.md` §1, §1.1–§1.3, §5, §6, §10–§13, §15 · `services.md` §2, §3.1, §4.3, §4.4, §5.1, §5.3, §5.4, §6.1, §8 · `component-dependency.md` §3.1, §6, §7.3, §11 constraints 10, 12 · `application-design.md` §4.1–§4.3, §5.1, §6.4, §6.10, §8.1.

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
| 1 | Business Logic Modeling | What does `submit` do, in order? | The nine steps of `services.md` §3.1: **1** validate the draft (422 on a bad field) · **2** `WorkingDayEngine.count` · **3** `WorkingDayEngine.splitByYear` · **4** `LeaveRequestRepository.listByEmployee` · **5** `OverlapEngine.assertNoOverlap` → **409** · **6** `LeaveBalanceRepository.find` for the affected years · **7** `BalanceEngine.assertSufficient` → **409** · **8** `LeaveRequestRepository.insert` · **9** `LeaveRequestYearSplitRepository.insertMany`, then commit. **Steps 5 and 7 are the two refusals, and both run before the first write** — a refused submission writes nothing at all, not even a row to roll back | `services.md` §3.1, §4.3, §5.1 · `unit-of-work.md` §6.3.4 rows 1–2 |
| 2 | Business Logic Modeling | What exactly does **T-1** enclose? | The overlap test, the per-year sufficiency test, the request insert and the split-row inserts — **and nothing else**. No balance row is touched. T-1 is one of exactly three transaction boundaries in the system | `services.md` §5.1 · `component-dependency.md` constraint 10 · `unit-of-work.md` §6.3.4 rows 1, 3 |
| 3 | Business Logic Modeling | What does `cancel` do, in order? | Load the request with `LeaveRequestRepository.findById` → `IdentityService.assertOwns` (**404** for another employee's, or for one that does not exist) → `RequestLifecycle.assertCancellable` (**409** unless the status is `PENDING`) → `LeaveRequestRepository.updateStatus` to `CANCELLED`, inside **T-3**. The record is **retained** and **no balance row is touched** | `services.md` §4.3, §5.3 · `component-methods.md` §5 · `unit-of-work.md` §6.3.4 rows 5–6 |
| 4 | Business Logic Modeling | What does `preview` do, and what does it **not** do? | It reads `LeaveRequestRepository.listByEmployee` and `LeaveBalanceRepository.find`, and calls `WorkingDayEngine.count`, `WorkingDayEngine.splitByYear`, `BalanceEngine.remaining` and `BalanceEngine.project`. It takes **no transaction**, creates **no** request, **no** split row and **no** balance write. **It does not refuse**: it raises neither the overlap conflict nor the insufficient-balance conflict, because a refusal inside a preview would make the preview a second submission path | `services.md` §4.3, §5.4 · `component-methods.md` §5 · `unit-of-work.md` §6.3.4 row 7 |
| 5 | Domain Model | What is the shape of the preview response? | `LeaveRequestPreview: { workingDays: number, yearSplits: { year: LeaveYear, workingDays: number }[], balances: { year: LeaveYear, current: number, projected: number }[] }`. It is **not request-scoped** — no `LeaveRequest` exists at the moment the preview is shown, so a `:id` would have no value to bind to | `component-methods.md` §5 · SRS §2.3 · `unit-of-work.md` §6.3.4 row 7 |
| 6 | Domain Model | What is the shape of the submit request and response? | Input `LeaveRequestDraft: { leaveTypeId, startDate, endDate, reason }`. Output `LeaveRequestDetail` — the created request, its working days and its year splits. The **success status is 201**; the preview and the cancel answer **200** | `component-methods.md` §5 · SRS §2.3 |
| 7 | Domain Model | What does `getOwn` return, and what does `listOwn` return? | `getOwn` → `LeaveRequestDetail` — the request, its year splits, and the decider's comment when there is one. `listOwn` → `PagedResult<LeaveRequestSummary>` — `{ id, leaveTypeCode, startDate, endDate, workingDays, status, decidedAt? }`. **The summary carries no `reason`** — SRS §3.3 keeps the reason out of the list and shows it in the detail view | `component-methods.md` §5 · SRS §3.3 |
| 8 | Business Rules | What is the filter on `listOwn`? | **The actor's id is the only source of the filter, never the query.** The query carries `{ page, pageSize, status?, year? }` and **never an employee id**, so a caller cannot widen the result by asking | `component-methods.md` §5 · `services.md` §4.3 |
| 9 | Business Rules | What does each split row carry, and where does `balance_id` come from? | `LeaveRequestYearSplit` carries `leave_request_id`, `leave_year`, `working_days` and a **not-null** `balance_id` → `LeaveBalance` (REL-7). So T-1's step 6 — the per-year `LeaveBalanceRepository.find(employeeId, leaveTypeId, leaveYear)` — is not only the sufficiency read: **it is also where each split row's `balance_id` comes from.** The split row therefore points at the balance its year would be deducted from, and the approval later deducts from exactly that row | SRS §3.5, §4 REL-7 · `component-methods.md` §15 · `services.md` §4.3 |
| 10 | Business Rules | What if the employee has **no balance row** for a year the request touches? | **INV-2** states that every request's employee *has* a balance row for each leave type and each calendar year the request touches, and **SR-06** states that the balance rows are seed-written with no runtime insert path. The invariant is therefore a **seed precondition**, not a runtime branch. **No approved source states what the endpoint answers if the precondition does not hold**, so no refusal is invented — recorded as an open parameter in §5 | SRS §4.1 INV-2, §5 SR-06 · `components.md` §7.1 SR-06 · `services.md` §8.1 SR-06 |
| 11 | Business Rules | Which status does each refusal answer? | Insufficient balance at submission → **409**; overlap at submission → **409**; a malformed body or a missing field → **422** naming the bad field; `end_date` before `start_date` → **422** naming `end_date`; another employee's request → **404**; cancel after a decision → **409**; no valid credential → **401**. The over-balance refusal is a **read** of the balance, not a movement of it | SRS §2.1, §2.3, §3.3 · D-P1-40 · `unit-of-work.md` §6.3.4 rows 9–10 |
| 12 | Business Rules | Does a cancelled request release anything? | **No.** Nothing was reserved at submission, so there is nothing to release. The status becomes `CANCELLED`, the record is **retained**, and no balance row is touched | `services.md` §5.3 · SR-03, SR-08, SR-12, INV-9 · `unit-of-work.md` §6.3.4 row 6 |
| 13 | Data Flow | Do the preview and the submission really compute the same figures? | **Yes — because they are the same functions, not two implementations that agree.** `submit` calls `WorkingDayEngine.count` and `WorkingDayEngine.splitByYear` exactly as `preview` does. There is **no dry-run flag** on `submit`; the two are separate workflows sharing one calculation | `services.md` §6.1 · `application-design.md` §6.4 · `unit-of-work.md` §6.3.4 row 8 |
| 14 | Data Flow | Does the preview need the `reason`? | **No.** SRS §2.3 states the preview takes `leave_type_id`, `start_date` and `end_date`, and that *the reason is not needed to compute the figures*. The draft type is shared with `submit`, which does require it | SRS §2.3 · `component-methods.md` §5 |
| 15 | Integration Points | Does the browser compute a working-day count? | **Never.** The working-day rule is backend-only; the web part sends the dates to `POST /api/leave-requests/preview` and renders what comes back. This is what makes "one rule wherever it is displayed" enforceable rather than aspirational | `application-design.md` §6.10 · `components.md` §3 W-2 · `unit-of-work.md` §6.3.4 row 13 |
| 16 | Error Handling | Which typed error does each refusal raise? | `ValidationError` → 422 (a missing field; `end_date` before `start_date`); `ConflictError` → 409 (overlap; insufficient balance; cancel after a decision); `NotFoundError` → 404 (another employee's request, or one that does not exist — **the two are indistinguishable to the caller**); `UnauthenticatedError` → 401. **No service chooses a status code**; the boundary and C-15 do | `component-methods.md` §1.2, §1.3, §5 · `services.md` §4.3 |
| 17 | Error Handling | Where is the object-level check applied on this unit's routes? | **Twice** — the guard at the route boundary and `IdentityService.assertOwns` inside the service immediately before the write. `getOwn` and `cancel` call `assertOwns`; `listOwn` needs no per-record check because the actor's id is the filter | `component-methods.md` §3 · `services.md` §3.3, §4.3 · Q1 answer |
| 18 | Business Scenarios | What happens to an inactive employee's requests? | **Nothing changes.** D-P1-42 fixes that deactivation grants and removes no permission and leaves visibility unchanged: an already-issued token keeps working, the employee keeps read access and their own leave actions, and the manager's pending list and the decider information still show them | D-P1-42 · SRS §3.1 · `unit-of-work.md` §6.3.3 row 4 |
| 19 | Business Scenarios | Does U-4 ever call the letter path? | **No.** The request path never calls the letter path, and no PDF is stored. The dependency runs the other way — U-7 depends on U-4 | D-P1-15 · `unit-of-work.md` §3.4, §6.3.7 row 12 |
| 20 | Frontend Components | Does this unit have UI? | **No.** C-4 and C-5 are `api/` components; the employee screens are W-2 in U-8. No `frontend-components.md` is produced | `unit-of-work.md` §3.4, §3.8 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `business-logic-model.md` | `listOwn`, `getOwn`, `preview`, `submit`, `cancel` and `EmployeeBalancesService.listOwn` in full, plus T-1's nine-step order, T-3's four-step order and the preview/submission shared-calculation contract |
| `business-rules.md` | The 14 unit boundary conditions of §6.3.4 as executable checks, traced to SR/INV/REL ids |
| `domain-entities.md` | `LeaveRequestDraft`, `LeaveRequestPreview`, `LeaveRequestSummary`, `LeaveRequestDetail`, `LeaveBalanceView`, `YearSplit`, the split row's `balance_id` resolution, and the shared value types this unit consumes |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **What the endpoint answers when a touched year has no balance row** | INV-2 makes the row's existence a seed precondition and SR-06 gives no runtime insert path, so the case is outside the approved model. **No refusal is invented** — see question 10 |
| **Why `preview` reads `LeaveRequestRepository.listByEmployee`** | `services.md` §4.3 lists the read in `preview`'s **Reads** row, but its **Calls** row contains no overlap assertion and the same section states the preview does not refuse on overlap. No approved source states what the read is for, and none is invented |
| **Which sort fields the lists accept** | SRS §2.1 requires lists to be *sortable*, but no approved source names a sort field or a default order for the employee's own list |
| The default `pageSize` and its maximum | No approved value |
| The file paths of C-4, C-5, S-3 and S-4 | `unit-of-work.md` §5.3 records that no approved document fixes them |
| The test-runner choice | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |
