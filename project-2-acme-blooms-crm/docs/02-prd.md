# Product Requirements Document — Acme Blooms CRM

**Project:** Acme Blooms CRM (Week 2 project)
**Folder:** `project-2-acme-blooms-crm/`
**Branch:** `feature/week-2-crm`
**Date:** 18 December 2026

The business need is in [`01-brd.md`](./01-brd.md). This document says what the
product *is* — the screens, the behaviour a user sees, and the rules that hold
at the edge of the screen.

---

## 1. Product summary

A two-role web application. A salesperson signs in, records an enquiry, and
moves it along a four-stage pipeline. The owner signs in and sees the whole
shop: every enquiry, the money in each stage, and the leads nobody has touched
for a week.

## 2. Roles and permissions

| Capability | Owner | Salesperson |
| --- | :---: | :---: |
| Sign in / sign out | ✅ | ✅ |
| See the dashboard | ✅ (whole shop) | ✅ (own book) |
| See the lead list | ✅ (every lead) | ✅ (own leads only) |
| Search the lead list | ✅ (every lead) | ✅ (own leads only) |
| Record a new lead | ✅ (assigned to anyone) | ✅ (assigned to themselves) |
| Open a lead's details | ✅ (any lead) | ✅ (own leads only) |
| Edit a lead's details | ✅ (any lead) | ✅ (own leads only) |
| Move a lead's status | ✅ (any lead) | ✅ (own leads only) |
| Reassign a lead | ✅ | ❌ |
| See a lead's history | ✅ (any lead) | ✅ (own leads only) |
| Filter the list by salesperson | ✅ | ❌ (control not shown) |

Every one of these rules is enforced by the API, not only by the interface. A
salesperson who calls another salesperson's lead directly receives HTTP 403.

## 3. Screens

### 3.1 Sign in — `/login`

- Split layout: the brand and what the product is for on one side, the form on
  the other.
- Two fields — **Email** and **Password** — and one **Sign in** button.
- A wrong email or password shows one message: *"The email or password is not
  correct."* The message is the same whether the account exists or not.
- Three development accounts are listed as clickable shortcuts that fill the
  form. They are a development convenience, not a product feature.

### 3.2 Dashboard — `/`

- **Welcome section** — a greeting, the user's first name, and a sentence that
  says whose book they are looking at.
- **Four stage cards** — New, Proposal sent, Won, Lost. Each shows the total
  expected amount for that stage and how many leads it holds. Each links to the
  lead list filtered to that stage.
- **Where the money is** — a bar per stage scaled to the largest stage, with
  count and total, and beneath it two figures: **Still in play** (New +
  Proposal sent) and **Whole book** (every stage).
- **Waiting** — up to five open leads untouched for seven days or more, each
  with its salesperson and amount, and a "See all" link to the filtered list.
- **Recent leads** — the five newest leads, with source, amount, stage,
  salesperson and how long ago it came in.
- A **Refresh** button reloads all of it.

### 3.3 Lead list — `/leads`

- A search box that matches customer name **or** phone number, partially, and
  debounces so typing does not fire a request per keystroke.
- Filters: stage, source, salesperson (owner only), and a **Waiting only**
  toggle. A **Clear** button appears whenever a filter is active.
- Every filter is mirrored into the URL, so a filtered view can be shared and
  survives a reload.
- Results are newest first, ten to a page, with Previous / Next.
- Each row shows: customer name (linked to its details), the note's first line,
  phone number, source, expected amount in taka, salesperson, stage badge, a
  Waiting badge where it applies, and how long ago the lead came in.
- An empty result explains itself and offers to clear the filters.

### 3.4 Record a lead — `/leads/new`

- Fields: **Customer name**, **Phone number**, **Where it came from** (Phone /
  Facebook / Website), **Expected amount (BDT)**, **Assigned salesperson** (owner
  only), **Note**.
- The form says, in plain words, that any phone format is accepted.
- Errors appear against the field they are about — a duplicate phone is
  reported on the phone field, not as a banner.
- On success the user lands on the new lead's details page.

### 3.5 Lead details — `/leads/[id]`

- Header: customer name, stage badge, Waiting badge if it applies, source, the
  date it came in, and the expected amount.
- **Pipeline stepper** — New → Proposal sent → Won, with Lost drawn as a branch
  off Proposal sent rather than a fourth step, because a lead does not pass
  through Won on its way to Lost.
- **Stage actions** — only the legal next moves are offered as buttons. A closed
  lead shows no actions at all and says *"This lead is closed."*
- **Mark Lost** opens a dialog that requires a reason before it will submit.
- **Customer** — name, phone, source, salesperson, received date, last activity.
- **Note** — the note, and on a Lost lead, the reason it was lost.
- **History** — a timeline, oldest first, reading *"Sumi Akter recorded this
  lead"* for the creation entry and *"Nusrat Jahan moved Rina Islam to Proposal
  sent"* for each move, each with its date and time.
- **Edit details** links to the edit screen; it is hidden on a closed lead.

### 3.6 Edit a lead — `/leads/[id]/edit`

The same fields as recording, pre-filled. The stage is deliberately not
editable here: a pipeline move is its own action with its own rules.

## 4. Functional requirements in product terms

### FR-01 Record a lead

A user records a lead with all seven attributes. The system assigns the
creation date itself; the user never types it. The lead starts in **New**.

### FR-02 Duplicate phone prevention

The same number written differently is the same number. `01711000000`,
`01711-000000`, `+8801711000000`, `0088 01711 000000`, `(0)1711-000000`,
`8801711000000` and `1711000000` are all one customer. Attempting to save a
second lead for any of them shows: *"A lead with this phone number already
exists (Rina Islam)."* — naming the lead that already has it.

### FR-03 Pipeline

| From | To | Allowed |
| --- | --- | :---: |
| New | Proposal sent | ✅ |
| New | Won | ❌ |
| New | Lost | ❌ |
| Proposal sent | Won | ✅ |
| Proposal sent | Lost | ✅ (reason required) |
| Proposal sent | New | ❌ |
| Won | anything | ❌ |
| Lost | anything | ❌ |

A refused move never changes the lead and never writes a history entry.

### FR-04 Search

A partial name or a partial phone number finds the lead. Searching a phone
number works even when the lead was saved with a country code and the search
has none. Results are newest first. A salesperson's search never returns another
salesperson's lead.

### FR-05 Role-based access

As the table in section 2. A salesperson's list, search and dashboard are
computed from their own leads only — the API never loads another salesperson's
rows to filter them afterwards.

### FR-06 Waiting indicator

Every lead shows the date it was received. A lead that is open and has not been
touched for seven days shows a **Waiting** badge with the number of days.
Touching the lead — editing any detail or moving its status — clears the badge.
A Won or Lost lead never shows it. The badge is computed from the lead's last
activity and the current time; there is no "waiting" column anywhere.

### FR-07 Pipeline numbers

For each of the four stages: the number of leads and the total expected amount.
Two figures accompany them: **Still in play** and **Whole book**. The owner sees
every lead; a salesperson sees their own. A stage with no leads still appears,
showing zero, so the layout is stable.

### FR-08 Lead history

Every lead has a history. Its first entry is its own creation, with no previous
stage. Each status change adds an entry carrying the previous status, the new
status, who made the change, and the date and time. The entries are shown as a
timeline on the details screen, oldest first. A status change and its history
entry are written together or not at all.

## 5. Non-functional requirements

| Area | Requirement |
| --- | --- |
| **Security** | Passwords are stored hashed (scrypt), never in plain text. The session token is signed (HS256) and carried in an HttpOnly cookie. Every API route requires a credential unless explicitly public. No secret is committed. |
| **Data integrity** | A duplicate phone is refused by the application *and* by a unique index in PostgreSQL. A Lost lead without a reason is refused by the application *and* by a database check constraint. |
| **Concurrency** | Two people moving the same lead at the same moment cannot both succeed; the row is locked for the length of the transaction. |
| **Responsiveness** | Desktop, tablet and mobile. The sidebar becomes a drawer below 900px; tables hide secondary columns on small screens. |
| **Accessibility** | Every control is reachable and operable by keyboard, labelled, and has a visible focus state. Status is never conveyed by colour alone — every badge carries its label. |
| **Portability** | Runs from `docker compose up` on any machine with Docker. No cloud dependency. |
| **Persistence** | Data survives a container restart; the database uses a named volume. |

## 6. Design direction

A *premium botanical* interface, not a generic admin dashboard.

- **Palette** — deep botanical green as the primary (`#214634`), soft sage as
  the secondary, muted blush pink as the accent, warm ivory as the page
  background (`#fdfcf9`), white cards, deep charcoal text, soft warm-grey
  borders.
- **Type** — Fraunces, an old-style serif with slightly irregular letterforms,
  for headings and the taka amounts; Inter for everything else.
- **Stage colours, used consistently everywhere** — New: blue (`#2f6f8f`);
  Proposal sent: indigo (`#5b4b9a`); Won: green (`#2c7a54`); Lost: muted red
  (`#a35b5b`). Waiting is amber and is deliberately *not* a stage colour.
- **Icons** — Lucide throughout. No emoji is used as an interface icon.
- **Honesty** — every visible control does what it says. A control that could
  not work for the current user is not rendered at all.

## 7. Accepted limitations

These are decisions, not oversights, and are listed again in `submission.md`.

- Logout clears the browser's cookie but does not revoke the token server-side;
  a token captured before logout stays valid until it expires.
- There is no sign-up, password reset, or user administration screen. Accounts
  come from the seed.
- Amounts are whole taka; there are no poisha.
- There is no soft delete. A lead, once recorded, cannot be removed through the
  product.
