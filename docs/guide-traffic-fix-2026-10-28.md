# Guide shop traffic and Etsy redirects — local changes

No deployment, production D1 access, remote migration, secret change, or production data mutation was performed. Test fixtures run only against disposable local databases. The pre-existing untracked D1 rehearsal document is untouched.

## Causes

- Public shop rendering and storefront refreshes had no visit recording path.
- Both guide dashboards rendered literal unavailable placeholders for visits and Etsy clicks. Full dashboard refreshes were deliberately reduced to ten hours in the prior CPU optimization.
- `getApprovedEtsyDestination()` required a match in an empty compiled allowlist, so a valid Admin-saved listing never enabled its Etsy button. URL validation also rejected normal Etsy share query parameters.
- The outbound redirect contained only a comment for future tracking; it recorded no clicks.

## Behavior

- A visible, hydrated approved guide shop sends one same-origin visit POST automatically. QR codes retain their original `/r/{code}` destination; direct URLs use that same path. Hidden/prerendered documents wait until displayed.
- A document-scoped receipt survives catalog rerenders, query changes and component remounts. Reloads and separate tabs/devices have new receipts. This measures document openings, not unique people. No local/session storage, IP address or fingerprint is used for shared counts.
- The server atomically deduplicates receipt retries for 24 hours and increments only the selected guide's traffic row. Expired temporary receipts are pruned on traffic writes; accumulated counters persist. Traffic never rewrites the image-heavy platform snapshot or advances its revision.
- Native Etsy anchors keep their existing markup, classes, target and styling. Approved shops redirect only active, visible products to Admin's exact validated HTTPS Etsy listing URL, including share parameters/fragments and supported locale prefixes. Host, credentials, port, listing identity and request destination guards remain enforced. There is no request-supplied redirect URL.
- Real HTML document navigations record one Etsy click before redirecting. HEAD, API fetches, Next/RSC prefetches, prerender hints and recognized crawlers do not record clicks. Public product redirects without guide attribution do not credit a guide. These are browser lifecycle and request guards, not a claim to identify every possible bot.
- Traffic writes recheck the platform revision used to authorize the guide/product. A changed authorization view is retried against current data.
- An authenticated `/api/guide/metrics` endpoint returns only that guide's ID and two lifetime counters. It resolves ownership/status and credential validity before conditional responses. Existing stored guide counters are retained as the baseline; separately stored traffic increments cannot be lost through an Admin snapshot save.
- Visible dashboards check these counters every four seconds with ETags and no overlapping requests. Hidden tabs pause; visibility/focus/online resume updates. Warm authorization uses the existing revision-validated read cache. The ten-hour full-workspace interval and existing storefront refresh optimization remain intact.
- Existing numeric cards display the real totals. Functional helper text now describes tracking accurately. No design, layout, CSS, button structure, commission logic, wallet logic, passwords, QR codes or referral codes were changed. Visits and clicks never establish purchases, commissions or coupon verification.
- The guarded local transfer exporter/verifier recognizes the two new tables, preserves their exact rows, accepts older backups without traffic tables, and retains mandatory authentication-table checks and refusal to overwrite a nonempty import target.

## Rollout requirement

`migrations/0003_guide_traffic.sql` creates only two new empty tables and one expiry index. It contains no seed/backfill statements and does not modify existing application tables or records. Local SQLite setup applies this additive schema when opening a local database. Workers never perform automatic DDL.

Before any separately approved production deployment, apply this migration to the intended D1 database with explicit approval. The new endpoints require those tables. Neither the migration nor the deployment was executed here.

## Verification

- `npm run typecheck`: passed.
- `npm run test:database`: 29 passed, 13 skipped by unsupported-host guards. The new SQLite tests cover concurrent duplicate receipts, persistence across reopening/snapshot saves, revision races, guide isolation, zero financial mutations, and SQL paths that avoid full snapshot reads/writes. Equivalent D1 tests are included for a supported host.
- Focused browser regressions: 6 passed. They cover decoding the existing QR, direct opening on a separate browser, updates without full-dashboard polling, rerenders/reloads, desktop/mobile Etsy navigation, exact URL preservation, ownership/session/suspension checks, speculative requests, hidden/prerendered pages, lost acknowledgments, and paused/nonoverlapping counter reads.
- Full shared-storage regression suite: **42 passed** in the final run, including existing authentication, privacy, cross-device synchronization, ten-hour workspace refresh, financial idempotency and payout safeguards.
- Etsy listing URL/coupon validation regression: passed.
- Local backup/export/import regressions: 8 passed, including traffic preservation, legacy backups and nonempty-target protection. These scripts were tested only with temporary fixture databases.
- Targeted ESLint and Prettier checks: passed.
- Standard Next.js webpack production build: passed.
- Cloudflare build (`npm run build:vinext`): attempted, blocked before compilation by installed `workerd` requiring macOS >=13.5; this host runs macOS 12.6. Cloudflare build and D1 emulator verification must run on a supported Linux/macOS host before rollout.

Generated route declarations and test screenshots were restored to their pre-task contents after verification.
