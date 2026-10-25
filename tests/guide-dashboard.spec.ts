import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PNG } from "pngjs";
import jsQR from "jsqr";

function decodedPng(bytes: Buffer) {
  const png = PNG.sync.read(bytes);
  return jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data;
}

async function pdfQr(page: Page, pdf: Buffer) {
  expect(pdf.subarray(0, 8).toString()).toBe("%PDF-1.4");
  const raw = pdf.toString("latin1");
  expect(raw).toContain("/MediaBox [0 0 242.65 153.07]");
  const start = raw.indexOf("stream\n") + 7;
  const length = Number(raw.slice(0, start).match(/\/Length (\d+)/)?.[1]);
  const jpeg = pdf.subarray(start, start + length).toString("base64");
  const png = await page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/jpeg;base64,${base64}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    canvas.getContext("2d")!.drawImage(image, 0, 0);
    return canvas.toDataURL("image/png").split(",")[1];
  }, jpeg);
  return decodedPng(Buffer.from(png, "base64"));
}

test("guide dashboard periods, tabs and menu work and fit phone, tablet and desktop", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/guide");
  await expect(
    page.getByRole("button", { name: "Weekly", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(page.getByTestId("guide-total-earnings")).toHaveText("$168.00");
  await expect(page.getByTestId("guide-unpaid")).toHaveText("$74.00");
  await page.getByRole("button", { name: "Weekly", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Recorded Commissions",
  );
  await expect(page.getByTestId("guide-total-earnings")).toHaveText("$0.00");
  await page.getByRole("button", { name: "Daily", exact: true }).click();
  await expect(page.getByTestId("guide-total-earnings")).toHaveText("$0.00");
  await page.getByRole("tab", { name: "Orders", exact: true }).click();
  await expect(page.getByRole("tabpanel")).toContainText(
    "No recorded orders in this period",
  );
  await page.getByRole("button", { name: "Filter", exact: true }).click();
  await page.getByLabel("From", { exact: true }).fill("2026-10-10");
  await page.getByLabel("To", { exact: true }).fill("2026-10-01");
  await page.getByRole("button", { name: "Apply filter" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "start date",
  );
  await page.getByLabel("From", { exact: true }).fill("2026-09-01");
  await page.getByLabel("To", { exact: true }).fill("2026-09-30");
  await page.getByRole("button", { name: "Apply filter" }).click();
  await expect(page.getByTestId("guide-total-earnings")).toHaveText("$13.00");
  await expect(page.getByRole("tabpanel")).toContainText("No recorded orders");
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(page.getByTestId("guide-total-earnings")).toHaveText("$168.00");
  await page.getByRole("tab", { name: "Payouts", exact: true }).click();
  await expect(
    page.getByRole("tabpanel").locator(".gd-transfer-card"),
  ).toHaveCount(3);
  await page.getByRole("tab", { name: "Statistics", exact: true }).click();
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [1440, 1000],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `${width} overflow`,
    ).toBe(true);
    await expect(page.locator(".gd-metric")).toHaveCount(3);
    await page.getByRole("button", { name: "Open guide menu" }).click();
    const navigation = page.getByRole("dialog");
    await expect(
      navigation.getByRole("link", { name: "My QR & promo code", exact: true }),
    ).toBeVisible();
    await expect(
      navigation.getByRole("link", { name: "Bank transfers", exact: true }),
    ).toBeVisible();
    await expect(
      navigation.getByRole("link", { name: "Open my store", exact: true }),
    ).toHaveAttribute("href", "/r/GUIDE_ABDE");
    await page.keyboard.press("Escape");
    await page.screenshot({
      path: `test-results/guide-dashboard-${width}.png`,
      fullPage: true,
    });
  }
  expect(errors).toEqual([]);
});

test("guide QR PNG and partner PDF encode the selected guide store and use Admin card settings", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  for (const [id, code] of [
    ["IX-G001", "GUIDE_ABDE"],
    ["IX-G002", "GUIDE_SALMA"],
  ]) {
    await page.goto("/guide/profile");
    await page.getByLabel("Guide profile preview").selectOption(id);
    await page.goto("/guide");
    await page.getByRole("button", { name: "Open guide menu" }).click();
    await page
      .getByRole("dialog")
      .getByRole("link", { name: "My QR & promo code", exact: true })
      .click();
    await page.setViewportSize({ width: 390, height: 844 });
    const target = `http://127.0.0.1:3100/r/${code}`;
    await expect(
      page.getByLabel("Guide store link", { exact: true }),
    ).toHaveValue(target);
    await expect(
      page.getByLabel("Guide promo code", { exact: true }),
    ).toHaveValue(code);
    await page
      .getByRole("button", { name: "Copy store link", exact: true })
      .click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      target,
    );
    await page
      .getByRole("button", { name: "Copy promo code", exact: true })
      .click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      code,
    );
    const pngDownload = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "Download QR as PNG", exact: true })
      .click();
    const png = await pngDownload;
    expect(png.suggestedFilename()).toBe(`ixitri-${code}-qr.png`);
    expect(decodedPng(await readFile((await png.path())!))).toBe(target);
    const pdfDownload = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "Download QR card as PDF", exact: true })
      .click();
    const pdf = await pdfDownload;
    expect(pdf.suggestedFilename()).toBe(`ixitri-${code}-card.pdf`);
    expect(await pdfQr(page, await readFile((await pdf.path())!))).toBe(target);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/guide-sharing-${code}.png`,
      fullPage: true,
    });
  }
  await page.goto("/guide/profile");
  await page.getByLabel("Guide profile preview").selectOption("IX-G003");
  await page.goto("/guide/qr");
  await expect(
    page.getByText("Your application is pending", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Download QR as PNG" }),
  ).toHaveCount(0);
});

test("Admin transfer records update the correct guide across tabs, survive reload and prevent duplicate or excessive paid amounts", async ({
  page,
  context,
}) => {
  const guide = await context.newPage();
  await guide.goto("/guide");
  await page.goto("/admin/payouts");
  await page
    .getByRole("button", { name: "Record transfer", exact: true })
    .click();
  let form = page.getByRole("dialog");
  await form.getByLabel("Guide", { exact: true }).selectOption("IX-G001");
  await form.getByLabel("Transfer amount (USD)", { exact: true }).fill("30.00");
  await form.getByLabel("Transfer date", { exact: true }).fill("2026-10-16");
  await form.getByLabel("Bank name", { exact: true }).fill("Sample Atlas Bank");
  await form
    .getByLabel("Last four account characters", { exact: true })
    .fill("1234");
  await form
    .getByLabel("Transfer reference", { exact: true })
    .fill("SAMPLE-TRANSFER-001");
  await form
    .getByLabel("Message to guide", { exact: true })
    .fill("Your sample bank transfer is being processed.");
  await form
    .getByRole("button", { name: "Save transfer record", exact: true })
    .click();
  await expect(guide.locator(".gd-latest-message")).toContainText(
    "being processed",
  );
  await expect(guide.getByTestId("guide-unpaid")).toHaveText("$74.00");
  await page
    .getByRole("button", { name: "Edit transfer SAMPLE-TRANSFER-001" })
    .click();
  form = page.getByRole("dialog");
  await form
    .getByLabel("Transfer status", { exact: true })
    .selectOption("paid");
  await form
    .getByLabel("Message to guide", { exact: true })
    .fill("Your sample payment has been sent to your account ending 1234.");
  await form
    .getByRole("button", { name: "Save transfer record", exact: true })
    .click();
  await expect(guide.getByTestId("guide-unpaid")).toHaveText("$44.00");
  await guide.getByRole("button", { name: "All", exact: true }).click();
  await guide.getByRole("tab", { name: "Payouts", exact: true }).click();
  await expect(
    guide
      .locator(".gd-transfer-card")
      .filter({ hasText: "SAMPLE-TRANSFER-001" }),
  ).toContainText("$30.00");
  await expect(
    guide
      .locator(".gd-transfer-card")
      .filter({ hasText: "SAMPLE-TRANSFER-001" }),
  ).toContainText("SAMPLE-TRANSFER-001");
  await guide
    .getByRole("link", { name: "All bank transfers", exact: true })
    .click();
  await expect(
    guide
      .locator(".gd-transfer-card")
      .filter({ hasText: "SAMPLE-TRANSFER-001" }),
  ).toContainText("Sample Atlas Bank · •••• 1234");
  await expect(
    guide
      .locator(".gd-transfer-card")
      .filter({ hasText: "SAMPLE-TRANSFER-001" }),
  ).toContainText("has been sent");
  await guide.reload();
  await expect(
    guide
      .locator(".gd-transfer-card")
      .filter({ hasText: "SAMPLE-TRANSFER-001" }),
  ).toContainText("Paid");
  await page.reload();
  await expect(page.getByRole("table")).toContainText("SAMPLE-TRANSFER-001");
  await page
    .getByRole("button", { name: "Edit transfer SAMPLE-TRANSFER-001" })
    .click();
  await page
    .getByRole("dialog")
    .getByLabel("Transfer amount (USD)", { exact: true })
    .fill("20.00");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Save transfer record", exact: true })
    .click();
  await guide.goto("/guide");
  await expect(guide.getByTestId("guide-unpaid")).toHaveText("$54.00");
  await page
    .getByRole("button", { name: "Record transfer", exact: true })
    .click();
  form = page.getByRole("dialog");
  await form.getByLabel("Transfer amount (USD)", { exact: true }).fill("1.00");
  await form.getByLabel("Transfer date", { exact: true }).fill("2026-10-16");
  await form.getByLabel("Bank name", { exact: true }).fill("Sample Atlas Bank");
  await form
    .getByLabel("Last four account characters", { exact: true })
    .fill("1234");
  await form
    .getByLabel("Transfer reference", { exact: true })
    .fill("SAMPLE-TRANSFER-001");
  await form
    .getByLabel("Message to guide", { exact: true })
    .fill("Duplicate reference should be rejected.");
  await form
    .getByRole("button", { name: "Save transfer record", exact: true })
    .click();
  await expect(form.getByRole("alert")).toContainText("already exists");
  await form
    .getByLabel("Transfer reference", { exact: true })
    .fill("SAMPLE-TRANSFER-002");
  await form.getByLabel("Transfer amount (USD)", { exact: true }).fill("99.00");
  await form
    .getByLabel("Transfer status", { exact: true })
    .selectOption("paid");
  await form
    .getByRole("button", { name: "Save transfer record", exact: true })
    .click();
  await expect(form.getByRole("alert")).toContainText("cannot exceed");
  await guide.goto("/guide/transfers");
  await guide.setViewportSize({ width: 390, height: 844 });
  await expect(
    guide
      .locator(".gd-transfer-card")
      .filter({ hasText: "SAMPLE-TRANSFER-001" }),
  ).toContainText("$20.00");
  expect(
    await guide.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await guide.screenshot({
    path: "test-results/guide-transfers-390.png",
    fullPage: true,
  });
  await guide.goto("/guide/profile");
  await guide.getByLabel("Guide profile preview").selectOption("IX-G002");
  await guide.goto("/guide");
  await guide.getByRole("button", { name: "All", exact: true }).click();
  await expect(guide.getByTestId("guide-total-earnings")).toHaveText("$112.00");
  await expect(guide.locator(".gd-latest-message")).toHaveCount(0);
  await guide.goto("/guide/transfers");
  await expect(
    guide.getByText("No bank transfers yet", { exact: true }),
  ).toBeVisible();
  await guide.setViewportSize({ width: 320, height: 568 });
  expect(
    await guide.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.keyboard.press("Escape");
  await page.goto("/admin/wallets");
  const wallet = page.getByRole("row").filter({ hasText: "Abdelilah" });
  await expect(
    wallet.getByRole("cell", { name: "$54.00", exact: true }),
  ).toBeVisible();
  await expect(
    wallet.getByRole("cell", { name: "$114.00", exact: true }),
  ).toBeVisible();
  await page.goto("/admin/payouts");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: "test-results/admin-bank-transfers-390.png",
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
