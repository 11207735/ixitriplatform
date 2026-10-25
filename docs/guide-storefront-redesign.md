# Guide storefront: warm-white reference redesign

The October 20, 2026 mobile reference and October 21 laptop reference replace the former brown fixed-width shop. The implementation updates the existing `/r/[referralCode]` route and its shared Admin preview; it does not introduce another storefront route or a phone mockup.

## Interface and responsiveness

The profile contains IXITRI branding, a working globe language button, an overlapping circular portrait, approval badge, available statistics, Like, and Help & FAQ. The selected guide’s saved photograph and description are used when configured. A missing photograph uses the guide’s initial; unavailable statistics display a dash. Existing visit data supplies the Views value. The old reference portrait, follower count, and illustrative ratings are no longer injected into guide profiles.

The featured product uses the current selected product, image, language translation, price, gallery, and assigned guide code. Individual products appear directly in a two-column mobile grid. View All opens the searchable catalog with category and destination filters. There are no storefront collection groups, collection banners, category-navigation cards, or horizontal carousels. Admin collection records remain intact, but are not rendered here.

The layout uses natural vertical flow at 320, 360, 375, 390, 414, 430, and 768px. Grid tracks use `minmax(0, 1fr)` and text wraps. The page has no fixed width, fixed height, outer phone border, or hidden-overflow workaround. From 1024px, a full-width header contains the text-only IXITRI brand, Contact, Star, Preview, and language controls. A portrait sits inside the guide card, with the name, grey bio, statistics, and actions below it. The featured product aligns beside that card; the four-column product grid spans the full row underneath. Desktop content is centered within a 1520px maximum width, with dimensions adapting to laptop screen widths.

The fixed bottom dock contains exactly three actions: Help, Products, and Product previews. On desktop, the header shortcuts replace the dock. Mobile safe-area spacing and reserved bottom page padding keep the final product accessible.

## Scroll transparency

`ShopNavigation` attaches one passive window scroll listener. When the vertical scroll position changes, it sets a DOM data attribute and starts or resets a 240ms idle timer. CSS transitions only the dock container’s background alpha from 100% to 60%, with subtle backdrop blur. The buttons retain their own opaque surfaces. The attribute is removed after scrolling stops, restoring the background. No state updates or layout measurements run during scrolling. Cleanup removes the listener and timer; reduced-motion CSS disables transitions and smooth scrolling.

## Data and purchase behavior

The existing shared browser catalog, ownership, exclusions, selected main product, inactive products, and Admin edits remain supported. Server-projected public products remain supported by the same adapter. Guide names, pictures, descriptions, price/currency, promo code, locale query, product query, and browser history remain connected to existing records.

Like is a device-local preference, preserving the earlier saved Follow choice when available. Guide shops use the user-requested default of 1.6K likes when no count is supplied; toggling Like saves the local preference without creating a backend analytics event. The language selector updates `lang` in the current route; English, French, Spanish, and Arabic are supported, with RTL on Arabic pages. Product translations are used when present.

Ratings are displayed only when the catalog marks them as verified, and the server omits unverified ratings from its public projection. No review values are manufactured from the reference screenshot. Images retain their existing catalog sources, are optimized where supported, and fall back to an illustrative placeholder when unavailable.

Buy retains the product detail flow and referral context. A connected product receives only the existing internal `/out/[productId]?ref=...&lang=...` link when its destination is approved on the server. Local URL edits cannot enable checkout. The guarded outbound route and coupon validation are unchanged. WhatsApp opens only after the user chooses that action; no messages are sent automatically.

## Existing limitations

This repository currently provides demo fixtures and a browser-persisted workspace. It does not contain a connected Supabase catalog, production authentication, or persistent visit/Like tracking. No database schema, credentials, or backend service was added. The Etsy destination and verified-coupon registries are empty, so live checkout remains unavailable until genuine destinations are supplied and approved. Existing sample catalog artwork is preserved instead of replacing product content with the new reference’s example imagery.

## Changed files

| File                                                          | Change                                                                                                        |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `src/features/storefront/components/ixitri-mobile-shop.tsx`   | Live white storefront, individual product cards, dialogs, Like, language and catalog actions                  |
| `src/features/storefront/components/shop-navigation.tsx`      | New three-action dock and scroll-idle behavior                                                                |
| `src/features/storefront/ixitri-shop.css`                     | Responsive white surfaces, shadows, desktop grid, safe-area spacing and reduced-motion styles                 |
| `src/features/storefront/shop-copy.ts`                        | New translated storefront labels                                                                              |
| `src/features/storefront/components/storefront.tsx`           | Existing guide/catalog data adapter, public Etsy links, translations and rating handling                      |
| `src/features/storefront/shop-presentation.ts`                | Shared featured-product selector; removed unused collection presentation helper                               |
| `src/features/storefront/types.ts`, `server.ts`               | Public available-statistics, product metadata and verified-rating projection                                  |
| `src/features/products/artwork.tsx`, `cropped-artwork.tsx`    | Image optimization and missing-image handling                                                                 |
| `src/features/products/catalog.ts`, `guide-shop-defaults.ts`  | Explicit rating verification; removed illustrative default review values                                      |
| `src/features/admin/views/store-design-editor.tsx`            | Removed storefront collection and obsolete follower/motto controls; retained profile and main-product editing |
| `src/features/admin/components/product-form.tsx`              | Preserve verified metadata during existing product edits                                                      |
| `src/features/storefront/components/mobile-guide-shop.tsx`    | Correct legacy preference hydration to satisfy repository lint                                                |
| `tests/ixitri-mobile-shop.spec.ts`                            | Responsive, fixed-dock, transparency, individual catalog, data, language and failure-state checks             |
| `docs/guide-storefront.md`, `docs/ixitri-mobile-component.md` | Updated component and storefront documentation                                                                |

Validation results and screenshots are recorded after running the build, typecheck, lint, and browser checks. Screenshot artifacts use `docs/previews/guide-light-{width}.png`.

## Validation results

- `npm run lint`: passed across the repository.
- `npm run typecheck`: passed.
- `npm run build -- --webpack`: passed.
- Formatting checks for changed implementation and test files: passed.
- 18 targeted Playwright checks passed, covering nine viewport sizes, the three dock actions and scroll transparency, reduced motion, all four languages at 320px, profile data, local guide approval changes, verified ratings, empty catalogs, long titles, image failures, Like persistence, promo and custom-request copying, gallery/history flows, Admin product edits, Admin store design editing, older catalog migration, and Etsy listing/coupon guards. The Admin editor check was rerun successfully after correcting its save-button selector.

Screenshots: [390px mobile](previews/guide-light-390.png), [768px tablet](previews/guide-light-768.png), [1440px desktop](previews/guide-light-1440.png). Additional captures cover 320, 360, 375, 414, 430, and 1024px.
