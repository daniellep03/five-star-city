-- Migration 005 — Private meetup invitations (M4)
-- Additive only. Safe to re-run. Mirrors statements in server/src/db/schema.ts.

CREATE TABLE IF NOT EXISTS restaurant_invitations (
  id              UUID PRIMARY KEY,
  inviter_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  inviter_name    TEXT NOT NULL,
  restaurant_id   TEXT NOT NULL,
  restaurant_name TEXT NOT NULL,
  planned_date    DATE NOT NULL,
  planned_time    TEXT,
  message         TEXT,
  token           TEXT UNIQUE NOT NULL,
  invitee_emails  JSONB NOT NULL DEFAULT '[]'::jsonb,
  status          TEXT NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active','cancelled','expired')),
  expires_at      TIMESTAMPTZ NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_invitations_inviter ON restaurant_invitations (inviter_id);
CREATE INDEX IF NOT EXISTS idx_invitations_token ON restaurant_invitations (token);
