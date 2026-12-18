# Tech Stack Decisions — U-5 Manager Decisions

**Stage:** Construction — NFR Requirements
**Unit:** U-5 Manager Decisions
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-5-manager-decisions-nfr-requirements-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-5-manager-decisions/nfr-requirements/nfr-requirements.md`

> This document records **the stack this unit runs on and why**, and **the PBT-09 framework selection**. It creates no requirement, no decision and no target. The approved SRS is **not modified** to carry anything recorded here.

---

## 1. The stack this unit runs on

| Layer | Choice | Source |
|---|---|---|
| **Language** | TypeScript | D-P1-01 |
| **Framework** | Node.js (NestJS) in `api/` | D-P1-01 |
| **Database** | PostgreSQL, reached through U-1's repositories | D-P1-01 · `unit-of-work.md` §3.5 |
| **Concurrency mechanism** | **PostgreSQL's row-level lock** — `SELECT … FOR UPDATE` | SRS §1.2 reason 1 · `services.md` §5.2 |
| **Transaction** | **T-2** — the approval. Rejection is **explicitly not a transaction** | `services.md` §5.2, §5.4 |

**The stack is not chosen at this stage and is not re-opened here.** D-P1-01 fixed it at Requirements Analysis.

---

## 2. Why PostgreSQL at this unit

**NFR-02** requires the database choice to be recorded **with its reason**, and it already is at SRS §1.1 and §1.2. The reason that binds here is SRS §1.2's **first**:

> *"PostgreSQL gives row-level locking and serialisable transactions, so the check-and-deduct can be one atomic operation."*

This unit is the **only** place in the system where that reason is exercised. It owns:

| What | Where |
|---|---|
| **The project's only row lock** | `LeaveBalanceRepository.findForUpdate` at T-2 step 3 |
| **The project's only balance write** | `LeaveBalanceRepository.incrementUsedDays` — called from **exactly one place**, S-5's `approve` (`services.md:248`) |
| **The invariant the lock protects** | INV-3 — the balance never goes below zero, **even under concurrent approvals** |

**The mechanism is the row lock, not the isolation level.** No approved source fixes an isolation level, and none is chosen here.

---

## 3. The unit's structural choice — every check inside the transaction

| Decision | Position | Source |
|---|---|---|
| **No pre-check outside the transaction** | A pre-check outside the transaction is exactly the window in which a stale balance passes a check and is then applied. With every check inside, **the check and the deduction see the same data** | `services.md` §5.2 · `unit-of-work.md` §6.3.5 row 3 |
| **The balance is read twice, deliberately** | Once under the lock at step 3, once at step 4. **A correctness choice, not a performance target** | `services.md` §5.2 |
| **The self-approval check runs inside the transaction** | It guards a write, so it runs where the write runs | INV-5 · `services.md` §5.2 |
| **The whole transaction rolls back** | A partial approval is **not a reachable state** | `services.md` §5.2, §9 · INV-7 |

**Why it matters.** The mentor's fourth-incident class of defect is a check that passes against data the write then changes. This unit's structure is what makes that class unreachable, and it is why SRS §1.2 reason 1 names the concurrency case as the reason for the database choice.

---

## 4. The deliverable this unit contributes — its own endpoint contracts

| Aspect | Position | Source |
|---|---|---|
| **The document** | The shared OpenAPI document authored by U-3 under D-UG-01 | D-UG-01 · NFR-01 |
| **This unit's contribution** | The paths, methods, access rules, status codes and payload schemas for its **four** endpoints | `unit-of-work-dependency.md` §3.3 |
| **The file path** | **Not fixed by any approved decision**, and none is invented | See §6 |

| Endpoint | Method |
|---|---|
| `/api/manager/leave-requests` | `GET` |
| `/api/manager/leave-requests/:id` | `GET` |
| `/api/manager/leave-requests/:id/approve` | `POST` |
| `/api/manager/leave-requests/:id/reject` | `POST` |

**The pending-first ordering is part of the list endpoint's contract**, not a rendering choice (UX-03 · SRS §2.4).

---

## 5. The property-based testing framework — PBT-09

### 5.1 The selection

**`fast-check`.**

### 5.2 Why it is not a new open question

| Fact | Source |
|---|---|
| PBT-09's own language table names **`fast-check`** for JavaScript/TypeScript, noting it integrates with **Jest, Vitest or Mocha** | `property-based-testing.md` PBT-09 |
| The project is **TypeScript** — NestJS in `api/`, Next.js in `web/` | D-P1-01 |
| The framework must support **custom generators, automatic shrinking and seed-based reproducibility**, and integrate with the project's existing test runner | `property-based-testing.md` PBT-09 verification |
| `fast-check` satisfies all four | `property-based-testing.md` PBT-09 |

**The choice is fixed by D-P1-01 plus PBT-09's own language table, so it is not a new open question.**

### 5.3 Where it is recorded

PBT-09 requires that *"the selection is recorded in the tech stack decisions"*. The Gate G correction of 2026-12-15 established that this means **this artefact** — `aidlc-docs/construction/{unit-name}/nfr-requirements/tech-stack-decisions.md` — and that **the approved SRS is not modified to carry it**.

The mentor's Build line 2 obliges the **database choice and its reason** to be written into the SRS, already satisfied at SRS §1.1 and §1.2. **It says nothing about the test framework.**

### 5.4 What PBT-09 also requires, and where it lands

| PBT-09 verification criterion | Where it is satisfied |
|---|---|
| A PBT framework is selected and documented in tech stack decisions | **This document, §5.1** |
| The framework is included in project dependencies (`package.json`, etc.) | **Code Generation** — this stage writes no dependency file |
| The framework supports custom generators, shrinking and seed-based reproducibility | The framework's own capabilities; §5.2 |
| If the project uses multiple languages, each language with PBT-applicable code has a framework selected | The project is TypeScript throughout — **one** framework covers it |

### 5.5 What this unit's PBT surface will owe at Code Generation

| Rule | What it will require here |
|---|---|
| **PBT-06** Stateful property testing | The leave-request lifecycle is a state machine whose result depends on prior operations, and **the balance is mutable state**. A model-based sequence — submit, approve, reject, cancel — must hold INV-3 and INV-7 across the sequence |
| **PBT-03** Invariant properties | The balance never goes negative after a valid transaction; the decided fields and the deduction land together |

**The obligation is recorded here; the properties themselves are Code Generation work.**

---

## 6. What this document does not decide

| Not decided | Why |
|---|---|
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and allocation, never new rules |
| Any performance target | D-P1-23 records that none is defined |
| Any availability, RTO or RPO target | D-P1-26 records that none is defined |
| The stack | Fixed by D-P1-01 at Requirements Analysis; not re-opened here |
| **The transaction isolation level** | No approved value; the row lock, not the isolation level, is the approved mechanism |
| **The lock-wait timeout, deadlock-retry count and statement timeout** | No approved value |
| **The exact call count of `incrementUsedDays` per approval** | Derived from the approved signature and the split row's not-null `balance_id`; **the total movement is fixed by INV-8 either way** |
| **The default `pageSize` and its maximum** | No approved value |
| **Which sort fields the team list accepts** | SRS §2.1 requires sortability; no approved source names a field |
| **The order of the non-pending rows behind "pending first"** | SRS §2.4 fixes pending first; no approved source fixes the rest |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **The test runner** | Construction-stage implementation detail |
| **The `fast-check` version** | No dependency file is written at this stage |

---

**End of `tech-stack-decisions.md` for U-5.**
