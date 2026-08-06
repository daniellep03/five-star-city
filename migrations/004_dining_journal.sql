-- Migration 004 — Private Dining Journal (M3)
-- Additive only. Safe to re-run. Mirrors statements in server/src/db/schema.ts.
-- By design: no visibility column (never public) and no lat/long columns
-- (no location history). visited_date is DATE — optional, date-only.

CREATE TABLE IF NOT EXISTS dining_journal (
  id               UUID PRIMARY KEY,
  owner_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  restaurant_id    TEXT NOT NULL,
  restaurant_name  TEXT NOT NULL,
  personal_rating  SMALLINT CHECK (personal_rating BETWEEN 1 AND 5),
  private_notes    TEXT,
  favorite_dishes  JSONB NOT NULL DEFAULT '[]'::jsonb,
  photos           JSONB NOT NULL DEFAULT '[]'::jsonb,
  visited_date     DATE,
  memories         TEXT,
  tags             JSONB NOT NULL DEFAULT '[]'::jsonb,
  would_return     BOOLEAN,
  price_notes      TEXT,
  atmosphere_notes TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_journal_owner ON dining_journal (owner_id, visited_date DESC NULLS LAST);
