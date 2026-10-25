import { test, expect } from "@playwright/test";

test("shop Preview plays product videos in a 9:16 reel on phones and desktops", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [1366, 768],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/r/GUIDE_ABDE?lang=en");
    const trigger =
      width >= 1024
        ? page
            .getByRole("navigation", { name: "Shop shortcuts" })
            .getByRole("button", { name: "Preview", exact: true })
        : page
            .getByRole("navigation", { name: "Shop navigation" })
            .getByRole("button", { name: "Product previews", exact: true });
    await trigger.click();
    const dialog = page.getByRole("dialog", {
      name: "Product previews",
      exact: true,
    });
    const video = dialog.locator("video");
    await expect(video).toHaveAttribute(
      "src",
      "/storefront/previews/morocco-scrapbook.mp4",
    );
    await expect
      .poll(() =>
        video.evaluate((element: HTMLVideoElement) => element.currentTime),
      )
      .toBeGreaterThan(0.2);
    expect(
      await video.evaluate((element: HTMLVideoElement) => ({
        width: element.videoWidth,
        height: element.videoHeight,
        paused: element.paused,
        muted: element.muted,
        error: element.error?.message,
      })),
    ).toEqual({
      width: 720,
      height: 1280,
      paused: false,
      muted: true,
      error: undefined,
    });
    const box = (await video.boundingBox())!;
    expect(box.width / box.height).toBeCloseTo(9 / 16, 2);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y + box.height).toBeLessThanOrEqual(height);
    await expect(
      dialog.getByRole("button", { name: "Close panel" }),
    ).toBeInViewport();
    await expect(dialog.locator(".ix-reel-selector")).toBeInViewport();
    if (width === 390) {
      for (const [title, file] of [
        ["Morocco Gift Templates", "morocco-gifts"],
        ["Morocco Journal Templates", "morocco-journals"],
        ["Morocco Instagram Posts Templates", "morocco-instagram"],
      ]) {
        await dialog.getByRole("button", { name: title, exact: true }).click();
        await expect(video).toHaveCount(1);
        await expect(video).toHaveAttribute(
          "src",
          `/storefront/previews/${file}.mp4`,
        );
        await expect
          .poll(() =>
            video.evaluate((element: HTMLVideoElement) => element.currentTime),
          )
          .toBeGreaterThan(0.2);
        await expect(
          dialog.getByRole("button", { name: title, exact: true }),
        ).toHaveAttribute("aria-pressed", "true");
      }
    }
    if (width === 390 || width === 1366)
      await page.screenshot({ path: `docs/previews/guide-reel-${width}.png` });
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    await expect(page.locator("video")).toHaveCount(0);
    await trigger.click();
    await expect(video).toHaveAttribute(
      "src",
      "/storefront/previews/morocco-scrapbook.mp4",
    );
    await dialog.getByRole("button", { name: "Close panel" }).click();
    await expect(page.locator("video")).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test("Preview starts with the featured product and supports older saved catalogs", async ({
  page,
}) => {
  await page.goto("/guide/profile");
  await page.getByLabel("Guide profile preview").selectOption("IX-G002");
  await page.goto("/r/GUIDE_ABDE?lang=en&previewProduct=IX-MOROCCO-JOURNALS");
  await expect(page.getByTestId("featured-product")).toHaveAttribute(
    "data-product-id",
    "IX-MOROCCO-JOURNALS",
  );
  // Reproduce a catalog saved before video metadata was introduced.
  await page.evaluate(() => {
    const key = "ixitri-platform-demo-v1";
    const saved = JSON.parse(localStorage.getItem(key)!);
    for (const product of saved.products) delete product.previewVideo;
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.reload();
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(page.getByRole("dialog").locator("video")).toHaveAttribute(
    "src",
    "/storefront/previews/morocco-journals.mp4",
  );
});

test("Admin video settings reach guide previews and missing videos have an empty state", async ({
  page,
}) => {
  await page.goto("/admin/products");
  await page
    .getByRole("button", {
      name: "Edit Morocco Scrapbook Template",
      exact: true,
    })
    .click();
  const field = page.getByLabel("Product preview video", { exact: true });
  await expect(field).toHaveValue("/storefront/previews/morocco-scrapbook.mp4");
  await field.fill("/storefront/previews/morocco-journals.mp4");
  await page
    .getByRole("button", { name: "Save demo product", exact: true })
    .click();
  await page.goto("/r/GUIDE_ABDE?lang=en");
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(page.getByRole("dialog").locator("video")).toHaveAttribute(
    "src",
    "/storefront/previews/morocco-journals.mp4",
  );
  await page.evaluate(() => {
    const key = "ixitri-platform-demo-v1";
    const saved = JSON.parse(localStorage.getItem(key)!);
    for (const product of saved.products) product.previewVideo = null;
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.reload();
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "No product preview videos are available yet.",
  );
  await expect(page.locator("video")).toHaveCount(0);
});

test("a failed product video shows a useful message and can be closed", async ({
  page,
}) => {
  await page.route("**/storefront/previews/*.mp4", (route) => route.abort());
  await page.goto("/r/GUIDE_ABDE?lang=en");
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "This preview video could not be loaded.",
  );
  await page.getByRole("button", { name: "Close panel" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
});
