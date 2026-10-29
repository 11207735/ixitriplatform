# Local D1 migration rehearsal — 2026-10-26

Decision: **do not proceed with a remote test migration yet.** Exact-data offline checks passed, but this host cannot run the documented local D1 simulator. The actual backup still needs a successful workerd/D1 import and verification on Linux or supported macOS. The reported passing GitHub Actions run tests synthetic fixtures; it does not import this private backup.

All work used `cloudflare-setup`. No command used `--remote`, modified remote D1, deployed, or committed. Application source was unchanged. New real-data copies stayed outside the repository; private records and secrets were never printed. The only repository addition is this report; Next-generated declarations and test-generated preview screenshots were restored after validation.

## Exact data verification

The existing backup and SQL transfer were read without replacing them. Their manifests and checksums passed. SQLite integrity and foreign-key checks passed.

A final read-only verification against the current `data/platform.sqlite` also passed: its revision, exact reconstructed JSON and all authentication/rate-limit rows match this transfer. The original source, backup, manifests, transfer and existing SQLite sidecars were unchanged across all nine baseline file checks.

| Original table | Backup rows | Exact imported match |
| --- | ---: | --- |
| `platform` | 1 | Yes: singleton ID, revision and reconstructed JSON bytes |
| `guide_credentials` | 2 | Yes, including existing password hashes |
| `guide_password_resets` | 0 | Yes, still empty |
| `guide_login_limits` | 1 | Yes, all columns |
| `login_limits` | 1 | Yes, all columns |

- Revision: **52**; reconstructed state: **3,163,782 UTF-8 bytes**.
- Backup SHA-256: `f27a01b338bc7e0c53aa4faeb4b7189e111f208ad8f02de135e1fb11f0b30460`.
- State SHA-256: `8738d802198916361ecb499f48d1810c39160a01dd460b33e728ec11eed5776c`.
- SQL SHA-256: `e27fd6d822fba750080f2c5ec1d4f9a7e769040b0159c6409c2fb791c4eedb41`.
- All JSON properties, including unknown properties, matched. Counts: 7 guides, 9 products, 5 sales, 5 transfers, 78 audit entries.
- All seven inline image strings and decoded image bytes matched: 3,124,021 encoded bytes and 2,342,894 decoded bytes in total.
- Complete guide records, wallet fields, bank details, sales, transfers, audit entries, messages, and referral ownership matched without balance recalculation or modification during transfer.
- The actual application adapter read the imported snapshot and credentials correctly. Calling the application's existing balance function on source and imported states gave identical results for all **8 guide/currency pairs**. No individual balances or private record contents were printed.

## Storage, limits, idempotency and rollback

These results were obtained with SQLite, including the application's actual adapter, and are not a substitute for real D1 execution:

- 264 snapshot chunks: first chunk in `platform`, plus 263 ordered chunk rows. Maximum UTF-8 chunk size: **12,025 bytes**. Chunk ordering and full reconstruction passed.
- The private CLI batch contains **270 separate statements**; maximum statement size: **12,221 bytes**; bound parameters: zero. The SQL-to-batch conversion preserved every statement and Unicode character exactly.
- The real transfer successfully imported with SQLite limits explicitly set to 100,000-byte SQL, 2,000,000-byte row/string and 100 bound parameters. The actual adapter exercised statements up to 158 bytes with at most 4 parameters; its largest exercised save batch had 269 statements.
- The application reads the full snapshot with one SELECT and writes through one atomic batch. Its Unicode splitter preserved surrogate pairs; its 24 MB cap rejected an oversized snapshot before any write.
- Opening a copy of the real legacy backup twice through the actual SQLite adapter preserved revision, state and credentials. This verifies the adapter's migration guard. **D1 CLI migration tracking and a second `migrations apply` remain unverified locally.** The raw second migration is additive and must not be blindly executed twice.
- Replaying the transfer failed safely and changed no rows, including when execution continued after constraint errors. Each original table, when independently populated, prevented import without changing existing data. Import refusal is intentional; a replay is not a successful no-op.
- Re-exporting and re-importing the chunked database reconstructed the original revision and JSON exactly.
- Interrupted imports after statements 2, 3, 5, 135 and 269 could not be merged with a differently guarded export, even when execution continued after errors. Discard an interrupted target and start fresh.
- A late import error rolled back all imported rows. A duplicate credential in an actual application save restored every snapshot chunk, revision and credential. Stale revisions changed no rows.
- A rollback copy of the legacy backup matched its exact file digest and remained readable. Rolling back the additive schema transaction restored the original schema and snapshot. Once chunked writes occur, rollback requires the preserved legacy backup with compatible application code.
- Private data files had mode `0600` inside a `0700` rehearsal directory. Original source, backup, manifests and SQL transfer checksums remained unchanged.

The measured statements, rows and parameter counts fit [Cloudflare's documented D1 limits](https://developers.cloudflare.com/d1/platform/limits/). That documentation states that one `batch()` counts as one query for the invocation limit; per-statement limits still apply. Actual D1 latency, its 30-second batch deadline, and Workers execution capacity were not measured here.

## Commands and results

Working directory for all commands: `/Users/ojpack/esty aff`.

The UUID below is an isolated simulator identifier, not a verified remote test-database UUID. The existing configuration contains the database name, not its UUID. No dashboard or remote API lookup was performed.

```sh
python3 scripts/database/verify-transfer.py --source /Users/ojpack/ixitri-backups/platform-20261026T142221378035Z.sqlite --sql /Users/ojpack/ixitri-backups/platform-20261026T142221378035Z.backup.sql
python3 scripts/database/test-transfer.py
npm run test:database
npx --no-install cf d1 migrations apply 1d44c1fd-2031-4edb-a97a-a9c2a621a10c --local --persist-to /private/tmp/ixitri-local-d1-20261026-2xisx4wi/simulator --dir migrations
python3 scripts/database/sql-to-batch.py --sql /Users/ojpack/ixitri-backups/platform-20261026T142221378035Z.backup.sql --output /private/tmp/ixitri-local-d1-20261026-2xisx4wi/transfer.batch.json
python3 /private/tmp/ixitri-local-d1-20261026-2xisx4wi/audit-rehearsal.py
npm run typecheck && npm run lint
npm run build:vinext
IXITRI_SHARED_STORAGE=sqlite IXITRI_DATABASE_PATH=/private/tmp/ixitri-local-d1-20261026-2xisx4wi/build-disposable.sqlite npm run build -- --webpack
node /private/tmp/ixitri-local-d1-20261026-2xisx4wi/audit-adapter.mjs
PLAYWRIGHT_USE_SYSTEM_CHROME=1 npm run test:shared
python3 scripts/database/verify-transfer.py --source data/platform.sqlite --sql /Users/ojpack/ixitri-backups/platform-20261026T142221378035Z.backup.sql
git restore -- docs/previews/guide-fullscreen-reel.png docs/previews/guide-sale-confirmation-390.png docs/previews/guide-sale-message-390.png
```

| Command/check | Result |
| --- | --- |
| Existing real transfer verifier | Passed: exact revision, state and authentication tables |
| Transfer-tool tests | 5 passed |
| Database tests | 8 passed; 8 skipped due unsupported workerd host |
| Local D1 migrations apply | Blocked before migrations/import: unsupported macOS |
| SQL-to-batch | Passed; private file created, 270 statements |
| Extended private offline audit | Passed; results listed above |
| Actual application adapter audit | Passed; results listed above |
| Typecheck and lint | Both passed |
| vinext build | Blocked by unsupported workerd host |
| Standard Next.js webpack build | Passed, using a disposable SQLite path |
| Shared UI/API tests | 30 passed (2.0 minutes), including authentication, recovery, images, cross-device sync, financial idempotency and privacy boundaries |
| Final current-source transfer verifier | Passed: revision 52, exact state and authentication/rate-limit rows |

`audit-rehearsal.py` ran three times: its first run stopped in the extra rollback check because the temporary audit split a SQL comment at a semicolon. The helper was corrected to use SQLite's statement-boundary parser; both subsequent runs passed, with interruption checks added to the final run. This did not alter the source database or migration files. The adapter audit passed on its first run.

The shared test command first failed because the sandbox denied listening on `127.0.0.1:3101`; the identical command was rerun with approved escalation and its configured disposable test database. All test credentials are the repository's synthetic fixtures.

The screenshot restore command likewise ran twice: the sandbox first denied Git's index lock, and the identical command succeeded with approved escalation. Only the three screenshots generated by this test run were restored. The original working tree was clean.

Read-only inspection also used `pwd`, `git status --short`, `git branch --show-current`, `git diff --exit-code`, `sw_vers`, `node --version`, `python3 --version`, `rg`/`rg --files`, `cat`, `sed`, and small Python inspections for file checksums, permissions and installed CLI behavior. An initial documentation read used a nonexistent `.mdx` filename; the installed `.md` guide was then read successfully. `command -v docker; command -v podman; command -v colima` found no available local Linux container runner. No dependency installation was needed.

Rehearsal helpers and machine-readable results are private local artifacts:

- `/private/tmp/ixitri-local-d1-20261026-2xisx4wi/audit-rehearsal.py`
- `/private/tmp/ixitri-local-d1-20261026-2xisx4wi/audit-adapter.mjs`
- `/private/tmp/ixitri-local-d1-20261026-2xisx4wi/offline-audit-results.json`
- `/private/tmp/ixitri-local-d1-20261026-2xisx4wi/adapter-audit-results.json`

They live in temporary storage and are not Git or CI artifacts. The generated batch and database copies contain private data and must remain private.

## Blockers and remote-test decision

`sw_vers` reports macOS **12.7.6**. Both the installed CLI and vinext build reject this host because workerd requires **macOS 13.5+**; the error text identifies the host as 12.6.0. The CLI also logged a sandbox denial while creating its telemetry preferences directory. The fatal simulator failure was the OS requirement, which broader filesystem permission cannot resolve.

Because migrations could not start, no local D1 batch import/query was attempted. Local D1 migration replay, real-data import, D1 rollback behavior, runtime authentication and latency remain unverified on this host. The passing synthetic Linux CI run does not close those real-data rehearsal gaps.

Before a separately authorized remote test migration, complete the documented real-data simulator rehearsal on Linux or macOS 13.5+, apply migrations twice to confirm tracking, import and reconstruct the exact state, compare all original tables, and exercise D1 rollback/replay. Then verify the actual UUID belongs to `ixitri-platform-test`, inspect and back up the target, require an empty target with application traffic stopped, and privately provision the server secrets. Preserve the existing session secret if session continuity is required. Keep the legacy backup available for rollback. None of those remote actions were performed or authorized by this rehearsal.
