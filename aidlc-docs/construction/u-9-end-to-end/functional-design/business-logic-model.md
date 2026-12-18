# Business Logic Model — U-9 End-to-End

**Stage:** Construction — Functional Design
**Unit:** U-9 End-to-End
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-9-end-to-end-functional-design-plan.md`
**Owns:** **No component.** `components.md` §4 records `e2e/` as **not a component** — it is the Playwright test suite, not a component of the running system
**Services:** *(none)*
**Transactions:** *(none)*
**Depends on:** **U-1 … U-8, running.** U-9 runs against the assembled stack, as a client
**Carries:** **Open Item 25** — the `POST /api/auth/logout` coverage gap. U-9 creates no checkpoint to fill it

> This document writes **design**, never **new rules**. Every rule is read from an approved artefact and cited. Where an approved source is silent, the silence is recorded rather than filled.

---

## 1. What this unit is

U-9 is the `e2e/` suite and the cross-unit regression runs. **It executes; it does not define coverage.** The approved set of checkpoints is fixed by Gate F — 261 numbered rows plus QA-192a … QA-192e — and U-9 runs them rather than deciding what they are (`unit-of-work.md` §3.9, §6.2, §6.3.9 · `unit-of-work-story-map.md` §1.5, §2 U-9).

| | |
|---|---|
| **What it is** | The Playwright suite and the regression runs |
| **What it is not** | A component, a service, a transaction, a container, or a story |
| **Gate F baseline** | **0 stories · 0 acceptance criteria · 0 numbered checkpoints** — see §2 |
| **What it actually owns** | **Execution** — where the approved checkpoints run |

**No component, no repository, no service, no transaction.** `components.md` §4 records `e2e/` as not a component; the Gate H inventory is 15 `api/` components, 5 `web/` components, 7 services and 3 transactions, and U-9 adds none of them.

---

## 2. Why U-9 holds no story

**A consequence of the approved map, not a gap.** A story is assigned to a unit by where its AC-1 surface resolves, and U-9 owns no component, so no story's AC-1 surface can resolve to it. **All 58 stories are assigned to U-1 … U-8**; U-9's share of the work is the regression suite (`unit-of-work-story-map.md` §1.6, §2 U-9, §3 · `unit-of-work.md` §3.9).

**U-9's boundary conditions are ten, and none of them is a story** (`unit-of-work.md` §6.3.9).

---

## 3. The execution split — where every approved checkpoint runs

**Q5's approved rule, applied.** This is the same rule `unit-of-work-story-map.md` §1.5 applies, stated here because `unit-of-work.md` §6.2 is where the story map points.

| Kind | How many | Where it runs | Why |
|------|----------|---------------|-----|
| **Domain-rule checkpoints** | **2** — QA-090 and QA-150, the register's two `*(model)*` rows | **U-2 — Pure Domain Rules**, **not here** | Q5's answer places them with their owning domain-rule unit, and they must run with **no database and no network** (NFR-15, mentor Test rule 2) |
| **Browser-level checkpoints** | **6** — QA-116 and QA-223 … QA-227, the register's `*(web)*` rows | **U-9**, after U-8 | Q5's answer places browser-level end-to-end checkpoints in U-9 |
| **The remaining checkpoints** | **253** | **U-9**, after the units they exercise are ready | Q5's answer places the API-level end-to-end checkpoints in U-9 |
| **Each unit's own unit tests** | additional to the 261 | **the unit itself** | Q5's answer — *"Each unit must also carry its own appropriate unit tests"* |

**U-9 runs 253 + 6 = 261.** The other 2 run in U-2. The total is unchanged.

**The 261 + 5 = 266 checkpoint rows are unchanged.** No checkpoint was added, removed or renumbered, and none was created for `POST /api/auth/logout` (`unit-of-work.md` §6.2, §6.3.9).

### 3.1 The 253, broken down by the register's own surface column

The story map calls these the API-level checkpoints because they are neither domain-rule nor browser-level. **The register's own surface column is more precise**, and it is given here so that nothing is hidden behind a label (`unit-of-work.md` §6.2).

| Surface in the register's column | Rows | Runs in |
|----------------------------------|------|---------|
| An endpoint (backticked in the register) | 226 | U-9 |
| `*(seed)*` | 12 | U-9 |
| `*(no route)*` | 8 | U-9 |
| `*(storage)*` | 2 | U-9 |
| `*(repo)*` | 2 | U-9 |
| `*(model + API)*` | 2 | U-9 |
| `*(runtime)*` | 1 | U-9 |
| | **253** | |

**The 226 endpoint rows cover sixteen of the seventeen endpoints** — see §8.

### 3.2 The 6 browser-level checkpoints

| Checkpoint | Story · criterion | Test name | Proves | Surface |
|------------|-------------------|-----------|--------|---------|
| QA-116 | E-04-S4 AC-2 | `qa_e04_s4_comment_box_on_the_decision_step` | UX-03 · FR-02 | `*(web)*` |
| QA-223 | E-06-S8 AC-4 | `qa_e06_s8_empty_message_names_the_available_action` | UX-04 | `*(web)*` |
| QA-224 | E-06-S9 AC-1 | `qa_e06_s9_page_readable_on_a_phone` | UX-04 · mentor Code and Git 6 | `*(web)*` |
| QA-225 | E-06-S9 AC-2 | `qa_e06_s9_page_operable_with_keyboard_alone` | UX-04 · mentor Code and Git 6 | `*(web)*` |
| QA-226 | E-06-S9 AC-3 | `qa_e06_s9_every_input_has_a_real_label` | UX-04 · mentor Code and Git 6 | `*(web)*` |
| QA-227 | E-06-S9 AC-4 | `qa_e06_s9_no_filler_gradients_or_emoji_icons` | UX-04 · mentor Code and Git 6 | `*(web)*` |

**Source:** `qa-checkpoints.md` §2.4 (QA-116), §2.6 (QA-223 … QA-227) · `unit-of-work.md` §6.2 · `unit-of-work-story-map.md` §1.5.

**These six are the whole `*(web)*` set in the register**, and they are why U-9 needs U-8's `data-testid` attributes — see §9.

---

## 4. The two surfaces that name things no component owns

`*(repo)*` names the **code repository**; `*(runtime)*` names the **logs of the running application**.

| Checkpoint | Story · criterion | Test name | Proves | Surface |
|------------|-------------------|-----------|--------|---------|
| QA-244 | E-06-S13 AC-3 | `qa_e06_s13_no_plaintext_password_in_seed_or_repo` | FR-08 · mentor Build 5 · NFR-05 | `*(repo)*` |
| QA-245 | E-06-S13 AC-4 | `qa_e06_s13_initial_passwords_come_from_environment_only` | FR-08 · mentor Build 5 · NFR-05 | `*(repo)*` |
| QA-246 | E-06-S13 AC-5 | `qa_e06_s13_logs_hold_no_passwords_or_tokens` | NFR-09 · BR-9 · mentor Build 10 | `*(runtime)*` |

**No approved component owns logging, and none owns the committed contents of the repository.** So no component is cited for these three rows, and **none is invented**. They are carried with their stories and are **not re-homed** (`unit-of-work.md` §6.2 · `unit-of-work-story-map.md` §1.4).

**U-9 runs them; it does not give them an owner.** The unit's job is execution, and a surface naming no component is still a surface a checkpoint runs against.

---

## 5. The verbatim-preservation obligation

**Moving where a checkpoint *runs* is not moving what it *proves*.** Every approved checkpoint's **definition**, **test name**, **`Proves` column** and **criterion↔checkpoint pairing** is preserved verbatim (Q5's answer · Q8's answer · `unit-of-work.md` §6.2, §6.3.9 row 7).

The register's §4.1 / §4.2 numbering is the numbering `stories.md` and `qa-checkpoints.md` already use. **U-9 uses the SRS's SR/INV numbering only** and does not propagate the design layer's divergent labels — see §13.

---

## 6. The black-box client contract

| Rule | Statement | Source |
|------|-----------|--------|
| A client | U-9 drives the browser **from outside the stack**, exactly as a user would | D-4 · `components.md` §4 · `unit-of-work.md` §6.3.9 row 4 |
| Not a container | D-P1-01 and D-P1-31 fix **three** containers — `web`, `api`, PostgreSQL. `e2e/` is not one of them | D-P1-01, D-P1-31 · `unit-of-work.md` §6.3.9 row 6 |
| Against the published `web` port | It runs from the host or from a test runner, against the published port | `component-dependency.md` §10 · `unit-of-work.md` §6.3.9 row 6 |
| **No `api/` internals** | The `e2e/` dependency matrix marks `api/` internals with ✗. The suite never imports an `api/` module | `component-dependency.md` §5, §11 constraint 8 · D-4 · `unit-of-work.md` §6.3.9 row 5 |
| **No PostgreSQL** | The `e2e/` matrix marks PostgreSQL with ✗. The only database client in the system is the `api` container | `component-dependency.md` §5, §11 constraint 4 |
| Its own app config | SRS §7.2 requires the UI tests to run in a **real browser**, in **their own folder**, listed as a part in `SUBMISSION.md`, with **config that starts the app they test** | NFR-15 · mentor Test rule 4 · SRS §7.2 |

**The suite reaches the stack only through the browser, and the browser reaches the stack through `web/`.** Nothing in `e2e/` short-circuits that path.

---

## 7. When U-9 runs

**After the units it exercises are ready; it requires the running stack.** It sits in **wave 4** of the approved build order — after U-7, which needs U-4 — and it needs U-1 … U-8 complete (Q5's answer · Q6's answer · D-UG-02 · `unit-of-work.md` §6.3.9 row 3 · `unit-of-work-dependency.md` §4.2–§4.4).

| Wave | Units |
|------|-------|
| 1 | U-1, U-2 |
| 2 | U-3 |
| 3 | U-4, U-5, U-6, U-8 |
| **4** | U-7 (needs U-4), **then U-9** |

**Source:** D-UG-02.

---

## 8. The endpoint-coverage position — Open Item 25

**`POST /api/auth/logout` has no Gate F story, no acceptance criterion and no QA checkpoint.** `qa-checkpoints.md` §5 records **sixteen of seventeen** endpoints covered; the seventeenth is this one.

**The endpoint was added to the SRS at Gate H on 2026-12-15** (Gate H item U-1, decision B). No logout checkpoint was created at Gate F, and `qa-checkpoints.md` §5 states that the endpoint's verification belongs to a later gate.

**U-9 creates no checkpoint to fill it.** Creating one would be a new Gate F artefact, and this stage writes references and design, never new rules. The gap is carried as **Open Item 25** (`unit-of-work-story-map.md` §5, §5.1 · `unit-of-work.md` §6.3.3, §6.3.9 · `aidlc-state.md` Open Item 25).

**The sixteen covered endpoints each have a good-input checkpoint and at least one bad-input checkpoint** (`qa-checkpoints.md` §5). Whether the Gate F endpoint-coverage tables in `stories.md` §10 and `qa-checkpoints.md` §5 are amended from sixteen to seventeen is **the user's call** — `application-design.md` §8.3 reports them as affected and left unmodified.

---

## 9. What the suite needs from U-8

**Stable `data-testid` attributes**, named `{component}-{element-role}`, on interactive elements — buttons, inputs, links and forms — with no dynamic or auto-generated ids and values stable across code changes, changed only when the element's purpose changes (`code-generation.md` Automation Friendly Code Rules · `unit-of-work.md` §3.8, §6.3.8 row 9).

**The six browser-level checkpoints depend on those attributes existing**, which is why the obligation is carried by the unit that owns the UI. U-8's `frontend-components.md` §7 states the four rules and gives a design naming table for the individual values; **U-9 consumes the attributes and fixes none of them.**

---

## 10. What the suite needs from the seed

A runnable dataset (`unit-of-work.md` §6.3.1 · D-P1-19, D-P1-20, D-P1-39, D-P1-07, D-P1-21 · SRS §2.4):

| The seed must hold | Trace |
|--------------------|-------|
| The **three** leave types | SR-11 · BR-11 · D-P1-06 |
| One HR officer, eight managers and the demo employees | D-P1-19, D-P1-20 |
| The fixed `manager_id` tree rooted at **exactly one** top manager | SR-17 · REL-1 · INV-5a · D-P1-39 |
| The opening balance rows at the fixed values — Annual 10, Sick 10, Casual 5 | SR-06 · D-P1-07, D-P1-21 |
| The `en` / `bn` template set | SRS §3.6 · D-P1-14 |

**By D-P1-39 the demo seed contains no leave request from the top manager**, so no request is ever awaiting a decider above them (QA-236 · `qa-checkpoints.md` §2.6).

**The seed's shapes are U-1's; its creation and application remain under the user's control.** U-9 requires the dataset to exist; it does not create it.

---

## 11. The regression suite — one command

| Aspect | The approved position | Source |
|--------|-----------------------|--------|
| **One command** | The regression suite is run by **one command**, before each push | NFR-16 · mentor Test rule 6 · `unit-of-work.md` §6.3.9 row 8 |
| **The checkpoints are the suite** | The QA checkpoints **are** the regression suite — every bug fixed gets a test that would have caught it | NFR-16 · `unit-of-work.md` §6.3.9 row 10 |
| **Every criterion has a test** | 261 checkpoints for 261 criteria | `qa-checkpoints.md` §7 |
| **Every rule has a test named after it** | §4.1 — all 20 | `qa-checkpoints.md` §7 |
| **Every invariant has a test** | §4.2 — all 11 | `qa-checkpoints.md` §7 |
| **The four incidents** | §3 — failing-then-passing evidence for each | `qa-checkpoints.md` §7 |
| **The command itself** | `make test` if a root Makefile has a test target, otherwise the stack's own command in each part's folder | NFR-18 · `qa-checkpoints.md` §7 |

---

## 12. The coverage floor and the per-endpoint test rule

| Rule | Statement | Source |
|------|-----------|--------|
| **Coverage floor** | **API 80%, web 65%** — mentor-mandated | NFR-17 · D-P1-23 · mentor Test rule 8 · `unit-of-work.md` §6.3.9 row 9 |
| **Per endpoint** | **One test with good input and one with bad input**, each checking **both the status code and the body** | NFR-15 · mentor Test rule 3 · SRS §2.7 |
| **On a refusal** | The suite asserts the **status code** and the **body**. The API's error payload is `{ code, message, field? }`, so a bad-input test checks the status **and** the reason code, and a 422 checks the `field` too | NFR-15 · mentor Test rule 3 · `component-methods.md` §1.1 · SRS §2.1 |

**This is why the error payload shape is fixed once, in `component-methods.md` §1.1** — the suite asserts against it on every refusal.

---

## 13. The numbering U-9 uses

**The SRS's SR/INV numbering only** — the numbering `stories.md` and `qa-checkpoints.md` §4.1/§4.2 already use, so the suite's traces agree with the Gate F artefacts without translation.

`unit-of-work.md` §7.2 reports that the design layer's §7/§8 tables and `component-methods.md`'s rule references diverge from the SRS's numbering, and that correcting them would be a separate, narrowly scoped correction to approved Gate H artefacts. **U-9 does not propagate the design layer's labels and does not correct them** — see §14.

---

## 14. What this model does not decide

| Not decided | Why |
|-------------|-----|
| **Coverage for `POST /api/auth/logout`** | **Open Item 25.** No story, criterion or checkpoint is created, and U-9 does not fill the gap — see §8 |
| **Whether the Gate F endpoint-coverage tables in `stories.md` §10 and `qa-checkpoints.md` §5 are amended from sixteen to seventeen** | `application-design.md` §8.3 reports them as affected and left unmodified — **the user's call** |
| **The published `web` port number** | A deployment value; no approved source fixes it. The obligation is recorded and no number is invented |
| **The test-runner choice for the unit tests** | `execution-plan.md` records it as a Construction-stage implementation detail. The `e2e/` suite itself is fixed as **Playwright** by D-P1-01 |
| The Playwright spec file layout | `unit-of-work.md` §5.3 records it as Construction's work |
| **The SR/INV numbering conflict** | `unit-of-work.md` §7.2 reports it and leaves it to the user. **U-9 uses the SRS's numbering only** — see §13 |
| The individual `data-testid` strings | The **rule** is fixed by `code-generation.md`; no approved source fixes the values. U-8's `frontend-components.md` §7.2 gives a design naming under that rule, and U-9 consumes it |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `business-logic-model.md` for U-9.**
