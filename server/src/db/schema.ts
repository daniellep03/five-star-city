/**
 * Database schema. Kept as a string constant so the migrate script has no file
 * path dependencies. A mirror copy lives in migrations/001_init.sql for review.
 * All statements are idempotent (IF NOT EXISTS) so migrate is safe to re-run.
 */
export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id           UUID PRIMARY KEY,
  email        TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS favorites (
  id            UUID PRIMARY KEY,
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  restaurant_id TEXT NOT NULL,
  note          TEXT,
  restaurant    JSONB NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, restaurant_id)
);

CREATE TABLE IF NOT EXISTS search_history (
  id         UUID PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  query      TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites (user_id);
CREATE INDEX IF NOT EXISTS idx_history_user ON search_history (user_id, created_at DESC);

-- ==================================================================
-- Privacy & Safety by Design — M1
-- privacy_settings, favorite_collections, collection_restaurants.
-- All rows are owned by a user_id and cascade-delete with the account.
-- ==================================================================

CREATE TABLE IF NOT EXISTS privacy_settings (
  user_id                UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  -- journal is fixed to owner-only and favorites to private BY DESIGN.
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

-- ==================================================================
-- Internal ratings & reviews — M2
-- A user's own review of a restaurant. Kept separate from external ratings.
-- One review per (reviewer, restaurant). Owner-only edit/delete via reviewer_id.
-- ==================================================================

CREATE TABLE IF NOT EXISTS user_reviews (
  id               UUID PRIMARY KEY,
  restaurant_id    TEXT NOT NULL,
  reviewer_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  author_name      TEXT NOT NULL,
  title            TEXT NOT NULL,
  body             TEXT NOT NULL,
  overall_rating   SMALLINT NOT NULL CHECK (overall_rating BETWEEN 1 AND 5),
  food_rating      SMALLINT CHECK (food_rating BETWEEN 1 AND 5),
  service_rating   SMALLINT CHECK (service_rating BETWEEN 1 AND 5),
  atmosphere_rating SMALLINT CHECK (atmosphere_rating BETWEEN 1 AND 5),
  value_rating     SMALLINT CHECK (value_rating BETWEEN 1 AND 5),
  photos           JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (reviewer_id, restaurant_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_restaurant ON user_reviews (restaurant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewer ON user_reviews (reviewer_id);

-- ==================================================================
-- Private Dining Journal — M3 (flagship privacy feature)
-- Owner-only. NOTE: there is deliberately NO visibility column (can never be
-- public) and NO latitude/longitude columns (no location history is stored).
-- visited_date is DATE (optional, date-only) — never an exact timestamp.
-- ==================================================================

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

-- ==================================================================
-- Private meetup invitations — M4
-- Visible only to the inviter and invited people. Uses an unguessable token
-- for the private link and expires after the event. No live location is ever
-- stored or shared.
-- ==================================================================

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

-- ==================================================================
-- Safety: blocking & reporting — M7
-- ==================================================================

CREATE TABLE IF NOT EXISTS blocked_users (
  blocker_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id)
);

CREATE TABLE IF NOT EXISTS reports (
  id          UUID PRIMARY KEY,
  reporter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('user','review','photo')),
  target_id   TEXT NOT NULL,
  reason      TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'open'
                CHECK (status IN ('open','reviewed','dismissed')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_blocked_blocker ON blocked_users (blocker_id);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports (status, created_at DESC);
`;
