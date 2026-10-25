import { test, expect } from "@playwright/test";

const route = "/r/GUIDE_ABDE?lang=en";

test("guide storefront uses the white reference style without overflow at mobile and desktop sizes", async ({
  page,
}) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const [width, height] of [
    [320, 568],
    [360, 800],
    [375, 812],
    [390, 844],
    [414, 896],
    [430, 932],
    [768, 1024],
    [1024, 768],
    [1280, 800],
    [1366, 768],
    [1440, 900],
    [1536, 864],
    [1774, 887],
    [1440, 1000],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(route);
    await expect(
      page.getByRole("button", { name: "Like", exact: true }),
    ).toBeEnabled();
    const geometry = await page.evaluate(() => {
      const profile = document
        .querySelector(".ix-profile")!
        .getBoundingClientRect();
      const avatar = document
        .querySelector(".ix-avatar-ring")!
        .getBoundingClientRect();
      const name = document
        .querySelector(".ix-profile-name")!
        .getBoundingClientRect();
      const featured = document
        .querySelector(".ix-featured")!
        .getBoundingClientRect();
      const cards = [...document.querySelectorAll(".ix-shop-product-card")].map(
        (element) => element.getBoundingClientRect(),
      );
      const shell = document.querySelector(".ix-shop-shell")!;
      const header = document
        .querySelector(".ix-shop-header")!
        .getBoundingClientRect();
      const categories = document
        .querySelector(".ix-categories")!
        .getBoundingClientRect();
      const stats = document
        .querySelector(".ix-profile-stats")!
        .getBoundingClientRect();
      return {
        viewport: innerWidth,
        width: document.documentElement.scrollWidth,
        avatarOverlaps:
          avatar.top < profile.top && avatar.bottom <= name.top + 2,
        outOfBounds: [
          ...document.querySelectorAll(
            ".ix-shop-shell,.ix-profile-block,.ix-profile,.ix-featured,.ix-featured-copy,.ix-home-product-grid,.ix-shop-product-card,.ix-mobile-dock",
          ),
        ]
          .filter((element) => {
            const box = element.getBoundingClientRect();
            return (
              box.left < -1 ||
              box.right > innerWidth + 1 ||
              element.scrollWidth > element.clientWidth + 1
            );
          })
          .map((element) => element.className),
        columns: cards[0].y === cards[1].y,
        desktop: featured.x > profile.right,
        fullWidthHeader:
          Math.abs(header.left - profile.left) < 1 &&
          Math.abs(header.right - featured.right) < 1,
        fullWidthCatalog:
          Math.abs(categories.left - profile.left) < 1 &&
          Math.abs(categories.right - featured.right) < 1,
        alignedHero:
          Math.abs(profile.top - featured.top) < 1 &&
          Math.abs(profile.bottom - featured.bottom) < 1,
        statsBelowName: stats.top >= name.bottom,
        productRows: new Set(cards.map((card) => Math.round(card.y))).size,
        frame: getComputedStyle(shell).borderWidth,
      };
    });
    expect(geometry.width).toBeLessThanOrEqual(width);
    expect(geometry.outOfBounds).toEqual([]);
    expect(geometry.avatarOverlaps).toBe(width < 1024);
    expect(geometry.columns).toBe(true);
    expect(geometry.desktop).toBe(width >= 1024);
    expect(geometry.frame).toBe("0px");
    if (width >= 1024) {
      expect(geometry.fullWidthHeader).toBe(true);
      expect(geometry.fullWidthCatalog).toBe(true);
      expect(geometry.alignedHero).toBe(true);
      expect(geometry.statsBelowName).toBe(true);
      expect(geometry.productRows).toBe(1);
      await expect(
        page.getByRole("navigation", { name: "Shop shortcuts" }),
      ).toBeVisible();
      await expect(page.locator(".ix-mobile-dock")).toBeHidden();
    }
    await expect(page.locator(".ix-mobile-dock button")).toHaveCount(3);
    await expect(page.locator("[data-home-product-id]")).toHaveCount(4);
    await expect(
      page.locator("[data-collection-id],.ix-collection-grid"),
    ).toHaveCount(0);
    await expect(page.getByTestId("creator-profile")).toContainText(
      "Abdelilah",
    );
    await expect(page.getByTestId("creator-profile")).not.toContainText(
      "Nourdine",
    );
    await expect(
      page.getByTestId("featured-product").locator(".ix-product-rating"),
    ).toHaveCount(0);
    await page.evaluate(() =>
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: "instant",
      }),
    );
    const last = await page
      .locator("[data-home-product-id]")
      .last()
      .boundingBox();
    if (width < 1024) {
      const dock = await page.locator(".ix-mobile-dock").boundingBox();
      expect(last!.y + last!.height).toBeLessThan(dock!.y);
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.screenshot({
      path: `docs/previews/guide-light-${width}.png`,
      fullPage: true,
    });
  }
  expect(errors).toEqual([]);
});

test("laptop header shortcuts open contact, products and previews", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(route);
  await expect(
    page.getByRole("button", { name: "Like", exact: true }),
  ).toBeEnabled();
  const shortcuts = page.getByRole("navigation", { name: "Shop shortcuts" });
  for (const [label, title] of [
    ["Contact", "Custom Design & Help"],
    ["Star", "Shop Products"],
    ["Preview", "Product previews"],
  ]) {
    await shortcuts.getByRole("button", { name: label, exact: true }).click();
    await expect(
      page.getByRole("dialog", { name: title, exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Close panel", exact: true })
      .click();
  }
  await page.getByRole("button", { name: "Like", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Liked", exact: true }).locator("svg"),
  ).toHaveCSS("color", "rgb(220, 38, 38)");
});

test("the three-button dock stays fixed and becomes translucent only during actual scrolling", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 568 });
  await page.goto(route);
  await expect(
    page.getByRole("button", { name: "Like", exact: true }),
  ).toBeEnabled();
  const dock = page.getByRole("navigation", { name: "Shop navigation" });
  const before = await dock.boundingBox();
  await page.evaluate(() => window.scrollTo({ top: 250, behavior: "instant" }));
  await expect(dock).toHaveAttribute("data-scrolling", "true");
  await expect
    .poll(() =>
      dock.evaluate((element) =>
        Number(
          getComputedStyle(element)
            .backgroundColor.split(",")
            .at(-1)
            ?.replace(")", ""),
        ),
      ),
    )
    .toBeLessThanOrEqual(0.65);
  const during = await dock.boundingBox();
  expect(during).toEqual(before);
  await expect(dock).not.toHaveAttribute("data-scrolling", "true");
  await expect(dock).toHaveCSS("background-color", "rgb(248, 249, 250)");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(dock).toHaveCSS("transition-duration", "0s");
  await dock.getByRole("button").nth(0).click();
  await expect(
    page.getByRole("dialog", { name: "Custom Design & Help" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await dock.getByRole("button").nth(1).click();
  await expect(
    page.getByRole("dialog", { name: "Shop Products" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await dock.getByRole("button").nth(2).click();
  await expect(
    page.getByRole("dialog", { name: "Product previews" }),
  ).toBeVisible();
});

test("Like and assigned promo copying retain guide-specific persistence", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(route);
  await page.getByRole("button", { name: "Like", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Liked", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Liked", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Copy Code Promo", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Code Copied", exact: true }),
  ).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "GUIDE_ABDE",
  );
  await expect(
    page.getByRole("button", { name: "Copy Code Promo", exact: true }),
  ).toBeVisible({ timeout: 5000 });
  await expect(page.locator(".ix-profile-stats")).toContainText("1.6K Likes");
  await expect(page.locator(".ix-profile-stats")).toContainText("3.2K Views");
  await page.goto("/r/GUIDE_SALMA?lang=en");
  await expect(page.locator(".ix-profile-stats")).toContainText("1.6K Likes");
  await expect(
    page.getByRole("button", { name: "Like", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
});

test("individual product cards and View All open the real catalog and preserve referral context", async ({
  page,
}) => {
  await page.goto(route);
  await page.getByRole("button", { name: "View All", exact: true }).click();
  await expect(page.locator("[data-result-id]")).toHaveCount(4);
  await page.getByRole("searchbox", { name: "Search products" }).fill("gift");
  await expect(page.locator("[data-result-id]")).toHaveCount(1);
  await page.getByLabel("Filter by category").selectOption("Journals");
  await expect(page.locator("[data-result-id]")).toHaveCount(0);
  await page.getByRole("button", { name: "Close panel" }).click();
  await page.locator('[data-home-product-id="IX-MOROCCO-JOURNALS"]').click();
  await expect(page.getByRole("dialog")).toContainText(
    "Morocco Journal Templates",
  );
  await page.getByRole("dialog").getByRole("button", { name: /^Buy / }).click();
  await expect(page).toHaveURL(
    /GUIDE_ABDE.*previewProduct=IX-MOROCCO-JOURNALS.*view=product/,
  );
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Morocco Journal Templates",
  );
});

test("globe language selection, FAQ, custom requests, and keyboard dialogs work", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 568 });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(route);
  await page
    .getByRole("button", { name: "Shop language", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Shop language", exact: true })
    .selectOption("fr");
  await expect(page).toHaveURL(/lang=fr/);
  await expect(
    page.getByRole("heading", { name: "Produits numériques" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Langue de la boutique" }).click();
  await page.getByRole("combobox").selectOption("en");
  await page
    .locator(".ix-profile-actions")
    .getByRole("button", { name: "Help & FAQ" })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Your custom design request")
    .fill("A wedding scrapbook for Marrakech.");
  await dialog.getByRole("button", { name: "Copy design request" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "A wedding scrapbook for Marrakech.",
  );
  await expect(
    dialog.getByRole("link", { name: "Open WhatsApp Business" }),
  ).toHaveAttribute("href", /wa\.me\/212720192937/);
  await dialog.locator("details summary").first().click();
  await expect(dialog).toContainText("exact files");
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
});

test("saved edits with long titles and unavailable images remain usable without collections or fake ratings", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/admin/products");
  await page.getByLabel("Search products or IDs").fill("IX-MOROCCO-SCRAPBOOK");
  await page
    .getByRole("button", {
      name: "Edit Morocco Scrapbook Template",
      exact: true,
    })
    .click();
  await page
    .getByLabel("Product title", { exact: true })
    .fill(
      "A very long personalised travel scrapbook template for every memorable moment of a Moroccan journey",
    );
  await page
    .getByRole("button", { name: "Save demo product", exact: true })
    .click();
  await page.evaluate(() => {
    const key = "ixitri-platform-demo-v1";
    const saved = JSON.parse(localStorage.getItem(key)!);
    saved.products.find(
      (product: { id: string }) => product.id === "IX-MOROCCO-SCRAPBOOK",
    ).image = {
      src: "/missing-image.png",
      alt: "Missing image",
      kind: "catalog_photo",
    };
    saved.collections = [
      {
        id: "hidden-collection",
        owner: "platform",
        title: "Never display this collection",
        active: true,
        image: "",
        productIds: [],
      },
    ];
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.goto(route);
  await expect(page.getByTestId("featured-product")).toContainText(
    "every memorable moment",
  );
  await expect(
    page
      .getByRole("img", { name: "Image unavailable; illustrative placeholder" })
      .first(),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await expect(
    page.getByRole("heading", { name: "Never display this collection" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "View All", exact: true }).click();
  await expect(page.locator("[data-result-id]")).toHaveCount(4);
});

test("empty approved shops retain profile and help with no fabricated products", async ({
  page,
}) => {
  await page.goto("/admin/products");
  await page.getByLabel("Search products or IDs").fill("IX-MOROCCO");
  await page
    .getByRole("button", {
      name: "Deactivate Morocco Scrapbook Template in demo",
    })
    .click();
  await page.evaluate(() => {
    const key = "ixitri-platform-demo-v1";
    const saved = JSON.parse(localStorage.getItem(key)!);
    saved.products = saved.products.map((product: object) => ({
      ...product,
      status: "inactive",
    }));
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.goto(route);
  await expect(
    page.getByRole("heading", { name: "Products coming soon" }),
  ).toBeVisible();
  await expect(page.locator("[data-home-product-id]")).toHaveCount(0);
  await expect(page.locator(".ix-mobile-dock button")).toHaveCount(3);
  await page
    .locator(".ix-profile-actions")
    .getByRole("button", { name: "Help & FAQ" })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("configured profile information and verified ratings display while local approval changes stay enforced", async ({
  page,
}) => {
  await page.goto("/admin/products");
  await page.getByLabel("Search products or IDs").fill("IX-MOROCCO-SCRAPBOOK");
  await page
    .getByRole("button", {
      name: "Deactivate Morocco Scrapbook Template in demo",
    })
    .click();
  await page.evaluate(() => {
    const key = "ixitri-platform-demo-v1";
    const saved = JSON.parse(localStorage.getItem(key)!);
    const product = saved.products.find(
      (item: { id: string }) => item.id === "IX-MOROCCO-SCRAPBOOK",
    );
    Object.assign(product, {
      status: "active",
      rating: 4.7,
      reviewCount: "39",
      ratingVerified: true,
    });
    saved.shops.platform.design = {
      profileName: "Amina Idrissi",
      profileSubtitle: "Travel notes and handmade memories",
      profileImage: "/marketplace/marrakech.png",
    };
    saved.guides.find((item: { id: string }) => item.id === "IX-G001").visits =
      876;
    saved.guides.find(
      (item: { id: string }) => item.id === "IX-G001",
    ).shopName = "Amina Idrissi";
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.goto(route);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Amina Idrissi",
  );
  await expect(page.locator(".ix-profile-bio")).toHaveText(
    "Travel notes and handmade memories",
  );
  await expect(
    page.getByRole("img", { name: "Amina Idrissi profile" }),
  ).toBeVisible();
  await expect(page.locator(".ix-profile-stats")).toContainText("876 Views");
  await expect(page.getByTestId("featured-product")).toContainText("4.7 (39)");
  await page.evaluate(() => {
    const key = "ixitri-platform-demo-v1";
    const saved = JSON.parse(localStorage.getItem(key)!);
    saved.guides.find((item: { id: string }) => item.id === "IX-G001").status =
      "suspended";
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.reload();
  await expect(page.locator(".sf-unavailable-store")).toBeVisible();
  await expect(page.locator(".ix-shop")).toHaveCount(0);
});

test("all supported languages keep product controls inside a 320px viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  for (const lang of ["en", "fr", "es", "ar"]) {
    await page.goto(`/r/GUIDE_ABDE?lang=${lang}`);
    await expect(page.locator(".ix-shop")).toHaveAttribute(
      "dir",
      lang === "ar" ? "rtl" : "ltr",
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const clipped = await page
      .locator(
        ".ix-profile-actions button,.ix-buy,.ix-promo,.ix-home-product-label",
      )
      .evaluateAll((elements) =>
        elements
          .filter((element) => element.scrollWidth > element.clientWidth + 1)
          .map((element) => element.className),
      );
    expect(clipped).toEqual([]);
  }
});
