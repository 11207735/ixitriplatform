import type { PlatformState } from "./store";
import {
  splitSnapshot,
  type SqlDatabase,
  type SqlValue,
} from "./database-driver";

/** Shared SQL for SQLite and D1. Never holds a transaction open across network calls. */
export function platformDatabase(database: SqlDatabase) {
  const statement = (sql: string, ...values: SqlValue[]) =>
    database.prepare(sql).bind(...values);
  async function first<T>(sql: string, ...values: SqlValue[]) {
    return (await statement(sql, ...values).all<T>()).results[0] ?? null;
  }
  async function read() {
    // One SQL statement gives a consistent snapshot even during concurrent writes.
    const { results } = await statement(`SELECT p.revision,
      CASE WHEN c.part IS NULL OR c.part=1 THEN p.state ELSE NULL END AS state,
      c.part, c.content
      FROM platform p LEFT JOIN platform_state_chunks c ON c.platform_id=p.id
      WHERE p.id=1 ORDER BY c.part`).all<{
      revision: number;
      state: string | null;
      part: number | null;
      content: string | null;
    }>();
    if (!results.length)
      throw new Error(
        "Database is empty. Import a verified snapshot before serving requests.",
      );
    const parts = [results[0].state ?? ""];
    for (const [index, row] of results.entries()) {
      if (row.part !== null) {
        if (row.part !== index + 1)
          throw new Error("Database snapshot has missing chunks.");
        parts.push(row.content ?? "");
      }
    }
    return {
      revision: Number(results[0].revision),
      state: JSON.parse(parts.join("")) as PlatformState,
    };
  }
  async function revision() {
    const row = await first<{ revision: number }>(
      "SELECT revision FROM platform WHERE id=1",
    );
    if (!row)
      throw new Error(
        "Database is empty. Import a verified snapshot before serving requests.",
      );
    return Number(row.revision);
  }
  async function save(
    state: PlatformState,
    revision: number,
    credential?: { guideId: string; hash: string },
  ) {
    if (
      !Number.isSafeInteger(revision) ||
      revision < 1 ||
      revision >= Number.MAX_SAFE_INTEGER
    )
      throw new Error("Invalid database revision.");
    const raw = JSON.stringify(state);
    if (new TextEncoder().encode(raw).length > 24_000_000)
      throw new Error("The workspace exceeds the 24 MB storage limit.");
    const chunks = splitSnapshot(raw);
    const token = crypto.randomUUID();
    const guard =
      "EXISTS(SELECT 1 FROM platform WHERE id=1 AND revision=? AND write_token=?)";
    const statements = [
      statement(
        "UPDATE platform SET state=?, revision=revision+1, write_token=? WHERE id=1 AND revision=?",
        chunks[0],
        token,
        revision,
      ),
      statement(
        `DELETE FROM platform_state_chunks WHERE platform_id=1 AND ${guard}`,
        revision + 1,
        token,
      ),
      ...chunks
        .slice(1)
        .map((chunk, index) =>
          statement(
            `INSERT INTO platform_state_chunks(platform_id, part, content) SELECT 1, ?, ? WHERE ${guard}`,
            index + 1,
            chunk,
            revision + 1,
            token,
          ),
        ),
    ];
    // A duplicate credential is an error: D1/SQLite rolls back the entire snapshot.
    if (credential)
      statements.push(
        statement(
          `INSERT INTO guide_credentials(guide_id, password_hash) SELECT ?, ? WHERE ${guard}`,
          credential.guideId,
          credential.hash,
          revision + 1,
          token,
        ),
      );
    const results = await database.batch(statements);
    return results[0].meta.changes === 1 ? revision + 1 : null;
  }
  async function passwordHash(id: string) {
    return (
      (
        await first<{ password_hash: string }>(
          "SELECT password_hash FROM guide_credentials WHERE guide_id=?",
          id,
        )
      )?.password_hash ?? null
    );
  }
  async function createPassword(id: string, hash: string) {
    return (
      (
        await statement(
          "INSERT OR IGNORE INTO guide_credentials(guide_id, password_hash) VALUES(?, ?)",
          id,
          hash,
        ).run()
      ).meta.changes === 1
    );
  }
  async function createReset(id: string, hash: string, expires: number) {
    await statement(
      "INSERT INTO guide_password_resets(guide_id, token_hash, expires_at) VALUES(?, ?, ?) ON CONFLICT(guide_id) DO UPDATE SET token_hash=excluded.token_hash, expires_at=excluded.expires_at",
      id,
      hash,
      expires,
    ).run();
  }
  async function resetId(hash: string) {
    return (
      (
        await first<{ guide_id: string }>(
          "SELECT guide_id FROM guide_password_resets WHERE token_hash=? AND expires_at>?",
          hash,
          Date.now(),
        )
      )?.guide_id ?? null
    );
  }
  async function consumeReset(hash: string, id: string, password: string) {
    const current = await read();
    if (
      !current.state.guides.some(
        (guide) => guide.id === id && guide.status === "approved",
      )
    )
      return false;
    // The revision check prevents a concurrent suspension/profile change from authorizing a reset.
    const results = await database.batch([
      statement(
        `INSERT INTO guide_credentials(guide_id, password_hash)
        SELECT ?, ? WHERE EXISTS(SELECT 1 FROM guide_password_resets WHERE guide_id=? AND token_hash=? AND expires_at>?)
        AND EXISTS(SELECT 1 FROM platform WHERE id=1 AND revision=?)
        ON CONFLICT(guide_id) DO UPDATE SET password_hash=excluded.password_hash`,
        id,
        password,
        id,
        hash,
        Date.now(),
        current.revision,
      ),
      statement(
        "DELETE FROM guide_password_resets WHERE guide_id=? AND token_hash=? AND changes()=1",
        id,
        hash,
      ),
    ]);
    return results[0].meta.changes === 1;
  }
  async function loginAllowed() {
    const now = Date.now();
    const row = await first<{ failures: number }>(
      `INSERT INTO login_limits(id, failures, reset_at) VALUES(1, 0, ?)
      ON CONFLICT(id) DO UPDATE SET failures=CASE WHEN reset_at<=? THEN 0 ELSE failures END,
      reset_at=CASE WHEN reset_at<=? THEN excluded.reset_at ELSE reset_at END RETURNING failures`,
      now + 900_000,
      now,
      now,
    );
    return Number(row!.failures) < 20;
  }
  async function recordFailure() {
    await statement(
      "UPDATE login_limits SET failures=failures+1 WHERE id=1",
    ).run();
  }
  async function guideAllowed(key: string, limit = 10) {
    const now = Date.now();
    const results = await database.batch([
      statement("DELETE FROM guide_login_limits WHERE reset_at<=?", now),
      statement(
        "INSERT INTO guide_login_limits(key, attempts, reset_at) VALUES(?, 1, ?) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1 RETURNING attempts",
        key,
        now + 900_000,
      ),
    ]);
    return Number(results[1].results[0].attempts) <= limit;
  }
  async function clearAttempts(key: string) {
    await statement("DELETE FROM guide_login_limits WHERE key=?", key).run();
  }
  async function traffic(guideId: string) {
    const row = await first<{ visits: number; clicks: number }>(
      "SELECT visits, clicks FROM guide_traffic WHERE guide_id=?",
      guideId,
    );
    return {
      visits: Number(row?.visits ?? 0),
      clicks: Number(row?.clicks ?? 0),
    };
  }
  async function trafficTotals() {
    const row = await first<{ visits: number; clicks: number }>(
      "SELECT COALESCE(SUM(visits),0) AS visits, COALESCE(SUM(clicks),0) AS clicks FROM guide_traffic",
    );
    return {
      visits: Number(row?.visits ?? 0),
      clicks: Number(row?.clicks ?? 0),
    };
  }
  async function recordTraffic(
    guideId: string,
    kind: "visit" | "click",
    eventId: string,
    expectedRevision: number,
  ) {
    const now = Date.now();
    // One atomic batch: retries cannot double count, and snapshot saves cannot
    // overwrite traffic. The revision guard rechecks the authorization view.
    const results = await database.batch([
      statement("DELETE FROM guide_traffic_receipts WHERE expires_at<=?", now),
      statement(
        `INSERT OR IGNORE INTO guide_traffic_receipts(event_id, expires_at)
         SELECT ?, ? WHERE EXISTS(SELECT 1 FROM platform WHERE id=1 AND revision=?)`,
        eventId,
        now + 86_400_000,
        expectedRevision,
      ),
      statement(
        `INSERT INTO guide_traffic(guide_id, visits, clicks)
         SELECT ?, ?, ? WHERE changes()=1
         ON CONFLICT(guide_id) DO UPDATE SET
           visits=visits+excluded.visits, clicks=clicks+excluded.clicks`,
        guideId,
        kind === "visit" ? 1 : 0,
        kind === "click" ? 1 : 0,
      ),
    ]);
    return (
      results[1].meta.changes === 1 || (await revision()) === expectedRevision
    );
  }
  async function likes(guideId: string, visitorId: string) {
    const row = await first<{ likes: number; liked: number }>(
      `SELECT COALESCE((SELECT likes FROM guide_like_totals WHERE guide_id=?),0) AS likes,
       EXISTS(SELECT 1 FROM guide_likes WHERE guide_id=? AND visitor_id=?) AS liked`,
      guideId,
      guideId,
      visitorId,
    );
    return { likes: Number(row?.likes ?? 0), liked: !!row?.liked };
  }
  async function setLike(
    guideId: string,
    visitorId: string,
    liked: boolean,
    expectedRevision: number,
  ) {
    // Desired-state writes are idempotent, including concurrent duplicate clicks.
    // The receipt mutation and aggregate update share one atomic D1 transaction.
    const mutation = liked
      ? statement(
          `INSERT OR IGNORE INTO guide_likes(guide_id, visitor_id, created_at)
          SELECT ?, ?, ? WHERE EXISTS(SELECT 1 FROM platform WHERE id=1 AND revision=?)`,
          guideId,
          visitorId,
          Date.now(),
          expectedRevision,
        )
      : statement(
          `DELETE FROM guide_likes WHERE guide_id=? AND visitor_id=?
          AND EXISTS(SELECT 1 FROM platform WHERE id=1 AND revision=?)`,
          guideId,
          visitorId,
          expectedRevision,
        );
    await database.batch([
      mutation,
      statement(
        `INSERT INTO guide_like_totals(guide_id, likes)
        SELECT ?, ? WHERE changes()=1
        ON CONFLICT(guide_id) DO UPDATE SET likes=MAX(0, likes+?)`,
        guideId,
        liked ? 1 : 0,
        liked ? 1 : -1,
      ),
    ]);
    return (await revision()) === expectedRevision;
  }
  return {
    read,
    revision,
    save,
    passwordHash,
    createPassword,
    createReset,
    resetId,
    consumeReset,
    loginAllowed,
    recordFailure,
    guideAllowed,
    clearAttempts,
    traffic,
    trafficTotals,
    recordTraffic,
    likes,
    setLike,
  };
}
