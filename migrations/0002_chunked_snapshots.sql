-- The first chunk remains in platform.state; remaining chunks are ordered below.
-- Legacy unchunked SQLite rows remain readable without rewriting their data.
ALTER TABLE platform ADD COLUMN write_token TEXT NOT NULL DEFAULT '';
CREATE TABLE platform_state_chunks (
  platform_id INTEGER NOT NULL REFERENCES platform(id),
  part INTEGER NOT NULL CHECK(part > 0),
  content TEXT NOT NULL,
  PRIMARY KEY(platform_id, part)
);
CREATE INDEX IF NOT EXISTS guide_login_limits_expiry ON guide_login_limits(reset_at);
CREATE INDEX IF NOT EXISTS guide_password_resets_expiry ON guide_password_resets(expires_at);
