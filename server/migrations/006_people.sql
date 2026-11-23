-- CON-08 · @usuario, edad declarada, preferencias, códigos, solicitudes, avisos y push
ALTER TABLE accounts ADD COLUMN username TEXT;
ALTER TABLE accounts ADD COLUMN username_changed_at TIMESTAMPTZ;
ALTER TABLE accounts ADD COLUMN age_band TEXT CHECK (age_band IN ('adult', 'teen'));
ALTER TABLE accounts ADD COLUMN preferences JSONB NOT NULL DEFAULT '{}';
CREATE UNIQUE INDEX accounts_username_key ON accounts (username);

-- Nombres liberados: reservados un tiempo para que nadie suplante a quien los tenía
CREATE TABLE username_history (
  username TEXT PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  released_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE memberships ADD COLUMN kinship TEXT;

ALTER TABLE invitations ADD COLUMN kind TEXT NOT NULL DEFAULT 'link' CHECK (kind IN ('link', 'code'));
ALTER TABLE invitations DROP CONSTRAINT IF EXISTS invitations_role_check;
ALTER TABLE invitations ADD CONSTRAINT invitations_role_check CHECK (role IN ('admin', 'adult', 'minor'));

CREATE TABLE join_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  invitation_id UUID NOT NULL REFERENCES invitations(id) ON DELETE CASCADE,
  kinship TEXT NOT NULL,
  proposed_role TEXT NOT NULL CHECK (proposed_role IN ('adult', 'minor')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled')),
  decided_by UUID REFERENCES accounts(id),
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE UNIQUE INDEX join_requests_one_pending ON join_requests (household_id, account_id) WHERE status = 'pending';

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  household_id UUID REFERENCES households(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('join_request', 'joined', 'request_accepted', 'request_rejected')),
  data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at TIMESTAMPTZ
);
CREATE INDEX notifications_account_idx ON notifications (account_id, created_at);

CREATE TABLE push_subscriptions (
  endpoint TEXT PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
