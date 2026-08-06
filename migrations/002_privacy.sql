-- Migration 002 — Privacy & Safety by Design (M1)
-- Additive only. 001_init.sql is left untouched. Safe to re-run (IF NOT EXISTS).
-- Mirrors the statements appended to server/src/db/schema.ts.

CREATE TABLE IF NOT EXISTS privacy_settings (
  user_id                UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  journal_visibility     TEXT NOT NULL DEFAULT 'only_me'
                           CHECK (journal_visibility = 'only_me'),
  favorites_visibility   TEXT NOT NULL DEFAULT 'private'
                           CHECK (favorites_visibility = 'private'),
  allow_invitations      BOOLEAN NOT NULL DEFAULT TRUE,
  allow_friend_requests  BOOLEAN NOT NULL DEFAULT TRUE,
  allow_email_discovery  BOOLEAN NOT NULL DEFAULT FALSE,
  allow_badge_sharing    BOOLEAN NOT NULL DEFAULT TRUE,
  search_history_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS favorite_collections (
  id         UUID PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, name)
);

CREATE TABLE IF NOT EXISTS collection_restaurants (
  collection_id UUID NOT NULL REFERENCES favorite_collections(id) ON DELETE CASCADE,
  restaurant_id TEXT NOT NULL,
  added_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (collection_id, restaurant_id)
);

CREATE INDEX IF NOT EXISTS idx_collections_user ON favorite_collections (user_id);
CREATE INDEX IF NOT EXISTS idx_collection_members ON collection_restaurants (collection_id);
