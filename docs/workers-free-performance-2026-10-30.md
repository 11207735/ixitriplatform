# IXITRI Workers Free investigation — 2026-10-30

Work was performed in the existing `ixitriplatform` checkout on `cloudflare-setup`, starting at `e8a709a`. The supplied commit `301d517` is not present locally. Installed versions are Next 16.4.1, vinext 1.3.0, Vite **8.3.0** (not the supplied 8.3.5), and @vinext/cloudflare 1.2.0. No dependency upgrade was made.

**10 ms compatibility is unverified.** The reported October 28 deployment and its 89 ms `exceededCpu` invocation are user-supplied production evidence, not independently retrieved measurements. This work does not deploy a replacement. Cloudflare documents a 10 ms Free HTTP CPU limit, with CPU-limit failures producing 1102. Time waiting for D1/network I/O is distinct from CPU execution. [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [CPU profiling](https://developers.cloudflare.com/workers/observability/dev-tools/cpu-usage/).

## Findings

- Root and guide layouts contain no full-platform read. The portal layout already authenticates the signed guide credential or Admin cookie and renders a small loading shell; its retained client provider fetches the private workspace once. The API still checks guide approval, ownership, and credential revocation on every request, including conditional requests. QR PNG generation runs in the browser. Those earlier optimizations were already present in the checkout.
- The shared `/r/[referralCode]` page still loaded a complete public storefront snapshot into a Client Component prop. A Client Component is also rendered on the server by default. Large inline images were copied into RSC and HTML, in addition to the subsequent public JSON read. A fixture with a single 2.1-million-character uploaded image produced **8,432,923 bytes of HTML** and **4,215,385 bytes of RSC**. This is a measured contributor to synchronous CPU work, even with a warm database cache.
- Login and registration pages do no D1 work during server rendering, yet rendered the full interactive form trees on each HTML request. Their CPU cannot be explained solely by slow D1. Password KDFs execute on submission, not these page GETs.
- Unauthenticated `/api/guide/application` GETs unnecessarily read the entire platform despite having no applicant token. Password sign-in and recovery used mutable, uncached snapshot reads, including repeated account checks. Those checks are necessary; repeating parsing/normalization when the primary revision is unchanged is avoidable.
- Anonymous `/preview/shops/[id]` documents reused the tracking-enabled storefront. Cookie-based exclusions alone did not identify these previews. Visit hooks now run only on `/r/` documents; preview links carry an explicit untracked marker, and same-host preview referrers also exclude visit/click/Like activity. Approved products still redirect to their exact Etsy URLs. The preview marker cannot enable an inactive guide/product or bypass URL validation.
- Cold snapshots still require ordered chunk transfer, string assembly, JSON parsing, normalization, and freezing. The existing cache holds at most 4,000,000 string characters per isolate. New revisions, expiration, cold isolates, and oversized states still incur this cost. Existing regressions cover identity-preserving normalization, no-write normal reads, revision invalidation, cleanup conflicts, and cache bounds. No recurring normalization write loop was reproduced here.
- Assembling all chunks in SQL to project a guide would introduce a correctness failure for supported snapshots: D1 limits a single string/BLOB/row to 2,000,000 bytes. Chunked reconstruction remains in the Worker. This task adds no SQL aggregation or derived schema that would bypass that limit. [D1 limits](https://developers.cloudflare.com/d1/platform/limits/).
- Images already bypass server image optimization; uploads are resized in the browser. The expensive work here is moving/serializing inline strings and React rendering, rather than evidence of server image encoding. No database image bytes were recompressed or replaced.

## Changes and safeguards

- `/r/[referralCode]` verifies the guide exists, then sends only the normalized referral code and preferred language to a small storefront shell. The existing allowlisted, `no-store` public JSON endpoint loads the catalog once; its ETag polling remains. Initial catalog loading works in hidden tabs, while visit recording still waits for visible, non-prerendered activation. Failures retain a loading/offline state and retry through the existing refresh mechanism. Unknown guides still return 404.
- Guide authentication forms use a Client Component `next/dynamic` boundary with `ssr: false`. The surrounding branded shell remains server-rendered. This follows the installed Next lazy-loading guide and vinext's installed dynamic shim. Form behavior and existing credential formats are unchanged. Auth-shell links disable speculative prefetching.
- The small `readGuideAccess()` projection keeps full snapshots out of route props. Its separate metadata cache retains at most 5,000 guide access records and validates the primary revision on every lookup, including when the full snapshot exceeds its cache budget. It retains no database binding, session, account/contact details, wallet, image, or in-flight promise. Cold access reads still parse the snapshot, but skip product normalization and recursive freezing. Visit, metric and engagement endpoints resolve fresh guide status through this view. Conditional storefront reads can now return a validated 304 without reparsing oversized catalogs. The metrics endpoint still authenticates first and selects the session's guide, ignoring caller-supplied guide IDs.
- Applicant GETs reject absent/invalid sessions before D1 snapshot access. Read-only sign-in/recovery checks use `readSharedPlatformView()`; after asynchronous password hashing, account status and the password digest are still checked again. No KDF parameters, hash format, password, cookie format, or session secret changed.
- Etsy URL validation rejects whitespace, control characters, and backslashes that `URL()` can silently normalize. HTTPS host, listing path/identity, credentials, and port checks remain. Two active products are tested against different exact listing URLs, including locale paths, query escapes, and fragments. Redirects still record only eligible clicks and never credit sales/commissions.
- Traffic writes remain awaited, atomic D1 batches: receipt insertion plus aggregate increment, guarded by the platform revision. Dashboard polling is not involved in writes. Existing receipt retries prevent duplicate visits, and snapshot saves cannot overwrite traffic. New SQLite/D1 regressions force the aggregate write to fail and prove the receipt rolls back before an idempotent retry. Existing tests cover HEAD, speculative/RSC requests, bots, hidden/prerendered documents, lost acknowledgments, approval changes, and immediate lightweight counters. New browser assertions cover Admin/guide exclusions and exact per-product redirects without financial mutations.
- Public catalog projection retains its field allowlist. Private workspace responses remain `no-store`, filtered to the authenticated guide, with private purchase evidence omitted. No private response was put in a CDN/shared HTTP cache. No synthetic production records were created.

## Migration review

`0003_guide_traffic.sql` matches the current `guide_traffic`, receipt columns, and expiry-index queries. `0004_guide_likes.sql` matches the current per-guide/per-visitor key and totals queries. Both are additive `IF NOT EXISTS` DDL, with no seed, backfill, credential, wallet, or financial updates. Their baseline counters are separate from legacy snapshot counters; code adds the two for reporting. Neither migration folds aggregates back into the snapshot.

The existing deployment must have both schemas before the corresponding endpoints can work; absent tables fail rather than fabricating counters. Remote schema/application state was not inspected or changed. Both files remain unchanged. SQLite tests and backup/transfer tests exercise the current schema; the D1 variants are guarded for supported workerd hosts.

## Measurement method and limits

`node scripts/profile-worker-routes.mjs [output.json]` starts a fresh production Next webpack process for each of the four paths and each HTML/RSC representation, then sends one cold request and five sequential warm requests. It uses only a newly created temporary SQLite fixture and a test-signed guide session. `profile-http-preload.mjs` measures process CPU and elapsed wall time from the HTTP request event through response completion; response bytes include the whole streamed body. The script rejects non-200 measurements. With Next 16.4, a bare `RSC: 1` request uses `?_rsc=`; arbitrary diagnostic hashes cause a validation redirect and are not valid RSC measurements.

These are **Node process CPU** measurements, including module initialization, JIT/GC, native work and process threads active during each request. They are not Cloudflare billed CPU, and multi-threaded process CPU can exceed wall time. SQLite is local and synchronous: **no D1 network waiting time was measured**. Do not subtract these CPU/wall figures to estimate D1 waiting time. Production D1 query duration, I/O waiting, and Worker CPU require Cloudflare observability/profiles on a supported runtime. The profiler is diagnostic tooling only; it is not imported by the application or Worker.

The installed workerd cannot start on this macOS 12.6 host (Darwin 21.6); it requires macOS 13.5+. The vinext build fails during Cloudflare runtime-type generation, before application compilation. The existing Linux CI workflow runs D1/Workers tests and the vinext build, but this task did not push or trigger it. No production profile or 10 ms assertion is claimed.

## Before/after local measurements

The fixture's image is referenced in both its cover and gallery. Figures below use the retained valid-RSC baseline and the final webpack build; five warm requests per row. CPU is **Node process CPU in milliseconds**, not Worker CPU. Cold figures include first-request module/JIT activity and have substantial variance. `/guide` is an unchanged rendering control; small form/RSC differences should not be treated as proven production gains.

| Route             | Response | Cold CPU before | Cold CPU after | Warm mean CPU before | Warm mean CPU after |
| ----------------- | -------- | --------------: | -------------: | -------------------: | ------------------: |
| `/guide`          | HTML     |          732.54 |         738.51 |                28.58 |               27.94 |
| `/guide`          | RSC      |          661.18 |         599.04 |                20.50 |               18.50 |
| `/guide/login`    | HTML     |          771.03 |         647.51 |                34.70 |               32.30 |
| `/guide/login`    | RSC      |          634.98 |         655.14 |                19.53 |               18.79 |
| `/guide/register` | HTML     |          787.02 |         725.16 |                38.72 |               31.07 |
| `/guide/register` | RSC      |          658.95 |         655.91 |                18.66 |               19.02 |
| `/r/GUIDE_ABDE`   | HTML     |         1156.16 |         770.22 |               270.02 |               27.54 |
| `/r/GUIDE_ABDE`   | RSC      |          699.39 |         683.26 |                84.60 |               20.14 |

Elapsed wall time is separately measured in milliseconds. Each pair is **before → after**. Response sizes are uncompressed body bytes.

| Route             | Response |     Cold wall ms | Warm mean wall ms |     Response bytes |
| ----------------- | -------- | ---------------: | ----------------: | -----------------: |
| `/guide`          | HTML     |  776.55 → 781.42 |     20.71 → 19.76 |    14,334 → 14,334 |
| `/guide`          | RSC      |  791.74 → 552.88 |     19.13 → 14.79 |    10,092 → 10,092 |
| `/guide/login`    | HTML     |  716.18 → 601.58 |     24.48 → 21.52 |    19,721 → 16,761 |
| `/guide/login`    | RSC      |  557.07 → 563.54 |     14.66 → 13.35 |    11,498 → 11,457 |
| `/guide/register` | HTML     |  993.34 → 651.66 |     32.75 → 21.26 |    23,379 → 16,792 |
| `/guide/register` | RSC      |  580.38 → 559.49 |     13.43 → 13.55 |    11,521 → 11,480 |
| `/r/GUIDE_ABDE`   | HTML     | 1056.78 → 708.01 |    239.65 → 20.07 | 8,432,923 → 14,463 |
| `/r/GUIDE_ABDE`   | RSC      |  771.55 → 597.51 |     76.29 → 13.89 | 4,215,385 → 10,353 |

Raw diagnostic files for this run are `/private/tmp/ixitri-route-profile-before.json` and `/private/tmp/ixitri-route-profile-after.json`. They contain only timing/size metadata for disposable fixtures. The profiler defaults to a unique temporary directory because Playwright clears its own `test-results` directory.

The database benchmark separately measured 25 uncached 2.1 MB-image SQLite reads at 335.47 ms aggregate Node CPU, versus 2.16 ms for 25 revision-checked warm full-cache reads. New access-cache regressions additionally prove that snapshots above the full-cache budget require only one full read across repeated guide lookups, perform no cleanup writes, observe changed approvals/codes/selection/counters, and cannot replace newer metadata with an older in-flight read.

## Validation and remaining risks

| Check                                                                                                                             | Result                                                                                                                                                                                                                                                                                                                   |
| --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run typecheck`                                                                                                               | Passed                                                                                                                                                                                                                                                                                                                   |
| `npm run lint`                                                                                                                    | Passed; two pre-existing unused-variable warnings in untouched `admin/views/guides.tsx` and `guides/shared-server.ts`                                                                                                                                                                                                    |
| `npm run test:database`                                                                                                           | 40 passed, 17 skipped (D1/workerd unsupported-host guards); includes new rollback, access-cache and preview-referrer checks. Final invocation used `--output=/private/tmp/ixitri-final-database-tests`.                                                                                                                  |
| `python3 scripts/database/test-transfer.py`                                                                                       | 8 passed; disposable backups only                                                                                                                                                                                                                                                                                        |
| `npm run build -- --webpack`                                                                                                      | Fresh production build passed                                                                                                                                                                                                                                                                                            |
| `PLAYWRIGHT_USE_SYSTEM_CHROME=1 npm run test:shared`                                                                              | 57 passed on the final production build (4.4 minutes), including anonymous preview exclusion; the preceding 56-test run also passed                                                                                                                                                                                      |
| `PLAYWRIGHT_USE_SYSTEM_CHROME=1 npm run test:e2e -- tests/storefront.spec.ts --output=/private/tmp/ixitri-storefront-regressions` | 1 passed (Etsy validation/evidence unit test), 8 failed: legacy tests assume removed demo guides or demo UI in storage-off mode. Existing HEAD returns no guides in that mode; no demo records were restored to satisfy these assumptions. Shared-data browser coverage exercises the real paths with isolated fixtures. |
| `npm run build:vinext`                                                                                                            | Attempted twice; blocked before compilation by macOS 12.6/workerd compatibility, not a passing Worker build                                                                                                                                                                                                              |
| Cold/warm HTML and RSC profiler                                                                                                   | Completed before and after, all measured responses 200; Worker CPU and D1 network waiting unavailable                                                                                                                                                                                                                    |

The first shared browser run passed 55/56 and caught a hidden/prerendered bootstrap regression introduced by the shell change. That implementation was corrected to fetch the first catalog while still deferring visits until activation; the original test was retained.

Cold/oversized snapshot processing, initial public/private JSON serialization, and password KDF CPU remain material risks for Workers Free. Browser loading introduces one JSON round trip for a QR shop and requires JavaScript, as do the existing interactive store and auth flows. Serving pre-rendered shells/assets or introducing an indexed read model and external image storage may be necessary if actual Worker profiles still exceed 10 ms; those larger storage/hosting changes were not made here.

No production D1 access/mutation, migration application, push, deployment, domain/route/plan change, or secret change was performed. Tests and profiling use disposable local fixtures. Encrypted backups were not touched.

**Preservation failure:** the first shared suite's existing screenshot side effects overwrote the pre-existing uncommitted bytes in `docs/previews/guide-fullscreen-reel.png`, `guide-sale-confirmation-390.png`, and `guide-sale-message-390.png`. This was missed before the run. The original uncommitted bytes could not be recovered from local Git objects or available local snapshots; regenerated versions remain. Task-start file sizes were 251,356 / 226,130 / 52,619 bytes respectively; regenerated sizes are 251,133 / 226,351 / 52,904 bytes. All four shared-test screenshot paths previously targeting `docs/previews` now target `test-results`, preventing repeat overwrites. This safety requirement was not satisfied, and the PNG changes must not be described as preserved.

## Changed files

Application:

- `src/app/(storefront)/r/[referralCode]/page.tsx`
- `src/app/guide/(auth)/login/page.tsx`, `register/page.tsx`
- `src/app/api/guide/application/route.ts`, `session/route.ts`, `metrics/route.ts`
- `src/app/api/storefront/[referralCode]/route.ts`, `visit/route.ts`, `engagement/route.ts`
- `src/app/out/[productId]/route.ts` (explicit preview exclusion; product approval and exact destination preserved)
- `src/features/guides/components/auth-form.tsx` (new), `auth-shell.tsx`
- `src/features/platform/shared-platform-reader.ts`, `server-database.ts`
- `src/features/storefront/shared-server.ts`, `rules.ts`, `components/shared-storefront.tsx`
- `src/features/storefront/components/storefront.tsx`, `preview-visitor.ts`, `traffic-requests.ts`

Validation and diagnostics:

- `tests/database/read-performance.spec.ts`, `guide-traffic.spec.ts`
- `tests/shared/worker-route-performance.spec.ts` (new)
- `tests/shared/catalog-profile.spec.ts`, `guide-sync.spec.ts`, `sale-confirmations.spec.ts` (screenshot destinations only)
- `tests/storefront.spec.ts` (additional invalid Etsy URL inputs)
- `scripts/profile-worker-routes.mjs`, `scripts/profile-http-preload.mjs` (new)
- This report; three regenerated preview PNGs as disclosed above. `next-env.d.ts` is generated by the installed build/typegen tools and was already modified at task start.
