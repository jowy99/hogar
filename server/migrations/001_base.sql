CREATE TABLE schema_migrations (
  version BIGINT PRIMARY KEY
);

CREATE TABLE accounts (
  id UUID PRIMARY KEY,
  display_name TEXT NOT NULL,
  is_minor BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE households (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL
);

CREATE TABLE memberships (
  account_id UUID NOT NULL REFERENCES accounts(id),
  household_id UUID NOT NULL REFERENCES households(id),
  role TEXT NOT NULL CHECK (role IN ('admin', 'adult', 'minor')),
  UNIQUE (account_id, household_id)
);

CREATE TABLE entities (
  id UUID PRIMARY KEY,
  household_id UUID NOT NULL REFERENCES households(id),
  type TEXT NOT NULL,
  version INTEGER NOT NULL,
  data JSONB NOT NULL DEFAULT '{}',
  deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE receipts (
  operation_id UUID PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES accounts(id),
  device_id TEXT,
  payload_hash TEXT NOT NULL,
  result JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE changes (
  seq BIGSERIAL PRIMARY KEY,
  household_id UUID NOT NULL REFERENCES households(id),
  entity_id UUID NOT NULL REFERENCES entities(id),
  type TEXT NOT NULL,
  version INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('upsert', 'removed'))
);
