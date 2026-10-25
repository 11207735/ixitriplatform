import { test, expect } from "@playwright/test";

test("phone catalog, gallery, help and video panels fill the screen and restore scrolling", async ({
  page,
}) => {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [430, 932],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/r/GUIDE_ABDE?lang=en");
    await page.getByRole("button", { name: "View All", exact: true }).click();
    const dialog = page.getByRole("dialog");
    expect(await dialog.boundingBox()).toEqual({ x: 0, y: 0, width, height });
    await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
    const closeBox = (await dialog
      .getByRole("button", { name: "Close panel" })
      .boundingBox())!;
    expect(closeBox.x).toBeGreaterThanOrEqual(0);
    expect(closeBox.x + closeBox.width).toBeLessThanOrEqual(width);
    if (width === 390)
      await page.screenshot({
        path: "docs/previews/guide-fullscreen-catalog.png",
      });
    await dialog
      .getByRole("button", {
        name: "Open Morocco Journal Templates",
        exact: true,
      })
      .click();
    expect(await dialog.boundingBox()).toEqual({ x: 0, y: 0, width, height });
    await dialog.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    await expect(
      dialog.getByRole("button", { name: "Close panel" }),
    ).toBeInViewport();
    await page.screenshot({
      path: `docs/previews/guide-fullscreen-gallery-${width}.png`,
    });
    await page.keyboard.press("Escape");
    await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
    await page
      .getByRole("button", { name: "Help & FAQ", exact: true })
      .first()
      .click();
    expect(await dialog.boundingBox()).toEqual({ x: 0, y: 0, width, height });
    await page.keyboard.press("Escape");
    await page
      .getByRole("button", { name: "Product previews", exact: true })
      .click();
    expect(await dialog.boundingBox()).toEqual({ x: 0, y: 0, width, height });
    await page.keyboard.press("Escape");
  }
});
