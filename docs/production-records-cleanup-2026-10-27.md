# IXITRI production records cleanup — 2026-10-27

Implemented on `cloudflare-setup` for review. The working tree already contained a substantial part of the fixture extraction at the start of this request; this report describes the combined cleanup and the remaining gaps completed during this pass.

## Root causes

- Admin Overview and analytics imported generated traffic series, fixed KPI totals, percentage changes and conversion rates from production fixture modules.
- Etsy Orders initialized component state from `demoOrders`; changing a review affected that page rather than a persisted review queue.
- The initial platform state and browser storage reader seeded example products, guides, audit entries and transfers. The first authenticated Admin connection could upload browser state when the server revision was one.
- Public catalog/storefront fallbacks, hardcoded product presentation overrides, example ratings, social counts and preview branding survived outside the Admin Overview.
- The existing manual sale action was authenticated and idempotent, but did not require a purchase evidence reference or explicit review attestation.

## Dashboard and public data

- Production defaults contain empty business collections. No production source imports test fixtures.
- Admin loads `/api/admin/platform` after authentication and waits for the shared snapshot before rendering records. Startup never promotes browser data into the shared snapshot, including revision one. The old browser demo key is ignored and left untouched.
- Overview, sales reports, CSV downloads and chart history aggregate saved `saleConfirmations`: sale quantities and the commission amount recorded at confirmation time, grouped by currency and Casablanca business dates. Currency totals are never converted or mixed.
- Empty histories render empty states. Referral visits, Etsy clicks and conversion reporting remain explicitly unavailable; missing event tracking never appears as a measured zero or fabricated trend.
- Guide dashboards use their authenticated private projection, saved confirmations, wallet balances and transfers. Existing financial balances are retained; this change does not infer or erase historical balances.
- Products and shops read the saved shared catalog. Public projections exclude private guide accounts, messages, order reviews and purchase evidence. Verified ratings appear only when explicitly marked verified on a saved product; automatic rating, follower and view-count fallbacks have been removed.
- Existing dashboard styling, cards, icons, colors, chart classes and responsive styles are reused. Production workspace and catalog wording no longer describes saved records as demo activity. Legitimate image provenance, unconnected features and Etsy limitations remain disclosed.

## Orders and manual verification

- `/admin/etsy-orders` loads optional `orderReviews` from the existing platform snapshot, alongside actual `saleConfirmations`. An empty queue displays **No Etsy orders recorded yet**.
- The order form persists reviews through the authenticated, same-origin `/api/admin/orders` API. Records include the shop/order/line IDs, actual entered order amount, product, guide code, purchase date and evidence reference. New reviews always start as `awaiting_evidence`, regardless of any status sent by a client.
- Review decisions require a written reason and a current update timestamp. `verified` additionally requires an explicit administrator attestation that authentic purchase evidence was reviewed. Decisions and timestamps enter the audit history. Duplicate shop/order records and stale decisions are rejected.
- Review creation and status changes never create a commission. Confirming a sale is a separate action, now requiring a purchase evidence reference and explicit administrator authorization before a new confirmation can credit earnings.
- Existing sale idempotency, duplicate-reference checks, commission snapshots, currency boundaries, correction safeguards, authentication and origin checks remain active. Existing confirmations without the newly added evidence metadata remain readable and are not relabeled as automatically Etsy-verified.
- Purchase evidence metadata is restricted to Admin; private guide snapshots strip it. Evidence file uploads and automatic Etsy order import/verification are not connected. The system records a manual review attestation; it cannot independently authenticate a receipt against Etsy.

## Production data safety

Implementation and pre-commit review performed no deployment, remote database command, migration, data import, credential update or secret change. Publishing this patch is limited to a Git commit and push to `origin/cloudflare-setup`. The live Cloudflare D1 database and its snapshot were not accessed or modified. Therefore Marrakech Scrapbook (`IX-P001`) and all other existing live records were left untouched.

No database initialization, SQL adapter, migration or chunk-storage implementation was changed. New optional snapshot fields require no migration. Regression tests persist an explicitly constructed `IX-P001` test record and verify that its price, commission, image and Etsy URL survive chunked saves and reads without reseeding. This is a local preservation test, not a claim that live data was inspected.

## Verification

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run test:database` | Passed: 16 passed, 10 skipped by the existing unsupported-workerd-host guard |
| `PLAYWRIGHT_USE_SYSTEM_CHROME=1 npm run test:shared` | Passed: all 34 tests, including 4 new production-record regressions |
| `npm run build -- --webpack` | Passed; final application sources compiled and typechecked |
| `npm run build:vinext` | Blocked before application compilation: installed workerd requires macOS 13.5+; this host reports macOS 12 to the runtime |
| `git diff --check` | Passed |

The shared test server uses its configured disposable `test-results/shared-<pid>.sqlite` file and test-only credentials. Installed Chrome was used because bundled Playwright Chromium is absent. The server required approved local-port access outside the sandbox. The final successful suites ran sequentially; an earlier concurrent run lost Playwright trace files because both suites use `test-results`, which was corrected by the sequential rerun. Generated tracked screenshots and Next type declarations were restored after verification.

D1/Workers runtime tests and the vinext build must still run on a supported Linux/macOS host. No host checks or security checks were disabled to obtain a passing result.

## Remaining integrations and limits

- Persisted referral visit and Etsy outbound click events are not implemented; traffic histories, conversion rates and percentage changes cannot be reported.
- Automatic Etsy verification/import and protected receipt uploads remain unconnected. Approval depends on an authorized human reviewing authentic evidence held outside this form.
- Product Etsy destinations and coupons still require their existing separate approval/configuration. No existing product URLs or configuration secrets were changed.
- Existing saved records were preserved without a content-based purge. This patch removes fixture initialization and interface fallbacks; it does not guess which historical persisted records are genuine.
- Broader legacy preview E2E specifications outside the requested database/shared suites were not run. Some still assert removed demo labels, synthetic chart controls or the old browser demo key; those assertions need a separate migration to the real-record flows. The retained fixtures are available under `tests/fixtures` and are explicitly injected by the database/shared tests.

## Review file inventory

The commit request referred to 16 modified files; the actual cleanup inventory contains 116 paths, including the pre-existing fixture extraction, application changes, tests and this report. Every listed file was reviewed, including comparison of moved fixtures against their original contents. No authentication configuration, environment file, credential, Cloudflare secret, migration, database adapter, local snapshot or generated build output is included. The repository's push workflow (`.github/workflows/cloudflare-build.yml`) only runs tests and builds; it contains no deployment step. The pre-existing D1 rehearsal document and generated screenshots/type declarations are excluded.

- `package-lock.json`
- `package.json`
- `scripts/generate-product-reels.mjs`
- `src/app/(public)/[information]/page.tsx`
- `src/app/(public)/about/page.tsx`
- `src/app/(public)/collections/[id]/page.tsx`
- `src/app/(public)/layout.tsx`
- `src/app/(public)/products/[slug]/page.tsx`
- `src/app/(public)/products/page.tsx`
- `src/app/(storefront)/preview/ixitri/page.tsx`
- `src/app/(storefront)/preview/shops/[id]/edit/page.tsx`
- `src/app/(storefront)/preview/shops/[id]/page.tsx`
- `src/app/(storefront)/r/[referralCode]/page.tsx`
- `src/app/api/admin/orders/route.ts`
- `src/app/guide/(portal)/layout.tsx`
- `src/app/out/[productId]/route.ts`
- `src/components/layout/site-shell.tsx`
- `src/features/admin/admin-context.tsx`
- `src/features/admin/components/admin-header.tsx`
- `src/features/admin/components/admin-shell.tsx`
- `src/features/admin/components/admin-sidebar.tsx`
- `src/features/admin/components/analytics-chart.tsx`
- `src/features/admin/components/confirmed-sale-orders.tsx`
- `src/features/admin/components/data-table.tsx`
- `src/features/admin/components/export.ts`
- `src/features/admin/components/order-reconciliation-form.tsx`
- `src/features/admin/components/performance-panel.tsx`
- `src/features/admin/components/primitives.tsx`
- `src/features/admin/components/product-commission-form.tsx`
- `src/features/admin/components/product-form.tsx`
- `src/features/admin/components/stat-card.tsx`
- `src/features/admin/demo-context.tsx`
- `src/features/admin/fixtures.ts`
- `src/features/admin/views/analytics.tsx`
- `src/features/admin/views/bank-transfers.tsx`
- `src/features/admin/views/confirm-sales.tsx`
- `src/features/admin/views/finances.tsx`
- `src/features/admin/views/guide-accounts.tsx`
- `src/features/admin/views/guide-wallets.tsx`
- `src/features/admin/views/guides.tsx`
- `src/features/admin/views/orders.tsx`
- `src/features/admin/views/overview.tsx`
- `src/features/admin/views/platform.tsx`
- `src/features/admin/views/products.tsx`
- `src/features/admin/views/promo-codes.tsx`
- `src/features/admin/views/shop-management.tsx`
- `src/features/admin/views/store-design-editor.tsx`
- `src/features/admin/views/system.tsx`
- `src/features/guides/components/my-store-menu-item.tsx`
- `src/features/guides/components/performance-chart.tsx`
- `src/features/guides/components/profile-menu.tsx`
- `src/features/guides/components/qr-tools.tsx`
- `src/features/guides/fixtures.ts`
- `src/features/guides/shared-server.ts`
- `src/features/guides/store-links.ts`
- `src/features/guides/views/catalog.tsx`
- `src/features/guides/views/overview.tsx`
- `src/features/guides/views/profile.tsx`
- `src/features/guides/views/store.tsx`
- `src/features/marketplace/browse-page.tsx`
- `src/features/marketplace/card.tsx`
- `src/features/marketplace/context.ts`
- `src/features/marketplace/detail-gallery.tsx`
- `src/features/marketplace/discovery.tsx`
- `src/features/partners/components/auth-form.tsx`
- `src/features/partners/components/primitives.tsx`
- `src/features/partners/components/public-shell.tsx`
- `src/features/platform/guide-card.tsx`
- `src/features/platform/guide-updates.tsx`
- `src/features/platform/initial-state.ts`
- `src/features/platform/order-reviews.ts`
- `src/features/platform/public-context.tsx`
- `src/features/platform/public-server.ts`
- `src/features/platform/reporting.ts`
- `src/features/platform/sale-confirmations.ts`
- `src/features/platform/store.ts`
- `src/features/platform/transfer-fixtures.ts`
- `src/features/platform/validate-state.ts`
- `src/features/products/catalog.ts`
- `src/features/products/fixtures.ts`
- `src/features/products/guide-shop-defaults.ts`
- `src/features/products/preview-video.ts`
- `src/features/products/product-card.tsx`
- `src/features/products/repository.ts`
- `src/features/storefront/components/ixitri-mobile-shop.tsx`
- `src/features/storefront/components/mobile-guide-shop.tsx`
- `src/features/storefront/components/storefront.tsx`
- `src/features/storefront/messages.ts`
- `src/features/storefront/server.ts`
- `tests/admin.spec.ts`
- `tests/confirmed-sales-progress.spec.ts`
- `tests/database/empty-platform.spec.tsx`
- `tests/database/persistence.spec.ts`
- `tests/fixtures/admin.ts`
- `tests/fixtures/catalog.ts`
- `tests/fixtures/guide-shop-defaults.ts`
- `tests/fixtures/guides.ts`
- `tests/fixtures/platform.ts`
- `tests/fixtures/products.ts`
- `tests/fixtures/purchase-evidence.ts`
- `tests/fixtures/transfers.ts`
- `tests/guide-store.spec.ts`
- `tests/marketplace.spec.ts`
- `tests/partners.spec.ts`
- `tests/shared-guide-shop.spec.ts`
- `tests/shared/catalog-profile.spec.ts`
- `tests/shared/guide-account-recovery.spec.ts`
- `tests/shared/guide-onboarding.spec.ts`
- `tests/shared/guide-password-login.spec.ts`
- `tests/shared/guide-sync.spec.ts`
- `tests/shared/production-records.spec.ts`
- `tests/shared/sale-confirmations.spec.ts`
- `tests/shared/storage-boundaries.spec.ts`
- `tests/store-design-editor.spec.ts`
- `tests/storefront.spec.ts`

- `docs/production-records-cleanup-2026-10-27.md` (this report)
