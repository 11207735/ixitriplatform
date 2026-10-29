import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import type {
  SqlDatabase,
  SqlStatement,
  SqlValue,
  SqlResult,
} from "./database-driver";

/** Node-only adapter. This module is loaded only for explicit SQLite development. */
export function openSqliteDatabase(path: string, seed: string): SqlDatabase {
  mkdirSync(dirname(resolve(path)), { recursive: true, mode: 0o700 });
  const database = new DatabaseSync(resolve(path));
  database.exec(
    "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;",
  );
  database.exec("BEGIN IMMEDIATE");
  try {
    database.exec(
      readFileSync(resolve("migrations/0001_legacy_schema.sql"), "utf8"),
    );
    const columns = database.prepare("PRAGMA table_info(platform)").all();
    if (!columns.some((column) => column.name === "write_token"))
      database.exec(
        readFileSync(resolve("migrations/0002_chunked_snapshots.sql"), "utf8"),
      );
    database.exec(
      readFileSync(resolve("migrations/0003_guide_traffic.sql"), "utf8"),
    );
    database.exec(
      readFileSync(resolve("migrations/0004_guide_likes.sql"), "utf8"),
    );
    database
      .prepare(
        "INSERT OR IGNORE INTO platform(id, revision, state) VALUES(1, 1, ?)",
      )
      .run(seed);
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    database.close();
    throw error;
  }

  class Statement implements SqlStatement {
    constructor(
      readonly sql: string,
      readonly values: SqlValue[] = [],
    ) {}
    bind(...values: SqlValue[]) {
      return new Statement(this.sql, values);
    }
    execute(): SqlResult {
      const statement = database.prepare(this.sql);
      // all() handles SELECT and INSERT/UPDATE/DELETE RETURNING alike.
      const results = statement.all(...this.values);
      const changes = Number(
        database.prepare("SELECT changes() AS n").get()!.n,
      );
      return { results, meta: { changes }, success: true };
    }
    async all<T = Record<string, unknown>>() {
      return this.execute() as SqlResult<T>;
    }
    async run() {
      return this.execute();
    }
  }
  return {
    prepare: (sql) => new Statement(sql),
    async batch(statements) {
      // No await while the connection owns the transaction: Node requests cannot interleave.
      database.exec("BEGIN IMMEDIATE");
      try {
        const results = statements.map((statement) =>
          (statement as Statement).execute(),
        );
        database.exec("COMMIT");
        return results;
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
    },
  };
}
