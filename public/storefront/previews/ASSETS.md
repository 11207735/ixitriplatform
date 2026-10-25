# Product preview reels

The four MP4 files are 12-second, silent, 720 × 1280 (9:16) H.264 videos. They animate the existing matching product artwork from `public/storefront/luxury/`, showing the full design and two detail views. Titles and descriptions come from `src/features/products/guide-shop-defaults.ts`. They illustrate the current sample catalog; they do not introduce new product files or included-content claims.

Regenerate them with `node scripts/generate-product-reels.mjs` using the installed Playwright package and system Google Chrome. Generation uses local assets and Canvas/MediaRecorder; it requires no external media service.

- `morocco-scrapbook.mp4`: `morocco-scrapbook-cover.png`
- `morocco-gifts.mp4`: `gifts.png`
- `morocco-journals.mp4`: `journals.png`
- `morocco-instagram.mp4`: `instagram-posts.png`
