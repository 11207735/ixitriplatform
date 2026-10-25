import { test, expect } from "@playwright/test";
import { PNG } from "pngjs";
import jsQR from "jsqr";
import { catalogProducts } from "../src/features/products/catalog";
import { getShopProducts } from "../src/features/platform/shop-catalog";

test("all guides read the saved catalog and shared exclusions", () => {
  const original = catalogProducts.find((product) => product.id === "IX-P101")!;
  const edited = {
    ...original,
    title: "My edited scrapbook",
    status: "inactive" as const,
  };
  const shops = {
    platform: { assignedProductIds: [], excludedProductIds: [] },
  };
  for (const owner of ["IX-G001", "IX-G002", "NEW-GUIDE"]) {
    expect(getShopProducts({ products: [], shops }, owner)).toEqual([]);
    expect(getShopProducts({ products: [edited], shops }, owner)).toEqual([
      edited,
    ]);
    expect(
      getShopProducts(
        {
          products: [edited],
          shops: {
            platform: {
              assignedProductIds: [],
              excludedProductIds: [edited.id],
            },
          },
        },
        owner,
      ),
    ).toEqual([]);
  }
});

test("store identity, catalog, QR and sharing follow the selected guide", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/guide/profile");
  await page.getByLabel("Guide profile preview").selectOption("IX-G002");
  await page.goto("/guide/store");
  await expect(page.locator(".pk-store-identity")).toContainText(
    "Salma’s Moroccan Store",
  );
  await expect(page.locator(".pk-store-identity")).toContainText("GUIDE_SALMA");
  await expect(page.locator(".pk-store-identity")).not.toContainText(
    "GUIDE_ABDE",
  );
  await expect(
    page
      .locator(".pk-store-intro")
      .getByRole("link", { name: "View My Store" }),
  ).toHaveAttribute("href", "/r/GUIDE_SALMA");
  const qrImage = page.getByRole("img", {
    name: "Scannable demo IXITRI referral QR for GUIDE_SALMA",
  });
  await expect(qrImage).toBeVisible();
  const src = (await qrImage.getAttribute("src"))!;
  const png = PNG.sync.read(Buffer.from(src.split(",")[1], "base64"));
  expect(
    jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data,
  ).toBe("http://127.0.0.1:3100/r/GUIDE_SALMA");
  await page
    .getByRole("button", { name: "Copy Store Link", exact: true })
    .click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "http://127.0.0.1:3100/r/GUIDE_SALMA",
  );
  await page.getByRole("button", { name: "Copy Code", exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "GUIDE_SALMA",
  );
  const productLinks = page.locator(".pk-store-product-actions a");
  expect(await productLinks.count()).toBeGreaterThan(0);
  for (const link of await productLinks.all())
    await expect(link).toHaveAttribute("href", /^\/r\/GUIDE_SALMA\?/);
  await page.goto("/guide/products");
  await page
    .getByRole("button", { name: "Copy Referral Link", exact: true })
    .first()
    .click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "/r/GUIDE_SALMA?",
  );
});

test("unapproved guide store has no active sharing controls", async ({
  page,
}) => {
  await page.goto("/guide/profile");
  await page.getByLabel("Guide profile preview").selectOption("IX-G003");
  await page.goto("/guide/store");
  await expect(
    page.getByRole("heading", { name: "Store & sharing" }),
  ).toBeVisible();
  await expect(
    page.getByText("Store activation awaits approval.", { exact: false }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "View My Store" })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole("button", { name: "Copy Store Link" }),
  ).toHaveCount(0);
});

test("an empty guide catalog keeps the storefront and help visible", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/guide/profile");
  // Selecting a profile persists the browser workspace before modifying its assignments.
  await page.getByLabel("Guide profile preview").selectOption("IX-G002");
  await page.evaluate(() => {
    const key = "ixitri-platform-demo-v1";
    const state = JSON.parse(localStorage.getItem(key)!);
    state.shops["IX-G002"] = { assignedProductIds: [], excludedProductIds: [] };
    localStorage.setItem(key, JSON.stringify(state));
  });
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/r/GUIDE_SALMA?lang=en");
    await expect(page.getByTestId("creator-profile")).toContainText("Salma");
    await expect(
      page.getByRole("heading", { name: "Products coming soon" }),
    ).toBeVisible();
    await expect(page.getByTestId("featured-product")).toHaveCount(0);
    await expect(
      page.getByRole("button", {
        name: "Shopping cart",
        exact: true,
        includeHidden: true,
      }),
    ).toBeDisabled();
    await page
      .getByRole("button", { name: "Contact & help", exact: true })
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/guide-empty-shop-${width}.png`,
    });
  }
  expect(errors).toEqual([]);
});

test("GUIDE_ABDE shows its products with an older persisted catalog", async ({
  page,
}) => {
  await page.goto("/guide/profile");
  await page.getByLabel("Guide profile preview").selectOption("IX-G002");
  await page.evaluate(() => {
    const key = "ixitri-platform-demo-v1";
    const saved = JSON.parse(localStorage.getItem(key)!);
    const assigned = saved.shops["IX-G001"].assignedProductIds;
    saved.products = saved.products.filter(
      (product: { id: string }) => !assigned.includes(product.id),
    );
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.goto("/r/GUIDE_ABDE");
  // The Follow control becomes enabled after hydration, when saved data has loaded.
  await expect(
    page.getByRole("button", { name: "Follow", exact: true }),
  ).toBeEnabled();
  await expect(page.getByTestId("featured-product")).toHaveAttribute(
    "data-product-id",
    "IX-P101",
  );
  await page.getByRole("button", { name: "View All", exact: true }).click();
  await expect(page.locator("[data-result-id]")).toHaveCount(4);
});
