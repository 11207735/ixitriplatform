import { test, expect } from "@playwright/test";
import { catalogProducts } from "../src/features/products/catalog";
const publicProducts = catalogProducts.filter(
  (p) =>
    p.status === "active" && p.publicCollection && p.productType === "digital",
);

const categoryIds: Record<string, string[]> = {
  scrapbooks: ["IX-P301", "IX-P302", "IX-P303"],
  gifts: [],
  clothing: ["IX-P306", "IX-P307"],
  "journal-templates": ["IX-P302"],
  "instagram-stories": ["IX-P304"],
  "instagram-posts": ["IX-P305"],
  "canva-templates": [],
};

test("homepage is a gateway that opens Partners on a double click", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("main")).toHaveText("IXITRIThe Immortal star");
  await expect(page.getByRole("banner")).toHaveCount(0);
  await expect(page.getByRole("contentinfo")).toHaveCount(0);
  await expect(page.getByRole("link")).toHaveCount(0);
  const logo = page.getByRole("button", { name: "IXITRI", exact: true });
  await logo.click();
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/\/$/);
  await logo.dblclick();
  await expect(page).toHaveURL(/\/partners$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Local knowledge.",
  );
  await page.goto("/");
  await logo.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/partners$/);
});

test("homepage gateway opens Partners with a double tap on mobile", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:3100/");
    const logo = page.getByRole("button", { name: "IXITRI", exact: true });
    await expect(logo).toBeVisible();
    const box = await logo.boundingBox();
    expect(box).not.toBeNull();
    await page.touchscreen.tap(
      box!.x + box!.width / 2,
      box!.y + box!.height / 2,
    );
    await expect(page).toHaveURL(/\/$/);
    await page.touchscreen.tap(
      box!.x + box!.width / 2,
      box!.y + box!.height / 2,
    );
    await expect(page).toHaveURL(/\/partners$/);
  } finally {
    await context.close();
  }
});

test("primary pages and seven categories browse canonical IDs without inventing inventory", async ({
  page,
  request,
}) => {
  for (const [label, route] of [
    ["About", "/about"],
    ["Digital Products", "/digital-products"],
    ["Physical Products", "/physical-products"],
    ["Canva Templates", "/canva-templates"],
    ["Activities", "/activities"],
  ]) {
    await page.goto("/about");
    await page
      .getByRole("banner")
      .getByRole("link", { name: label, exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`${route}$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  await expect(page.getByText("COMING SOON", { exact: false })).toBeVisible();
  for (const [slug, ids] of Object.entries(categoryIds)) {
    await page.goto(`/categories/${slug}`);
    await expect(page).toHaveURL(new RegExp(`/categories/${slug}$`));
    expect(
      await page
        .locator(".mp-discovery .mp-card")
        .evaluateAll((items) =>
          items.map((item) => item.getAttribute("data-product-id")),
        ),
    ).toEqual(ids);
    if (!ids.length)
      await expect(
        page.getByRole("heading", { name: "A collection in the making." }),
      ).toBeVisible();
  }
  await page.goto("/digital-products");
  await expect(
    page.locator('.mp-card[data-product-type="digital"]'),
  ).toHaveCount(publicProducts.length);
  await page.goto("/physical-products");
  await expect(page.locator(".mp-card")).toHaveCount(0);
  for (const path of ["/contact", "/faq", "/privacy", "/terms"])
    expect((await request.get(path)).status()).toBe(200);
  for (const path of [
    "/categories/unknown",
    "/unknown-page",
    "/products/unknown",
  ])
    expect((await request.get(path)).status()).toBe(404);
});

test("catalog search, combined filters, sorting, and reset remain available", async ({
  page,
}) => {
  await page.goto("/about");
  await page
    .getByRole("banner")
    .getByRole("link", { name: "Search the collection" })
    .click();
  await expect(page).toHaveURL(/\/products#market-search$/);
  const gallery = page.locator(".mp-discovery");
  await gallery
    .getByRole("button", { name: "Scrapbook Styles", exact: true })
    .click();
  await expect(gallery.locator(".mp-card")).toHaveCount(3);
  await page
    .getByLabel("Search products", { exact: true })
    .fill("no-such-product");
  await expect(gallery.locator(".mp-empty")).toBeVisible();
  await gallery
    .locator(".mp-empty")
    .getByRole("button", { name: "Clear Filters" })
    .click();
  await page.getByLabel("Product language", { exact: true }).selectOption("FR");
  await expect(gallery.locator(".mp-card")).toHaveCount(4);
  await gallery
    .getByRole("button", { name: "Clear Filters", exact: true })
    .click();
  await page.getByLabel("Sort products").selectOption("low");
  const ids = await gallery
    .locator(".mp-card")
    .evaluateAll((items) =>
      items.map((item) => item.getAttribute("data-product-id")),
    );
  const prices = ids.map(
    (id) => publicProducts.find((p) => p.id === id)!.price.amountMinor,
  );
  expect(prices).toEqual([...prices].sort((a, b) => a - b));
  await page.goto("/products?category=Instagram+Templates");
  await expect(gallery.locator(".mp-card")).toHaveCount(2);
});

test("referral and language survive independent browsing and existing Etsy policy", async ({
  page,
  request,
}) => {
  await page.goto("/categories/journal-templates?ref=GUIDE_ABDE&lang=fr");
  await expect(
    page.getByRole("combobox", { name: "Collection language" }),
  ).toHaveValue("fr");
  await expect(page).toHaveURL(
    /\/categories\/journal-templates\?ref=GUIDE_ABDE&lang=fr/,
  );
  await page.locator('[data-product-id="IX-P302"] .mp-card-image').click();
  await expect(page).toHaveURL(
    /junk-journal-ephemera-kit\?ref=GUIDE_ABDE&lang=fr/,
  );
  await page.locator(".mp-breadcrumb").click();
  await expect(page).toHaveURL(/\/products\?lang=fr&ref=GUIDE_ABDE/);
  await page.goto("/categories/clothing?ref=GUIDE_ABDE&lang=fr");
  await expect(page.locator(".mp-empty")).toBeVisible();
  await page
    .getByRole("combobox", { name: "Collection language" })
    .selectOption("en");
  await expect(page).toHaveURL(
    /\/categories\/clothing\?ref=GUIDE_ABDE&lang=en/,
  );
  await page.locator('[data-product-id="IX-P306"] .mp-card-image').click();
  await expect(page).toHaveURL(
    /slow-days-botanical-t-shirt-design\?ref=GUIDE_ABDE&lang=en/,
  );
  await expect(page.locator(".mp-detail-info")).toContainText(
    "The garment is a design mockup and is not included.",
  );
  await expect(
    page.getByRole("button", { name: "View on Etsy" }),
  ).toBeDisabled();
  await expect(
    page
      .getByRole("banner")
      .getByRole("link", { name: "Digital Products", exact: true }),
  ).toHaveAttribute("href", /ref=GUIDE_ABDE/);
  await page.locator(".mp-breadcrumb").click();
  await expect(page).toHaveURL(/\/products\?lang=en&ref=GUIDE_ABDE/);
  await page.goto("/about?lang=es");
  await page
    .getByRole("banner")
    .getByRole("link", { name: "Digital Products", exact: true })
    .click();
  await expect(page).toHaveURL(/\/digital-products\?lang=es/);
  await page
    .getByRole("combobox", { name: "Collection language" })
    .selectOption("en");
  await expect(page).toHaveURL(/\/digital-products\?lang=en/);
  expect(
    (
      await request.get("/out/IX-P306?source=public", { maxRedirects: 0 })
    ).status(),
  ).toBe(503);
  for (const path of ["/admin", "/guide", "/partners", "/r/GUIDE_ABDE"])
    expect((await request.get(path)).status()).toBe(200);
});

test("homepage and new pages fit desktop, tablet, and mobile with loaded images", async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    await page.evaluate(() =>
      Array.from(document.images).forEach((image) => {
        image.loading = "eager";
      }),
    );
    await expect
      .poll(
        () =>
          page.evaluate(() =>
            Array.from(document.images).every(
              (image) => image.complete && image.naturalWidth > 0,
            ),
          ),
        { timeout: 20000 },
      )
      .toBe(true);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/ixitri-reference-${width}.png`,
      fullPage: true,
    });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("IXITRI");
    const centered = await page
      .getByRole("heading", { level: 1 })
      .boundingBox();
    expect(centered).not.toBeNull();
    expect(
      Math.abs(centered!.x + centered!.width / 2 - width / 2),
    ).toBeLessThan(2);
    await expect(page.getByRole("contentinfo")).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollHeight <= innerHeight,
      ),
    ).toBe(true);
    if (width <= 768) {
      await page.goto("/products");
      await page.getByLabel("Open navigation", { exact: true }).click();
      await page
        .getByRole("navigation", { name: "Mobile navigation", exact: true })
        .getByRole("link", { name: "About", exact: true })
        .click();
      await expect(page).toHaveURL(/\/about$/);
      await expect(
        page.getByRole("navigation", {
          name: "Mobile navigation",
          exact: true,
        }),
      ).toBeHidden();
    }
    for (const route of [
      "/about",
      "/digital-products",
      "/physical-products",
      "/canva-templates",
      "/activities",
      "/categories/journal-templates",
      "/contact",
      "/faq",
      "/privacy",
      "/terms",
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
  expect(errors).toEqual([]);
});
