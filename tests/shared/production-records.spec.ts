import { test, expect, type APIRequestContext } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { initialPlatformState } from "../../src/features/platform/initial-state";
import { initialPlatformState as samples } from "../fixtures/platform";
import { reviewedPurchaseEvidence } from "../fixtures/purchase-evidence";
import { openGuide } from "./guide-auth-helpers";

const headers = { Origin: "http://127.0.0.1:3101" };
async function login(request: APIRequestContext) {
  expect(
    (
      await request.post("/api/admin/session", {
        headers,
        data: { password: "ixitri-test-admin-password-only" },
      })
    ).status(),
  ).toBe(200);
}
async function snapshot(request: APIRequestContext) {
  const response = await request.get("/api/admin/platform");
  expect(response.status()).toBe(200);
  return response.json();
}
test.beforeEach(async ({ request }) => {
  await login(request);
  const current = await snapshot(request);
  const state = structuredClone(initialPlatformState);
  state.products = [
    {
      ...structuredClone(samples.products[0]),
      id: "IX-P001",
      title: "Marrakech Scrapbook",
      slug: "marrakech-scrapbook",
      publicCollection: true,
      localOnly: true,
    },
  ];
  state.guides = [
    {
      ...structuredClone(samples.guides[0]),
      name: "Registered guide",
      sales: 0,
      visits: 0,
      clicks: 0,
      lifetime: { amountMinor: 0, currency: "USD" },
      pending: { amountMinor: 0, currency: "USD" },
      available: { amountMinor: 0, currency: "USD" },
    },
  ];
  expect(
    (
      await request.put("/api/admin/platform", {
        headers,
        data: { revision: current.revision, state },
      })
    ).status(),
  ).toBe(200);
});

test("production pages load only saved records and clearly distinguish unavailable traffic tracking", async ({
  page,
  request,
}) => {
  await login(page.request);
  // Old browser fixtures must not seed a revision-one or populated server.
  await page.addInitScript(
    (legacy) =>
      localStorage.setItem("ixitri-platform-demo-v1", JSON.stringify(legacy)),
    samples,
  );
  const before = await snapshot(request);
  await page.goto("/admin");
  await expect(page.getByTestId("admin-confirmed-sales")).toHaveText("0");
  await expect(
    page.getByText("No tracking data available", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "No sales recorded", exact: true }),
  ).toBeVisible();
  await expect(page.locator("body")).not.toContainText(
    /16,093|6,122|DEMO-80124|Demo workspace|\$724/,
  );
  await page.goto("/admin/etsy-orders");
  await expect(
    page.getByText("No Etsy orders recorded yet", { exact: true }),
  ).toBeVisible();
  await page.goto("/admin/products");
  await expect(
    page.getByText("Marrakech Scrapbook", { exact: true }),
  ).toBeVisible();
  const after = await snapshot(request);
  expect(after).toEqual(before);
  await page.goto("/products");
  await expect(
    page.getByText("Marrakech Scrapbook", { exact: true }).first(),
  ).toBeVisible();
});

const order = {
  shopId: "123456",
  id: "8712345",
  lineId: "9812345",
  productId: "IX-P001",
  code: samples.guides[0].code,
  amount: { amountMinor: 2000, currency: "USD" },
  date: "2026-10-01",
  evidence: "TEST ONLY: seller receipt in protected evidence storage",
};

test("order reviews persist, require authenticated evidence review, and never credit wallets", async ({
  page,
  request,
  browser,
}) => {
  const baseline = (await snapshot(request)).state;
  const stranger = await browser.newContext();
  try {
    expect(
      (
        await stranger.request.post("http://127.0.0.1:3101/api/admin/orders", {
          headers,
          data: order,
        })
      ).status(),
    ).toBe(401);
  } finally {
    await stranger.close();
  }
  expect(
    (await request.post("/api/admin/orders", { data: order })).status(),
  ).toBe(403);
  for (const data of [
    { ...order, evidence: "" },
    { ...order, date: "2026-02-30" },
    { ...order, date: "2999-01-01" },
    { ...order, amount: { amountMinor: -1, currency: "USD" } },
  ])
    expect(
      (await request.post("/api/admin/orders", { headers, data })).status(),
    ).toBe(400);
  expect(
    (
      await request.post("/api/admin/orders", {
        headers,
        data: { ...order, status: "verified", reviewedBy: "admin" },
      })
    ).status(),
  ).toBe(200);
  let saved = (await snapshot(request)).state;
  expect(saved.orderReviews[0].status).toBe("awaiting_evidence");
  expect(
    (
      await request.post("/api/admin/orders", { headers, data: order })
    ).status(),
  ).toBe(400);
  const decision = {
    shopId: order.shopId,
    id: order.id,
    expectedUpdatedAt: saved.orderReviews[0].updatedAt,
    status: "verified",
    reason: "TEST ONLY: seller receipt and promo attribution reviewed",
  };
  expect(
    (
      await request.patch("/api/admin/orders", { headers, data: decision })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.patch("/api/admin/orders", {
        headers,
        data: { ...decision, purchaseEvidenceReviewed: true },
      })
    ).status(),
  ).toBe(200);
  expect(
    (
      await request.patch("/api/admin/orders", {
        headers,
        data: { ...decision, purchaseEvidenceReviewed: true },
      })
    ).status(),
  ).toBe(400);
  saved = (await snapshot(request)).state;
  expect(saved.orderReviews[0]).toMatchObject({
    status: "verified",
    reviewedBy: "admin",
    evidence: order.evidence,
  });
  expect(saved.guides).toEqual(baseline.guides);
  expect(saved.saleConfirmations).toEqual([]);
  expect(saved.products).toEqual(baseline.products);
  await login(page.request);
  await page.goto("/admin/etsy-orders");
  await expect(page.getByRole("table")).toContainText(order.id);
  await page.reload();
  await expect(page.getByRole("table")).toContainText("verified");
});

test("a promo code or outbound Etsy attempt cannot create commissions without reviewed purchase evidence", async ({
  page,
  request,
}) => {
  const before = (await snapshot(request)).state;
  const input = {
    id: randomUUID(),
    promoCode: before.guides[0].code,
    productId: "IX-P001",
    quantity: 3,
    unitAmountMinor: 1,
    reference: "AUTHENTIC-ORDER-REFERENCE",
  };
  for (const data of [
    input,
    { ...input, evidenceReference: reviewedPurchaseEvidence.evidenceReference },
    { ...input, purchaseEvidenceReviewed: true },
    { ...input, evidenceReference: "short", purchaseEvidenceReviewed: true },
  ]) {
    expect(
      (await request.post("/api/admin/sales", { headers, data })).status(),
    ).toBe(400);
  }
  expect((await snapshot(request)).state).toEqual(before);
  await request.get(`/out/IX-P001?ref=${before.guides[0].code}`);
  expect((await snapshot(request)).state).toEqual(before);
  expect(
    (
      await request.post("/api/admin/sales", {
        headers,
        data: { ...input, ...reviewedPurchaseEvidence },
      })
    ).status(),
  ).toBe(200);
  const saved = (await snapshot(request)).state;
  expect(saved.saleConfirmations[0]).toMatchObject({
    quantity: 3,
    totalAmountMinor: before.products[0].commission.amountMinor * 3,
    purchaseEvidence: {
      reviewedBy: "admin",
      reference: reviewedPurchaseEvidence.evidenceReference,
    },
  });
  expect(saved.products).toEqual(before.products);
  await login(page.request);
  await page.goto("/admin");
  await expect(page.getByTestId("admin-confirmed-sales")).toHaveText("3");
  await expect(page.getByTestId("admin-confirmed-earnings")).toHaveText(
    `$${((before.products[0].commission.amountMinor * 3) / 100).toFixed(2)}`,
  );
  await openGuide(page, request, before.guides[0].id);
  const workspace = await page.request.get("/api/guide/workspace");
  expect(workspace.status()).toBe(200);
  const guideSnapshot = await workspace.json();
  expect(guideSnapshot.state.saleConfirmations[0]).not.toHaveProperty(
    "purchaseEvidence",
  );
  expect(guideSnapshot.state).not.toHaveProperty("orderReviews");
});

test("the order review form saves a review across reloads without confirming a sale", async ({
  page,
  request,
}) => {
  await login(page.request);
  await page.goto("/admin/etsy-orders");
  await page
    .getByRole("button", { name: "Record Etsy order", exact: true })
    .click();
  const form = page.getByRole("dialog", {
    name: "Record Etsy order for review",
  });
  await form.getByLabel("Etsy shop ID", { exact: true }).fill(order.shopId);
  await form.getByLabel("Etsy order ID", { exact: true }).fill(order.id);
  await form
    .getByLabel("Etsy order line item ID", { exact: true })
    .fill(order.lineId);
  await form.getByLabel("Applied promo code", { exact: true }).fill(order.code);
  await form.getByLabel("Order total", { exact: true }).fill("20.00");
  await form.getByLabel("Order date", { exact: true }).fill(order.date);
  await form
    .getByLabel("Purchase evidence reference", { exact: true })
    .fill(order.evidence);
  await form
    .getByRole("button", { name: "Save order review", exact: true })
    .click();
  await expect(form).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("table")).toContainText(order.id);
  await page
    .getByRole("button", { name: "Review evidence", exact: true })
    .click();
  const review = page.getByRole("dialog", {
    name: `Review Etsy order ${order.id}`,
  });
  await review
    .getByLabel("Review status", { exact: true })
    .selectOption("verified");
  await review
    .getByLabel("Review decision", { exact: true })
    .fill("TEST ONLY: receipt and referral inspected");
  await review
    .getByRole("button", { name: "Save review", exact: true })
    .click();
  await expect(review.getByRole("alert")).toContainText(
    "Review authentic purchase evidence",
  );
  await review
    .getByLabel("I reviewed authentic purchase evidence for this Etsy order.", {
      exact: true,
    })
    .check();
  await review
    .getByRole("button", { name: "Save review", exact: true })
    .click();
  await expect(review).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("table")).toContainText("verified");
  const saved = (await snapshot(request)).state;
  expect(saved.saleConfirmations).toEqual([]);
  expect(saved.guides[0].pending.amountMinor).toBe(0);
});
