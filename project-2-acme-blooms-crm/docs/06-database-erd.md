# Database Entity-Relationship Diagram — Acme Blooms CRM

**Project:** Acme Blooms CRM (Week 2 project)
**Folder:** `project-2-acme-blooms-crm/`
**Branch:** `feature/week-2-crm`
**Date:** 18 December 2026

The schema is applied by `api/migrations/001_initial_schema.sql` through
`npm run migrate`, which records each file in `schema_migrations` and never
applies one twice. TypeORM's `synchronize` is off: nothing creates schema behind
the migration's back.

---

## 1. The diagram

```
┌──────────────────────────────┐
│            users             │
├──────────────────────────────┤
│ PK id            uuid        │
│    name          varchar(120)│
│ UQ email         varchar(180)│
│    password_hash varchar(300)│
│    role          varchar(20) │  CHECK IN ('OWNER','SALESPERSON')
│    created_at    timestamptz │
│    updated_at    timestamptz │
└───────┬──────────────┬───────┘
        │              │
        │ assigned_to  │ changed_by
        │ (RESTRICT)   │ (RESTRICT)
        │              │
┌───────▼──────────────┴───────┐        ┌──────────────────────────────┐
│            leads             │        │        lead_history          │
├──────────────────────────────┤        ├──────────────────────────────┤
│ PK id               uuid     │        │ PK id               uuid     │
│    customer_name    varchar  │        │ FK lead_id          uuid     │──┐
│    phone             varchar │        │    previous_status  varchar  │  │ CASCADE
│ UQ normalized_phone varchar │        │    new_status       varchar  │  │
│    source            varchar │        │ FK changed_by       uuid     │  │
│    note              text    │        │    changed_at       timestamptz │
│    expected_amount   integer │        └──────────────────────────────┘  │
│    status            varchar │                                          │
│    lost_reason       text    │◄─────────────────────────────────────────┘
│ FK assigned_to       uuid    │
│    created_at        timestamptz
│    updated_at        timestamptz
└──────────────────────────────┘

  users 1 ──────< N leads          one salesperson owns many leads
  users 1 ──────< N lead_history   one person makes many moves
  leads 1 ──────< N lead_history   one lead has many history entries
```

## 2. Relationships

| Relationship | Cardinality | On delete | Meaning |
| --- | --- | --- | --- |
| `leads.assigned_to → users.id` | many-to-one | `RESTRICT` | Every lead has exactly one salesperson. A user with leads cannot be deleted. |
| `lead_history.lead_id → leads.id` | many-to-one | `CASCADE` | A lead's history belongs to the lead. |
| `lead_history.changed_by → users.id` | many-to-one | `RESTRICT` | Every move records who made it. |

`RESTRICT` on both user references is deliberate: the shop's history must not
be rewritable by deleting an account.

## 3. Tables

### 3.1 `users`

One row per person in the shop. There is no sign-up route, so rows come from
the seed.

| Column | Type | Nullable | Default | Notes |
| --- | --- | :---: | --- | --- |
| `id` | `uuid` | no | `gen_random_uuid()` | Primary key. |
| `name` | `varchar(120)` | no | — | Shown on leads and in the timeline. |
| `email` | `varchar(180)` | no | — | Unique. Lower-cased before lookup. |
| `password_hash` | `varchar(300)` | no | — | `scrypt$N$r$p$salt$hash`. Never a plain password. |
| `role` | `varchar(20)` | no | — | `CHECK (role IN ('OWNER','SALESPERSON'))`. |
| `created_at` | `timestamptz` | no | `now()` | |
| `updated_at` | `timestamptz` | no | `now()` | |

**Indexes** — `users_email_key` (unique, on `email`).

### 3.2 `leads`

One row per enquiry.

| Column | Type | Nullable | Default | Notes |
| --- | --- | :---: | --- | --- |
| `id` | `uuid` | no | `gen_random_uuid()` | Primary key. |
| `customer_name` | `varchar(160)` | no | — | 2–160 characters, enforced by the API. |
| `phone` | `varchar(40)` | no | — | Exactly as the user typed it, so the screen shows what they entered. |
| `normalized_phone` | `varchar(20)` | no | — | The canonical 11-digit form. **The unique index sits here.** |
| `source` | `varchar(20)` | no | — | `CHECK (source IN ('PHONE','FACEBOOK','WEBSITE'))`. |
| `note` | `text` | no | `''` | Free text, at most 2000 characters by the API. |
| `expected_amount` | `integer` | no | — | `CHECK (expected_amount > 0)`. Whole taka. |
| `status` | `varchar(20)` | no | `'NEW'` | `CHECK (status IN ('NEW','PROPOSAL_SENT','WON','LOST'))`. |
| `lost_reason` | `text` | yes | `NULL` | Present only on a Lost lead — see the constraint below. |
| `assigned_to` | `uuid` | no | — | FK → `users(id)`. |
| `created_at` | `timestamptz` | no | `now()` | When the enquiry arrived. The received date FR-06 asks for. |
| `updated_at` | `timestamptz` | no | `now()` | The last activity. **Waiting is measured from here.** |

**Indexes**

| Index | Columns | Purpose |
| --- | --- | --- |
| `leads_normalized_phone_key` | `normalized_phone` | **Unique.** The database half of FR-02. |
| `leads_status_idx` | `status` | The stage filter and the pipeline `GROUP BY`. |
| `leads_assigned_to_idx` | `assigned_to` | The permission scope on every salesperson's list. |
| `leads_created_at_idx` | `created_at DESC` | The list is always newest-first; the index matches that ordering. |

**Constraints**

```sql
CONSTRAINT leads_lost_reason_matches_status CHECK (
  (status = 'LOST'  AND lost_reason IS NOT NULL AND btrim(lost_reason) <> '')
  OR (status <> 'LOST' AND lost_reason IS NULL)
)
```

This makes FR-03's rule true in the database: a Lost lead always carries a
non-blank reason, and only a Lost lead carries one at all. The application
discards a reason supplied for any other move, so the column always means what
it says.

### 3.3 `lead_history`

One row per pipeline move — FR-08. The lead's own creation is the first entry.

| Column | Type | Nullable | Default | Notes |
| --- | --- | :---: | --- | --- |
| `id` | `uuid` | no | `gen_random_uuid()` | Primary key. |
| `lead_id` | `uuid` | no | — | FK → `leads(id)` `ON DELETE CASCADE`. |
| `previous_status` | `varchar(20)` | **yes** | `NULL` | `NULL` on the creation entry, where there is no previous stage. |
| `new_status` | `varchar(20)` | no | — | `CHECK (new_status IN ('NEW','PROPOSAL_SENT','WON','LOST'))`. |
| `changed_by` | `uuid` | no | — | FK → `users(id)`. Who made the move. |
| `changed_at` | `timestamptz` | no | `now()` | Date **and** time. |

**Indexes** — `lead_history_lead_idx` on `(lead_id, changed_at DESC)`, which is
the query the details screen makes.

### 3.4 `schema_migrations`

Created by the migration runner, not by a migration.

| Column | Type | Notes |
| --- | --- | --- |
| `name` | `varchar(200)` | Primary key — the migration's filename. |
| `applied_at` | `timestamptz` | `now()`. |

## 4. Why the phone number is stored twice

`phone` and `normalized_phone` look redundant and are not.

- `phone` is what the user typed — `+8801711000000`. The details screen shows
  it, so the user recognises their own entry.
- `normalized_phone` is the canonical form — `01711000000`. The duplicate check
  and the unique index use it.

Storing only the typed form would make the unique index useless, because
`01711-000000` and `+8801711000000` are different strings. Storing only the
canonical form would lose what the user actually entered. Both columns are
therefore necessary, and the rule is that one is derived from the other by
`normalizePhone()` and never edited directly.

## 5. Where each requirement lives in the schema

| Requirement | In the database |
| --- | --- |
| FR-01 | `leads` holds all seven attributes; `created_at` is the received date. |
| FR-02 | The unique index `leads_normalized_phone_key` on `normalized_phone`. |
| FR-03 | The `status` check constraint, the lost-reason check constraint, and the fact that nothing in the schema can move a status except an `UPDATE` the application performs inside a transaction. |
| FR-04 | `leads_status_idx`, `leads_assigned_to_idx` and `leads_created_at_idx` support the search and its ordering. |
| FR-05 | `leads.assigned_to` — the scope every query filters on. |
| FR-06 | `updated_at` is the last activity; there is deliberately **no** waiting column. |
| FR-07 | `status` and `expected_amount` are what the `GROUP BY` aggregates. |
| FR-08 | `lead_history`, written in the same transaction as the status change. |

## 6. Seed data

The development seed creates three accounts and six leads, one or more in each
stage, with history that matches how each lead got there:

| Customer | Stage | Assigned | Amount (BDT) | Came in |
| --- | --- | --- | --- | --- |
| Rina Islam | New | Karim Rahman | 50,000 | 16 days ago |
| Tanvir Ahmed | Proposal sent | Karim Rahman | 32,000 | 12 days ago |
| Maliha Chowdhury | Proposal sent | Sumi Akter | 85,000 | 9 days ago |
| Shafiqur Rahman | New | Sumi Akter | 6,500 | 4 days ago |
| Farhana Yasmin | Won | Karim Rahman | 120,000 | 20 days ago |
| Imran Hossain | Lost — "Too expensive" | Sumi Akter | 18,000 | 14 days ago |

The `created_at` and `updated_at` values are backdated so the Waiting indicator
is visible immediately: Rina Islam has not been touched for sixteen days and
shows **Waiting · 16d**, while Shafiqur Rahman, recorded four days ago, does not.

The seed is **additive and idempotent**. It upserts the three accounts and
inserts only the leads whose normalised phone number is missing
(`ON CONFLICT (normalized_phone) DO NOTHING`). It never deletes. Because the
API container runs the seed on every start, a seed that emptied the tables would
wipe whatever the user had recorded — which would defeat the point of a named
volume. A lead that already exists is left exactly as the user left it.
