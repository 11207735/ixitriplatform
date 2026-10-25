import { test, expect, type Page } from "@playwright/test";
import {
  monthlyPayoutDate,
  businessDate,
} from "../src/features/platform/payout-schedule";

async function register(page: Page, email: string, name = "New Partner Guide") {
  await page.goto("/guide/register");
  await page.getByLabel("Full Name", { exact: true }).fill(name);
  await page.getByLabel("Email Address", { exact: true }).fill(email);
  await page
    .getByLabel("Password", { exact: true })
    .fill("sample-secret-never-stored");
  await page
    .getByLabel("Confirm Password", { exact: true })
    .fill("sample-secret-never-stored");
  await page
    .getByLabel("WhatsApp / Phone Number", { exact: true })
    .fill("+212 600 123 456");
  await page.getByLabel("City", { exact: true }).fill("Marrakech");
  await page.getByLabel("Area Guide", { exact: true }).fill("Ourika");
  await page
    .getByRole("button", { name: "Preview registration", exact: true })
    .click();
  await expect(
    page.getByRole("link", { name: "Get Verification Code", exact: true }),
  ).toBeVisible();
}

async function addProduct(page: Page) {
  await page.goto("/admin/products");
  await page.getByRole("button", { name: "Add product", exact: true }).click();
  const form = page.getByRole("dialog");
  await form
    .getByLabel("Internal product ID", { exact: true })
    .fill("IX-ASSIGNEDTEST");
  await form
    .getByLabel("Product title", { exact: true })
    .fill("Assigned Guide Kit");
  await form
    .getByLabel("Description", { exact: true })
    .fill("A sample kit assigned only to the selected guide.");
  await form.getByLabel("Normal display price", { exact: true }).fill("18.00");
  await form.getByLabel("Etsy Price", { exact: true }).fill("25.00");
  await form
    .getByLabel("Fixed Commission Amount", { exact: true })
    .fill("5.00");
  await form
    .getByRole("button", { name: /^Save (?:demo )?product$/, exact: true })
    .click();
  await expect(form).toBeHidden();
}

test("admin shows sales and wallet tools and the branding opens a warm Partner Space", async ({
  page,
}) => {
  const labels = [
    "Overview",
    "Platform Edit",
    "Guide Shops",
    "Products",
    "Confirm sell",
    "Orders",
    "Tour Guides",
    "Commissions",
    "Guide Wallets",
    "Guide Applications",
    "Guide Messaging & Performance Tips",
  ];
  await page.goto("/admin");
  await expect(page.locator(".ad-desktop-sidebar nav a")).toHaveText(labels);
  await expect(
    page.getByRole("heading", { name: "Guide Applications", exact: true }),
  ).toBeVisible();
  await page.goto("/admin/platform");
  await expect(page.locator("#admin-main .ad-shop-editor")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Preview IXITRI Partner Space", exact: true })
    .dblclick();
  await expect(page).toHaveURL(/\/partners$/);
  expect(
    await page
      .locator("main")
      .evaluate((element) => getComputedStyle(element).backgroundImage),
  ).toContain("radial-gradient");
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [1440, 1000],
  ]) {
    await page.setViewportSize({ width, height });
    for (const path of [
      "/admin/applications",
      "/admin/messages",
      "/admin/wallets",
      "/guide/register",
      "/guide/login",
      "/partners",
    ]) {
      await page.goto(path);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `${path} at ${width}`,
      ).toBe(true);
    }
    if (width === 390)
      await page.screenshot({
        path: "test-results/partner-space-sand-390.png",
        fullPage: true,
      });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin");
  await page
    .getByRole("button", { name: "Open navigation", exact: true })
    .click();
  await expect(page.getByRole("dialog").locator("nav a")).toHaveText(labels);
});

test("WhatsApp code verification activates an application and permits approved local sign in", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await register(page, "verified-guide@example.com");
  const whatsapp = new URL(
    (await page
      .getByRole("link", { name: "Get Verification Code", exact: true })
      .getAttribute("href"))!,
  );
  expect(whatsapp.origin + whatsapp.pathname).toBe(
    "https://wa.me/212720192937",
  );
  expect(whatsapp.searchParams.get("text")).toBe("Send me Verification Code");
  await page.reload();
  await expect(
    page.getByLabel("Verification Code", { exact: true }),
  ).toBeVisible();
  const admin = await context.newPage();
  await admin.goto("/admin/applications");
  const application = admin
    .locator(".ad-application-card")
    .filter({ hasText: "verified-guide@example.com" });
  await expect(application).toContainText("+212 600 123 456");
  const code = (
    await application.locator(".ad-verification-code > strong").innerText()
  ).trim();
  expect(code).toMatch(/^\d{6}$/);
  await application
    .getByRole("button", { name: "Copy Verification Code", exact: true })
    .click();
  expect(await admin.evaluate(() => navigator.clipboard.readText())).toBe(code);
  await admin.setViewportSize({ width: 390, height: 844 });
  await admin.screenshot({
    path: "test-results/admin-applications-390.png",
    fullPage: true,
  });
  await page.getByLabel("Verification Code", { exact: true }).fill("000000");
  await page
    .getByRole("button", { name: "Verify & activate account", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("does not match");
  await page.getByLabel("Verification Code", { exact: true }).fill(code);
  await page
    .getByRole("button", { name: "Verify & activate account", exact: true })
    .click();
  await expect(page).toHaveURL(/\/guide$/);
  await expect(page.locator(".gd-profile-trigger")).toContainText(
    "New Partner Guide",
  );
  await expect(application).toHaveCount(0);
  const state = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("ixitri-platform-demo-v1")!),
  );
  const guide = state.guides.find(
    (item: { email: string }) => item.email === "verified-guide@example.com",
  );
  expect(guide.status).toBe("approved");
  expect(guide.verificationCode).toBeUndefined();
  expect(JSON.stringify(state)).not.toContain("sample-secret-never-stored");
  await page.goto("/guide/login");
  await page
    .getByLabel("Email Address", { exact: true })
    .fill("verified-guide@example.com");
  await page
    .getByLabel("Password", { exact: true })
    .fill("made-up-preview-password");
  await page
    .getByRole("button", { name: "Preview sign in", exact: true })
    .click();
  await expect(page).toHaveURL(/\/guide$/);
});

test("admin approval activates a waiting guide and pending logins stay blocked", async ({
  page,
  context,
}) => {
  await register(page, "approval-guide@example.com", "Approved Partner");
  await page.goto("/guide");
  await expect(page).toHaveURL(/\/guide\/register$/);
  const admin = await context.newPage();
  await admin.goto("/admin");
  await admin
    .locator(".ad-application-card")
    .filter({ hasText: "approval-guide@example.com" })
    .getByRole("button", { name: "Approve guide", exact: true })
    .click();
  await expect(
    page.getByText("Your guide account is active", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Open guide account", exact: true })
    .click();
  await expect(page).toHaveURL(/\/guide$/);
  await page.goto("/guide/login");
  await page
    .getByLabel("Email Address", { exact: true })
    .fill("youssef@example.com");
  await page
    .getByLabel("Password", { exact: true })
    .fill("made-up-preview-password");
  await page
    .getByRole("button", { name: "Preview sign in", exact: true })
    .click();
  await expect(page).toHaveURL(/\/guide\/login$/);
  await expect(
    page.getByLabel("Verification Code", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("alert")).toContainText("pending verification");
});

test("guide shops share the catalog and fixed commission policies persist", async ({
  page,
}) => {
  await addProduct(page);
  await page.goto("/admin/guide-shops");
  await expect(page.getByLabel("Guide shop", { exact: true })).toHaveCount(0);
  await page
    .getByLabel("Search shop products", { exact: true })
    .fill("Assigned Guide Kit");
  await expect(page.getByRole("table")).toContainText("Assigned Guide Kit");
  await page.goto("/admin/commissions");
  const policies = page.getByRole("table", {
    name: /Product commission policies/,
  });
  const row = policies
    .getByRole("row")
    .filter({ hasText: "Assigned Guide Kit" });
  await expect(row).toContainText("$25.00");
  await expect(row).toContainText("$5.00");
  await row.getByRole("button", { name: /Set commission/ }).click();
  await page
    .getByRole("dialog")
    .getByLabel("Commission per sale", { exact: true })
    .fill("7.00");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Save commission", exact: true })
    .click();
  await page.reload();
  await expect(
    policies.getByRole("row").filter({ hasText: "Assigned Guide Kit" }),
  ).toContainText("$7.00");
  for (const code of ["GUIDE_ABDE", "GUIDE_SALMA"]) {
    await page.goto(`/r/${code}?lang=all`);
    await expect(
      page.locator('[data-home-product-id="IX-ASSIGNEDTEST"]'),
    ).toContainText("Assigned Guide Kit");
  }
});

test("monthly transfers default to month end and reject future paid records", async ({
  page,
}) => {
  expect(monthlyPayoutDate("2026-10-18")).toBe("2026-10-31");
  expect(monthlyPayoutDate("2026-12-31")).toBe("2026-12-31");
  expect(businessDate(new Date("2026-10-22T23:30:00Z"))).toBe("2026-10-23");
  await page.clock.setFixedTime(new Date("2026-10-18T12:00:00Z"));
  await page.goto("/admin/wallets");
  await page
    .getByRole("button", { name: "Record transfer", exact: true })
    .click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Guide", { exact: true }).selectOption("IX-G001");
  await expect(form.getByLabel("Transfer date", { exact: true })).toHaveValue(
    "2026-10-31",
  );
  await expect(
    form.getByLabel("Transfer reference", { exact: true }),
  ).toHaveValue("GUIDE_ABDELILAH_4");
  await form.getByLabel("Transfer amount (USD)", { exact: true }).fill("5.00");
  await form.getByLabel("Bank name", { exact: true }).fill("Sample Bank");
  await form
    .getByLabel("Last four account characters", { exact: true })
    .fill("5678");
  await form
    .getByLabel("Message to guide", { exact: true })
    .fill("Your monthly payout has been recorded.");
  await form
    .getByLabel("Transfer status", { exact: true })
    .selectOption("paid");
  await form
    .getByRole("button", { name: "Save transfer record", exact: true })
    .click();
  await expect(form.getByRole("alert")).toContainText("cannot be marked paid");
  await form.getByLabel("Transfer date", { exact: true }).fill("2026-10-18");
  await form
    .getByRole("button", { name: "Save transfer record", exact: true })
    .click();
  await expect(form).toBeHidden();
  await expect(
    page.getByRole("table", { name: /Recorded bank transfers/ }),
  ).toContainText("GUIDE_ABDELILAH_4");
});

test("messaging categories isolate recipients and performance templates send to the chosen group", async ({
  page,
}) => {
  await page.goto("/admin/messages");
  await page
    .getByLabel("Guide activity category", { exact: true })
    .selectOption("active");
  await page.getByLabel("Send to", { exact: true }).selectOption("selected");
  await expect(page.getByLabel("Youssef · Demo", { exact: true })).toHaveCount(
    0,
  );
  await page.getByRole("checkbox", { name: /Abdelilah · Demo/ }).check();
  await page
    .getByRole("button", { name: "Thank active guides", exact: true })
    .click();
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  let messages = await page.evaluate(
    () => JSON.parse(localStorage.getItem("ixitri-platform-demo-v1")!).messages,
  );
  expect(messages[0].recipients).toEqual(["IX-G001"]);
  await page
    .getByLabel("Guide activity category", { exact: true })
    .selectOption("inactive");
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(0);
  await page.getByLabel("Send to", { exact: true }).selectOption("all");
  await page
    .getByRole("button", { name: "Encourage sharing", exact: true })
    .click();
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  messages = await page.evaluate(
    () => JSON.parse(localStorage.getItem("ixitri-platform-demo-v1")!).messages,
  );
  expect(messages[0].recipients.sort()).toEqual(["IX-G003", "IX-G004"]);
  expect(messages[0].body).toContain("personal QR code");
  await page.goto("/guide/messages");
  await expect(page.getByRole("main")).toContainText(
    "Thank you for your great work",
  );
  await expect(page.getByRole("main")).not.toContainText(
    "A little inspiration for this week",
  );
});
