import { reviewedPurchaseEvidence } from "../fixtures/purchase-evidence";
import { openGuide } from "./guide-auth-helpers";
import {
  test,
  expect,
  type Page,
  type APIRequestContext,
} from "@playwright/test";
import { initialPlatformState } from "../fixtures/platform";
import { randomUUID } from "node:crypto";
import {
  confirmGuideSale,
  editGuideSale,
  deleteGuideSale,
} from "../../src/features/platform/sale-confirmations";
const origin = "http://127.0.0.1:3101";
const headers = { Origin: origin };
async function confirmationTotals(page: Page, sales: string, amount: string) {
  const overview = await page.context().newPage();
  try {
    await overview.goto("/admin");
    await expect(overview.getByTestId("admin-confirmed-sales")).toHaveText(
      sales,
    );
    await expect(overview.getByTestId("admin-confirmed-earnings")).toHaveText(
      amount,
    );
  } finally {
    await overview.close();
  }
}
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
test.beforeEach(async ({ request }) => {
  await login(request);
  const snapshot = await (await request.get("/api/admin/platform")).json();
  const saved = await request.put("/api/admin/platform", {
    headers,
    data: {
      revision: snapshot.revision,
      state: structuredClone(initialPlatformState),
    },
  });
  expect(saved.status(), await saved.text()).toBe(200);
});

test("USD confirmations preserve other wallet currencies", () => {
  const state = structuredClone(initialPlatformState);
  const guide = state.guides[0];
  state.transfers = [];
  guide.lifetime = { ...guide.lifetime, currency: "MAD" };
  guide.pending = { ...guide.pending, currency: "MAD" };
  guide.available = { ...guide.available, currency: "MAD" };
  const next = confirmGuideSale(state, {
    id: randomUUID(),
    promoCode: guide.code,
    ...reviewedPurchaseEvidence,
    quantity: 2,
    unitAmountMinor: 500,
  });
  expect(next.guides[0].sales).toBe(guide.sales + 2);
  expect(next.guides[0].lifetime).toEqual(guide.lifetime);
  expect(next.guides[0].pending).toEqual(guide.pending);
  expect(next.guides[0].available).toEqual(guide.available);
  expect(next.saleConfirmations![0]).toMatchObject({
    currency: "USD",
    totalAmountMinor: 1000,
  });
});

test("promo-code confirmation updates only its guide across devices, with $5 per sale", async ({
  page,
  browser,
  request,
}) => {
  const first = await browser.newContext({
    baseURL: origin,
    viewport: { width: 390, height: 844 },
  });
  const second = await browser.newContext({ baseURL: origin });
  try {
    const abde = await first.newPage();
    await openGuide(abde, request, "IX-G001");
    await expect(abde).toHaveURL(`${origin}/guide`);
    await abde.getByRole("button", { name: "All", exact: true }).click();
    await expect(abde.getByTestId("guide-total-earnings")).toHaveText(
      "$168.00",
    );
    const salma = await second.newPage();
    await openGuide(salma, request, "IX-G002");
    await login(page.request);
    await page.goto("/admin/confirm-sales");
    await page.getByLabel("Search by guide promo code").fill("guide_a");
    await expect(
      page.getByRole("button", { name: "Confirm sell", exact: true }),
    ).toBeDisabled();
    await page
      .getByRole("group", { name: "Matching guides" })
      .getByRole("button", { name: /GUIDE_ABDE/ })
      .click();
    await expect(page.getByTestId("sale-guide-match")).toContainText(
      "Abdelilah",
    );
    await page
      .getByRole("button", { name: "Copy guide dashboard link", exact: true })
      .click();
    await expect(
      page.getByLabel("Private guide dashboard link", { exact: true }),
    ).toHaveValue(/\/guide\/access\?token=/);
    await expect(
      page.getByLabel("Commission per sale (USD)", { exact: true }),
    ).toHaveValue("5.00");
    await page.getByLabel("Number of sales", { exact: true }).selectOption("3");
    await expect(page.locator(".ad-sale-summary")).toContainText("$15.00");
    await page
      .getByLabel("Order reference (optional)", { exact: true })
      .fill("ORDER-TEST-THREE");
    await page
      .getByLabel("Sale note (optional)", { exact: true })
      .fill("Customer used your promo code for three products.");
    await page
      .getByLabel("Purchase evidence reference", { exact: true })
      .fill(reviewedPurchaseEvidence.evidenceReference);
    await page
      .getByLabel(
        "I reviewed authentic purchase evidence and authorize this commission.",
        { exact: true },
      )
      .check();
    await page
      .getByRole("button", { name: "Confirm sell", exact: true })
      .click();
    await confirmationTotals(page, "3", "$15.00");
    await abde.evaluate(() =>
      window.dispatchEvent(new Event("ixitri-guide-refresh")),
    );
    await expect(
      abde.getByRole("region", { name: "Sale confirmations" }),
    ).toContainText("Confirmation sells", { timeout: 10000 });
    await expect(abde.getByTestId("guide-total-earnings")).toHaveText(
      "$183.00",
    );
    await abde.getByRole("button", { name: "Daily", exact: true }).click();
    await expect(abde.getByTestId("guide-total-earnings")).toHaveText("$15.00");
    await abde.getByRole("button", { name: "All", exact: true }).click();
    const details = abde.getByRole("region", { name: "Sale confirmations" });
    await expect(details).toContainText("GUIDE_ABDE");
    await expect(details).toContainText("$15.00 USD");
    await expect(details).toContainText("ORDER-TEST-THREE");
    expect(
      await details
        .locator("dd")
        .filter({ hasText: "$15.00 USD" })
        .evaluate((element) => element.getBoundingClientRect().height),
    ).toBeLessThanOrEqual(48);
    await expect(
      abde
        .getByRole("link", { name: "View transfer history", exact: true })
        .first(),
    ).toBeVisible();
    await abde.screenshot({
      path: "docs/previews/guide-sale-confirmation-390.png",
      fullPage: true,
    });
    await salma.goto("/guide/messages");
    await expect(
      salma.getByRole("heading", { name: "Confirmation sells", exact: true }),
    ).toHaveCount(0);
    const privateState = await (
      await second.request.get("/api/guide/workspace?guideId=IX-G001")
    ).json();
    expect(
      privateState.state.guides.map((guide: { id: string }) => guide.id),
    ).toEqual(["IX-G002"]);
    expect(privateState.state.saleConfirmations).toEqual([]);
    await abde.goto("/guide/messages");
    const message = abde.locator(".gd-inbox-card").filter({
      has: abde.getByRole("heading", {
        name: "Confirmation sells",
        exact: true,
      }),
    });
    await expect(message).toContainText("3 sales confirmed by Admin");
    await expect(message.getByText("$5.00 USD", { exact: true })).toBeVisible();
    await abde.reload();
    await expect(message).toHaveCount(1);
    const publicShop = await (
      await request.get("/api/storefront/GUIDE_ABDE")
    ).text();
    expect(publicShop).not.toContain("ORDER-TEST-THREE");
    expect(publicShop).not.toContain("saleConfirmations");
    await page.reload();
    await confirmationTotals(page, "3", "$15.00");
    expect(
      (await first.request.delete("/api/guide/session", { headers })).status(),
    ).toBe(200);
    expect((await first.request.get("/api/guide/workspace")).status()).toBe(
      401,
    );
  } finally {
    await first.close();
    await second.close();
  }
});

test("sale messages keep amounts readable and long details full-width on phones", async ({
  page,
  request,
}) => {
  const reference = "DEMO-TRANSFER-001-LONG-ORDER-REFERENCE";
  const note =
    "You have a new confirmed sale.\nYour customer used your guide promo code.";
  const result = await request.post("/api/admin/sales", {
    headers,
    data: {
      id: randomUUID(),
      promoCode: "GUIDE_ABDE",
      ...reviewedPurchaseEvidence,
      quantity: 1,
      unitAmountMinor: 500,
      reference,
      note,
    },
  });
  expect(result.status()).toBe(200);
  await openGuide(page, request, "IX-G001");
  await page.goto("/guide/messages");
  const message = page.locator(".gd-inbox-card").filter({
    has: page.getByRole("heading", { name: "Confirmation sells", exact: true }),
  });
  await expect(message.locator(".gd-inbox-body")).toHaveText(
    "1 sale confirmed by Admin using your promo code.",
  );
  await expect(message.locator("time")).toHaveCount(1);
  await expect(message.getByText(note, { exact: true })).toBeVisible();

  for (const width of [320, 375, 390, 430, 768]) {
    await page.setViewportSize({ width, height: 844 });
    const geometry = await message.evaluate((card) => {
      const bounds = card.getBoundingClientRect();
      const fields = [...card.querySelectorAll(".gd-sale-wide dd")];
      const amounts = [...card.querySelectorAll(".gd-sale-amount")];
      return {
        pageWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
        cardWidth: bounds.width,
        detailWidths: fields.map(
          (field) => field.getBoundingClientRect().width,
        ),
        amountHeights: amounts.map(
          (field) => field.getBoundingClientRect().height,
        ),
        overflowingFields: [...card.querySelectorAll("dd, h3")].filter(
          (field) => field.scrollWidth > field.clientWidth + 1,
        ).length,
      };
    });
    expect(
      geometry.pageWidth,
      `page overflow at ${width}px`,
    ).toBeLessThanOrEqual(geometry.viewportWidth);
    expect(geometry.overflowingFields, `field overflow at ${width}px`).toBe(0);
    for (const fieldWidth of geometry.detailWidths)
      expect(fieldWidth, `full-width details at ${width}px`).toBeGreaterThan(
        geometry.cardWidth * 0.65,
      );
    for (const amountHeight of geometry.amountHeights)
      expect(
        amountHeight,
        `single-line amounts at ${width}px`,
      ).toBeLessThanOrEqual(34);
    if (width === 390)
      await message.screenshot({
        path: "docs/previews/guide-sale-message-390.png",
      });
  }
  await expect(
    page
      .getByRole("link", { name: "View transfer history", exact: true })
      .last(),
  ).toBeVisible();
});

test("sale confirmations are idempotent and reject duplicate references, invalid quantities and unauthenticated writes", async ({
  browser,
  request,
}) => {
  const input = {
    id: randomUUID(),
    promoCode: "guide_salma",
    ...reviewedPurchaseEvidence,
    quantity: 2,
    unitAmountMinor: 500,
    reference: "ORDER-RETRY",
  };
  const [one, two] = await Promise.all([
    request.post("/api/admin/sales", { headers, data: input }),
    request.post("/api/admin/sales", { headers, data: input }),
  ]);
  expect(one.status()).toBe(200);
  expect(two.status()).toBe(200);
  const state = (await (await request.get("/api/admin/platform")).json()).state;
  expect(state.saleConfirmations).toHaveLength(1);
  expect(
    state.guides.find((guide: { id: string }) => guide.id === "IX-G002").sales,
  ).toBe(30);
  expect(
    state.guides.find((guide: { id: string }) => guide.id === "IX-G002")
      .lifetime.amountMinor,
  ).toBe(12200);
  expect(
    state.messages.filter(
      (message: { kind?: string }) => message.kind === "sale",
    ),
  ).toHaveLength(1);
  for (const data of [
    { ...input, id: randomUUID() },
    { ...input, id: randomUUID(), reference: "", quantity: 0 },
    { ...input, id: randomUUID(), reference: "", quantity: 1.5 },
    { ...input, id: randomUUID(), reference: "", unitAmountMinor: -1 },
    { ...input, id: randomUUID(), reference: "", promoCode: "GUIDE_YOUSSEF" },
    { ...input, id: randomUUID(), reference: "", promoCode: "GUIDE_UNKNOWN" },
  ])
    expect(
      (await request.post("/api/admin/sales", { headers, data })).status(),
    ).toBe(400);
  const stranger = await browser.newContext({ baseURL: origin });
  try {
    expect(
      (
        await stranger.request.post("/api/admin/sales", {
          headers,
          data: { ...input, id: randomUUID(), reference: "" },
        })
      ).status(),
    ).toBe(401);
    expect((await stranger.request.get("/api/guide/workspace")).status()).toBe(
      401,
    );
    expect(
      (await stranger.request.get("/guide/access?token=made-up")).status(),
    ).toBe(403);
  } finally {
    await stranger.close();
  }
});

test("Admin message links appear in the recipient inbox and every transfer update keeps its history link", async ({
  page,
  browser,
  request,
}) => {
  const guide = await browser.newContext({ baseURL: origin });
  try {
    const inbox = await guide.newPage();
    await openGuide(inbox, request, "IX-G001");
    await inbox.goto("/guide/messages");
    await login(page.request);
    await page.goto("/admin/messages");
    await page.getByLabel("Send to", { exact: true }).selectOption("selected");
    await page.getByLabel("Abdelilah · Demo", { exact: true }).check();
    await page
      .getByLabel("Message title", { exact: true })
      .fill("Read the new partner guide");
    await page
      .getByLabel("Message", { exact: true })
      .fill("Here is the updated guide for our partners.");
    await page
      .getByLabel("Message link (optional)", { exact: true })
      .fill("https://example.com/partner-guide");
    await page
      .getByLabel("Link button text (optional)", { exact: true })
      .fill("Open partner guide");
    await page
      .getByRole("button", { name: "Send message", exact: true })
      .click();
    await expect(page.locator("[data-sync-status=saved]")).toBeVisible();
    await inbox.evaluate(() =>
      window.dispatchEvent(new Event("ixitri-guide-refresh")),
    );
    const message = inbox
      .locator(".gd-inbox-card")
      .filter({ hasText: "Read the new partner guide" });
    await expect(
      message.getByRole("link", { name: "Open partner guide" }),
    ).toHaveAttribute("href", "https://example.com/partner-guide", {
      timeout: 10000,
    });
    const transfers = inbox
      .locator(".gd-inbox-card")
      .filter({ hasText: "Bank transfer update" });
    expect(await transfers.count()).toBeGreaterThan(0);
    for (const transfer of await transfers.all())
      await expect(
        transfer.getByRole("link", { name: "View transfer history" }),
      ).toHaveAttribute("href", "/guide/transfers");
    await transfers
      .first()
      .getByRole("link", { name: "View transfer history" })
      .click();
    await expect(inbox).toHaveURL(`${origin}/guide/transfers`);
    await page
      .getByLabel("Message link (optional)", { exact: true })
      .fill("javascript:alert(1)");
    await page
      .getByRole("button", { name: "Send message", exact: true })
      .click();
    await expect(
      page.getByText("Use a local page path or a valid HTTPS link."),
    ).toBeVisible();
    const snapshot = await (await request.get("/api/admin/platform")).json();
    snapshot.state.messages.unshift({
      id: "unsafe",
      title: "Unsafe",
      body: "A link",
      recipients: ["IX-G001"],
      date: new Date().toISOString(),
      link: "javascript:alert(1)",
    });
    expect(
      (
        await request.put("/api/admin/platform", { headers, data: snapshot })
      ).status(),
    ).toBe(400);
  } finally {
    await guide.close();
  }
});

test("history corrections preserve non-USD wallets and reject negative pending earnings", () => {
  const state = structuredClone(initialPlatformState);
  const guide = state.guides[0];
  state.transfers = [];
  guide.lifetime = { ...guide.lifetime, currency: "MAD" };
  guide.pending = { ...guide.pending, currency: "MAD" };
  const input = {
    id: randomUUID(),
    promoCode: guide.code,
    ...reviewedPurchaseEvidence,
    quantity: 2,
    unitAmountMinor: 500,
  };
  const confirmed = confirmGuideSale(state, input);
  const original = confirmed.saleConfirmations![0];
  const edited = editGuideSale(confirmed, {
    id: input.id,
    expectedUpdatedAt: original.confirmedAt,
    quantity: 3,
    unitAmountMinor: 800,
    note: "Corrected sale",
  });
  expect(edited.guides[0].sales).toBe(guide.sales + 3);
  expect(edited.guides[0].lifetime).toEqual(guide.lifetime);
  expect(edited.guides[0].pending).toEqual(guide.pending);
  expect(edited.saleConfirmations![0].confirmedAt).toBe(original.confirmedAt);
  expect(
    edited.messages.filter((item) => item.saleConfirmationId === input.id),
  ).toHaveLength(1);
  expect(edited.messages[0].body).toContain("$24.00");
  expect(() =>
    editGuideSale(edited, {
      id: input.id,
      expectedUpdatedAt: original.confirmedAt,
      quantity: 1,
      unitAmountMinor: 500,
    }),
  ).toThrow("another administrator");
  const deleted = deleteGuideSale(edited, {
    id: input.id,
    expectedUpdatedAt: edited.saleConfirmations![0].updatedAt!,
  });
  expect(deleted.guides).toEqual(state.guides);
  expect(deleted.saleConfirmations).toEqual([]);
  expect(deleted.messages).toEqual(state.messages);
  expect(() => confirmGuideSale(deleted, input)).toThrow("was deleted");
  const settled = structuredClone(confirmed);
  settled.guides[0].pending = { currency: "USD", amountMinor: 0 };
  expect(() =>
    deleteGuideSale(settled, {
      id: input.id,
      expectedUpdatedAt: original.confirmedAt,
    }),
  ).toThrow("remaining sales or pending earnings");
});

test("Admin edits and deletes sale history while Overview keeps only aggregate confirmation totals", async ({
  page,
  browser,
  request,
}) => {
  const baseline = (await (await request.get("/api/admin/platform")).json())
    .state;
  const input = {
    id: randomUUID(),
    promoCode: "GUIDE_ABDE",
    ...reviewedPurchaseEvidence,
    quantity: 3,
    unitAmountMinor: 500,
    reference: "EDIT-ORIGINAL",
  };
  const original = (
    await (
      await request.post("/api/admin/sales", { headers, data: input })
    ).json()
  ).sale;
  const guideContext = await browser.newContext({
    baseURL: origin,
    viewport: { width: 390, height: 844 },
  });
  try {
    const guide = await guideContext.newPage();
    await openGuide(guide, request, "IX-G001");
    await expect(
      guide.getByRole("button", { name: /Delete message/ }),
    ).toHaveCount(0);
    await guide.goto("/guide/messages");
    await expect(
      guide.getByRole("button", { name: /Delete message/ }),
    ).toHaveCount(0);
    const notice = guide
      .locator(".gd-inbox-card")
      .filter({ hasText: "EDIT-ORIGINAL" });
    await expect(notice).toContainText("3 sales confirmed by Admin");
    const change = {
      id: input.id,
      expectedUpdatedAt: original.confirmedAt,
      quantity: 4,
      unitAmountMinor: 750,
      reference: "EDIT-CORRECTED",
      note: "Corrected by Admin",
    };
    expect(
      (
        await guideContext.request.patch("/api/admin/sales", {
          headers,
          data: change,
        })
      ).status(),
    ).toBe(401);
    expect(
      (
        await guideContext.request.delete("/api/admin/sales", {
          headers,
          data: change,
        })
      ).status(),
    ).toBe(401);
    expect(
      (await request.patch("/api/admin/sales", { data: change })).status(),
    ).toBe(403);
    await login(page.request);
    await page.goto("/admin");
    await expect(page.getByTestId("admin-confirmed-sales")).toHaveText("3");
    await expect(
      page.getByRole("heading", { name: "Confirm guide sales", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("heading", {
        name: "Sale confirmation history",
        exact: true,
      }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: "Admin-confirmed sales", exact: true }),
    ).toHaveCount(0);
    await page.goto("/admin/confirm-sales");
    const row = page.locator(`[data-sale-id="${input.id}"]`);
    await row
      .getByRole("button", {
        name: "Edit sale confirmation EDIT-ORIGINAL",
        exact: true,
      })
      .click();
    const dialog = page.getByRole("dialog", {
      name: "Edit sale confirmation",
      exact: true,
    });
    await dialog.getByLabel("Number of sales", { exact: true }).fill("4");
    await dialog
      .getByLabel("Amount per sale (USD)", { exact: true })
      .fill("7.50");
    await dialog
      .getByLabel("Order reference (optional)", { exact: true })
      .fill("EDIT-CORRECTED");
    await dialog
      .getByLabel("Sale note (optional)", { exact: true })
      .fill("Corrected by Admin");
    await dialog
      .getByRole("button", { name: "Save changes", exact: true })
      .click();
    await expect(dialog).toHaveCount(0);
    await expect(row).toContainText("4 × $7.50 = $30.00");
    await confirmationTotals(page, "4", "$30.00");
    await guide.evaluate(() =>
      window.dispatchEvent(new Event("ixitri-guide-refresh")),
    );
    await expect(
      guide.locator(".gd-inbox-card").filter({ hasText: "EDIT-CORRECTED" }),
    ).toContainText("4 sales confirmed by Admin", { timeout: 10000 });
    expect(
      (
        await request.patch("/api/admin/sales", { headers, data: change })
      ).status(),
    ).toBe(409);
    expect(
      (
        await request.delete("/api/admin/sales", { headers, data: change })
      ).status(),
    ).toBe(409);
    let snapshot = (await (await request.get("/api/admin/platform")).json())
      .state;
    const originalGuide = baseline.guides.find(
      (item: { id: string }) => item.id === "IX-G001",
    );
    const editedGuide = snapshot.guides.find(
      (item: { id: string }) => item.id === "IX-G001",
    );
    expect(editedGuide.sales).toBe(originalGuide.sales + 4);
    expect(editedGuide.lifetime.amountMinor).toBe(
      originalGuide.lifetime.amountMinor + 3000,
    );
    expect(editedGuide.pending.amountMinor).toBe(
      originalGuide.pending.amountMinor + 3000,
    );
    expect(snapshot.saleConfirmations[0].confirmedAt).toBe(
      original.confirmedAt,
    );
    await page.reload();
    await row
      .getByRole("button", {
        name: "Delete sale confirmation EDIT-CORRECTED",
        exact: true,
      })
      .click();
    const deletion = page.getByRole("dialog", {
      name: "Delete sale confirmation",
      exact: true,
    });
    await deletion.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(row).toBeVisible();
    await row
      .getByRole("button", {
        name: "Delete sale confirmation EDIT-CORRECTED",
        exact: true,
      })
      .click();
    await deletion
      .getByRole("button", { name: "Delete confirmation", exact: true })
      .click();
    await expect(deletion).toHaveCount(0);
    await expect(row).toHaveCount(0);
    await confirmationTotals(page, "0", "$0.00");
    await guide.evaluate(() =>
      window.dispatchEvent(new Event("ixitri-guide-refresh")),
    );
    await expect(
      guide.locator(".gd-inbox-card").filter({ hasText: "EDIT-CORRECTED" }),
    ).toHaveCount(0, { timeout: 10000 });
    snapshot = (await (await request.get("/api/admin/platform")).json()).state;
    expect(snapshot.guides).toEqual(baseline.guides);
    expect(snapshot.transfers).toEqual(baseline.transfers);
    expect(snapshot.saleConfirmations).toEqual([]);
    expect(
      snapshot.messages.filter(
        (item: { saleConfirmationId?: string }) =>
          item.saleConfirmationId === input.id,
      ),
    ).toEqual([]);
    expect(
      snapshot.audit.map((item: { action: string }) => item.action),
    ).toContain("Admin sale deleted");
  } finally {
    await guideContext.close();
  }
});

test("shared product confirmations and concurrent transfers update only the guide's remaining earnings", async ({
  page,
  browser,
  request,
}) => {
  const snapshot = await (await request.get("/api/admin/platform")).json();
  const state = snapshot.state;
  const original = state.guides[0];
  state.guides[0] = {
    ...original,
    name: "Abdelilah Montassir",
    sales: 0,
    lifetime: { amountMinor: 0, currency: "USD" },
    pending: { amountMinor: 0, currency: "USD" },
    available: { amountMinor: 0, currency: "USD" },
  };
  state.transfers = [];
  expect(
    (
      await request.put("/api/admin/platform", {
        headers,
        data: { revision: snapshot.revision, state },
      })
    ).status(),
  ).toBe(200);
  const result = await request.post("/api/admin/sales", {
    headers,
    data: {
      id: randomUUID(),
      promoCode: original.code,
      ...reviewedPurchaseEvidence,
      productId: "IX-MOROCCO-SCRAPBOOK",
      quantity: 2,
      unitAmountMinor: 1,
      reference: "PRODUCT-SNAPSHOT",
    },
  });
  expect(result.status()).toBe(200);
  expect((await result.json()).sale).toMatchObject({
    unitAmountMinor: 500,
    totalAmountMinor: 1000,
    productTitle: "Morocco Scrapbook Template",
  });
  const input = {
    guideId: original.id,
    amount: { amountMinor: 700, currency: "USD" },
    status: "paid",
    paidAt: "2026-10-04",
    bankName: "Sample Bank",
    accountLastFour: "1234",
    reference: "GUIDE_ABDELILAH_MONTASSIR_1",
    note: "Your monthly earnings payment.",
  };
  const id = randomUUID();
  expect(
    (
      await request.post("/api/admin/transfers", { data: { id, input } })
    ).status(),
  ).toBe(403);
  const viewer = await browser.newContext({ baseURL: origin });
  try {
    const guide = await viewer.newPage();
    await openGuide(guide, request, original.id);
    expect(
      (
        await viewer.request.post("/api/admin/transfers", {
          headers,
          data: { id, input },
        })
      ).status(),
    ).toBe(401);
    const responses = await Promise.all([
      request.post("/api/admin/transfers", { headers, data: { id, input } }),
      request.post("/api/admin/transfers", {
        headers,
        data: {
          id: randomUUID(),
          input: { ...input, reference: "OTHER-CONCURRENT-PAYMENT" },
        },
      }),
    ]);
    expect(responses.map((response) => response.status()).sort()).toEqual([
      200, 400,
    ]);
    const saved = (await (await request.get("/api/admin/platform")).json())
      .state;
    expect(saved.transfers).toHaveLength(1);
    expect(
      saved.messages.filter(
        (message: { kind?: string }) => message.kind === "transfer",
      ),
    ).toHaveLength(1);
    const transfer = saved.transfers[0];
    const replay = await request.post("/api/admin/transfers", {
      headers,
      data: {
        id: transfer.id,
        input: { ...input, reference: transfer.reference },
      },
    });
    expect(replay.status()).toBe(200);
    await guide.evaluate(() =>
      window.dispatchEvent(new Event("ixitri-guide-refresh")),
    );
    await expect(guide.getByTestId("guide-unpaid")).toHaveText("$3.00", {
      timeout: 10000,
    });
    await guide.goto("/guide/transfers");
    await expect(
      guide.locator(".gd-transfer-list .gd-transfer-card"),
    ).toHaveCount(1);
    await expect(guide.locator(".gd-transfer-list")).toContainText("$7.00");
    await login(page.request);
    await page.goto("/admin/wallets");
    await page
      .getByRole("button", { name: "Record transfer", exact: true })
      .click();
    await expect(
      page
        .getByRole("dialog")
        .getByLabel("Transfer reference", { exact: true }),
    ).toHaveValue("GUIDE_ABDELILAH_MONTASSIR_2");
  } finally {
    await viewer.close();
  }
});
