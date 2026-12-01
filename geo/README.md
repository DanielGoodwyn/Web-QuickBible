# Server-side country database

DB-IP Country Lite, November 2026, CC BY 4.0. The database is looked up locally; visitor IP addresses are not sent to DB-IP or another lookup API.

Source: https://db-ip.com/db/download/ip-to-country-lite

Attribution: https://db-ip.com/

Exact download, edition and measured hashes are in `source.json`. The upstream SHA-1 applies to the decompressed MMDB file. The upstream page lists 732,796 records. This is IP geolocation, not a guarantee of physical location, and a VPN can change the apparent country.

The PHP reader is MaxMind-DB-Reader-php at Git revision `737f27fbae4cf8a5f0c490ffa5c4640fc1a8634e`. Its source and Apache 2.0 license are retained under `maxmind/`. A direct request for this directory is denied.

Before a later release, refresh the database from DB-IP's current monthly release, verify its published digest, and update `source.json`. Daniel owns this retained delivery dependency. No update timer has been installed or claimed.
