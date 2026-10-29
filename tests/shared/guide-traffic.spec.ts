import { test, expect, type APIRequestContext } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { PNG } from "pngjs";
import jsQR from "jsqr";
import { initialPlatformState } from "../fixtures/platform";
import { openGuide } from "./guide-auth-helpers";

const origin = "http://127.0.0.1:3101";
const headers = { Origin: origin };
const listing =
  "https://www.etsy.com/listing/1234567890/traffic-test?ref=share&key=a%2Bb#details";
async function snapshot(admin: APIRequestContext) {
  return (await admin.get("/api/admin/platform")).json();
}
async function metrics(client: APIRequestContext) {
  const response = await client.get("/api/guide/metrics");
  expect(response.status()).toBe(200);
  return response.json();
}

test.beforeEach(async ({ request }) => {
  expect(
    (
      await request.post("/api/admin/session", {
        headers,
        data: { password: "ixitri-test-admin-password-only" },
      })
    ).status(),
  ).toBe(200);
  const state = structuredClone(initialPlatformState);
  // Fixtures are installed only in Playwright's disposable local SQLite server.
  state.guides.forEach((guide) => {
    guide.visits = 0;
    guide.clicks = 0;
  });
  state.products[0].etsyUrl = listing;
  state.products[0].etsyListingId = "1234567890";
  expect(
    (
      await request.put("/api/admin/platform", {
        headers,
        data: { revision: (await snapshot(request)).revision, state },
      })
    ).status(),
  ).toBe(200);
});

test("QR and direct shop openings on separate phones update only lightweight dashboard counters", async ({
  browser,
  request,
}) => {
  const guide = await browser.newContext({ baseURL: origin });
  const phone = await browser.newContext({
    baseURL: origin,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const direct = await browser.newContext({ baseURL: origin });
  try {
    const dashboard = await guide.newPage();
    await openGuide(dashboard, request, "IX-G001");
    const baseline = await metrics(guide.request);
    await dashboard.goto("/guide/qr");
    const qr = dashboard.getByRole("img", { name: /Store QR code/ });
    await expect(qr).toBeVisible();
    const png = PNG.sync.read(
      Buffer.from((await qr.getAttribute("src"))!.split(",")[1], "base64"),
    );
    const scanned = jsQR(
      new Uint8ClampedArray(png.data),
      png.width,
      png.height,
    )?.data;
    expect(scanned).toBe(`${origin}/r/GUIDE_ABDE`);
    await dashboard.goto("/guide");
    const visitsCard = dashboard
      .locator(".gd-metric")
      .filter({ hasText: "Total QR Visits" });
    await expect(visitsCard.locator("strong")).toHaveText(
      baseline.visits.toLocaleString("en"),
    );
    const fullRefreshes: string[] = [];
    dashboard.on("request", (req) => {
      if (new URL(req.url()).pathname === "/api/guide/workspace")
        fullRefreshes.push(req.url());
    });
    const before = await snapshot(request);
    const mobileShop = await phone.newPage();
    const visitResponse = mobileShop.waitForResponse(
      (res) =>
        res.url().endsWith("/visit") && res.request().method() === "POST",
    );
    await mobileShop.goto(scanned!);
    const recorded = await visitResponse;
    expect(recorded.status()).toBe(204);
    await expect(visitsCard.locator("strong")).toHaveText(
      (baseline.visits + 1).toLocaleString("en"),
      { timeout: 9000 },
    );
    // An identical network retry must not add a second visit.
    expect(
      (
        await phone.request.post("/api/storefront/GUIDE_ABDE/visit", {
          headers,
          data: recorded.request().postDataJSON(),
        })
      ).status(),
    ).toBe(204);
    const desktopShop = await direct.newPage();
    await desktopShop.goto("/r/GUIDE_ABDE");
    await expect(visitsCard.locator("strong")).toHaveText(
      (baseline.visits + 2).toLocaleString("en"),
      { timeout: 9000 },
    );
    // A catalog revision causes a real storefront rerender without another visit.
    const edited = await snapshot(request);
    edited.state.products[0].title = "Updated traffic test product";
    expect(
      (
        await request.put("/api/admin/platform", { headers, data: edited })
      ).status(),
    ).toBe(200);
    await expect(
      mobileShop
        .getByText("Updated traffic test product", { exact: true })
        .first(),
    ).toBeVisible({ timeout: 9000 });
    expect((await metrics(guide.request)).visits).toBe(baseline.visits + 2);
    const reloadVisit = desktopShop.waitForResponse((res) =>
      res.url().endsWith("/visit"),
    );
    await desktopShop.reload();
    expect((await reloadVisit).status()).toBe(204);
    await expect(visitsCard.locator("strong")).toHaveText(
      (baseline.visits + 3).toLocaleString("en"),
      { timeout: 9000 },
    );
    expect(fullRefreshes).toHaveLength(0);
    const after = await snapshot(request);
    expect(after.state.guides).toEqual(before.state.guides);
    expect(after.state.transfers).toEqual(before.state.transfers);
    expect(after.state.saleConfirmations).toEqual(
      before.state.saleConfirmations,
    );
  } finally {
    await guide.close();
    await phone.close();
    await direct.close();
  }
});

for (const mobile of [false, true]) {
  test(`Etsy button records one outbound click and uses Admin's exact URL (${mobile ? "mobile" : "desktop"})`, async ({
    browser,
    request,
  }) => {
    const guide = await browser.newContext({ baseURL: origin });
    const visitor = await browser.newContext({
      baseURL: origin,
      ...(mobile
        ? {
            viewport: { width: 390, height: 844 },
            isMobile: true,
            hasTouch: true,
          }
        : {}),
    });
    try {
      const guideId = mobile ? "IX-G002" : "IX-G001";
      const code = mobile ? "GUIDE_SALMA" : "GUIDE_ABDE";
      const dashboard = await guide.newPage();
      await openGuide(dashboard, request, guideId);
      const baseline = await metrics(guide.request);
      const before = await snapshot(request);
      const product = before.state.products[0];
      await visitor.route("https://www.etsy.com/**", (route) =>
        route.fulfill({
          contentType: "text/html",
          body: "<title>Isolated Etsy navigation test</title>",
        }),
      );
      const shop = await visitor.newPage();
      await shop.goto(`/r/${code}?product=${product.id}&lang=en`);
      await shop
        .getByRole("button", { name: "Buy $5.99", exact: true })
        .click();
      const etsy = shop.locator("a.ix-product-etsy");
      await expect(etsy).toHaveAttribute(
        "href",
        `/out/${product.id}?ref=${code}&lang=en`,
      );
      const popupPromise = visitor.waitForEvent("page");
      const outboundPromise = visitor.waitForEvent(
        "response",
        (res) => new URL(res.url()).pathname === `/out/${product.id}`,
      );
      await etsy.click();
      const popup = await popupPromise;
      const outbound = await outboundPromise;
      expect(outbound.status()).toBe(307);
      expect(outbound.headers().location).toBe(listing);
      expect(outbound.headers()["x-ixitri-tracking"]).toBe("recorded");
      await popup.waitForURL(listing);
      const clicksCard = dashboard
        .locator(".gd-metric")
        .filter({ hasText: "Etsy Clicks" });
      await expect(clicksCard.locator("strong")).toHaveText(
        (baseline.clicks + 1).toLocaleString("en"),
        { timeout: 9000 },
      );
      expect((await metrics(guide.request)).clicks).toBe(baseline.clicks + 1);
      expect(await snapshot(request)).toEqual(before);
    } finally {
      await guide.close();
      await visitor.close();
    }
  });
}

test("prefetches, API reads, HEADs and invalid requests cannot create traffic or bypass guide ownership", async ({
  browser,
  request,
}) => {
  const guide = await browser.newContext({ baseURL: origin });
  const second = await browser.newContext({ baseURL: origin });
  const visitor = await browser.newContext({ baseURL: origin });
  try {
    await openGuide(await guide.newPage(), request, "IX-G001");
    await openGuide(await second.newPage(), request, "IX-G002");
    const firstBefore = await metrics(guide.request);
    const secondBefore = await metrics(second.request);
    const stateBefore = await snapshot(request);
    const id = stateBefore.state.products[0].id;
    const out = `/out/${id}?ref=GUIDE_ABDE`;
    const speculativeHeaders: Record<string, string>[] = [
      { Purpose: "prefetch" },
      { "Sec-Purpose": "prefetch;prerender" },
      { "Next-Router-Prefetch": "1", RSC: "1" },
      { "User-Agent": "Googlebot" },
    ];
    for (const extra of speculativeHeaders) {
      await visitor.request.get("/r/GUIDE_ABDE", { headers: extra });
      await visitor.request.get(out, {
        headers: { Accept: "text/html", ...extra },
        maxRedirects: 0,
      });
      expect(
        (
          await visitor.request.post("/api/storefront/GUIDE_ABDE/visit", {
            headers: { ...headers, ...extra },
            data: { eventId: randomUUID() },
          })
        ).status(),
      ).toBe(204);
    }
    await visitor.request.get("/r/GUIDE_ABDE");
    await visitor.request.get("/api/storefront/GUIDE_ABDE");
    await visitor.request.get(out, { maxRedirects: 0 });
    expect((await visitor.request.head(out)).status()).toBe(204);
    expect(
      (await visitor.request.get("/api/storefront/GUIDE_ABDE/visit")).status(),
    ).toBe(405);
    expect(
      (
        await visitor.request.post("/api/storefront/GUIDE_ABDE/visit", {
          headers: { Origin: "https://evil.example" },
          data: { eventId: randomUUID() },
        })
      ).status(),
    ).toBe(403);
    expect(
      (
        await visitor.request.post("/api/storefront/GUIDE_ABDE/visit", {
          headers,
          data: { eventId: "not-a-receipt" },
        })
      ).status(),
    ).toBe(400);
    expect(
      (
        await visitor.request.get(`${out}&url=https://evil.example`, {
          headers: { Accept: "text/html" },
          maxRedirects: 0,
        })
      ).status(),
    ).toBe(400);
    expect(
      (
        await visitor.request.get(`/out/${id}?ref=GUIDE_UNKNOWN`, {
          headers: { Accept: "text/html" },
          maxRedirects: 0,
        })
      ).status(),
    ).toBe(404);
    const etag = (await guide.request.get("/api/guide/metrics")).headers().etag;
    expect(
      (
        await guide.request.get("/api/guide/metrics", {
          headers: { "If-None-Match": etag },
        })
      ).status(),
    ).toBe(304);
    expect(
      (
        await visitor.request.get("/api/guide/metrics", {
          headers: { "If-None-Match": etag },
        })
      ).status(),
    ).toBe(401);
    expect(
      (await second.request.get("/api/guide/metrics?guideId=IX-G001")).status(),
    ).toBe(200);
    expect((await metrics(second.request)).guideId).toBe("IX-G002");
    expect(await metrics(guide.request)).toEqual(firstBefore);
    expect(await metrics(second.request)).toEqual(secondBefore);
    expect(await snapshot(request)).toEqual(stateBefore);
    stateBefore.state.guides[0].status = "suspended";
    expect(
      (
        await request.put("/api/admin/platform", { headers, data: stateBefore })
      ).status(),
    ).toBe(200);
    expect(
      (
        await guide.request.get("/api/guide/metrics", {
          headers: { "If-None-Match": etag },
        })
      ).status(),
    ).toBe(401);
    expect(
      (
        await visitor.request.post("/api/storefront/GUIDE_ABDE/visit", {
          headers,
          data: { eventId: randomUUID() },
        })
      ).status(),
    ).toBe(403);
    expect(
      (
        await visitor.request.get(out, {
          headers: { Accept: "text/html" },
          maxRedirects: 0,
        })
      ).status(),
    ).toBe(403);
  } finally {
    await guide.close();
    await second.close();
    await visitor.close();
  }
});

test("hidden and prerendered shops wait for visibility; lost acknowledgments retry the same visit", async ({
  browser,
  request,
}) => {
  const visitor = await browser.newContext({ baseURL: origin });
  try {
    const before = await metrics(request);
    const stateBefore = await snapshot(request);
    await visitor.addInitScript(() => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        value: true,
      });
      Object.defineProperty(document, "prerendering", {
        configurable: true,
        value: true,
      });
    });
    const page = await visitor.newPage();
    const receipts: unknown[] = [];
    await page.route("**/api/storefront/GUIDE_ABDE/visit", async (route) => {
      receipts.push(route.request().postDataJSON());
      if (receipts.length === 1) {
        await route.fetch(); // Persist, but simulate the phone losing the acknowledgment.
        await route.abort("failed");
      } else await route.continue();
    });
    await page.goto("/r/GUIDE_ABDE");
    await expect(page.getByTestId("featured-product")).toBeVisible();
    expect(receipts).toHaveLength(0);
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        value: false,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(await metrics(request)).toEqual(before);
    expect(receipts).toHaveLength(0);
    await page.evaluate(() => {
      Object.defineProperty(document, "prerendering", {
        configurable: true,
        value: false,
      });
      document.dispatchEvent(new Event("prerenderingchange"));
    });
    await expect.poll(() => receipts.length).toBe(2);
    expect(receipts[0]).toEqual(receipts[1]);
    expect((await metrics(request)).visits).toBe(before.visits + 1);
    expect(await snapshot(request)).toEqual(stateBefore);
  } finally {
    await visitor.close();
  }
});

test("counter polling pauses in hidden tabs and coalesces slow requests", async ({
  browser,
  request,
}) => {
  const guide = await browser.newContext({ baseURL: origin });
  try {
    const page = await guide.newPage();
    await openGuide(page, request, "IX-G001");
    await expect(
      page.locator(".gd-metric").first().locator("strong"),
    ).not.toHaveText("—");
    await page.clock.install();
    let calls = 0;
    let release!: () => void;
    await page.route("**/api/guide/metrics", async (route) => {
      calls++;
      if (calls === 1)
        await new Promise<void>((resolve) => {
          release = resolve;
        });
      await route.continue();
    });
    await page.clock.fastForward(4000);
    await expect.poll(() => calls).toBe(1);
    await page.clock.fastForward(20_000);
    expect(calls).toBe(1);
    release();
    await expect
      .poll(async () => (await metrics(guide.request)).guideId)
      .toBe("IX-G001");
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        value: true,
      });
    });
    await page.clock.fastForward(40_000);
    expect(calls).toBe(1);
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        value: false,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect.poll(() => calls).toBe(2);
  } finally {
    await guide.close();
  }
});
