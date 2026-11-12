CREATE TABLE IF NOT EXISTS attachments (
  id uuid PRIMARY KEY,
  household_id uuid NOT NULL,
  recipe_id uuid NOT NULL,
  mime text NOT NULL,
  size int NOT NULL,
  status text NOT NULL CHECK (status IN ('uploading', 'available')),
  bytes bytea,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
