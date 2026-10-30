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

type GuideAccess = Pick<
  PlatformState["guides"][number],
  "id" | "code" | "status" | "language" | "visits" | "clicks"
> & { revision: number };

/** Small access views must stay warm even when inline images exceed the full
 * snapshot cache budget. Dedicated to one DB; retains no binding or session.
 * Guide fields are unaffected by catalog normalization/message expiration, so
 * these reads neither normalize nor write the platform. Every hit still checks
 * the primary revision; authorization remains the caller's responsibility.
 */
export function createGuideAccessReader() {
  type View = {
    revision: number;
    selectedGuide: string;
    id: Map<string, GuideAccess>;
    code: Map<string, GuideAccess>;
  };
  let cached: View | undefined;
  return async (
    database: Pick<Database, "read" | "revision">,
    field: "id" | "code",
    value: string | null,
  ) => {
    const revision = await database.revision();
    let view = cached;
    if (!view || view.revision !== revision) {
      const current = await database.read();
      view = {
        revision: current.revision,
        selectedGuide: current.state.selectedGuide,
        id: new Map(),
        code: new Map(),
      };
      for (const guide of current.state.guides) {
        const access = Object.freeze({
          revision: current.revision,
          id: guide.id,
          code: guide.code,
          status: guide.status,
          language: guide.language,
          visits: guide.visits,
          clicks: guide.clicks,
        });
        view.id.set(guide.id, access);
        view.code.set(guide.code, access);
      }
      // Bound retained metadata independently of multi-megabyte image storage.
      // An older in-flight read must not replace newer authorization metadata.
      if (!cached || view.revision >= cached.revision)
        cached = view.id.size <= 5_000 ? view : undefined;
    }
    return view[field].get(value ?? view.selectedGuide) ?? null;
  };
}
