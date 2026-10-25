# IXITRI reference homepage redesign

The homepage follows the supplied Paperwild composition, with the announcement bar omitted: navigation, editorial hero, benefits strip, seven category circles, six New & Noteworthy cards, split About section, dark olive Edit, community preview, and chocolate footer. Public styles are isolated from Admin, Guide, Partner, and referral storefront layouts.

## Shared catalog and routes

All cards and browsing pages use `getPublicProducts()` from the existing repository. Product IDs, titles, prices, currencies, assets, public visibility, and Etsy policy remain unchanged. There are seven public digital records and three actual featured records. The dark Edit displays those three featured records.

Primary routes: `/about`, `/digital-products`, `/physical-products`, `/canva-templates`, `/activities`.

Category routes: `/categories/scrapbooks`, `/categories/gifts`, `/categories/clothing`, `/categories/journal-templates`, `/categories/instagram-stories`, `/categories/instagram-posts`, `/categories/canva-templates`.

Mappings live in `src/features/marketplace/categories.ts`. Scrapbooks reuse `Scrapbook Styles`; Clothing reuses `T-shirt Designs` and `Hoodie Designs` and explicitly describes downloadable artwork. Journal Templates maps the existing `IX-P302` printable journal kit. Stories and Posts retain their canonical category identifiers. Gifts maps `Artisan Home & Gifts`, but no matching record is public. There are no public physical records. Canva compatibility is unspecified in existing records, so Canva pages are empty until compatible records are configured; social templates are not falsely relabeled as Canva products.

Support routes: `/contact`, `/faq`, `/privacy`, `/terms`. Contact reuses the Admin's configured support email. Policy pages clearly state their preview status and explain existing behavior. No configured social profiles exist, so no social URLs were fabricated.

Referral context is carried through new browsing links and validated by the existing server on product pages. The existing `/products` search, filters, sorting, localization, product details, outbound routes, and approval policy are retained. Search is reached through `/products#market-search`. Admin homepage copy and wordmark customization remain connected.

Newsletter submissions validate email locally and report that no subscription occurred. No backend, coupons, live tours, bookings, checkout, or cart were added.

## Modified files

- `src/app/(public)/page.tsx`: reference homepage entry point.
- `src/app/(public)/about`, `digital-products`, `physical-products`, `canva-templates`, `activities`, `categories/[slug]`, and `[information]`: independent browsing and support pages.
- `src/components/layout/site-shell.tsx`: shared navigation, branding, and footer.
- `src/features/marketplace/editorial-home.tsx`, `editorial-card.tsx`, `editorial.css`, `botanical.tsx`, and `newsletter.tsx`: homepage sections, product presentation, decoration, and newsletter preview.
- `src/features/marketplace/categories.ts`, `browse-page.tsx`, `support-contact.tsx`, and `mobile-navigation.tsx`: category mappings, shared browsing, configured contact information, and mobile navigation.
- `src/features/marketplace/referral-link.tsx`, `language-control.tsx`, and `discovery.tsx`: preserve context across new routes and maintain catalog filters.
- `src/features/platform/home-intro.tsx` and `store.ts`: reference hero copy with existing Admin customization.
- `src/app/(public)/products/[slug]/page.tsx`: return directly to the independent catalog with referral/language context.
- `public/marketplace/ixitri-editorial-hero.png`, `ixitri-studio.png`, and `ASSETS.md`: documented illustrative editorial assets.
- `tests/marketplace.spec.ts`, `tests/admin.spec.ts`, and `scripts/preview-homepage.mjs`: navigation, catalog/referral, responsive, and screenshot verification.

## Imagery

Existing product preview assets are unchanged. Two additional editorial assets were generated with the built-in imagegen tool, copied into `public/marketplace`, and documented with exact prompts in `public/marketplace/ASSETS.md`. They are labeled illustrative on the site and do not claim to show a real studio or live merchandise. The attached reference is not used as a website asset.

## Validation

- `npm run typecheck`: passed.
- `npm run lint`: passed after final edits.
- `npm run build -- --webpack`: passed, including production compilation, TypeScript, and page generation. The default Turbopack build hit a local CSS-worker port restriction even after a permission-enabled retry; Webpack validated the production application successfully.
- Browser verification: all 32 unique regression tests passed across the full suite and targeted reruns. The full run passed 29; reruns confirmed the updated homepage assertion, referral/language navigation with the existing product-language restrictions, readable tablet form controls, and category links while Next.js streams hidden fallback markup.
- Screenshots reviewed at 1440, 768, 390, and 320 pixels. No horizontal overflow or browser runtime errors were observed on the new pages. The existing mobile route sweep also passed at 320, 390, 430, and 768 pixels.
- Retained full-page screenshots: `docs/previews/ixitri-homepage-1440.png` and `docs/previews/ixitri-homepage-390.png`.
