# IXITRI storefront cleanup, Likes and localization — review report

Implemented locally on `cloudflare-setup`. No deployment, remote D1 access, production migration, record purge, secret change, commit or push was performed.

## Data audit and preservation

No startup fixture importer or automatic product/guide/order/commission seeder remained in the application. The previous production cleanup already moved fixtures into `tests/fixtures`, initializes empty arrays, ignores the legacy demo browser key, and derives financial summaries from saved records. Those safeguards remain intact. Test fixtures are used only by isolated test databases; they are never imported by application source. No additional database purge was appropriate.

The obsolete device-only storefront Like implementation was removed. Old browser Like/follow preferences are not promoted into genuine customer Likes. Admin Overview now reads recorded visit/click totals from an authenticated endpoint and displays zero for an empty database, while retaining all existing cards, financial summaries, tables and empty states.

The **local** database was inspected read-only. It contains 9 product rows, 8 guides, 5 transfers, 5 sale confirmations, 0 order reviews and 81 audit entries at revision 56. Some IDs match old test fixtures, but several products have later Admin/local edit history and legacy shop aliases. Fixture identity alone does not establish disposable data. The nine rows represent six canonical/source products plus three legacy aliases, which explains a six-product catalog without implying new seeding. All saved business records were preserved. The exact reconstructed platform JSON remained unchanged after builds and testing:

```text
SHA-256: 1acbfe9dc95c93984d2fd0fd49214c7d74c583b2fae4f91018a18f839704b7eb
Revision: 56
```

Normal local SQLite initialization added the two empty Like tables. It did not rewrite the saved snapshot. Production records, credentials, QR/referral codes, Etsy destinations, wallet balances and financial history were not accessed or changed.

The continuation on **2026-10-29** additionally compared every local table's row count and checksum before and after verification. The platform snapshot and chunks, credentials, password-reset table, Admin login-limit table, genuine traffic, traffic receipts, Likes and Like totals matched exactly. One exception was observed: the transient `guide_login_limits` table changed from two rows to one, leaving a current global throttle entry. A separate development Next server on port 3000 had the real local database open during this session. This is consistent with normal login-throttle expiry/reset, but the precise request was not captured, so this report does not claim that every SQLite row stayed identical. No manual cleanup, row restoration, business-record deletion or production access was performed; browser fixtures were confined to the suite's separate `test-results/shared-*.sqlite` database.

**Safe optional cleanup:** first take a private verified backup, identify exact candidate IDs and their complete edit/alias/referral/financial dependencies, review them with the owner, and approve a specific cleanup separately. Keep any ambiguous or edited row. This change deliberately supplies no deletion command and executes no cleanup against saved records.

## Public counters and genuine engagement

`public-counts.ts` adds **844** to genuine Likes and **1,200** to genuine visits only when rendering storefront counters. The storage methods and engagement API return actual counts. No offset records are inserted. Likes, visits and Etsy clicks cannot confirm purchases or create commissions. Private guide metrics and Admin traffic reports never import these offsets.

The public View total combines preserved legacy saved visits with the existing separate traffic table, then adds the presentation offset in the UI. `Intl.NumberFormat` formats counts compactly for EN/FR/ES; a real count of 1,201 may still render as `1.2K` or its localized equivalent.

The new additive migration `migrations/0004_guide_likes.sql` creates:

- `guide_likes`: one genuine Like per `(guide_id, visitor_id)`, with creation time.
- `guide_like_totals`: an efficiently readable, nonnegative genuine Like count for each guide.

Anonymous browsers receive a signed, random, HttpOnly, SameSite=Lax cookie, Secure on HTTPS, with a one-year browser lifetime. No IP address or device fingerprint is used. The Like table stores a guide-specific HMAC of that random identity. Clearing cookies or changing browsers creates a different anonymous identity; this is browser deduplication, not proof of a unique person.

An atomic SQL batch applies an idempotent desired state (`liked: true/false`) and updates the aggregate only when a row actually changes. Concurrent duplicate Likes/unlikes do not duplicate counts or make them negative. Authorization is checked against the platform revision. The client waits for acknowledgment, prevents overlapping mutations, and prevents an older polling response from replacing a newly acknowledged Like. The state survives reloads and synchronizes with other visitors through lightweight four-second polling that pauses when hidden and coalesces slow requests.

The resumed browser run exposed an initialization race: simultaneous first requests can establish different signed visitor cookies, leaving the UI with a token bound to the earlier cookie. The existing engagement hook now refreshes authorization once after a rejected token and retries the same desired Like state once. If the refreshed response forbids Likes (including authenticated previews), it stops. Server authorization, token validation, deduplication and rate limits are unchanged. A deterministic browser regression replaces the initial visitor cookie and checks the rejected request, successful retry, exactly one genuine Like, reload persistence and unchanged business snapshot.

Likes require a trusted visible-page click in the UI, same-origin JSON mutation, a signed browser cookie, and an expiring token bound to that visitor and guide. Known crawlers, prefetch/prerender requests, `_rsc`/RSC requests and cross-origin writes are rejected or ignored. GETs, rerenders, API polling and image requests never create Likes. A per-browser limit bounds mutation bursts. These controls do not claim to identify every sophisticated bot that deliberately imitates a browser or discards cookies.

The prior QR/direct visit receipt implementation and Etsy URL validation/redirect logic remain in place. `0003_guide_traffic.sql` was reviewed and left unchanged. Valid Admin sessions and **all authenticated guide sessions**, including self-visits and visits to other shops, are excluded from new visits, Likes and outbound clicks. Preview Like controls are disabled. Outbound Etsy navigation still works during previews and returns `X-IXITRI-Tracking: not-recorded`. Genuine customer navigation still records clicks and retains the Admin's exact approved Etsy URL, including query and fragment.

The existing private guide dashboard polling interval remains **4,000 ms**, fetching only real visit/click counters. The existing catalog refresh and read-cache optimizations remain intact.

## EN, FR and ES content

`shop-copy.ts` contains complete, type-checked EN/FR/ES dictionaries for the active storefront, FAQ answers, contact/request messages, purchasing, saved-product/share controls, accessibility labels, default biography, loading/offline/unavailable messages and product details. `messages.ts` retains the existing secondary storefront messages and now translates every defined catalog category. There is no runtime translation service or extra translation request.

Arabic was removed from storefront selectors and locale unions. Registration, profile and Admin selectors already offered only EN/FR/ES. Unsupported URL languages fall back to English, and unsupported saved preferences also fall back to English. Legacy `AR` account values remain acceptable in snapshot validation so saving unrelated data cannot delete or block those accounts. New registration/profile preferences still validate only EN/FR/ES. All storefront direction remains LTR.

Language continues in the existing `lang` URL parameter through catalog/product navigation and Etsy outbound links. Switching languages preserves the selected guide, product, referral code and destination. Prices and ratings use locale-aware number formatting. Old-language transient feedback is hidden when language changes.

Saved product title/description translations take precedence, with an optional new localized subtitle. Empty or missing translations retain original Admin content; arbitrary product copy is never silently machine-translated. The Admin Languages page edits all three languages and explains that fallback. Editing the original product no longer silently discards saved translations. Collections also support optional saved title/description translations in the existing collection editor.

Guide profile editing now includes independent EN/FR/ES shop descriptions. Admin Store Design includes optional shared descriptions for each language. A guide's own description takes precedence, followed by available shared translations/original content, with the known default translated professionally. A missing custom translation retains saved original/English copy. Only the known old default sentence is automatically replaced with the requested grammatical EN/FR/ES defaults.

### Local content still requiring editorial translations

All 9 saved local product rows have no explicit saved translation entries. English originals remain available; Admin must supply the actual FR/ES titles, descriptions and any custom subtitles in **Admin → Languages**. The canonical/source rows are:

| Product ID             | Saved original title              |
| ---------------------- | --------------------------------- |
| `IX-MOROCCO-SCRAPBOOK` | Morocco Scrapbook Template        |
| `IX-MOROCCO-GIFTS`     | Morocco Gift Templates            |
| `IX-MOROCCO-JOURNALS`  | Morocco Journal Templates         |
| `IX-MOROCCO-INSTAGRAM` | Morocco Instagram Posts Templates |
| `IX-P-8AA8A14C`        | Morocco Template ScrapBook        |
| `IX-P001`              | Morocco Template ScrapBook        |

Legacy aliases `IX-P-F70AA5B3` and `IX-P-14BBF4D6` point to `IX-MOROCCO-SCRAPBOOK`; `IX-P-7D962B10` points to `IX-MOROCCO-GIFTS`. The existing shared-catalog normalization propagates source content while preserving alias IDs/URLs. These matches are not authorization to delete them.

No saved localized guide biographies or shared custom subtitle were found locally; the professional default is therefore translated without inventing personal guide content. The live D1 content was not inspected, so its editorial coverage remains to be audited through Admin after review.

## Design and layout

No stylesheet, color, border, typography rule, icon, card, button shape, avatar placement or responsive breakpoint was changed. Existing wrapping and sizing handle the translated text. The reference English featured-title line break is retained. Longer translated labels use the same controls. Automated browser checks cover storefronts and product details at 320, 375, 390, 768 and 1440 px, including horizontal overflow, button/feature clipping, purchasing controls, FAQ and language switching.

## Validation

Completed on **2026-10-29**, resuming the existing uncommitted implementation. The stopping point was the saved-collection/legacy-Arabic browser specification and this report's unfinished validation/inventory sections. The existing collection implementation passed; no translation rewrite was required. The only additional application correction was the narrowly scoped visitor-token recovery described above.

| Check                                                  | Final result                                                                                                                                                                                 |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck`                                    | Passed after the final correction. Run sequentially with builds because both generate `.next/types`.                                                                                         |
| `npm run lint`                                         | Passed with zero errors and two existing unused-variable warnings in untouched `src/features/admin/views/guides.tsx` (`g`) and `src/features/guides/shared-server.ts` (`_purchaseEvidence`). |
| `npm run test:database`                                | **34 passed, 15 skipped**, zero failures. SQLite transactions, Like/visit deduplication, snapshot preservation, localization, no-seeding guards and read performance passed.                 |
| `python3 scripts/database/test-transfer.py`            | **8 passed**, including genuine Like/traffic transfer preservation and legacy-backup compatibility.                                                                                          |
| `PLAYWRIGHT_USE_SYSTEM_CHROME=1 npm run test:shared`   | **52 passed**, zero skips or failures, against the final production bundle and a disposable SQLite database.                                                                                 |
| `IXITRI_SHARED_STORAGE=off npm run build -- --webpack` | Passed; all 42 static pages generated and dynamic public/API routes compiled.                                                                                                                |
| `npm run build:vinext`                                 | Attempted, blocked before compilation by the installed Workers runtime's macOS requirement.                                                                                                  |
| Formatting and whitespace                              | Prettier passed for the three code/test files extended in this continuation; `git diff --check` passed.                                                                                      |

Browser verification includes:

- Genuine Likes on desktop and mobile, reload persistence, idempotent concurrent requests, unlike, guide isolation and live updates in a second independent browser.
- The deterministic initial-cookie replacement regression: first mutation rejected, authorization refreshed, exactly one successful Like, persistence on reload and unchanged business records.
- Public Likes/Views labels and localized compact formatting backed by actual engagement API values plus the existing presentation offsets. Actual visits increment exactly once per fresh opening; private totals exclude offsets.
- Admin and authenticated guide exclusions through both API requests and actual rendered public pages, covering the guide's own shop and another guide's shop. Like buttons remain disabled; preview Etsy links retain navigation without recording clicks.
- QR decoding and openings on separate browser contexts, direct visits, retry deduplication, rerenders, reloads, hidden/prerendered documents, genuine mobile/desktop Etsy clicks, exact saved Etsy query/fragment preservation and lightweight dashboard counter updates.
- EN/FR/ES storefronts, product titles/descriptions/subtitles, FAQs, request controls, purchasing, language switching, translated counter labels and layouts at 320, 375, 390, 768 and 1440 px.
- Saved collection translation fields prefill in Admin, a French description correction survives saving and reopening, and all three saved collection titles/descriptions appear publicly in the selected language.
- Legacy `AR` accounts retain their original records, use English shop links/fallback and remain saveable. Storefront selectors offer exactly EN/FR/ES. Source review also confirmed those three choices in registration/profile/Admin selectors.
- The two profile-image regressions, separate-browser catalog/profile updates, authentication boundaries and financial-record protections all pass in the complete shared suite.

The 15 unsupported Cloudflare cases are explicitly skipped by their installed-runtime guards:

| File                                   | Cases unavailable on this host                                                |
| -------------------------------------- | ----------------------------------------------------------------------------- |
| `tests/database/guide-likes.spec.ts`   | 2 local D1 Like transaction cases                                             |
| `tests/database/guide-traffic.spec.ts` | 2 local D1 traffic transaction cases                                          |
| `tests/database/persistence.spec.ts`   | 10 local D1 snapshot, credential, concurrency and financial transaction cases |
| `tests/database/workers-auth.spec.ts`  | 1 actual Workers scrypt/secret-access case                                    |

The system reports macOS **12.7.6**; the installed runtime's rejection text reports **12.6.0** and requires **13.5.0+**. Neither the skipped tests nor the Cloudflare build are reported as passing. Their Linux verification remains required.

Existing legacy browser-demo specifications that assume hardcoded public guides with shared storage disabled are not the acceptance path for this cleanup. The shared suite explicitly installs test fixtures into its disposable SQLite server and tests actual server persistence and the real public routes.

## Cloudflare limitations and safe release steps

New count reads use indexed Like receipt/aggregate lookups and the existing revision-validated cached snapshot. Like writes do not serialize or rewrite the image-heavy platform snapshot. Translations use in-memory dictionaries. Private metrics retain their narrow four-second refresh. Admin aggregate traffic reads scan the traffic totals table; simultaneous active pages also add polling requests/D1 reads. Those loads should be measured against the actual Free plan workload.

Existing cold-isolate loading/normalization of large inline-image snapshots and existing credential operations remain potential CPU risks. Local SQLite measurements cannot establish Workers CPU usage or promise the absence of Error 1102. The Workers build and runtime checks must pass on supported Linux before any production release.

Run the following **in GitHub Codespaces Linux (Ubuntu 22.04 or newer)**, with these reviewed working changes present, Node 22 and no production `.env.local` copied into the Codespace:

```bash
nvm install 22
nvm use 22
npm ci
npm run typecheck
npm run lint
npm run test:database
python3 scripts/database/test-transfer.py
IXITRI_SHARED_STORAGE=off npm run build -- --webpack
npx playwright install --with-deps chromium
npm run test:shared
npm run build:vinext
```

On Linux, the database suite runs the real local D1/Workers cases instead of skipping the unsupported-macOS cases. The shared suite creates its own disposable database and test credentials. It does not need production secrets or D1 access. Run browser suites sequentially because they share `test-results`.

**Readiness:** local verification is complete, but this project is **not yet cleared for Cloudflare deployment**. The 15 actual D1/Workers cases and `build:vinext` must pass on supported Linux. Custom saved product content still needs its real editorial FR/ES translations; original-text fallback is verified. Public totals intentionally retain the inherited +844/+1,200 display offsets and must not be described as genuine-only counts. Workers CPU limits and production content were not verified by these local checks. No deployment or production migration was executed.

Release only after review and explicit authorization:

1. Verify the configured `DB` binding and intended D1 identity. The current config names `ixitri-platform-test`; do not infer from its name whether it is disposable. Take a private verified production backup using the established D1 backup procedure.
2. Inspect which migrations are actually applied. This build requires the existing `0003_guide_traffic.sql` as well as the new `0004_guide_likes.sql`. Never overwrite an applied migration. Rehearse against a backed-up/disposable database first.
3. With separate approval for the exact target, apply only the missing additive migration(s), using the reviewed SQL files through the target D1 SQL console/approved migration process. Do not run an initialization snapshot import, reset or seed against a populated database. `0004` contains only empty-table creation.
4. After Linux checks and migration verification, separately authorize the normal `npm run deploy:vinext` deployment. No deployment was run here.
5. Check an anonymous browser on mobile and desktop: Like/unlike/reload, a QR visit and an Etsy click. Compare real private counters with public offsets. Check authenticated previews do not add engagement. Review missing product translations through Admin.
6. If code rollback is needed, retain both additive tables and all genuine engagement. Do not drop tables or reverse real counters as part of rollback.

Export/rehearsal tools now preserve both Like tables and guard against importing over a target with existing engagement. Older backups without these tables remain exportable.

## Complete review inventory

The resumed workspace contained 68 changed or untracked files, including the earlier Etsy/QR/traffic work and generated artifacts. All were backed up before verification. This continuation adds the bounded token recovery to the existing engagement hook, extends the two existing shared regression specifications and completes this report. The prior implementation remains intact; generated screenshots are restored to their exact starting contents after the test run.

```text
docs/d1-local-rehearsal-2026-10-26.md
docs/guide-traffic-fix-2026-10-28.md
docs/previews/guide-fullscreen-reel.png
docs/previews/guide-sale-confirmation-390.png
docs/previews/guide-sale-message-390.png
docs/storefront-cleanup-likes-localization-2026-10-28.md
migrations/0003_guide_traffic.sql
migrations/0004_guide_likes.sql
next-env.d.ts
scripts/database/export-d1.py
scripts/database/test-transfer.py
scripts/database/verify-transfer.py
src/app/(storefront)/r/[referralCode]/page.tsx
src/app/api/admin/traffic/route.ts
src/app/api/guide/metrics/route.ts
src/app/api/storefront/[referralCode]/engagement/route.ts
src/app/api/storefront/[referralCode]/visit/route.ts
src/app/out/[productId]/route.ts
src/config/etsy.ts
src/domain/types.ts
src/features/admin/components/product-form.tsx
src/features/admin/types.ts
src/features/admin/use-admin-traffic.ts
src/features/admin/views/overview.tsx
src/features/admin/views/shop-management.tsx
src/features/admin/views/store-design-editor.tsx
src/features/admin/views/system.tsx
src/features/guides/components/shop-profile-editor.tsx
src/features/guides/views/overview.tsx
src/features/guides/views/store.tsx
src/features/platform/guide-context.tsx
src/features/platform/guide-metrics.tsx
src/features/platform/platform-database.ts
src/features/platform/profile-editing.ts
src/features/platform/server-database.ts
src/features/platform/shop-catalog.ts
src/features/platform/sqlite-database.ts
src/features/platform/validate-state.ts
src/features/products/catalog.ts
src/features/storefront/components/ixitri-mobile-shop.tsx
src/features/storefront/components/mobile-guide-shop.tsx
src/features/storefront/components/shared-storefront.tsx
src/features/storefront/components/shop-engagement.ts
src/features/storefront/components/shop-navigation.tsx
src/features/storefront/components/shop-product-page.tsx
src/features/storefront/components/shop-visit.ts
src/features/storefront/components/storefront.tsx
src/features/storefront/localized-content.ts
src/features/storefront/messages.ts
src/features/storefront/preview-visitor.ts
src/features/storefront/public-counts.ts
src/features/storefront/rules.ts
src/features/storefront/server.ts
src/features/storefront/shared-contract.ts
src/features/storefront/shared-server.ts
src/features/storefront/shop-copy.ts
src/features/storefront/traffic-requests.ts
src/features/storefront/types.ts
src/features/storefront/visitor.ts
tests/database/empty-platform.spec.tsx
tests/database/guide-likes.spec.ts
tests/database/guide-traffic.spec.ts
tests/database/store-localization.spec.ts
tests/shared/guide-traffic.spec.ts
tests/shared/legacy-locale-collections.spec.ts
tests/shared/production-records.spec.ts
tests/shared/store-engagement-localization.spec.ts
tests/storefront.spec.ts
```
