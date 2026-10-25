// Regenerate the default product reels from the existing catalog artwork.
import { chromium } from "@playwright/test";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const root = new URL("../", import.meta.url);
const source = await readFile(
  new URL("src/features/products/guide-shop-defaults.ts", root),
  "utf8",
);
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const catalog = { exports: {} };
runInNewContext(compiled, catalog);
const artwork = {
  "IX-MOROCCO-SCRAPBOOK": "morocco-scrapbook-cover.png",
  "IX-MOROCCO-GIFTS": "gifts.png",
  "IX-MOROCCO-JOURNALS": "journals.png",
  "IX-MOROCCO-INSTAGRAM": "instagram-posts.png",
};
await mkdir(new URL("public/storefront/previews/", root), { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const results = await Promise.allSettled(
    catalog.exports.guideShopProducts.map(async (product) => {
      const page = await browser.newPage({
        viewport: { width: 720, height: 1280 },
      });
      try {
        const image = await readFile(
          new URL(`public/storefront/luxury/${artwork[product.id]}`, root),
        );
        const encoded = await page.evaluate(
          async ({ title, description, imageSrc }) => {
            const mimeType = "video/mp4;codecs=avc1.42001E";
            if (!MediaRecorder.isTypeSupported(mimeType))
              throw new Error("Chrome must support H.264 recording.");
            const image = new Image();
            image.src = imageSrc;
            await image.decode();
            const canvas = document.createElement("canvas");
            canvas.width = 720;
            canvas.height = 1280;
            document.body.append(canvas);
            const ctx = canvas.getContext("2d");
            const sceneTitles = [
              "Product artwork",
              "A closer look",
              "Explore the details",
            ];
            function lines(text, maxWidth) {
              const result = [];
              for (const word of text.split(/\s+/)) {
                const last = result.length - 1;
                if (
                  last < 0 ||
                  ctx.measureText(`${result[last]} ${word}`).width > maxWidth
                )
                  result.push(word);
                else result[last] += ` ${word}`;
              }
              return result;
            }
            function art(scene, progress, opacity = 1) {
              ctx.save();
              ctx.globalAlpha = opacity;
              ctx.beginPath();
              ctx.roundRect(32, 190, 656, 656, 18);
              ctx.clip();
              const zoom = (scene === 0 ? 1 : 1.5) + progress * 0.06;
              const size = 656 * zoom;
              const x = 32 - (size - 656) * (scene === 2 ? 0.8 : 0.3);
              const y = 190 - (size - 656) * (scene === 0 ? 0.5 : 0.85);
              ctx.drawImage(image, x, y, size, size);
              ctx.restore();
            }
            function draw(time) {
              const scene = Math.min(2, Math.floor(time / 4000));
              const progress = (time % 4000) / 4000;
              ctx.fillStyle = "#f4ebdc";
              ctx.fillRect(0, 0, 720, 1280);
              ctx.textAlign = "center";
              ctx.fillStyle = "#755338";
              ctx.font = "26px Georgia";
              ctx.fillText("I X I T R I", 360, 64);
              ctx.font = "18px Arial";
              ctx.fillText("PRODUCT PREVIEW", 360, 104);
              ctx.font = "italic 28px Georgia";
              ctx.fillText(sceneTitles[scene], 360, 158);
              if (scene > 0 && progress < 0.1) {
                art(scene - 1, 1);
                art(scene, progress, progress / 0.1);
              } else art(scene, progress);
              ctx.fillStyle = "#392e23";
              ctx.font = "36px Georgia";
              lines(title, 632).forEach((line, index) =>
                ctx.fillText(line, 360, 920 + index * 44),
              );
              ctx.fillStyle = "#655748";
              ctx.font = "25px Arial";
              lines(description, 620).forEach((line, index) =>
                ctx.fillText(line, 360, 1040 + index * 36),
              );
              for (let index = 0; index < 3; index++) {
                ctx.fillStyle = scene === index ? "#805739" : "#d7c8b4";
                ctx.beginPath();
                ctx.roundRect(310 + index * 36, 1222, 26, 4, 2);
                ctx.fill();
              }
            }
            draw(0);
            const stream = canvas.captureStream(24);
            const recorder = new MediaRecorder(stream, {
              mimeType,
              videoBitsPerSecond: 1_800_000,
            });
            const chunks = [];
            const finished = new Promise((resolve, reject) => {
              recorder.ondataavailable = (event) => chunks.push(event.data);
              recorder.onerror = reject;
              recorder.onstop = resolve;
            });
            recorder.start();
            const started = performance.now();
            await new Promise((resolve) => {
              function frame() {
                const elapsed = performance.now() - started;
                draw(Math.min(elapsed, 11999));
                if (elapsed >= 12000) resolve();
                else setTimeout(frame, 1000 / 24);
              }
              frame();
            });
            recorder.stop();
            await finished;
            stream.getTracks().forEach((track) => track.stop());
            const blob = new Blob(chunks, { type: "video/mp4" });
            return await new Promise((resolve) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result.split(",")[1]);
              reader.readAsDataURL(blob);
            });
          },
          {
            title: product.title,
            description: product.description,
            imageSrc: `data:image/png;base64,${image.toString("base64")}`,
          },
        );
        const target = new URL(`public${product.previewVideo}`, root);
        const video = Buffer.from(encoded, "base64");
        await writeFile(target, video);
        console.log(`${product.id}: 720×1280 H.264 MP4, ${video.length} bytes`);
      } finally {
        await page.close();
      }
    }),
  );
  const failures = results.filter((result) => result.status === "rejected");
  if (failures.length)
    throw new AggregateError(
      failures.map((result) => result.reason),
      "Reel generation failed",
    );
} finally {
  await browser.close();
}
