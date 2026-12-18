# Functional Design Plan — U-9 End-to-End

**Stage:** Construction — Functional Design
**Date:** 2026-12-15
**Status:** Executed — artefacts generated
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/functional-design.md`
**Authorized by:** the user's Construction authorization of 2026-12-15 — all nine units, one continuous execution.
**Unit slug:** `u-9-end-to-end` — a directory-placement choice only.

---

## 1. Unit context

| | |
|---|---|
| **Purpose** | The `e2e/` suite and the cross-unit regression runs |
| **Owns** | **No component.** `components.md` §4 records `e2e/` as **not a component** — it is the Playwright test suite, not a component of the running system |
| **Services** | *(none)* |
| **Transactions** | *(none)* |
| **Depends on** | **U-1 … U-8, running.** U-9 runs against the assembled stack, as a client |
| **Gate F baseline** | **0 stories · 0 acceptance criteria · 0 numbered checkpoints.** U-9 owns no component, so no story's AC-1 surface resolves to it — a consequence of the approved map, not a gap |
| **Unit boundary conditions** | 10 — `unit-of-work.md` §6.3.9 |
| **What it actually owns** | **Execution**, not coverage: the **253** API-level and the **6** browser-level checkpoints — **261** in total — against the assembled stack |
| **Carries** | **Open Item 25** — the logout coverage gap. No checkpoint is created for `POST /api/auth/logout`, so the suite covers **sixteen of seventeen** endpoints |

**Step 1 sources read.** `unit-of-work.md` §3.9, §4.2, §5.3, §5.4, §6.2, §6.3.9 · `unit-of-work-story-map.md` §1.2–§1.6, §2 U-9, §3, §4.1–§4.4, §5, §5.1, §6 · `srs.md` §2.1, §2.7, §3.7, §5, §7.2, §7.3 · `components.md` §4, §5, §6.1, §6.2 · `component-methods.md` §0, §1 · `component-dependency.md` §1 D-4, §2, §5, §6.1, §10, §11 constraints 8, 9 · `application-design.md` §7.8, §8.2, §8.3 · `qa-checkpoints.md` §5 · `unit-of-work-dependency.md` §4.2–§4.4.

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
| 1 | Business Logic Modeling | What does U-9 do? | It **executes** the approved checkpoints against the assembled stack, as a client. It owns no component, no repository and no service, and it **adds no coverage** — the 261 numbered rows and the 5 §6 rows are the approved set, and U-9 runs them rather than defining them | `unit-of-work.md` §3.9, §6.2, §6.3.9 · `unit-of-work-story-map.md` §1.5, §2 U-9 |
| 2 | Business Logic Modeling | Which checkpoints run here, and which do not? | **253** API-level and **6** browser-level run here — **261** in total. The **2** domain-rule checkpoints, **QA-090** and **QA-150**, do **not** run here: they run in **U-2** with no database and no network. The 261 + 5 = **266** checkpoint rows are unchanged; no checkpoint was added, removed or renumbered | Q5's answer · `unit-of-work.md` §6.2, §6.3.9 rows 1–2 · NFR-15 |
| 3 | Business Logic Modeling | What are the **6** browser-level checkpoints? | **QA-116** — `qa_e04_s4_comment_box_on_the_decision_step`, surface `*(web)*` — plus **QA-223 … QA-227**: `qa_e06_s8_empty_message_names_the_available_action`, `qa_e06_s9_page_readable_on_a_phone`, `qa_e06_s9_page_operable_with_keyboard_alone`, `qa_e06_s9_every_input_has_a_real_label`, `qa_e06_s9_no_filler_gradients_or_emoji_icons`. All six are the register's `*(web)*` rows and run after U-8 | `qa-checkpoints.md` QA-116, QA-223…QA-227 · `unit-of-work.md` §6.2 · `unit-of-work-story-map.md` §1.5 |
| 4 | Business Logic Modeling | What does the **253** break down into? | By the register's own surface column: an endpoint (backticked in the register) **226** · `*(seed)*` **12** · `*(no route)*` **8** · `*(storage)*` **2** · `*(repo)*` **2** · `*(model + API)*` **2** · `*(runtime)*` **1** — **253**. The story map calls these "API-level" because they are neither domain-rule nor browser-level; the register's own column is the more precise figure, given so that nothing is hidden behind a label | `unit-of-work.md` §6.2 |
| 5 | Business Rules | What do `*(repo)*` and `*(runtime)*` name, and who owns them? | `*(repo)*` names the **code repository** and `*(runtime)*` names the **logs of the running application** — QA-244 and QA-245 prove that no plain-text password is committed, and QA-246 proves the logs hold no passwords or tokens (NFR-09). **No approved component owns logging or the committed contents of the repository**, so no component is cited for them and none is invented. They are carried with their stories and are not re-homed | `unit-of-work.md` §6.2 · `unit-of-work-story-map.md` §1.4 |
| 6 | Business Rules | Does the suite preserve the approved definitions? | **Verbatim.** Every approved checkpoint's definition, test name, `Proves` column and criterion↔checkpoint pairing is preserved. Moving where a checkpoint *runs* is not moving what it *proves*. The register's §4.1/§4.2 numbering is the numbering `stories.md` and `qa-checkpoints.md` already use | Q5's answer, Q8's answer · `unit-of-work.md` §6.2, §6.3.9 row 7 |
| 7 | Business Rules | Is the suite one command? | **Yes.** The regression suite is run by **one command**, before each push, and the QA checkpoints **are** the regression suite — every bug fixed gets a test that would have caught it | NFR-16 · mentor Test rule 6 · `unit-of-work.md` §6.3.9 rows 8, 10 |
| 8 | Business Rules | What coverage does the suite have to reach? | **API 80%, web 65%** — mentor-mandated, and fixed by D-P1-23 | NFR-17 · D-P1-23 · `unit-of-work.md` §6.3.9 row 9 |
| 9 | Business Rules | What does each endpoint require in the way of tests? | **One API test with good input and one with bad input**, checking **both the status code and the body** | NFR-15 · mentor Test rule 3 · SRS §2.7 |
| 10 | Domain Model | What does U-9 run against? | The published `web` port, from the host or from a test runner. U-9 is **not a container** — D-P1-01 and D-P1-31 fix three containers, and `e2e/` is not one of them. It drives the browser from outside the stack, exactly as a user would | D-P1-01, D-P1-31 · `components.md` §4 · `component-dependency.md` §10 · `unit-of-work.md` §6.3.9 rows 4, 6 |
| 11 | Data Flow | May `e2e/` import from `api/`? | **No.** `component-dependency.md` constraint 8 requires that the `e2e/` suite not import from `api/` internals, and the `e2e/` dependency matrix marks `api/` internals with ✗. It is a **black-box client**: it drives the browser, and the browser drives the stack. It never touches the database and never imports an `api/` module | `component-dependency.md` §5, §11 constraint 8 · D-4 · `unit-of-work.md` §6.3.9 row 5 |
| 12 | Data Flow | Does `e2e/` touch PostgreSQL? | **No** — the `e2e/` matrix marks PostgreSQL with ✗. The only database client in the system is the `api` container | `component-dependency.md` §5, §11 constraint 4 |
| 13 | Integration Points | When does U-9 run? | **After** the units it exercises are ready; it requires the running stack. It sits in **wave 4** of the approved build order — after U-7, which needs U-4 — and it needs U-1 … U-8 complete | Q5's answer, Q6's answer · D-UG-02 · `unit-of-work.md` §6.3.9 row 3 · `unit-of-work-dependency.md` §4.2–§4.4 |
| 14 | Integration Points | Does the suite need its own app config? | **Yes.** SRS §7.2 requires the UI tests to run in a real browser, in **their own folder**, listed as a part in `SUBMISSION.md`, with **config that starts the app they test** | NFR-15 · mentor Test rule 4 · SRS §7.2 |
| 15 | Integration Points | Which port does it target, and is that fixed? | The published `web` port. **No approved source fixes the port number** — it is a deployment value. The design records the obligation and invents no number | `component-dependency.md` §10 · `unit-of-work.md` §6.3.9 row 6 |
| 16 | Error Handling | What does the suite do with a refusal? | It **asserts the status code and the body**, as NFR-15 requires. The API's error payload is `{ code, message, field? }`, so a bad-input test checks the code **and** the reason code, and a 422 checks the `field` too. This is why the error payload shape is fixed once, in `component-methods.md` §1.1 | NFR-15 · mentor Test rule 3 · `component-methods.md` §1.1 · SRS §2.1 |
| 17 | Business Scenarios | What happens with `POST /api/auth/logout`? | **Nothing — and that is the point.** The endpoint has **no Gate F story, no acceptance criterion and no QA checkpoint**. `qa-checkpoints.md` §5 records **sixteen of seventeen** endpoints covered; the seventeenth is this one. The gap is carried as **Open Item 25**, and **U-9 creates no checkpoint to fill it** | `unit-of-work-story-map.md` §5, §5.1 · `unit-of-work.md` §6.3.3, §6.3.9 · `aidlc-state.md` Open Item 25 |
| 18 | Business Scenarios | Does U-9 hold a story? | **No — and that is a consequence of the approved map, not a gap.** U-9 owns no component, so no story's AC-1 surface can resolve to it. All 58 stories are assigned to U-1 … U-8; U-9's share of the work is the regression suite, not a story | `unit-of-work-story-map.md` §1.6, §2 U-9, §3 · `unit-of-work.md` §3.9 |
| 19 | Business Scenarios | What does the suite need from U-8? | **Stable `data-testid` attributes** named `{component}-{element-role}`, on interactive elements — buttons, inputs, links and forms — with no dynamic or auto-generated ids and values stable across code changes. The browser-level checkpoints depend on those attributes existing, which is why the obligation is carried by U-8 | `code-generation.md` Automation Friendly Code Rules · `unit-of-work.md` §3.8, §6.3.8 row 9 |
| 20 | Business Scenarios | What does the suite need from the seed? | A runnable dataset: the three leave types; one HR officer, eight managers and the demo employees; the fixed `manager_id` tree rooted at one top manager; the opening balance rows at the fixed values; and the `en`/`bn` template set. **The seed's shapes are U-1's; its creation and application remain under the user's control.** By D-P1-39 the demo seed contains **no leave request from the top manager**, so no request is ever awaiting a decider above them | D-P1-19, D-P1-20, D-P1-39, D-P1-07, D-P1-21 · `unit-of-work.md` §6.3.1 · SRS §2.4 |
| 21 | Frontend Components | Does this unit have UI? | **No.** U-9 owns no component at all — `e2e/` is a test suite, not a component of the running system. No `frontend-components.md` is produced. The suite **drives** U-8's UI; it does not define any | `components.md` §4 · `unit-of-work.md` §3.9, §4.2 |

---

## 4. Artefacts produced

| File | What it holds |
|------|---------------|
| `business-logic-model.md` | The suite's execution model — which checkpoints run here and which do not; the 253/6/2 split; the black-box client contract; the one-command regression rule; and the seed the suite requires |
| `business-rules.md` | The 10 unit boundary conditions of §6.3.9 as executable checks, plus the verbatim-preservation obligation and the logout coverage gap stated in full and not filled |
| `domain-entities.md` | The suite's own value types — the checkpoint row shape it reads, the surface kinds, the browser and API test shapes, and the assertion contract on the error payload |

---

## 5. What this plan does not decide

| Not decided | Why |
|-------------|-----|
| **Coverage for `POST /api/auth/logout`** | **Open Item 25.** No story, criterion or checkpoint is created, and U-9 does not fill the gap |
| **Whether the Gate F endpoint-coverage tables in `stories.md` §10 and `qa-checkpoints.md` §5 are amended from sixteen to seventeen** | `application-design.md` §8.3 reports them as affected and left unmodified — **the user's call** |
| **The published `web` port number** | A deployment value; no approved source fixes it |
| **The test-runner choice for the unit tests** | `execution-plan.md` records it as a Construction-stage implementation detail. The `e2e/` suite itself is fixed as **Playwright** by D-P1-01 |
| The Playwright spec file layout | `unit-of-work.md` §5.3 records it as Construction's work |
| **The SR/INV numbering conflict** | `unit-of-work.md` §7.2 reports that the design layer's §7/§8 tables diverge from the SRS's numbering, and that correcting them would be a separate, narrowly scoped correction to approved Gate H artefacts. **U-9 uses the SRS's numbering only** — the numbering `stories.md` and `qa-checkpoints.md` already use — and does not propagate the design layer's labels |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |
