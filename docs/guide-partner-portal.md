# Phase 03 — Guide Partner Portal

The current [guide account, bank detail and message behavior](guide-account-verification.md) supersedes the original bank input and registration limits described in this phase document.

This phase adds a public partner program and a separate guide workspace to the existing Next.js application. Everything is a frontend preview: no authentication, database, Etsy connection, referral recording, evidence verification, ledger writes or payouts are implemented.

## Route and component boundaries

- `/partners`: forest-green/ivory landing page, hypothetical earnings estimator, FAQs and onboarding links.
- `/guide/login`, `/guide/register`: accessible form previews with validation, password visibility and disabled payout illustrations.
- `/guide`: sample overview, five KPIs, interactive 7/30/90-day chart and QR quick actions.
- `/guide/store`: personal store overview, QR sharing and read-only catalog preview.
- `/guide/products`: shared digital/physical product catalog, collection/language/search filters, details and product referral links.
- `/guide/qr`: real QR generation, copy/share, PNG downloads and printable tourist card.
- `/guide/wallet`: fixed demo balances, transaction status illustrations, masked payment preferences and non-persistent payout request preview.
- `/guide/profile`: editable sample form, readonly guide identifiers, conditional masked payout illustrations and preview-only Save/Cancel.

The root layout supplies metadata and global Tailwind styles. `(public)` retains the navy tourist site; `admin` retains its independent dashboard. `guide/layout.tsx` supplies only the scoped `.partner-app` theme. Guide `(portal)` uses `GuideShell` while `(auth)` uses the partner public shell. The partner landing page shares that public shell. No guide page inherits the navy tourist header/footer.

Server pages compose the views. Client components handle navigation drawers, native dialogs, charts, form validation, filters, clipboard/share and canvas downloads. Styles use forest-green, mint and off-white tokens scoped to the partner theme. No new state management library or chart library is needed. Lucide icons and Tailwind utilities remain part of the existing stack.

`src/features/guides/types.ts` reuses existing Money, Guide, CommissionStatus, CouponStatus, PayoutRequest and code-registry contracts. It adds GuideProfile, GuideRegistrationDraft, GuideApprovalStatus, GuideReferralCode, GuidePromoCode, GuidePayoutMethod, MaskedPayoutDetails, GuideDashboardMetrics, GuideCommissionTransaction, GuidePayoutRequest and GuideProductCatalogItem. Registration drafts intentionally exclude passwords and raw payout identifiers. Types describe boundaries; they do not enforce production security or uniqueness.

## Shared fixtures

`src/features/products/catalog.ts` is the canonical admin/guide demo product definition: ID, title, description, artwork, category, normal/promo-reference prices, language availability, configured commission and status. Existing admin IDs and prices are retained. Agafay and Ourika examples are added. Admin types alias this contract and the product form supports its categories. Public display prices also reuse the catalog; product-specific referral previews use the selected canonical product.

Admin session edits remain local to the admin provider and reset on reload; they do not publish to other pages. A future authenticated catalog service must replace fixture imports for all consumers together. Language tags indicate illustrative product availability; the guide interface remains English and header selection previews a preference only. Existing tourist pages retain EN/FR/AR behavior.

The partner identity and lifetime wallet snapshot reuse the first admin demo guide (`GUIDE_ABDE`). It is a sample, not a reserved production code. The 90-day chart is an independent recent traffic pattern ending October 10, 2026. Transaction rows and last-payout history are status illustrations rather than the complete ledger behind those fixed balances. They must never be summed by the client to establish authoritative earnings.

## QR and tourist journey

The `qrcode` library encodes `window.location.origin + /r/GUIDE_ABDE`, with a four-module quiet zone and medium error correction. The QR never points directly to Etsy. The standalone download is a 512×512 PNG; the printable card is a 1200×1700 PNG with sample identity, matching code, tourist instructions and an unverified-coupon notice. Browser print uses an isolated card layout. Clipboard fallback explains manual copying; sharing uses Web Share when available and clipboard otherwise.

The browser origin deliberately targets the actual running preview. A localhost QR works only on that computer. A public deployment origin and server-assigned guide identity are required before real tourist sharing. `NEXT_PUBLIC_APP_URL` remains a documented future origin setting; it does not override the actual preview QR.

Product referral links add `?product=IX-P101` to the IXITRI route. Unknown/inactive product selections return 404. Language switching preserves the product selection. Purchase controls remain disabled until safe Etsy destinations and tracking are implemented.

A saved promo identifier never creates an Etsy coupon. Every demo coupon remains unverified. A $1 discount is described only conditionally on existence and applicability; promotional display references do not alter Etsy checkout. Commission amounts, typically USD 300 or 500 minor units per eligible line, are separate from any tourist discount. Traffic never establishes sales.

## Preview security

Use made-up credentials only. Password inputs are uncontrolled, have no submitted form name, and are read transiently only for local validation. They never enter React mock state, registration drafts, logs, browser storage or network requests; both password inputs clear after validation. Visibility state contains only a boolean. A validated preview does not create an application or sign in a user.

Payout details are disabled, non-sensitive illustrations. Full RIB and mobile wallet identifiers cannot be entered or saved. Only masked synthetic destination information appears in wallet/profile views. Profile validation does not update the sample account; Cancel restores fixtures. Payout request validation does not submit, save, reserve, debit or credit funds. No localStorage/sessionStorage persistence is introduced.

These routes are public previews. A future server must authenticate guides, authorize every guide data read/write, enforce administrator-only approvals, protect sensitive destinations and prevent private fields from reaching tourists. Client validation and readonly inputs cannot substitute for backend enforcement.

## Future onboarding and accounting

1. Secure Supabase Auth submission creates a pending guide application. Keep credential requests separate from the noncredential profile draft.
2. An administrator verifies and approves the guide through a server-authorized, audited workflow.
3. The server allocates a normalized immutable guide code and permanently reserves its ownership. Enforce uniqueness in a reviewed future migration; retired codes cannot be reassigned. Controlled code changes preserve history.
4. Associate the matching Etsy promo identifier. Separately configure the coupon in a supported Etsy workflow, then verify shop, listings, applicability and expiry before enabling discount claims.
5. Record privacy-conscious referral visits and outbound clicks on the server. Purchase happens only on Etsy.
6. Reconcile authentic Etsy order evidence containing shop/order/line IDs and applied coupon with the historical code registry. Typed claims alone cannot verify an order. Enforce one attributed guide per order and idempotency per shop/order/line.
7. Append immutable pending commissions with a versioned policy snapshot and integer minor-unit amounts. Apply settlement and refund/cancellation/dispute review before availability. Adjust with reversing entries.
8. Derive guide wallet projections on the trusted server per currency. Secure payout destinations separately, mask server responses, and authorize changes.
9. Create idempotent payout requests with atomic available-balance reservation and administrative review. Month-end is a review window, never an automatic payment guarantee.

See [architecture](architecture.md) and [sales reconciliation](sales-reconciliation.md) for database invariants, evidence, audit, ledger and settlement details. No SQL, live API integration or financial persistence is included in this phase.

## Validation

Run lint, strict TypeScript, production build and formatting checks. Browser tests cover partner and guide navigation, estimator, credential/payout boundaries, chart ranges, QR decoding for both PNG downloads, print visibility, shared catalog/product referral links, non-mutating payout/profile previews, responsive layouts and existing admin behavior.

```sh
npm run lint
npm run typecheck
npm run build
npm run format:check
PLAYWRIGHT_USE_SYSTEM_CHROME=1 npm run test:e2e
```

The browser suite uses an isolated production server on port 3100. Use `npm run test:e2e` after installing Playwright Chromium on a supported system. Screenshots/traces are ignored local artifacts under `test-results/`.

## Digital & physical storefront follow-up

The referral route is now an independent boutique storefront with guide-preferred EN/FR/ES and retained Arabic URLs, rather than the navy landing preview. Both approved sample guides resolve from the guide registry. Central product contracts now include physical/neutral-language items, image metadata and timestamps. My Store appears in guide navigation, the avatar dropdown and Profile Settings; `/guide/store` provides sharing and sample analytics. The QR destination remains unchanged. See [storefront update](guide-storefront.md) for safe public projections, discount gates and the new validated `/out` Route Handler. No genuine destination is configured, so purchase controls remain unavailable.
