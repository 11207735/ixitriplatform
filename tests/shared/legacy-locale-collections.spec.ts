import { test, expect } from "@playwright/test";
import { initialPlatformState } from "../fixtures/platform";
import { openGuide } from "./guide-auth-helpers";
import { shopCopy } from "../../src/features/storefront/shop-copy";

const origin = "http://127.0.0.1:3101";
const headers = { Origin: origin };
test("legacy Arabic accounts fall back to English without losing their shop; saved collection translations follow the selected language", async ({
  browser,
  request,
  page,
}) => {
  expect(
    (
      await request.post("/api/admin/session", {
        headers,
        data: { password: "ixitri-test-admin-password-only" },
      })
    ).status(),
  ).toBe(200);
  const initial = await (await request.get("/api/admin/platform")).json();
  const state = JSON.parse(JSON.stringify(initialPlatformState));
  state.guides[0].language = "AR";
  state.collections = [
    {
      id: "saved-localized-collection",
      owner: "platform",
      title: "Saved memories",
      description: "Original saved collection description.",
      image: "",
      productIds: [state.products[0].id],
      active: true,
      translations: {
        EN: {
          title: "Saved collection",
          description: "Saved English collection description.",
        },
        FR: {
          title: "Albums de souvenirs",
          description:
            "Description française enregistrée pour cette collection.",
        },
        ES: {
          title: "Álbumes de recuerdos",
          description: "Descripción guardada en español para esta colección.",
        },
      },
    },
  ];
  expect(
    (
      await request.put("/api/admin/platform", {
        headers,
        data: { revision: initial.revision, state },
      })
    ).status(),
  ).toBe(200);
  expect(
    (
      await page.request.post("/api/admin/session", {
        headers,
        data: { password: "ixitri-test-admin-password-only" },
      })
    ).status(),
  ).toBe(200);
  await page.goto("/admin/guide-shops");
  await page
    .locator('[data-collection-id="saved-localized-collection"]')
    .getByRole("button", { name: "Edit collection", exact: true })
    .click();
  const form = page.getByRole("dialog");
  for (const language of ["EN", "FR", "ES"] as const) {
    const saved = state.collections[0].translations[language];
    await expect(
      form.getByLabel(`Collection title (${language})`, { exact: true }),
    ).toHaveValue(saved.title);
    await expect(
      form.getByLabel(`Collection description (${language})`, { exact: true }),
    ).toHaveValue(saved.description);
  }
  state.collections[0].translations.FR.description =
    "Description française corrigée et enregistrée.";
  await form
    .getByLabel("Collection description (FR)", { exact: true })
    .fill(state.collections[0].translations.FR.description);
  await form
    .getByRole("button", { name: "Save collection", exact: true })
    .click();
  await expect(page.locator("[data-sync-status=saved]")).toBeVisible();
  await page.reload();
  await page
    .locator('[data-collection-id="saved-localized-collection"]')
    .getByRole("button", { name: "Edit collection", exact: true })
    .click();
  await expect(
    page.getByLabel("Collection description (FR)", { exact: true }),
  ).toHaveValue(state.collections[0].translations.FR.description);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Cancel", exact: true })
    .click();
  const owner = await browser.newContext({ baseURL: origin });
  const visitor = await browser.newContext({ baseURL: origin });
  try {
    const guide = await owner.newPage();
    await openGuide(guide, request, "IX-G001");
    await guide.goto("/guide/store");
    await expect(
      guide.locator(".pk-store-catalog article").first(),
    ).toBeVisible();
    const links = await guide
      .locator(".pk-store-catalog a")
      .evaluateAll((items) =>
        items.map((item) => (item as HTMLAnchorElement).href),
      );
    expect(links.length).toBeGreaterThan(0);
    expect(
      links.every((href) => new URL(href).searchParams.get("lang") === "en"),
    ).toBe(true);
    const shop = await visitor.newPage();
    await shop.goto("/r/GUIDE_ABDE?lang=ar");
    await expect(shop.locator(".ix-shop")).toHaveAttribute("lang", "en");
    await expect(shop.locator(".ix-shop")).toHaveAttribute("dir", "ltr");
    for (const locale of ["en", "fr", "es"] as const) {
      const ui = shopCopy[locale];
      await shop.goto(`/r/GUIDE_ABDE?lang=${locale}`);
      await shop.getByRole("button", { name: ui.viewAll, exact: true }).click();
      await shop
        .getByRole("combobox", { name: ui.collection })
        .selectOption("saved-localized-collection");
      const saved = state.collections[0].translations[locale.toUpperCase()];
      await expect(shop.locator(".ix-catalog-collection h3")).toHaveText(
        saved.title,
      );
      await expect(shop.locator(".ix-catalog-collection p")).toHaveText(
        saved.description,
      );
    }
    const after = await (await request.get("/api/admin/platform")).json();
    expect(after.state.guides[0].language).toBe("AR");
    expect(after.state.guides).toEqual(state.guides);
    expect(after.state.transfers).toEqual(state.transfers);
  } finally {
    await owner.close();
    await visitor.close();
  }
});
