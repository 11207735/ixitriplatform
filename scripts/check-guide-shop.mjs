import { chromium, expect } from "@playwright/test";

const origin = process.env.GUIDE_SHOP_ORIGIN ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`${origin}/r/GUIDE_ABDE`);
  await expect(
    page.getByRole("button", { name: "Follow", exact: true }),
  ).toBeEnabled();
  await expect(page.getByTestId("creator-profile")).toContainText("Abdelilah");
  await expect(page.getByTestId("featured-product")).toHaveAttribute(
    "data-product-id",
    "IX-P101",
  );
  await page.screenshot({ path: "docs/previews/guide-live-desktop.png" });
  console.log(
    "Live GUIDE_ABDE storefront: profile and featured product visible.",
  );

  // Reproduce a persisted catalog from before the assigned sample products existed.
  await page.goto(`${origin}/guide/profile`);
  await page.getByLabel("Guide profile preview").selectOption("IX-G002");
  await page.evaluate(() => {
    const key = "ixitri-platform-demo-v1";
    const saved = JSON.parse(localStorage.getItem(key));
    const assigned = saved.shops["IX-G001"].assignedProductIds;
    saved.products = saved.products.filter(
      (product) => !assigned.includes(product.id),
    );
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.goto(`${origin}/r/GUIDE_ABDE`);
  await expect(
    page.getByRole("button", { name: "Follow", exact: true }),
  ).toBeEnabled();
  await expect(page.getByTestId("featured-product")).toHaveAttribute(
    "data-product-id",
    "IX-P101",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByTestId("creator-profile")).toBeVisible();
  await expect(page.getByTestId("featured-product")).toBeVisible();
  await page.screenshot({ path: "docs/previews/guide-live-mobile.png" });
  expect(errors).toEqual([]);
  console.log(
    "Older saved catalog: assigned products recovered; mobile shop visible.",
  );

  await page.goto(`${origin}/admin/products`);
  await page.getByRole("button", { name: "Add product", exact: true }).click();
  const form = page.getByRole("dialog");
  await form
    .getByLabel("Internal product ID", { exact: true })
    .fill("IX-LIVESHARED");
  await form
    .getByLabel("Product title", { exact: true })
    .fill("New Morocco Travel Kit");
  await form
    .getByLabel("Description", { exact: true })
    .fill("A newly added travel kit from the Admin product catalog.");
  await form.getByLabel("Normal display price", { exact: true }).fill("19");
  await form
    .getByLabel("Product image reference", { exact: true })
    .fill("/marketplace/journal-kit.png");
  await form
    .getByRole("button", { name: "Save demo product", exact: true })
    .click();
  await expect(form).toHaveCount(0);
  await page.goto(`${origin}/r/GUIDE_ABDE`);
  const card = page.locator('[data-home-product-id="IX-LIVESHARED"]');
  await expect(card).toBeVisible();
  await card.click();
  await expect(page.getByRole("dialog")).toContainText(
    "New Morocco Travel Kit",
  );
  await page.getByRole("dialog").getByRole("button", { name: /^Buy / }).click();
  await expect(page.locator(".ix-product-page")).toHaveAttribute(
    "data-product-id",
    "IX-LIVESHARED",
  );
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "New Morocco Travel Kit",
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${origin}/r/GUIDE_SALMA`);
  await expect(card).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(card).toBeInViewport();
  await page.goto(`${origin}/r/GUIDE_ABDE`);
  await expect(card).toBeInViewport();
  await page.screenshot({
    path: "docs/previews/guide-admin-product-live-mobile.png",
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(card).toBeInViewport();
  await page.screenshot({
    path: "docs/previews/guide-admin-product-live-desktop.png",
  });
  expect(errors).toEqual([]);
  console.log(
    "Admin product creation: new product is visible and opens from the GUIDE_ABDE home page.",
  );
} finally {
  await browser.close();
}
