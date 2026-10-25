# Phase 05 — Editorial marketplace

The public homepage uses a warm ivory editorial introduction, a four-to-five-column masonry catalog (three columns on tablet, two on mobile), and asymmetric digital and artisan collection sections. Five destination collections, the IXITRI story, partner links, and the footer complete the page. Search, category, product type, language, destination, and sorting combine in the client discovery component; collection sections and catalog loading remain server-rendered.

## Catalog and purchases

The public catalog and product detail pages read the canonical sample catalog shared with Admin, the Guide catalog, and referral storefronts. A repository projects safe public merchandising fields without guide commissions or synthetic listing URLs. Catalog metadata supports slugs, featured items, destination tags, image proportions, galleries, translations, languages, prices, and optional promotional prices. Admin edits remain session previews, and no database synchronization is claimed.

Digital product galleries include product mockups and destination illustrations. Physical item descriptions distinguish demo imagery from unverified materials, production, and shipping. Assets were created with the built-in imagegen tool and saved in `public/marketplace`; their prompt set and provenance are documented in `public/marketplace/ASSETS.md`.

Validated approved guide codes travel through homepage cards, details, collection links, and navigation back from guide storefronts. Direct visitors use `/out/[productId]?source=public`, with no assigned guide. Both public and guide outbound branches use the same approved Etsy destination validator. Unconfigured sample listings return an unavailable response and disable purchase actions; guide promotions require existing verified coupon eligibility. No checkout or sales simulation was added.

## Modified source and assets

- `src/app/(public)/page.tsx`
- `src/app/(public)/products/page.tsx`
- `src/app/(public)/products/[slug]/page.tsx` (new)
- `src/app/out/[productId]/route.ts`
- `src/components/layout/site-shell.tsx`
- `src/features/marketplace/card.tsx` (new)
- `src/features/marketplace/context.ts` (new)
- `src/features/marketplace/detail-gallery.tsx` (new)
- `src/features/marketplace/discovery.tsx` (new)
- `src/features/marketplace/language-control.tsx` (new)
- `src/features/marketplace/marketplace.css` (new)
- `src/features/marketplace/referral-link.tsx` (new)
- `src/features/products/catalog.ts`
- `src/features/products/fixtures.ts`
- `src/features/products/repository.ts` (new)
- `src/features/admin/components/product-form.tsx` (preserves catalog metadata on preview edits)
- `src/features/storefront/components/storefront.tsx` (preserves attribution on home links)
- `tests/admin.spec.ts` (updates assertions for the requested homepage redesign)
- `tests/marketplace.spec.ts` (new)
- `public/marketplace/*.png` (11 new demo assets)
- `public/marketplace/ASSETS.md` (new)
- `docs/phase-05-marketplace.md` (this report)

## Validation

TypeScript and ESLint checks pass. The production build uses `npm run build -- --webpack`; the default Turbopack CSS worker encounters an environment restriction opening an internal port. Browser checks cover filtering, sorting, translations, detail galleries, referral preservation, outbound validation, unknown products, image loading, and 1440/768/390-pixel layouts. Existing Admin, Partner, and referral storefront regression tests are retained.

Final browser result: **25 tests passed**, including all Admin, Partner, marketplace, and referral-storefront checks. Responsive screenshots are saved as `test-results/marketplace-1440.png`, `marketplace-768.png`, and `marketplace-390.png`, with matching viewport screenshots. The existing development server at `http://localhost:3000` returns HTTP 200.
