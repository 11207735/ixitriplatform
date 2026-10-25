import { test, expect } from "@playwright/test";

test("Buy opens the referenced product page with guide context, browser history and working save/share controls", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/r/GUIDE_ABDE?lang=en");
  await expect(
    page.getByRole("button", { name: "Like", exact: true }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Buy $5.99", exact: true }).click();
  await expect(page.getByTestId("open-book-preview")).toBeVisible();
  await expect(page.locator(".ix-product-book-page")).toHaveCount(2);
  await expect(page).toHaveURL(
    /\/r\/GUIDE_ABDE\?lang=en&previewProduct=IX-MOROCCO-SCRAPBOOK&view=product$/,
  );
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Morocco Scrapbook Template",
  );
  await expect(
    page.getByRole("img", { name: "Morocco Scrapbook Template" }),
  ).toBeVisible();
  await expect(page.locator(".ix-product-features")).toContainText(
    "Editable in Canva",
  );
  await expect(
    page.getByRole("button", { name: "Buy on Etsy", exact: true }),
  ).toBeDisabled();
  await expect(page.locator(".ix-product-unavailable")).toBeVisible();
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Remove saved product" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Remove saved product" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.evaluate(() =>
    Object.defineProperty(navigator, "share", {
      value: undefined,
      configurable: true,
    }),
  );
  await page
    .getByRole("button", { name: "Share product", exact: true })
    .click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    page.url(),
  );
  await page.goBack();
  await expect(page.getByTestId("featured-product")).toBeVisible();
  await page.goForward();
  await expect(page.locator(".ix-product-page")).toBeVisible();
  await page.getByRole("button", { name: "Back to guide shop" }).click();
  await expect(page.getByTestId("featured-product")).toHaveAttribute(
    "data-product-id",
    "IX-MOROCCO-SCRAPBOOK",
  );
  expect(
    await page.evaluate(() => getComputedStyle(document.body).overflow),
  ).not.toBe("hidden");
});

test("product pages fit the viewport with the purchase button visible and no scrolling", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1440, 900],
    [1920, 1080],
    [568, 320],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(
      "/r/GUIDE_SALMA?lang=en&previewProduct=IX-MOROCCO-SCRAPBOOK&view=product",
    );
    await expect(page.locator(".ix-product-page")).toBeVisible();
    expect(
      await page
        .locator(".ix-product-page")
        .evaluate((element) =>
          getComputedStyle(element).getPropertyValue("--dp-unit").trim(),
        ),
    ).toBe("1px");
    expect(
      (await page.locator(".ix-product-figure").boundingBox())!.height,
    ).toBeGreaterThan(40);
    const layout = await page.evaluate(() => {
      window.scrollTo(0, 500);
      return {
        width: document.documentElement.scrollWidth,
        height: document.documentElement.scrollHeight,
        scroll: window.scrollY,
        clipped: [
          ...document.querySelectorAll(
            ".ix-product-header,.ix-product-figure,.ix-product-copy,.ix-product-features,.ix-product-purchase,.ix-product-trust",
          ),
        ]
          .filter((element) => {
            const box = element.getBoundingClientRect();
            return (
              box.top < -1 ||
              box.bottom > innerHeight + 1 ||
              box.left < -1 ||
              box.right > innerWidth + 1
            );
          })
          .map((element) => element.className),
      };
    });
    expect(layout.width).toBeLessThanOrEqual(width);
    expect(layout.height).toBeLessThanOrEqual(height);
    expect(layout.scroll).toBe(0);
    expect(layout.clipped).toEqual([]);
    await expect(
      page.getByRole("button", { name: "Buy on Etsy", exact: true }),
    ).toBeInViewport();
    await page.screenshot({
      path: `docs/previews/guide-product-${width}.png`,
      fullPage: true,
    });
  }
  expect(errors).toEqual([]);
});

test("buying from a product gallery keeps the selected product and guide", async ({
  page,
}) => {
  await page.goto("/r/GUIDE_ABDE?lang=en&previewProduct=IX-MOROCCO-JOURNALS");
  await expect(
    page.getByRole("button", { name: "Like", exact: true }),
  ).toBeEnabled();
  await page
    .getByRole("button", {
      name: "View Morocco Journal Templates",
      exact: true,
    })
    .click();
  await page.getByRole("dialog").getByRole("button", { name: /^Buy / }).click();
  await expect(page.locator(".ix-product-page")).toHaveAttribute(
    "data-product-id",
    "IX-MOROCCO-JOURNALS",
  );
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Morocco Journal Templates",
  );
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Morocco Journal Templates",
  );
});
