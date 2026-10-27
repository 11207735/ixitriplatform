# Cloudflare CPU investigation — local changes for review

Project: IXITRI, branch `cloudflare-setup`. No deployment, live D1 access, remote migration, account configuration change, or secret modification was performed. All database tests use disposable local databases. The configured production database remains `ixitri-platform-test`.

## Findings and evidence

Confirmed in the original source and local regressions:

- Each `readSharedPlatform()` reconstructed and parsed the complete platform JSON. Embedded product, shop and guide images were therefore processed even when only a revision was needed. The existing, pre-task `docs/d1-local-rehearsal-2026-10-26.md` records a historical 3,163,782-byte snapshot with 3,124,021 bytes of inline image strings. Those historical figures are supporting context, not a measurement of today's production database.
- The chunk SELECT repeated the first snapshot chunk in every joined row. With similarly sized chunks this approximately doubles the string payload returned by D1. The SELECT now returns that head once. Ordered reconstruction remains a single consistent SELECT; missing chunks still fail closed.
- Guide and storefront endpoints projected complete response snapshots before checking ETags. A 304 avoided response serialization but still paid for database reconstruction, parsing, normalization and projection.
- Admin refreshed every two seconds, returned full JSON without conditional requests, allowed overlapping refreshes, and refreshed hidden tabs. Visible-tab synchronization retains the same interval; requests now use ETags, coalesce overlaps, pause in hidden tabs, and resume on visibility/focus/online events.
- Linked legacy products were compared using `JSON.stringify()` on both complete products, including inline image strings. JSON object key order could cause a needless normalization write despite equivalent stored values. Structural JSON equality now compares image strings directly and ignores object-key order and undefined optional object fields.
- Public storefront adaptation repeatedly searched the product list for every rendered product; collection filtering also repeatedly scanned products. Both use indexed lookups now.

Not confirmed:

- No perpetual normalization/expiration write loop was reproduced. Both functions already return the original state when no semantic cleanup is needed. Regression tests prove identity across repeated cleanup and JSON round trips. Expiration legitimately changes only expired message history and dismissal history.
- Without production CPU profiles, configured CPU allowances, and invocation measurements, no single line can be proven to account for every reported 1102. Full image-heavy snapshot processing and SSR are evidenced contributors; their exact production shares remain unmeasured. Cloudflare identifies CPU-limit failures as 1102: [Workers errors](https://developers.cloudflare.com/workers/observability/errors/).

## Changes and safeguards

- `readSharedPlatform()` remains the independent mutable read path for updates, preserving cleanup and revision-guarded saves.
- `readSharedPlatformView()` uses one bounded, recursively frozen snapshot per configured database/module. Every read checks the current primary database revision. A changed revision or the earliest message/dismissal expiration forces a reload and the original cleanup/CAS retry process. The cache retains no binding, session, credentials, or in-flight promise. It is dedicated to the single configured database in `server-database.ts`.
- The cache admits at most 4,000,000 string characters (approximately 8 MB of UTF-16 string storage plus object overhead). Larger snapshots are still read correctly and are not retained. Concurrent older reads cannot replace a newer cached revision. Mutating requests never receive the cached object.
- Guide credentials, cookie validity, account status, and guide selection/ownership are checked on each request before any 304. Unauthorized guide requests no longer load the full platform first. Guide response projection continues to exclude other guides and private purchase evidence. Public projections retain their explicit field allowlist.
- Guide automatic refresh is 10 hours. Focus, online, visibility and `ixitri-guide-refresh` remain supported. Events received during a request are coalesced into a subsequent refresh. No new periodic refresh mechanism was added.
- Guide/storefront ETags are checked after authorization/lookup but before response projection. Admin GET now supports ETags as well. Responses retain `Cache-Control: no-store`.
- No schema, D1 binding, authentication algorithm, validation rule, financial mutation, or optimistic concurrency guard was changed. Product content, image bytes, referral codes, Etsy links and financial records are preserved by local regression tests. This is not a claim that live records were inspected.

## Local measurement

The database regression benchmark constructs synthetic fixture data with one 2.1 MB inline image and performs 25 reads. One observed run used 283.5 ms process CPU for uncached reads and 1.15 ms for warm cached reads (282.5 ms versus 1.15 ms elapsed). Warm reads issued zero full-snapshot SELECTs and zero writes; each still queried the current revision. Timing is diagnostic, not an asserted test threshold or a production estimate. Both paths in this comparison use the improved chunk SELECT.

## Verification

- `npm run typecheck`: passed.
- `npm run test:database`: 26 passed; 11 skipped by the existing unsupported-host guards (10 D1 emulator tests and one Workers authentication test).
- Standard Next.js production webpack build: passed, required for the shared suite's `npm start` server.
- `PLAYWRIGHT_USE_SYSTEM_CHROME=1 npm run test:shared`: **36 passed** (1.9 minutes) in the final complete run, including authentication, privacy/isolation, ten-hour refresh and queued refresh events. The first complete run passed 35/36; its remaining legacy profile-permission assertion was updated to explicitly refresh after Admin approval, consistent with the requested ten-hour interval.
- `npm run build:vinext`: attempted; blocked before compilation by Cloudflare runtime type generation. Installed `workerd` requires macOS >=13.5; this host is macOS 12.6. This is an environment blocker, not a successful Worker-build verification. The production vinext build and skipped D1/Workers tests still need a supported Linux/macOS host.
- Additional lint of the touched paths reported eight pre-existing `react/jsx-key` errors in the static-render test array in `tests/database/empty-platform.spec.tsx` and the pre-existing unused `_purchaseEvidence` warning in the guide projection. Both were verified against `HEAD`; no new lint issues were reported. Formatting checks for the new helpers, regressions and report passed. No local Docker, Podman or Colima executable is available for the unsupported-runtime checks.

Shared UI tests that previously depended on the two-second guide timer now explicitly dispatch the existing guide refresh event after external Admin changes. Added regressions cover conditional responses, unchanged revisions, unauthorized/forged conditional requests, guide isolation, suspension invalidation, ten-hour refresh behavior, and events received during an in-flight refresh. Database regressions cover zero-write reads, immutable cache safety, external writes, expiration boundaries, cleanup conflicts, bounded fallback, product equality, chunk-head duplication and missing chunks. Existing tests cover passwords/recovery, referral privacy, Marrakech Scrapbook persistence, stale saves, credential rollback, commission idempotency and payout races.

## Remaining 1102 risk

Cold isolates, genuinely changed revisions, uncached oversized states, mutation requests and full SSR still process the complete snapshot. Rendering/serializing necessary inline images remains costly; images were not removed or recompressed. Public storefront synchronization retains its existing interval, but its unchanged warm requests now avoid reconstruction and projection. The cache is per isolate, so a new isolate always starts cold. Further reductions may require a separately reviewed image-storage/read-model design. No production limit was changed. Cloudflare CPU profiling on a supported runtime and post-review production measurements remain necessary to establish the remaining headroom; see [Workers limits](https://developers.cloudflare.com/workers/platform/limits/).

## Exact changed files

Application code:

- `src/features/platform/platform-database.ts`
- `src/features/platform/server-database.ts`
- `src/features/platform/shared-platform-reader.ts` (new)
- `src/features/platform/json-equal.ts` (new)
- `src/features/platform/shared-products.ts`
- `src/features/platform/public-server.ts`
- `src/features/platform/guide-context.tsx`
- `src/features/platform/store.ts`
- `src/features/guides/shared-server.ts`
- `src/features/storefront/shared-server.ts`
- `src/features/storefront/components/storefront.tsx`
- `src/app/api/admin/platform/route.ts`
- `src/app/api/guide/workspace/route.ts`
- `src/app/api/storefront/[referralCode]/route.ts`

Tests:

- `tests/database/read-performance.spec.ts` (new)
- `tests/database/empty-platform.spec.tsx`
- `tests/database/persistence.spec.ts`
- `tests/shared/read-performance.spec.ts` (new)
- `tests/shared/catalog-profile.spec.ts`
- `tests/shared/guide-onboarding.spec.ts`
- `tests/shared/guide-password-login.spec.ts`
- `tests/shared/sale-confirmations.spec.ts`

Report: `docs/cloudflare-cpu-investigation-2026-10-27.md` (new).

The pre-existing untracked D1 rehearsal document is left untouched. Generated route declarations and the three changed test screenshots were restored to their original contents after verification and are not part of the code changes.
