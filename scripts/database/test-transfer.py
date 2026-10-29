#!/usr/bin/env python3
"""Local-only migration rehearsal: never opens the working database or Cloudflare."""
import importlib.util
from contextlib import closing
import json
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('export_d1', Path(__file__).with_name('export-d1.py'))
exporter = importlib.util.module_from_spec(spec)
spec.loader.exec_module(exporter)

class TransferTests(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory(prefix='ixitri-transfer-test-')
        self.addCleanup(self.folder.cleanup)
        self.source = Path(self.folder.name) / 'source.sqlite'
        self.output = Path(self.folder.name) / 'snapshot.backup.sql'
        self.state = {'guides': [{'id': 'guide-one', 'code': 'GUIDE_ONE', 'name': "O'Neil 🧭 مراكش", 'pending': {'amountMinor': 500, 'currency': 'USD'}}], 'transfers': [{'id': 'pending-withdrawal', 'status': 'processing'}], 'saleConfirmations': [{'id': 'order', 'totalAmountMinor': 500}], 'products': [{'image': 'x' * 2_100_000}], 'audit': []}
        self.raw = json.dumps(self.state, ensure_ascii=False)
        with closing(sqlite3.connect(self.source)) as db, db:
            db.executescript((ROOT / 'migrations/0001_legacy_schema.sql').read_text())
            db.execute('INSERT INTO platform VALUES(1,52,?)', [self.raw])
            db.execute('INSERT INTO guide_credentials VALUES(?,?)', ['guide-one', 'scrypt-v1:existing-hash'])
            db.execute('INSERT INTO guide_password_resets VALUES(?,?,?)', ['guide-one', 'reset-hash', 9999999999999])
            db.execute('INSERT INTO guide_login_limits VALUES(?,?,?)', ['login-key', 4, 9999999999999])
            db.execute('INSERT INTO login_limits VALUES(1,3,9999999999999)')

    def target(self):
        db = sqlite3.connect(':memory:')
        db.execute('PRAGMA foreign_keys=ON')
        for file in sorted((ROOT / 'migrations').glob('*.sql')):
            db.executescript(file.read_text())
        self.addCleanup(db.close)
        return db

    def test_online_backup_includes_committed_wal_rows_with_private_permissions(self):
        with closing(sqlite3.connect(self.source)) as source:
            source.execute('PRAGMA journal_mode=WAL')
            source.execute('INSERT INTO guide_credentials VALUES(?,?)', ['wal-user', 'wal-hash'])
            source.commit()
            result = subprocess.run([sys.executable, str(ROOT / 'scripts/database/backup-sqlite.py'), '--source', str(self.source), '--directory', str(Path(self.folder.name) / 'backups')], capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stderr)
            manifest = json.loads(result.stdout)
            backup = Path(manifest['backup'])
            with closing(sqlite3.connect(backup)) as copied:
                self.assertEqual(copied.execute('SELECT * FROM guide_credentials ORDER BY 1').fetchall(), source.execute('SELECT * FROM guide_credentials ORDER BY 1').fetchall())
            self.assertEqual(backup.stat().st_mode & 0o777, 0o600)
            self.assertEqual(manifest['integrity'], 'ok')

    def test_round_trip_preserves_every_row_and_rejects_replay(self):
        manifest = exporter.export(self.source, self.output)
        target = self.target()
        target.executescript(self.output.read_text())
        revision, first = target.execute('SELECT revision,state FROM platform').fetchone()
        raw = first + ''.join(row[0] for row in target.execute('SELECT content FROM platform_state_chunks ORDER BY part'))
        self.assertEqual(revision, 52)
        self.assertEqual(raw, self.raw)
        self.assertEqual(json.loads(raw), self.state)
        self.assertEqual(manifest['state_bytes'], len(raw.encode()))
        with closing(sqlite3.connect(self.source)) as source:
            for table in exporter.TABLES:
                self.assertEqual(source.execute('SELECT * FROM ' + table).fetchall(), target.execute('SELECT * FROM ' + table).fetchall())
        with self.assertRaises(sqlite3.IntegrityError):
            target.executescript(self.output.read_text())
        self.assertEqual(target.execute('SELECT revision FROM platform').fetchone()[0], 52)
        self.assertEqual(self.output.stat().st_mode & 0o777, 0o600)
        with self.assertRaises(FileExistsError):
            exporter.export(self.source, self.output)

    def test_nonempty_target_cannot_be_overwritten_even_if_execution_continues(self):
        exporter.export(self.source, self.output)
        target = self.target()
        target.execute('INSERT INTO guide_credentials VALUES(?,?)', ['existing', 'do-not-replace'])
        target.commit()
        sql = self.output.read_text()
        # Continue after every error, a stronger condition than a normal SQL import.
        buffer = ''
        for line in sql.splitlines(keepends=True):
            buffer += line
            if sqlite3.complete_statement(buffer):
                try:
                    target.execute(buffer)
                except sqlite3.IntegrityError:
                    pass
                buffer = ''
        self.assertEqual(target.execute('SELECT * FROM guide_credentials').fetchall(), [('existing', 'do-not-replace')])
        self.assertEqual(target.execute('SELECT count(*) FROM platform').fetchone()[0], 0)

    def test_cli_batch_preserves_unicode_quotes_and_statement_boundaries(self):
        exporter.export(self.source, self.output)
        batch = Path(self.folder.name) / 'transfer.batch.json'
        result = subprocess.run([sys.executable, str(ROOT / 'scripts/database/sql-to-batch.py'), '--sql', str(self.output), '--output', str(batch)], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        target = self.target()
        for entry in json.loads(batch.read_text()):
            target.execute(entry['sql'], entry['params'])
        first, = target.execute('SELECT state FROM platform').fetchone()
        raw = first + ''.join(content for content, in target.execute('SELECT content FROM platform_state_chunks ORDER BY part'))
        self.assertEqual(raw, self.raw)
        self.assertEqual(batch.stat().st_mode & 0o777, 0o600)

    def test_chunked_sqlite_can_be_exported_again_without_data_changes(self):
        exporter.export(self.source, self.output)
        target = self.target()
        target.executescript(self.output.read_text())
        upgraded = Path(self.folder.name) / 'upgraded.sqlite'
        with closing(sqlite3.connect(upgraded)) as disk:
            target.backup(disk)
        other = Path(self.folder.name) / 'second.backup.sql'
        manifest = exporter.export(upgraded, other)
        self.assertEqual(manifest['state_bytes'], len(self.raw.encode()))
        self.assertEqual(manifest['revision'], 52)

    def test_traffic_rows_survive_export_and_rehearsal_without_touching_platform_or_credentials(self):
        with closing(sqlite3.connect(self.source)) as source, source:
            source.executescript((ROOT / 'migrations/0003_guide_traffic.sql').read_text())
            source.executescript((ROOT / 'migrations/0004_guide_likes.sql').read_text())
            source.execute('INSERT INTO guide_likes VALUES(?,?,?)', ['guide-one', 'anonymous-visitor-hash', 123456789])
            source.execute('INSERT INTO guide_like_totals VALUES(?,?)', ['guide-one', 1])
            source.execute('INSERT INTO guide_traffic VALUES(?,?,?)', ['guide-one', 7, 3])
            source.execute('INSERT INTO guide_traffic_receipts VALUES(?,?)', ['test-receipt', 9999999999999])
        manifest = exporter.export(self.source, self.output)
        self.assertEqual(manifest['tables']['guide_traffic'], 1)
        self.assertEqual(manifest['tables']['guide_likes'], 1)
        self.assertEqual(manifest['tables']['guide_like_totals'], 1)
        target = self.target()
        target.executescript(self.output.read_text())
        with closing(sqlite3.connect(self.source)) as source:
            for table in {**exporter.TABLES, **exporter.TRAFFIC_TABLES}:
                self.assertEqual(source.execute('SELECT * FROM ' + table).fetchall(), target.execute('SELECT * FROM ' + table).fetchall())
        result = subprocess.run([sys.executable, str(ROOT / 'scripts/database/verify-transfer.py'), '--source', str(self.source), '--sql', str(self.output)], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertTrue(json.loads(result.stdout)['exact_traffic_tables_match'])

    def test_existing_traffic_also_blocks_import_into_a_nonempty_target(self):
        exporter.export(self.source, self.output)
        target = self.target()
        target.execute('INSERT INTO guide_traffic VALUES(?,?,?)', ['existing-guide', 9, 4])
        target.commit()
        with self.assertRaises(sqlite3.IntegrityError):
            target.executescript(self.output.read_text())
        self.assertEqual(target.execute('SELECT * FROM guide_traffic').fetchall(), [('existing-guide', 9, 4)])
        self.assertEqual(target.execute('SELECT count(*) FROM platform').fetchone()[0], 0)

    def test_required_authentication_tables_still_fail_closed_when_missing(self):
        with closing(sqlite3.connect(self.source)) as source, source:
            source.execute('DROP TABLE guide_credentials')
        with self.assertRaises(sqlite3.OperationalError):
            exporter.export(self.source, self.output)
        self.assertFalse(self.output.exists())

if __name__ == '__main__':
    unittest.main()
