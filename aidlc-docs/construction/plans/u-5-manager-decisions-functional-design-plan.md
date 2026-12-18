# Functional Design Plan — U-5 Manager Decisions

**Stage:** Construction — Functional Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/functional-design.md`
**Authorized by:** the user's Construction authorization of 2026-12-15 — all nine units, one continuous execution.
**Unit slug:** `u-5-manager-decisions` — a directory-placement choice only.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The manager's view of their own team and the decision on those requests — **the only place in the system that writes `used_days`** |
| **Owns** | **C-6** Manager Decisions · **S-5** `ManagerService` |
| **Transactions** | **T-2** Approval — `services.md` §5.2. **Rejection is explicitly not a transaction** |
| **Depends on** | U-1, U-2, U-3 |
| **Gate F baseline** | 13 stories · 62 acceptance criteria · 62 numbered checkpoints — `unit-of-work-story-map.md` §2, U-5 |
| **Unit boundary conditions** | 14 — `unit-of-work.md` §6.3.5 |
| **The single write it owns alone** | `LeaveBalanceRepository.incrementUsedDays` — called from **exactly one place**, S-5's `approve` (`services.md:248`) |

**Step 1 sources read.** `unit-of-work.md` §3.5, §4.2, §5.3, §5.4, §6.3.5 · `unit-of-work-story-map.md` §1.2–§1.6, §2 U-5, §3, §4 · `srs.md` §1.2, §2.1, §2.4, §2.6, §3.1, §3.3–§3.5, §4, §4.1, §5, §5.1, §6.5, §7.2, §8.1 · `components.md` C-2, C-6, C-10–C-12, §5, §6 · `component-methods.md` §1, §1.1–§1.3, §3, §7, §11–§13, §15 · `services.md` §2, §4.5, §5.2, §5.4, §6.2, §8, §9 · `component-dependency.md` §3.1, §6, §7.4, §11 constraints 10, 12 · `application-design.md` §4.3, §5.1, §6.2, §6.5, §6.6, §8.1.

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
| 1 | Business Logic Modeling | What does `approve` do, in order? | The **nine fixed steps** of T-2: **1** `RequestLifecycle.assertPending` → 409 · **2** `RequestLifecycle.assertDecidableBy` → 409 · **3** `LeaveBalanceRepository.findForUpdate` for each affected year — **the lock** · **4** `LeaveBalanceRepository.find` — the latest balance · **5** `BalanceEngine.assertSufficient` → 409 · **6** `OverlapEngine.assertNoOverlap` → 409 · **7** `LeaveRequestRepository.updateDecision` · **8** `LeaveBalanceRepository.incrementUsedDays` · **9** commit. **The order is the answer** — the lock precedes the read, the read precedes the validation, the validation precedes the deduction | `services.md` §5.2 · `component-methods.md` §7 · `unit-of-work.md` §3.5, §6.3.5 row 1 |
| 2 | Business Logic Modeling | Why does the lock come **before** the read? | Because a read taken first and locked second would let another transaction change the balance in between, so the check would have been made against a value that no longer held. Locking first means the read at step 4 **cannot** return a value another transaction has already changed. **The balance row is read twice, deliberately** | `services.md` §5.2 · `application-design.md` §6.5 · `unit-of-work.md` §3.5, §6.3.5 row 2 |
| 3 | Business Logic Modeling | Is there a pre-check outside the transaction? | **No.** A pre-check outside the transaction is exactly the window in which a stale balance passes a check and is then applied. With every check inside, the check and the deduction see the same data | Q5 answer · `services.md` §5.2 · `unit-of-work.md` §6.3.5 row 3 |
| 4 | Business Logic Modeling | What does `reject` do, in order? | `LeaveRequestRepository.findById` → the team access check (**404** for another team's) → `RequestLifecycle.assertPending` → **409** · `RequestLifecycle.assertDecidableBy` → **409** · the comment check → **422** when missing · `RequestLifecycle.assertDecidedFields` · `LeaveRequestRepository.updateDecision` to `REJECTED` with the decider, the timestamp and the comment. **No balance row is touched** — nothing was reserved at submission, so there is nothing to release | `services.md` §4.5 · `component-methods.md` §7 · `unit-of-work.md` §6.3.5 rows 9, 13 |
| 5 | Business Rules | Is a rejection a transaction? | **No.** It is one row write; nothing else changes, so there is nothing to make atomic. `services.md` §5.4 names it explicitly as *not* a transaction | `services.md` §5.4 · `unit-of-work.md` §6.3.5 row 13 |
| 6 | Business Rules | What does `assertDecidableBy` compare, and where does it run? | `actor.id ≠ request.employeeId`. It raises **409, not 403** — the actor *does* have the role to decide requests, they may not decide **this** one. The check lives **in the service, inside the transaction**, because it guards a write | INV-5 · `component-methods.md` §13 · `services.md` §5.2 · `unit-of-work.md` §3.5, §6.3.5 row 4 |
| 7 | Business Rules | What does `incrementUsedDays` receive, and how many times is it called? | The accessor is `incrementUsedDays(balanceId, days)` — one balance row per call. A request that touches **n** years touches **n** balance rows, so T-2's step 8 makes **n** calls, one per split row, each with that split row's `balance_id` and `working_days`. INV-8 requires the total movement to be **exactly the sum of that request's split rows**. **This is derived from the approved signature and the not-null `balance_id` on the split row** — no approved source states the call count explicitly; see §5 | `component-methods.md` §15 · SRS §3.5, §4 REL-7, §4.1 INV-8 · `unit-of-work.md` §6.3.5 row 6 |
| 8 | Business Rules | What is excluded from the overlap re-check at approval? | **The request being decided.** Otherwise every approval would overlap with itself. `OverlapEngine.assertNoOverlap` is given the employee's other requests, and the candidate is the request's own range | SR-07 · `component-methods.md` §12 · `components.md` C-11 responsibility 2 · `unit-of-work.md` §6.3.2 row 9 |
| 9 | Business Rules | Where does `assertDecidedFields` run? | **Before and after the write**, so an inconsistent pair can never be committed. It checks that `decided_by_id` and `decided_at` are both null **iff** the status is `PENDING`, and that a `REJECTED` request carries a non-null `manager_comment` | INV-6, INV-7 · `component-methods.md` §13 |
| 10 | Domain Model | What does the decision view return? | `TeamRequestDetail` — the request, its year splits, and `balances: { year, current, projected }[]` — the **current** remaining balance and the balance **projected** after approval, per affected year. Both figures come from `BalanceEngine.project`, computed **in the service layer**; the decision view neither assembles them nor lets the browser compute them | D-P1-17 · Q6 answer · `component-methods.md` §7, §11 · `services.md` §4.5, §6.2 |
| 11 | Domain Model | What does `listTeam` return? | `PagedResult<TeamRequestSummary>` — **pending first**. The ordering is part of the endpoint's contract. **The summary does not carry the leave reason** — SRS §2.4 fixes that the reason is visible only in the detail view, not in the list | SRS §2.4 · `component-methods.md` §7 · `services.md` §4.5 |
| 12 | Business Rules | What is the team filter on `listTeam`? | The acting manager's team as resolved by `IdentityService.resolveTeam` — the direct reports' requests and the directly subordinate managers' **own** requests, and **nothing from the subordinate managers' teams**. **There is no `teamId` in the query**: the team is a filter on the actor, not a parameter | Q2 answer · `component-methods.md` §3, §7 · `services.md` §4.5 · `unit-of-work.md` §6.3.3 row 9 |
| 13 | Business Rules | What does the manager's **own** request look like? | A manager submits through the employee endpoints; their own request is decided by **their line manager**, and the server refuses the self-approval, so it does not depend on the UI hiding the button. **There is no endpoint for the manager's own request.** The single top manager has no line manager above them, and by D-P1-39 the demo seed contains **no leave request from the top manager**, so no request is ever awaiting a decider above them | SRS §2.4 · BR-9 · D-P1-39 |
| 14 | Business Rules | Does the team list filter on `is_active`? | **No.** D-P1-42 fixes that visibility is unchanged by deactivation — an inactive user remains visible in the manager's pending list and in decider information | D-P1-42 · SRS §3.1 · `unit-of-work.md` §6.3.3 row 4 |
| 15 | Error Handling | Which status does each refusal answer? | **403** for a non-manager role · **404** for another team's request or one that does not exist · **409** for not-pending, self-approval, insufficient balance and the overlap re-check · **422** when a rejection's comment is missing · **401** with no valid credential. The role check precedes the object check — SRS §2.4 lists 403 before 404 | SRS §2.1, §2.4 · D-P1-40 · `component-methods.md` §1.2, §1.3, §7 · `unit-of-work.md` §6.3.5 rows 8–9 |
| 16 | Error Handling | Is a missing rejection comment a 409 or a 422? | **422** — it is a missing required field, not a conflict. `ManagerService.reject` takes `RejectionInput: { comment: string }` — **required**. `approve` takes `ApprovalInput: { comment? }` — **optional** | SR-10, INV-6 · D-P1-16 · `component-methods.md` §7 · `services.md` §4.5 |
| 17 | Error Handling | Where is the manager's comment stored, and does it reach the letter? | On the request, in `manager_comment`. It is **never included in the approval letter**. It is visible to the employee and to the HR officer per their access | SR-10 · D-P1-16 · SRS §3.3 · `unit-of-work.md` §6.3.5 row 10 |
| 18 | Data Flow | What does T-2 guarantee? | Three things: the balance never goes below zero **even under concurrent approvals** (INV-3); the check-and-deduct is **one** atomic operation, not two racing reads; and the request's decided fields and its balance deduction **land together** (INV-7). `used_days` changes **only** on the transition to `APPROVED` | `services.md` §5.2, §9 · `unit-of-work.md` §3.5, §6.3.5 rows 5–7 |
| 19 | Business Scenarios | What happens under two concurrent approvals of the same employee's requests? | The `findForUpdate` lock serialises them. The second transaction's step-4 read cannot return a value the first has already changed, so its sufficiency test sees the post-deduction balance and refuses with **409** rather than driving the balance negative. **The mechanism is the row lock, not the isolation level** — the isolation level itself is an open parameter carried from U-1's plan | `services.md` §5.2 · `application-design.md` §6.5 · SRS §1.2 reason 1 |
| 20 | Frontend Components | Does this unit have UI? | **No.** C-6 is an `api/` component; the manager screens are W-3 in U-8. No `frontend-components.md` is produced | `unit-of-work.md` §3.5, §3.8 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `business-logic-model.md` | `listTeam`, `getTeamRequest`, `approve` and `reject` in full; T-2's nine steps with each step's rule and refusal; the lock-before-read contract; the per-split-row increment; and the rejection's non-transactional shape |
| `business-rules.md` | The 14 unit boundary conditions of §6.3.5 as executable checks, traced to SR/INV ids, plus the sole-`used_days`-writer obligation |
| `domain-entities.md` | `TeamRequestSummary`, `TeamRequestDetail`, `ApprovalInput`, `RejectionInput`, `BalanceProjection`, `TeamMembership`, and the shared value types this unit consumes |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **The exact call count of `incrementUsedDays` per approval** | Question 7 derives one call per split row from the approved `incrementUsedDays(balanceId, days)` signature and the split row's not-null `balance_id`. No approved source states the call count explicitly. The **total** movement is fixed by INV-8 either way |
| **The order of the non-pending rows behind "pending first"** | SRS §2.4 fixes *pending first*; no approved source fixes what orders the rest |
| **Which sort fields the team list accepts** | SRS §2.1 requires lists to be *sortable*; no approved source names a sort field |
| **Which statuses block the overlap re-check** | Carried forward from U-2's plan — no approved source states it. The engine takes the candidate list it is given, so the answer changes one service-layer filter and no domain rule |
| The transaction isolation level | Carried forward from U-1's plan — the row lock, not the isolation level, is the approved mechanism |
| The default `pageSize` and its maximum | No approved value |
| The file paths of C-6 and S-5 | `unit-of-work.md` §5.3 records that no approved document fixes them |
| The test-runner choice | Construction-stage implementation detail |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |
