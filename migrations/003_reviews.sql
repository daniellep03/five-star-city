-- Migration 003 — Internal ratings & reviews (M2)
-- Additive only. Safe to re-run. Mirrors statements in server/src/db/schema.ts.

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
