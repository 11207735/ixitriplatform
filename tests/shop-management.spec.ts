import { test, expect, type Page } from "@playwright/test";

async function addProduct(
  page: Page,
  id: string,
  title: string,
  price = "100",
) {
  await page.getByRole("button", { name: "Add product", exact: true }).click();
  const form = page.getByRole("dialog");
  await expect(form.getByLabel("Currency", { exact: true })).toHaveValue("USD");
  await form.getByLabel("Internal product ID", { exact: true }).fill(id);
  await form.getByLabel("Product title", { exact: true }).fill(title);
  await form
    .getByLabel("Description", { exact: true })
    .fill("An original collection of printable memories and creative designs.");
  await form.getByLabel("Normal display price", { exact: true }).fill(price);
  await form
    .getByLabel("Add product image from device", { exact: true })
    .setInputFiles("public/marketplace/vintage-paper.png");
  return form;
}
async function addCollection(page: Page, title: string, productTitle: string) {
  await page
    .getByRole("button", { name: "Add collection", exact: true })
    .click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Collection title", { exact: true }).fill(title);
  await form
    .getByLabel("Collection description", { exact: true })
    .fill("A thoughtful selection of designs made for personal memories.");
  await form.getByRole("checkbox", { name: new RegExp(productTitle) }).check();
  await form
    .getByRole("button", { name: "Save collection", exact: true })
    .click();
  return page
    .locator(".ad-shop-collections article")
    .filter({ hasText: title });
}

test("shared Admin products appear on guide shop home pages and update open shop tabs", async ({
  page,
  context,
}) => {
  await page.goto("/admin/products");
  const shop = await context.newPage();
  await shop.goto("/r/GUIDE_ABDE?lang=en");
  await expect(
    shop.getByRole("button", { name: "Like", exact: true }),
  ).toBeEnabled();
  const form = await addProduct(
    page,
    "IX-SHAREDTEST",
    "New Shared Travel Kit",
    "25",
  );
  await expect(form.getByLabel("Status", { exact: true })).toHaveValue(
    "active",
  );
  await form
    .getByRole("button", { name: "Save demo product", exact: true })
    .click();
  await expect(form).toHaveCount(0);
  const card = shop.locator('[data-home-product-id="IX-SHAREDTEST"]');
  await expect(card).toBeVisible();
  await expect(card).toContainText("New Shared Travel Kit");
  await card.click();
  await expect(shop.getByRole("dialog")).toContainText("New Shared Travel Kit");
  await shop.getByRole("dialog").getByRole("button", { name: /^Buy / }).click();
  await expect(shop.locator(".ix-product-page")).toHaveAttribute(
    "data-product-id",
    "IX-SHAREDTEST",
  );
  await shop.reload();
  await expect(shop.getByRole("heading", { level: 1 })).toHaveText(
    "New Shared Travel Kit",
  );
  await shop.goto("/r/GUIDE_SALMA?lang=en");
  await expect(card).toBeVisible();
  await shop.setViewportSize({ width: 390, height: 844 });
  await expect(card).toBeInViewport();
  await shop.screenshot({
    path: "docs/previews/guide-admin-product-mobile.png",
  });
  expect(
    await shop.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByLabel("Search products or IDs").fill("New Shared Travel Kit");
  await page
    .getByRole("button", { name: "Edit New Shared Travel Kit", exact: true })
    .click();
  const edit = page.getByRole("dialog");
  await edit.getByLabel("Status", { exact: true }).selectOption("inactive");
  await edit
    .getByRole("button", { name: "Save demo product", exact: true })
    .click();
  await expect(card).toHaveCount(0);
  await shop.reload();
  await expect(card).toHaveCount(0);
});

test("Platform Edit is a minimal Partner Space launcher", async ({ page }) => {
  await page.goto("/admin/platform");
  await expect(
    page.getByRole("button", { name: "Add product", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Add collection", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Preview IXITRI Partner Space", exact: true })
    .dblclick();
  await expect(page).toHaveURL(/\/partners$/);
  await expect(
    page.getByRole("link", { name: "Login", exact: true }),
  ).toBeVisible();
});

test("products, collections and removals are shared across every guide shop", async ({
  page,
  context,
}) => {
  await page.goto("/admin/guide-shops");
  await expect(page.getByLabel("Guide shop", { exact: true })).toHaveCount(0);
  const form = await addProduct(
    page,
    "IX-GUIDETEST",
    "Shared Travel Journal",
    "200",
  );
  await form.getByRole("button", { name: "Save product", exact: true }).click();
  const collection = await addCollection(
    page,
    "Shared Treasures",
    "Shared Travel Journal",
  );
  await expect(collection).toBeVisible();
  const shops = await Promise.all([context.newPage(), context.newPage()]);
  for (const [index, shop] of shops.entries()) {
    await shop.goto(`/r/${index === 0 ? "GUIDE_ABDE" : "GUIDE_SALMA"}?lang=en`);
    await expect(
      shop.locator('[data-home-product-id="IX-GUIDETEST"]'),
    ).toContainText("Shared Travel Journal");
    await shop.getByRole("button", { name: "View All", exact: true }).click();
    await shop
      .getByLabel("Collection", { exact: true })
      .selectOption(
        (await collection.getAttribute("data-collection-id")) ?? "",
      );
    await expect(shop.locator('[data-result-id="IX-GUIDETEST"]')).toBeVisible();
    await shop.keyboard.press("Escape");
  }
  await page
    .getByLabel("Search shop products", { exact: true })
    .fill("Shared Travel Journal");
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Remove product", exact: true })
    .click();
  for (const shop of shops)
    await expect(
      shop.locator('[data-home-product-id="IX-GUIDETEST"]'),
    ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Add existing products", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("checkbox", { name: "Shared Travel Journal", exact: true })
    .check();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Add selected products", exact: true })
    .click();
  for (const shop of shops)
    await expect(
      shop.locator('[data-home-product-id="IX-GUIDETEST"]'),
    ).toBeVisible();
  await collection
    .getByRole("button", { name: "Delete collection", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete collection", exact: true })
    .click();
  await expect(collection).toHaveCount(0);
  for (const shop of shops) {
    await shop.getByRole("button", { name: "View All", exact: true }).click();
    await expect(
      shop
        .getByLabel("Collection", { exact: true })
        .getByRole("option", { name: "Shared Treasures", exact: true }),
    ).toHaveCount(0);
  }
});

test("editing an inherited guide product updates the shared product across guides", async ({
  page,
}) => {
  await page.goto("/admin/guide-shops");
  await page
    .getByRole("button", { name: "Add existing products", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("checkbox", { name: "Agafay Desert Scrapbook", exact: true })
    .check();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Add selected products", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Search shop products", exact: true })
    .fill("Agafay Desert Scrapbook");
  await page
    .getByRole("button", { name: "Edit Agafay Desert Scrapbook", exact: true })
    .click();
  const form = page.getByRole("dialog");
  const copyId = await form
    .getByLabel("Internal product ID", { exact: true })
    .inputValue();
  expect(copyId).toBe("IX-P101");
  await form
    .getByLabel("Product title", { exact: true })
    .fill("Abde Personal Agafay");
  await form
    .getByLabel("Description", { exact: true })
    .fill("A personal Agafay scrapbook chosen only for this guide shop.");
  await form.getByLabel("Normal display price", { exact: true }).fill("20");
  await form
    .getByLabel("Apply a reduction (optional)", { exact: true })
    .uncheck();
  await form.getByRole("button", { name: "Save product", exact: true }).click();
  await page.goto("/r/GUIDE_ABDE?lang=all");
  await expect(
    page.locator(`[data-home-product-id="${copyId}"]`),
  ).toContainText("Abde Personal Agafay");
  await expect(page.locator('[data-home-product-id="IX-P101"]')).toHaveCount(1);
  await page.goto("/r/GUIDE_SALMA?lang=all");
  await expect(page.locator('[data-home-product-id="IX-P101"]')).toContainText(
    "Abde Personal Agafay",
  );
  await page.locator('[data-home-product-id="IX-P101"]').click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("button", { name: "Buy $20.00", exact: true }),
  ).toBeVisible();
});

test("a locally approved guide can preview a new shop without a configured public referral route", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto("/admin/guide-shops");
  const form = await addProduct(
    page,
    "IX-BOOTSTRAPTEST",
    "Bootstrap Guide Kit",
  );
  await form.getByRole("button", { name: "Save product", exact: true }).click();
  await page.evaluate(() => {
    const key = "ixitri-platform-demo-v1";
    const saved = JSON.parse(localStorage.getItem(key)!);
    saved.guides.push({
      ...saved.guides[0],
      id: "IX-G-LOCAL",
      name: "Local Approved Guide",
      email: "local-guide@example.com",
      code: "DEMO_LOCAL",
      status: "approved",
    });
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.goto("/preview/shops/IX-G-LOCAL");
  await expect(page).toHaveURL(/\/preview\/shops\/IX-G-LOCAL/);
  await expect(page.getByTestId("creator-profile")).toContainText(
    "Local Approved Guide",
  );
  await expect(page.locator(".sf-local-shop-notice")).toContainText(
    "Local shop preview",
  );
  await expect(
    page.locator('[data-home-product-id="IX-BOOTSTRAPTEST"]'),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  const dock = await page
    .getByRole("navigation", { name: "Shop navigation", exact: true })
    .boundingBox();
  expect(dock).not.toBeNull();
  expect(dock!.y + dock!.height).toBeLessThanOrEqual(844);
  await expect(
    page.locator('[data-home-product-id="IX-BOOTSTRAPTEST"]'),
  ).toBeVisible();
});
