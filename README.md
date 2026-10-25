# IXITRI

**Shared guide-shop update:** Admin can now save storefront changes to a persistent server database so separate browsers and devices see the same shops. Phone product panels fill the screen. See [setup, Admin sign-in, deployment requirements, and validation](docs/shared-guide-shops.md). Older sections below describe the original fixture preview and financial features that remain illustrative.

IXITRI is a QR-based tourist referral platform for Morocco, with Phase 01 foundations, an Admin UI and the Phase 03 Guide Partner Portal. Local guides share digital products; all purchases happen exclusively on Etsy.

## Run locally

Node.js 22 LTS and npm are recommended.

```sh
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. No environment values or external accounts are needed for the preview.

```sh
npm run lint
npm run typecheck
npm run build
npm start
```

The scaffold follows the [Next.js App Router installation guidance](https://nextjs.org/docs/app/getting-started/installation). ESLint runs separately from the production build.

## Stack and structure

Next.js App Router, strict TypeScript, Tailwind CSS v4, Lucide React, ESLint and npm. The lockfile pins installed dependencies. Server components resolve public routes and project safe storefront data; client components handle local filters and sharing. The admin demo uses scoped client components for forms, tables, charts and browser-local editing. CSS illustrations are local and need no remote font/image requests.

```text
src/app/                 Root, public/storefront groups and isolated admin/guide layouts
src/components/layout/   Site navigation and footer
src/components/ui/       Shared buttons, clipboard action and preview notices
src/domain/              Guide, referral, evidence, reconciliation and ledger contracts
src/features/products/   Shared admin/guide catalog, sample public views and product cards
src/features/referrals/  Code normalization and future attribution boundary
src/features/admin/      Scoped workspace shell, navigation, demo state, views and UI
public/admin/covers/     Local illustrative product cover artwork
src/features/guides/     Partner contracts, shell, chart, QR and store-sharing views
src/features/storefront/ Public contracts, server projection, localized boutique and filters
src/config/              Server-only Etsy destination and coupon approval boundaries
src/features/partners/   Partner public shell, onboarding previews, estimator and scoped theme
tests/                   Browser checks for admin/guide behavior, QR decoding and public routes
src/lib/                 Formatting helpers
docs/                    Architecture and reconciliation plan
```

## Routes

| Route                                                             | Current preview behavior                                                           |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `/`                                                               | Responsive navy-and-gold homepage                                                  |
| `/products`                                                       | Illustrative digital collection and prices                                         |
| `/partners`                                                       | Public partner program, hypothetical estimator and FAQs                            |
| `/guide`                                                          | Dedicated partner overview with demo metrics, chart and real sample QR             |
| `/guide/login`, `/guide/register`                                 | Preview-only onboarding forms; no account or authentication                        |
| `/guide/products`, `/guide/qr`, `/guide/wallet`, `/guide/profile` | Guide catalog, QR downloads, fixed wallet and profile previews                     |
| `/admin`                                                          | Interactive demo workspace with management and analytics pages                     |
| `/login`                                                          | Authentication placeholder; collects no credentials                                |
| `/r/[referralCode]`                                               | Personal demo boutique: guide-preferred EN/FR/ES, All filter and legacy Arabic     |
| `/guide/store`                                                    | Store overview, sharing, QR downloads and read-only catalog                        |
| `/out/[productId]?ref=GUIDE_ABDE`                                 | Validated Etsy redirect boundary; unavailable until a real destination is approved |

Approved demo stores are `GUIDE_ABDE` and `GUIDE_SALMA`. Pending/suspended demo guides show an inactive store; unknown codes return 404. Product copy is illustrative, with selected French/Spanish catalog translations. Full catalog localization remains a future task. The guide QR is generated with `qrcode` and encodes the browser-origin IXITRI referral URL. Admin can now assign scannable PDF QR cards through the local workspace. Copy requires browser clipboard access; failures offer manual selection instructions.

## Business boundaries

No Supabase/database migrations, authentication, server storage, live Etsy requests, click persistence, commission persistence, payouts or internal checkout are implemented. Admin/guide pages are public **fixture previews**, not secured dashboards. No private records or secrets are loaded. Purchase buttons are disabled until real Etsy listing destinations and referral recording are configured.

`GUIDE_ABDE` is a fixture, not a reserved production code or active Etsy coupon. Codes are normalized stable identifiers, uniquely and permanently assigned to one approved guide. Administrative code changes must retain the original registration and historical attribution. Saving a code in IXITRI never creates a coupon on Etsy. Coupon creation and verification use a separate supported Etsy workflow; discounts must never be promised before existence and applicability are verified.

Read [architecture](docs/architecture.md) and [sales reconciliation](docs/sales-reconciliation.md) for security, money, idempotency and settlement requirements.

## Future implementation

1. Define approved auth/authorization and private data access; enforce admin roles on the server.
2. Implement permanent code registry constraints and audited guide approval/code changes in a reviewed future migration.
3. Configure Etsy shop/listing destinations, safe outbound redirects, server-assigned QR identities and privacy-aware referral recording.
4. Verify coupons through a supported Etsy workflow; add authentic evidence ingestion and reconciliation.
5. Implement atomic immutable ledger, settlement/refund review and per-currency server wallet calculations.
6. Implement idempotent payout reservations and reviewed payout processing only in a later phase.

Keep private credentials server-only. `.env.example` contains no credentials, and `.env.local` is ignored. Nothing in the UI currently authorizes financial activity.

## Dependency verification note

The initial audit reports five high-severity findings in the development-only Next.js ESLint dependency chain (`braces` → `micromatch` → `fast-glob`). No patched `braces` release is available from the registry at setup time. The suggested automatic fix downgrades Next.js lint configuration across major versions, so it is not applied. Production dependency audit reports zero vulnerabilities. ESLint 9 is retained to match the bundled plugins’ peer requirements; revisit this dependency chain when compatible upstream releases are available.

Read [Guide digital & physical storefront architecture](docs/guide-storefront.md) for catalog fields, language rules, My Store entry points, public data minimization and the fail-closed Etsy outbound route.

Source formatting is available with `npm run format` and `npm run format:check`.

## Admin Dashboard UI phase

Open `/admin` for the forest-green sidebar and light analytics workspace. The tourist site remains inside `(public)`. Phase 03 moves `/guide` to its own partner layout; admin URLs and functionality are preserved. Admin styles are scoped under `.admin-app`. The shared domain contracts remain intact; `src/features/admin/types.ts` defines separate demo view models.

Working local interactions include sidebar collapse/mobile drawer, navigation search, a workspace search dialog, 7/30/90-day selectors, chart series/previous-period comparison, pointer and keyboard chart inspection, table search/filter/sort/pagination, product add/edit/details/status/delete confirmation, guide profile/status previews with mandatory reasons, promo evidence notes, order review drafts, duplicate draft detection, demo CSV reports, translation drafts, preference forms and browser-only action history. Accessible native dialogs trap focus and support Escape.

All figures, identities, emails, IDs, URLs, verification states and financial records are synthetic. The daily reporting dataset ends October 10, 2026. Lifetime guide/wallet fixtures and the independent payout state showcase are explicitly separate from daily reporting; none are authoritative accounting projections. Both approved demo guides have public storefronts; pending/suspended guides cannot activate purchasing. Admin QR cards now support real QR codes and PDF downloads in the local workspace. The partner portal now provides scannable sample QR codes.

Product and guide edits now persist in browser storage, and the Guide catalog reflects local product edits. Review/coupon/translation/preference drafts remain page-local. Public product routes and financial metrics retain their canonical fixtures. Demo Etsy listing URLs are displayed as sample configuration, not active purchase links.

Real coupon verification, attribution approval/rejection, evidence upload, account changes, commission creation, balance updates, payout decisions and transfers remain unavailable. Local review notes never change order verification or wallet amounts. Promo coupons remain unverified. Production exports, payout destinations and evidence require authenticated server authorization. No Supabase schema, backend or fake authentication was added.

Admin routes: `/admin/products`, `/admin/guides`, `/admin/referrals`, `/admin/promo-codes`, `/admin/etsy-orders`, `/admin/commissions`, `/admin/wallets`, `/admin/payouts`, `/admin/traffic`, `/admin/sales`, `/admin/guide-performance`, `/admin/reports`, `/admin/languages`, `/admin/settings`, `/admin/audit-logs`, `/admin/profile`, `/admin/logout`. Unknown sections return 404.

### Browser validation

After a production build, run:

```sh
npx playwright install chromium
npm run test:e2e
```

On older macOS systems where Playwright does not provide Chromium, an installed Google Chrome can be used:

```sh
PLAYWRIGHT_USE_SYSTEM_CHROME=1 npm run test:e2e
```

Tests start an isolated production server on port 3100, check partner routes, onboarding security boundaries, real QR downloads and decoding, non-persistent payout/profile previews, shared product links, all admin routes, chart/range/export behavior, product validation and editing, immutable guide codes, order draft deduplication and disabled financial actions, coupon state safety, desktop/tablet/mobile layouts and the preserved public routes. Screenshots and traces are written to ignored `test-results/`.

## Phase 03 Guide Partner Portal

Open `/partners` to explore the forest-green and ivory partner program, then `/guide` for the sample portal. The portal has its own responsive navigation and header/footer. Login validates samples without authenticating; registration saves a local pending application for Admin review without creating a real account. Sensitive payout inputs are disabled illustrations. QR tools include copy/share, a scannable PNG and a printable tourist card with coupon instructions. Wallet controls remain previews; sample profile edits now persist locally.

The shared catalog in `src/features/products/catalog.ts` supplies admin/guide prices, commissions, categories and languages; local Admin edits appear in the Guide catalog and remain unpublished to server-rendered product routes. All coupon states are unverified and financial snapshots remain demo data. See [Guide Partner Portal architecture and future onboarding](docs/guide-partner-portal.md) for contracts, component boundaries, QR behavior and remaining backend work.

## Guide digital & physical storefront update

Open `/r/GUIDE_ABDE` for the guide’s French-default ivory/green boutique, or `/r/GUIDE_SALMA` for an English-default store. Language, category, type and search filters share the central catalog. Language-neutral physical items remain visible when the interface changes. Product navigation preserves the selected language. Tourist data excludes commissions and private guide fields.

My Store links now appear in the guide sidebar, profile dropdown and Profile Settings. `/guide/store` provides the assigned demo store URL, primary View My Store action, QR/copy/share/print tools, explicitly sample performance and a read-only visible collection.

Admin product previews now support digital/physical type, neutral physical languages, image references/provenance and timestamps. Shared fixture definitions feed every approved storefront; local admin edits remain unpublished until an authorized persistent catalog exists. No guide catalog mutation controls are provided.

No genuine Etsy destinations or verified coupons were supplied. The server approval registries stay empty: tourist purchase buttons are unavailable and valid direct outbound preview requests return a localized 503 rather than redirecting to invented listings. When independently approved configuration exists, regular new-tab links will use `/out/[productId]?ref=...` and a validated server redirect. Clicks are not persisted or counted as sales. Discounts are displayed only from active applicable verified coupon data.

The built-in imagegen tool produced the explicitly labeled sample photo at `public/storefront/artisan-collection.png`; [asset provenance](public/storefront/ASSETS.md) includes the exact prompt. No Supabase, authentication, payments, commissions or ledger persistence was added. The complete [changed-file inventory and future tasks](docs/guide-storefront.md) document this update.

## Persistent local Admin and Guide tools

Open `/admin/platform`, `/admin/gifts`, `/admin/messages`, and `/admin/qr-cards` for the new editors. Device image uploads, pending-application alerts, approval review, local presence, gift challenges, targeted/broadcast messages, Guide profile updates and printable PDF cards now work in this browser and survive reloads. No external API integration was added. See [current behavior and limitations](docs/admin-guide-local-workspace.md).
