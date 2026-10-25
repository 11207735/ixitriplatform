import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PNG } from "pngjs";
import jsQR from "jsqr";

test("applications notify Admin, approvals persist and open guide tabs show online", async ({
  page,
  context,
}) => {
  const admin = await context.newPage();
  await admin.goto("/admin");
  await page.goto("/guide/register");
  await page.getByLabel("Full Name", { exact: true }).fill("New Sample Guide");
  await page
    .getByLabel("Email Address", { exact: true })
    .fill("new-guide@example.com");
  await page
    .getByLabel("WhatsApp / Phone Number", { exact: true })
    .fill("+212 600 123 456");
  await page.getByLabel("City", { exact: true }).fill("Fes");
  await page.getByLabel("Area Guide", { exact: true }).fill("Ourika");
  await page
    .getByLabel("Account Holder Name", { exact: true })
    .fill("New Sample Guide");
  await page
    .getByLabel("RIB", { exact: true })
    .fill("123456789012345678901234");
  await page
    .getByLabel("Password", { exact: true })
    .fill("sample-password-only");
  await page
    .getByLabel("Confirm Password", { exact: true })
    .fill("sample-password-only");
  await page.getByRole("button", { name: "Preview registration" }).click();
  await expect(page.getByRole("status")).toContainText("Pending Approval");
  await expect(admin.locator(".ix-notification-count")).toHaveText("2");
  await admin.getByRole("button", { name: "Open demo notifications" }).click();
  await admin
    .getByRole("dialog")
    .getByRole("link")
    .filter({ hasText: "New Sample Guide" })
    .click();
  const application = admin
    .locator(".ad-application-card")
    .filter({ hasText: "new-guide@example.com" });
  await expect(application).toContainText("+212 600 123 456");
  await expect(application).toContainText("Fes");
  await expect(application).toContainText("Ourika");
  await application
    .getByRole("button", { name: "Approve guide", exact: true })
    .click();
  await page.goto("/guide/profile");
  await expect(page.getByLabel("Full Name", { exact: true })).toHaveValue(
    "New Sample Guide",
  );
  await expect(page.getByLabel("Partner Status", { exact: true })).toHaveValue(
    "approved",
  );
  await expect(page.getByLabel("Area Guide", { exact: true })).toHaveValue(
    "Ourika",
  );
  await expect(page.locator(".ix-guide-updates")).toHaveCount(0);
  await admin.goto("/admin/guides");
  await admin
    .getByLabel("Search guides, email or code")
    .fill("New Sample Guide");
  await expect(admin.getByRole("table")).toContainText(
    "Online in this browser",
  );
  await admin.reload();
  await admin
    .getByLabel("Search guides, email or code")
    .fill("New Sample Guide");
  await expect(admin.getByRole("table")).toContainText("approved");
  const stored = await page.evaluate(() =>
    localStorage.getItem("ixitri-platform-demo-v1"),
  );
  expect(stored).not.toContain("sample-password-only");
});

test("profile hides partner updates while support messages and PDF cards remain available", async ({
  page,
  context,
}) => {
  await page.goto("/admin/gifts");
  await page.getByLabel("Gift title").fill("Creative partner of the year");
  await page.getByLabel("Challenge period").selectOption("year");
  await page.getByLabel("Start date").fill("2020-01-01");
  await page.getByLabel("End date").fill("2035-12-31");
  await page
    .getByLabel("How to win")
    .fill(
      "Help the most customers choose a creative kit. Admin reviews results.",
    );
  await page.getByRole("button", { name: "Publish gift" }).click();
  await page.goto("/admin/messages");
  await page.getByLabel("Send to", { exact: true }).selectOption("selected");
  await page.getByLabel("Abdelilah · Demo", { exact: true }).check();
  await page.getByLabel("Message title").fill("Your personal encouragement");
  await page
    .getByLabel("Message", { exact: true })
    .fill("Thank you for sharing IXITRI this week.");
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  await page.getByLabel("Send to", { exact: true }).selectOption("all");
  await page.getByLabel("Message title").fill("Hello everyone");
  await page
    .getByLabel("Message", { exact: true })
    .fill("A new creative challenge is available.");
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  await page.goto("/admin/qr-cards");
  await page
    .getByLabel("Card headline")
    .fill("Discover your next creative kit.");
  await page
    .getByLabel("Upload card artwork from device")
    .setInputFiles("public/marketplace/social-templates.png");
  await expect(page.getByAltText("Selected image preview")).toBeVisible();
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await page.screenshot({
    path: "test-results/admin-qr-card-desktop.png",
    fullPage: true,
  });
  const guide = await context.newPage();
  await guide.goto("/guide/profile");
  await expect(guide.locator(".ix-guide-updates")).toHaveCount(0);
  await expect(
    guide.getByRole("heading", { name: "Your partner updates" }),
  ).toHaveCount(0);
  await guide.goto("/guide/messages");
  await expect(guide.locator(".gd-inbox-card")).toContainText([
    "Hello everyone",
    "Your personal encouragement",
  ]);
  await guide.screenshot({
    path: "test-results/guide-updates-desktop.png",
    fullPage: true,
  });
  await guide.goto("/guide/qr");
  const downloading = guide.waitForEvent("download");
  await guide.getByRole("button", { name: "Download QR card as PDF" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("ixitri-GUIDE_ABDE-card.pdf");
  const pdf = await readFile((await download.path())!);
  expect(pdf.subarray(0, 8).toString()).toBe("%PDF-1.4");
  const raw = pdf.toString("latin1");
  expect(raw).toContain("/MediaBox [0 0 242.65 153.07]");
  const streamStart = raw.indexOf("stream\n") + 7;
  const jpegLength = Number(
    raw.slice(0, streamStart).match(/\/Length (\d+)/)?.[1],
  );
  const jpeg = pdf
    .subarray(streamStart, streamStart + jpegLength)
    .toString("base64");
  const pngData = await guide.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/jpeg;base64,${base64}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    canvas.getContext("2d")!.drawImage(image, 0, 0);
    return canvas.toDataURL("image/png").split(",")[1];
  }, jpeg);
  const png = PNG.sync.read(Buffer.from(pngData, "base64"));
  expect(
    jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data,
  ).toBe("http://127.0.0.1:3100/r/GUIDE_ABDE");
  await guide.goto("/guide/profile");
  await guide
    .getByLabel("Guide profile preview")
    .selectOption({ label: "Salma · Demo" });
  await guide.goto("/guide/messages");
  await expect(
    guide
      .locator(".gd-inbox-card")
      .filter({ hasText: "Your personal encouragement" }),
  ).toHaveCount(0);
  await expect(
    guide.locator(".gd-inbox-card").filter({ hasText: "Hello everyone" }),
  ).toHaveCount(1);
  await expect(
    guide.getByRole("button", { name: "Download QR card as PDF" }),
  ).toHaveCount(0);
  await guide.goto("/guide/profile");
  await guide.reload();
  await expect(guide.getByLabel("Guide profile preview")).toHaveValue(
    "IX-G002",
  );
});

test("device product images and platform content persist, layouts fit mobile", async ({
  page,
}) => {
  await page.goto("/admin/products");
  await page.getByRole("button", { name: "Add product", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Internal product ID").fill("IX-UPLOAD");
  await dialog
    .getByLabel("Product type", { exact: true })
    .selectOption("physical");
  await dialog
    .getByLabel("Product title", { exact: true })
    .fill("Uploaded sample product");
  await dialog
    .getByLabel("Description", { exact: true })
    .fill("A physical product with an uploaded sample image.");
  await dialog.getByLabel("Normal display price", { exact: true }).fill("30");
  await dialog
    .getByLabel("Guide commission per verified order line", { exact: true })
    .fill("3");
  await dialog
    .getByLabel("Add product image from device")
    .setInputFiles("public/marketplace/vintage-paper.png");
  await expect(dialog.getByAltText("Selected image preview")).toBeVisible();
  await dialog.getByRole("button", { name: "Save demo product" }).click();
  await page.reload();
  await page
    .getByLabel("Search products or IDs")
    .fill("Uploaded sample product");
  await expect(page.getByRole("table")).toContainText(
    "Uploaded sample product",
  );
  await expect(page.getByRole("table").locator("img")).toHaveAttribute(
    "src",
    /^data:image\/jpeg/,
  );
  await page.goto("/guide/products");
  await page
    .getByLabel("Search guide products")
    .fill("Uploaded sample product");
  await expect(page.locator(".pk-catalog-card")).toHaveCount(1);
  await page.goto("/admin/platform");
  await page.getByLabel("Homepage headline").fill("Make memories your way.");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Make memories your way.",
  );
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Make memories your way.",
  );
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 950 });
    for (const route of [
      "/admin/platform",
      "/admin/gifts",
      "/admin/messages",
      "/admin/qr-cards",
      "/guide/profile",
    ]) {
      await page.goto(route);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `${route} at ${width}`,
      ).toBe(true);
    }
  }
});
