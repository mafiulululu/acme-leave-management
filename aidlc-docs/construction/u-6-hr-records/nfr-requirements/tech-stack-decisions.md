# Tech Stack Decisions — U-6 HR Records

**Stage:** Construction — NFR Requirements
**Unit:** U-6 HR Records
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-6-hr-records-nfr-requirements-plan.md`
**Companion artefact:** `aidlc-docs/construction/u-6-hr-records/nfr-requirements/nfr-requirements.md`

> This document records **the stack this unit runs on and why**, and **the PBT-09 framework selection**. It creates no requirement, no decision and no target. The approved SRS is **not modified** to carry anything recorded here.

---

## 1. The stack this unit runs on

| Layer | Choice | Source |
|---|---|---|
| **Language** | TypeScript | D-P1-01 |
| **Framework** | Node.js (NestJS) in `api/` | D-P1-01 |
| **Database** | PostgreSQL, reached through U-1's repositories | D-P1-01 · SRS §1.1, §7.1 |
| **Data layer** | The NestJS data layer in `api/` | D-P1-01 · SRS §7.1 |
| **Write accessor** | **None.** The unit holds no write accessor, no transaction and no domain-rule call beyond `BalanceEngine.remaining` | `components.md` C-7 · `services.md` §4.6, §5.4 |

**The stack is not chosen at this stage and is not re-opened here.** D-P1-01 fixed it at Requirements Analysis.

---

## 2. Why a read-only unit is a structural choice, not an omission

| Fact | Source |
|---|---|
| **SECURITY-06 requires that read and write be separated** | SECURITY-06 |
| **This unit satisfies that structurally** — it holds no write accessor at all, so there is nothing to mis-authorise | `component-methods.md` §8 · `unit-of-work.md` §6.3.6 row 1 |
| **D-P1-39 grants HR no approval authority**, and PRD §3 authorises exactly three roles | D-P1-39 · PRD §3 |
| **There is no `HrService.approve` and no `HrService.reject`** | `services.md` §4.6 |
| **QA-208 proves the HR officer has no write route** | `qa-checkpoints.md` §2 |

**The read-only shape is the design.** It is not a UI decision to hide a button — the route does not exist, and the service method does not exist.

---

## 3. Why the filter model differs from the employee's own

| Unit | Filter source | Why |
|---|---|---|
| **U-4 — the employee's own list** | **The actor's id, never the query** | A caller must not be able to widen the result by asking | `component-methods.md` §5 · `services.md` §4.3 |
| **U-6 — the HR list** | **The query** — `employeeId?`, `status?`, `year?`, `leaveTypeId?` | The HR officer is authorised to read **every** employee's records, so the authorization is **the role**, not a per-record ownership check | `component-methods.md` §8 · SRS §2.5 · SR-16 |

**`getAnyRequest` calls no `IdentityService.assertOwns`.** That is the approved authorization, not a missing check — SR-16 grants the role read access to every employee's request records, so there is no ownership restriction for it to enforce.

**The role check still runs, at the route boundary**, by C-2's role guard: authenticate first (401), then check the role (403), and refuse a route with no declared role — deny by default.

---

## 4. The deliverable this unit contributes — its own endpoint contracts

| Aspect | Position | Source |
|---|---|---|
| **The document** | The shared OpenAPI document authored by U-3 under D-UG-01 | D-UG-01 · NFR-01 |
| **This unit's contribution** | The paths, methods, access rules, status codes and payload schemas for its **three** endpoints | `unit-of-work-dependency.md` §3.3 |
| **The file path** | **Not fixed by any approved decision**, and none is invented | See §6 |

| Endpoint | Method |
|---|---|
| `/api/hr/leave-requests` | `GET` |
| `/api/hr/leave-requests/:id` | `GET` |
| `/api/hr/balances` | `GET` |

**All three are `GET`.** The unit contributes no mutating contract, because it exposes no mutating route.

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

### 5.5 This unit's own PBT surface

**There is none of its own.** This unit reads; it computes nothing except by delegating to `BalanceEngine.remaining`, whose property surface is **U-2's**. **PBT-09 binds at this stage regardless**, because the framework selection is a project-level obligation — so it is recorded here as in every other unit.

---

## 6. What this document does not decide

| Not decided | Why |
|---|---|
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and allocation, never new rules |
| Any performance target | D-P1-23 records that none is defined |
| Any availability, RTO or RPO target | D-P1-26 records that none is defined |
| The stack | Fixed by D-P1-01 at Requirements Analysis; not re-opened here |
| **The search parameter, its matching rule and the column it matches** | E-06-S10 and QA-228/QA-229 require a search, but the approved query carries no name field and `components.md` §7.1 records that no separate search surface was added — Open Item 27 item 5; **the user's call** |
| **Whether the HR list row carries the employee's identity** | Open Item 27 item 6 — no approved source states it |
| **The index strategy** | SRS §1.2 reason 5 names the paged-list implementation; no approved source names an index |
| **Which sort fields the HR lists accept, and the default order** | SRS §2.1 requires sortability; no approved source names a field |
| **The default `pageSize` and its maximum** | No approved value |
| **The OpenAPI document's file path** | NFR-01 fixes the name, depth and content; no approved decision fixes the path |
| **The test runner** | Construction-stage implementation detail |
| **The `fast-check` version** | No dependency file is written at this stage |

---

**End of `tech-stack-decisions.md` for U-6.**
