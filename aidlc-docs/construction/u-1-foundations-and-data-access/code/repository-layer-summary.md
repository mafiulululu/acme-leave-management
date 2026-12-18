# Repository Layer Summary — U-1 Foundations and Data Access

**Unit:** `u-1-foundations-and-data-access`
**Stage:** Construction — Code Generation, **Part 2 (Generation)**, Step 10
**Date:** 2026-12-17
**Plan step:** §3.1 **Step 10 — Repository Layer Summary**
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/code-generation.md` Step 11 — documentation is **markdown only**

---

## 1. What Step 8 generated

**C-14 — Repositories.** Six repository classes, **24 accessors**, exactly as `component-methods.md` §15 lists them and `domain-entities.md` §3.1–§3.6 gives their signatures. One module file wires them.

| File | Accessors | Count |
|---|---|---|
| `user.repository.ts` | `findById`, `findByEmail`, `findDirectReports`, `findSubordinateManagers`, `findLineManager`, `insert` | **6** |
| `leave-type.repository.ts` | `listAll` | **1** |
| `leave-request.repository.ts` | `insert`, `findById`, `listByEmployee`, `listByTeam`, `listAll`, `updateDecision`, `updateStatus` | **7** |
| `leave-balance.repository.ts` | `find`, `findForUpdate`, `listByEmployee`, `listAll`, `incrementUsedDays` | **5** |
| `leave-request-year-split.repository.ts` | `insert`, `insertMany`, `listByRequest` | **3** |
| `leave-template.repository.ts` | `findForType`, `findGeneric` | **2** |
| `persistence.module.ts` | exports `ENTITIES` and the six repositories | — |
| | **Total** | **24** |

**The data-access library is TypeORM — D-CG-04.** Each repository takes its TypeORM `Repository<T>` by `@InjectRepository`, which `persistence.module.ts` provides through `TypeOrmModule.forFeature`.

## 2. The absence that enforces INV-9

**There is no delete accessor on any repository.** `domain-entities.md` §3.3: *"The absence is the enforcement of INV-9"* — a request is retained after submission and after any decision, and a cancelled or rejected request remains with its final status (D-P1-08, D-P1-24, SR-12). The Step 9 suite asserts the absence across all six classes by name — `delete`, `remove`, `softDelete`, `softRemove`.

`LeaveTypeRepository` has **no insert, update or delete accessor at all** — exactly three rows, fixed at runtime, no write path (SR-11, FR-09, D-P1-06, D-P1-12). `LeaveBalanceRepository` has **no insert accessor** — no runtime path creates a balance row; the rows are seed-written, which is how SR-06 (*"no carry-forward; each year starts from the fixed opening value"*) is enforced.

## 3. The two accessors that carry a name beyond a plain read

| Accessor | What it does | Why it is a named method |
|---|---|---|
| **`LeaveBalanceRepository.findForUpdate`** | `createQueryBuilder('balance').setLock('pessimistic_write')` keyed on the employee, the leave type and the year | The lock is the mechanism that makes T-2's check-and-deduct one atomic operation. **The isolation level itself is an open parameter** (`business-logic-model.md` §3.1); the row lock is the approved mechanism. Being a named method rather than an option on the plain `find` means the lock cannot be reached by accident from anywhere else |
| **`LeaveBalanceRepository.incrementUsedDays`** | One atomic `UPDATE` — `.set({ usedDays: () => 'used_days + :days' }).setParameter('days', days)` | Two concurrent approvals cannot both read the same `used_days` and each write a stale value. The `days` value is a **bound parameter**, never interpolated into SQL text. **Whether the deduction is *allowed* is C-10's answer, not the repository's** |

**U-1 owns the accessors; U-5 owns the call.** `incrementUsedDays` is called from exactly one place — S-5's `approve`. U-1 never calls it, and nothing in this unit decides when a deduction happens (`business-rules.md` §5).

## 4. The narrow waist — enforced at runtime, not only at compile time

`component-methods.md` §15 fixes each repository's public surface, and boundary condition 9 makes it a test. **TypeScript's `private` keyword is compile-time only** — a `private` method still appears in `Object.getOwnPropertyNames(prototype)`, so it widens the reachable surface at runtime.

**The shared paged-read helpers are therefore ECMAScript private methods** — `LeaveRequestRepository.#page`, `#filters`, `#order`, and `LeaveBalanceRepository.#page`. They do not appear on the prototype, so the runtime method list of each class is **exactly** the accessors §15 names. **No generic `update(entity)`, no `save`, no `query`, no `createQueryBuilder`** appears on any repository's own surface — the Step 9 suite asserts all four by name.

## 5. The ordering that keeps a rule out of the persistence layer

"Pending first" is a **business rule** — it belongs to the caller, not to C-14. `LeaveRequestQuery` therefore carries a caller-supplied `sort`:

```ts
readonly sort?: { readonly by: 'createdAt' | 'startDate'; readonly order: 'ASC' | 'DESC' };
```

The repository applies **the order the query asked for**, defaulting to newest-first (`{ by: 'createdAt', order: 'DESC' }`) when the caller asked for none. **A caller can express "pending first" through the query it builds; the repository decides nothing about it.** The comment on the interface records why.

**Only the filters the caller actually supplied become predicates** — `#filters` adds `employeeId`, `leaveTypeId` and `status` only when each is present, so an absent filter is not a `WHERE … = NULL`.

**`listByTeam` short-circuits an empty team.** The caller resolves the team's ids; the repository does no traversal of its own. An empty `employeeIds` array returns `{ items: [], page, pageSize, total: 0 }` **without querying** — an `IN ()` against zero values is not a query the store should be asked to plan.

## 6. The transaction-participation contract

`business-logic-model.md` §3: *"A repository accessor runs inside the transaction its caller opened. It never opens one, never commits one and never rolls one back."* **No repository has a `transaction`, `startTransaction`, `commitTransaction`, `rollbackTransaction` or `withTransaction` method** — the Step 9 suite asserts the absence across all six classes. T-1 Submission, T-2 Approval and T-3 Cancellation are the only transaction boundaries, and none of them is U-1's.

**No ambient state.** Every accessor takes what it needs as an explicit argument; there is no "current user" (`component-methods.md` §1 convention 7).

## 7. A repository does not translate a constraint violation

`business-rules.md` §2.3: a repository knows no business rule, so a constraint violation surfaces as an **unhandled** error and C-15 answers the generic failure. No repository catches a database error, and no repository throws a typed domain error. `updateDecision` and `updateStatus` read the row back with `findOneByOrFail` rather than hand-rolling a null check that would throw an invented `Error`.

## 8. What Step 9 tested — 45 assertions in one suite

`api/tests/persistence/repositories.spec.ts`, covering `business-rules.md` §1's accessor facts.

| Suite | Boundary condition | What it asserts |
|---|---|---|
| **no repository exposes a delete accessor** | **6** | `it.each` over all six classes — none has `delete`, `remove`, `softDelete` or `softRemove`; INV-9 holds on the request and split repositories by absence, not by a flag |
| **every accessor is a named method from §15** | **9** | an inventory of all six classes; `Object.getOwnPropertyNames(prototype).sort()` equals the expected list exactly; the total is **24**; no `update`, `save`, `query` or `createQueryBuilder` on any surface |
| **findForUpdate exists and takes the row lock** | **10** | `setLock('pessimistic_write')`; the three keyed clauses — employee, leave type, year; and that the plain `find` uses `findOne` while `findForUpdate` uses the query builder |
| **the deduction accessor is one atomic UPDATE** | — | `set` called with `{ usedDays: expect.any(Function) }`; `setParameter('days', 3)`; `execute` called; the accessor resolves `undefined` — the caller reads the balance it already locked |
| **no accessor decides a rule** | **12** | a constraint violation rejects with the raw `Error`, never a typed domain error — on `UserRepository` and on `LeaveRequestRepository` |
| **the transaction-participation contract** | — | no transaction-opening method on any of the six classes |
| **the paged list accessors return the PagedResult shape** | — | `{ items, page: 1, pageSize: 20, total: 1 }`; an empty team short-circuits **without querying**; only supplied filters become predicates; the caller-supplied sort applies, defaulting to newest-first |
| **the read accessors resolve the shapes the design names** | — | the generic template is the null-`leave_type_id` row; a type-specific template is keyed on type and locale; subordinate managers are restricted to `Role.MANAGER`; a top manager's `findLineManager` returns `null`; `LeaveTypeRepository.listAll()` is called with no arguments |
| **the write accessors carry the decision fields** | — | `updateDecision` writes status, decider, timestamp and comment in **one** update; `updateStatus` changes the status and nothing else |

**These tests reach a database by design** — a repository's contract *is* the I/O. `component-dependency.md` §11 constraint 7 requires no database only for `domain/` tests, and U-1 generates no `domain/` file. The suite runs against a TypeORM delegate spy, so no live database is needed to assert the shape and the contract.

**These are U-1's own unit tests, additional to the 261 approved checkpoints.** No checkpoint was created, renumbered or redefined. All 20 of U-1's approved checkpoints run in U-9.

## 9. The accessor count discrepancy — carried forward unchanged

`component-methods.md` §18 states *"6 repositories, 21 accessors"*; §15's own tables list **24** (6 + 1 + 7 + 5 + 3 + 2). `domain-entities.md` §3.7 and `business-logic-model.md` §2.2 both record the discrepancy and refuse to reconcile it.

**Step 8 generated all 24 rows as §15 states them**, and modified neither approved artefact. **Correcting §18's figure is the user's decision** and was not asked.

## 10. What this step did not do

- **No business rule.** C-14 knows the shape of a row and how to lock it.
- **No transaction.** Participation only.
- **No typed domain error.** A violation surfaces unhandled.
- **No delete accessor.** INV-9 is enforced by absence.
- **No migration and no seed.** Both remain under the user's control — Step 14 is HELD, and `app.module.ts` sets `synchronize: false` and `migrationsRun: false`.
