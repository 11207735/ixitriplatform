import { test, expect } from "@playwright/test";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir, release } from "node:os";
import { join } from "node:path";

import { platformDatabase } from "../../src/features/platform/platform-database";
import { openSqliteDatabase } from "../../src/features/platform/sqlite-database";
import type { SqlDatabase } from "../../src/features/platform/database-driver";
import { initialPlatformState } from "../fixtures/platform";
import { publicCounts } from "../../src/features/storefront/public-counts";

for (const engine of ["sqlite", "d1"] as const) {
  test.describe(`guide likes: ${engine}`, () => {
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
          "0004_guide_likes.sql",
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

    test("concurrent Likes are idempotent per browser and guide, persist, and never change the snapshot or real traffic", async () => {
      const before = await store.read();
      const guide = before.state.guides[0].id;
      const other = before.state.guides[1].id;
      expect(await store.likes(guide, "visitor-one")).toEqual({
        likes: 0,
        liked: false,
      });
      await Promise.all(
        Array.from({ length: 8 }, () =>
          store.setLike(guide, "visitor-one", true, before.revision),
        ),
      );
      expect(
        await platformDatabase(database).likes(guide, "visitor-one"),
      ).toEqual({ likes: 1, liked: true });
      expect(await store.likes(guide, "visitor-two")).toEqual({
        likes: 1,
        liked: false,
      });
      await store.setLike(guide, "visitor-two", true, before.revision);
      await store.setLike(other, "visitor-one", true, before.revision);
      expect(await store.likes(guide, "visitor-one")).toEqual({
        likes: 2,
        liked: true,
      });
      expect(await store.likes(other, "visitor-one")).toEqual({
        likes: 1,
        liked: true,
      });
      await Promise.all(
        Array.from({ length: 8 }, () =>
          store.setLike(guide, "visitor-one", false, before.revision),
        ),
      );
      expect(await store.likes(guide, "visitor-one")).toEqual({
        likes: 1,
        liked: false,
      });
      await store.setLike(guide, "visitor-two", false, before.revision);
      await store.setLike(guide, "visitor-two", false, before.revision);
      expect(await store.likes(guide, "visitor-two")).toEqual({
        likes: 0,
        liked: false,
      });
      expect(await store.read()).toEqual(before);
      expect(await store.traffic(guide)).toEqual({ visits: 0, clicks: 0 });
      expect(publicCounts(0, 0)).toEqual({ likes: 844, views: 1200 });
      expect(publicCounts(2, 1)).toEqual({ likes: 846, views: 1201 });
      expect(publicCounts(-1, -3)).toEqual({ likes: 844, views: 1200 });
    });

    test("stale authorization cannot like or unlike; additive tables and normal snapshot writes preserve all genuine data", async () => {
      const before = await store.read();
      const id = before.state.guides[0].id;
      await store.setLike(id, "visitor", true, before.revision);
      await store.save(before.state, before.revision);
      expect(await store.setLike(id, "visitor", false, before.revision)).toBe(
        false,
      );
      expect(await store.likes(id, "visitor")).toEqual({
        likes: 1,
        liked: true,
      });
      expect(await store.setLike(id, "another", true, before.revision)).toBe(
        false,
      );
      expect(await store.likes(id, "another")).toEqual({
        likes: 1,
        liked: false,
      });
      expect((await store.read()).state).toEqual(before.state);
      expect(
        await store.setLike(id, "visitor", false, before.revision + 1),
      ).toBe(true);
      expect(await store.likes(id, "visitor")).toEqual({
        likes: 0,
        liked: false,
      });
    });
  });
}
