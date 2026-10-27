import { reviewedPurchaseEvidence } from "./fixtures/purchase-evidence";
import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { initialPlatformState } from "./fixtures/platform";
import {
  confirmGuideSale,
  deleteGuideSale,
} from "../src/features/platform/sale-confirmations";
import {
  defaultTransferReference,
  guideBalances,
  saveBankTransfer,
} from "../src/features/platform/transfers";
import { guideProgress } from "../src/features/platform/guide-progress";
import { monthlyPayoutDate } from "../src/features/platform/payout-schedule";

function emptyState() {
  const state = structuredClone(initialPlatformState);
  state.guides[0] = {
    ...state.guides[0],
    name: "Abdelilah Montassir",
    sales: 0,
    lifetime: { amountMinor: 0, currency: "USD" },
    pending: { amountMinor: 0, currency: "USD" },
    available: { amountMinor: 0, currency: "USD" },
  };
  state.transfers = [];
  return state;
}

test("product snapshots, monthly boundaries and transfer references stay consistent", () => {
  const state = emptyState();
  const guide = state.guides[0];
  const input = {
    id: randomUUID(),
    promoCode: guide.code,
    ...reviewedPurchaseEvidence,
    quantity: 2,
    productId: "IX-MOROCCO-SCRAPBOOK",
    unitAmountMinor: 1,
  };
  const first = confirmGuideSale(state, input, "2026-10-04T23:30:00.000Z");
  expect(first.saleConfirmations![0].unitAmountMinor).toBe(500);
  expect(first.saleConfirmations![0].productTitle).toBe(
    "Morocco Scrapbook Template",
  );
  first.products.find((product) => product.id === input.productId)!.commission =
    { amountMinor: 800, currency: "USD" };
  expect(confirmGuideSale(first, input)).toBe(first);
  const next = confirmGuideSale(
    first,
    { ...input, id: randomUUID(), quantity: 1 },
    "2026-10-31T23:30:00.000Z",
  );
  const october = guideProgress(next.saleConfirmations!, guide.id, "2026-10");
  expect(october.sales).toBe(2);
  expect(october.weeks.find((week) => week.start === "2026-10-05")?.sales).toBe(
    2,
  );
  expect(
    guideProgress(next.saleConfirmations!, guide.id, "2026-11").earnings,
  ).toEqual([{ amountMinor: 800, currency: "USD" }]);
  expect(monthlyPayoutDate("2028-02-02")).toBe("2028-02-29");
  expect(defaultTransferReference(guide, [])).toBe(
    "GUIDE_ABDELILAH_MONTASSIR_1",
  );
  const transfer = {
    guideId: guide.id,
    amount: { amountMinor: 1000, currency: "USD" },
    status: "paid" as const,
    paidAt: "2026-10-04",
    bankName: "Bank",
    accountLastFour: "1234",
    reference: defaultTransferReference(guide, []),
    note: "Monthly payment recorded.",
  };
  const id = randomUUID();
  const paid = saveBankTransfer(first, transfer, id);
  expect(
    guideBalances(paid.guides[0], paid.transfers, paid.saleConfirmations)
      .unpaid,
  ).toBe(0);
  expect(
    guideBalances(paid.guides[0], paid.transfers, paid.saleConfirmations).paid,
  ).toBe(1000);
  expect(saveBankTransfer(paid, transfer, id)).toBe(paid);
  expect(defaultTransferReference(guide, paid.transfers)).toBe(
    "GUIDE_ABDELILAH_MONTASSIR_2",
  );
  expect(() =>
    saveBankTransfer(paid, { ...transfer, reference: "SECOND" }, randomUUID()),
  ).toThrow("cannot exceed");
  expect(() =>
    deleteGuideSale(paid, {
      id: input.id,
      expectedUpdatedAt: first.saleConfirmations![0].confirmedAt,
    }),
  ).toThrow("already paid");
});

test("separate currencies remain payable without converting the guide wallet", () => {
  const state = emptyState();
  const guide = state.guides[0];
  guide.lifetime = { amountMinor: 0, currency: "MAD" };
  guide.pending = { amountMinor: 0, currency: "MAD" };
  guide.available = { amountMinor: 0, currency: "MAD" };
  const next = confirmGuideSale(state, {
    id: randomUUID(),
    promoCode: guide.code,
    ...reviewedPurchaseEvidence,
    quantity: 3,
    unitAmountMinor: 500,
  });
  expect(next.guides[0].pending).toEqual(guide.pending);
  expect(
    guideBalances(next.guides[0], [], next.saleConfirmations, "USD").unpaid,
  ).toBe(1500);
  const paid = saveBankTransfer(
    next,
    {
      guideId: guide.id,
      amount: { amountMinor: 1500, currency: "USD" },
      status: "paid",
      paidAt: "2026-10-04",
      bankName: "Bank",
      accountLastFour: "1234",
      reference: "USD-PAYMENT",
      note: "Confirmed dollar payment.",
    },
    randomUUID(),
  );
  expect(
    guideBalances(paid.guides[0], paid.transfers, paid.saleConfirmations, "USD")
      .unpaid,
  ).toBe(0);
  expect(
    guideBalances(paid.guides[0], paid.transfers, paid.saleConfirmations, "MAD")
      .unpaid,
  ).toBe(0);
});

test("confirm sell connects product commission, orders, monthly wallet and guide dashboard", async ({
  page,
  context,
}) => {
  await page.clock.setFixedTime(new Date("2026-10-24T12:00:00Z"));
  await page.goto("/admin/products");
  await page
    .getByPlaceholder("Search products or IDs")
    .fill("Morocco Scrapbook Template");
  await page
    .getByRole("button", {
      name: "Set commission for Morocco Scrapbook Template",
      exact: true,
    })
    .click();
  let dialog = page.getByRole("dialog");
  await dialog.getByLabel("Commission per sale", { exact: true }).fill("7.50");
  await dialog
    .getByRole("button", { name: "Save commission", exact: true })
    .click();
  await expect(dialog).toBeHidden();
  const guide = await context.newPage();
  await guide.goto("/guide");
  await guide.getByRole("button", { name: "All", exact: true }).click();
  await page.goto("/admin/confirm-sales");
  await expect(
    page.getByRole("heading", { name: "Confirm sell", exact: true }).first(),
  ).toBeVisible();
  await page
    .getByLabel("Search by guide promo code", { exact: true })
    .fill("guide_abde");
  await page
    .getByLabel("Product", { exact: true })
    .selectOption("IX-MOROCCO-SCRAPBOOK");
  await expect(
    page.getByLabel("Commission per sale (USD)", { exact: true }),
  ).toHaveValue("7.50");
  await page.getByLabel("Number of sales", { exact: true }).selectOption("3");
  await page
    .getByLabel("Order reference (optional)", { exact: true })
    .fill("MONTHLY-ORDER-1");
  await page
    .getByLabel("Purchase evidence reference", { exact: true })
    .fill(reviewedPurchaseEvidence.evidenceReference);
  await page
    .getByLabel(
      "I reviewed authentic purchase evidence and authorize this commission.",
      { exact: true },
    )
    .check();
  await page.getByRole("button", { name: "Confirm sell", exact: true }).click();
  await expect(page.locator(".ad-sale-history")).toContainText(
    "3 × $7.50 = $22.50",
  );
  await expect(guide.getByTestId("guide-total-earnings")).toHaveText("$190.50");
  await expect(guide.getByTestId("guide-unpaid")).toHaveText("$96.50");
  await guide.getByRole("tab", { name: "Orders", exact: true }).click();
  await expect(guide.getByRole("tabpanel")).toContainText("MONTHLY-ORDER-1");
  await page.goto("/admin/etsy-orders");
  await expect(
    page.getByRole("table", { name: /Admin confirmed orders/ }),
  ).toContainText("MONTHLY-ORDER-1");
  await page.goto("/admin/wallets");
  await page.getByLabel("Progress month", { exact: true }).fill("2026-10");
  const row = page
    .getByRole("table", { name: /Guide wallet snapshots/ })
    .getByRole("row")
    .filter({ hasText: "GUIDE_ABDE" });
  await expect(
    row.getByRole("cell", { name: "$96.50", exact: true }),
  ).toBeVisible();
  await expect(row).toContainText("10-19 – 10-25: 3 sales · $22.50");
  await row
    .getByRole("button", {
      name: "Record transfer for Abdelilah · Demo",
      exact: true,
    })
    .click();
  dialog = page.getByRole("dialog", {
    name: "Record bank transfer",
    exact: true,
  });
  await expect(
    dialog.getByLabel("Transfer reference", { exact: true }),
  ).toHaveValue("GUIDE_ABDELILAH_4");
  await expect(dialog).toContainText("3 confirmed sales");
  await dialog
    .getByLabel("Transfer amount (USD)", { exact: true })
    .fill("96.50");
  await dialog.getByLabel("Transfer date", { exact: true }).fill("2026-10-24");
  await dialog.getByLabel("Bank name", { exact: true }).fill("Sample Bank");
  await dialog
    .getByLabel("Last four account characters", { exact: true })
    .fill("1234");
  await dialog
    .getByLabel("Transfer status", { exact: true })
    .selectOption("paid");
  await dialog
    .getByLabel("Message to guide", { exact: true })
    .fill("Monthly earnings have been paid.");
  await dialog
    .getByRole("button", { name: "Save transfer record", exact: true })
    .click();
  await expect(dialog).toBeHidden();
  await row
    .getByRole("button", {
      name: "Record transfer for Abdelilah · Demo",
      exact: true,
    })
    .click();
  await expect(
    dialog.getByLabel("Transfer reference", { exact: true }),
  ).toHaveValue("GUIDE_ABDELILAH_5");
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await guide.getByRole("tab", { name: "Statistics", exact: true }).click();
  await expect(guide.getByTestId("guide-unpaid")).toHaveText("$0.00");
  await guide.goto("/guide/wallet");
  await expect(
    guide.getByRole("link", { name: "Back to dashboard", exact: true }),
  ).toBeVisible();
  await expect(
    guide.getByRole("button", { name: "Open guide menu", exact: true }),
  ).toHaveCount(0);
  await expect(guide.locator(".gd-order-list")).toContainText(
    "3 confirmed sales",
  );
  await guide.goto("/guide/transfers");
  await expect(guide.locator(".gd-transfer-list")).toContainText(
    "GUIDE_ABDELILAH_4",
  );
  for (const width of [320, 390, 768, 1440]) {
    await guide.setViewportSize({ width, height: 844 });
    await page.setViewportSize({ width, height: 844 });
    expect(
      await guide.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width);
    if (width === 320 || width === 1440)
      await page.screenshot({
        path: `test-results/admin-guide-wallets-${width}.png`,
        fullPage: true,
      });
  }
});

test("five digit earnings shrink and stay within a phone screen", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "ixitri-platform-demo-v1",
      JSON.stringify({
        guides: [
          {
            id: "LARGE",
            name: "Large Guide",
            code: "GUIDE_LARGE",
            email: "large@example.com",
            city: "Marrakech",
            language: "EN",
            status: "approved",
            createdAt: "2026-10-01",
            sales: 12345,
            visits: 12345,
            clicks: 12345,
            lifetime: { amountMinor: 1234567, currency: "USD" },
            pending: { amountMinor: 1234567, currency: "USD" },
            available: { amountMinor: 0, currency: "USD" },
          },
        ],
        selectedGuide: "LARGE",
        transfers: [],
        transferHistoryInitialized: true,
      }),
    );
  });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/guide");
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(page.getByTestId("guide-total-earnings")).toHaveText(
    "$12,345.67",
  );
  await expect(
    page.getByTestId("guide-total-earnings").locator(".ix-number"),
  ).toHaveAttribute("data-number-size", "compact");
  await expect(
    page.locator(".gd-metric").last().locator(".ix-number"),
  ).toHaveAttribute("data-number-size", "compact");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/guide-large-earnings-320.png",
    fullPage: true,
  });
});
