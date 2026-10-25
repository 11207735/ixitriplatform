import { test, expect, type APIRequestContext } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { initialPlatformState } from "../../src/features/platform/initial-state";
import { whatsappBusinessUrl } from "../../src/config/ixitri-shop";

const origin = "http://127.0.0.1:3101";
const headers = { Origin: origin };
const oldPassword = "guide-original-password";
const newPassword = "guide-recovered-password";
async function adminLogin(request: APIRequestContext) {
  expect(
    (
      await request.post("/api/admin/session", {
        headers,
        data: { password: "ixitri-test-admin-password-only" },
      })
    ).status(),
  ).toBe(200);
}
async function createGuide(request: APIRequestContext) {
  await adminLogin(request);
  const snapshot = await (await request.get("/api/admin/platform")).json();
  const guide = {
    ...initialPlatformState.guides[0],
    id: randomUUID(),
    name: "Recovery Test Guide",
    email: `recovery-${randomUUID()}@example.com`,
    phone: "+212600123456",
    city: "Fes",
    area: "Ourika",
    payoutMethod: "bank_transfer",
    bankAccountName: "Recovery Test Guide",
    rib: "123456789012345678901234",
    status: "approved",
    code: `GUIDE_${randomUUID().slice(0, 8).toUpperCase()}`,
  };
  snapshot.state = structuredClone(initialPlatformState);
  snapshot.state.guides.push(guide);
  const saved = await request.put("/api/admin/platform", {
    headers,
    data: snapshot,
  });
  expect(saved.status(), await saved.text()).toBe(200);
  return guide;
}

test("forgot password uses the entered email and does not require a password", async ({
  page,
}) => {
  await page.goto("/guide/login");
  const help = page.getByRole("link", {
    name: "Forgot password?",
    exact: true,
  });
  await expect(help).toBeVisible();
  // Missing email keeps the guide on the form instead of opening WhatsApp.
  await help.click();
  expect(
    await page
      .getByLabel("Email Address", { exact: true })
      .evaluate((input: HTMLInputElement) => input.validity.valueMissing),
  ).toBe(true);
  await page
    .getByLabel("Email Address", { exact: true })
    .fill("lost+guide@example.com");
  const href = new URL((await help.getAttribute("href"))!);
  expect(`${href.origin}${href.pathname}`).toBe(whatsappBusinessUrl);
  expect(href.searchParams.get("text")).toBe(
    "Hi IXITRI Support, I forgot my password! This is my email address: lost+guide@example.com",
  );
  await expect(page.getByLabel("Password", { exact: true })).toHaveValue("");
  await expect(help).toHaveAttribute("target", "_blank");
});

test("admin searches all registration details and guides recover access with a one-use link", async ({
  page,
  browser,
  request,
}) => {
  const guide = await createGuide(request);
  const existing = await browser.newContext({ baseURL: origin });
  try {
    const access = await (
      await request.post(`/api/admin/guides/${guide.id}/access`, { headers })
    ).json();
    await existing.request.get(access.path);
    expect(
      (
        await existing.request.put("/api/guide/session", {
          headers,
          data: { email: guide.email, password: oldPassword },
        })
      ).status(),
    ).toBe(200);
    expect((await existing.request.get("/api/guide/workspace")).status()).toBe(
      200,
    );

    await adminLogin(page.request);
    await page.goto("/admin");
    await page
      .getByRole("link", { name: "Guide Accounts", exact: true })
      .click();
    await expect(page).toHaveURL(`${origin}/admin/guide-accounts`);
    const search = page.getByRole("textbox", {
      name: "Search guide name or email",
    });
    await search.fill("  RECOVERY TEST GUIDE  ");
    await expect(page.getByRole("table")).toContainText(guide.email);
    await search.fill(guide.email.toUpperCase());
    await page
      .getByRole("button", { name: `View account for ${guide.name}` })
      .click();
    const dialog = page.getByRole("dialog");
    for (const value of [
      guide.name,
      guide.email,
      guide.phone,
      guide.city,
      guide.area,
      guide.rib,
      guide.code,
      "Bank Transfer",
    ])
      await expect(dialog).toContainText(value);
    await expect(dialog).toContainText("stored as a secure hash");
    await expect(dialog).not.toContainText(oldPassword);
    await page
      .getByRole("button", { name: "Create password reset link" })
      .click();
    const resetUrl = await page
      .getByLabel("Private password reset link", { exact: true })
      .inputValue();
    expect(resetUrl).toMatch(/\/guide\/reset-password\?token=[a-f0-9]{64}$/);
    const share = new URL(
      (await dialog
        .getByRole("link", { name: "Share reset link on WhatsApp" })
        .getAttribute("href"))!,
    );
    expect(share.searchParams.get("text")).toContain(resetUrl);
    // Creating or opening the link does not change the old password.
    expect(
      (
        await existing.request.post("/api/guide/session", {
          headers,
          data: { email: guide.email, password: oldPassword },
        })
      ).status(),
    ).toBe(200);
    await page.context().clearCookies({ name: "ixitri-admin-session" });
    await page.goto(resetUrl);
    await expect(page).toHaveURL(`${origin}/guide/login`);
    await expect(
      page.getByRole("heading", {
        name: "Reset your account password",
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.getByLabel("Email Address", { exact: true })).toHaveValue(
      guide.email,
    );
    expect((await page.request.get("/api/guide/workspace")).status()).toBe(401);
    await page.getByLabel("Password", { exact: true }).fill(newPassword);
    await page
      .getByLabel("Confirm Password", { exact: true })
      .fill(newPassword);
    await page
      .getByRole("button", { name: "Reset password & sign in", exact: true })
      .click();
    await expect(page).toHaveURL(`${origin}/guide`);
    expect((await page.request.get("/api/guide/workspace")).status()).toBe(200);
    // All previous sessions and the previous password stop working.
    expect((await existing.request.get("/api/guide/workspace")).status()).toBe(
      401,
    );
    expect(
      (
        await existing.request.post("/api/guide/session", {
          headers,
          data: { email: guide.email, password: oldPassword },
        })
      ).status(),
    ).toBe(401);
    expect(
      (
        await existing.request.post("/api/guide/session", {
          headers,
          data: { email: guide.email, password: newPassword },
        })
      ).status(),
    ).toBe(200);
    await page.goto(resetUrl);
    await expect(page).toHaveURL(/\/guide\/login\?reason=reset/);
    await expect(
      page.locator(".gd-auth-page").getByRole("alert"),
    ).toContainText("invalid or expired");
    const state = await (await request.get("/api/admin/platform")).text();
    for (const privateValue of [
      oldPassword,
      newPassword,
      "scrypt-v1:",
      new URL(resetUrl).searchParams.get("token")!,
    ])
      expect(state).not.toContain(privateValue);
    await page.setViewportSize({ width: 390, height: 844 });
    await adminLogin(page.request);
    await page.goto("/admin/guide-accounts");
    await page
      .getByRole("textbox", { name: "Search guide name or email" })
      .fill(guide.email);
    await page
      .getByRole("button", { name: `View account for ${guide.name}` })
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: "test-results/guide-accounts-mobile.png",
      fullPage: true,
    });
  } finally {
    await existing.close();
  }
});

test("reset issuance requires admin and same-origin access and replaces older links", async ({
  page,
  request,
}) => {
  const guide = await createGuide(request);
  const endpoint = `/api/admin/guides/${guide.id}/password-reset`;
  expect((await page.request.post(endpoint, { headers })).status()).toBe(401);
  expect(
    (
      await request.post(endpoint, {
        headers: { Origin: "https://other.example.com" },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.post("/api/admin/guides/missing/password-reset", {
        headers,
      })
    ).status(),
  ).toBe(404);
  const first = await (await request.post(endpoint, { headers })).json();
  expect(first.expiresIn).toBe(900);
  await page.goto(first.path);
  await expect(
    page.getByRole("heading", {
      name: "Reset your account password",
      exact: true,
    }),
  ).toBeVisible();
  const second = await (await request.post(endpoint, { headers })).json();
  expect(first.path).not.toBe(second.path);
  // A reset cookie obtained before replacement can no longer change credentials.
  expect(
    (
      await page.request.put("/api/guide/session", {
        headers,
        data: { email: guide.email, password: newPassword },
      })
    ).status(),
  ).toBe(403);
  await page.goto(first.path);
  await expect(page).toHaveURL(/reason=reset/);
  await page.goto(second.path.replace(/.$/, "!"));
  await expect(page).toHaveURL(/reason=reset/);
  await page.goto(second.path);
  await expect(
    page.getByRole("heading", {
      name: "Reset your account password",
      exact: true,
    }),
  ).toBeVisible();
  expect(
    (
      await page.request.put("/api/guide/session", {
        headers: { Origin: "https://other.example.com" },
        data: { email: guide.email, password: newPassword },
      })
    ).status(),
  ).toBe(403);
});
