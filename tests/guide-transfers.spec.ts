import { test, expect } from "@playwright/test";

test("transfer history defaults to three records, shows every status and highlights the latest message", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/guide/transfers");
  const cards = page.locator(".gd-transfer-list .gd-transfer-card");
  await expect(cards).toHaveCount(3);
  await expect(page.getByRole("combobox")).toHaveCount(0);
  await expect(page.getByText("All statuses", { exact: true })).toBeVisible();
  await expect(page.locator(".gd-transfer-status")).toHaveText([
    "Processing",
    "Paid",
    "Failed",
  ]);
  await expect(cards.first()).toContainText("DEMO-TRANSFER-003");
  await expect(cards.first()).toHaveCSS(
    "border-top-color",
    "rgb(42, 137, 102)",
  );
  await expect(page.locator(".gd-transfer-latest")).toHaveCount(1);
  await expect(page.locator(".gd-transfer-summary")).toContainText("$10.00");
  await page.reload();
  await expect(cards).toHaveCount(3);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/guide-transfer-history-390.png",
    fullPage: true,
  });

  const admin = await page.context().newPage();
  await admin.goto("/admin/payouts");
  await admin
    .getByRole("button", {
      name: "Edit transfer DEMO-TRANSFER-001",
      exact: true,
    })
    .click();
  const form = admin.getByRole("dialog");
  await form
    .getByLabel("Message to guide", { exact: true })
    .fill("New message: your sample bank details are now ready for review.");
  await form
    .getByRole("button", { name: "Save transfer record", exact: true })
    .click();
  await expect(form).toBeHidden();
  await expect(cards).toHaveCount(3);
  await expect(cards.first()).toContainText("DEMO-TRANSFER-001");
  await expect(cards.first()).toContainText(
    "New message: your sample bank details",
  );
  await expect(cards.first()).toContainText("2026-10-02");
  await expect(cards.first()).toHaveClass(/gd-transfer-latest/);
  await expect(page.locator(".gd-transfer-latest")).toHaveCount(1);
  await page.reload();
  await expect(cards.first()).toContainText("DEMO-TRANSFER-001");
});

test("older empty previews receive default transfers once", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("ixitri-platform-demo-v1")) {
      localStorage.setItem(
        "ixitri-platform-demo-v1",
        JSON.stringify({ transfers: [] }),
      );
    }
  });
  await page.goto("/guide/transfers");
  await expect(page.locator(".gd-transfer-list .gd-transfer-card")).toHaveCount(
    3,
  );
  await page.reload();
  await expect(page.locator(".gd-transfer-list .gd-transfer-card")).toHaveCount(
    3,
  );
});

test("saved transfer histories are preserved without adding examples", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("ixitri-platform-demo-v1")) {
      localStorage.setItem(
        "ixitri-platform-demo-v1",
        JSON.stringify({
          transfers: [
            {
              id: "existing-transfer",
              guideId: "IX-G001",
              amount: { amountMinor: 500, currency: "USD" },
              status: "processing",
              paidAt: "2026-10-01",
              bankName: "Existing Sample Bank",
              accountLastFour: "4321",
              reference: "EXISTING-REFERENCE",
              note: "Your existing transfer message is preserved.",
              createdAt: "2026-10-01T10:00:00.000Z",
              updatedAt: "2026-10-01T10:00:00.000Z",
            },
          ],
        }),
      );
    }
  });
  await page.goto("/guide/transfers");
  const cards = page.locator(".gd-transfer-list .gd-transfer-card");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("EXISTING-REFERENCE");
  await page.reload();
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("EXISTING-REFERENCE");
});
