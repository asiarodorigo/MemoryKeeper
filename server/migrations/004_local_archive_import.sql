CREATE TABLE archive_imports (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  source_hash text NOT NULL,
  result jsonb NOT NULL,
  imported_at timestamptz NOT NULL DEFAULT now(),
  CHECK (source_hash ~ '^[0-9a-f]{64}$')
);
