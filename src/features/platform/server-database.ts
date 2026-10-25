import "server-only";
import { normalizeSharedProducts } from "./shared-products";
import { expireMessageHistory } from "./message-retention";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { initialPlatformState } from "./initial-state";
import type { PlatformState } from "./store";

export function sharedStorageEnabled() {
  return process.env.IXITRI_SHARED_STORAGE === "sqlite";
}

let database: DatabaseSync | undefined;
function db() {
  if (!sharedStorageEnabled())
    throw new Error("Shared storage is not configured.");
  if (!database) {
    if (process.env.VERCEL)
      throw new Error(
        "SQLite requires a persistent Node.js server. Configure durable storage before deploying.",
      );
    const path = resolve(
      process.env.IXITRI_DATABASE_PATH || "data/platform.sqlite",
    );
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    database = new DatabaseSync(path);
    database.exec(
      "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS platform (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, state TEXT NOT NULL); CREATE TABLE IF NOT EXISTS login_limits (id INTEGER PRIMARY KEY CHECK(id=1), failures INTEGER NOT NULL, reset_at INTEGER NOT NULL);",
    );
    database.exec(
      "CREATE TABLE IF NOT EXISTS guide_credentials (guide_id TEXT PRIMARY KEY, password_hash TEXT NOT NULL); CREATE TABLE IF NOT EXISTS guide_login_limits (key TEXT PRIMARY KEY, attempts INTEGER NOT NULL, reset_at INTEGER NOT NULL);",
    );
    database.exec(
      "CREATE TABLE IF NOT EXISTS guide_password_resets (guide_id TEXT PRIMARY KEY, token_hash TEXT UNIQUE NOT NULL, expires_at INTEGER NOT NULL);",
    );
    database
      .prepare(
        "INSERT OR IGNORE INTO platform(id, revision, state) VALUES(1, 1, ?)",
      )
      .run(JSON.stringify(initialPlatformState));
  }
  return database;
}

export function readSharedPlatform(): {
  revision: number;
  state: PlatformState;
} {
  const row = db()
    .prepare("SELECT revision, state FROM platform WHERE id=1")
    .get()!;
  const state = JSON.parse(String(row.state)) as PlatformState;
  const cleaned = normalizeSharedProducts(expireMessageHistory(state));
  if (cleaned !== state) {
    const revision = saveSharedPlatform(cleaned, Number(row.revision));
    if (!revision) return readSharedPlatform();
    return { revision, state: cleaned };
  }
  return { revision: Number(row.revision), state };
}

export function saveSharedPlatform(state: PlatformState, revision: number) {
  const result = db()
    .prepare(
      "UPDATE platform SET state=?, revision=revision+1 WHERE id=1 AND revision=?",
    )
    .run(
      JSON.stringify(normalizeSharedProducts(expireMessageHistory(state))),
      revision,
    );
  return Number(result.changes) === 1 ? revision + 1 : null;
}

export function loginAttemptAllowed() {
  const now = Date.now();
  db()
    .prepare(
      "INSERT INTO login_limits(id, failures, reset_at) VALUES(1, 0, ?) ON CONFLICT(id) DO UPDATE SET failures=CASE WHEN reset_at < ? THEN 0 ELSE failures END, reset_at=CASE WHEN reset_at < ? THEN excluded.reset_at ELSE reset_at END",
    )
    .run(now + 15 * 60_000, now, now);
  return (
    Number(
      db().prepare("SELECT failures FROM login_limits WHERE id=1").get()!
        .failures,
    ) < 20
  );
}
export function recordLoginFailure() {
  db().prepare("UPDATE login_limits SET failures=failures+1 WHERE id=1").run();
}

// Credentials live outside PlatformState, so workspace syncs and exports cannot expose or overwrite them.
export function guidePasswordHash(guideId: string) {
  const row = db()
    .prepare("SELECT password_hash FROM guide_credentials WHERE guide_id=?")
    .get(guideId);
  return row ? String(row.password_hash) : null;
}
export function createGuidePassword(guideId: string, passwordHash: string) {
  return (
    Number(
      db()
        .prepare(
          "INSERT OR IGNORE INTO guide_credentials(guide_id, password_hash) VALUES(?, ?)",
        )
        .run(guideId, passwordHash).changes,
    ) === 1
  );
}
export function createGuidePasswordReset(
  guideId: string,
  tokenHash: string,
  expiresAt: number,
) {
  db()
    .prepare(
      "INSERT INTO guide_password_resets(guide_id, token_hash, expires_at) VALUES(?, ?, ?) ON CONFLICT(guide_id) DO UPDATE SET token_hash=excluded.token_hash, expires_at=excluded.expires_at",
    )
    .run(guideId, tokenHash, expiresAt);
}
export function guidePasswordResetId(tokenHash: string) {
  const row = db()
    .prepare(
      "SELECT guide_id FROM guide_password_resets WHERE token_hash=? AND expires_at>?",
    )
    .get(tokenHash, Date.now());
  return row ? String(row.guide_id) : null;
}
export function consumeGuidePasswordReset(
  tokenHash: string,
  guideId: string,
  passwordHash: string,
) {
  const database = db();
  database.exec("BEGIN IMMEDIATE");
  try {
    if (
      guidePasswordResetId(tokenHash) !== guideId ||
      !readSharedPlatform().state.guides.some(
        (guide) => guide.id === guideId && guide.status === "approved",
      )
    ) {
      database.exec("ROLLBACK");
      return false;
    }
    database
      .prepare(
        "INSERT INTO guide_credentials(guide_id, password_hash) VALUES(?, ?) ON CONFLICT(guide_id) DO UPDATE SET password_hash=excluded.password_hash",
      )
      .run(guideId, passwordHash);
    database
      .prepare("DELETE FROM guide_password_resets WHERE guide_id=?")
      .run(guideId);
    database.exec("COMMIT");
    return true;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}
export function saveGuideApplication(
  state: PlatformState,
  revision: number,
  guideId: string,
  passwordHash: string,
) {
  const database = db();
  database.exec("BEGIN IMMEDIATE");
  try {
    const saved = saveSharedPlatform(state, revision);
    if (!saved) {
      database.exec("ROLLBACK");
      return null;
    }
    if (!createGuidePassword(guideId, passwordHash))
      throw new Error(
        "This guide account already has a password. Sign in instead.",
      );
    database.exec("COMMIT");
    return saved;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}
export function guideLoginAllowed(key: string, limit = 10) {
  const now = Date.now();
  db().prepare("DELETE FROM guide_login_limits WHERE reset_at <= ?").run(now);
  const row = db()
    .prepare(
      "INSERT INTO guide_login_limits(key, attempts, reset_at) VALUES(?, 1, ?) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1 RETURNING attempts",
    )
    .get(key, now + 15 * 60_000)!;
  return Number(row.attempts) <= limit;
}
export function clearGuideLoginAttempts(key: string) {
  db().prepare("DELETE FROM guide_login_limits WHERE key=?").run(key);
}
