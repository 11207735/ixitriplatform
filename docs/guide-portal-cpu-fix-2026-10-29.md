# Guide QR and Contact Support — local implementation for review

No deployment, production D1 access, migration, secret change, referral-code change, or financial mutation was performed. Existing uncommitted catalog, traffic, Likes, localization, and authentication work was retained. Test fixtures use disposable local databases only.

## Findings

`/guide`, `/guide/qr`, `/guide/profile`, and `/guide/messages` shared a dynamic server layout calling `getPrivateGuideSnapshot()`. That authenticated the request, loaded the platform view, selected products/messages/transfers, and passed the entire guide snapshot into a client provider as RSC props. Client components still render on the server during an HTML request. Thus even the QR and support pages could serialize catalog images and server-render substantial UI. A warm database cache avoided reconstruction, but did not avoid that projection, RSC serialization, or HTML rendering. Cold isolates and changed revisions still paid for full JSON reconstruction and cleanup.

Guide links had default prefetch behavior, including Profile, QR, Messages, and public storefront previews. These created opportunities for extra server requests. Installed Next and vinext both support `prefetch={false}`; it is now explicit throughout private guide navigation and preview links.

The drawer's Contact Support action actually linked to WhatsApp. The separate header mail icon already linked to `/guide/messages`, the existing IXITRI Support inbox. Contact Support now uses that same internal inbox and closes the drawer. Its anchor class, label, icon, placement, and CSS remain unchanged. The inbox's existing message history, recipient filtering, sale/transfer updates, action links, retention, and Admin-only deletion remain intact; no new chat or send-message service was added.

The reported `/guide/profile?_rsc=...` failure could come from navigation or the adjacent Edit Profile link's prefetch; the WhatsApp URL itself does not request that route. A request URL and CPU termination do not identify the hot internal function. These code paths establish avoidable work, not proof of the exact function responsible for the October 29, 15:05 Morocco invocation or the earlier 94 ms failure. No production CPU profile was available.

QR encoding already ran in browser effects, so it was not established as the server CPU culprit. Its module was nevertheless eagerly imported; both QR encoders now import it only when the browser needs a QR/card. URL, encoding settings, colors, downloads, and referral identity are preserved.

## Implementation

- The server layout still validates the guide session and current credential version, or the existing Admin session. Invalid sessions redirect as before. It no longer loads or projects a platform snapshot.
- New `GuidePortal` initially renders a small loading state and fetches `/api/guide/workspace` once on mount. That existing no-store API still validates session credentials, approved status, identity, and recipient/record ownership before releasing private data. A suspended guide can receive the empty page shell but cannot load private workspace data. No private data is embedded in HTML or RSC.
- The retained layout keeps `SharedGuideProvider` across ordinary client navigation. The shell and page views render after the browser receives the authorized snapshot. No global private snapshot cache was added. Errors offer an explicit retry; 401 responses redirect to login; unmounts cancel loading.
- Effects depend on the router's `replace` method rather than its wrapper object, avoiding refresh-effect resets if vinext changes the wrapper identity during navigation.
- Focus/visibility events coalesce instead of queuing another complete workspace read. A one-second resume-event window suppresses duplicate focus/visibility signals. Explicit mutation invalidations still bypass that window and queue a follow-up read if necessary.
- The ten-hour workspace timer and existing lightweight four-second guide metrics polling are retained. Public visit receipts, preview exclusions, Likes, Etsy destinations/clicks, public storefront rendering, localization, database readers, migrations, and financial operations were not changed by this task.

## Evidence and verification

The new shared regression uses an image-heavy isolated fixture. Observed response sizes were 14,334–15,028 bytes for HTML and 10,092–10,598 bytes for RSC across the four affected private routes. The authorized workspace response was 629,027 bytes. Neither the private catalog marker nor private support body appeared in HTML/RSC. These are local Next/Node payload measurements, not vinext CPU measurements or a before/after production benchmark.

The same test observes exactly one workspace request after a hard reload, followed by client navigation through Overview, Profile, QR, and Contact Support/Messages. It observes zero speculative prefetches and zero storefront/visit requests while opening or hovering the menu/preview links. It decodes the QR to the correct origin plus `/r/GUIDE_ABDE`, checks the displayed referral code, verifies recipient-specific history, and confirms unchanged metrics and database snapshot. A second test covers bootstrap failure/retry, combined focus/visibility refreshes, suspension, and unauthenticated access.

The existing database benchmark with a 2.1 MB image reported 326.123 ms process CPU for 25 uncached SQLite reads and 1.280 ms for 25 warm view reads. Warm reads issued zero snapshot SELECTs and zero writes. This measures the existing preserved database cache; it is not a speedup attributable to this change or an estimate of Worker CPU.

Final checks:

| Command                                              | Outcome                                                                                                                    |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck`                                  | Passed.                                                                                                                    |
| `npm run lint`                                       | Passed; two existing unused-variable warnings in Admin guides and the guide snapshot projection.                           |
| `npm run test:database`                              | 34 passed; 15 skipped (14 D1 tests and one Workers authentication test) by unsupported-macOS guards.                       |
| `npm run build -- --webpack`                         | Passed; supplies the production Next server used by shared tests.                                                          |
| `PLAYWRIGHT_USE_SYSTEM_CHROME=1 npm run test:shared` | All 54 passed in 3.9 minutes, including the two new portal regressions.                                                    |
| `npm run build:vinext`                               | Attempted; blocked before compilation by runtime type generation: installed workerd requires macOS >=13.5, host is 12.6.0. |
| Focused formatting and `git diff --check`            | Passed.                                                                                                                    |

An initial lint run overlapped test-output cleanup and failed to enumerate `test-results`; another found a new synchronous QR-effect state update, which was corrected. An initial Next build overlapped vinext route-type generation and failed on generated types; the sequential rerun passed. The first shared-test launch could not bind the sandboxed local port; the approved rerun outside the sandbox passed. These are resolved local attempts, separate from the remaining vinext runtime blocker.

The legacy browser-local `tests/guide-navigation.spec.ts` expectation was updated for the support destination; that legacy suite was not executed. The shared production-mode tests exercise the authorized portal, CSS, navigation, QR decoding, inbox permissions, real visit/click tracking, persistent Likes, EN/FR/ES, Arabic fallback, ten-hour refresh, and queued mutation invalidations. Existing screenshot artifacts were restored after tests to preserve their pre-test contents.

## Linux GitHub Codespaces verification

Use a Linux Codespace with glibc >=2.35 and Node >=22.13. Keep all test data isolated; the commands below do not deploy or apply production migrations. Run the build commands sequentially because both frameworks generate route types.

```sh
npm ci
npx playwright install --with-deps chromium
npm run typecheck
npm run lint
npm run test:database
npm run build -- --webpack
npm run test:shared
npm run build:vinext
```

On supported Linux, all 15 previously skipped D1/Workers tests should execute. The shared suite uses Next/Node with a disposable SQLite database; passing it does not prove vinext runtime behavior. The vinext build must also succeed. The existing GitHub workflow runs database tests and the vinext build but does not run the complete shared browser suite.

For runtime CPU profiling, run `npm run dev:vinext` in that Codespace with local-only D1 data and development credentials, using the existing local rehearsal guidance in `docs/d1-migration.md`. `cloudflare.config.ts` configures `DB` with `dev.remote: false`; keep it local. Do not run deployment commands, remote migration commands, or change production secrets. With browser DevTools attached to the local Worker, profile cold and warm direct loads and client transitions for `/guide`, `/guide/qr`, `/guide/profile`, `/guide/messages`, `/api/guide/workspace`, and `/r/<existing-referral-code>`. Check that vinext retains the provider and does not refetch the workspace per transition. Repeat after a local catalog revision changes and with representative inline-image sizes. Local timings are useful diagnostics but cannot enforce the production Free-plan limit.

## Remaining risk and later production verification

Cloudflare documents a 10 ms CPU allowance per HTTP request on Workers Free: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/). Cold snapshot reconstruction, workspace API JSON serialization, unchanged public storefront SSR, credential setup/login hashing, and genuinely changed/oversized states remain potential CPU pressure. This change removes repeated private page snapshot serialization and SSR; it does not guarantee every request fits 10 ms. See also [Cloudflare's Error 1102 guidance](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-1xxx-errors/error-1102/).

After review and a separately authorized deployment, verify CPU time and `exceededCpu` outcomes in Workers invocation logs for those routes, including cold isolates, real image-heavy records, and concurrent users. Verify the same existing QR on a separate signed-out phone, correct public guide identity, one real visit receipt, persistent Likes, exact Etsy destination/click attribution, zero guide/Admin-preview visits, and intact support permissions/history. No production verification or resolution of Error 1102 is claimed here.

## Exact files changed by this task

Rendering, synchronization, and QR loading:

- `src/app/guide/(portal)/layout.tsx`
- `src/features/guides/components/guide-portal.tsx` (new)
- `src/features/platform/guide-context.tsx`
- `src/features/platform/guide-card.tsx`
- `src/features/guides/components/qr-tools.tsx`

Support destination and/or prefetch settings only:

- `src/features/guides/components/dashboard-shell.tsx`
- `src/features/guides/components/navigation-drawer.tsx`
- `src/features/guides/components/profile-menu.tsx`
- `src/features/guides/components/my-store-menu-item.tsx`
- `src/features/guides/components/message-action.tsx`
- `src/features/guides/views/catalog.tsx`
- `src/features/guides/views/messages.tsx`
- `src/features/guides/views/overview.tsx`
- `src/features/guides/views/profile.tsx`
- `src/features/guides/views/sharing.tsx`
- `src/features/guides/views/store.tsx`
- `src/features/guides/views/transfers.tsx`
- `src/features/guides/views/wallet.tsx`

Tests and report:

- `tests/shared/guide-portal-performance.spec.ts` (new)
- `tests/guide-navigation.spec.ts` (support destination expectation)
- `docs/guide-portal-cpu-fix-2026-10-29.md` (new)

Other files shown by `git status` were already changed before this task. In particular, the pre-existing traffic/Likes migrations and storefront/catalog/database changes were not replaced.
