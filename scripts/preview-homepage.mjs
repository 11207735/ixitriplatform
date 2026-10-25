import { chromium } from "@playwright/test";

// Capture the existing local development server without starting a second app.
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
    await page.evaluate(() =>
      Array.from(document.images).forEach((image) => {
        image.loading = "eager";
      }),
    );
    await page.waitForFunction(() =>
      Array.from(document.images).every(
        (image) => image.complete && image.naturalWidth > 0,
      ),
    );
    if (await page.getByRole("banner").count())
      throw new Error("Homepage must not have a header");
    if (
      (await page.getByRole("main").innerText()) !==
      "IXITRI\n\nThe Immortal star"
    )
      throw new Error("Unexpected homepage content");
    if (await page.getByRole("contentinfo").count())
      throw new Error("Homepage gateway must not have a footer");
    await page.addStyleTag({
      content: "nextjs-portal { visibility: hidden; }",
    });
    await page.screenshot({
      path: `test-results/ixitri-reference-${width}.png`,
      fullPage: true,
    });
    const result = await page.evaluate(() => ({
      width: innerWidth,
      height: document.documentElement.scrollHeight,
      overflow: document.documentElement.scrollWidth > innerWidth,
    }));
    console.log(JSON.stringify(result));
    if (result.overflow) throw new Error(`Horizontal overflow at ${width}px`);
  }
  if (errors.length) throw new Error(errors.join("\n"));
} finally {
  await browser.close();
}
