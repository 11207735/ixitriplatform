#!/usr/bin/env python3
"""Export a verified SQLite backup to guarded D1 SQL, without contacting Cloudflare."""
import argparse
from contextlib import closing
import hashlib
import json
import os
from pathlib import Path
import sqlite3
import uuid

TABLES = {
    'login_limits': ['id', 'failures', 'reset_at'],
    'guide_credentials': ['guide_id', 'password_hash'],
    'guide_login_limits': ['key', 'attempts', 'reset_at'],
    'guide_password_resets': ['guide_id', 'token_hash', 'expires_at'],
}
TRAFFIC_TABLES = {
    'guide_traffic': ['guide_id', 'visits', 'clicks'],
    'guide_traffic_receipts': ['event_id', 'expires_at'],
    'guide_likes': ['guide_id', 'visitor_id', 'created_at'],
    'guide_like_totals': ['guide_id', 'likes'],
}

def export(source, output):
    source = Path(source).resolve(strict=True)
    output = Path(output).expanduser().resolve()
    repository = Path(__file__).resolve().parents[2]
    if output == repository or repository in output.parents:
        raise ValueError('Transfer files contain private data and must stay outside Git.')
    os.umask(0o077)
    output.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    with closing(sqlite3.connect(source.as_uri() + '?mode=ro', uri=True)) as db:
        db.execute('BEGIN')
        if db.execute('PRAGMA integrity_check').fetchone()[0] != 'ok':
            raise ValueError('SQLite integrity check failed')
        names = {name for name, in db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")}
        unknown = names - set(TABLES) - set(TRAFFIC_TABLES) - {'platform', 'platform_state_chunks', 'd1_migrations', '_ixitri_import_guard'}
        if unknown:
            raise ValueError('Unrecognized tables; review before transferring: ' + ', '.join(sorted(unknown)))
        row = db.execute('SELECT revision,state FROM platform WHERE id=1').fetchone()
        if not row or db.execute('SELECT count(*) FROM platform').fetchone()[0] != 1:
            raise ValueError('Expected exactly one platform snapshot')
        revision, raw = row
        if 'platform_state_chunks' in names:
            for index, (part, content) in enumerate(db.execute('SELECT part,content FROM platform_state_chunks WHERE platform_id=1 ORDER BY part'), 1):
                if part != index:
                    raise ValueError('Missing snapshot chunk')
                raw += content
        state = json.loads(raw)
        if not isinstance(state.get('guides'), list) or not isinstance(state.get('transfers'), list):
            raise ValueError('Invalid platform state')
        if len(raw.encode()) > 24_000_000:
            raise ValueError('Snapshot exceeds supported 24 MB limit')
        ids = [guide['id'] for guide in state['guides']]
        codes = [guide['code'] for guide in state['guides']]
        if len(set(ids)) != len(ids) or len(set(codes)) != len(codes):
            raise ValueError('Duplicate guide IDs or referral codes; review before transfer')
        chunks = [raw[i:i+12000] for i in range(0, len(raw), 12000)]
        token = uuid.uuid4().hex
        def literal(value):
            if value is None:
                return 'NULL'
            if isinstance(value, int):
                return str(value)
            if not isinstance(value, str) or '\x00' in value:
                raise ValueError('Unsupported SQL value')
            return "'" + value.replace("'", "''") + "'"
        lines = [
            '-- PRIVATE: password hashes, profiles and financial data. Import only into an EMPTY, OFFLINE database after migrations.',
            'CREATE TABLE IF NOT EXISTS _ixitri_import_guard (id INTEGER PRIMARY KEY CHECK(id=1), token TEXT NOT NULL, allowed INTEGER NOT NULL CHECK(allowed=1));',
        ]
        checks = ' AND '.join('NOT EXISTS(SELECT 1 FROM ' + table + ')' for table in ['platform', 'platform_state_chunks', *TABLES, *TRAFFIC_TABLES])
        lines.append('INSERT INTO _ixitri_import_guard(id, token, allowed) SELECT 1, ' + literal(token) + ', CASE WHEN ' + checks + ' THEN 1 ELSE 0 END;')
        guard = ' WHERE EXISTS(SELECT 1 FROM _ixitri_import_guard WHERE id=1 AND allowed=1 AND token=' + literal(token) + ')'
        def insert(table, columns, values):
            lines.append('INSERT INTO ' + table + '(' + ','.join(columns) + ') SELECT ' + ','.join(map(literal, values)) + guard + ';')
        insert('platform', ['id', 'revision', 'state', 'write_token'], [1, revision, chunks[0], ''])
        for part, chunk in enumerate(chunks[1:], 1):
            insert('platform_state_chunks', ['platform_id', 'part', 'content'], [1, part, chunk])
        counts = {'platform': 1, 'platform_state_chunks': len(chunks) - 1}
        for table, columns in {**TABLES, **TRAFFIC_TABLES}.items():
            # Legacy backups predate engagement tables and must remain exportable.
            rows = db.execute('SELECT ' + ','.join(columns) + ' FROM ' + table).fetchall() if table in names or table in TABLES else []
            counts[table] = len(rows)
            for values in rows:
                insert(table, columns, values)
    if any(len(line.encode()) >= 100_000 for line in lines):
        raise ValueError('Generated SQL statement exceeds D1 limit')
    manifest = {
        'source': str(source), 'revision': revision,
        'state_sha256': hashlib.sha256(raw.encode()).hexdigest(),
        'state_bytes': len(raw.encode()), 'tables': counts,
        'entities': {key: len(state.get(key, [])) for key in ['guides', 'products', 'transfers', 'saleConfirmations', 'audit']},
        'sql_sha256': hashlib.sha256(('\n'.join(lines) + '\n').encode()).hexdigest(),
    }
    # Exclusive creation prevents accidental replacement of a previous transfer.
    with output.open('x', encoding='utf8') as file:
        os.chmod(output, 0o600)
        file.write('\n'.join(lines) + '\n')
    with output.with_suffix('.manifest.json').open('x') as file:
        file.write(json.dumps(manifest, indent=2) + '\n')
    return manifest

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', required=True, help='Verified backup, never a raw copy of a live WAL database')
    parser.add_argument('--output', required=True, help='New private SQL file outside the repository')
    args = parser.parse_args()
    print(json.dumps(export(args.source, args.output), indent=2))
