import { test, expect } from "@playwright/test";
import { catalogProducts } from "./fixtures/catalog";
import {
  validateEtsyListingUrl,
  getActivePromotion,
  isVisibleInLanguage,
} from "../src/features/storefront/rules";
import { getGuideStorePath } from "../src/features/guides/store-links";
import { defaultGuideShops } from "../src/features/platform/shop-catalog";
import type { VerifiedStoreCoupon } from "../src/features/storefront/types";

test("approved guide shops use the luxury storefront and keep private fields off tourist payloads", async ({
  page,
  request,
}) => {
  for (const [code, name] of [
    ["GUIDE_ABDE", "Abdelilah"],
    ["GUIDE_SALMA", "Salma"],
  ]) {
    expect((await page.goto(`/r/${code}?lang=en`))?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(page.getByTestId("featured-product")).toHaveAttribute(
      "data-product-id",
      "IX-P101",
    );
    await expect(page.getByTestId("featured-product")).toContainText(
      "Morocco Scrapbook Template",
    );
    await expect(
      page.getByRole("button", { name: "Buy $10.00", exact: true }),
    ).toBeVisible();
    await expect(
      page.locator(".site-header,.site-footer,.pk-guide-sidebar,.admin-app"),
    ).toHaveCount(0);
  }
  const html = await (await request.get("/r/GUIDE_ABDE?lang=en")).text();
  for (const field of [
    "commissionPolicyId",
    "pendingMinor",
    "availableMinor",
    "maskedIdentifier",
    "accountHolder",
    "abdelilah@example.com",
    "DEMO-80131",
    '\\"commission\\":',
  ])
    expect(html).not.toContain(field);
  await expect(page.getByRole("main")).not.toContainText("commission");
  await page.getByRole("button", { name: "Buy $10.00", exact: true }).click();
  await expect(page.locator(".ix-product-page")).toHaveAttribute(
    "data-product-id",
    "IX-P101",
  );
  await expect(
    page.getByRole("button", { name: "Buy on Etsy", exact: true }),
  ).toBeDisabled();
});

test("language, history and product deep links preserve the selected guide product", async ({
  page,
}) => {
  await page.goto("/r/GUIDE_ABDE?product=IX-P102");
  await expect(page.locator(".ixitri-mobile-app")).toHaveAttribute(
    "lang",
    "fr",
  );
  const fr = catalogProducts.find((product) => product.id === "IX-P102")!
    .translations!.FR!.title;
  await expect(page.getByTestId("featured-product")).toContainText(fr);
  await page
    .getByRole("button", { name: "Custom Design & Help", exact: true })
    .click();
  await page.getByLabel("Shop language").selectOption("es");
  await expect(page.locator(".ixitri-mobile-app")).toHaveAttribute(
    "lang",
    "es",
  );
  await expect(page.getByTestId("featured-product")).toHaveAttribute(
    "data-product-id",
    "IX-P102",
  );
  await page.getByRole("button", { name: "Close panel", exact: true }).click();
  await page.goBack();
  await expect(page.locator(".ixitri-mobile-app")).toHaveAttribute(
    "lang",
    "fr",
  );
  await page.goto("/r/GUIDE_ABDE?lang=en&product=IX-P102");
  await expect(page.getByTestId("featured-product")).toContainText(
    "Ourika Valley Memory Journal",
  );
});

test("product detail panel and gallery stay in the guide shop", async ({
  page,
}) => {
  await page.goto("/r/GUIDE_ABDE?lang=en");
  await page
    .getByRole("button", {
      name: "View Morocco Scrapbook Template",
      exact: true,
    })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Morocco Scrapbook Template",
    exact: true,
  });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(
    catalogProducts.find((product) => product.id === "IX-P101")!.description,
  );
  await page
    .getByRole("button", { name: "Product image 2", exact: true })
    .click();
  await expect(dialog.locator("img").first()).toHaveAttribute(
    "alt",
    catalogProducts.find((product) => product.id === "IX-P101")!.gallery![1]
      .alt,
  );
  await page
    .getByRole("button", { name: "Product image 1", exact: true })
    .click();
  await expect(dialog.locator("img").first()).toHaveAttribute(
    "alt",
    "Morocco Scrapbook Template",
  );
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("promo copy and My Store entry points use the assigned demo guide code", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/r/GUIDE_ABDE?lang=en");
  await page
    .getByRole("button", { name: "Copy promo code", exact: true })
    .click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "GUIDE_ABDE",
  );
  await page.goto("/guide?ref=GUIDE_SALMA&accountId=IX-G002");
  await page.getByRole("button", { name: "Open guide menu" }).click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("link", { name: "Open my store", exact: true }),
  ).toHaveAttribute("href", "/r/GUIDE_ABDE");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/guide/profile");
  await expect(
    page.getByRole("link", { name: "Open my store", exact: true }),
  ).toHaveAttribute("href", "/r/GUIDE_ABDE");
  await page.goto("/guide/store");
  await expect(
    page
      .locator(".pk-store-intro")
      .getByRole("link", { name: "View My Store", exact: true }),
  ).toHaveAttribute("href", "/r/GUIDE_ABDE");
  await expect(page.locator(".pk-store-catalog article")).toHaveCount(
    catalogProducts.filter(
      (p) =>
        defaultGuideShops["IX-G001"].assignedProductIds.includes(p.id) &&
        p.status === "active" &&
        isVisibleInLanguage(p, "fr"),
    ).length,
  );
  await page
    .getByRole("button", { name: "Copy Store Link", exact: true })
    .click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "http://127.0.0.1:3100/r/GUIDE_ABDE",
  );
  // Exercise the Web Share branch without opening an operating-system share sheet.
  let sharedUrl = "";
  await page.exposeFunction("captureStoreShare", (data: { url: string }) => {
    sharedUrl = data.url;
  });
  await page.evaluate(() =>
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: (data: ShareData) =>
        (
          window as unknown as {
            captureStoreShare: (data: ShareData) => Promise<void>;
          }
        ).captureStoreShare(data),
    }),
  );
  await page.getByRole("button", { name: "Share Store", exact: true }).click();
  await expect.poll(() => sharedUrl).toBe("http://127.0.0.1:3100/r/GUIDE_ABDE");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download QR", exact: true }).click();
  expect((await download).suggestedFilename()).toBe(
    "ixitri-DEMO-GUIDE_ABDE-qr.png",
  );
});

test("ineligible guides and unknown/inactive products cannot activate storefront purchases", async ({
  page,
  request,
}) => {
  for (const [code, status] of [
    ["GUIDE_YOUSSEF", "pending"],
    ["GUIDE_LINA", "suspended"],
  ]) {
    await page.goto(`/r/${code}?lang=en`);
    await expect(page.locator(".sf-unavailable-store")).toContainText(status);
    await expect(page.locator(".sf-product-card,.sf-promo-banner")).toHaveCount(
      0,
    );
    expect(
      (
        await request.get(`/out/IX-P101?ref=${code}`, { maxRedirects: 0 })
      ).status(),
    ).toBe(403);
  }
  expect((await request.get("/r/GUIDE_UNKNOWN")).status()).toBe(404);
  expect((await request.get("/r/GUIDE_ABDE?product=IX-P004")).status()).toBe(
    404,
  );
  expect((await request.get("/r/GUIDE_ABDE?product=IX-P999")).status()).toBe(
    404,
  );
  expect(
    getGuideStorePath({
      status: "pending",
      referralCode: "GUIDE_ABDE",
      promoCode: "GUIDE_ABDE",
    }),
  ).toBeNull();
  expect(
    getGuideStorePath({
      status: "approved",
      referralCode: "GUIDE_ABDE",
      promoCode: "GUIDE_OTHER",
    }),
  ).toBeNull();
});

test("outbound routes fail closed and never accept arbitrary destinations or claim tracking", async ({
  page,
  request,
}) => {
  for (const [path, status] of [
    ["/out/IX-P101", 400],
    ["/out/IX-P101?ref=GUIDE_ABDE&ref=GUIDE_SALMA", 400],
    ["/out/IX-P101?ref=GUIDE_ABDE&url=https://evil.example", 400],
    ["/out/IX-P101?ref=GUIDE_UNKNOWN", 404],
    ["/out/IX-P004?ref=GUIDE_ABDE", 404],
    ["/out/IX-P999?ref=GUIDE_ABDE", 404],
    ["/out/IX-P101?ref=GUIDE_ABDE&lang=en", 503],
  ] as const) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(status);
    expect(response.headers()["location"]).toBeUndefined();
    expect(response.headers()["x-ixitri-tracking"]).toBe("unavailable");
    expect(response.headers()["cache-control"]).toBe("no-store");
  }
  await page.goto("/out/IX-P101?ref=GUIDE_ABDE&lang=es");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "aún no está conectado",
  );
  await page.getByRole("link").click();
  await expect(page).toHaveURL(/\/r\/GUIDE_ABDE\?lang=es&product=IX-P101/);
});

test("listing identity and discount guards require approved authentic evidence and applicability", () => {
  const valid = "https://www.etsy.com/listing/123456789/test-listing";
  expect(validateEtsyListingUrl(valid, "123456789")).toBe(valid);
  for (const url of [
    `${valid}?ref=shop_home_active_1&click_key=test%2Bkey#details`,
    "https://www.etsy.com/fr/listing/123456789/test-listing?ref=share",
  ])
    expect(validateEtsyListingUrl(url, "123456789")).toBe(url);
  for (const url of [
    "http://www.etsy.com/listing/123456789/test",
    "https://etsy.com.evil.example/listing/123456789/test",
    "https://evil.example@www.etsy.com/listing/123456789/test",
    "https://www.etsy.com:444/listing/123456789/test",
    "javascript:alert(1)",
    `${valid}\r\nX-Injected:yes`,
    ` ${valid}`,
    `${valid}\t`,
    "https://www.etsy.com\\listing\\123456789\\test",
  ])
    expect(validateEtsyListingUrl(url)).toBeNull();
  expect(validateEtsyListingUrl(valid, "999")).toBeNull();
  // Synthetic unit fixtures below are never stored in the application’s empty verification configuration.
  const product = catalogProducts.find((p) => p.id === "IX-P101")!;
  const now = Date.parse("2026-10-10T12:00:00Z");
  const coupon: VerifiedStoreCoupon = {
    code: "GUIDE_ABDE",
    status: "verified",
    shopId: "12345",
    verifiedAt: "2026-10-01T00:00:00Z",
    evidenceReference: "unit-test-only",
    activeFrom: "2026-10-01T00:00:00Z",
    expiresAt: "2026-11-01T00:00:00Z",
    applicableListingIds: [product.etsyListingId!],
    discount: { amountMinor: 100, currency: "USD" },
  };
  expect(
    getActivePromotion(product, "GUIDE_ABDE", coupon, true, now)?.price
      .amountMinor,
  ).toBe(900);
  for (const c of [
    { ...coupon, status: "unverified" as const },
    { ...coupon, evidenceReference: "" },
    { ...coupon, code: "GUIDE_OTHER" },
    { ...coupon, applicableListingIds: [] },
    { ...coupon, expiresAt: "2026-10-01T00:00:00Z" },
    { ...coupon, discount: { amountMinor: 100, currency: "EUR" } },
  ])
    expect(getActivePromotion(product, "GUIDE_ABDE", c, true, now)).toBeNull();
  expect(
    getActivePromotion(product, "GUIDE_ABDE", coupon, false, now),
  ).toBeNull();
});

test("admin can preview a neutral physical product and reference its image without publishing", async ({
  page,
}) => {
  await page.goto("/admin/products");
  await page.getByRole("button", { name: "Add product", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Internal product ID", { exact: true })
    .fill("IX-P299");
  await dialog
    .getByLabel("Product type", { exact: true })
    .selectOption("physical");
  await dialog
    .getByLabel("Product title", { exact: true })
    .fill("Sample Artisan Gift");
  await dialog
    .getByLabel("Description", { exact: true })
    .fill("An illustrative physical gift for the local admin session only.");
  await dialog
    .getByLabel("Product image reference", { exact: true })
    .fill("/storefront/artisan-collection.png");
  await dialog
    .getByLabel("Image provenance", { exact: true })
    .selectOption("generated_photo");
  await dialog
    .getByLabel("Product category", { exact: true })
    .selectOption("Artisan Home & Gifts");
  await dialog.getByLabel("Normal display price", { exact: true }).fill("25");
  await dialog.getByLabel("Fixed Commission Amount", { exact: true }).fill("3");
  await dialog.getByLabel("EN", { exact: true }).uncheck();
  await dialog
    .getByRole("button", { name: "Save demo product", exact: true })
    .click();
  await expect(dialog).toHaveCount(0);
  await page.getByLabel("Search products or IDs").fill("Sample Artisan Gift");
  await expect(page.getByRole("table")).toContainText("Physical Item");
  await expect(page.getByRole("table")).toContainText("Language-independent");
  await page
    .getByRole("button", { name: "View Sample Artisan Gift", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText("Created");
  await expect(page.getByRole("dialog")).toContainText("Updated");
  await page.goto("/r/GUIDE_ABDE?lang=all");
  const shopCard = page.locator('[data-home-product-id="IX-P299"]');
  await expect(shopCard).toBeVisible();
  await expect(shopCard).toContainText("Sample Artisan Gift");
  await shopCard.click();
  await expect(page.getByRole("dialog")).toContainText("Sample Artisan Gift");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("featured-product")).not.toContainText(
    "Sample Artisan Gift",
  );
});

test("tourist and store-sharing screens fit mobile/tablet/desktop", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const route of [
      "/r/GUIDE_ABDE",
      "/r/GUIDE_ABDE?lang=es",
      "/r/GUIDE_ABDE?lang=ar",
      "/r/GUIDE_ABDE?lang=en&product=IX-P201",
      "/guide/store",
    ]) {
      await page.goto(route);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `${route} at ${width}`,
      ).toBe(true);
    }
  }
  await page.goto("/guide/store");
  await page.getByRole("button", { name: "Open guide menu" }).click();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Open my store", exact: true })
    .click();
  await expect(page).toHaveURL(/\/r\/GUIDE_ABDE$/);
  await page.screenshot({
    path: "test-results/storefront-mobile.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/r/GUIDE_ABDE?lang=en");
  await page.screenshot({
    path: "test-results/storefront-desktop.png",
    fullPage: true,
  });
  await page.goto("/guide/store");
  await page.screenshot({
    path: "test-results/store-sharing-desktop.png",
    fullPage: true,
  });
  expect(errors).toEqual([]);
});
