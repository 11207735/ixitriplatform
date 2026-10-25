import { test, expect } from "@playwright/test";

const titles = [
  "Morocco Scrapbook Template",
  "Morocco Gift Templates",
  "Morocco Journal Templates",
  "Morocco Instagram Posts Templates",
];

test("reference products are editable in Admin and changes reach an open guide shop", async ({
  page,
  context,
}) => {
  await page.goto("/admin/products");
  await page.getByLabel("Search products or IDs").fill("IX-MOROCCO");
  for (const title of titles)
    await expect(
      page.getByRole("button", { name: `Edit ${title}`, exact: true }),
    ).toBeVisible();
  const shop = await context.newPage();
  await shop.goto("/r/GUIDE_ABDE?lang=en");
  await expect(shop.getByTestId("featured-product")).toContainText(
    "Morocco Scrapbook Template",
  );
  await page
    .getByRole("button", {
      name: "Edit Morocco Scrapbook Template",
      exact: true,
    })
    .click();
  await page
    .getByLabel("Product title", { exact: true })
    .fill("My Morocco Scrapbook");
  await page.getByLabel("Normal display price", { exact: true }).fill("7.50");
  await page
    .getByRole("button", { name: "Save demo product", exact: true })
    .click();
  await expect(shop.getByTestId("featured-product")).toContainText(
    "My Morocco Scrapbook",
  );
  await expect(shop.getByTestId("featured-product")).toContainText("$7.50");
  await expect(shop.locator(".ix-featured-art svg")).toHaveAttribute(
    "viewBox",
    "49 577 417 412",
  );
  await page
    .getByRole("button", {
      name: "Deactivate My Morocco Scrapbook in demo",
      exact: true,
    })
    .click();
  await expect(shop.getByTestId("featured-product")).not.toContainText(
    "My Morocco Scrapbook",
  );
  await page.reload();
  await page.getByLabel("Search products or IDs").fill("My Morocco");
  await expect(
    page.getByRole("button", {
      name: "Activate My Morocco Scrapbook in demo",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Delete My Morocco Scrapbook", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Delete demo product", exact: true })
    .click();
  await page.reload();
  await expect(
    page.getByRole("button", {
      name: "Edit My Morocco Scrapbook",
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", {
      name: "Edit Morocco Scrapbook Template",
      exact: true,
    }),
  ).toHaveCount(0);
  await shop.reload();
  await expect(shop.getByTestId("featured-product")).not.toContainText(
    "Scrapbook",
  );
});

test("older saved workspaces gain the defaults once while retaining saved product edits", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (localStorage.getItem("ixitri-platform-demo-v1")) return;
    localStorage.setItem(
      "ixitri-platform-demo-v1",
      JSON.stringify({
        products: [
          {
            id: "IX-MOROCCO-SCRAPBOOK",
            title: "Previously edited scrapbook",
            category: "Scrapbooks",
            description: "My saved product",
            productType: "digital",
            localOnly: true,
            image: {
              src: "/storefront/luxury/morocco-scrapbook-cover.png",
              alt: "Saved cover",
              kind: "illustration",
            },
            cover: "sage",
            languages: ["EN"],
            status: "inactive",
            price: { amountMinor: 999, currency: "USD" },
            promotionalPrice: null,
            commission: { amountMinor: 0, currency: "USD" },
            etsyUrl: null,
            etsyListingId: null,
            createdAt: "2026-10-10T00:00:00.000Z",
            updatedAt: "2026-10-10T00:00:00.000Z",
          },
        ],
      }),
    );
  });
  await page.goto("/admin/products");
  await expect(
    page.getByRole("button", {
      name: "Edit Previously edited scrapbook",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Activate Previously edited scrapbook in demo",
      exact: true,
    }),
  ).toBeVisible();
  for (const title of titles.slice(1))
    await expect(
      page.getByRole("button", { name: `Edit ${title}`, exact: true }),
    ).toBeVisible();
  await page
    .getByRole("button", { name: "Delete Morocco Gift Templates", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Delete demo product", exact: true })
    .click();
  await page.reload();
  await expect(
    page.getByRole("button", {
      name: "Edit Morocco Gift Templates",
      exact: true,
    }),
  ).toHaveCount(0);
  await page.goto("/r/GUIDE_SALMA?lang=en");
  await expect(page.getByTestId("featured-product")).toContainText(
    "Morocco Journal Templates",
  );
});
