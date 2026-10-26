import "server-only";
import { normalizeSharedProducts } from "./shared-products";
import { expireMessageHistory } from "./message-retention";
import { initialPlatformState } from "./initial-state";
import type { PlatformState } from "./store";
import type { SqlDatabase } from "./database-driver";
import { platformDatabase } from "./platform-database";

function workersRuntime() {
  return (
    typeof navigator !== "undefined" &&
    navigator.userAgent === "Cloudflare-Workers"
  );
}
export function sharedStorageEnabled() {
  return (
    workersRuntime() ||
    ["sqlite", "d1"].includes(process.env.IXITRI_SHARED_STORAGE ?? "")
  );
}
let localDatabase: Promise<ReturnType<typeof platformDatabase>> | undefined;
async function db() {
  // A Worker must never silently fall back to its ephemeral filesystem, including
  // when a developer's .env.local still selects SQLite during a vinext build.
  if (workersRuntime() || process.env.IXITRI_SHARED_STORAGE === "d1") {
    const { env } = await import(
      /* webpackIgnore: true */ "cloudflare:workers"
    );
    const binding = env.DB as SqlDatabase | undefined;
    if (!binding) throw new Error("Cloudflare D1 DB binding is missing.");
    // Do not cache request-scoped bindings or sessions at module scope.
    return platformDatabase(binding);
  }
  if (!sharedStorageEnabled())
    throw new Error("Shared storage is not configured.");
  if (process.env.VERCEL)
    throw new Error("SQLite requires a persistent Node.js server.");
  localDatabase ??= import("./sqlite-database").then(({ openSqliteDatabase }) =>
    platformDatabase(
      openSqliteDatabase(
        process.env.IXITRI_DATABASE_PATH || "data/platform.sqlite",
        JSON.stringify(initialPlatformState),
      ),
    ),
  );
  return localDatabase;
}
const clean = (state: PlatformState) =>
  normalizeSharedProducts(expireMessageHistory(state));
export async function readSharedPlatform(): Promise<{
  revision: number;
  state: PlatformState;
}> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const database = await db();
    const current = await database.read();
    const state = clean(current.state);
    if (state === current.state) return current;
    const revision = await database.save(state, current.revision);
    if (revision) return { revision, state };
  }
  throw new Error("The workspace is busy. Please retry.");
}
export async function saveSharedPlatform(
  state: PlatformState,
  revision: number,
) {
  return (await db()).save(clean(state), revision);
}
export async function loginAttemptAllowed() {
  return (await db()).loginAllowed();
}
export async function recordLoginFailure() {
  return (await db()).recordFailure();
}
export async function guidePasswordHash(id: string) {
  return (await db()).passwordHash(id);
}
export async function createGuidePassword(id: string, hash: string) {
  return (await db()).createPassword(id, hash);
}
export async function createGuidePasswordReset(
  id: string,
  hash: string,
  expires: number,
) {
  return (await db()).createReset(id, hash, expires);
}
export async function guidePasswordResetId(hash: string) {
  return (await db()).resetId(hash);
}
export async function consumeGuidePasswordReset(
  hash: string,
  id: string,
  password: string,
) {
  return (await db()).consumeReset(hash, id, password);
}
export async function saveGuideApplication(
  state: PlatformState,
  revision: number,
  guideId: string,
  passwordHash: string,
) {
  return (await db()).save(clean(state), revision, {
    guideId,
    hash: passwordHash,
  });
}
export async function guideLoginAllowed(key: string, limit = 10) {
  return (await db()).guideAllowed(key, limit);
}
export async function clearGuideLoginAttempts(key: string) {
  return (await db()).clearAttempts(key);
}
