# Requirement Analysis — Acme Blooms CRM

**Project:** Acme Blooms CRM (Week 2 project)
**Folder:** `project-2-acme-blooms-crm/`
**Branch:** `feature/week-2-crm`
**Date:** 18 December 2026

This is the one pass of analysis. It reads the question paper's eight
requirements and records what each one actually demands, where the ambiguity
was, and what was decided. The requirements themselves are in
[`01-brd.md`](./01-brd.md); the resulting behaviour is in
[`02-prd.md`](./02-prd.md); the technical shape is in
[`04-srs.md`](./04-srs.md).

---

## 1. Method

Each requirement was read for four things: what must be **stored**, what must be
**computed**, what must be **refused**, and what must be **shown**. Where the
wording left room, the decision is recorded below with its reason. Nothing was
deferred; every decision here is implemented and tested.

## 2. Requirement-by-requirement analysis

### FR-01 — Record a lead

**Wording:** record a lead with customer name, phone number, source (Phone /
Facebook / Website), note, expected amount in BDT, assigned salesperson and
creation date.

| Question | Decision | Reason |
| --- | --- | --- |
| Who supplies the creation date? | The system, at insert time. | A date the user types is a date the user can get wrong, and "when did this enquiry arrive" is a fact, not an opinion. |
| What is the initial status? | Always `NEW`. | The pipeline has no entry point other than New, and letting a request choose a status would create a lead with no history explaining how it got there. |
| Is the note required? | No. It defaults to empty. | An enquiry taken on the phone may genuinely have no note yet. |
| Must the amount be whole taka? | Yes — an integer, greater than zero, at most 99,999,999. | There are no poisha in this business; a decimal would only invite rounding questions. A fractional value is refused rather than rounded, because silently turning ৳50,000.60 into ৳50,000 would misreport what the customer was quoted. |
| Who may set the assignee? | The owner may name anyone. A salesperson may only name themselves, and naming anyone else is refused with 403. | "A salesperson can only create leads for themselves" is the rule; refusing is clearer than silently ignoring what they asked for. |
| What if a salesperson omits the assignee? | It defaults to themselves. | The only legal value, and it makes the common case a shorter request. |

### FR-02 — Duplicate phone prevention

**Wording:** prevent duplicate phone numbers; normalise before comparison;
validate at the application level **and** at the database level; show a clear
validation error.

| Question | Decision | Reason |
| --- | --- | --- |
| What counts as the same number? | Anything that normalises to the same canonical 11-digit Bangladeshi mobile number. | The question paper says "normalise before comparison", which only means something if the canonical form is defined. See the table in section 3. |
| Which canonical form? | The local 11-digit form beginning `01`, matching `/^01[3-9]\d{8}$/`. | It is the form a Bangladeshi shop writes down, and it is unambiguous — no country code, no separators. |
| Do we store what the user typed? | Yes — `phone` keeps the typed form, `normalized_phone` keeps the canonical form. | The screen should show what the user entered; the duplicate check needs the canonical one. Storing only the canonical form would lose the user's formatting, and storing only the typed form would make the unique index useless. |
| Application check and database check — are both needed? | Both, deliberately. | The application check produces the good error message, naming the lead that already holds the number. The unique index is the backstop for two requests that pass the check at the same moment and race to insert. |
| What does the error say? | *"A lead with this phone number already exists (Rina Islam)."* with `code: DUPLICATE_PHONE` and `field: phone`. | The user needs to know *which* lead, and the UI needs to know *which field* to put the message against. |
| Does an edit also check? | Yes. Changing a lead's phone to one another lead holds is refused with the same error. | Otherwise the guarantee would hold only for creation, and the same customer could be saved twice by editing. |

### FR-03 — Pipeline

**Wording:** New → Proposal sent → Won/Lost; Lost requires a reason; Won and
Lost are terminal; no reopening; invalid transitions are rejected.

| Question | Decision | Reason |
| --- | --- | --- |
| Is Lost a stage after Won, or a branch? | A branch off Proposal sent. | A lead does not pass through Won on its way to Lost. The stepper draws Lost beside Won, not after it. |
| Is the reason required on the API or only in the UI? | On the API, and again by a database check constraint. | A dialog that can be bypassed is not a rule. |
| What if a reason is supplied for a move that is not to Lost? | It is discarded, not stored. | Otherwise `lost_reason` would hold values on non-Lost leads and the column would stop meaning anything. |
| Is a blank reason a reason? | No — it is trimmed first, and an empty string is refused. | `"   "` is not a reason. |
| Can a closed lead's *details* be edited? | Yes. Only its status is immutable. | A typo in a phone number on a Won lead is a data-entry error, not a pipeline move. Refusing it would force the shop to live with a wrong record. |
| What about two people moving the same lead at once? | The row is locked for the transaction; the second mover gets 409 *"Someone else moved this lead just now."* | Without a lock, both could read "New", both could write "Proposal sent", and two history entries would claim the same move. |

### FR-04 — Search

**Wording:** search by customer name and phone; partial matching; newest first;
respects permissions.

| Question | Decision | Reason |
| --- | --- | --- |
| Case sensitivity? | Case-insensitive (`ILIKE`). | A name is not a code. |
| How does phone search work when the lead was saved as `+8801711000000` and the user types `01711`? | The query matches the typed `phone`, **and** the `normalized_phone`, **and** a digits-only form of the search term. | A user searching for a customer types the number as they know it, not as it happens to be stored. |
| Is the search term sanitised? | It is bound as a parameter, never interpolated. The `%` wildcards are ours, around a value the driver escapes. | A search box is the most obvious injection point in the product. |
| Newest first by what? | `created_at DESC`, then `id DESC`. | `created_at` alone can tie when two leads are created in the same instant; the tie-break keeps paging stable. |
| Where is the permission applied? | In the SQL `WHERE`, before rows are read. | Filtering after the query would load another salesperson's leads into the API's memory, where a later bug could leak them. |
| Is the order of results part of the requirement? | Yes — newest first is asserted by a test, not left to chance. | |

### FR-05 — Role-based access

**Wording:** owner sees all leads and manages assignments; salesperson sees only
leads assigned to them; enforced in the backend APIs.

| Question | Decision | Reason |
| --- | --- | --- |
| Should a salesperson get 404 or 403 for another salesperson's lead? | **403**, with *"This lead belongs to another salesperson."* | This is a three-person shop, not a bank. Hiding the existence of a lead behind a 404 would only confuse the user; there is nothing to protect by pretending it does not exist. |
| Which routes are covered? | Every one: list, search, read, edit, status change, history, and the dashboard numbers. | "Enforced in the backend APIs" means all of them, not the ones the UI happens to use. |
| Is the check in the controller or the service? | The service. | A controller is thin and a route can be added by accident; putting the rule in the service means a new route cannot forget it. There is a second line: the list query is scoped in SQL. |
| Can a salesperson reassign their own lead to someone else? | No — 403. Only the owner reassigns. | Otherwise "exactly one salesperson owns a lead" would be unenforceable. |
| How is the role established? | From the account record at sign-in, carried in the signed token, and never taken from a request body. | A role in a request body is a role the client chooses. |

### FR-06 — Waiting indicator

**Wording:** show the received date on every lead; a lead untouched for seven
days shows Waiting; derived, not stored; a closed lead is never Waiting.

| Question | Decision | Reason |
| --- | --- | --- |
| What counts as "untouched"? | The time since `updated_at` — the last edit or status change. | The requirement says "untouched", and those are the only two things that touch a lead. Reading the details page does not reset it; otherwise looking at a problem would make it disappear. |
| Seven days — is it `>= 7` or `> 7`? | `>= 7` whole days, floored. | A lead touched 6 days 23 hours ago is not yet Waiting; one touched exactly 7 days ago is. |
| Why derived rather than stored? | Because a stored flag would need a scheduled job to stay true, and a job that fails leaves the data wrong. | Derived from `updated_at` and the clock, it cannot drift. This is the requirement's own instruction and it is also the simpler design. |
| How does the *filter* work if nothing is stored? | The filter is derived too: `status IN ('NEW','PROPOSAL_SENT') AND updated_at <= now() - 7 days`. | The list filter and the badge must agree; two different definitions would be a bug waiting to happen. |
| Does a closed lead ever show Waiting? | Never. `isWaiting` returns false for any terminal status, and the filter excludes them. | Asserted by a test that walks every Waiting lead and checks its status. |

### FR-07 — Pipeline numbers

**Wording:** for each stage, the lead count and total expected amount; the owner
sees all, a salesperson sees their own.

| Question | Decision | Reason |
| --- | --- | --- |
| Should an empty stage appear? | Yes, with zero. | The dashboard renders four cards in a stable layout; a stage that vanished would move the others around every time a lead was won. |
| Where is the arithmetic done? | In PostgreSQL (`COUNT`, `SUM`, `GROUP BY`), then passed through one pure domain function. | The database is good at this, and having exactly one implementation of the summary means the unit tests test the real thing. |
| Are the numbers computed over what the caller may see? | Yes — the same scoping rule as the list, applied in the same query. | Otherwise the owner's numbers and a salesperson's numbers would come from different definitions. |
| What is "Still in play" vs "Whole book"? | Still in play = New + Proposal sent. Whole book = every stage, including Lost. | The shop wants both: what might still be won, and the total value of everything that came through the door. |

### FR-08 — Lead history

**Wording:** store lead ID, previous status, new status, the actor, and the
date **and** timestamp; show it on the details screen; a status change and its
history insert must be atomic.

| Question | Decision | Reason |
| --- | --- | --- |
| Does creation count as history? | Yes — the first entry, with `previous_status = NULL`. | Otherwise a lead that has never moved would have an empty timeline, and the question "when did this arrive and who recorded it" would have no answer. |
| What order does the timeline read in? | Oldest first, with `id` as the tie-break. | A timeline reads forwards. Two entries created in the same millisecond still have a stable order. |
| How is atomicity achieved? | One database transaction writes the status change and the history row. | The requirement's word is "atomic", and this is the only way to actually get it: a lead can never be seen in a new stage without the entry that explains it, nor an entry without the change it describes. |
| Is a refused move recorded? | No. The transaction never starts for a move the rules reject. | Asserted by a test: a refused move leaves the history at one entry. |
| Is the actor stored by name or by reference? | By reference (`changed_by` → `users.id`), joined for display. | A name stored on the row would go stale when the account is renamed. |

## 3. Phone normalisation — the canonical forms

Every one of these is Rina's number and must collapse to `01711000000`:

| Typed | Digits | Folded to |
| --- | --- | --- |
| `01711000000` | `01711000000` | `01711000000` |
| `01711-000000` | `01711000000` | `01711000000` |
| `01711 000000` | `01711000000` | `01711000000` |
| `+8801711000000` | `8801711000000` | strip `880` → `01711000000` |
| `0088 01711 000000` | `008801711000000` | strip `00880` → `01711000000` |
| `+880 01711 000000` | `88001711000000` | strip `880`, then the redundant trunk `0` |
| `8801711000000` | `8801711000000` | strip `880` |
| `(0)1711-000000` | `01711000000` | `01711000000` |
| `1711000000` | `1711000000` | restore the omitted trunk `0` |

Anything that does not reduce to `/^01[3-9]\d{8}$/` is refused as invalid — a
Bangladeshi mobile number, not any 11 digits.

## 4. Cross-cutting decisions

| Decision | Reason |
| --- | --- |
| **No soft delete.** A lead cannot be deleted through the product. | Deletion was not asked for, and a pipeline with a hole in it cannot answer FR-07 or FR-08 honestly. |
| **Timestamps are `timestamptz`, always UTC.** | A shop in Dhaka and a reviewer anywhere else must read the same instant. |
| **Amounts are integers in the API, the database and the UI.** | One representation, no rounding anywhere. |
| **Errors have a stable shape** — `statusCode`, `code`, `message`, optional `field`, `path`, `timestamp`. | The UI can put a message against a field without parsing prose, and a client can branch on `code`. |
| **Validation errors are 422, not 400.** | 400 means the request was malformed; 422 means it was well-formed and the values were not acceptable. The distinction matters when debugging. |
| **One error taxonomy.** `DomainError` subclasses map to status codes in a single filter. | No service or controller picks a status number for itself, so the vocabulary stays consistent. |
| **The domain is framework-free.** `src/domain/*` imports nothing from NestJS or TypeORM. | The rules — phone, pipeline, waiting, roles, money, summary — are tested in isolation, with no database and no HTTP. |

## 5. Traceability

| Requirement | Domain | Service | API | UI | Tests |
| --- | --- | --- | --- | --- | --- |
| FR-01 | `money`, `sources` | `create` | `POST /api/leads` | `/leads/new` | unit + integration + E2E |
| FR-02 | `phone` | `create`, `update` | `POST`, `PATCH /api/leads` | field-level error | unit + integration + E2E |
| FR-03 | `pipeline` | `changeStatus` | `PATCH /api/leads/:id/status` | stepper, actions, Lost dialog | unit + integration + E2E |
| FR-04 | — | `list` | `GET /api/leads?search=` | search box | integration + E2E |
| FR-05 | `roles` | every method | every route | nav and controls | unit + integration + E2E |
| FR-06 | `waiting` | `list`, `#toView` | `GET /api/leads?waiting=true` | Waiting badge, dashboard panel | unit + integration |
| FR-07 | `pipeline-summary` | `pipelineSummary` | `GET /api/dashboard/pipeline` | stage cards, distribution | unit + integration + E2E |
| FR-08 | — | `create`, `changeStatus`, `historyFor` | `GET /api/leads/:id/history` | timeline | integration + E2E |
