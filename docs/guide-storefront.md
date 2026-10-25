# Guide digital & physical storefront system

The personal storefront extends the existing frontend preview. No Supabase, authentication, Etsy API, referral persistence, commission writes or payment integration is added. A guide storefront is public product presentation; purchases remain exclusively on Etsy.

## Public experience and routes

`/r/[referralCode]` belongs to the independent `(storefront)` route group. Approved shops now use the warm-white reference design with soft raised cards, an overlapping profile picture, a featured product, and individual product cards. Mobile has two product columns and natural vertical scrolling without horizontal overflow. From 1024px, the laptop reference uses a full-width IXITRI header with Contact, Star, Preview, and language controls. The profile sits beside the featured product, with likes and views below the bio; a full-width four-column product grid follows. On smaller screens, a fixed three-button dock opens Help, Products, and Product previews; it fades to a 60% background during actual scrolling and restores its opacity after scrolling stops.

Actual guide identity, configured profile photography and description, visit counts, selected products, prices, galleries, and assigned promo codes come from existing data. Guide shops default to the requested 1.6K likes when no like count is supplied. Other unknown statistics display a dash and missing photos use an initial. Ratings require explicit verification. The shared Admin catalog and older-workspace seed migration remain intact. Collection groups and category tiles are no longer rendered in guide storefronts.

See [current redesign details, changed files, and limitations](guide-storefront-redesign.md).

Products created in Admin’s main Products page are shared across guide shops in the same browser workspace, including products saved before this behavior was added. New products default to Active; existing products retain their saved status, and switching a product to Inactive hides it. Guide-owned products remain specific to their owner; per-shop exclusions still apply. Shop tabs subscribe to browser storage updates, so a newly saved active shared product appears on the main page without reopening the shop. This remains a local preview: cross-browser and cross-device publishing requires persistent backend storage.

Like is stored per guide on this device, preserving earlier local Follow preferences when present. Help opens a native dialog with FAQs, a copyable custom-design brief, and an optional WhatsApp Business contact. The user-supplied WhatsApp Business contact (`212720192937`) is configured in `src/config/ixitri-shop.ts` and can be overridden through component props. Buy opens a full product page inspired by the supplied Marrakech reference: scenic background, glass controls, product artwork, title and description, rating when provided, product features, and an orange Buy on Etsy button. The `view=product` query preserves the product, guide, and language across reloads, sharing, and browser history. Save persists per guide/product on this device; Share uses native sharing or copies the page URL. The product page fills the dynamic viewport without scrolling: artwork shrinks to the available height, and short landscape screens use a compact two-column layout with the purchase button visible. Returning to the guide shop restores its normal scrolling. Approved Etsy destinations continue using the guarded outbound route; unconfigured products show a disabled Etsy action until a genuine listing is supplied. Preview opens a single 9:16 reel player sized to the available viewport. It starts with the featured product’s video, plays muted with native controls, and offers product buttons to switch videos. Switching or closing the dialog unmounts the previous video. Four local 12-second MP4s show the default products’ existing artwork and details; Admin’s Product preview video field accepts a direct HTTPS video URL or local MP4/WebM/MOV path. Older saved defaults inherit their matching reel; explicitly clearing the field disables it. Products without video show an empty state, and failed loads show a localized message. See `public/storefront/previews/ASSETS.md` for sources and regeneration.

Pending/suspended guides retain their inactive-store screens, and unknown guide/product IDs retain 404 responses. No external message, subscription backend, payment, or coupon activation is created by the UI.

Approved shops remain visible when their assigned catalog is empty: the guide profile, navigation and Help panel stay available alongside “Products coming soon,” with checkout disabled. This also applies to newly approved local guide previews. The local preview notice precedes the shop; navigation uses the laptop header or fixed mobile dock according to screen width.

Older browser catalogs may lack a seeded product that remains explicitly assigned to a guide shop. Shop resolution restores that assigned product from the canonical fixtures. Saved product edits, inactive status, exclusions and removed assignments take priority; products from another guide are never restored through this fallback.

## Component documentation and verification

See [component usage and props](ixitri-mobile-component.md). Browser tests cover the reference canvas, scrolling at phone and desktop sizes, default-catalog migration and Admin edits, all four navigation actions, category/destination filters, profile-specific Follow state, promo copying, custom request copying, gallery previews, route eligibility, private-field boundaries, and existing admin shop isolation. Screenshot artifacts live in `docs/previews/ixitri-luxury-*.png`.

## Central catalog and permissions

`src/features/products/catalog.ts` remains the single canonical demo catalog. The model adds `productType`, structured image reference/provenance, optional translations and creation/update timestamps. Prices and guide commissions use existing Money contracts with integer minor units and explicit currency. Etsy listing URL/ID and promotional reference price can be null until configured.

Eight existing digital products retain their IDs and financial fixture settings. Three explicitly illustrative physical items add leather accessories, ceramics/gifts and textiles. The active catalog is projected into every approved store, with language visibility rules applied. No per-guide product records are created.

Admin product management supports digital/physical selection, categories, prices, commission, optional Etsy URL/ID, language availability, image references and provenance. Digital products require at least one language; physical products can be neutral. Local image paths or approved HTTPS image CDN references are accepted. Remote references bypass server image optimization, avoiding arbitrary server-side image fetches; image failures use local artwork. Secure uploads are deferred. Saving/toggling a product records its demo update timestamp; timestamps remain sample/local values rather than durable audit records.

Guide catalogs and `/guide/store` are read-only and display configured commission examples. Guides may view/copy/share products but have no catalog mutation controls. The admin session provider still resets on reload. Its local edits do not publish to the server fixture source. **Automatic synchronization is preview-only:** all stores read the same central fixture definitions; live publishing across sessions requires future authorized persistent catalog storage. No browser store is treated as trusted catalog or financial state.

## My Store and guide sharing

My Store appears in the sidebar, native avatar/profile dropdown and Profile Settings. Each direct link derives from the current demo guide’s assigned readonly code, with approved status and matching promo code checks. Store & sharing opens `/guide/store`. Request parameters such as `accountId` or `ref` cannot select another guide identity within the portal. Future production code must replace the browser-selected demo identity with an authenticated server-owned guide profile.

`/guide/store` contains View My Store as the primary action, guide identity/status/language, store QR and URL, copy/share, printable downloads, Preview Store as Tourist, five explicitly demo performance cards and a read-only preview of products visible in the default language. These use the browser workspace’s selected guide and assigned catalog, matching navigation and `/guide/qr`; locally created guides use their local preview route. Unapproved guides have no active store-sharing controls. Visits and outbound-click history are separate from illustrative verified sales/earnings. Click-through rate is traffic arithmetic, never a purchase verification signal.

The existing QR generator still encodes the browser-origin `/r/GUIDE_ABDE` storefront URL. Its four-module quiet zone and medium error correction are retained. The standalone 512×512 PNG and 1200×1700 printable card now describe digital memories and artisan finds; both include sample identity and unverified-coupon instructions. Localhost cards only work on that computer. A publicly deployed origin and server-assigned production guide code are required before real tourist sharing.

## Public data boundary

`src/features/storefront/server.ts` is server-only and explicitly projects public guide/product fields. It never passes private guide emails, wallet amounts, payout identifiers, commission policies or commission amounts to the tourist client. Client components import only public contracts, dictionaries, image rendering and pure filtering rules. The whole admin/guide catalog is not imported into the tourist component bundle.

All public products contain base display price, optional **verified** promotional price, image, type, languages/translations and availability. Unverified promotional reference prices stay in guide/admin previews and are omitted from tourist data. A public page’s safety does not depend on hiding a commission field with CSS.

## Controlled Etsy redirect and discount gates

`/out/[productId]?ref=GUIDE_ABDE&lang=en` is a GET Route Handler. It validates product ID, one referral value, active product, registered guide and approved guide status. Only `ref` and optional `lang` query parameters are accepted; a destination, redirect URL or repeated referral cannot override the server’s destination.

The server resolves the exact product Etsy URL only when it matches the independently approved destination registry in `src/config/etsy.ts`. It rejects HTTP, non-Etsy/lookalike hosts, credentials, nonstandard ports, invalid listing paths, mismatched listing IDs, query parameters and fragments. It sends a 307 server redirect for an approved destination. Product links use a normal internal `/out/...` anchor with `target="_blank"` and `rel="noopener noreferrer"`, allowing a new Etsy tab when real listings are configured.

**No real Etsy listing destinations have been supplied.** Existing synthetic URLs remain disabled, new physical URLs are null, and the approval registry is empty. Tourist Etsy controls show “listing not connected.” Direct valid preview requests to `/out` return a localized 503 page linking back to the same product/language, with no external redirect. Ineligible guide requests return 403; unknown/inactive records return 404; malformed query shape returns 400. All responses use no-store and explicitly indicate tracking is unavailable. No click counter or sale is persisted or incremented.

The coupon registry is also empty. A $1-off banner appears only when the server projects an applicable verified USD 100-minor-unit discount for currently shown products. The guard requires an approved destination, matching guide code and listing, verified/active status, shop ID, evidence reference, valid verification/activation/expiry dates and a consistent currency/discount/promo price. A saved product reference price, code or manually typed note cannot activate the coupon. User-facing product discount prices are absent until these checks pass.

These gates prepare the flow; populating configuration must follow authentic Etsy listing/coupon verification. An actual admin reconciliation backend must enforce evidence authenticity and role authorization. QR scans, clicks and discounts never create commissions.

```mermaid
flowchart LR
  QR[Guide store QR] --> Store[Public guide storefront]
  Catalog[Central active catalog] --> Store
  Store --> Out[Validated IXITRI outbound route]
  Out -->|Guide and product eligible, exact destination approved| Etsy[Corresponding Etsy listing]
  Out -->|Preview destination unavailable| Hold[Localized unavailable page]
  Etsy --> Evidence[Authentic order evidence]
  Evidence --> Review[Future admin reconciliation]
  Review --> Ledger[Future pending commission ledger]
```

## Photography

`public/storefront/artisan-collection.png` is one AI-generated editorial still-life asset, retained in the physical product catalog. It depicts illustrative leather, ceramic and textile examples, not actual Etsy merchandise. See [asset provenance and exact generation prompt](../public/storefront/ASSETS.md). The existing digital cover artwork remains labeled illustrative. The desktop About IXITRI section reuses the existing `/marketplace/ixitri-studio.png` asset. No remote image request is needed for the seeded collection.

## Remaining backend tasks

- Implement Supabase Auth, approved-guide identity/authorization and private data access.
- Enforce permanent normalized code ownership/uniqueness with controlled audited historical changes.
- Implement authorized central catalog publishing, localization, secure uploads and archive rules.
- Supply and independently approve genuine Etsy destinations and authentic coupon applicability evidence.
- Record privacy-conscious store visits and outbound events on the server before validated redirects; define retention and consent requirements.
- Reconcile authentic shop/order/line IDs and applied promo code; enforce one guide per order and line-item idempotency.
- Append immutable pending commissions, settlement/refund/dispute reviews and reversals; derive wallets per currency on the server.
- Implement secure payout destinations, idempotent atomic reservations and reviewed payouts in a later phase.

See [architecture](architecture.md), [Guide Partner Portal](guide-partner-portal.md) and [sales reconciliation](sales-reconciliation.md) for unchanged security and accounting invariants.

## Changed files

| Area                | Files                                                                                                                                                                                                                                               |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes              | New `src/app/(storefront)/layout.tsx`, `src/app/(storefront)/r/[referralCode]/page.tsx` (replaces the old public-group referral page), `src/app/out/[productId]/route.ts`, `src/app/guide/(portal)/store/page.tsx`                                  |
| Contracts/catalog   | `src/domain/types.ts`, `src/features/products/catalog.ts`, `fixtures.ts`; new `images.ts`, `product-image.tsx`                                                                                                                                      |
| Admin               | `src/features/admin/components/product-form.tsx`, `product-cover.tsx`, `src/features/admin/views/products.tsx`, `demo-context.tsx`                                                                                                                  |
| Guide               | `src/features/guides/navigation.ts`, `components/guide-shell.tsx`, `components/qr-tools.tsx`, `views/catalog.tsx`, `views/profile.tsx`; new `store-links.ts`, `components/my-store-menu-item.tsx`, `components/profile-menu.tsx`, `views/store.tsx` |
| Tourist feature     | New `src/features/storefront/types.ts`, `rules.ts`, `server.ts`, `messages.ts`, `storefront.css`, `components/storefront.tsx`, `components/storefront-controls.tsx`; new `src/config/etsy.ts`                                                       |
| Styling/assets      | `src/features/partners/partner.css`; new `public/storefront/artisan-collection.png`, `ASSETS.md`                                                                                                                                                    |
| Documentation/tests | `README.md`, `docs/architecture.md`, `docs/guide-partner-portal.md`, this document; `tests/admin.spec.ts`, `tests/partners.spec.ts`, new `tests/storefront.spec.ts`                                                                                 |

No database migrations, credentials, external account changes or new application dependencies are introduced.
