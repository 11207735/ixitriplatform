import { test, expect, type APIRequestContext } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { initialPlatformState } from "../fixtures/platform";
import { openGuide } from "./guide-auth-helpers";

const origin = "http://127.0.0.1:3101";
const headers = { Origin: origin };
const image = "data:image/jpeg;base64," + "A".repeat(2_100_000);
const privateMessage = "PRIVATE-WORKER-ROUTE-MESSAGE";
const listings = [
  "https://www.etsy.com/listing/1234567890/first-product?ref=share&key=a%2Bb#details",
  "https://etsy.com/fr/listing/9876543210/second-product?ref=own_listing&x=1%2F2",
];
const snapshot = async (request: APIRequestContext) =>
  (await request.get("/api/admin/platform")).json();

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
  state.products[0].image.src = image;
  for (const [index, id] of ["1234567890", "9876543210"].entries()) {
    state.products[index].status = "active";
    state.products[index].localOnly = true;
    state.products[index].etsyListingId = id;
    state.products[index].etsyUrl = listings[index];
  }
  state.messages = [
    {
      id: "private-worker-message",
      date: new Date().toISOString(),
      title: privateMessage,
      body: privateMessage,
      recipients: ["IX-G001"],
    },
  ];
  expect(
    (
      await request.put("/api/admin/platform", {
        headers,
        data: { revision: (await snapshot(request)).revision, state },
      })
    ).status(),
  ).toBe(200);
});

test("HTML and RSC stay small with a multi-megabyte catalog; public bootstrap exposes only shop data", async ({
  browser,
  request,
}) => {
  const guide = await browser.newContext({ baseURL: origin });
  const visitor = await browser.newContext({ baseURL: origin });
  try {
    const application = await visitor.request.get("/api/guide/application");
    expect(application.status()).toBe(401);
    expect(application.headers()["cache-control"]).toBe("no-store");
    expect(await application.text()).not.toContain(privateMessage);
    const session = await visitor.request.get("/api/guide/session");
    expect(session.status()).toBe(200);
    expect(await session.json()).toEqual({ reset: null, setup: null });
    await openGuide(await guide.newPage(), request, "IX-G001");
    const before = await snapshot(request);
    for (const path of [
      "/guide",
      "/guide/login",
      "/guide/register",
      "/r/GUIDE_ABDE",
    ]) {
      for (const rsc of [false, true]) {
        // Next 16.4 validates the RSC cache-busting hash. With no router-state
        // headers the correct hash is empty, not an arbitrary diagnostic value.
        const response = await guide.request.get(
          `${path}${rsc ? "?_rsc=" : ""}`,
          {
            headers: rsc ? { RSC: "1" } : {},
            maxRedirects: 0,
          },
        );
        expect(response.status()).toBe(200);
        const body = await response.text();
        expect(Buffer.byteLength(body)).toBeLessThan(30_000);
        expect(body).not.toContain(image.slice(0, 200));
        expect(body).not.toContain(privateMessage);
        if (rsc)
          expect(response.headers()["content-type"]).toContain(
            "text/x-component",
          );
      }
    }
    expect((await visitor.request.get("/r/GUIDE_UNKNOWN")).status()).toBe(404);
    const publicResponse = await visitor.request.get(
      "/api/storefront/GUIDE_ABDE",
    );
    expect(publicResponse.headers()["cache-control"]).toBe("no-store");
    const publicBody = await publicResponse.text();
    expect(publicBody).toContain(image);
    expect(publicBody).not.toContain(privateMessage);
    for (let i = 0; i < 3; i++) {
      const unchanged = await visitor.request.get(
        "/api/storefront/GUIDE_ABDE",
        {
          headers: { "If-None-Match": publicResponse.headers().etag },
        },
      );
      expect(unchanged.status()).toBe(304);
      expect(await unchanged.body()).toHaveLength(0);
      expect(unchanged.headers()["cache-control"]).toBe("no-store");
    }
    const shop = await visitor.newPage();
    let bootstraps = 0;
    await shop.route("**/api/storefront/GUIDE_ABDE", async (route) => {
      bootstraps++;
      if (bootstraps === 1)
        await route.fulfill({ status: 503, body: "Unavailable" });
      else await route.continue();
    });
    await shop.goto("/r/GUIDE_ABDE?lang=en");
    await expect(shop.locator(".sf-empty[role=status]")).toBeVisible();
    await expect(
      shop.getByText(before.state.products[0].title, { exact: true }).first(),
    ).toBeVisible({ timeout: 9000 });
    expect(bootstraps).toBeGreaterThanOrEqual(2);
    expect(await snapshot(request)).toEqual(before);
  } finally {
    await guide.close();
    await visitor.close();
  }
});

test("each product keeps its own exact Etsy URL; Admin and guide browsing cannot count traffic", async ({
  browser,
  request,
}) => {
  const guide = await browser.newContext({ baseURL: origin });
  const visitor = await browser.newContext({ baseURL: origin });
  try {
    await openGuide(await guide.newPage(), request, "IX-G001");
    const before = await snapshot(request);
    const baseline = await (
      await guide.request.get("/api/guide/metrics")
    ).json();
    for (const [index, destination] of listings.entries()) {
      const path = `/out/${before.state.products[index].id}?ref=GUIDE_ABDE`;
      const response = await visitor.request.get(path, {
        headers: { Accept: "text/html" },
        maxRedirects: 0,
      });
      expect(response.status()).toBe(307);
      expect(response.headers().location).toBe(destination);
      expect(response.headers()["x-ixitri-tracking"]).toBe("recorded");
      for (const client of [request, guide.request]) {
        expect(
          (
            await client.post("/api/storefront/GUIDE_ABDE/visit", {
              headers,
              data: { eventId: randomUUID() },
            })
          ).status(),
        ).toBe(204);
        const preview = await client.get(path, {
          headers: { Accept: "text/html" },
          maxRedirects: 0,
        });
        expect(preview.status()).toBe(307);
        expect(preview.headers().location).toBe(destination);
        expect(preview.headers()["x-ixitri-tracking"]).toBe("not-recorded");
      }
    }
    const after = await (await guide.request.get("/api/guide/metrics")).json();
    expect(after.visits).toBe(baseline.visits);
    expect(after.clicks).toBe(baseline.clicks + 2);
    expect(await snapshot(request)).toEqual(before);
  } finally {
    await guide.close();
    await visitor.close();
  }
});

test("anonymous previews never record visits, clicks or Likes and still use the exact Etsy listing", async ({
  browser,
  request,
}) => {
  const visitor = await browser.newContext({ baseURL: origin });
  try {
    const before = await snapshot(request);
    const baseline = await (await request.get("/api/guide/metrics")).json();
    const id = before.state.products[0].id;
    const page = await visitor.newPage();
    const visits: string[] = [];
    page.on("request", (req) => {
      if (new URL(req.url()).pathname.endsWith("/visit"))
        visits.push(req.url());
    });
    await page.goto(`/preview/shops/IX-G001?lang=en&product=${id}`);
    await page.getByRole("button", { name: "Buy $5.99", exact: true }).click();
    const path = `/out/${id}?ref=GUIDE_ABDE&lang=en&preview=1`;
    await expect(page.locator("a.ix-product-etsy")).toHaveAttribute(
      "href",
      path,
    );
    expect(visits).toEqual([]);
    // The explicit marker survives referrer suppression; a genuine HTML GET
    // remains untracked and still redirects to this product's approved listing.
    const result = await visitor.request.get(path, {
      headers: { Accept: "text/html" },
      maxRedirects: 0,
    });
    expect(result.status()).toBe(307);
    expect(result.headers().location).toBe(listings[0]);
    expect(result.headers()["x-ixitri-tracking"]).toBe("not-recorded");
    const previewHeaders = {
      ...headers,
      Referer: `${origin}/preview/shops/IX-G001`,
    };
    expect(
      (
        await visitor.request.post("/api/storefront/GUIDE_ABDE/visit", {
          headers: previewHeaders,
          data: { eventId: randomUUID() },
        })
      ).status(),
    ).toBe(204);
    const engagement = await visitor.request.get(
      "/api/storefront/GUIDE_ABDE/engagement",
      { headers: previewHeaders },
    );
    expect((await engagement.json()).canLike).toBe(false);
    const withoutMarker = await visitor.request.get(
      `/out/${id}?ref=GUIDE_ABDE`,
      {
        headers: { ...previewHeaders, Accept: "text/html" },
        maxRedirects: 0,
      },
    );
    expect(withoutMarker.headers()["x-ixitri-tracking"]).toBe("not-recorded");
    expect(
      (
        await visitor.request.get(`${path}&preview=1`, { maxRedirects: 0 })
      ).status(),
    ).toBe(400);
    expect(await (await request.get("/api/guide/metrics")).json()).toEqual(
      baseline,
    );
    expect(await snapshot(request)).toEqual(before);
  } finally {
    await visitor.close();
  }
});
