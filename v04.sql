-- Separate table; never overwrite V0.3 data. Single isolated pilot workspace.
CREATE TABLE IF NOT EXISTS sr_v04_workspace (
  id text PRIMARY KEY CHECK (id = 'pilot'),
  revision integer NOT NULL DEFAULT 0,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
