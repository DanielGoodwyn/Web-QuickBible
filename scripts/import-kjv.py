#!/usr/bin/env python3
"""Convert the pinned God's Word KJV into Quick Bible's bundled XML."""
import argparse
import base64
from collections import OrderedDict
import hashlib
from pathlib import Path
import re
import subprocess
from xml.sax.saxutils import escape

SHA256 = 'b33f24633d03ebc87ec824bba610c8e3a1827a578ab1951910fbc0ab22340b58'
BLOB = 'eb93466119960660f18202a6ac54fba22c670ea6'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--source', type=Path, help='Exact pinned UTF-8 kjv.txt; otherwise fetch with authenticated gh')
parser.add_argument('--output', type=Path, default=Path(__file__).resolve().parents[1] / 'kjv.xml')
args = parser.parse_args()
if args.source:
    source = args.source.read_bytes()
else:
    payload = subprocess.check_output(['gh', 'api', f'repos/AutomatedBusinessProcesses/Gods-Word/git/blobs/{BLOB}', '--jq', '.content'])
    source = base64.b64decode(payload)
assert hashlib.sha256(source).hexdigest() == SHA256, 'Source hash mismatch; do not import a different edition silently'
books = OrderedDict()
references = set()
for line in source.decode('utf-8').splitlines():
    reference, text = line.split('\t', 1)
    match = re.fullmatch(r'(.+) (\d+):(\d+)', reference)
    assert match and text.strip() and reference not in references, reference
    references.add(reference)
    book, chapter, verse = match.groups()
    chapters = books.setdefault(book, OrderedDict())
    verses = chapters.setdefault(int(chapter), [])
    assert int(verse) == len(verses) + 1, reference
    verses.append(text)
assert len(books) == 66 and sum(map(len, books.values())) == 1189 and len(references) == 31102
xml = ['<bible>']
for book, chapters in books.items():
    assert list(chapters) == list(range(1, len(chapters) + 1)), book
    xml += ['\t<book>', '\t\t<h>' + escape(book) + '</h>']
    for verses in chapters.values():
        xml.append('\t\t<c>')
        xml += [f'\t\t\t<v>{n}. {escape(text)}</v>' for n, text in enumerate(verses, 1)]
        xml.append('\t\t</c>')
    xml.append('\t</book>')
xml.append('</bible>')
args.output.write_text('\n'.join(xml) + '\n', encoding='utf-8')
print(f'Imported {len(references):,} verses from verified source {SHA256} to {args.output}')
