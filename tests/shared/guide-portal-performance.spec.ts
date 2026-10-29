import { test, expect, type APIRequestContext } from "@playwright/test";
import { PNG } from "pngjs";
import jsQR from "jsqr";
import { initialPlatformState } from "../fixtures/platform";
import { openGuide } from "./guide-auth-helpers";

const origin = "http://127.0.0.1:3101";
const headers = { Origin: origin };
const privateMarker = "PRIVATE-PORTAL-CATALOG-MARKER";

async function snapshot(request: APIRequestContext) {
  return (await request.get("/api/admin/platform")).json();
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
  state.products[0].description = privateMarker;
  state.products[0].image.src = `data:image/jpeg;base64,${"A".repeat(300_000)}`;
  state.messages = [
    {
      id: "own-support",
      title: "Your support history",
      body: "A private reply for Abdelilah",
      recipients: ["IX-G001"],
      date: new Date().toISOString(),
    },
    {
      id: "other-support",
      title: "Another guide conversation",
      body: "A private reply for Salma",
      recipients: ["IX-G002"],
      date: new Date().toISOString(),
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

test("QR, profile and support use one retained workspace without speculative visits or repeated RSC data", async ({
  browser,
  request,
}) => {
  const context = await browser.newContext({ baseURL: origin });
  try {
    const page = await context.newPage();
    await openGuide(page, request, "IX-G001");
    await expect(page.locator(".gd-header")).toBeVisible();
    const before = await snapshot(request);
    const baseline = await (
      await context.request.get("/api/guide/metrics")
    ).json();
    const workspaces: string[] = [];
    const speculative: string[] = [];
    const storefronts: string[] = [];
    page.on("request", (req) => {
      const url = new URL(req.url());
      if (url.pathname === "/api/guide/workspace") workspaces.push(req.url());
      if (
        req.headers()["next-router-prefetch"] ||
        req.headers().purpose === "prefetch"
      )
        speculative.push(req.url());
      if (url.pathname.startsWith("/r/") || url.pathname.endsWith("/visit"))
        storefronts.push(req.url());
    });
    // A hard load fetches once. Subsequent client navigation retains the provider.
    await page.reload();
    await expect(page.locator(".gd-header")).toBeVisible();
    expect(workspaces).toHaveLength(1);
    await page.getByRole("button", { name: "Open guide menu" }).click();
    const drawer = page.getByRole("dialog", { name: "Partner navigation" });
    await drawer
      .getByRole("link", { name: "Edit Profile", exact: true })
      .hover();
    await page.waitForTimeout(600);
    expect(speculative).toEqual([]);
    expect(storefronts).toEqual([]);
    await drawer
      .getByRole("link", { name: "Edit Profile", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Edit Profile", exact: true }),
    ).toBeVisible();
    await page.getByRole("link", { name: "My QR & promo code →" }).click();
    const image = page.getByRole("img", { name: /Store QR code/ });
    await expect(image).toBeVisible();
    const png = PNG.sync.read(
      Buffer.from((await image.getAttribute("src"))!.split(",")[1], "base64"),
    );
    const url = jsQR(
      new Uint8ClampedArray(png.data),
      png.width,
      png.height,
    )?.data;
    expect(url).toBe(`${origin}/r/GUIDE_ABDE`);
    await expect(
      page.getByLabel("Guide store link", { exact: true }),
    ).toHaveValue(url!);
    await expect(
      page.getByLabel("Guide promo code", { exact: true }),
    ).toHaveValue("GUIDE_ABDE");
    await page
      .getByRole("link", { name: "Open my store", exact: true })
      .hover();
    await page.waitForTimeout(600);
    expect(storefronts).toEqual([]);
    await page.getByRole("link", { name: "Back to dashboard" }).click();
    await page.getByRole("button", { name: "Open guide menu" }).click();
    const support = drawer.getByRole("link", {
      name: "Contact Support",
      exact: true,
    });
    await expect(support).toHaveAttribute("href", "/guide/messages");
    await expect(support).toHaveCSS("background-color", "rgb(216, 182, 119)");
    await support.click();
    await expect(page).toHaveURL(`${origin}/guide/messages`);
    await expect(
      page.getByRole("heading", { name: "IXITRI Support", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("Your support history", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("Another guide conversation", { exact: true }),
    ).toHaveCount(0);
    expect(workspaces).toHaveLength(1);
    expect(speculative).toEqual([]);
    expect(storefronts).toEqual([]);
    expect(
      await (await context.request.get("/api/guide/metrics")).json(),
    ).toEqual(baseline);
    expect(await snapshot(request)).toEqual(before);

    const sizes: Record<string, number> = {};
    for (const path of [
      "/guide",
      "/guide/profile",
      "/guide/qr",
      "/guide/messages",
    ]) {
      for (const rsc of [false, true]) {
        const response = await context.request.get(
          `${path}${rsc ? "?_rsc=portal-regression" : ""}`,
          { headers: rsc ? { RSC: "1" } : {} },
        );
        expect(response.status()).toBe(200);
        const body = await response.text();
        expect(body).not.toContain(privateMarker);
        expect(body).not.toContain("A private reply for Abdelilah");
        sizes[`${path}${rsc ? " RSC" : " HTML"}`] = Buffer.byteLength(body);
      }
    }
    const workspace = await context.request.get("/api/guide/workspace");
    expect(await workspace.text()).toContain(privateMarker);
    console.log(
      "Portal response bytes (Node/Next, not Worker CPU):",
      sizes,
      "workspace:",
      (await workspace.body()).length,
    );
    expect((await context.request.delete("/api/guide/messages")).status()).toBe(
      403,
    );
  } finally {
    await context.close();
  }
});

test("bootstrap retries explicitly and revoked access cannot load private support history", async ({
  browser,
  request,
}) => {
  const context = await browser.newContext({ baseURL: origin });
  try {
    const page = await context.newPage();
    await openGuide(page, request, "IX-G001");
    await expect(page.locator(".gd-header")).toBeVisible();
    let calls = 0;
    await page.route("**/api/guide/workspace", async (route) => {
      calls++;
      if (calls === 1)
        await route.fulfill({ status: 503, json: { error: "Unavailable" } });
      else await route.continue();
    });
    await page.goto("/guide/messages");
    await expect(
      page.getByRole("button", { name: "Try again", exact: true }),
    ).toBeVisible();
    expect(calls).toBe(1);
    await page.getByRole("button", { name: "Try again", exact: true }).click();
    await expect(
      page.getByText("Your support history", { exact: true }),
    ).toBeVisible();
    expect(calls).toBe(2);
    // Focus and visibility together must not queue two full workspace reads.
    await page.evaluate(() => {
      window.dispatchEvent(new Event("focus"));
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect.poll(() => calls).toBe(3);
    await page.waitForTimeout(300);
    expect(calls).toBe(3);
    const current = await snapshot(request);
    current.state.guides.find(
      (g: { id: string }) => g.id === "IX-G001",
    ).status = "suspended";
    expect(
      (
        await request.put("/api/admin/platform", { headers, data: current })
      ).status(),
    ).toBe(200);
    expect((await context.request.get("/api/guide/workspace")).status()).toBe(
      401,
    );
    await page.goto("/guide/messages");
    await expect(page).toHaveURL(/\/guide\/login\?reason=session/);
    await expect(
      page.getByText("Your support history", { exact: true }),
    ).toHaveCount(0);
    await context.clearCookies();
    expect((await context.request.get("/api/guide/workspace")).status()).toBe(
      401,
    );
    await page.goto("/guide/qr");
    await expect(page).toHaveURL(/\/guide\/login\?reason=session/);
  } finally {
    await context.close();
  }
});
