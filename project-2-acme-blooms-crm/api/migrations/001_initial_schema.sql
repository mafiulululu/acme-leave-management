-- Acme Blooms CRM — initial schema.
--
-- Applied by `npm run migrate` (`dist/seed/migrate.js`), which records each file
-- in `schema_migrations` and never applies one twice.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          varchar(120) NOT NULL,
  email         varchar(180) NOT NULL,
  password_hash varchar(300) NOT NULL,
  role          varchar(20)  NOT NULL CHECK (role IN ('OWNER', 'SALESPERSON')),
  created_at    timestamptz  NOT NULL DEFAULT now(),
  updated_at    timestamptz  NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_key ON users (email);

CREATE TABLE IF NOT EXISTS leads (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name    varchar(160) NOT NULL,
  phone            varchar(40)  NOT NULL,
  -- The canonical 11-digit form. The unique index below is the database-level
  -- half of FR-02: 01711000000, 01711-000000 and +8801711000000 all land here
  -- as 01711000000, so the second insert of Rina fails regardless of formatting.
  normalized_phone varchar(20)  NOT NULL,
  source           varchar(20)  NOT NULL CHECK (source IN ('PHONE', 'FACEBOOK', 'WEBSITE')),
  note             text         NOT NULL DEFAULT '',
  expected_amount  integer      NOT NULL CHECK (expected_amount > 0),
  status           varchar(20)  NOT NULL DEFAULT 'NEW'
                   CHECK (status IN ('NEW', 'PROPOSAL_SENT', 'WON', 'LOST')),
  lost_reason      text,
  assigned_to      uuid         NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  created_at       timestamptz  NOT NULL DEFAULT now(),
  updated_at       timestamptz  NOT NULL DEFAULT now(),
  -- FR-03: a Lost lead always carries its reason, and only a Lost lead does.
  CONSTRAINT leads_lost_reason_matches_status CHECK (
    (status = 'LOST' AND lost_reason IS NOT NULL AND btrim(lost_reason) <> '')
    OR (status <> 'LOST' AND lost_reason IS NULL)
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS leads_normalized_phone_key ON leads (normalized_phone);
CREATE INDEX IF NOT EXISTS leads_status_idx ON leads (status);
CREATE INDEX IF NOT EXISTS leads_assigned_to_idx ON leads (assigned_to);
-- The lead list is always newest-first; the index matches that ordering.
CREATE INDEX IF NOT EXISTS leads_created_at_idx ON leads (created_at DESC);

CREATE TABLE IF NOT EXISTS lead_history (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id         uuid        NOT NULL REFERENCES leads (id) ON DELETE CASCADE,
  -- NULL on the lead's own creation entry, where there is no previous stage.
  previous_status varchar(20) CHECK (previous_status IS NULL OR previous_status IN ('NEW', 'PROPOSAL_SENT', 'WON', 'LOST')),
  new_status      varchar(20) NOT NULL CHECK (new_status IN ('NEW', 'PROPOSAL_SENT', 'WON', 'LOST')),
  changed_by      uuid        NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  changed_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS lead_history_lead_idx ON lead_history (lead_id, changed_at DESC);
