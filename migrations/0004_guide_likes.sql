-- Additive only; no historical or presentation-offset records.
-- Apply to production only after review and explicit approval.
CREATE TABLE IF NOT EXISTS guide_likes (
  guide_id TEXT NOT NULL,
  visitor_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (guide_id, visitor_id)
);
CREATE TABLE IF NOT EXISTS guide_like_totals (
  guide_id TEXT PRIMARY KEY,
  likes INTEGER NOT NULL DEFAULT 0 CHECK(likes >= 0)
);
