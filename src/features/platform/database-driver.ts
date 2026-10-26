/** A small subset of the Workers D1 binding, also implemented by local SQLite. */
export type SqlValue = string | number | null;
export type SqlResult<T = Record<string, unknown>> = {
  results: T[];
  meta: { changes: number };
  success: boolean;
};
export interface SqlStatement {
  bind(...values: SqlValue[]): SqlStatement;
  all<T = Record<string, unknown>>(): Promise<SqlResult<T>>;
  run(): Promise<SqlResult>;
}
export interface SqlDatabase {
  prepare(sql: string): SqlStatement;
  /** Every batch must commit completely or roll back completely. */
  batch(statements: SqlStatement[]): Promise<SqlResult[]>;
}

export const snapshotChunkLength = 12_000;
export function splitSnapshot(state: string) {
  // Avoid splitting UTF-16 surrogate pairs without allocating an array per character.
  // At most 48 KB UTF-8 per chunk, below D1 row and SQL import limits.
  const chunks: string[] = [];
  for (let start = 0; start < state.length;) {
    let end = Math.min(start + snapshotChunkLength, state.length);
    const last = state.charCodeAt(end - 1);
    if (end < state.length && last >= 0xd800 && last <= 0xdbff) end--;
    chunks.push(state.slice(start, end));
    start = end;
  }
  return chunks.length ? chunks : [""];
}
