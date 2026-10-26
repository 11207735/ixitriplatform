# IXITRI database migration and local validation

All work belongs on `cloudflare-setup`. Nothing in the migration tooling deploys a Worker or connects to remote D1. Do not run a remote migration/import or publish a Worker as part of this change.

## Storage audit

The original SQLite database has five tables:

| Table                   | Contents                                                |
| ----------------------- | ------------------------------------------------------- |
| `platform`              | Singleton `id=1`, integer revision, JSON platform state |
| `guide_credentials`     | Guide ID and existing `scrypt-v1` password hash         |
| `guide_password_resets` | Guide ID, hashed one-use token, expiration              |
| `guide_login_limits`    | Hashed login key, attempts, expiration                  |
| `login_limits`          | Global admin failures and expiration                    |

`PlatformState` contains guide accounts, approval and verification status, profiles and bank details, permanently assigned referral codes, products and commissions, collections, store designs, inline uploaded images, wallets, sales, transfer records, settings, gifts, messages, dismissals, cards, audit history and presence. Existing/unknown JSON properties are retained by the transfer; balances are never recalculated during export/import.

Database consumers and their dependent interfaces:

- Admin session and platform APIs: sign-in, sync, product/catalog/editor/language settings, guides and approval, account/profile permissions, bank details, messages, gifts, cards and the admin dashboard.
- Admin sales and transfer APIs: commission confirmation, corrections/deletions, bank-transfer history and financial audit/messages; the guide overview, wallet, monthly progress and transfers consume the resulting snapshot.
- Admin guide access/reset APIs; guide access/reset routes; guide session and application APIs: legacy setup links, password authentication, credential-bound sessions, pending applications, verification, recovery and approval.
- Guide profile API and private workspace service/API: account editing, shop names/photos and private dashboard data. Message deletion remains Admin-only.
- Shared storefront service/API, `/r/[referralCode]`, preview pages and `/out/[productId]`: public product/profile projection, ETags, approval enforcement, referral ownership and approved Etsy destinations. Client storefronts continue polling the same endpoints.
- Auth layouts, Admin layout, registration/login pages and preview editor use the storage feature flag; their existing responsive interfaces are unchanged.

All server filesystem writes originated in SQLite directory/database/WAL creation. They now live in the explicitly selected Node-only adapter. Workers always require `env.DB` through `cloudflare:workers`, even when a build machine's `.env.local` selects SQLite. There is no Worker filesystem fallback. Vite aliases the Node adapter to a throwing Worker-only stub so `node:sqlite` and the adapter's filesystem code are excluded from Worker bundles; standard Next.js continues importing the real adapter. Local scripts also write `.env.local` (`setup-shared-storage.mjs`) and generated preview videos (`generate-product-reels.mjs`); these remain developer tools. Build/test/preview scripts write generated artifacts. Browser `localStorage` remains in the demo workspace, follows, likes and saved-product preferences; it is not server persistence. Image uploads are processed in the browser and stored inline in the platform snapshot, not uploaded to a filesystem.

The audit found an existing ignore rule for `out/` that also hid `src/app/out/[productId]/route.ts`. This change explicitly includes that source route in Git.

### Existing feature gaps

There is no event/attribution table or working server visit/click tracker. The outbound handler explicitly returns `X-IXITRI-Tracking: unavailable`; a redirect never earns a commission. Existing counters and referral codes are preserved. The approved Etsy destination map is empty, so redirects continue to fail closed until authentic listings are configured. No order or attribution is fabricated.

There is no separate withdrawal-request model, endpoint or UI in the current project. Existing `processing`, `paid` and `failed` bank transfer records are preserved, including amounts, currencies, references, notes and timestamps. A withdrawal-request workflow would be a separate feature.

## Schema and transaction design

`0001_legacy_schema.sql` creates the original five tables without data. `0002_chunked_snapshots.sql` adds `platform.write_token`, ordered `platform_state_chunks`, and expiration indexes. A legacy unchunked row remains readable; local SQLite performs this additive upgrade in a transaction. D1 performs no implicit schema creation or demo seeding: an empty database fails closed until explicitly initialized/imported.

The existing real snapshot is 3,163,782 bytes. D1 limits rows to 2 MB and SQL statements to 100 KB, so transferring the original singleton row verbatim would fail. Snapshots are split into at most 12,000 UTF-16 code units without breaking surrogate pairs, keeping chunks below 48 KB UTF-8. Export uses equivalent bounded Unicode chunks. The first chunk stays in `platform.state`; remaining chunks are ordered in `platform_state_chunks`. A single SELECT joins them for a consistent read. A saved `platform.state` alone is no longer valid JSON; use the adapter or export tool to reconstruct it.

Snapshot writes use a single atomic `batch`: revision compare-and-swap, a unique write token, guarded old-chunk removal and guarded new-chunk insertion. Only the winning revision can change chunks. Application credentials are inserted in that same batch; a duplicate credential rolls back the profile and revision. SQLite implements equivalent semantics using `BEGIN IMMEDIATE` with no await inside the transaction. Workers use D1 batch transactions, never interactive `BEGIN`/`COMMIT` across requests.

Sales/transfers continue to validate the latest snapshot, use integer minor units, enforce unique confirmation IDs/order references/transfer references, reject overpayments and retry revision conflicts up to three times. Duplicate requests return the existing result. Sale corrections cannot remove paid earnings. Financial data and associated messages/audit changes commit together. Existing sale-deletion tombstones in audit history remain intact.

Password resets condition the credential write on the unexpired token and current platform revision, then consume the token in the same batch. A concurrent suspension or another reset cannot authorize a stale reset. Guide sessions remain bound to a credential digest; password sign-in binds the issued session to the exact hash that was verified, preventing an intervening reset from minting a session for the replacement password. Existing hash formats and authentication cookies are retained.

Sources: [D1 limits](https://developers.cloudflare.com/d1/platform/limits/), [D1 batch transactions](https://developers.cloudflare.com/d1/worker-api/d1-database/), [Workers crypto support](https://developers.cloudflare.com/workers/runtime-apis/nodejs/crypto/). Runtime tests also check scrypt digest compatibility and Worker secret availability.

## Verified private backup and transfer

The SQLite online backup API copied committed WAL data consistently without checkpointing or rewriting the source. Files are created with private permissions outside Git:

- Backup: `/Users/ojpack/ixitri-backups/platform-20261026T142221378035Z.sqlite`
- Backup manifest: same basename with `.manifest.json`
- D1 transfer: `/Users/ojpack/ixitri-backups/platform-20261026T142221378035Z.backup.sql`
- Transfer manifest: same basename with `.manifest.json` (that is, `platform-20261026T142221378035Z.backup.manifest.json`)

Backup SHA-256: `f27a01b338bc7e0c53aa4faeb4b7189e111f208ad8f02de135e1fb11f0b30460`.

Exact original state SHA-256: `8738d802198916361ecb499f48d1810c39160a01dd460b33e728ec11eed5776c`.

The backup has revision 52, 7 guides, 9 products, 5 transfers, 5 sales, 78 audit entries and 2 credential records. All five source tables passed integrity checking. Rehearsal imported the actual transfer into a fresh in-memory database, reconstructed the exact original JSON, and compared every authentication/rate-limit row successfully. The transfer uses 263 additional chunk rows.

Exports contain private profiles, bank data and password hashes. Keep them outside Git, CI artifacts, public storage and chat/log output. Transfer tools never print row contents or credentials. They create new files exclusively and refuse to replace an existing export. The SQL import guard rejects any nonempty core table and permits subsequent statements only with that export's unique guard token. No upsert/replacement or balance adjustment is used. Import only into a fresh database with the application offline; an interrupted import requires a fresh rehearsal/target, not ad-hoc merging.

Repeat the offline verification at any time:

```sh
python3 scripts/database/verify-transfer.py \
  --source /Users/ojpack/ixitri-backups/platform-20261026T142221378035Z.sqlite \
  --sql /Users/ojpack/ixitri-backups/platform-20261026T142221378035Z.backup.sql
```

For a newer snapshot, use a NEW output name. Stop writes for the final cutover snapshot and keep the source available for rollback:

```sh
python3 scripts/database/backup-sqlite.py \
  --source data/platform.sqlite \
  --directory /Users/ojpack/ixitri-backups
python3 scripts/database/export-d1.py \
  --source /absolute/path/to/NEW-verified-backup.sqlite \
  --output /absolute/private/path/NEW-transfer.backup.sql
python3 scripts/database/verify-transfer.py \
  --source /absolute/path/to/NEW-verified-backup.sqlite \
  --sql /absolute/private/path/NEW-transfer.backup.sql
```

## Exact next steps

1. On Linux or a supported macOS host (workerd requires macOS 13.5+), run the checks below. GitHub Actions runs typecheck, both SQLite/D1 database tests, transfer-tool tests and the vinext build without deploying or applying remote migrations.

```sh
npm ci
npm run typecheck
npm run lint
npm run test:database
python3 scripts/database/test-transfer.py
npm run build:vinext
npm run build -- --webpack
PLAYWRIGHT_USE_SYSTEM_CHROME=1 npm run test:shared
```

Use `PLAYWRIGHT_USE_SYSTEM_CHROME=1` only when Chrome is installed; otherwise install Playwright Chromium and omit that variable. The standard Node development path remains `IXITRI_SHARED_STORAGE=sqlite` with `npm run dev`. The database path can be explicitly set to a disposable copy for testing.

2. Re-run the real-data offline verification above. An import into an isolated local D1 simulator can then use the installed `cf` CLI, with `--local` on EVERY command. `cf` requires a database UUID, not the `DB` binding name or database name. Obtain the UUID for the existing TEST database through its dashboard. These commands target only a fresh, disposable simulator directory and do not populate the app's Vite development store:

```sh
npx cf d1 migrations apply <TEST_DATABASE_UUID> \
  --local --persist-to /absolute/private/path/NEW-local-d1-rehearsal --dir migrations
python3 scripts/database/sql-to-batch.py \
  --sql /absolute/private/path/NEW-transfer.backup.sql \
  --output /absolute/private/path/NEW-transfer.batch.json
npx cf d1 query <TEST_DATABASE_UUID> \
  --local --persist-to /absolute/private/path/NEW-local-d1-rehearsal \
  --batch @/absolute/private/path/NEW-transfer.batch.json
```

Do not send the entire multi-megabyte SQL file as a single `--sql` string. The converter preserves individual statement boundaries, verifies the transfer checksum, and emits a private batch file. Local D1 execution was not possible on this macOS 12.6 machine, so simulator commands and D1 runtime/crypto tests still require the supported host. The `DB` binding has `dev.remote=false`; normal vinext development must stay local. An uninitialized Vite D1 store intentionally reports that import is required.

3. Before any separately authorized remote test cutover: verify the UUID corresponds to `ixitri-platform-test`, inspect/back up any existing target contents, keep the app offline during migration/import, preserve the source, and provision the server-only `IXITRI_ADMIN_PASSWORD` and `IXITRI_SESSION_SECRET` through secret bindings. Preserve the existing session secret privately if retaining sessions is required. Apply migrations in order and import the verified data only after approval; never replace a nonempty target. Verify guide counts, credential counts, exact state digest, per-guide/per-currency balances, sales, transfers and referral ownership before enabling traffic. No remote commands or deploy commands were run or authorized here.

## Remaining security and operational concerns

- Scrypt parameters and hash formats are preserved. Their CPU/memory costs must be measured against the chosen Workers plan before public use; Linux runtime tests establish compatibility but do not establish production capacity.
- The existing Admin workspace endpoint remains highly privileged and can replace financial fields/audit records with a valid current revision. Normal sale/transfer APIs enforce idempotency and payout checks, but a trusted Admin can bypass them through bulk state import/edit. Fine-grained financial authorization, durable append-only accounting and financial-only write endpoints would require a separate application design change.
- The existing global Admin failure counter can be used to temporarily lock out legitimate administrators, and its separate allowance/failure calls do not impose a strict limit on simultaneous attempts. Guide counters are atomic; both types are durable and retain their existing policy.
- Global snapshot writes serialize unrelated users; large inline assets and two-second public polling increase D1 read/write cost and can hit limits. Chunks solve the row-size issue but do not normalize accounting or move assets to R2. Load testing, eventual table normalization and asset storage are recommended before scaling.
- The 24 MB workspace cap now counts UTF-8 bytes at persistence. A near-limit request may be rejected even when its JavaScript character count passed the old HTTP check. Existing data is well below that cap.
- No production data, secret value, remote D1 state or branch other than `cloudflare-setup` was changed. The source database and original files remain present. Only future local SQLite application writes use the additive chunk schema. Once a database has chunked writes, older application code cannot read `platform.state` directly; rollback must use a verified backup copy with the corresponding application version.
