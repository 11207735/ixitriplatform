#!/usr/bin/env python3
"""Rehearse a private D1 SQL import in memory and compare every source row."""
import argparse
from contextlib import closing
import hashlib
import json
from pathlib import Path
import sqlite3

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--source', required=True)
parser.add_argument('--sql', required=True)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
source_path = Path(args.source).resolve(strict=True)
sql_path = Path(args.sql).resolve(strict=True)
manifest = json.loads(sql_path.with_suffix('.manifest.json').read_text())
if hashlib.sha256(sql_path.read_bytes()).hexdigest() != manifest['sql_sha256']:
    raise ValueError('Transfer SQL checksum does not match manifest')
with closing(sqlite3.connect(source_path.as_uri() + '?mode=ro', uri=True)) as source, closing(sqlite3.connect(':memory:')) as target:
    source.execute('BEGIN')
    target.execute('PRAGMA foreign_keys=ON')
    for migration in sorted((root / 'migrations').glob('*.sql')):
        target.executescript(migration.read_text())
    target.executescript(sql_path.read_text())
    def snapshot(database):
        revision, raw = database.execute('SELECT revision,state FROM platform WHERE id=1').fetchone()
        if database.execute("SELECT 1 FROM sqlite_master WHERE name='platform_state_chunks'").fetchone():
            raw += ''.join(content for content, in database.execute('SELECT content FROM platform_state_chunks WHERE platform_id=1 ORDER BY part'))
        return revision, raw
    original = snapshot(source)
    imported = snapshot(target)
    if original != imported:
        raise ValueError('Platform revision or exact JSON changed during import')
    traffic_tables = ['guide_traffic', 'guide_traffic_receipts', 'guide_likes', 'guide_like_totals']
    tables = ['guide_credentials', 'guide_password_resets', 'guide_login_limits', 'login_limits', *traffic_tables]
    for table in tables:
        exists = source.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", [table]).fetchone()
        rows = source.execute('SELECT * FROM ' + table + ' ORDER BY 1,2').fetchall() if exists or table not in traffic_tables else []
        if rows != target.execute('SELECT * FROM ' + table + ' ORDER BY 1,2').fetchall():
            raise ValueError('Source rows changed: ' + table)
    if target.execute('PRAGMA integrity_check').fetchone()[0] != 'ok' or target.execute('PRAGMA foreign_key_check').fetchall():
        raise ValueError('Imported integrity check failed')
    print(json.dumps({'verified': True, 'revision': imported[0], 'state_sha256': hashlib.sha256(imported[1].encode()).hexdigest(), 'exact_platform_match': True, 'exact_authentication_tables_match': True, 'exact_traffic_tables_match': True, 'integrity': 'ok'}, indent=2))
