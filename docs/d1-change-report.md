# IXITRI D1 change report

Branch: `cloudflare-setup`. All changes are local and uncommitted. No remote migrations, data imports, deployment, main-branch changes or secret updates were performed.

## Result

The server database layer now exposes asynchronous operations backed by Cloudflare Workers `env.DB` or persistent local SQLite. Versioned migrations preserve the original schema and add bounded snapshot chunks. Atomic revision-checked batches preserve profile/credential consistency and financial updates; existing sale/transfer replay protection is retained. Password sessions bind to the hash actually verified. Vite excludes the Node SQLite adapter from Worker bundles. Responsive UI source and styles are unchanged.

The existing source database still has its original schema and revision 52. All five source tables were compared with the verified backup and match exactly. The backup/import rehearsal preserves the exact JSON, both password records, seven guides, nine products, five sales and five transfers. Backups and transfer files are private and outside Git.

## Validation

| Check                                                | Result                                                                                                      |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `npm run build -- --webpack`                         | Passed on the final application code before the Vite-only adapter exclusion                                 |
| `npm run typecheck` and final `npx tsc --noEmit`     | Passed                                                                                                      |
| `npm run lint`                                       | Passed                                                                                                      |
| `npm run test:database`                              | 8 SQLite tests passed; 8 D1/Workers tests skipped on unsupported macOS                                      |
| `PLAYWRIGHT_USE_SYSTEM_CHROME=1 npm run test:shared` | All 30 tests passed                                                                                         |
| `python3 scripts/database/test-transfer.py`          | All 5 tests passed, including committed WAL backup and private CLI batches                                  |
| Actual backup transfer rehearsal                     | Exact JSON/revision and every authentication/rate-limit row match; integrity passed                         |
| Source database comparison                           | All five tables still match the backup exactly                                                              |
| `git diff --check`                                   | Passed                                                                                                      |
| `npm run build:vinext`                               | Blocked: installed workerd requires macOS 13.5+, host is macOS 12.6                                         |
| Linux GitHub workflow                                | Updated to run typecheck, SQLite/D1/Workers tests, transfer tests and vinext build; not triggered or pushed |

The shared suite covers password setup/login/recovery/expiration, registration/verification, guide account and shop profiles, Admin authorization/CSRF/conflicts, cross-browser catalog/storefront sync, mobile layouts, financial corrections, concurrent/idempotent commissions and payouts, public-data privacy, outbound referral guards and permanent referral ownership. Stale storefront test expectations were updated to the existing first-name/shop-name behavior and current preview-editor label; UI behavior was preserved.

## Blockers and security findings

D1 runtime behavior, Worker crypto/secret compatibility and the final vinext bundle still need the supported Linux/macOS host. CI includes those checks but no CI result is claimed. Do not cut over until they pass.

The app currently has no real visit/click attribution service, no approved Etsy destinations and no separate withdrawal-request workflow; existing referral codes/counters and bank-transfer statuses are preserved. Normal financial APIs retain duplicate/overpayment protection, but the highly privileged bulk Admin state endpoint can edit financial and audit fields directly. The existing global Admin limiter can lock out legitimate users and does not strictly serialize simultaneous password attempts. Large snapshots, inline images and two-second polling carry D1 cost/contention risks. Scrypt CPU/memory consumption needs production-plan testing. The migration guide details these limits and rollback considerations.

## Next steps

1. Review these local changes, then run `npm ci`, `npm run typecheck`, `npm run lint`, `npm run test:database`, `python3 scripts/database/test-transfer.py` and `npm run build:vinext` on Linux or macOS 13.5+. All 16 database/runtime tests should execute on a supported host.
2. Repeat `verify-transfer.py` with the private backup and SQL paths in [the migration guide](d1-migration.md). The guide provides exact commands for fresh backups, export, checksum verification and an isolated local D1 rehearsal with `--local` on every Cloudflare command.
3. Keep remote D1 and public deployment untouched. A later authorized test cutover must verify the test database UUID and target contents, provision server secrets privately, freeze source writes, take a fresh backup, apply migrations in order, import only into an empty offline target and compare balances/credentials/referrals before traffic. Existing target information must never be overwritten.

## Every changed file

47 files:

- `.env.example` — modified
- `.github/workflows/cloudflare-build.yml` — modified
- `.gitignore` — modified
- `cloudflare.config.ts` — modified
- `docs/d1-change-report.md` — new
- `docs/d1-migration.md` — new
- `migrations/0001_legacy_schema.sql` — new
- `migrations/0002_chunked_snapshots.sql` — new
- `package-lock.json` — modified
- `package.json` — modified
- `playwright.config.ts` — modified
- `playwright.database.config.ts` — new
- `scripts/database/backup-sqlite.py` — new
- `scripts/database/export-d1.py` — new
- `scripts/database/sql-to-batch.py` — new
- `scripts/database/test-transfer.py` — new
- `scripts/database/verify-transfer.py` — new
- `src/app/(storefront)/preview/shops/[id]/page.tsx` — modified
- `src/app/(storefront)/r/[referralCode]/page.tsx` — modified
- `src/app/api/admin/guides/[id]/access/route.ts` — modified
- `src/app/api/admin/guides/[id]/password-reset/route.ts` — modified
- `src/app/api/admin/platform/route.ts` — modified
- `src/app/api/admin/sales/route.ts` — modified
- `src/app/api/admin/session/route.ts` — modified
- `src/app/api/admin/transfers/route.ts` — modified
- `src/app/api/guide/application/route.ts` — modified
- `src/app/api/guide/profile/route.ts` — modified
- `src/app/api/guide/session/route.ts` — modified
- `src/app/api/storefront/[referralCode]/route.ts` — modified
- `src/app/guide/access/route.ts` — modified
- `src/app/guide/reset-password/route.ts` — modified
- `src/app/out/[productId]/route.ts` — new
- `src/features/guides/password-reset.ts` — modified
- `src/features/guides/server-access.ts` — modified
- `src/features/guides/shared-server.ts` — modified
- `src/features/platform/database-driver.ts` — new
- `src/features/platform/platform-database.ts` — new
- `src/features/platform/server-database.ts` — modified
- `src/features/platform/sqlite-database.ts` — new
- `src/features/platform/sqlite-workers-disabled.ts` — new
- `src/features/storefront/shared-server.ts` — modified
- `src/types/cloudflare.d.ts` — new
- `tests/database/persistence.spec.ts` — new
- `tests/database/workers-auth.spec.ts` — new
- `tests/shared/guide-sync.spec.ts` — modified
- `tests/shared/storage-boundaries.spec.ts` — new
- `vite.config.ts` — modified
