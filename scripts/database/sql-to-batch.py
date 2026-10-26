#!/usr/bin/env python3
"""Convert a private SQL transfer to cf's --batch @file format (no network calls)."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import sqlite3

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--sql', required=True)
parser.add_argument('--output', required=True)
args = parser.parse_args()
source = Path(args.sql).resolve(strict=True)
output = Path(args.output).expanduser().resolve()
repository = Path(__file__).resolve().parents[2]
if output == repository or repository in output.parents:
    parser.error('Private batches must stay outside the repository.')
manifest = json.loads(source.with_suffix('.manifest.json').read_text())
raw = source.read_bytes()
if hashlib.sha256(raw).hexdigest() != manifest['sql_sha256']:
    raise ValueError('SQL checksum does not match manifest')
statements, buffer = [], ''
for line in raw.decode().splitlines(keepends=True):
    buffer += line
    if sqlite3.complete_statement(buffer):
        if len(buffer.encode()) >= 100_000:
            raise ValueError('D1 statement size limit exceeded')
        statements.append({'sql': buffer, 'params': []})
        buffer = ''
if buffer.strip():
    raise ValueError('Incomplete SQL statement')
os.umask(0o077)
output.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
with output.open('x') as file:
    os.chmod(output, 0o600)
    json.dump(statements, file, ensure_ascii=False)
print(json.dumps({'batch_file': str(output), 'statements': len(statements), 'remote_operations': 0}))
