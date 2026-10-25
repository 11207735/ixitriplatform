import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width > 650 ? 1000 : 844 });
    await page.goto("http://localhost:3000/preview/ixitri", {
      waitUntil: "networkidle",
    });
    await page.getByTestId("featured-product").locator("img").waitFor();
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
    await page.addStyleTag({
      content: "nextjs-portal { visibility: hidden; }",
    });
    await page.screenshot({
      path: `docs/previews/ixitri-luxury-${width}.png`,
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
