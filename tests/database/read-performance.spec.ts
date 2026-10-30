import { test, expect } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { openSqliteDatabase } from "../../src/features/platform/sqlite-database";
import { platformDatabase } from "../../src/features/platform/platform-database";
import {
  cleanSharedPlatform,
  createPlatformReadCache,
  createGuideAccessReader,
  readCleanPlatform,
} from "../../src/features/platform/shared-platform-reader";
import { normalizeSharedProducts } from "../../src/features/platform/shared-products";
import {
  expireMessageHistory,
  MESSAGE_RETENTION_MS,
} from "../../src/features/platform/message-retention";
import { initialPlatformState } from "../fixtures/platform";
import type { PlatformState } from "../../src/features/platform/store";
import type { SqlDatabase } from "../../src/features/platform/database-driver";

function fixture(
  state = cleanSharedPlatform(structuredClone(initialPlatformState)),
) {
  const sql = openSqliteDatabase(
    join(mkdtempSync(join(tmpdir(), "ixitri-read-test-")), "test.sqlite"),
    JSON.stringify(state),
  );
  const queries: string[] = [];
  let writes = 0;
  const tracked: SqlDatabase = {
    prepare(query) {
      queries.push(query);
      return sql.prepare(query);
    },
    batch(statements) {
      writes++;
      return sql.batch(statements);
    },
  };
  const database = platformDatabase(tracked);
  return { database, sql, queries, writes: () => writes };
}

test("normalization is identity-preserving across JSON round trips, including reordered linked product fields", () => {
  const state = cleanSharedPlatform(structuredClone(initialPlatformState));
  const source = state.products[0];
  const linked = {
    ...source,
    id: "LEGACY-SHOP-PRODUCT",
    slug: "legacy-url",
    shopOwner: "IX-G001",
    sourceProductId: source.id,
  };
  // Property insertion order is not a database change. Avoid stringifying large images.
  const reordered = Object.fromEntries(
    Object.entries(linked).reverse(),
  ) as typeof linked;
  const current = { ...state, products: [...state.products, reordered] };
  expect(normalizeSharedProducts(current)).toBe(current);
  expect(expireMessageHistory(current)).toBe(current);
  const roundTrip = JSON.parse(JSON.stringify(current)) as PlatformState;
  expect(cleanSharedPlatform(roundTrip)).toBe(roundTrip);
  const changed = {
    ...current,
    products: current.products.map((product) =>
      product.id === source.id
        ? {
            ...product,
            title: "Updated Marrakech Scrapbook",
            image: { ...product.image, src: "/new-cover.png" },
          }
        : product,
    ),
  };
  const normalized = normalizeSharedProducts(changed);
  expect(normalized.products.at(-1)).toMatchObject({
    id: linked.id,
    slug: linked.slug,
    title: "Updated Marrakech Scrapbook",
    image: { src: "/new-cover.png" },
  });
  expect(normalizeSharedProducts(normalized)).toBe(normalized);
});

test("normal reads never save; warm views query only the revision and cannot be mutated", async () => {
  const f = fixture();
  const view = createPlatformReadCache();
  const first = await view(f.database);
  for (let i = 0; i < 10; i++) expect(await view(f.database)).toBe(first);
  expect(f.queries.filter((sql) => sql.includes("LEFT JOIN"))).toHaveLength(1);
  expect(f.writes()).toBe(0);
  expect(Object.isFrozen(first)).toBe(true);
  expect(Object.isFrozen(first.state.products[0].image)).toBe(true);
  expect(() => {
    first.state.guides[0].name = "Leak into other requests";
  }).toThrow();
  const mutable = await readCleanPlatform(f.database);
  mutable.state.guides[0].name = "Uncommitted edit";
  expect((await view(f.database)).state.guides[0].name).not.toBe(
    "Uncommitted edit",
  );
  expect(f.writes()).toBe(0);
});

test("cache observes external writes, account suspension, and CAS conflicts", async () => {
  const f = fixture();
  const view = createPlatformReadCache();
  const first = await view(f.database);
  const external = platformDatabase(f.sql);
  const next = structuredClone(first.state);
  next.guides[0].status = "suspended";
  next.products[0].title = "Marrakech Scrapbook";
  expect(await external.save(next, first.revision)).toBe(first.revision + 1);
  expect(await f.database.save(first.state, first.revision)).toBeNull();
  const latest = await view(f.database);
  expect(latest.revision).toBe(first.revision + 1);
  expect(latest.state).toEqual(next);
  expect(latest.state.guides[0].status).toBe("suspended");
});

test("normalization and message expiry save only actual changes and preserve financial records", async () => {
  const now = Date.now();
  const state = structuredClone(initialPlatformState);
  state.sharedGuideShopInitialized = false;
  state.messages = [
    {
      id: "expires",
      date: new Date(now - MESSAGE_RETENTION_MS + 1000).toISOString(),
      title: "Notice",
      body: "Message",
      recipients: "all",
    },
  ];
  state.messageDismissals = {
    [state.guides[0].id]: { expires: state.messages[0].date },
  };
  const f = fixture(state);
  const view = createPlatformReadCache();
  const first = await view(f.database, now);
  expect(f.writes()).toBe(1);
  expect(await view(f.database, now + 999)).toBe(first);
  const expired = await view(f.database, now + 1000);
  expect(expired.state.messages).toEqual([]);
  expect(expired.state.messageDismissals).toEqual({});
  expect(f.writes()).toBe(2);
  await view(f.database, now + 1001);
  expect(f.writes()).toBe(2);
  for (const field of [
    "guides",
    "transfers",
    "saleConfirmations",
    "products",
  ] as const)
    expect(expired.state[field]).toEqual(first.state[field]);
});

test("dismissal deadlines invalidate cached views even without messages", async () => {
  const now = Date.now();
  const state = cleanSharedPlatform(structuredClone(initialPlatformState), now);
  state.messages = [];
  state.messageDismissals = {
    guide: { message: new Date(now - MESSAGE_RETENTION_MS + 1).toISOString() },
  };
  const f = fixture(state);
  const view = createPlatformReadCache();
  await view(f.database, now);
  expect((await view(f.database, now + 1)).state.messageDismissals).toEqual({});
  expect(f.writes()).toBe(1);
});

test("cleanup retries a revision conflict without overwriting a concurrent edit", async () => {
  const state = structuredClone(initialPlatformState);
  state.sharedGuideShopInitialized = false;
  const f = fixture(state);
  let raced = false;
  const database = {
    ...f.database,
    async save(next: PlatformState, revision: number) {
      if (!raced) {
        raced = true;
        const latest = await platformDatabase(f.sql).read();
        latest.state.settings.headline = "Concurrent administrator edit";
        await platformDatabase(f.sql).save(latest.state, latest.revision);
      }
      return f.database.save(next, revision);
    },
  };
  const result = await readCleanPlatform(database);
  expect(result.state.settings.headline).toBe("Concurrent administrator edit");
  expect(result.state.sharedGuideShopInitialized).toBe(true);
  expect(result.revision).toBe(3);
});

test("oversized read views fall back safely without retaining an unbounded cache", async () => {
  const state = cleanSharedPlatform(structuredClone(initialPlatformState));
  state.settings.description = "x".repeat(4_000_001);
  const f = fixture(state);
  const view = createPlatformReadCache();
  expect((await view(f.database)).state).toEqual(state);
  expect((await view(f.database)).state).toEqual(state);
  expect(f.queries.filter((sql) => sql.includes("LEFT JOIN"))).toHaveLength(2);
  expect(f.writes()).toBe(0);
});

test("image-heavy read benchmark reports work avoided without timing assertions", async () => {
  const state = cleanSharedPlatform(structuredClone(initialPlatformState));
  state.products[0].image = {
    ...state.products[0].image,
    src: "data:image/jpeg;base64," + "x".repeat(2_100_000),
  };
  const f = fixture();
  const current = await f.database.read();
  await f.database.save(state, current.revision);
  const count = 25;
  let started = performance.now();
  const coldCpu = process.cpuUsage();
  for (let i = 0; i < count; i++) await readCleanPlatform(f.database);
  const coldMs = performance.now() - started;
  const coldUsage = process.cpuUsage(coldCpu);
  const view = createPlatformReadCache();
  await view(f.database);
  const previousReads = f.queries.filter((sql) =>
    sql.includes("LEFT JOIN"),
  ).length;
  const previousWrites = f.writes();
  started = performance.now();
  const warmCpu = process.cpuUsage();
  for (let i = 0; i < count; i++) await view(f.database);
  const warmMs = performance.now() - started;
  const warmUsage = process.cpuUsage(warmCpu);
  expect(f.queries.filter((sql) => sql.includes("LEFT JOIN"))).toHaveLength(
    previousReads,
  );
  expect(f.writes()).toBe(previousWrites);
  console.log(
    JSON.stringify({
      benchmark: "2.1 MB image, 25 SQLite reads",
      coldMs,
      warmMs,
      coldCpuMs: (coldUsage.user + coldUsage.system) / 1000,
      warmCpuMs: (warmUsage.user + warmUsage.system) / 1000,
      warmSnapshotReads: 0,
      warmWrites: 0,
    }),
  );
});

test("guide access stays warm for oversized snapshots without retaining private data or writing cleanup", async () => {
  const state = structuredClone(initialPlatformState);
  state.sharedGuideShopInitialized = false;
  state.settings.description = "x".repeat(4_000_001);
  const f = fixture(state);
  const access = createGuideAccessReader();
  const first = await access(f.database, "code", state.guides[0].code);
  expect(first).toEqual({
    revision: 1,
    id: state.guides[0].id,
    code: state.guides[0].code,
    status: state.guides[0].status,
    language: state.guides[0].language,
    visits: state.guides[0].visits,
    clicks: state.guides[0].clicks,
  });
  expect(Object.isFrozen(first)).toBe(true);
  for (let i = 0; i < 10; i++)
    expect(await access(f.database, "id", state.guides[0].id)).toBe(first);
  expect(await access(f.database, "id", null)).toBe(first);
  expect(await access(f.database, "code", "GUIDE_UNKNOWN")).toBeNull();
  expect(f.queries.filter((sql) => sql.includes("LEFT JOIN"))).toHaveLength(1);
  expect(f.writes()).toBe(0);
});

test("guide access invalidates approval, codes, selection and baseline counters on revision changes", async () => {
  const f = fixture();
  const access = createGuideAccessReader();
  const first = await access(f.database, "id", null);
  const next = await f.database.read();
  next.state.guides[0].status = "suspended";
  next.state.guides[0].code = "GUIDE_CHANGED";
  next.state.guides[0].visits += 7;
  next.state.selectedGuide = next.state.guides[1].id;
  await f.database.save(next.state, next.revision);
  expect(await access(f.database, "code", first!.code)).toBeNull();
  expect(await access(f.database, "code", "GUIDE_CHANGED")).toMatchObject({
    status: "suspended",
    visits: first!.visits + 7,
    revision: next.revision + 1,
  });
  expect(await access(f.database, "id", null)).toMatchObject({
    id: next.state.selectedGuide,
  });
});

test("an older in-flight guide read cannot replace newer approval metadata", async () => {
  const f = fixture();
  const access = createGuideAccessReader();
  let release!: () => void;
  let captured!: () => void;
  const capturedRead = new Promise<void>((resolve) => {
    captured = resolve;
  });
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  let first = true;
  const database = {
    revision: f.database.revision,
    async read() {
      const current = await f.database.read();
      if (first) {
        first = false;
        captured();
        await hold;
      }
      return current;
    },
  };
  const old = access(database, "id", null);
  await capturedRead;
  const next = await f.database.read();
  next.state.guides[0].status = "suspended";
  await f.database.save(next.state, next.revision);
  const latest = await access(database, "id", null);
  expect(latest?.status).toBe("suspended");
  release();
  await old;
  expect(await access(database, "id", null)).toBe(latest);
});
