# Tech Stack Decisions — U-1 Foundations and Data Access

**Stage:** Construction — NFR Requirements
**Unit:** U-1 Foundations and Data Access
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-1-foundations-and-data-access-nfr-requirements-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-1-foundations-and-data-access/nfr-requirements/nfr-requirements.md`

> This document records **the stack this unit runs on and why**, and **the PBT-09 framework selection**. It creates no requirement, no decision and no target. The approved SRS is **not modified** to carry anything recorded here.

---

## 1. The stack this unit runs on

| Layer | Choice | Source |
|---|---|---|
| **Language** | TypeScript | D-P1-01 |
| **Framework** | Node.js (NestJS) in `api/` | D-P1-01 |
| **Database** | PostgreSQL | D-P1-01 · NFR-02 · SRS §1.1 |
| **Data layer** | The NestJS data layer in `api/` | D-P1-01 · SRS §7.1 |
| **Containerisation** | Docker Compose — `web`, `api`, PostgreSQL, three containers | D-P1-01 · D-P1-31 |

**The stack is not chosen at this stage and is not re-opened here.** D-P1-01 fixed it at Requirements Analysis; this document records the approved choice and its reason.

---

## 2. Why PostgreSQL

**NFR-02** requires the database choice to be recorded **with its reason**. It already is — at SRS §1.1 and §1.2, in the approved document. The five reasons SRS §1.2 gives are reproduced here because this unit owns the persistence layer they describe.

| # | Reason (SRS §1.2) | What it buys this unit |
|---|---|---|
| 1 | Row-level locking and serialisable transactions | The check-and-deduct in T-2 can be **one atomic operation**. `findForUpdate` takes the row lock that serialises two concurrent approvals |
| 2 | Relational integrity — foreign keys, unique constraints, `NOT NULL` | The six entities' constraints are enforced by the store, not only by the application |
| 3 | `timestamptz` | The **UTC storage** contract of NFR-08 and NFR-12 |
| 4 | Mature migration tooling | NFR-03's migrations and invented seed data |
| 5 | Paged `LIMIT`/`OFFSET` with `ORDER BY` and `WHERE` | The direct implementation of FR-12's paged, filterable lists |

**SRS §1.3 records what was considered and rejected.** This document does not re-open that table.

---

## 3. The data layer, and what it may not do

| Rule | Statement | Source |
|---|---|---|
| **Named accessors only** | Every repository method is listed. There is **no generic `update(entity)`**, **no query builder** and **no arbitrary query** | `component-methods.md` §15 · `unit-of-work.md` §6.3.1 row 9 |
| **The narrow waist** | A caller cannot reach a write the approved design did not name. `findForUpdate` and `incrementUsedDays` are named methods, so the lock and the deduction **cannot be reached by accident from anywhere else** | `component-methods.md` §15 |
| **No transaction here** | U-1 owns **none**. `component-dependency.md` constraint 10 fixes that the three transactions — T-1, T-2, T-3 — are the only transaction boundaries in the system | `component-dependency.md` §11 constraint 10 |
| **No business rule** | C-14 knows the shape of a row and how to lock it, and no business rule; C-15 knows the error payload shape and the status mapping, and no business rule | `components.md` C-14, C-15 · `unit-of-work.md` §6.3.1 row 12 |

---

## 4. The property-based testing framework — PBT-09

### 4.1 The selection

**`fast-check`.**

### 4.2 Why it is not a new open question

| Fact | Source |
|---|---|
| PBT-09's own language table names **`fast-check`** for JavaScript/TypeScript, noting it integrates with **Jest, Vitest or Mocha** | `property-based-testing.md` PBT-09 |
| The project is **TypeScript** — NestJS in `api/`, Next.js in `web/` | D-P1-01 |
| The framework must support **custom generators, automatic shrinking and seed-based reproducibility**, and integrate with the project's existing test runner | `property-based-testing.md` PBT-09 verification |
| `fast-check` satisfies all four | `property-based-testing.md` PBT-09 |

**The choice is fixed by D-P1-01 plus PBT-09's own language table, so it is not a new open question.**

### 4.3 Where it is recorded

PBT-09 requires that *"the selection is recorded in the tech stack decisions"*. The Gate G correction of 2026-12-15 established that this means **this artefact** — `aidlc-docs/construction/{unit-name}/nfr-requirements/tech-stack-decisions.md` — and that **the approved SRS is not modified to carry it**.

The mentor's Build line 2 obliges the **database choice and its reason** to be written into the SRS, which is already satisfied at SRS §1.1 and §1.2. **It says nothing about the test framework.**

### 4.4 What PBT-09 also requires, and where it lands

| PBT-09 verification criterion | Where it is satisfied |
|---|---|
| A PBT framework is selected and documented in tech stack decisions | **This document, §4.1** |
| The framework is included in project dependencies (`package.json`, etc.) | **Code Generation** — this stage writes no dependency file |
| The framework supports custom generators, shrinking and seed-based reproducibility | The framework's own capabilities; §4.2 |
| If the project uses multiple languages, each language with PBT-applicable code has a framework selected | The project is TypeScript throughout — **one** framework covers it |

### 4.5 What is not decided here

| Not decided | Why |
|---|---|
| **The test runner — Jest or Vitest** | `execution-plan.md` records it as a **Construction-stage implementation detail**. PBT-09 requires integration with the existing runner; it does not choose the runner |
| **The `fast-check` version** | No dependency file is written at this stage |
| **The generator definitions** | PBT-07 binds at Code Generation |

---

## 5. What this document does not decide

| Not decided | Why |
|---|---|
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and allocation, never new rules |
| Any performance target | D-P1-23 records that none is defined |
| Any availability, RTO or RPO target | D-P1-26 records that none is defined |
| The stack | Fixed by D-P1-01 at Requirements Analysis; not re-opened here |
| The database | Fixed by D-P1-01 and NFR-02; the reasons are SRS §1.2's |
| The test runner | Construction-stage implementation detail |
| The ORM, validation library or migration tool | No approved source names one beyond "the NestJS data layer" and "migrations" |

---

**End of `tech-stack-decisions.md` for U-1.**
