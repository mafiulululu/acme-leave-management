# Business Rules — U-9 End-to-End

**Stage:** Construction — Functional Design
**Unit:** U-9 End-to-End
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-9-end-to-end-functional-design-plan.md`

> Every rule below is **read from an approved artefact**. Nothing here creates a requirement, an invariant, a field, a story or a checkpoint. The unit boundary conditions are `unit-of-work.md` §6.3.9, carried verbatim as executable checks.

---

## 1. The unit boundary conditions — as executable checks

`unit-of-work.md` §6.3.9 states ten. Each is restated here as a check that can be verified, with its trace.

| # | Boundary condition (approved) | The executable check | Traces to |
|---|-------------------------------|----------------------|-----------|
| 1 | U-9 executes the **253** remaining checkpoints and the **6** browser-level checkpoints — **261** in total — against the assembled stack | The suite runs 253 API-level and 6 browser-level tests; the register's 261 numbered rows and 266 total rows are unchanged, and no row is added, removed or renumbered | Q5's answer · `unit-of-work.md` §6.2, §6.3.9 row 1 |
| 2 | The **2** domain-rule checkpoints, QA-090 and QA-150, do **not** run here; they run in U-2 with no database and no network | No test under `e2e/` proves `qa_e03_s8_exactly_four_statuses` or `qa_e04_s10_decider_never_equals_owner`; both run in U-2 with no database and no network | Q5's answer · NFR-15 · `unit-of-work.md` §6.3.9 row 2 |
| 3 | U-9 runs **after** the units it exercises are ready; it requires the running stack | The suite is in **wave 4**, after U-7, and cannot start before U-1 … U-8 are complete | Q5's answer · Q6's answer · D-UG-02 · `unit-of-work.md` §6.3.9 row 3 |
| 4 | U-9 is a **client** — it drives the browser from outside the stack, exactly as a user would | Every interaction the suite performs goes through the browser; nothing in `e2e/` calls the API directly | D-4 · `components.md` §4 · `unit-of-work.md` §6.3.9 row 4 |
| 5 | U-9 **must not** import from `api/` internals | No file under `e2e/` imports an `api/` module; the `e2e/` dependency matrix marks `api/` internals with ✗ | `component-dependency.md` §5, §11 constraint 8 · `unit-of-work.md` §6.3.9 row 5 |
| 6 | U-9 is **not a container** — it runs against the published `web` port, from the host or a test runner | `e2e/` appears in no compose file as a service; D-P1-01 and D-P1-31 fix three containers and `e2e/` is not one of them | D-P1-01, D-P1-31 · `component-dependency.md` §10 · `unit-of-work.md` §6.3.9 row 6 |
| 7 | Every approved checkpoint's definition, test name, `Proves` column and criterion↔checkpoint pairing is preserved **verbatim** | Each test's name is the register's `qa_<story>_<slug>` exactly; each test's `Proves` set is the register's column exactly; each criterion maps to the checkpoint the register pairs it with | Q5's answer · Q8's answer · `unit-of-work.md` §6.3.9 row 7 |
| 8 | The regression suite is run by **one command**, before each push | One command runs every test in the suite, and it is run before each push | NFR-16 · mentor Test rule 6 · `unit-of-work.md` §6.3.9 row 8 |
| 9 | Coverage reaches **API 80%, web 65%** | The measured coverage meets or exceeds 80% on `api/` and 65% on `web/` | NFR-17 · D-P1-23 · mentor Test rule 8 · `unit-of-work.md` §6.3.9 row 9 |
| 10 | The QA checkpoints are the regression suite — every bug fixed gets a test that would have caught it | A bug found at Construction is added to the register as a new checkpoint **before** the fix is closed | NFR-16 · `qa-checkpoints.md` §7 · `unit-of-work.md` §6.3.9 row 10 |

---

## 2. The execution-not-coverage rule

| Rule | Statement | Trace |
|------|-----------|-------|
| U-9 defines no coverage | The approved checkpoint set is Gate F's — 261 numbered rows plus QA-192a … QA-192e. U-9 runs them; it does not decide what they are | `unit-of-work.md` §3.9, §6.2, §6.3.9 · `unit-of-work-story-map.md` §1.5 |
| No row is added | The 266 rows are unchanged | `unit-of-work.md` §6.2 |
| No row is removed | Same | `unit-of-work.md` §6.2 |
| No row is renumbered | Same | `unit-of-work.md` §6.2 |
| **No logout checkpoint is created** | Creating one would be a new Gate F artefact — see §7 | `qa-checkpoints.md` §5 · `aidlc-state.md` Open Item 25 |
| Each unit's own unit tests are additional | U-9's 261 are not a substitute for a unit's own tests | Q5's answer · `unit-of-work.md` §6.2 |

---

## 3. The verbatim-preservation rules

**Moving where a checkpoint *runs* is not moving what it *proves*.**

| Preserved | Statement |
|-----------|-----------|
| The **definition** | The checkpoint's row in `qa-checkpoints.md` §2 is unchanged |
| The **test name** | The `qa_<story>_<slug>` string is used exactly as the register writes it — the naming rule is *"a checkpoint's test name is the rule it proves"* |
| The **`Proves` column** | The rule, invariant, requirement and decision ids are unchanged |
| The **criterion↔checkpoint pairing** | Each checkpoint stays paired with the acceptance criterion the register pairs it with |
| The **numbering** | §4.1 / §4.2 numbering is the numbering `stories.md` and `qa-checkpoints.md` already use |

**Source:** Q5's answer · Q8's answer · `unit-of-work.md` §6.2, §6.3.9 row 7 · `qa-checkpoints.md` §1, §4.

---

## 4. The surface rules

| Surface | Rows | What it names | Runs in |
|---------|------|---------------|---------|
| An endpoint | 226 | One of the sixteen covered endpoints | U-9 |
| `*(seed)*` | 12 | The seeded dataset | U-9 |
| `*(no route)*` | 8 | A route the system must **not** have | U-9 |
| `*(storage)*` | 2 | What is stored — QA-177 no stored PDF copy, QA-242 password stored as a hash | U-9 |
| `*(repo)*` | 2 | The **code repository** — QA-244, QA-245 | U-9 |
| `*(model + API)*` | 2 | The model **and** the API together — QA-171, QA-230, both the Bangla name round trip | U-9 |
| `*(runtime)*` | 1 | The **logs of the running application** — QA-246 | U-9 |
| `*(model)*` | 2 | QA-090, QA-150 — **U-2, not here** | U-2 |
| `*(web)*` | 6 | The browser — QA-116, QA-223 … QA-227 | U-9 |

**Source:** `unit-of-work.md` §6.2 · `qa-checkpoints.md` §2.

### 4.1 The two surfaces no component owns

**`*(repo)*` and `*(runtime)*` name things no approved component owns.** No component owns logging, and none owns the committed contents of the repository.

**So no component is cited for QA-244, QA-245 or QA-246, and none is invented.** They are carried with their stories and are **not re-homed** (`unit-of-work.md` §6.2 · `unit-of-work-story-map.md` §1.4).

**U-9 runs them without giving them an owner.** A surface naming no component is still a surface a checkpoint runs against.

---

## 5. The client rules

| Rule | Statement | Trace |
|------|-----------|--------|
| Black box | The suite is a client of the running stack, never a participant in it | D-4 · `components.md` §4 |
| Browser only | It drives the browser; the browser drives the stack | `unit-of-work.md` §6.3.9 row 4 |
| No `api/` internals | The `e2e/` matrix marks `api/` internals with ✗ | `component-dependency.md` §5, §11 constraint 8 |
| No PostgreSQL | The `e2e/` matrix marks PostgreSQL with ✗; the only database client is the `api` container | `component-dependency.md` §5, §11 constraint 4 |
| Not a container | Three containers — `web`, `api`, PostgreSQL | D-P1-01, D-P1-31 |
| The published `web` port | It runs against the published port, from the host or a test runner | `component-dependency.md` §10 |
| Its own app config | A real browser, its own folder, a part in `SUBMISSION.md`, and config that starts the app it tests | NFR-15 · mentor Test rule 4 · SRS §7.2 |
| Playwright | The `e2e/` suite is fixed as Playwright | D-P1-01 |

---

## 6. The assertion rules

| Rule | Statement | Trace |
|------|-----------|--------|
| Status **and** body | Every refusal test asserts the status code **and** the body | NFR-15 · mentor Test rule 3 |
| Good **and** bad | Every covered endpoint has one good-input test and at least one bad-input test | NFR-15 · mentor Test rule 3 · SRS §2.7 |
| The payload shape | The API's error payload is `{ code, message, field? }` — the suite asserts against it | `component-methods.md` §1.1 · SRS §2.1 |
| The reason code | A bad-input test checks the status **and** the `code` | NFR-15 · `component-methods.md` §1.1 |
| The field | A 422 test checks the `field` too | NFR-15 · UX-02 · `component-methods.md` §1.1 |
| The suite does not map a `code` to a status | That mapping is the API's, done once in C-15 | `component-methods.md` §1.2, §16 |

---

## 7. The logout coverage gap — Open Item 25

**`POST /api/auth/logout` has no Gate F story, no acceptance criterion and no QA checkpoint.**

| Fact | Source |
|------|--------|
| The endpoint was added to the SRS at Gate H on 2026-12-15 (Gate H item U-1, decision B) | `qa-checkpoints.md` §5 |
| `qa-checkpoints.md` §5 records **sixteen of seventeen** endpoints covered | `qa-checkpoints.md` §5 |
| No logout checkpoint was created at Gate F, and none is created there | `qa-checkpoints.md` §5 |
| The endpoint's verification belongs to a later gate | `qa-checkpoints.md` §5 |
| The gap is carried as **Open Item 25** | `aidlc-state.md` Open Item 25 · `unit-of-work-story-map.md` §5, §5.1 |
| The gap is stated in U-3 and U-9 and **not filled** | `unit-of-work.md` §6.3.3, §6.3.9 |

**U-9 creates no checkpoint to fill it.** Creating one would be a new Gate F artefact, and this stage writes references and design, never new rules.

**The sixteen covered endpoints are unaffected.** Each keeps its good-input checkpoint and at least one bad-input checkpoint.

---

## 8. The dependency rules

### 8.1 The e2e matrix

`component-dependency.md` §5 marks the `e2e/` suite's dependencies. U-9 is a client of the running stack and depends on nothing inside it.

| | `web` | `api` internals | PostgreSQL |
|---|---|---|---|
| **`e2e/`** | → the published port | ✗ | ✗ |

### 8.2 The container rules

| Rule | Statement | Trace |
|------|-----------|--------|
| Over HTTP only | `e2e/` → the published `web` port | `component-dependency.md` §10 · `unit-of-work.md` §6.3.9 row 6 |
| No `api/` internals | No import from `api/` | `component-dependency.md` §11 constraint 8 |
| No PostgreSQL | No database client | `component-dependency.md` §11 constraint 4 |
| No fourth container | `web`, `api`, PostgreSQL — three | D-P1-01, D-P1-31 |

### 8.3 The build-order rule

U-9 is in **wave 4**, after U-7, and needs U-1 … U-8 complete (D-UG-02 · `unit-of-work.md` §6.3.9 row 3 · `unit-of-work-dependency.md` §4.2–§4.4).

---

## 9. The seed the suite requires

| The seed must hold | Trace |
|--------------------|-------|
| The **three** leave types | SR-11 · BR-11 · D-P1-06 |
| One HR officer, eight managers and the demo employees | D-P1-19, D-P1-20 |
| The fixed `manager_id` tree rooted at **exactly one** top manager | SR-17 · REL-1 · INV-5a · D-P1-39 |
| The opening balance rows at the fixed values — Annual 10, Sick 10, Casual 5 | SR-06 · D-P1-07, D-P1-21 |
| The `en` / `bn` template set | SRS §3.6 · D-P1-14 |
| **No leave request from the top manager** | D-P1-39 · QA-236 |

**The seed's shapes are U-1's; its creation and application remain under the user's control.** U-9 requires the dataset to exist; it does not create it.

---

## 10. The `data-testid` dependency on U-8

**`code-generation.md`'s Automation Friendly Code Rules fix four things**, and U-9's browser-level checkpoints depend on all four.

| # | Rule |
|---|------|
| 1 | `data-testid` on **interactive elements** — buttons, inputs, links, forms |
| 2 | Naming **`{component}-{element-role}`** |
| 3 | **No dynamic or auto-generated ids** that change between renders |
| 4 | **Values stable across code changes** — changed only when the element's purpose changes |

**The obligation is carried by the unit that owns the UI** (`unit-of-work.md` §3.8, §6.3.8 row 9). U-8's `frontend-components.md` §7 states the four rules and gives a design naming table; **U-9 consumes the attributes and fixes none of them.**

**The six browser-level checkpoints that depend on them:** QA-116, QA-223, QA-224, QA-225, QA-226, QA-227.

---

## 11. The numbering rule

**U-9 uses the SRS's SR/INV numbering only** — the numbering `stories.md` and `qa-checkpoints.md` §4.1/§4.2 already use — so the suite's traces agree with the Gate F artefacts without translation.

`unit-of-work.md` §7.2 reports that the design layer's §7/§8 tables and `component-methods.md`'s rule references diverge from the SRS's numbering. **U-9 does not propagate the design layer's labels and does not correct them.**

---

## 12. What this document does not decide

| Not decided | Why |
|-------------|-----|
| **Coverage for `POST /api/auth/logout`** | **Open Item 25.** No story, criterion or checkpoint is created, and U-9 does not fill the gap — see §7 |
| **Whether the Gate F endpoint-coverage tables in `stories.md` §10 and `qa-checkpoints.md` §5 are amended from sixteen to seventeen** | `application-design.md` §8.3 reports them as affected and left unmodified — **the user's call** |
| **The published `web` port number** | A deployment value; no approved source fixes it |
| **The test-runner choice for the unit tests** | `execution-plan.md` records it as a Construction-stage implementation detail. The `e2e/` suite itself is fixed as **Playwright** by D-P1-01 |
| The Playwright spec file layout | `unit-of-work.md` §5.3 records it as Construction's work |
| **The SR/INV numbering conflict** | `unit-of-work.md` §7.2 reports it and leaves it to the user. **U-9 uses the SRS's numbering only** — see §11 |
| The individual `data-testid` strings | The **rule** is fixed by `code-generation.md`; no approved source fixes the values |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `business-rules.md` for U-9.**
