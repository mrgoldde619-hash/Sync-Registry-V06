CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN CREATE TYPE clearance_status AS ENUM ('PENDING','CLEAR_FOR_USE','PARTIAL_CLEARANCE','NOT_CLEARED'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE right_type AS ENUM ('MASTER','PUBLISHING'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE member_role AS ENUM ('CREATOR','SUPERVISOR','REVIEWER','ADMIN'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE evidence_status AS ENUM ('UPLOADED','UNDER_REVIEW','VERIFIED','REJECTED'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE review_status AS ENUM ('OPEN','IN_REVIEW','RESOLVED','REJECTED'); EXCEPTION WHEN duplicate_object THEN null; END $$;

CREATE TABLE IF NOT EXISTS organizations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, slug text UNIQUE,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS users (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text UNIQUE NOT NULL, display_name text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS memberships (
 user_id uuid REFERENCES users(id) ON DELETE CASCADE, organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE,
 role member_role NOT NULL, PRIMARY KEY(user_id,organization_id)
);
CREATE TABLE IF NOT EXISTS tracks (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid REFERENCES organizations(id),
 title text NOT NULL, artist text NOT NULL, isrc text, iswc text, genre text, mood text, tempo integer,
 clearance clearance_status NOT NULL DEFAULT 'PENDING', sync_ready boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sources (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid REFERENCES organizations(id),
 name text NOT NULL, source_type text NOT NULL DEFAULT 'CREATOR_SUBMITTED',
 authority_rank integer NOT NULL DEFAULT 50 CHECK(authority_rank BETWEEN 0 AND 100),
 external_reference text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS rights_claims (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), track_id uuid NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
 right_type right_type NOT NULL, owner text NOT NULL, share numeric(7,4) NOT NULL CHECK (share>=0 AND share<=100),
 registered boolean NOT NULL DEFAULT false, evidence_present boolean NOT NULL DEFAULT false,
 source_id uuid REFERENCES sources(id), source_name text, effective_from date, territory text DEFAULT 'WORLDWIDE',
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS evidence (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), track_id uuid NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
 claim_id uuid REFERENCES rights_claims(id) ON DELETE SET NULL, filename text NOT NULL, storage_key text NOT NULL,
 mime_type text, sha256 text, status evidence_status NOT NULL DEFAULT 'UPLOADED',
 source_id uuid REFERENCES sources(id), uploaded_by uuid REFERENCES users(id),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS verification_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), track_id uuid NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
 status clearance_status NOT NULL, master_total numeric(7,4) NOT NULL, publishing_total numeric(7,4) NOT NULL,
 issues jsonb NOT NULL DEFAULT '[]'::jsonb, engine_version text NOT NULL, rule_trace jsonb NOT NULL DEFAULT '[]'::jsonb,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS review_cases (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), track_id uuid NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
 reason text NOT NULL, status review_status NOT NULL DEFAULT 'OPEN', priority integer NOT NULL DEFAULT 50,
 assigned_to uuid REFERENCES users(id), resolution_note text, created_at timestamptz NOT NULL DEFAULT now(),
 resolved_at timestamptz
);
CREATE TABLE IF NOT EXISTS sync_carts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid REFERENCES organizations(id),
 name text NOT NULL, created_by uuid REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sync_cart_items (
 cart_id uuid REFERENCES sync_carts(id) ON DELETE CASCADE, track_id uuid REFERENCES tracks(id) ON DELETE CASCADE,
 added_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(cart_id,track_id)
);
CREATE TABLE IF NOT EXISTS audit_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid REFERENCES organizations(id),
 actor_id uuid REFERENCES users(id), entity_type text NOT NULL, entity_id uuid, action text NOT NULL,
 payload jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tracks_clearance_idx ON tracks(clearance);
CREATE INDEX IF NOT EXISTS tracks_search_idx ON tracks(genre,mood,tempo);
CREATE INDEX IF NOT EXISTS claims_track_idx ON rights_claims(track_id);
CREATE INDEX IF NOT EXISTS evidence_track_idx ON evidence(track_id);
CREATE INDEX IF NOT EXISTS verification_track_idx ON verification_events(track_id,created_at DESC);
CREATE INDEX IF NOT EXISTS review_status_idx ON review_cases(status,priority DESC);
CREATE INDEX IF NOT EXISTS audit_entity_idx ON audit_events(entity_type,entity_id,created_at DESC);
