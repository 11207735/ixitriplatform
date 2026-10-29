import { test, expect } from "@playwright/test";
import { initialPlatformState } from "../fixtures/platform";
import { openGuide } from "./guide-auth-helpers";

const origin = "http://127.0.0.1:3101";
const headers = { Origin: origin };
test.beforeEach(async ({ request }) => {
  expect(
    (
      await request.post("/api/admin/session", {
        headers,
        data: { password: "ixitri-test-admin-password-only" },
      })
    ).status(),
  ).toBe(200);
  const snapshot = await (await request.get("/api/admin/platform")).json();
  expect(
    (
      await request.put("/api/admin/platform", {
        headers,
        data: { revision: snapshot.revision, state: initialPlatformState },
      })
    ).status(),
  ).toBe(200);
});

test("conditional reads preserve revisions, authenticate every request, and isolate guide data", async ({
  browser,
  request,
}) => {
  const first = await browser.newContext({ baseURL: origin });
  const second = await browser.newContext({ baseURL: origin });
  const stranger = await browser.newContext({ baseURL: origin });
  try {
    await openGuide(await first.newPage(), request, "IX-G001");
    await openGuide(await second.newPage(), request, "IX-G002");
    const before = await (await request.get("/api/admin/platform")).json();
    const guide = await first.request.get("/api/guide/workspace");
    const guideTag = guide.headers().etag;
    const admin = await request.get("/api/admin/platform");
    const shop = await stranger.request.get("/api/storefront/GUIDE_ABDE");
    for (let i = 0; i < 3; i++) {
      for (const [client, path, etag] of [
        [first.request, "/api/guide/workspace", guideTag],
        [request, "/api/admin/platform", admin.headers().etag],
        [stranger.request, "/api/storefront/GUIDE_ABDE", shop.headers().etag],
      ] as const) {
        const result = await client.get(path, {
          headers: { "If-None-Match": etag },
        });
        expect(
          result.status(),
          `${path}: sent ETag ${etag}, received ETag ${result.headers().etag ?? "(none)"}`,
        ).toBe(304);
        expect(await result.body()).toHaveLength(0);
        expect(result.headers()["cache-control"]).toBe("no-store");
      }
    }
    for (const path of ["/api/guide/workspace", "/api/admin/platform"])
      expect(
        (
          await stranger.request.get(path, {
            headers: { "If-None-Match": guideTag },
          })
        ).status(),
      ).toBe(401);
    const other = await second.request.get(
      "/api/guide/workspace?guideId=IX-G001",
      { headers: { "If-None-Match": guideTag } },
    );
    expect(other.status()).toBe(200);
    const otherState = (await other.json()).state;
    expect(otherState.guides.map((guide: { id: string }) => guide.id)).toEqual([
      "IX-G002",
    ]);
    expect(
      otherState.transfers.every(
        (transfer: { guideId: string }) => transfer.guideId === "IX-G002",
      ),
    ).toBe(true);
    const after = await (await request.get("/api/admin/platform")).json();
    expect(after).toEqual(before);
    after.state.guides.find(
      (guide: { id: string }) => guide.id === "IX-G001",
    ).status = "suspended";
    const saved = await request.put("/api/admin/platform", {
      headers,
      data: after,
    });
    const revision = (await saved.json()).revision;
    expect(saved.status()).toBe(200);
    for (const tag of [guideTag, `"guide-IX-G001-${revision}"`])
      expect(
        (
          await first.request.get("/api/guide/workspace", {
            headers: { "If-None-Match": tag },
          })
        ).status(),
      ).toBe(401);
    const unavailable = await stranger.request.get(
      "/api/storefront/GUIDE_ABDE",
      { headers: { "If-None-Match": shop.headers().etag } },
    );
    expect(unavailable.status()).toBe(200);
    expect((await unavailable.json()).products).toEqual([]);
    expect(
      (
        await stranger.request.get("/api/storefront/GUIDE_UNKNOWN", {
          headers: { "If-None-Match": `"shop-${revision}"` },
        })
      ).status(),
    ).toBe(404);
  } finally {
    await first.close();
    await second.close();
    await stranger.close();
  }
});

test("guide refresh waits ten hours and explicit refresh events still update immediately", async ({
  browser,
  request,
}) => {
  const context = await browser.newContext({ baseURL: origin });
  try {
    const page = await context.newPage();
    await openGuide(page, request, "IX-G001");
    await page.clock.install();
    const requests: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname === "/api/guide/workspace")
        requests.push(request.url());
    });
    await page.goto("/guide/messages");
    // Hydration finishes before advancing interval timers.
    await page
      .getByRole("heading", { name: "IXITRI Support", exact: true })
      .waitFor();
    const initialRefresh = page.waitForResponse((response) =>
      response.url().includes("/api/guide/workspace"),
    );
    await page.evaluate(() =>
      window.dispatchEvent(new Event("ixitri-guide-refresh")),
    );
    await initialRefresh;
    await expect.poll(() => requests.length).toBeGreaterThan(0);
    const baseline = requests.length;
    await page.clock.fastForward(9 * 60 * 60 * 1000);
    expect(requests).toHaveLength(baseline);
    const timerRequest = page.waitForResponse((response) =>
      response.url().includes("/api/guide/workspace"),
    );
    await page.clock.fastForward(60 * 60 * 1000);
    expect((await timerRequest).status()).toBe(304);
    const snapshot = await (await request.get("/api/admin/platform")).json();
    snapshot.state.messages.push({
      id: "explicit-refresh-test",
      date: new Date().toISOString(),
      title: "Immediate guide action update",
      body: "Explicit refresh is preserved",
      recipients: ["IX-G001"],
    });
    expect(
      (
        await request.put("/api/admin/platform", { headers, data: snapshot })
      ).status(),
    ).toBe(200);
    const refreshed = page.waitForResponse((response) =>
      response.url().includes("/api/guide/workspace"),
    );
    await page.evaluate(() =>
      window.dispatchEvent(new Event("ixitri-guide-refresh")),
    );
    expect((await refreshed).status()).toBe(200);
    await expect(
      page.getByRole("heading", { name: "Immediate guide action update" }),
    ).toBeVisible();
    let release!: () => void;
    let intercepted = 0;
    await page.route("**/api/guide/workspace", async (route) => {
      intercepted++;
      if (intercepted === 1)
        await new Promise<void>((resolve) => {
          release = resolve;
        });
      await route.continue();
    });
    await page.evaluate(() =>
      window.dispatchEvent(new Event("ixitri-guide-refresh")),
    );
    await expect.poll(() => intercepted).toBe(1);
    await page.evaluate(() =>
      window.dispatchEvent(new Event("ixitri-guide-refresh")),
    );
    release();
    await expect.poll(() => intercepted).toBe(2);
  } finally {
    await context.close();
  }
});
