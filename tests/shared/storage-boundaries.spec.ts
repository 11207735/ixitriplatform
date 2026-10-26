import { test, expect } from "@playwright/test";
import { initialPlatformState } from "../../src/features/platform/initial-state";
const headers = { Origin: "http://127.0.0.1:3101" };
test.beforeEach(async ({ request }) => {
  expect(
    (
      await request.post("/api/admin/session", {
        headers,
        data: { password: "ixitri-test-admin-password-only" },
      })
    ).status(),
  ).toBe(200);
  const snapshot = await (await request.get("/api/admin/platform")).json();
  expect(
    (
      await request.put("/api/admin/platform", {
        headers,
        data: { revision: snapshot.revision, state: initialPlatformState },
      })
    ).status(),
  ).toBe(200);
});

test("public referral snapshots protect account and bank data and retain conditional requests", async ({
  browser,
}) => {
  const publicBrowser = await browser.newContext({ baseURL: headers.Origin });
  try {
    const response = await publicBrowser.request.get(
      "/api/storefront/GUIDE_ABDE",
    );
    expect(response.status()).toBe(200);
    const snapshot = await response.json();
    expect(snapshot.guide.referralCode).toBe("GUIDE_ABDE");
    for (const field of [
      "email",
      "rib",
      "bankAccountName",
      "verificationCode",
      "password_hash",
      "pending",
      "available",
    ])
      expect(snapshot.guide).not.toHaveProperty(field);
    for (const field of [
      "guides",
      "transfers",
      "saleConfirmations",
      "audit",
      "guide_credentials",
    ])
      expect(snapshot).not.toHaveProperty(field);
    expect(
      (
        await publicBrowser.request.get("/api/storefront/GUIDE_ABDE", {
          headers: { "If-None-Match": response.headers().etag },
        })
      ).status(),
    ).toBe(304);
    expect(
      (await publicBrowser.request.get("/api/admin/platform")).status(),
    ).toBe(401);
    expect(
      (await publicBrowser.request.get("/api/guide/workspace")).status(),
    ).toBe(401);
  } finally {
    await publicBrowser.close();
  }
});

test("referral redirects reject arbitrary destinations and never credit commissions or payouts", async ({
  request,
}) => {
  const before = await (await request.get("/api/admin/platform")).json();
  const product = before.state.products.find(
    (item: { id: string; status: string }) => item.status === "active",
  );
  const path = `/out/${product.id}?ref=GUIDE_ABDE`;
  for (const [url, status] of [
    [path, 503],
    [path + "&url=https://evil.example", 400],
    [path + "&ref=GUIDE_SALMA", 400],
    [`/out/${product.id}?ref=GUIDE_UNKNOWN`, 404],
  ] as const) {
    const result = await request.get(url, { maxRedirects: 0 });
    expect(result.status()).toBe(status);
    expect(result.headers()["x-ixitri-tracking"]).toBe("unavailable");
    expect(result.headers().location).toBeUndefined();
  }
  const after = await (await request.get("/api/admin/platform")).json();
  expect(after.state.guides).toEqual(before.state.guides);
  expect(after.state.transfers).toEqual(before.state.transfers);
  expect(after.state.saleConfirmations).toEqual(before.state.saleConfirmations);
});

test("admin sync cannot reassign existing referral ownership", async ({
  request,
}) => {
  const snapshot = await (await request.get("/api/admin/platform")).json();
  snapshot.state.guides[0].code = "GUIDE_REASSIGNED";
  const response = await request.put("/api/admin/platform", {
    headers,
    data: snapshot,
  });
  expect(response.status()).toBe(400);
  expect((await response.json()).error).toContain("cannot be reassigned");
});
