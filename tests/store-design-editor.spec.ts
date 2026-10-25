import { test, expect } from "@playwright/test";
import { catalogProducts } from "../src/features/products/catalog";
import { getGuideStoreProducts } from "../src/features/platform/shop-catalog";
import { selectMainProduct } from "../src/features/storefront/shop-presentation";

test("all guides use shared exclusions and main-product selection", () => {
  const sample = catalogProducts.find((product) => product.id === "IX-P102")!;
  const scrapbook = {
    ...sample,
    id: "IX-ADMINBOOK",
    title: "Admin Scrapbook",
    category: "Scrapbook Styles" as const,
    localOnly: true,
  };
  const state = {
    products: [sample, scrapbook],
    shops: {
      platform: { assignedProductIds: [], excludedProductIds: [] },
      guide: {
        assignedProductIds: [sample.id],
        excludedProductIds: [scrapbook.id],
      },
    },
  };
  expect(getGuideStoreProducts(state, "guide")).toEqual([scrapbook]);
  expect(selectMainProduct([scrapbook])).toBe(scrapbook);
  expect(
    selectMainProduct([scrapbook], { mainProductId: "removed" }),
  ).toBeNull();
  expect(selectMainProduct([scrapbook], { mainProductId: null })).toBeNull();
  expect(getGuideStoreProducts({ ...state, products: [] }, "guide")).toEqual(
    [],
  );
  expect(
    getGuideStoreProducts(
      {
        ...state,
        shops: {
          platform: {
            assignedProductIds: [],
            excludedProductIds: [scrapbook.id],
          },
        },
      },
      "guide",
    ),
  ).toEqual([]);
});

test("shared store editor preserves guide names and updates shared appearance, main product and visibility", async ({
  page,
  context,
}) => {
  await page.goto("/preview/shops/all/edit?lang=en");
  await expect(
    page.getByRole("button", { name: "Like", exact: true }),
  ).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "Collections", exact: true }),
  ).toHaveCount(0);
  const shop = await context.newPage();
  await shop.goto("/r/GUIDE_ABDE?lang=en");
  await page
    .getByRole("button", { name: "Background & guide card", exact: true })
    .click();
  let form = page.getByRole("dialog", {
    name: "Background & guide card",
    exact: true,
  });
  await form
    .getByLabel("Preview guide display name", { exact: true })
    .fill("Abdelilah’s Studio");
  await form
    .getByLabel("Shared guide description", { exact: true })
    .fill("Guide description written in Admin.");
  await form
    .getByLabel("Shared guide image path or URL", { exact: true })
    .fill("/marketplace/ixitri-studio.png");
  await form
    .getByRole("button", { name: "Save store design", exact: true })
    .click();
  await expect(shop.getByRole("heading", { level: 1 })).toHaveText("Abdelilah");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Abdelilah’s Studio",
  );
  await expect(shop.locator(".ix-profile-bio")).toHaveText(
    "Guide description written in Admin.",
  );
  await expect(
    shop.getByRole("img", { name: "Abdelilah profile" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Main product", exact: true }).click();
  form = page.getByRole("dialog", { name: "Main product", exact: true });
  await form
    .getByLabel("Main product shown in the store", { exact: true })
    .selectOption("IX-MOROCCO-JOURNALS");
  await form
    .getByRole("button", { name: "Save main product", exact: true })
    .click();
  await expect(shop.getByTestId("featured-product")).toHaveAttribute(
    "data-product-id",
    "IX-MOROCCO-JOURNALS",
  );
  await page.getByRole("button", { name: "Main product", exact: true }).click();
  await page
    .getByRole("button", {
      name: "Edit main product images & text",
      exact: true,
    })
    .click();
  form = page.getByRole("dialog");
  await form
    .getByLabel("Product title", { exact: true })
    .fill("Journal edited in Admin");
  await form
    .getByLabel("Description", { exact: true })
    .fill("The exact saved journal description.");
  await form.getByRole("button", { name: "Save product", exact: true }).click();
  await expect(shop.getByTestId("featured-product")).toContainText(
    "Journal edited in Admin",
  );
  await shop.locator('[data-home-product-id="IX-MOROCCO-JOURNALS"]').click();
  await expect(shop.getByRole("dialog")).toContainText(
    "The exact saved journal description.",
  );
  await shop.keyboard.press("Escape");
  await page.getByRole("button", { name: "Main product", exact: true }).click();
  form = page.getByRole("dialog", { name: "Main product", exact: true });
  await form
    .getByRole("checkbox", { name: "Morocco Gift Templates", exact: true })
    .uncheck();
  await form
    .getByRole("button", { name: "Save main product", exact: true })
    .click();
  await expect(
    shop.locator('[data-home-product-id="IX-MOROCCO-GIFTS"]'),
  ).toHaveCount(0);
  await shop.reload();
  await expect(shop.getByTestId("featured-product")).toHaveAttribute(
    "data-product-id",
    "IX-MOROCCO-JOURNALS",
  );
  await shop.goto("/r/GUIDE_SALMA?lang=en");
  await expect(shop.getByRole("heading", { level: 1 })).toHaveText("Salma");
  await expect(shop.getByTestId("featured-product")).toHaveAttribute(
    "data-product-id",
    "IX-MOROCCO-JOURNALS",
  );
  await expect(
    shop.locator('[data-home-product-id="IX-MOROCCO-GIFTS"]'),
  ).toHaveCount(0);
});
