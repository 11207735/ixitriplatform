import { test, expect } from "@playwright/test";
import { initialPlatformState } from "../src/features/platform/initial-state";
import {
  normalizeSharedProducts,
  saveSharedProduct,
} from "../src/features/platform/shared-products";
import { getGuideStoreProducts } from "../src/features/platform/shop-catalog";

test("legacy shop differences consolidate without losing products, collections or guide financial data", () => {
  const state = structuredClone(initialPlatformState);
  state.sharedGuideShopInitialized = false;
  const product = state.products.find(
    (item) => item.id === "IX-MOROCCO-SCRAPBOOK",
  )!;
  const custom = {
    ...product,
    id: "LEGACY-CUSTOM",
    title: "Existing custom journal",
    shopOwner: "IX-G002",
    createdAt: "2026-10-01",
  };
  state.products = [product, custom];
  state.shops = {
    "IX-G001": {
      assignedProductIds: [],
      excludedProductIds: [product.id],
      design: { brandName: "Old studio" },
    },
    "IX-G002": {
      assignedProductIds: [custom.id],
      excludedProductIds: [],
      design: {
        brandName: "Latest studio",
        mainProductId: custom.id,
        productIds: [product.id, custom.id],
      },
    },
  };
  state.collections = [
    {
      id: "existing",
      owner: "IX-G002",
      title: "Existing collection",
      description: "Preserved collection",
      image: "",
      active: true,
      productIds: [custom.id],
    },
  ];
  state.audit.unshift({
    id: "last-design",
    action: "store design saved",
    entity: "IX-G002",
    reason: "Last saved design",
    date: "2026-10-24T12:00:00Z",
  });
  const next = normalizeSharedProducts(state);
  expect(Object.keys(next.shops)).toEqual(["platform"]);
  expect(next.shops.platform.design?.brandName).toBe("Latest studio");
  expect(next.collections[0]).toMatchObject({
    id: "existing",
    owner: "platform",
    productIds: [custom.id],
  });
  expect(next.guides).toEqual(state.guides);
  expect(next.transfers).toEqual(state.transfers);
  for (const owner of ["IX-G001", "IX-G002", "NEW-GUIDE"])
    expect(getGuideStoreProducts(next, owner).map((item) => item.id)).toEqual([
      product.id,
      custom.id,
    ]);
  expect(normalizeSharedProducts(next)).toBe(next);
  const added = saveSharedProduct(next, {
    ...product,
    id: "NEW-PRODUCT",
    title: "New shared product",
  });
  for (const owner of ["IX-G001", "IX-G002", "NEW-GUIDE"])
    expect(
      getGuideStoreProducts(added, owner).map((item) => item.id),
    ).toContain("NEW-PRODUCT");
  const hidden = {
    ...added,
    shops: {
      ...added.shops,
      platform: { ...added.shops.platform, excludedProductIds: [custom.id] },
    },
  };
  for (const owner of ["IX-G001", "IX-G002", "NEW-GUIDE"])
    expect(
      getGuideStoreProducts(hidden, owner).map((item) => item.id),
    ).not.toContain(custom.id);
});

test("shared shop management and preview work without choosing or creating a guide", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("ixitri-platform-demo-v1"))
      localStorage.setItem(
        "ixitri-platform-demo-v1",
        JSON.stringify({
          guides: [],
          selectedGuide: "",
          transfers: [],
          transferHistoryInitialized: true,
        }),
      );
  });
  await page.goto("/admin/guide-shops");
  await expect(
    page.getByRole("heading", { name: "All Guide Shops", exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Guide shop", { exact: true })).toHaveCount(0);
  await page
    .getByRole("link", { name: "Edit store design", exact: true })
    .click();
  await expect(page).toHaveURL(/\/preview\/shops\/all\/edit/);
  await expect(
    page.getByRole("button", { name: "Main product", exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("featured-product")).toContainText(
    "Morocco Scrapbook Template",
  );
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width);
  }
  await page.goto("/preview/shops/all?lang=en");
  await expect(page.getByTestId("creator-profile")).toContainText(
    "Your local guide",
  );
  await expect(page.getByTestId("featured-product")).toContainText(
    "Morocco Scrapbook Template",
  );
});
