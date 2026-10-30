import "server-only";
import {
  cleanSharedPlatform as clean,
  createPlatformReadCache,
  createGuideAccessReader,
  readCleanPlatform,
} from "./shared-platform-reader";
import { emptyPlatformState } from "./empty-state";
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
        JSON.stringify(emptyPlatformState),
      ),
    ),
  );
  return localDatabase;
}
export async function readSharedPlatform(): Promise<{
  revision: number;
  state: PlatformState;
}> {
  return readCleanPlatform(await db());
}
// This module serves exactly one configured DB. Keep mutable write paths above
// separate from these recursively frozen, revision-validated read-only views.
const readView = createPlatformReadCache();
export async function readSharedPlatformView() {
  return readView(await db());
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
export async function readGuideTraffic(guideId: string) {
  return (await db()).traffic(guideId);
}
const readAccess = createGuideAccessReader();
export async function readGuideAccess(
  field: "id" | "code",
  value: string | null,
) {
  return readAccess(await db(), field, value);
}
export async function readTrafficTotals() {
  return (await db()).trafficTotals();
}
export async function readGuideLikes(guideId: string, visitorId: string) {
  return (await db()).likes(guideId, visitorId);
}
export async function setGuideLike(
  guideId: string,
  visitorId: string,
  liked: boolean,
  revision: number,
) {
  return (await db()).setLike(guideId, visitorId, liked, revision);
}
export async function recordGuideTraffic(
  guideId: string,
  kind: "visit" | "click",
  eventId: string,
  revision: number,
) {
  return (await db()).recordTraffic(guideId, kind, eventId, revision);
}
