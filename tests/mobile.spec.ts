import { test, expect } from "@playwright/test";
import { adminSections } from "../src/features/admin/navigation";

const routes = [
  "/",
  "/products",
  "/products/vintage-botanical-scrapbook-papers",
  "/products/stay-creative-hoodie-design",
  "/login",
  "/register",
  "/partners",
  "/guide/login",
  "/guide/register",
  "/guide",
  "/guide/products",
  "/guide/store",
  "/guide/qr",
  "/guide/wallet",
  "/guide/profile",
  "/r/GUIDE_ABDE",
  "/r/GUIDE_SALMA",
  "/r/GUIDE_YOUSSEF",
  "/r/GUIDE_ABDE?lang=ar",
  "/admin",
  "/this-page-does-not-exist",
  "/admin/not-a-section",
  "/products/unknown",
  "/r/UNKNOWN",
  "/r/GUIDE_LINA",
  "/r/GUIDE_ABDE?product=IX-P001&lang=en",
  "/out/IX-P001?ref=GUIDE_ABDE&lang=fr",
  ...adminSections.map((section) => `/admin/${section}`),
];
test.use({ isMobile: true, hasTouch: true });

test("all public, guide and admin pages fit narrow phones with readable form controls", async ({
  page,
}) => {
  test.setTimeout(180000);
  const failures: string[] = [];
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const width of [320, 390, 430, 768]) {
    await page.setViewportSize({ width, height: 740 });
    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator("main")).toBeVisible();
      const issues = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth > innerWidth + 1;
        const smallInputs = [
          ...document.querySelectorAll<HTMLInputElement>(
            "input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range]):not([type=color]), select, textarea",
          ),
        ]
          .filter(
            (el) =>
              el.getBoundingClientRect().width > 0 &&
              !el.disabled &&
              parseFloat(getComputedStyle(el).fontSize) < 16,
          )
          .map(
            (el) => el.getAttribute("aria-label") || el.name || el.className,
          );
        return { overflow, smallInputs };
      });
      if (issues.overflow || issues.smallInputs.length)
        failures.push(`${width}px ${route}: ${JSON.stringify(issues)}`);
    }
  }
  expect(errors).toEqual([]);
  expect(failures).toEqual([]);
});

test("mobile navigation keeps approvals and partner tools accessible; dialogs fit portrait and landscape", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/admin");
  await expect(
    page.getByRole("button", { name: "Open demo notifications" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Open demo notifications" }).click();
  await expect(page.getByRole("dialog")).toContainText("application");
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: "Open navigation", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Products", exact: true })
    .click();
  await page.getByRole("button", { name: "Add product", exact: true }).click();
  for (const viewport of [
    { width: 320, height: 740 },
    { width: 667, height: 375 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(viewport);
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const bounds = await dialog.boundingBox();
    expect(bounds!.width).toBeLessThanOrEqual(viewport.width);
    expect(bounds!.height).toBeLessThanOrEqual(viewport.height);
    await expect(
      dialog.getByLabel("Product type", { exact: true }),
    ).toBeVisible();
    await dialog
      .getByRole("button", { name: "Save demo product" })
      .scrollIntoViewIfNeeded();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/guide");
  await page.getByRole("button", { name: "Open guide menu" }).click();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Edit Profile", exact: true })
    .click();
  await expect(page.getByLabel("Guide profile preview")).toBeVisible();
  await page.goto("/");
  await page.getByLabel("Open navigation", { exact: true }).click();
  await expect(
    page.getByRole("navigation", { name: "Mobile navigation" }),
  ).toBeVisible();
  for (const [route, name] of [
    ["/", "home"],
    ["/guide/profile", "guide-profile"],
    ["/admin/platform", "admin-platform"],
    ["/admin/guides", "admin-guides"],
    ["/guide/wallet", "guide-wallet"],
    ["/r/GUIDE_ABDE", "storefront"],
  ]) {
    await page.goto(route);
    await page.screenshot({
      path: `test-results/mobile-${name}-320.png`,
      fullPage: true,
    });
  }
});
