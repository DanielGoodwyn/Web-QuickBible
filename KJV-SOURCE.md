# KJV source

The bundled KJV comes from AutomatedBusinessProcesses/Gods-Word, `God's Word/kjv.txt`, Git blob `eb93466119960660f18202a6ac54fba22c670ea6`.

SHA-256 of the original UTF-8 file: `b33f24633d03ebc87ec824bba610c8e3a1827a578ab1951910fbc0ab22340b58`.

The upstream project identifies eBible.org/CrossWire's `eng-kjv2006`, the standardized 1769 King James (Authorized) Version, as its source. The file contains 66 books, 1,189 chapters and 31,102 verses. Modern publisher notes, artwork, recordings and Strong's numbers are not included.

Rebuild with `python3 scripts/import-kjv.py`, using authenticated GitHub CLI access to the pinned source, or pass `--source /path/to/kjv.txt`. The importer rejects different source bytes and invalid or duplicate verse addresses.

`kjv.xml` is generated release data and is not committed to this public repository. Deploy it only behind the country gate or inside mobile packages with the approved store territories. Rebuild the country lookup data with `python3 scripts/import-geo.py`.

The historic text is public domain in the United States. UK Crown rights are separate. This release must exclude the United Kingdom through an enforced hosting rule before public deployment and through the app stores' distribution territories for mobile releases. A client-side timezone, language, locale or warning is not a territorial restriction.

Source rights information: https://www.ebible.org/find/show.php?id=eng-kjv2006

Cambridge notice: https://assets.cambridge.org/97805212/28626/copyright/9780521228626_copyright_info.pdf
