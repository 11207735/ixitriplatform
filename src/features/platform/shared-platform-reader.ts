import type { platformDatabase } from "./platform-database";
import type { PlatformState } from "./store";
import { normalizeSharedProducts } from "./shared-products";
import {
  expireMessageHistory,
  MESSAGE_RETENTION_MS,
} from "./message-retention";

type Database = Pick<
  ReturnType<typeof platformDatabase>,
  "read" | "save" | "revision"
>;
export const cleanSharedPlatform = (state: PlatformState, now = Date.now()) =>
  normalizeSharedProducts(expireMessageHistory(state, now));

/** Mutable snapshots for write operations; cleanup retains optimistic concurrency. */
export async function readCleanPlatform(database: Database, now = Date.now()) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const current = await database.read();
    const state = cleanSharedPlatform(current.state, now);
    if (state === current.state) return current;
    const revision = await database.save(state, current.revision);
    if (revision) return { revision, state };
  }
  throw new Error("The workspace is busy. Please retry.");
}

// One snapshot per configured database, bounded to ~8 MB of string storage plus
// object overhead. Large states still work but fall back to uncached reads.
const maxCachedCharacters = 4_000_000;
function freezeAndCount(value: unknown): number {
  if (typeof value === "string") return value.length;
  if (!value || typeof value !== "object") return 0;
  let characters = 0;
  for (const entry of Object.values(value)) characters += freezeAndCount(entry);
  Object.freeze(value);
  return characters;
}
function nextExpiration(state: PlatformState) {
  let deadline = Infinity;
  const include = (date: string) => {
    const time = Date.parse(date) + MESSAGE_RETENTION_MS;
    if (Number.isFinite(time)) deadline = Math.min(deadline, time);
  };
  state.messages.forEach((message) => include(message.date));
  for (const entries of Object.values(state.messageDismissals ?? {}))
    Object.values(entries).forEach(include);
  return deadline;
}

/** Read-only views only. Never caches a binding, session, promise, or credentials.
 * The caller must dedicate this cache to one database. Every hit checks the live
 * primary revision; authentication and authorization still run on each request.
 */
export function createPlatformReadCache() {
  let cached: Awaited<ReturnType<typeof readCleanPlatform>> | undefined;
  let expires = 0;
  return async (database: Database, now = Date.now()) => {
    const revision = await database.revision();
    if (cached?.revision === revision && now < expires) return cached;
    const current = await readCleanPlatform(database, now);
    const characters = freezeAndCount(current.state);
    Object.freeze(current);
    // An older in-flight read must never replace a newer cached revision.
    if (!cached || current.revision >= cached.revision) {
      cached = characters <= maxCachedCharacters ? current : undefined;
      expires = nextExpiration(current.state);
    }
    return current;
  };
}
