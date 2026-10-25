import { test, expect } from "@playwright/test";
import { catalogProducts } from "../src/features/products/catalog";
const sections = [
  "products",
  "guides",
  "guide-accounts",
  "referrals",
  "promo-codes",
  "etsy-orders",
  "commissions",
  "wallets",
  "payouts",
  "traffic",
  "sales",
  "guide-performance",
  "reports",
  "languages",
  "settings",
  "audit-logs",
  "profile",
  "logout",
  "platform",
  "gifts",
  "messages",
  "qr-cards",
];
test("all admin sections render; unknown routes show the not-found page", async ({
  page,
  request,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const section of ["", ...sections]) {
    const response = await page.goto(`/admin${section ? `/${section}` : ""}`);
    expect(response?.status()).toBe(200);
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator(".ad-demo-banner")).toContainText(
      "Demo workspace",
    );
  }
  const missing = await request.get("/admin/nonexistent");
  // This Next.js version keeps status 200 once a response has started streaming.
  expect([200, 404]).toContain(missing.status());
  await page.goto("/admin/nonexistent");
  await expect(
    page.getByRole("heading", {
      name: "Workspace page not found",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
    "content",
    /\bnoindex\b/,
  );
  expect(errors).toEqual([]);
});
test("overview range, chart inspection, collapse and demo export work", async ({
  page,
}) => {
  await page.goto("/admin");
  const original = await page.locator(".ad-stat-value").first().innerText();
  await page.getByRole("combobox", { name: "Date range" }).selectOption("7");
  await expect(page.locator(".ad-stat-value").first()).not.toHaveText(
    original!,
  );
  await page.getByLabel("Previous period", { exact: true }).check();
  await expect(page.locator(".ad-chart-tooltip")).toContainText("Previous:");
  await page.getByRole("slider", { name: "Inspect chart day" }).focus();
  await page.keyboard.press("ArrowRight");
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(page.locator(".admin-app")).toHaveClass(/ad-collapsed/);
  await page.getByRole("button", { name: "Expand sidebar" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export", exact: true }).click();
  expect((await download).suggestedFilename()).toBe(
    "ixitri-DEMO-report-7days.csv",
  );
  await page.getByRole("button", { name: "Dismiss message" }).click();
  await page.getByRole("combobox", { name: "Date range" }).selectOption("30");
  await page.screenshot({
    path: "test-results/admin-desktop.png",
    fullPage: true,
  });
});
test("products validate, add, edit, paginate, delete and persist on reload", async ({
  page,
}) => {
  await page.goto("/admin/products");
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.locator(".ad-pagination")).toContainText(
    `Page 2 of ${Math.ceil(catalogProducts.length / 5)}`,
  );
  await page.getByRole("button", { name: "Add product", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Currency", { exact: true })).toHaveValue(
    "USD",
  );
  await dialog.getByLabel("Internal product ID").fill("IX-P007");
  await dialog
    .getByLabel("Product title", { exact: true })
    .fill("Demo Sahara planner");
  await dialog
    .getByLabel("Description", { exact: true })
    .fill("A sample digital planner for Sahara travel.");
  await dialog
    .getByLabel("Etsy listing URL", { exact: true })
    .fill("https://evil.example/listing/123456789/test");
  await dialog
    .getByLabel("Normal display price", { exact: true })
    .fill("12.00");
  await expect(
    dialog.getByLabel("Fixed Commission Amount", { exact: true }),
  ).toHaveValue("5.00");
  await dialog
    .getByLabel("Fixed Commission Amount", { exact: true })
    .fill("3.00");
  await dialog.getByRole("button", { name: "Save demo product" }).click();
  await expect(dialog.getByRole("alert")).toContainText(
    "HTTPS Etsy listing URL",
  );
  await dialog
    .getByLabel("Etsy listing URL", { exact: true })
    .fill("https://www.etsy.com/listing/123456789/test");
  await dialog.getByRole("button", { name: "Save demo product" }).click();
  await expect(dialog).not.toBeVisible();
  await page
    .getByRole("textbox", { name: "Search products or IDs" })
    .fill("Sahara");
  await expect(page.getByRole("table")).toContainText("Demo Sahara planner");
  await page
    .getByRole("button", { name: "Edit Demo Sahara planner", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByLabel("Product title", { exact: true })
    .fill("Demo Sahara journal");
  await page.getByRole("button", { name: "Save demo product" }).click();
  await expect(page.getByRole("table")).toContainText("Demo Sahara journal");
  await page
    .getByRole("button", { name: "Delete Demo Sahara journal" })
    .click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByRole("table")).toContainText("Demo Sahara journal");
  await page
    .getByRole("button", { name: "Delete Demo Sahara journal" })
    .click();
  await page
    .getByRole("button", { name: "Delete demo product", exact: true })
    .click();
  await expect(page.getByText("No matching records")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("table")).not.toContainText("Sahara");
});
test("guide approval is local, codes are readonly and audit is labeled preview", async ({
  page,
}) => {
  await page.goto("/admin/guides");
  await page
    .getByRole("button", { name: "Edit Youssef · Demo", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByLabel("Assigned referral / Etsy promo code"),
  ).toHaveAttribute("readonly", "");
  await dialog.getByRole("button", { name: "Preview approval" }).click();
  await dialog
    .getByLabel("Correction or approval reason")
    .fill("Reviewed this synthetic guide application.");
  await dialog.getByRole("button", { name: "Save demo guide" }).click();
  await page
    .getByRole("combobox", { name: "Filter guide status" })
    .selectOption("approved");
  await expect(page.getByRole("table")).toContainText("Youssef");
  await page.getByRole("link", { name: "Audit Logs", exact: true }).click();
  await expect(page.getByRole("table")).toContainText("Local: guide edited");
});
test("review drafts cannot verify sales, prevent local duplicates and never credit earnings", async ({
  page,
}) => {
  await page.goto("/admin/etsy-orders");
  await page.getByRole("button", { name: "New review draft" }).click();
  let dialog = page.getByRole("dialog");
  async function fillDraft() {
    await dialog.getByLabel("Etsy shop ID", { exact: true }).fill("123456789");
    await dialog.getByLabel("Etsy order ID", { exact: true }).fill("80125");
    await dialog
      .getByLabel("Etsy order line item ID", { exact: true })
      .fill("90125");
    await dialog
      .getByLabel("Applied promo code", { exact: true })
      .fill("guide_abde");
    await dialog.getByLabel("Order total", { exact: true }).fill("12.00");
    await dialog.getByLabel("Order date", { exact: true }).fill("2026-10-10");
    await dialog
      .getByLabel("Sample evidence review note", { exact: true })
      .fill("Synthetic receipt for preview review only.");
  }
  await fillDraft();
  await expect(dialog.getByLabel("Matched guide (preview lookup)")).toHaveValue(
    "Abdelilah · Demo",
  );
  await expect(
    dialog.getByLabel("Authentic evidence upload", { exact: true }),
  ).toBeDisabled();
  await dialog.getByRole("button", { name: "Add local review draft" }).click();
  await page.getByRole("button", { name: "Review order 80125" }).click();
  await expect(
    page.getByRole("button", {
      name: "Approve attribution · backend required",
    }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.getByRole("button", { name: "New review draft" }).click();
  dialog = page.getByRole("dialog");
  await fillDraft();
  await dialog.getByRole("button", { name: "Add local review draft" }).click();
  await expect(dialog.getByRole("alert")).toContainText("already exists");
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Guide Wallets", exact: true }).click();
  await expect(page.locator(".ad-wallet-summary")).toContainText("$138.00");
});
test("coupon evidence drafts never mark a coupon verified", async ({
  page,
}) => {
  await page.goto("/admin/promo-codes");
  await page.getByRole("button", { name: "Evidence workflow" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Etsy shop ID").fill("123456789");
  await dialog.getByLabel("Applicable Etsy listing IDs").fill("1000000001");
  await dialog
    .getByLabel("Evidence review reference (sample only)")
    .fill("Synthetic coupon review reference only.");
  await dialog.getByLabel("Coupon created date").fill("2026-10-09");
  await expect(
    dialog.getByRole("button", { name: "Verify coupon · backend required" }),
  ).toBeDisabled();
  await dialog
    .getByRole("button", { name: "Prepare demo review draft" })
    .click();
  await expect(
    page.getByRole("table").getByText("unverified", { exact: true }),
  ).toHaveCount(4);
  await expect(page.getByRole("table")).toContainText(
    "Local review draft present",
  );
});
test("responsive layout, mobile drawer, forms and public pages are preserved", async ({
  page,
}) => {
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/admin");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await expect(page.locator(".ad-kpi-grid .ad-stat-card")).toHaveCount(4);
  }
  await page.getByRole("button", { name: "Open navigation" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("link", { name: "Products", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator(".ad-section-intro")).toContainText(
    "Your digital & physical collection",
  );
  await page.getByRole("button", { name: "Add product", exact: true }).click();
  await expect(
    page.getByRole("dialog").getByLabel("Product title", { exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page.screenshot({
    path: "test-results/admin-mobile.png",
    fullPage: true,
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("IXITRI");
  await expect(page.locator(".mp-header")).toHaveCount(0);
  await expect(page.getByRole("contentinfo")).toHaveCount(0);
  await expect(page.locator(".admin-app")).toHaveCount(0);
  for (const path of ["/products", "/login"]) {
    expect((await page.goto(path))?.status()).toBe(200);
    await expect(page.locator(".mp-header")).toBeVisible();
  }
});
