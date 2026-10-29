-- Additive only. Apply to production only with explicit approval before rollout.
-- Traffic is separate from platform snapshots, credentials and financial records.
CREATE TABLE IF NOT EXISTS guide_traffic (
  guide_id TEXT PRIMARY KEY,
  visits INTEGER NOT NULL DEFAULT 0 CHECK(visits >= 0),
  clicks INTEGER NOT NULL DEFAULT 0 CHECK(clicks >= 0)
);
CREATE TABLE IF NOT EXISTS guide_traffic_receipts (
  event_id TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS guide_traffic_receipts_expiry ON guide_traffic_receipts(expires_at);
