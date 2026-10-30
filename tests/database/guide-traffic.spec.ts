import { test, expect } from "@playwright/test";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir, release } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { platformDatabase } from "../../src/features/platform/platform-database";
import { createGuideAccessReader } from "../../src/features/platform/shared-platform-reader";
import { openSqliteDatabase } from "../../src/features/platform/sqlite-database";
import type { SqlDatabase } from "../../src/features/platform/database-driver";
import { initialPlatformState } from "../fixtures/platform";
import {
  isOutboundNavigation,
  speculativeTraffic,
  previewTraffic,
} from "../../src/features/storefront/traffic-requests";

for (const engine of ["sqlite", "d1"] as const) {
  test.describe(`guide traffic: ${engine}`, () => {
    test.skip(
      engine === "d1" &&
        process.platform === "darwin" &&
        Number(release().split(".")[0]) < 22,
      "workerd requires macOS >=13.5; execute D1 tests on a supported host",
    );
    let runtime: Miniflare | undefined;
    let database: SqlDatabase;
    let store: ReturnType<typeof platformDatabase>;
    test.beforeEach(async () => {
      if (engine === "d1") {
        runtime = new Miniflare(
          convertV4MiniflareOptions({
            modules: true,
            script:
              'export default { fetch() { return new Response("isolated traffic test"); } };',
            compatibilityDate: "2026-10-25",
            d1Databases: ["DB"],
          }),
        );
        const d1 = await runtime.getD1Database("DB");
        for (const file of [
          "0001_legacy_schema.sql",
          "0002_chunked_snapshots.sql",
          "0003_guide_traffic.sql",
        ]) {
          for (const sql of readFileSync(join("migrations", file), "utf8")
            .replace(/--[^\n]*/g, "")
            .split(";")
            .map((s) => s.trim())
            .filter(Boolean))
            await d1.prepare(sql).run();
        }
        await d1
          .prepare("INSERT INTO platform(id, revision, state) VALUES(1,1,?)")
          .bind(JSON.stringify(initialPlatformState))
          .run();
        database = d1 as unknown as SqlDatabase;
      } else {
        database = openSqliteDatabase(
          join(mkdtempSync(join(tmpdir(), "ixitri-traffic-")), "test.sqlite"),
          JSON.stringify(initialPlatformState),
        );
      }
      store = platformDatabase(database);
    });
    test.afterEach(async () => {
      await runtime?.dispose();
      runtime = undefined;
    });

    test("atomic duplicate receipts count once, survive reopening and cannot change financial records", async () => {
      const before = await store.read();
      const id = before.state.guides[0].id;
      const eventId = randomUUID();
      expect(await store.traffic(id)).toEqual({ visits: 0, clicks: 0 });
      const outcomes = await Promise.all(
        Array.from({ length: 8 }, () =>
          store.recordTraffic(id, "visit", eventId, before.revision),
        ),
      );
      expect(outcomes.every(Boolean)).toBe(true);
      await store.recordTraffic(id, "click", randomUUID(), before.revision);
      await store.recordTraffic(
        "another-guide",
        "visit",
        randomUUID(),
        before.revision,
      );
      expect(await platformDatabase(database).traffic(id)).toEqual({
        visits: 1,
        clicks: 1,
      });
      expect(await store.traffic("another-guide")).toEqual({
        visits: 1,
        clicks: 0,
      });
      expect(await store.read()).toEqual(before);
      expect(await store.save(before.state, before.revision)).toBe(
        before.revision + 1,
      );
      expect(await store.traffic(id)).toEqual({ visits: 1, clicks: 1 });
      expect((await store.read()).state).toEqual(before.state);
    });

    test("stale authorization cannot record; retry succeeds without snapshot writes or full reads", async () => {
      const before = await store.read();
      const id = before.state.guides[0].id;
      const eventId = randomUUID();
      await store.save(before.state, before.revision);
      expect(
        await store.recordTraffic(id, "visit", eventId, before.revision),
      ).toBe(false);
      expect(await store.traffic(id)).toEqual({ visits: 0, clicks: 0 });
      const queries: string[] = [];
      const observed = platformDatabase({
        prepare(sql) {
          queries.push(sql);
          return database.prepare(sql);
        },
        // D1 proxy methods are not copied by object spread. Keep the real atomic batch.
        batch(statements) {
          return database.batch(statements);
        },
      });
      expect(
        await observed.recordTraffic(id, "visit", eventId, before.revision + 1),
      ).toBe(true);
      expect(await observed.traffic(id)).toEqual({ visits: 1, clicks: 0 });
      for (const query of queries) {
        expect(query).not.toMatch(
          /platform_state_chunks|SELECT p\.revision|UPDATE platform SET/,
        );
      }
      expect(await store.revision()).toBe(before.revision + 1);
    });

    test("a failed aggregate write rolls back its receipt so a retry records exactly once", async () => {
      const before = await store.read();
      const id = before.state.guides[0].id;
      const eventId = randomUUID();
      await database
        .prepare(
          `CREATE TRIGGER reject_traffic BEFORE INSERT ON guide_traffic
        BEGIN SELECT RAISE(ABORT, 'traffic-rejected'); END`,
        )
        .run();
      await expect(
        store.recordTraffic(id, "visit", eventId, before.revision),
      ).rejects.toThrow();
      expect(await store.traffic(id)).toEqual({ visits: 0, clicks: 0 });
      const receipts = await database
        .prepare("SELECT event_id FROM guide_traffic_receipts WHERE event_id=?")
        .bind(eventId)
        .all();
      expect(receipts.results).toEqual([]);
      await database.prepare("DROP TRIGGER reject_traffic").run();
      expect(
        await store.recordTraffic(id, "visit", eventId, before.revision),
      ).toBe(true);
      expect(
        await store.recordTraffic(id, "visit", eventId, before.revision),
      ).toBe(true);
      expect(await store.traffic(id)).toEqual({ visits: 1, clicks: 0 });
      expect(await store.read()).toEqual(before);
    });

    test("guide access projects only counters and observes approval changes on the current revision", async () => {
      const readAccess = createGuideAccessReader();
      const before = await store.read();
      const guide = before.state.guides[0];
      const first = await readAccess(store, "code", guide.code);
      expect(first).toEqual({
        revision: before.revision,
        id: guide.id,
        code: guide.code,
        status: guide.status,
        language: guide.language,
        visits: guide.visits,
        clicks: guide.clicks,
      });
      expect(await readAccess(store, "id", guide.id)).toBe(first);
      before.state.guides[0].status = "suspended";
      await store.save(before.state, before.revision);
      expect(await readAccess(store, "id", guide.id)).toMatchObject({
        status: "suspended",
        revision: before.revision + 1,
      });
      expect(await readAccess(store, "code", "GUIDE_UNKNOWN")).toBeNull();
    });
  });
}

test("only HTML browser navigations count as outbound clicks", () => {
  const navigation = {
    Accept: "text/html,application/xhtml+xml",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-User": "?1",
  };
  expect(
    isOutboundNavigation(
      new Request("https://shop.test/out/product", { headers: navigation }),
    ),
  ).toBe(true);
  // Legacy mobile browsers may omit Fetch Metadata; native HTML navigation still works.
  expect(
    isOutboundNavigation(
      new Request("https://shop.test/out/product", {
        headers: { Accept: "text/html" },
      }),
    ),
  ).toBe(true);
  for (const headers of [
    { ...navigation, Purpose: "prefetch" },
    { ...navigation, "Sec-Purpose": "prefetch;prerender" },
    { ...navigation, "Next-Router-Prefetch": "1" },
    { ...navigation, RSC: "1" },
    { ...navigation, "User-Agent": "Googlebot" },
    { ...navigation, "Sec-Fetch-Mode": "cors", "Sec-Fetch-Dest": "empty" },
    { Accept: "*/*" },
  ])
    expect(
      isOutboundNavigation(
        new Request("https://shop.test/out/product", { headers }),
      ),
    ).toBe(false);
  expect(
    isOutboundNavigation(
      new Request("https://shop.test/out/product", {
        method: "HEAD",
        headers: navigation,
      }),
    ),
  ).toBe(false);
  expect(
    speculativeTraffic(
      new Request("https://shop.test", {
        headers: { "Next-Router-Segment-Prefetch": "/r/code" },
      }),
    ),
  ).toBe(true);
});

test("only same-host preview referrers exclude ordinary traffic", () => {
  for (const [referer, expected] of [
    ["https://shop.test/preview/shops/IX-G001", true],
    ["https://shop.test/r/GUIDE_ABDE", false],
    ["https://elsewhere.test/preview/shops/IX-G001", false],
    ["invalid", false],
  ] as const)
    expect(
      previewTraffic(
        new Request("https://shop.test/out/product", {
          headers: { Host: "shop.test", Referer: referer },
        }),
      ),
    ).toBe(expected);
});
