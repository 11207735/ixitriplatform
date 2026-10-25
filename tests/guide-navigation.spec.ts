import { test, expect } from "@playwright/test";

test("guide navigation fills the viewport, describes core sections and restores keyboard focus", async ({
  page,
}) => {
  await page.goto("/guide/profile");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Edit Profile",
  );
  await expect(page.locator(".gd-kicker").first()).toHaveText(
    "YOUR ACCOUNT, IN ONE PLACE",
  );
  await expect(
    page.getByRole("button", { name: "Open guide menu" }),
  ).toHaveCount(0);
  await page
    .getByRole("link", { name: "Back to dashboard", exact: true })
    .click();
  const trigger = page.getByRole("button", { name: "Open guide menu" });
  const drawer = page.getByRole("dialog", { name: "Partner navigation" });
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [1440, 1000],
  ]) {
    await page.setViewportSize({ width, height });
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(drawer).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
    const bounds = await drawer.boundingBox();
    expect(bounds).toEqual({ x: 0, y: 0, width, height });
    await expect(drawer.getByRole("link")).toHaveText([
      "Edit Profile",
      "Contact Support",
      "OverviewDashboard stats, sales & earnings",
      "My QR & promo codeShareable QR code and partner link",
      "Bank transfersPayout history & bank account details",
      "Open my storeVisit public Etsy / IXITRI shop",
      "Logout",
    ]);
    const profile = drawer.getByRole("region", {
      name: "Guide profile details",
    });
    await expect(profile).not.toContainText("abdelilah@example.com");
    await expect(profile.locator(".gd-menu-profile-meta")).toHaveText(
      "IXITRI Partner | Marrakech Guide",
    );
    const edit = profile.getByRole("link", {
      name: "Edit Profile",
      exact: true,
    });
    const support = profile.getByRole("link", {
      name: "Contact Support",
      exact: true,
    });
    for (const action of [edit, support]) {
      await expect(action).toHaveCSS("background-color", "rgb(216, 182, 119)");
      const box = (await action.boundingBox())!;
      expect(box.width).toBeGreaterThan(100);
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
    const editBox = (await edit.boundingBox())!;
    const supportBox = (await support.boundingBox())!;
    expect(editBox.y).toBe(supportBox.y);
    expect(editBox.x + editBox.width).toBeLessThan(supportBox.x);
    expect((await profile.boundingBox())!.height).toBeLessThan(230);
    const supportUrl = new URL((await support.getAttribute("href"))!);
    expect(supportUrl.origin + supportUrl.pathname).toBe(
      "https://wa.me/212720192937",
    );
    expect(supportUrl.searchParams.get("text")).toContain("Hi IXITRI Support");
    await expect(support).toHaveAttribute("target", "_blank");
    await expect(
      drawer.getByRole("link", { name: "Overview", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(
      drawer.getByRole("button", { name: "Close partner navigation" }),
    ).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(
      drawer.getByRole("link", { name: "Logout", exact: true }),
    ).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(
      drawer.getByRole("button", { name: "Close partner navigation" }),
    ).toBeFocused();
    if (width === 390)
      await page.screenshot({ path: "test-results/guide-navigation-390.png" });
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await trigger.click();
  await expect(drawer).toHaveCSS("transition-duration", "0s");
  await drawer
    .getByRole("link", { name: "Bank transfers", exact: true })
    .click();
  await expect(page).toHaveURL(/\/guide\/transfers$/);
  await expect(drawer).toBeHidden();
});

test("every portal route shares warm surfaces and profile editing requires Admin permission", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of [
    "",
    "/qr",
    "/transfers",
    "/profile",
    "/messages",
    "/products",
    "/wallet",
    "/store",
  ]) {
    await page.goto(`/guide${route}`);
    await expect(page.locator(".gd-shell")).toBeVisible();
    await expect(
      page.locator(".pk-guide-sidebar, .pk-guide-workspace"),
    ).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      route,
    ).toBe(true);
  }
  await page.goto("/guide/profile");
  await expect(
    page.getByRole("heading", { name: "Your partner updates" }),
  ).toHaveCount(0);
  await expect(page.locator(".ix-guide-updates")).toHaveCount(0);
  await page.screenshot({
    path: "test-results/guide-profile-390.png",
    fullPage: true,
  });
  await expect(page.getByLabel("Full Name", { exact: true })).toBeDisabled();
  await page
    .getByRole("button", { name: "Request edit permission", exact: true })
    .click();
  const owner = await page.context().newPage();
  await owner.goto("/admin/guides");
  await owner
    .locator('[data-profile-request="IX-G001"]')
    .getByRole("button", { name: "Approve profile edit", exact: true })
    .click();
  await expect(page.getByLabel("Full Name", { exact: true })).toBeEnabled();
  await page.getByLabel("Full Name", { exact: true }).fill("Updated Guide");
  await page.getByLabel("Area Guide", { exact: true }).fill("Ourika");
  await page
    .getByLabel("Account Holder Name", { exact: true })
    .fill("Updated Guide");
  await page
    .getByLabel("RIB", { exact: true })
    .fill("123456789012345678901234");
  await page.getByRole("button", { name: "Save Changes" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Profile saved in this browser",
  );
  await page.reload();
  await expect(page.getByLabel("Full Name", { exact: true })).toHaveValue(
    "Updated Guide",
  );
  await expect(page.getByLabel("Area Guide", { exact: true })).toHaveValue(
    "Ourika",
  );
  await page.getByLabel("Guide profile preview").selectOption("IX-G003");
  await page
    .getByRole("link", { name: "Back to dashboard", exact: true })
    .click();
  await page.getByRole("button", { name: "Open guide menu" }).click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("link", { name: "Open my store", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("dialog").getByText("Available after partner approval"),
  ).toBeVisible();
});
