# Domain Entities — U-9 End-to-End

**Stage:** Construction — Functional Design
**Unit:** U-9 End-to-End
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-9-end-to-end-functional-design-plan.md`

> Every type below is **read from `qa-checkpoints.md` §1, §2, §4, §5, §6, §7, from `unit-of-work.md` §6.2, §6.3.9, or from `component-methods.md` §1.1**. Nothing is added. Where an approved source is silent, the silence is recorded rather than filled.
>
> **These are the suite's own types — the shapes it reads and asserts against. U-9 owns no domain entity, because it owns no component.**

---

## 1. `CheckpointRow` — what the register holds

The shape of one row in `qa-checkpoints.md` §2, as the suite reads it.

```
{
  id: string,              // QA-001 … QA-261, plus QA-192a … QA-192e
  criterion: string,       // "<story> AC-<n>"
  testName: string,        // qa_<story>_<slug>
  proves: string[],        // SR-.. · INV-.. · FR-.. · NFR-.. · BR-.. · UX-.. · A-.. · D-P1-.. · REL-..
  surface: SurfaceKind
}
```

| Field | Rule | Source |
|-------|------|--------|
| `id` | The checkpoint's identifier. **261 numbered rows + QA-192a … QA-192e = 266 rows**, unchanged | `qa-checkpoints.md` §2, §6 · `unit-of-work.md` §6.2 |
| `criterion` | The story and acceptance criterion the checkpoint closes. **One checkpoint per criterion** — 261 for 261 | `qa-checkpoints.md` §1 |
| `testName` | **The rule it proves**, so the checker can find the test from the rule id and the rule from the test. Format `qa_<story>_<slug>` | `qa-checkpoints.md` §1 |
| `proves` | The register's `Proves` column, verbatim | `qa-checkpoints.md` §2 |
| `surface` | The register's `Endpoint` column — see §2 | `qa-checkpoints.md` §2 · `unit-of-work.md` §6.2 |

**The naming rule is the mentor's:** *"Every acceptance criterion and edge case has at least one test, named after it."* A criterion with no checkpoint is a defect; a checkpoint with no criterion is an orphan (`qa-checkpoints.md` §1 · mentor Test rule 1).

**Every field of every row is preserved verbatim.** Moving where a checkpoint *runs* is not moving what it *proves* (Q5's answer · Q8's answer · `unit-of-work.md` §6.3.9 row 7).

---

## 2. `SurfaceKind` — where a checkpoint runs

The values the register's surface column takes, with their counts.

| Value | Rows | What it names | Runs in |
|-------|------|---------------|---------|
| an endpoint (backticked) | 226 | One of the sixteen covered endpoints | **U-9** |
| `*(seed)*` | 12 | The seeded dataset | **U-9** |
| `*(no route)*` | 8 | A route the system must **not** have | **U-9** |
| `*(storage)*` | 2 | What is stored | **U-9** |
| `*(repo)*` | 2 | The **code repository** | **U-9** |
| `*(model + API)*` | 2 | The model **and** the API together | **U-9** |
| `*(runtime)*` | 1 | The **logs of the running application** | **U-9** |
| `*(model)*` | 2 | QA-090, QA-150 | **U-2 — not here** |
| `*(web)*` | 6 | The browser — QA-116, QA-223 … QA-227 | **U-9** |

**Source:** `unit-of-work.md` §6.2 · `qa-checkpoints.md` §2.

**253 + 6 = 261 run in U-9. 2 run in U-2.** The 266 total rows are unchanged.

### 2.1 The surfaces the register abbreviates

| Value | The rows it covers |
|-------|--------------------|
| `*(seed)*` | QA-019, QA-026, QA-027, QA-232, QA-233, QA-234, QA-235, QA-236, QA-241, QA-243, QA-247, QA-249 |
| `*(no route)*` | QA-004, QA-196, QA-237, QA-238, QA-239, QA-240, QA-248, QA-250 |
| `*(storage)*` | QA-177, QA-242 |
| `*(repo)*` | QA-244, QA-245 |
| `*(model + API)*` | QA-171, QA-230 |
| `*(runtime)*` | QA-246 |
| `*(model)*` | QA-090, QA-150 — **U-2** |
| `*(web)*` | QA-116, QA-223, QA-224, QA-225, QA-226, QA-227 |

### 2.2 Two surfaces name things no component owns

`*(repo)*` names the **code repository** and `*(runtime)*` names the **logs of the running application**. **No approved component owns logging, and none owns the committed contents of the repository**, so no component is cited for QA-244, QA-245 or QA-246, and **none is invented**. They are carried with their stories and are **not re-homed** (`unit-of-work.md` §6.2 · `unit-of-work-story-map.md` §1.4).

---

## 3. `ApiTestCase` — the API-level test shape

What one of the 253 API-level tests asserts.

```
{
  checkpoint: string,       // QA-nnn
  method: 'GET' | 'POST',
  path: string,             // e.g. '/api/leave-requests/:id'
  input: 'good' | 'bad',
  expectStatus: number,
  expectBody: unknown       // the parsed body the test asserts against
}
```

| Field | Rule | Source |
|-------|------|--------|
| `checkpoint` | The register row the test closes | `qa-checkpoints.md` §2 |
| `method` | The endpoint's method. **Every mutating endpoint on the approved surface is a `POST`**; there is no `PUT`, `PATCH` or `DELETE` | `component-methods.md` §17 · SRS §2.1–§2.5 |
| `path` | The endpoint. **Sixteen of the seventeen** are covered — see §5 | `qa-checkpoints.md` §5 |
| `input` | **One good-input test and at least one bad-input test per covered endpoint** | NFR-15 · mentor Test rule 3 · SRS §2.7 |
| `expectStatus` | The test checks the **status code** | NFR-15 · mentor Test rule 3 |
| `expectBody` | The test checks the **body** — not the status alone | NFR-15 · mentor Test rule 3 |

**Checking both the status and the body is the mentor's rule, and it is why the error payload shape is fixed once** — see §6.

---

## 4. `BrowserTestCase` — the browser-level test shape

What one of the 6 browser-level tests asserts.

```
{
  checkpoint: string,       // QA-116, QA-223 … QA-227
  testName: string,         // qa_<story>_<slug>, verbatim
  viewport: 'phone' | 'desktop' | 'any',
  interaction: 'keyboard' | 'pointer' | 'read'
}
```

| Checkpoint | Test name | What it drives | Source |
|------------|-----------|----------------|--------|
| QA-116 | `qa_e04_s4_comment_box_on_the_decision_step` | The manager's decision step carries the comment box | E-04-S4 AC-2 · UX-03 · FR-02 |
| QA-223 | `qa_e06_s8_empty_message_names_the_available_action` | The empty list names the available action | E-06-S8 AC-4 · UX-04 |
| QA-224 | `qa_e06_s9_page_readable_on_a_phone` | Any page on a phone-sized screen is readable without horizontal scrolling | E-06-S9 AC-1 · UX-04 |
| QA-225 | `qa_e06_s9_page_operable_with_keyboard_alone` | Every control is reachable and operable with the keyboard alone | E-06-S9 AC-2 · UX-04 |
| QA-226 | `qa_e06_s9_every_input_has_a_real_label` | Every input has a real label; no placeholder does the label's job | E-06-S9 AC-3 · UX-04 |
| QA-227 | `qa_e06_s9_no_filler_gradients_or_emoji_icons` | One consistent style — no filler text, no random gradients, no emoji as icons | E-06-S9 AC-4 · UX-04 |

**All six run in a real browser** (SRS §7.2 · NFR-15 · mentor Test rule 4) and **all six depend on U-8's `data-testid` attributes** — see §7.

**These six are the whole `*(web)*` set in the register.**

---

## 5. `EndpointCoverage` — sixteen of seventeen

The register's own coverage table (`qa-checkpoints.md` §5).

| # | Endpoint | Good-input | Bad-input |
|---|----------|-----------|-----------|
| 1 | `POST /api/auth/login` | QA-188 | QA-189 (401), QA-190 (422), QA-192a (inactive → 401), QA-261 (inactive login 401, no token) |
| 2 | `GET /api/leave-types` | QA-002 | QA-003 (401) |
| 3 | `GET /api/leave-requests` | QA-063 | QA-064 (401) |
| 4 | `POST /api/leave-requests` | QA-040 (201) | QA-041 (401), QA-042 (422), QA-047 (409), QA-051 (409) |
| 5 | `GET /api/leave-requests/:id` | QA-067 | QA-068 (404) |
| 6 | `POST /api/leave-requests/preview` | QA-032 | QA-035 (401), QA-036 (422) |
| 7 | `POST /api/leave-requests/:id/cancel` | QA-083 | QA-085 (401), QA-086 (404), QA-087 (409) |
| 8 | `GET /api/balances` | QA-007 | QA-008 (401) |
| 9 | `GET /api/leave-requests/:id/letter` | QA-156 | QA-157 (404), QA-158 (401), QA-180 (404), QA-181 (404), QA-210 (404) |
| 10 | `GET /api/manager/leave-requests` | QA-104 | QA-105 (401), QA-106 (403) |
| 11 | `GET /api/manager/leave-requests/:id` | QA-109 | QA-110 (404) |
| 12 | `POST /api/manager/leave-requests/:id/approve` | QA-115 | QA-119 (401), QA-120 (403), QA-121 (404), QA-122 (409), QA-134 (409), QA-138 (409), QA-142 (refused), QA-147 (409) |
| 13 | `POST /api/manager/leave-requests/:id/reject` | QA-123 | QA-124 (422), QA-127 (401), QA-128 (404), QA-129 (409), QA-148 (409) |
| 14 | `GET /api/hr/leave-requests` | QA-205 | QA-208 (403 — no write route for the role) |
| 15 | `GET /api/hr/leave-requests/:id` | QA-207 | QA-208 (403), QA-210 (404 — the letter) |
| 16 | `GET /api/hr/balances` | QA-206 | QA-208 (403) |

### 5.1 The seventeenth endpoint — Open Item 25

| Fact | Source |
|------|--------|
| `POST /api/auth/logout` was added to the SRS at **Gate H on 2026-12-15** (Gate H item U-1, decision B) | `qa-checkpoints.md` §5 |
| It has **no Gate F story, no acceptance criterion and no QA checkpoint** | `qa-checkpoints.md` §5 |
| Its verification belongs to a later gate | `qa-checkpoints.md` §5 |
| The gap is carried as **Open Item 25** | `aidlc-state.md` · `unit-of-work-story-map.md` §5, §5.1 |
| **U-9 creates no checkpoint to fill it** | `unit-of-work.md` §6.3.3, §6.3.9 |

---

## 6. `ErrorPayload` — what a refusal test asserts against

```
{ code: string, message: string, field?: string }
```

| Field | Rule | Source |
|-------|------|--------|
| `code` | The API's reason code — **never a status code** | `component-methods.md` §1.1 · C-15 |
| `message` | Plain words | `component-methods.md` §1.1 · NFR-07 |
| `field` | **Optional** — names the offending input where there is one | `component-methods.md` §1.1 · NFR-07 |

**A refusal test asserts the status code and the body** (NFR-15 · mentor Test rule 3). So:

| The test | Asserts |
|----------|---------|
| A bad-input test | the status **and** the `code` |
| A 422 test | the status, the `code`, **and** the `field` |

**The suite does not map a `code` to a status code.** That mapping is the API's, done once in C-15 (`component-methods.md` §1.2, §16).

**The 409 is shared by several distinct reasons**, and the reason code distinguishes them in the payload — already decided, self-approval, cancel after a decision, overlap, insufficient balance (`component-methods.md` §1.2). **This is precisely why a refusal test must assert the body and not the status alone.**

---

## 7. `TestId` — what the suite consumes from U-8

```
data-testid = "{component}-{element-role}"
```

| # | Rule | Source |
|---|------|--------|
| 1 | `data-testid` on **interactive elements** — buttons, inputs, links, forms | `code-generation.md` Automation Friendly Code Rules |
| 2 | Naming **`{component}-{element-role}`** | same |
| 3 | **No dynamic or auto-generated ids** that change between renders | same |
| 4 | **Values stable across code changes** — changed only when the element's purpose changes | same |

**The obligation is carried by the unit that owns the UI** (`unit-of-work.md` §3.8, §6.3.8 row 9). U-8's `frontend-components.md` §7.2 gives a design naming table for the individual values; **U-9 consumes the attributes and fixes none of them.**

**The six browser-level checkpoints that depend on them:** QA-116, QA-223, QA-224, QA-225, QA-226, QA-227.

---

## 8. The suite's configuration values

| Value | Rule | Source |
|-------|------|--------|
| The browser | **Playwright** — the `e2e/` suite is fixed as Playwright | D-P1-01 |
| The target | The **published `web` port**. **No approved source fixes the port number** — see §10 | `component-dependency.md` §10 · `unit-of-work.md` §6.3.9 row 6 |
| The app config | Config that **starts the app the suite tests** | NFR-15 · mentor Test rule 4 · SRS §7.2 |
| The folder | The UI tests run in **their own folder** | SRS §7.2 |
| The submission entry | Listed as a part in `SUBMISSION.md` | SRS §7.2 |
| The regression command | **One command**, before each push. `make test` if a root Makefile has a test target, otherwise the stack's own command in each part's folder | NFR-16 · NFR-18 · `qa-checkpoints.md` §7 |

---

## 9. The types this unit consumes and declares none of

**U-9 declares no domain entity, no service, no repository and no transaction.** It owns no component, so there is nothing for it to own a type for.

**The API's response shapes the suite asserts against are the API's, consumed unchanged** — `PagedResult<T>`, `LeaveRequestSummary`, `LeaveRequestDetail`, `TeamRequestSummary`, `TeamRequestDetail`, `LeaveBalanceView`, `LeaveType`, `LeaveRequestPreview`, `SignInResult`, `LetterPdf` — the same shapes U-8's `domain-entities.md` §6 lists. **The suite declares no shape of its own for them.**

**The one thing the suite does declare is what it asserts**: the status code and the body, on a good input and on a bad input, per covered endpoint (§3, §6).

---

## 10. What this document does not decide

| Not decided | Why |
|-------------|-----|
| **Coverage for `POST /api/auth/logout`** | **Open Item 25.** No story, criterion or checkpoint is created, and U-9 does not fill the gap — see §5.1 |
| **Whether the Gate F endpoint-coverage tables in `stories.md` §10 and `qa-checkpoints.md` §5 are amended from sixteen to seventeen** | `application-design.md` §8.3 reports them as affected and left unmodified — **the user's call** |
| **The published `web` port number** | A deployment value; no approved source fixes it |
| **The test-runner choice for the unit tests** | `execution-plan.md` records it as a Construction-stage implementation detail. The `e2e/` suite itself is fixed as **Playwright** by D-P1-01 |
| The Playwright spec file layout | `unit-of-work.md` §5.3 records it as Construction's work |
| **The SR/INV numbering conflict** | `unit-of-work.md` §7.2 reports it and leaves it to the user. **U-9 uses the SRS's numbering only** |
| The individual `data-testid` strings | The **rule** is fixed by `code-generation.md`; no approved source fixes the values |
| The seed's creation and application | The seed's **shapes** are U-1's; its creation and application remain under the user's control |
| Any requirement, rule, invariant, entity, field, endpoint, story, criterion or checkpoint | This stage writes references and design, never new rules |

---

**End of `domain-entities.md` for U-9.**
