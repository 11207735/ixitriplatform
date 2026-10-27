import { reviewedPurchaseEvidence } from "../fixtures/purchase-evidence";
import { test, expect } from "@playwright/test";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir, release } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { platformDatabase } from "../../src/features/platform/platform-database";
import { openSqliteDatabase } from "../../src/features/platform/sqlite-database";
import type { SqlDatabase } from "../../src/features/platform/database-driver";
import { initialPlatformState } from "../fixtures/platform";
import { initialPlatformState as emptyPlatformState } from "../../src/features/platform/initial-state";
import { confirmGuideSale } from "../../src/features/platform/sale-confirmations";
import {
  saveBankTransfer,
  guideBalances,
} from "../../src/features/platform/transfers";
import type { PlatformState } from "../../src/features/platform/store";

const schema = ["0001_legacy_schema.sql", "0002_chunked_snapshots.sql"]
  .flatMap((file) =>
    readFileSync(join("migrations", file), "utf8")
      .replace(/--[^\n]*/g, "")
      .split(";"),
  )
  .map((sql) => sql.trim())
  .filter(Boolean);
const darwinUnsupported =
  process.platform === "darwin" && Number(release().split(".")[0]) < 22;

for (const engine of ["sqlite", "d1"] as const) {
  test.describe(engine, () => {
    // macOS 12 cannot start the installed workerd. Linux CI must execute this suite.
    test.skip(
      engine === "d1" && darwinUnsupported,
      "workerd requires macOS >=13.5; D1 tests run on Linux CI",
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
              'export default { fetch() { return new Response("local test"); } };',
            compatibilityDate: "2026-10-25",
            d1Databases: ["DB"],
          }),
        );
        const d1 = await runtime.getD1Database("DB");
        for (const sql of schema) await d1.prepare(sql).run();
        await d1
          .prepare("INSERT INTO platform(id, revision, state) VALUES(1,1,?)")
          .bind(JSON.stringify(initialPlatformState))
          .run();
        database = d1 as unknown as SqlDatabase;
      } else {
        database = openSqliteDatabase(
          join(mkdtempSync(join(tmpdir(), "ixitri-db-test-")), "test.sqlite"),
          JSON.stringify(initialPlatformState),
        );
      }
      store = platformDatabase(database);
    });
    test.afterEach(async () => {
      await runtime?.dispose();
      runtime = undefined;
    });

    test("an empty production snapshot stays empty across database saves and reads", async () => {
      const snapshot = await store.read();
      expect(
        await store.save(
          structuredClone(emptyPlatformState),
          snapshot.revision,
        ),
      ).toBe(snapshot.revision + 1);
      const saved = await store.read();
      expect(saved.state).toEqual(emptyPlatformState);
      expect((await store.read()).state).toEqual(emptyPlatformState);
    });

    test("saved production catalog and financial records survive chunked reads without seeding", async () => {
      const snapshot = await store.read();
      const state = structuredClone(emptyPlatformState);
      state.products = [
        {
          ...structuredClone(initialPlatformState.products[0]),
          id: "IX-P001",
          title: "Marrakech Scrapbook",
          price: { amountMinor: 2100, currency: "USD" },
          commission: { amountMinor: 650, currency: "USD" },
          image: {
            src: "data:image/png;base64," + "x".repeat(150000),
            alt: "Saved product",
            kind: "catalog_photo",
          },
          etsyUrl:
            "https://www.etsy.com/listing/1234567890123/marrakech-scrapbook",
        },
      ];
      const guide = structuredClone(initialPlatformState.guides[0]);
      state.guides = [guide];
      const confirmed = confirmGuideSale(state, {
        id: randomUUID(),
        promoCode: guide.code,
        quantity: 2,
        unitAmountMinor: 1,
        productId: "IX-P001",
        reference: "PERSISTED-ORDER",
        ...reviewedPurchaseEvidence,
      });
      await store.save(confirmed, snapshot.revision);
      const reopened = platformDatabase(database);
      expect((await reopened.read()).state).toEqual(confirmed);
      expect((await reopened.read()).state.products).toEqual(state.products);
      expect(
        (await reopened.read()).state.saleConfirmations![0].totalAmountMinor,
      ).toBe(1300);
    });

    test("large uploaded images and Unicode survive chunked saves and stale revisions", async () => {
      const snapshot = await store.read();
      const image = "data:image/jpeg;base64," + "x".repeat(2_100_000);
      snapshot.state.guides[0].profileImage = image;
      snapshot.state.settings.headline = "مراكش 🧭 ".repeat(5000);
      const saved = await store.save(snapshot.state, snapshot.revision);
      expect(saved).toBe(snapshot.revision + 1);
      expect(
        await store.save(initialPlatformState, snapshot.revision),
      ).toBeNull();
      expect((await store.read()).state).toEqual(snapshot.state);
      const chunks = await database
        .prepare(
          "SELECT max(length(CAST(content AS BLOB))) AS bytes FROM platform_state_chunks",
        )
        .all<{ bytes: number }>();
      expect(chunks.results[0].bytes).toBeLessThanOrEqual(48_000);
      const current = await store.read();
      current.state.guides[0].profileImage = "/photo.jpg";
      current.state.settings.headline = "Short";
      await store.save(current.state, current.revision);
      expect((await store.read()).state).toEqual(current.state);
    });

    test("chunked reads return the snapshot head once and reject missing chunks", async () => {
      const current = await store.read();
      current.state.settings.description = "مراكش 🧭 ".repeat(10000);
      await store.save(current.state, current.revision);
      const queries: string[] = [];
      const observed = platformDatabase({
        ...database,
        prepare(sql) {
          queries.push(sql);
          return database.prepare(sql);
        },
      });
      expect((await observed.read()).state).toEqual(current.state);
      const rows = await database
        .prepare(queries[0])
        .all<{ state: string | null; content: string | null }>();
      expect(rows.results.length).toBeGreaterThan(2);
      expect(rows.results.filter((row) => row.state !== null)).toHaveLength(1);
      await database
        .prepare("DELETE FROM platform_state_chunks WHERE part=1")
        .run();
      await expect(observed.read()).rejects.toThrow("missing chunks");
    });

    test("concurrent applications save exactly one complete profile and credential", async () => {
      const current = await store.read();
      const apply = (id: string): PlatformState => ({
        ...current.state,
        guides: [
          { ...current.state.guides[0], id, code: `GUIDE_${id}` },
          ...current.state.guides,
        ],
      });
      const results = await Promise.all([
        store.save(apply("ONE"), current.revision, {
          guideId: "ONE",
          hash: "hash-one",
        }),
        store.save(apply("TWO"), current.revision, {
          guideId: "TWO",
          hash: "hash-two",
        }),
      ]);
      expect(results.filter(Boolean)).toHaveLength(1);
      const persisted = await store.read();
      for (const id of ["ONE", "TWO"])
        expect(Boolean(await store.passwordHash(id))).toBe(
          persisted.state.guides.some((g) => g.id === id),
        );
    });

    test("a credential constraint failure rolls back every chunk and revision", async () => {
      const current = await store.read();
      await store.createPassword("already-exists", "original-hash");
      await expect(
        store.save(
          {
            ...current.state,
            settings: {
              ...current.state.settings,
              description: "x".repeat(30000),
            },
          },
          current.revision,
          { guideId: "already-exists", hash: "replacement" },
        ),
      ).rejects.toThrow();
      expect(await store.read()).toEqual(current);
      expect(await store.passwordHash("already-exists")).toBe("original-hash");
    });

    test("password reset is single-use, rejects expired and suspended accounts, and preserves other credentials", async () => {
      const current = await store.read();
      const guide = current.state.guides.find((g) => g.status === "approved")!;
      await store.createPassword(guide.id, "old-hash");
      await store.createPassword("other-account", "keep-hash");
      await store.createReset(guide.id, "reset-hash", Date.now() + 60_000);
      const results = await Promise.all([
        store.consumeReset("reset-hash", guide.id, "new-one"),
        store.consumeReset("reset-hash", guide.id, "new-two"),
      ]);
      expect(results.filter(Boolean)).toHaveLength(1);
      expect(await store.resetId("reset-hash")).toBeNull();
      expect(await store.passwordHash(guide.id)).toMatch(/^new-/);
      expect(await store.passwordHash("other-account")).toBe("keep-hash");
      await store.createReset(guide.id, "expired", Date.now() - 1);
      expect(await store.consumeReset("expired", guide.id, "bad")).toBe(false);
      guide.status = "suspended";
      await store.save(current.state, current.revision);
      await store.createReset(guide.id, "suspended", Date.now() + 60_000);
      expect(await store.consumeReset("suspended", guide.id, "bad")).toBe(
        false,
      );
    });

    test("guide and admin attempt limits persist and reset safely", async () => {
      const allowed = await Promise.all(
        Array.from({ length: 12 }, () => store.guideAllowed("same-email")),
      );
      expect(allowed.filter(Boolean)).toHaveLength(10);
      await store.clearAttempts("same-email");
      expect(await store.guideAllowed("same-email")).toBe(true);
      expect(await store.loginAllowed()).toBe(true);
      for (let i = 0; i < 20; i++) await store.recordFailure();
      expect(await store.loginAllowed()).toBe(false);
      await database.prepare("UPDATE login_limits SET reset_at=0").run();
      expect(await store.loginAllowed()).toBe(true);
    });

    test("racing commission credits cannot lose balances or credit the same order twice", async () => {
      const current = await store.read();
      const guide = current.state.guides.find((g) => g.status === "approved")!;
      const input = {
        id: randomUUID(),
        promoCode: guide.code,
        ...reviewedPurchaseEvidence,
        quantity: 2,
        unitAmountMinor: 500,
        reference: "ORDER-1",
      };
      const next = confirmGuideSale(current.state, input);
      const results = await Promise.all([
        store.save(next, current.revision),
        store.save(next, current.revision),
      ]);
      expect(results.filter(Boolean)).toHaveLength(1);
      const persisted = await store.read();
      expect(confirmGuideSale(persisted.state, input)).toBe(persisted.state);
      expect(() =>
        confirmGuideSale(persisted.state, { ...input, id: randomUUID() }),
      ).toThrow(/already been confirmed/);
      expect(
        persisted.state.saleConfirmations!.filter((s) => s.id === input.id),
      ).toHaveLength(1);
      const updated = persisted.state.guides.find((g) => g.id === guide.id)!;
      expect(updated.sales).toBe(guide.sales + 2);
      if (guide.pending.currency === "USD")
        expect(updated.pending.amountMinor).toBe(
          guide.pending.amountMinor + 1000,
        );
    });

    test("racing payouts retry against the latest balance and cannot overspend", async () => {
      const current = await store.read();
      const guide = current.state.guides.find((g) => g.status === "approved")!;
      const unpaid = guideBalances(
        guide,
        current.state.transfers,
        current.state.saleConfirmations,
      ).unpaid;
      const input = {
        guideId: guide.id,
        amount: { amountMinor: unpaid, currency: guide.lifetime.currency },
        status: "paid" as const,
        paidAt: "2026-01-01",
        bankName: "Test Bank",
        accountLastFour: "1234",
        reference: "PAYOUT-1",
        note: "Reviewed payout request",
      };
      const first = saveBankTransfer(current.state, input, randomUUID());
      const second = saveBankTransfer(
        current.state,
        { ...input, reference: "PAYOUT-2" },
        randomUUID(),
      );
      const results = await Promise.all([
        store.save(first, current.revision),
        store.save(second, current.revision),
      ]);
      expect(results.filter(Boolean)).toHaveLength(1);
      const persisted = await store.read();
      expect(() =>
        saveBankTransfer(
          persisted.state,
          { ...input, reference: "PAYOUT-3" },
          randomUUID(),
        ),
      ).toThrow(/cannot exceed/);
      expect(
        guideBalances(
          persisted.state.guides.find((g) => g.id === guide.id)!,
          persisted.state.transfers,
          persisted.state.saleConfirmations,
        ).unpaid,
      ).toBe(0);
    });
  });
}

test("local development upgrades a populated legacy database without reseeding accounts or balances", async () => {
  const { DatabaseSync } = await import("node:sqlite");
  const path = join(
    mkdtempSync(join(tmpdir(), "ixitri-legacy-test-")),
    "legacy.sqlite",
  );
  const original = new DatabaseSync(path);
  original.exec(readFileSync("migrations/0001_legacy_schema.sql", "utf8"));
  original
    .prepare("INSERT INTO platform(id, revision, state) VALUES(1,52,?)")
    .run(JSON.stringify(initialPlatformState));
  original
    .prepare("INSERT INTO guide_credentials VALUES(?,?)")
    .run(initialPlatformState.guides[0].id, "existing-scrypt-hash");
  original.close();
  const upgraded = platformDatabase(
    openSqliteDatabase(path, '{"mustNotReplace":true}'),
  );
  expect(await upgraded.read()).toEqual({
    revision: 52,
    state: initialPlatformState,
  });
  expect(await upgraded.passwordHash(initialPlatformState.guides[0].id)).toBe(
    "existing-scrypt-hash",
  );
  const next = structuredClone(initialPlatformState);
  next.settings.description = "x".repeat(50000);
  expect(await upgraded.save(next, 52)).toBe(53);
  const reopened = platformDatabase(openSqliteDatabase(path, "{}"));
  expect(await reopened.read()).toEqual({ revision: 53, state: next });
});
