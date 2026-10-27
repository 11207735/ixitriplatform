import { test, expect, type APIRequestContext } from "@playwright/test";
import { createHmac, randomUUID } from "node:crypto";
import { initialPlatformState } from "../fixtures/platform";

const origin = "http://127.0.0.1:3101";
const headers = { Origin: origin };
const password = "guide-account-test-password";
const secret = "ixitri-test-session-secret-01234567890123456789";
function token(payload: object) {
  const value = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${value}.${createHmac("sha256", secret).update(`guide:${value}`).digest("hex")}`;
}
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
test.beforeEach(async ({ request }) => {
  await adminLogin(request);
  const snapshot = await (await request.get("/api/admin/platform")).json();
  expect(
    (
      await request.put("/api/admin/platform", {
        headers,
        data: {
          revision: snapshot.revision,
          state: structuredClone(initialPlatformState),
        },
      })
    ).status(),
  ).toBe(200);
});

test("existing guides set a password once, sign in anytime, and must reauthenticate after 24 hours", async ({
  page,
  context,
  request,
}) => {
  const snapshot = await (await request.get("/api/admin/platform")).json();
  const guide = {
    ...snapshot.state.guides[0],
    id: randomUUID(),
    email: `existing-${randomUUID()}@example.com`,
    code: `GUIDE_${randomUUID().slice(0, 8).toUpperCase()}`,
  };
  snapshot.state.guides.push(guide);
  expect(
    (
      await request.put("/api/admin/platform", { headers, data: snapshot })
    ).status(),
  ).toBe(200);
  await page.goto("/guide");
  await expect(page).toHaveURL(/\/guide\/login/);
  await expect(page.getByLabel("Email Address", { exact: true })).toBeVisible();
  expect(
    (
      await page.request.put("/api/guide/session", {
        headers,
        data: { email: guide.email, password },
      })
    ).status(),
  ).toBe(403);
  const access = await (
    await request.post(`/api/admin/guides/${guide.id}/access`, { headers })
  ).json();
  await page.goto(access.path);
  await expect(
    page.getByRole("heading", { name: "Set your account password" }),
  ).toBeVisible();
  await expect(page.getByLabel("Email Address", { exact: true })).toHaveValue(
    guide.email,
  );
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Set password & sign in" }).click();
  await expect(page).toHaveURL(`${origin}/guide`);
  expect((await page.request.get("/api/guide/workspace")).status()).toBe(200);
  const session = (await context.cookies()).find(
    (cookie) => cookie.name === "ixitri-guide-session",
  )!;
  expect(session.httpOnly).toBe(true);
  expect(session.sameSite).toBe("Lax");
  expect(session.expires - Date.now() / 1000).toBeGreaterThan(86380);
  expect(session.expires - Date.now() / 1000).toBeLessThanOrEqual(86400);
  const payload = JSON.parse(
    Buffer.from(session.value.split(".")[0], "base64url").toString(),
  );
  expect(payload.expires - payload.issuedAt).toBe(86400000);
  // Login remains available even with a valid session, including after reload.
  await page.goto("/guide/login");
  await page.reload();
  await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
  await expect(
    page.getByLabel("Confirm Password", { exact: true }),
  ).toHaveCount(0);
  await page.request.get("/api/guide/workspace");
  expect(
    (await context.cookies()).find((cookie) => cookie.name === session.name)!
      .value,
  ).toBe(session.value);
  await page.goto("/guide");
  // Keep the cookie present so the server must enforce the deadline itself.
  const expired = {
    ...payload,
    issuedAt: Date.now() - 86401000,
    expires: Date.now() - 1000,
  };
  await context.addCookies([
    { ...session, value: token(expired), expires: Date.now() / 1000 + 3600 },
  ]);
  expect((await page.request.get("/api/guide/workspace")).status()).toBe(401);
  await page.evaluate(() =>
    window.dispatchEvent(new Event("ixitri-guide-refresh")),
  );
  await expect(page).toHaveURL(/\/guide\/login\?reason=session/, {
    timeout: 10000,
  });
  await expect(page.getByRole("status")).toContainText("password to continue");
  // An old 30-day session with no issuance time must also be rejected.
  await context.addCookies([
    {
      ...session,
      value: token({
        guideId: guide.id,
        purpose: "session",
        expires: Date.now() + 30 * 86400000,
        nonce: "legacy",
      }),
      expires: Date.now() / 1000 + 3600,
    },
  ]);
  expect((await page.request.get("/api/guide/workspace")).status()).toBe(401);
  // Neither access links nor old application cookies can bypass the password.
  await page.goto(access.path);
  await expect(page).toHaveURL(`${origin}/guide/login`);
  await expect(
    page.getByLabel("Confirm Password", { exact: true }),
  ).toHaveCount(0);
  expect((await page.request.get("/api/guide/workspace")).status()).toBe(401);
  await context.addCookies([
    {
      name: "ixitri-guide-application",
      value: token({
        guideId: guide.id,
        purpose: "application",
        expires: Date.now() + 86400000,
      }),
      url: origin,
    },
  ]);
  expect(
    (
      await page.request.patch("/api/guide/application", {
        headers,
        data: { code: "" },
      })
    ).status(),
  ).toBe(403);
  await page
    .getByLabel("Email Address", { exact: true })
    .fill(`  ${guide.email.toUpperCase()}  `);
  await page
    .getByLabel("Password", { exact: true })
    .fill("wrong-account-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.locator(".gd-auth-page").getByRole("alert")).toContainText(
    "Email or password is incorrect",
  );
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(`${origin}/guide`);
  expect((await page.request.get("/api/guide/workspace")).status()).toBe(200);
  expect(
    (
      await page.request.put("/api/guide/session", {
        headers,
        data: { email: guide.email, password: "different-password-only" },
      })
    ).status(),
  ).toBe(403);
  const publicShop = await (
    await page.request.get(`/api/storefront/${guide.code}`)
  ).text();
  const adminState = await (await request.get("/api/admin/platform")).text();
  for (const value of [publicShop, adminState]) {
    expect(value).not.toContain(password);
    expect(value).not.toContain("scrypt-v1:");
    expect(value).not.toContain("password_hash");
  }
  await page.request.delete("/api/guide/session", { headers });
  expect((await page.request.get("/api/guide/workspace")).status()).toBe(401);
  await page.goto("/guide/login");
  await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
});

test("registration checks existing accounts, saves credentials privately and resumes pending applications", async ({
  browser,
  request,
}) => {
  const applicant = await browser.newContext({ baseURL: origin });
  const other = await browser.newContext({ baseURL: origin });
  try {
    const application = {
      name: "Test Guide",
      email: `new-${randomUUID()}@example.com`,
      phone: "+212600123456",
      city: "Fes",
      area: "Ourika",
      language: "EN",
      payoutMethod: "bank_transfer",
      bankAccountName: "Test Guide",
      rib: "123456789012345678901234",
      password,
    };
    expect(
      (
        await applicant.request.post("/api/guide/application", {
          headers,
          data: { ...application, password: undefined },
        })
      ).status(),
    ).toBe(400);
    const created = await applicant.request.post("/api/guide/application", {
      headers,
      data: application,
    });
    expect(created.status()).toBe(201);
    const id = (await created.json()).guide.id;
    const duplicate = await other.request.post("/api/guide/application", {
      headers,
      data: { ...application, email: application.email.toUpperCase() },
    });
    expect(duplicate.status()).toBe(400);
    expect((await duplicate.json()).error).toContain("already have an account");
    expect(
      (
        await other.request.post("/api/guide/session", {
          headers,
          data: { email: application.email, password: "incorrect-password" },
        })
      ).status(),
    ).toBe(401);
    const pending = await other.request.post("/api/guide/session", {
      headers,
      data: { email: application.email, password },
    });
    expect(pending.status()).toBe(200);
    expect((await pending.json()).pending).toBe(true);
    expect((await other.request.get("/api/guide/application")).status()).toBe(
      200,
    );
    expect((await other.request.get("/api/guide/workspace")).status()).toBe(
      401,
    );
    const snapshot = await (await request.get("/api/admin/platform")).json();
    const guide = snapshot.state.guides.find(
      (item: { id: string }) => item.id === id,
    );
    expect(guide.lifetime.currency).toBe("USD");
    expect(guide.password).toBeUndefined();
    const verified = await applicant.request.patch("/api/guide/application", {
      headers,
      data: { code: guide.verificationCode },
    });
    expect(verified.status()).toBe(200);
    expect(
      (await applicant.request.get("/api/guide/application")).status(),
    ).toBe(401);
    expect(
      (
        await other.request.patch("/api/guide/application", {
          headers,
          data: { code: guide.verificationCode },
        })
      ).status(),
    ).toBe(403);
    expect(
      (
        await other.request.post("/api/guide/session", {
          headers,
          data: { email: application.email, password },
        })
      ).status(),
    ).toBe(200);
    expect((await other.request.get("/api/guide/workspace")).status()).toBe(
      200,
    );
  } finally {
    await applicant.close();
    await other.close();
  }
});

test("password sign-in rejects cross-origin requests and throttles repeated failures", async ({
  page,
}) => {
  const data = { email: `unknown-${randomUUID()}@example.com`, password };
  expect(
    (await page.request.post("/api/guide/session", { data })).status(),
  ).toBe(403);
  expect(
    (
      await page.request.post("/api/guide/session", {
        headers: { Origin: "https://other.example.com" },
        data,
      })
    ).status(),
  ).toBe(403);
  for (let index = 0; index < 10; index++)
    expect(
      (
        await page.request.post("/api/guide/session", { headers, data })
      ).status(),
    ).toBe(401);
  const limited = await page.request.post("/api/guide/session", {
    headers,
    data,
  });
  expect(limited.status()).toBe(429);
  expect(limited.headers()["retry-after"]).toBe("900");
});
