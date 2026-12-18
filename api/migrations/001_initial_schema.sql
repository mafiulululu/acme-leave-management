-- Project 1 — Leave Management (Acme Textiles).
--
-- 001_initial_schema.sql — the six tables, the three enums, every key and every
-- storage-level CHECK the approved U-1 design names
-- (`aidlc-docs/construction/u-1-foundations-and-data-access/functional-design/domain-entities.md`
-- §1, §5 · `business-logic-model.md` §4.1, §4.3, §6).
--
-- Applied by `node dist/seed/migrate.js` (`api/src/seed/migrate.ts`), which wraps
-- the file in one transaction with its `schema_migrations` bookkeeping row.
-- Every statement is idempotent, so applying the file twice leaves the schema
-- unchanged. Never drops or truncates anything.
-- The type names are the three the entities' `enumName` options name.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM ('EMPLOYEE', 'MANAGER', 'HR_OFFICER');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'leave_request_status') THEN
    CREATE TYPE leave_request_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'template_locale') THEN
    CREATE TYPE template_locale AS ENUM ('en', 'bn');
  END IF;
END
$$;

-- --------------------------------------------------------------- the tables

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY,
  email text NOT NULL,
  password_hash text NOT NULL,
  full_name text NOT NULL,
  role user_role NOT NULL,
  manager_id uuid NULL REFERENCES users (id),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL,
  CONSTRAINT users_manager_not_self CHECK (manager_id IS NULL OR manager_id <> id),
  -- The manager_id shape (`domain-entities.md` §1.1): required for an EMPLOYEE,
  -- null for an HR_OFFICER, optional for a MANAGER (null only for the single
  -- top manager).
  CONSTRAINT users_manager_shape CHECK (
    (role = 'EMPLOYEE' AND manager_id IS NOT NULL)
    OR (role = 'MANAGER')
    OR (role = 'HR_OFFICER' AND manager_id IS NULL)
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users (email);
CREATE INDEX IF NOT EXISTS users_manager_id_idx ON users (manager_id);

CREATE TABLE IF NOT EXISTS leave_types (
  id uuid PRIMARY KEY,
  code text NOT NULL,
  name_en text NOT NULL,
  name_bn text NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS leave_types_code_unique ON leave_types (code);

CREATE TABLE IF NOT EXISTS leave_requests (
  id uuid PRIMARY KEY,
  employee_id uuid NOT NULL REFERENCES users (id),
  leave_type_id uuid NOT NULL REFERENCES leave_types (id),
  start_date date NOT NULL,
  end_date date NOT NULL,
  reason text NOT NULL,
  working_days integer NOT NULL,
  status leave_request_status NOT NULL,
  decided_by_id uuid NULL REFERENCES users (id),
  decided_at timestamptz NULL,
  manager_comment text NULL,
  created_at timestamptz NOT NULL,
  CONSTRAINT leave_requests_end_after_start CHECK (end_date >= start_date),
  CONSTRAINT leave_requests_working_days_non_negative CHECK (working_days >= 0)
);

CREATE INDEX IF NOT EXISTS leave_requests_employee_id_idx ON leave_requests (employee_id);
CREATE INDEX IF NOT EXISTS leave_requests_leave_type_id_idx ON leave_requests (leave_type_id);
CREATE INDEX IF NOT EXISTS leave_requests_status_idx ON leave_requests (status);

CREATE TABLE IF NOT EXISTS leave_balances (
  id uuid PRIMARY KEY,
  employee_id uuid NOT NULL REFERENCES users (id),
  leave_type_id uuid NOT NULL REFERENCES leave_types (id),
  leave_year integer NOT NULL,
  opening_days integer NOT NULL,
  used_days integer NOT NULL DEFAULT 0,
  CONSTRAINT leave_balances_opening_days_non_negative CHECK (opening_days >= 0),
  CONSTRAINT leave_balances_used_days_non_negative CHECK (used_days >= 0),
  CONSTRAINT leave_balances_leave_year_range CHECK (leave_year >= 1 AND leave_year <= 9999)
);

CREATE UNIQUE INDEX IF NOT EXISTS leave_balances_employee_type_year_unique
  ON leave_balances (employee_id, leave_type_id, leave_year);
CREATE INDEX IF NOT EXISTS leave_balances_employee_id_idx ON leave_balances (employee_id);

CREATE TABLE IF NOT EXISTS leave_request_year_splits (
  id uuid PRIMARY KEY,
  leave_request_id uuid NOT NULL REFERENCES leave_requests (id),
  leave_year integer NOT NULL,
  working_days integer NOT NULL,
  balance_id uuid NOT NULL REFERENCES leave_balances (id),
  CONSTRAINT leave_request_year_splits_working_days_non_negative CHECK (working_days >= 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS leave_request_year_splits_request_year_unique
  ON leave_request_year_splits (leave_request_id, leave_year);
CREATE INDEX IF NOT EXISTS leave_request_year_splits_request_id_idx
  ON leave_request_year_splits (leave_request_id);

CREATE TABLE IF NOT EXISTS leave_templates (
  id uuid PRIMARY KEY,
  locale template_locale NOT NULL,
  leave_type_id uuid NULL REFERENCES leave_types (id),
  body text NOT NULL,
  is_active boolean NOT NULL DEFAULT true
);

-- (locale, leave_type_id) unique for the rows that set a leave type.
CREATE UNIQUE INDEX IF NOT EXISTS leave_templates_locale_leave_type_unique
  ON leave_templates (locale, leave_type_id);
-- The null-half constraint: at most one generic template per locale
-- (`business-logic-model.md` §4.3). A plain unique index over the pair treats
-- NULL as distinct, so the generic case needs its own partial index.
CREATE UNIQUE INDEX IF NOT EXISTS leave_templates_locale_generic_unique
  ON leave_templates (locale) WHERE leave_type_id IS NULL;
CREATE INDEX IF NOT EXISTS leave_templates_locale_idx ON leave_templates (locale);
