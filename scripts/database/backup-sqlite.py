#!/usr/bin/env python3
"""Create a consistent, private SQLite backup outside the repository (includes WAL)."""
import argparse
from contextlib import closing
import datetime
import hashlib
import json
import os
from pathlib import Path
import sqlite3

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--source', default='data/platform.sqlite')
parser.add_argument('--directory', required=True)
args = parser.parse_args()
source = Path(args.source).resolve(strict=True)
directory = Path(args.directory).expanduser().resolve()
repository = Path(__file__).resolve().parents[2]
if directory == repository or repository in directory.parents:
    parser.error('Backup directory must be outside the Git repository.')
os.umask(0o077)
directory.mkdir(parents=True, exist_ok=True, mode=0o700)
target = directory / ('platform-' + datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ') + '.sqlite')
# Reserve the new filename exclusively, even if two backup jobs collide.
with target.open('xb'):
    pass
with closing(sqlite3.connect(source.as_uri() + '?mode=ro', uri=True)) as original:
    with closing(sqlite3.connect(target)) as backup:
        original.backup(backup)
        if backup.execute('PRAGMA integrity_check').fetchone()[0] != 'ok':
            raise RuntimeError('Backup integrity check failed')
        counts = {name: backup.execute('SELECT count(*) FROM "' + name.replace('"', '""') + '"').fetchone()[0]
                  for name, in backup.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")}
os.chmod(target, 0o600)
manifest = {'backup': str(target), 'source': str(source), 'sha256': hashlib.sha256(target.read_bytes()).hexdigest(), 'tables': counts, 'integrity': 'ok'}
with target.with_suffix('.manifest.json').open('x') as file:
    file.write(json.dumps(manifest, indent=2) + '\n')
print(json.dumps(manifest, indent=2))
