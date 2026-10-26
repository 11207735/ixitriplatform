import { test, expect, type APIRequestContext } from "@playwright/test";
import { initialPlatformState } from "../../src/features/platform/initial-state";
import type { PlatformState } from "../../src/features/platform/store";

import { getGuideShopName } from "../../src/features/guides/shop-profile";

const origin = "http://127.0.0.1:3101";
async function signIn(request: APIRequestContext) {
  const response = await request.post("/api/admin/session", {
    headers: { Origin: origin },
    data: { password: "ixitri-test-admin-password-only" },
  });
  expect(response.status()).toBe(200);
}
async function change(
  request: APIRequestContext,
  update: (state: PlatformState) => void,
) {
  const snapshot = await (await request.get("/api/admin/platform")).json();
  update(snapshot.state);
  const response = await request.put("/api/admin/platform", {
    headers: { Origin: origin },
    data: snapshot,
  });
  expect(response.status(), await response.text()).toBe(200);
}
test.beforeEach(async ({ request }) => {
  await signIn(request);
  await change(request, (state) =>
    Object.assign(state, structuredClone(initialPlatformState)),
  );
});

test("Admin requires sign-in, protects writes, and prevents stale saves", async ({
  browser,
  request,
}) => {
  const stranger = await browser.newContext({ baseURL: origin });
  try {
    const page = await stranger.newPage();
    await page.goto("/admin/products");
    await expect(
      page.getByRole("heading", { name: "Sign in to Admin" }),
    ).toBeVisible();
    expect((await stranger.request.get("/api/admin/platform")).status()).toBe(
      401,
    );
    expect(
      (
        await stranger.request.put("/api/admin/platform", {
          headers: { Origin: origin },
          data: {},
        })
      ).status(),
    ).toBe(401);
    await page
      .getByLabel("Admin password")
      .fill("ixitri-test-admin-password-only");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.locator("[data-sync-status=saved]")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Add product", exact: true }),
    ).toBeVisible();
    await page.goto("/admin/logout");
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Sign in to Admin" }),
    ).toBeVisible();
    expect((await stranger.request.get("/api/admin/platform")).status()).toBe(
      401,
    );
  } finally {
    await stranger.close();
  }
  const snapshot = await (await request.get("/api/admin/platform")).json();
  expect(
    (
      await request.put("/api/admin/platform", {
        headers: { Origin: "https://unrelated.example" },
        data: snapshot,
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.put("/api/admin/platform", {
        headers: { Origin: origin },
        data: { state: {}, revision: snapshot.revision },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.put("/api/admin/platform", {
        headers: { Origin: origin },
        data: snapshot,
      })
    ).status(),
  ).toBe(200);
  expect(
    (
      await request.put("/api/admin/platform", {
        headers: { Origin: origin },
        data: snapshot,
      })
    ).status(),
  ).toBe(409);
});

test("an Admin form updates an open product preview on a separate phone browser", async ({
  browser,
  page,
  request,
}) => {
  const phone = await browser.newContext({
    baseURL: origin,
    viewport: { width: 390, height: 844 },
  });
  try {
    const shop = await phone.newPage();
    await shop.goto("/r/GUIDE_ABDE?lang=en");
    await shop.getByRole("button", { name: "View All", exact: true }).click();
    const dialog = shop.getByRole("dialog");
    expect(await dialog.boundingBox()).toEqual({
      x: 0,
      y: 0,
      width: 390,
      height: 844,
    });
    await dialog
      .getByRole("button", {
        name: "Open Morocco Scrapbook Template",
        exact: true,
      })
      .click();
    await signIn(page.request);
    await page.goto("/admin/products");
    await page
      .getByRole("button", {
        name: "Edit Morocco Scrapbook Template",
        exact: true,
      })
      .click();
    await page
      .getByLabel("Product title", { exact: true })
      .fill("Updated Morocco Memories");
    await page
      .getByLabel("Description", { exact: true })
      .fill(
        "A revised collection of Morocco memories, photographs and travel notes.",
      );
    await page.getByLabel("Normal display price", { exact: true }).fill("8.50");
    await page
      .getByLabel("Product image reference", { exact: true })
      .fill("/storefront/luxury/journals.png");
    await page
      .getByLabel("Product preview video", { exact: true })
      .fill("/storefront/previews/morocco-journals.mp4");
    await page
      .getByRole("button", { name: "Save product", exact: true })
      .click();
    await expect(page.locator("[data-sync-status=saved]")).toBeVisible();
    await expect(dialog).toHaveAttribute(
      "aria-label",
      "Updated Morocco Memories",
      { timeout: 10000 },
    );
    await expect(dialog).toContainText(
      "A revised collection of Morocco memories",
    );
    await expect(
      dialog.getByRole("button", { name: "Buy $8.50", exact: true }),
    ).toBeVisible();
    await expect(dialog.getByRole("img")).toHaveAttribute("src", /journals/);
    await dialog.getByRole("button", { name: "Close panel" }).click();
    await shop
      .getByRole("button", { name: "Product previews", exact: true })
      .click();
    await expect(dialog.locator("video")).toHaveAttribute(
      "src",
      "/storefront/previews/morocco-journals.mp4",
    );
    await expect
      .poll(() =>
        dialog
          .locator("video")
          .evaluate((element: HTMLVideoElement) => element.currentTime),
      )
      .toBeGreaterThan(0.2);
    await shop.screenshot({ path: "docs/previews/guide-fullscreen-reel.png" });
    const fresh = await browser.newContext({ baseURL: origin });
    try {
      const loaded = await fresh.newPage();
      await loaded.goto("/r/GUIDE_SALMA?lang=en");
      await expect(loaded.getByTestId("featured-product")).toContainText(
        "Updated Morocco Memories",
      );
    } finally {
      await fresh.close();
    }
    const publicResponse = await request.get("/api/storefront/GUIDE_ABDE");
    const body = await publicResponse.text();
    for (const field of [
      "commission",
      "email",
      "payoutMethod",
      "available",
      "verificationCode",
      "audit",
      "transfers",
    ])
      expect(body).not.toContain(`"${field}"`);
    const tag = publicResponse.headers().etag;
    expect(
      (
        await request.get("/api/storefront/GUIDE_ABDE", {
          headers: { "If-None-Match": tag },
        })
      ).status(),
    ).toBe(304);
  } finally {
    await phone.close();
  }
});

test("branding, guide language, visibility, collections and approval update across devices", async ({
  browser,
  request,
}) => {
  const tourist = await browser.newContext({ baseURL: origin });
  try {
    const shop = await tourist.newPage();
    await shop.goto("/r/GUIDE_ABDE");
    await change(request, (state) => {
      state.settings.name = "Morocco Studio";
      state.settings.supportEmail = "hello@example.com";
      const guide = state.guides.find((item) => item.code === "GUIDE_ABDE")!;
      guide.name = "Updated Guide";
      guide.language = "ES";
      state.shops.platform.design = {
        profileSubtitle: "New guide introduction",
        mainProductId: "IX-MOROCCO-JOURNALS",
        productIds: ["IX-MOROCCO-JOURNALS", "IX-MOROCCO-GIFTS"],
      };
      state.collections = [
        {
          id: "travel",
          owner: "platform",
          title: "Travel memories",
          description: "A collection chosen by this guide for travelers.",
          image: "/storefront/luxury/journals.png",
          active: true,
          productIds: ["IX-MOROCCO-JOURNALS"],
        },
      ];
    });
    await expect(shop.locator(".ix-shop-brand")).toHaveText("Morocco Studio", {
      timeout: 10000,
    });
    await expect(shop.getByTestId("creator-profile")).toContainText(
      getGuideShopName({ name: "Updated Guide" }),
    );
    await expect(shop.locator(".ixitri-mobile-app")).toHaveAttribute(
      "lang",
      "es",
    );
    await expect(shop.locator("[data-home-product-id]")).toHaveCount(2);
    await expect(shop.getByTestId("featured-product")).toHaveAttribute(
      "data-product-id",
      "IX-MOROCCO-JOURNALS",
    );
    await shop.getByRole("button", { name: "Ver todos", exact: true }).click();
    await shop.getByLabel("Colección", { exact: true }).selectOption("travel");
    await expect(shop.getByRole("dialog")).toContainText(
      "A collection chosen by this guide",
    );
    await expect(shop.locator("[data-result-id]")).toHaveCount(1);
    await change(request, (state) => {
      state.guides.find((guide) => guide.code === "GUIDE_ABDE")!.status =
        "suspended";
    });
    await expect(
      shop.getByRole("heading", { name: "Esta tienda no está disponible" }),
    ).toBeVisible({ timeout: 10000 });
    await change(request, (state) => {
      state.guides.find((guide) => guide.code === "GUIDE_ABDE")!.status =
        "approved";
    });
    await expect(shop.getByTestId("creator-profile")).toBeVisible({
      timeout: 10000,
    });
    await change(request, (state) => {
      state.products = state.products.filter(
        (product) => product.id !== "IX-MOROCCO-JOURNALS",
      );
    });
    await expect(
      shop.locator('[data-home-product-id="IX-MOROCCO-JOURNALS"]'),
    ).toHaveCount(0, { timeout: 10000 });
  } finally {
    await tourist.close();
  }
});

test("translations saved in Admin reach other browsers and survive reopening Admin", async ({
  page,
  browser,
}) => {
  await signIn(page.request);
  await page.goto("/admin/languages");
  await page
    .getByLabel("Product", { exact: true })
    .selectOption("IX-MOROCCO-SCRAPBOOK");
  await page.getByLabel("Target language", { exact: true }).selectOption("FR");
  await page.getByLabel("Localized product title").fill("Souvenirs du Maroc");
  await page
    .getByLabel("Localized description")
    .fill("Un carnet pour conserver vos photographies et souvenirs du Maroc.");
  await page
    .getByRole("button", { name: "Save translation", exact: true })
    .click();
  await expect(page.locator("[data-sync-status=saved]")).toBeVisible();
  const tourist = await browser.newContext({ baseURL: origin });
  try {
    const shop = await tourist.newPage();
    await shop.goto("/r/GUIDE_ABDE?lang=fr");
    await expect(shop.getByTestId("featured-product")).toContainText(
      "Souvenirs du Maroc",
    );
  } finally {
    await tourist.close();
  }
  await page.reload();
  await page
    .getByLabel("Product", { exact: true })
    .selectOption("IX-MOROCCO-SCRAPBOOK");
  await page.getByLabel("Target language", { exact: true }).selectOption("FR");
  await expect(page.getByLabel("Localized product title")).toHaveValue(
    "Souvenirs du Maroc",
  );
});

test("an approved custom guide has a public route on another device", async ({
  browser,
  request,
}) => {
  await change(request, (state) => {
    state.guides.push({
      ...state.guides[0],
      id: "new-guide",
      code: "DEMO_NEWGUIDE123",
      name: "New Guide",
      status: "approved",
    });
  });
  const tourist = await browser.newContext({ baseURL: origin });
  try {
    const page = await tourist.newPage();
    const response = await page.goto("/r/DEMO_NEWGUIDE123?lang=en");
    expect(response?.status()).toBe(200);
    await expect(page.getByTestId("creator-profile")).toContainText(
      getGuideShopName({ name: "New Guide" }),
    );
    await expect(page.locator("[data-home-product-id]")).toHaveCount(4);
  } finally {
    await tourist.close();
  }
});

test("store design and uploaded guide photos reach a separate browser and product page", async ({
  page,
  browser,
}) => {
  await signIn(page.request);
  await change(page.request, (state) => {
    state.guides.find((guide) => guide.code === "GUIDE_ABDE")!.shopName =
      "Atlas Guide";
  });
  const tourist = await browser.newContext({ baseURL: origin });
  try {
    const shop = await tourist.newPage();
    await shop.goto("/r/GUIDE_ABDE?lang=en");
    await page.goto("/preview/shops/IX-G001/edit");
    await page
      .getByRole("button", { name: "Background & guide card", exact: true })
      .click();
    await page.getByLabel("Store name", { exact: true }).fill("Atlas Studio");
    await page
      .getByLabel("Preview guide display name", { exact: true })
      .fill("Atlas Guide");
    await page
      .getByLabel("Shared guide description", { exact: true })
      .fill("Fresh designs and stories from Morocco.");
    await page
      .getByLabel("Upload shared guide photo", { exact: true })
      .setInputFiles("public/storefront/luxury/journals.png");
    await page
      .getByLabel("Product page background image path or URL", { exact: true })
      .fill("/storefront/luxury/marrakech-product-background.png");
    await page
      .getByRole("button", { name: "Save store design", exact: true })
      .click();
    await expect(page.locator("[data-sync-status=saved]")).toBeVisible();
    await expect(shop.locator(".ix-shop-brand")).toHaveText("Atlas Studio", {
      timeout: 10000,
    });
    await expect(shop.getByTestId("creator-profile")).toContainText(
      "Atlas Guide",
    );
    await expect(
      shop.getByRole("img", { name: "Atlas Guide profile", exact: true }),
    ).toHaveAttribute("src", /^data:image\/jpeg/);
    await shop.getByRole("button", { name: "Buy $5.99", exact: true }).click();
    await expect(shop.locator(".ix-product-brand > span")).toHaveText(
      "Atlas Studio",
    );
    await expect(shop.locator(".ix-product-page")).toHaveAttribute(
      "style",
      /marrakech-product-background/,
    );
  } finally {
    await tourist.close();
  }
});

test("the shared editor updates all open guide shops and future guides without a guide selector", async ({
  page,
  browser,
  request,
}) => {
  const first = await browser.newContext({ baseURL: origin });
  const second = await browser.newContext({ baseURL: origin });
  try {
    const abde = await first.newPage();
    const salma = await second.newPage();
    await abde.goto("/r/GUIDE_ABDE?lang=en");
    await salma.goto("/r/GUIDE_SALMA?lang=en");
    await signIn(page.request);
    await page.goto("/admin/guide-shops");
    await expect(page.getByLabel("Guide shop", { exact: true })).toHaveCount(0);
    await page
      .getByRole("link", { name: "Edit store design", exact: true })
      .click();
    await expect(page).toHaveURL(/\/preview\/shops\/all\/edit/);
    await page
      .getByRole("button", { name: "Background & guide card", exact: true })
      .click();
    let dialog = page.getByRole("dialog");
    await dialog
      .getByLabel("Store name", { exact: true })
      .fill("One Morocco Shop");
    await dialog
      .getByLabel("Shared guide description", { exact: true })
      .fill("The same introduction in every guide shop.");
    await dialog
      .getByRole("button", { name: "Save store design", exact: true })
      .click();
    await expect(page.locator("[data-sync-status=saved]")).toBeVisible();
    await page
      .getByRole("button", { name: "Main product", exact: true })
      .click();
    dialog = page.getByRole("dialog");
    await dialog
      .getByLabel("Main product shown in the store", { exact: true })
      .selectOption("IX-MOROCCO-JOURNALS");
    await dialog
      .getByRole("checkbox", { name: "Morocco Gift Templates", exact: true })
      .uncheck();
    await dialog
      .getByRole("button", { name: "Save main product", exact: true })
      .click();
    await expect(page.locator("[data-sync-status=saved]")).toBeVisible();
    for (const shop of [abde, salma]) {
      await expect(shop.locator(".ix-shop-brand")).toHaveText(
        "One Morocco Shop",
        { timeout: 10000 },
      );
      await expect(shop.locator(".ix-profile-bio")).toHaveText(
        "The same introduction in every guide shop.",
      );
      await expect(shop.getByTestId("featured-product")).toHaveAttribute(
        "data-product-id",
        "IX-MOROCCO-JOURNALS",
      );
      await expect(
        shop.locator('[data-home-product-id="IX-MOROCCO-GIFTS"]'),
      ).toHaveCount(0);
    }
    await expect(abde.getByTestId("creator-profile")).toContainText(
      "Abdelilah",
    );
    await expect(salma.getByTestId("creator-profile")).toContainText("Salma");
    await page
      .getByRole("button", { name: "Add product", exact: true })
      .click();
    dialog = page.getByRole("dialog");
    const productId = await dialog
      .getByLabel("Internal product ID", { exact: true })
      .inputValue();
    await dialog
      .getByLabel("Product title", { exact: true })
      .fill("All Guides New Product");
    await dialog
      .getByLabel("Description", { exact: true })
      .fill("A new shared product for every existing and future guide.");
    await dialog
      .getByLabel("Normal display price", { exact: true })
      .fill("12.00");
    await dialog
      .getByRole("button", { name: "Save product", exact: true })
      .click();
    await expect(page.locator("[data-sync-status=saved]")).toBeVisible();
    for (const shop of [abde, salma])
      await expect(
        shop.locator(`[data-home-product-id="${productId}"]`),
      ).toContainText("All Guides New Product", { timeout: 10000 });
    await change(request, (state) => {
      state.guides.push({
        ...state.guides[0],
        id: "IX-G-FUTURE",
        name: "Future Guide",
        email: "future@example.com",
        code: "GUIDE_FUTURE",
        sales: 0,
        visits: 0,
        clicks: 0,
      });
    });
    const fresh = await second.newPage();
    await fresh.goto("/r/GUIDE_FUTURE?lang=en");
    await expect(fresh.getByTestId("creator-profile")).toContainText(
      getGuideShopName({ name: "Future Guide" }),
    );
    await expect(fresh.locator(".ix-shop-brand")).toHaveText(
      "One Morocco Shop",
    );
    await expect(
      fresh.locator(`[data-home-product-id="${productId}"]`),
    ).toContainText("All Guides New Product");
    const shared = (
      await (await request.get("/api/storefront/GUIDE_ABDE")).json()
    ).products.map((product: { id: string }) => product.id);
    for (const code of ["GUIDE_SALMA", "GUIDE_FUTURE"])
      expect(
        (
          await (await request.get(`/api/storefront/${code}`)).json()
        ).products.map((product: { id: string }) => product.id),
      ).toEqual(shared);
  } finally {
    await first.close();
    await second.close();
  }
});
