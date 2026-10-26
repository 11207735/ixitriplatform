/** Vite's Workers-only replacement for the persistent Node SQLite adapter. */
export function openSqliteDatabase(): never {
  throw new Error(
    "SQLite is unavailable in Workers. Configure the D1 DB binding.",
  );
}
