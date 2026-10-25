import { test, expect } from "@playwright/test";

test("the left menu button opens navigation and the right mail icon opens the support inbox", async ({
  page,
}) => {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [1440, 1000],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/guide");
    const profile = page.getByRole("button", {
      name: "Open guide menu",
    });
    const mail = page.getByRole("link", {
      name: "IXITRI Support messages and updates",
    });
    const profileBox = (await profile.boundingBox())!;
    const mailBox = (await mail.boundingBox())!;
    expect(profileBox.x + profileBox.width).toBeLessThan(mailBox.x);
    await expect(page.locator(".gd-header .lucide-menu")).toHaveCount(1);
    await expect(mail.locator(".lucide-mail")).toBeVisible();
    await profile.click();
    const navigation = page.getByRole("dialog", { name: "Partner navigation" });
    await expect(navigation).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
    await expect(navigation.getByRole("link")).toHaveCount(7);
    await page.keyboard.press("Escape");
    await expect(navigation).toBeHidden();
    await expect(profile).toBeFocused();
    if (width === 390)
      await page.screenshot({ path: "test-results/guide-header-mail-390.png" });
    await mail.click();
    await expect(page).toHaveURL(/\/guide\/messages$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "IXITRI Support",
    );
    await expect(mail).toHaveAttribute("aria-current", "page");
    await expect(page.locator(".gd-inbox-card")).toHaveCount(3);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `${width}px`,
    ).toBe(true);
    if (width === 390)
      await page.screenshot({
        path: "test-results/guide-support-inbox-390.png",
        fullPage: true,
      });
  }
  await page.goto("/guide");
  await page.getByRole("link", { name: "View All", exact: true }).click();
  await expect(page).toHaveURL(/\/guide\/messages$/);
  await page.goto("/guide/profile");
  await page.getByLabel("Guide profile preview").selectOption("IX-G002");
  await page
    .getByRole("link", { name: "IXITRI Support messages and updates" })
    .click();
  await expect(
    page.getByText("You’re all caught up", { exact: true }),
  ).toBeVisible();
});

test("support messages arrive live, stay private to recipients and include transfer updates once", async ({
  page,
  context,
}) => {
  await page.goto("/guide/messages");
  const admin = await context.newPage();
  await admin.goto("/admin/messages");
  await admin.getByLabel("Send to", { exact: true }).selectOption("selected");
  await admin.getByLabel("Abdelilah · Demo", { exact: true }).check();
  await admin.getByLabel("Message title").fill("Your personal support update");
  await admin
    .getByLabel("Message", { exact: true })
    .fill(
      "We have reviewed your partner details. Thank you for sharing IXITRI.",
    );
  await admin
    .getByRole("button", { name: "Send message", exact: true })
    .click();
  await expect(page.locator(".gd-inbox-card").first()).toContainText(
    "Your personal support update",
  );

  await admin.getByLabel("Send to", { exact: true }).selectOption("all");
  await admin.getByLabel("Message title").fill("News for every guide");
  await admin
    .getByLabel("Message", { exact: true })
    .fill("The latest partner news from IXITRI Support is here.");
  await admin
    .getByRole("button", { name: "Send message", exact: true })
    .click();
  await expect(page.locator(".gd-inbox-card").first()).toContainText(
    "News for every guide",
  );

  await admin.getByLabel("Send to", { exact: true }).selectOption("selected");
  await admin.getByLabel("Abdelilah · Demo", { exact: true }).uncheck();
  await admin.getByLabel("Salma · Demo", { exact: true }).check();
  await admin.getByLabel("Message title").fill("Private update for Salma");
  await admin
    .getByLabel("Message", { exact: true })
    .fill("This support message is for Salma only.");
  await admin
    .getByRole("button", { name: "Send message", exact: true })
    .click();
  await expect(page.locator(".gd-inbox-card")).toHaveCount(5);
  await expect(
    page.getByText("Private update for Salma", { exact: true }),
  ).toHaveCount(0);

  await admin.goto("/admin/payouts");
  await admin
    .getByRole("button", {
      name: "Edit transfer DEMO-TRANSFER-003",
      exact: true,
    })
    .click();
  await admin
    .getByRole("dialog")
    .getByLabel("Message to guide", { exact: true })
    .fill("Your sample transfer has a new update from IXITRI Support.");
  await admin
    .getByRole("dialog")
    .getByRole("button", { name: "Save transfer record", exact: true })
    .click();
  await expect(admin.getByRole("dialog")).toBeHidden();
  await expect(page.locator(".gd-inbox-card").first()).toContainText(
    "Your sample transfer has a new update",
  );
  await expect(page.locator(".gd-inbox-card")).toHaveCount(5);
  await expect(
    page.locator(".gd-inbox-card").filter({ hasText: "DEMO-TRANSFER-003" }),
  ).toHaveCount(1);
  await page.reload();
  await expect(page.locator(".gd-inbox-card").first()).toContainText(
    "Your sample transfer has a new update",
  );
  await page
    .locator(".gd-inbox-card")
    .first()
    .getByRole("link", { name: "View transfer history" })
    .click();
  await expect(page).toHaveURL(/\/guide\/transfers$/);

  await page.goto("/guide/profile");
  await page.getByLabel("Guide profile preview").selectOption("IX-G002");
  await page
    .getByRole("link", { name: "IXITRI Support messages and updates" })
    .click();
  await expect(page.locator(".gd-inbox-card")).toHaveCount(2);
  await expect(
    page.getByText("Private update for Salma", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Your personal support update", { exact: true }),
  ).toHaveCount(0);
});
