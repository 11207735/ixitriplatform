import { openGuide as signInGuide } from "./guide-auth-helpers";
import { test, expect, type APIRequestContext } from "@playwright/test";
import { initialPlatformState } from "../fixtures/platform";

const origin = "http://127.0.0.1:3101";
const headers = { Origin: origin };
async function signIn(request: APIRequestContext) {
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
  await signIn(request);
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

test("new applications reach a separate Admin, lock at three failures and reopen with a fresh code", async ({
  browser,
  request,
}) => {
  const applicant = await browser.newContext({
    baseURL: origin,
    viewport: { width: 390, height: 844 },
  });
  const owner = await browser.newContext({ baseURL: origin });
  try {
    const application = {
      name: "Amine Atlas",
      email: "amine@example.com",
      phone: "+212600123456",
      city: "Fes",
      area: "Ourika",
      language: "EN",
      payoutMethod: "bank_transfer",
      bankAccountName: "Other Name",
      rib: "123456789012345678901234",
    };
    const mismatch = await applicant.request.post("/api/guide/application", {
      headers,
      data: application,
    });
    expect(mismatch.status()).toBe(400);
    expect((await mismatch.json()).error).toContain("must match");
    for (const area of [undefined, "   ", "a".repeat(101)]) {
      const invalidArea = await applicant.request.post(
        "/api/guide/application",
        {
          headers,
          data: { ...application, bankAccountName: application.name, area },
        },
      );
      expect(invalidArea.status()).toBe(400);
      expect((await invalidArea.json()).error).toContain("guiding area");
    }
    expect(
      (
        await applicant.request.post("/api/guide/application", {
          headers,
          data: {
            ...application,
            bankAccountName: application.name,
            rib: "123",
          },
        })
      ).status(),
    ).toBe(400);
    await signIn(owner.request);
    const admin = await owner.newPage();
    await admin.goto("/admin/applications");
    const guide = await applicant.newPage();
    await guide.goto("/guide/register");
    await guide.getByLabel("Full Name", { exact: true }).fill("Amine Atlas");
    await guide
      .getByLabel("Email Address", { exact: true })
      .fill("amine@example.com");
    await guide
      .getByLabel("WhatsApp / Phone Number", { exact: true })
      .fill("+212600123456");
    await guide.getByLabel("City", { exact: true }).fill("Fes");
    await guide.getByLabel("Area Guide", { exact: true }).fill("Ourika");
    await expect(guide.locator("fieldset input")).toHaveCount(2);
    await guide
      .getByLabel("Account Holder Name", { exact: true })
      .fill("Another Person");
    await guide
      .getByLabel("RIB", { exact: true })
      .fill("123456789012345678901234");
    async function submit() {
      await guide
        .getByLabel("Password", { exact: true })
        .fill("sample-password-only");
      await guide
        .getByLabel("Confirm Password", { exact: true })
        .fill("sample-password-only");
      await guide
        .getByRole("button", { name: /registration|Submit application/ })
        .click();
    }
    await submit();
    await expect(
      guide.locator(".gd-auth-page").getByRole("alert"),
    ).toContainText("must match your Full Name");
    await guide
      .getByLabel("Account Holder Name", { exact: true })
      .fill("  AMINE   ATLAS ");
    await submit();
    await expect(
      guide.getByLabel("Verification Code", { exact: true }),
    ).toBeVisible();
    const card = admin
      .locator(".ad-application-card")
      .filter({ hasText: "amine@example.com" });
    await expect(card).toContainText("123456789012345678901234", {
      timeout: 10000,
    });
    await expect(card).toContainText("+212600123456");
    await expect(card).toContainText("Ourika");
    const oldCode = (
      await card.locator(".ad-verification-code > strong").innerText()
    ).trim();
    const whatsapp = new URL(
      (await card
        .getByRole("link", { name: "Send code on WhatsApp" })
        .getAttribute("href"))!,
    );
    expect(whatsapp.pathname).toBe("/212600123456");
    expect(whatsapp.searchParams.get("text")).toContain(oldCode);
    const pending = await (
      await applicant.request.get("/api/guide/application")
    ).json();
    expect(JSON.stringify(pending)).not.toContain(oldCode);
    expect(pending.guide.verificationCode).toBeUndefined();
    expect((await applicant.request.get("/api/guide/workspace")).status()).toBe(
      401,
    );
    for (let count = 1; count <= 3; count++) {
      await guide
        .getByLabel("Verification Code", { exact: true })
        .fill("000000");
      await guide
        .getByRole("button", { name: "Verify & activate account" })
        .click();
      await expect
        .poll(
          async () =>
            (
              await (
                await applicant.request.get("/api/guide/application")
              ).json()
            ).guide.verificationAttempts,
        )
        .toBe(count);
    }
    await expect(guide.locator(".gd-auth-page").getByRole("alert")).toHaveText(
      "Hi Amine Atlas, your account verification has stopped. Call support.",
    );
    await expect(
      guide.getByLabel("Verification Code", { exact: true }),
    ).toHaveCount(0);
    const support = new URL(
      (await guide
        .getByRole("link", { name: "Call Support" })
        .getAttribute("href"))!,
    );
    expect(support.pathname).toBe("/212720192937");
    expect(support.searchParams.get("text")).toContain("Amine Atlas");
    expect(
      (
        await applicant.request.patch("/api/guide/application", {
          headers,
          data: { code: oldCode },
        })
      ).status(),
    ).toBe(423);
    await guide.reload();
    await expect(
      guide.getByRole("link", { name: "Call Support" }),
    ).toBeVisible();
    await expect(card).toContainText("Verification stopped", {
      timeout: 10000,
    });
    await card
      .getByRole("button", { name: "Try again · new verification code" })
      .click();
    await expect(admin.locator("[data-sync-status=saved]")).toBeVisible();
    const newCode = (
      await card.locator(".ad-verification-code > strong").innerText()
    ).trim();
    expect(newCode).not.toBe(oldCode);
    await expect(
      guide.getByLabel("Verification Code", { exact: true }),
    ).toBeVisible({ timeout: 10000 });
    await expect(guide.locator(".gd-auth-page").getByRole("alert")).toHaveCount(
      0,
    );
    expect(
      (
        await applicant.request.patch("/api/guide/application", {
          headers,
          data: { code: oldCode },
        })
      ).status(),
    ).toBe(400);
    await guide.getByLabel("Verification Code", { exact: true }).fill(newCode);
    await guide
      .getByRole("button", { name: "Verify & activate account" })
      .click();
    await expect(guide).toHaveURL(`${origin}/guide`);
    await expect(
      guide.getByRole("button", { name: "Weekly", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    expect((await applicant.request.get("/api/guide/workspace")).status()).toBe(
      200,
    );
    const state = await (await request.get("/api/admin/platform")).json();
    expect(
      state.state.guides.find(
        (item: { email: string }) => item.email === "amine@example.com",
      ).status,
    ).toBe("approved");
    expect(
      (
        await applicant.request.delete("/api/guide/session", { headers })
      ).status(),
    ).toBe(200);
    expect(
      (await applicant.request.get("/api/guide/application")).status(),
    ).toBe(401);
    expect((await applicant.request.get("/api/guide/workspace")).status()).toBe(
      401,
    );
  } finally {
    await applicant.close();
    await owner.close();
  }
});

test("message pins, Admin-only deletion and 30-day expiry preserve financial records", async ({
  browser,
  request,
  page,
}) => {
  let snapshot = await (await request.get("/api/admin/platform")).json();
  const old = new Date(Date.now() - 31 * 86400000).toISOString();
  const now = new Date().toISOString();
  snapshot.state.messages = [
    {
      id: "expired",
      title: "Expired pinned notice",
      body: "Old",
      pinned: true,
      recipients: "all",
      date: old,
    },
    {
      id: "pinned",
      title: "Pinned support tip",
      body: "Keep sharing",
      pinned: true,
      recipients: "all",
      date: new Date(Date.now() - 60000).toISOString(),
    },
    {
      id: "recent",
      title: "Recent support tip",
      body: "Hello",
      recipients: "all",
      date: now,
    },
  ];
  snapshot.state.transfers.forEach((transfer: { updatedAt: string }) => {
    transfer.updatedAt = now;
  });
  snapshot.state.transfers[0].updatedAt = old;
  snapshot.state.messages.push({
    id: "transfer-notice",
    title: "Bank transfer update",
    body: "Transfer reference DEMO-TRANSFER-002.",
    kind: "transfer",
    recipients: ["IX-G001"],
    date: now,
  });
  const financialRecords = {
    guides: snapshot.state.guides,
    transfers: snapshot.state.transfers,
    sales: snapshot.state.saleConfirmations,
  };
  expect(
    (
      await request.put("/api/admin/platform", { headers, data: snapshot })
    ).status(),
  ).toBe(200);
  const first = await browser.newContext({ baseURL: origin });
  const second = await browser.newContext({ baseURL: origin });
  try {
    async function openGuide(context: typeof first, id: string) {
      const page = await context.newPage();
      await signInGuide(page, request, id);
      await page.goto("/guide/messages");
      return page;
    }
    const guide = await openGuide(first, "IX-G001");
    const other = await openGuide(second, "IX-G002");
    await expect(guide.locator(".gd-inbox-card").first()).toContainText(
      "Pinned support tip",
    );
    await expect(
      guide
        .locator(".gd-inbox-card")
        .filter({ hasText: "Expired pinned notice" }),
    ).toHaveCount(0);
    await signIn(page.request);
    await page.goto("/admin/messages");
    const sent = page
      .locator(".ix-message")
      .filter({ hasText: "Recent support tip" });
    await sent
      .getByRole("button", { name: "Pin message", exact: true })
      .click();
    await expect(page.locator("[data-sync-status=saved]")).toBeVisible();
    await other.evaluate(() =>
      window.dispatchEvent(new Event("ixitri-guide-refresh")),
    );
    await expect(other.locator(".gd-inbox-card").first()).toContainText(
      "Recent support tip",
      { timeout: 10000 },
    );
    await sent
      .getByRole("button", { name: "Unpin message", exact: true })
      .click();
    await expect(page.locator("[data-sync-status=saved]")).toBeVisible();
    await other.evaluate(() =>
      window.dispatchEvent(new Event("ixitri-guide-refresh")),
    );
    await expect(other.locator(".gd-inbox-card").first()).toContainText(
      "Pinned support tip",
      { timeout: 10000 },
    );
    await guide.goto("/guide");
    await expect(
      guide.getByRole("button", { name: /Delete message/ }),
    ).toHaveCount(0);
    await guide.goto("/guide/messages");
    await expect(
      guide.getByRole("button", { name: /Delete message/ }),
    ).toHaveCount(0);
    const forbidden = await first.request.delete("/api/guide/messages", {
      headers,
      data: { id: "message-pinned" },
    });
    expect(forbidden.status()).toBe(403);
    await page
      .getByRole("button", {
        name: "Delete message: Pinned support tip",
        exact: true,
      })
      .click();
    await expect(page.locator("[data-sync-status=saved]")).toBeVisible();
    await guide.evaluate(() =>
      window.dispatchEvent(new Event("ixitri-guide-refresh")),
    );
    await other.evaluate(() =>
      window.dispatchEvent(new Event("ixitri-guide-refresh")),
    );
    await expect(
      guide.locator(".gd-inbox-card").filter({ hasText: "Pinned support tip" }),
    ).toHaveCount(0);
    await expect(
      other.locator(".gd-inbox-card").filter({ hasText: "Pinned support tip" }),
    ).toHaveCount(0);
    await expect(
      page.locator(".ix-message").filter({ hasText: "Pinned support tip" }),
    ).toHaveCount(0);
    await page
      .getByRole("button", {
        name: "Delete message: Bank transfer update",
        exact: true,
      })
      .click();
    await expect(page.locator("[data-sync-status=saved]")).toBeVisible();
    await guide.reload();
    await expect(
      guide.locator(".gd-inbox-card").filter({ hasText: "Pinned support tip" }),
    ).toHaveCount(0);
    await expect(
      guide.locator(".gd-inbox-card").filter({ hasText: "DEMO-TRANSFER-002" }),
    ).toHaveCount(0);
    snapshot = await (await request.get("/api/admin/platform")).json();
    expect(
      snapshot.state.messages.map((item: { id: string }) => item.id),
    ).toEqual(["recent"]);
    expect({
      guides: snapshot.state.guides,
      transfers: snapshot.state.transfers,
      sales: snapshot.state.saleConfirmations,
    }).toEqual(financialRecords);
    // Even pinned messages disappear from both accounts when their retention ends.
    snapshot.state.messages.forEach((item: { date: string }) => {
      item.date = old;
    });
    expect(
      (
        await request.put("/api/admin/platform", { headers, data: snapshot })
      ).status(),
    ).toBe(200);
    await other.evaluate(() =>
      window.dispatchEvent(new Event("ixitri-guide-refresh")),
    );
    await expect(other.locator(".gd-inbox-card")).toHaveCount(0, {
      timeout: 10000,
    });
    expect(
      (await (await request.get("/api/admin/platform")).json()).state.messages,
    ).toEqual([]);
    expect(
      (await (await first.request.get("/api/guide/workspace")).json()).state
        .transfers,
    ).toHaveLength(3);
  } finally {
    await first.close();
    await second.close();
  }
});
