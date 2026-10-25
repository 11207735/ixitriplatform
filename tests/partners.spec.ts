import { test, expect } from "@playwright/test";
import { catalogProducts } from "../src/features/products/catalog";

const portalRoutes = [
  "",
  "/store",
  "/products",
  "/qr",
  "/wallet",
  "/profile",
  "/transfers",
];
test("partner and guide routes use their own layouts and navigation", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const path of [
    "/partners",
    "/guide/login",
    "/guide/register",
    ...portalRoutes.map((route) => `/guide${route}`),
  ]) {
    expect((await page.goto(path))?.status()).toBe(200);
    await expect(page.locator(".partner-app")).toBeVisible();
    await expect(
      page.locator(".site-header, .site-footer, .admin-app"),
    ).toHaveCount(0);
  }
  for (const route of [
    "/guide",
    "/guide/qr",
    "/guide/transfers",
    "/guide/profile",
  ]) {
    await page.goto("/guide");
    await page.getByRole("button", { name: "Open guide menu" }).click();
    const navigation = page.getByRole("dialog", { name: "Partner navigation" });
    await expect(navigation.getByRole("link")).toHaveCount(7);
    await expect(
      navigation.getByRole("link", {
        name: /Product catalog|Wallet & payouts|Store & sharing/,
      }),
    ).toHaveCount(0);
    await navigation.locator(`a[href="${route}"]`).click();
    await expect(navigation).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`${route}$`));
    await expect(page.locator(".gd-shell")).toBeVisible();
    await expect(
      page.locator(".pk-guide-sidebar, .pk-guide-workspace"),
    ).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test("partner landing has empty guide portraits, two actions and WhatsApp contact", async ({
  page,
}) => {
  await page.goto("/partners");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Local knowledge.New possibilities.",
  );
  await expect(page.getByRole("banner")).toHaveCount(0);
  await expect(page.getByRole("contentinfo")).toHaveCount(0);
  await expect(page.locator("img, details, input[type=range]")).toHaveCount(0);
  await expect(
    page.getByRole("img", {
      name: "Empty portrait spaces reserved for guides with top level scores",
    }),
  ).toBeVisible();
  await expect(page.getByRole("link")).toHaveCount(3);
  const contact = page.getByRole("link", { name: "Contact Us", exact: true });
  const contactUrl = new URL((await contact.getAttribute("href"))!);
  expect(contactUrl.origin).toBe("https://wa.me");
  expect(contactUrl.pathname).toBe("/212720192937");
  expect(contactUrl.searchParams.get("text")).toBe(
    "Hello IXITRI Team, i need a Help/Quation about ...",
  );
  await expect(contact).toHaveAttribute("target", "_blank");
  await page
    .getByRole("link", { name: "Become a Partner", exact: true })
    .click();
  await expect(page).toHaveURL(/\/guide\/register$/);
  await expect(page.getByLabel("Full Name", { exact: true })).toBeVisible();
  await page.goto("/partners");
  await page.getByRole("link", { name: "Login", exact: true }).click();
  await expect(page).toHaveURL(/\/guide\/login$/);
  await expect(page.getByLabel("Email Address", { exact: true })).toBeVisible();
  for (const [width, height] of [
    [1440, 1000],
    [768, 1024],
    [390, 844],
    [320, 568],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/partners");
    const portraits = page
      .getByRole("img", {
        name: "Empty portrait spaces reserved for guides with top level scores",
      })
      .getByText("?", { exact: true });
    await expect(portraits).toHaveCount(9);
    for (const portrait of await portraits.all()) {
      await expect(portrait).toBeInViewport();
    }
    for (const name of ["Become a Partner", "Login", "Contact Us"]) {
      await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/partners-landing-${width}.png`,
      fullPage: true,
    });
  }
});

test("onboarding validates samples, clears passwords and switches payout fields", async ({
  page,
}) => {
  const posted: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST") posted.push(request.url());
  });
  await page.goto("/guide/register");
  await expect(page.getByLabel("RIB", { exact: true })).toBeEnabled();
  await expect(page.locator("fieldset input")).toHaveCount(2);
  await page
    .getByLabel("Preferred Payout Method", { exact: true })
    .selectOption("mobile_wallet");
  await expect(page.getByLabel("RIB", { exact: true })).toHaveCount(0);
  await page.getByLabel("Full Name", { exact: true }).fill("Sample Guide");
  await page
    .getByLabel("Email Address", { exact: true })
    .fill("sample@example.com");
  await page
    .getByLabel("WhatsApp / Phone Number", { exact: true })
    .fill("+212 600 000 000");
  await page.getByLabel("City", { exact: true }).fill("Marrakech");
  await page.getByLabel("Area Guide", { exact: true }).fill("Ourika");
  const password = page.getByLabel("Password", { exact: true });
  const confirm = page.getByLabel("Confirm Password", { exact: true });
  await password.fill("made-up-password");
  await confirm.fill("different-sample");
  await page
    .getByRole("button", { name: "Show password", exact: true })
    .click();
  await expect(password).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Preview registration" }).click();
  await expect(page.locator(".pk-error[role=alert]")).toContainText(
    "must match",
  );
  await expect(password).toHaveValue("");
  await expect(confirm).toHaveValue("");
  await password.fill("made-up-password");
  await confirm.fill("made-up-password");
  await page.getByRole("button", { name: "Preview registration" }).click();
  await expect(page.getByRole("status")).toContainText("Pending Approval");
  await expect(password).toHaveCount(0);
  const storage = await page.evaluate(() =>
    localStorage.getItem("ixitri-platform-demo-v1"),
  );
  expect(storage).toContain("sample@example.com");
  expect(
    JSON.parse(storage!).guides.find(
      (guide: { email: string }) => guide.email === "sample@example.com",
    ).area,
  ).toBe("Ourika");
  expect(storage).not.toContain("made-up-password");
  expect(posted).toEqual([]);
  await page.goto("/guide/login");
  await page
    .getByLabel("Email Address", { exact: true })
    .fill("sample@example.com");
  await page.getByLabel("Password", { exact: true }).fill("made-up-password");
  await page.getByRole("button", { name: "Preview sign in" }).click();
  await expect(page.locator(".pk-error").last()).toContainText(
    "pending verification",
  );
  await expect(page).toHaveURL(/\/guide\/login$/);
  expect(posted).toEqual([]);
});

test("guide catalog shares admin definitions and product referral previews", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/guide/products");
  await expect(page.locator(".pk-catalog-card")).toHaveCount(
    catalogProducts.length,
  );
  await page
    .getByLabel("Filter product category")
    .selectOption("Desert Scrapbooks");
  const card = page.locator(".pk-catalog-card");
  await expect(card).toHaveCount(1);
  await expect(card).toContainText("Agafay Desert Scrapbook");
  await expect(card).toContainText("$10.00");
  await expect(card).toContainText("$9.00");
  await expect(card).toContainText("$3.00");
  await expect(card).toContainText("Coupon unverified");
  await card.getByRole("button", { name: "Copy Referral Link" }).click();
  const target = await page.evaluate(() => navigator.clipboard.readText());
  expect(target).toBe("http://127.0.0.1:3100/r/GUIDE_ABDE?product=IX-P101");
  await card.getByRole("button", { name: "View Product" }).click();
  await expect(page.getByRole("dialog")).toContainText("Unverified on Etsy");
  await page.getByRole("dialog").getByRole("link").click();
  await expect(page).toHaveURL(target);
  await expect(page.locator(".storefront-app")).toHaveAttribute("lang", "fr");
  await page
    .getByRole("link", { name: "English Products", exact: true })
    .click();
  await expect(page.getByRole("main")).toContainText("Agafay Desert Scrapbook");
  await expect(page.getByRole("main")).toContainText("$10.00");
  await expect(
    page.getByRole("button", {
      name: "View This Product on Etsy",
      exact: true,
    }),
  ).toBeDisabled();
});

test("wallet requests and profile edits remain previews without financial mutations", async ({
  page,
}) => {
  await page.goto("/guide/wallet");
  const balances = await page.locator(".pk-wallet-metrics").innerText();
  await page.getByRole("button", { name: "Request Payout · Preview" }).click();
  await page.getByLabel("Preview amount (USD)").fill("49.00");
  await page.getByRole("button", { name: "Review preview request" }).click();
  await expect(page.locator(".pk-error[role=alert]")).toContainText(
    "no higher",
  );
  await page.getByLabel("Preview amount (USD)").fill("48.00");
  await page.getByRole("button", { name: "Review preview request" }).click();
  await expect(page.getByRole("status")).toContainText("no balance changed");
  expect(await page.locator(".pk-wallet-metrics").innerText()).toBe(balances);
  await page
    .getByLabel("Filter guide commission status")
    .selectOption("reversed");
  await expect(page.locator(".pk-table tbody tr")).toHaveCount(1);
  await expect(page.locator(".pk-table tbody tr")).toContainText("reversed");
  await page.goto("/guide/profile");
  await expect(
    page.getByLabel("Referral Code", { exact: true }),
  ).toHaveAttribute("readonly", "");
  await expect(page.getByLabel("Promo Code", { exact: true })).toHaveValue(
    "GUIDE_ABDE",
  );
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
  await page.getByLabel("Full Name", { exact: true }).fill("Temporary Sample");
  await page
    .getByLabel("Account Holder Name", { exact: true })
    .fill("Temporary Sample");
  await page
    .getByLabel("RIB", { exact: true })
    .fill("123456789012345678901234");
  await page.getByRole("button", { name: "Save Changes" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Profile saved in this browser",
  );
  await expect(page.getByLabel("Full Name", { exact: true })).toBeDisabled();
  await expect(page.getByLabel("Full Name", { exact: true })).toHaveValue(
    "Temporary Sample",
  );
  await expect(
    page.getByLabel("Payout Method", { exact: true }),
  ).toBeDisabled();
  await page.reload();
  await expect(page.getByLabel("Payout Method", { exact: true })).toHaveValue(
    "bank_transfer",
  );
});

test("partner layouts fit desktop, tablet and mobile; mobile navigation works", async ({
  page,
}) => {
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 950 });
    for (const route of [
      "/partners",
      "/guide",
      "/guide/register",
      "/guide/products",
      "/guide/wallet",
      "/guide/qr",
      "/guide/store",
      "/guide/profile",
    ]) {
      await page.goto(route);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `${route} at ${width}px`,
      ).toBe(true);
    }
  }
  await page.goto("/guide");
  await page.getByRole("button", { name: "Open guide menu" }).click();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Edit Profile", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/\/guide\/profile$/);
  await page.screenshot({
    path: "test-results/guide-mobile.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/partners");
  await page.screenshot({
    path: "test-results/partners-desktop.png",
    fullPage: true,
  });
  await page.goto("/guide");
  await page.screenshot({
    path: "test-results/guide-desktop.png",
    fullPage: true,
  });
});
