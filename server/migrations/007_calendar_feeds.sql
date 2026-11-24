-- CON-09 · Enlace privado del calendario: uno por persona y hogar. El token solo se guarda con hash.
CREATE TABLE calendar_feeds (
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, household_id)
);
