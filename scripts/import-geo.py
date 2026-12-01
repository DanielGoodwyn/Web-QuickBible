#!/usr/bin/env python3
"""Rebuild the pinned, locally queried country database for this release."""
import gzip
import hashlib
import json
from pathlib import Path
import urllib.request

root = Path(__file__).resolve().parents[1]
manifest = json.loads((root / 'geo/source.json').read_text())
request = urllib.request.Request(manifest['url'], headers={'User-Agent': 'QuickBible deployment/1.0'})
with urllib.request.urlopen(request, timeout=30) as response:
    compressed = response.read(20_000_001)
assert len(compressed) < 20_000_000, 'Unexpected download size'
data = gzip.decompress(compressed)
assert hashlib.sha1(data).hexdigest() == manifest['sha1'], 'Published source digest mismatch'
assert hashlib.sha256(data).hexdigest() == manifest['sha256'], 'Pinned source digest mismatch'
output = root / 'geo/dbip-country-lite.mmdb'
output.write_bytes(data)
print(f'Verified {len(data):,} country-database bytes at {output}')
