#!/usr/bin/env bash
# Lokal Postgres-də: Supabase stub + bütün miqrasiyalar + demo seed + E2E icazə testi.
# İstifadə: PGHOST=... PGPORT=... PGUSER=postgres scripts/db-e2e.sh   (CI: .github/workflows/ci.yml)
set -euo pipefail
cd "$(dirname "$0")/.."
DB=${DB:-vitrin_e2e}
P="psql -v ON_ERROR_STOP=1 -q -X"
$P -d postgres -c "drop database if exists $DB" -c "create database $DB"
for f in supabase/dev/local-stub.sql supabase/migrations/*.sql; do $P -d $DB -f "$f" 2>&1 | { grep -v -E 'NOTICE|wal_level|HINT' || true; }; done
$P -d $DB -c "insert into auth.users (id, phone) values ('f4b9522f-4d4b-4e10-982b-b10481a1e79a', '994519212393')"
$P -d $DB -f supabase/seed/demo-data.sql
$P -d $DB -f supabase/seed/demo-shops.sql
$P -d $DB -f supabase/seed/demo-data.sql > /dev/null   # təkrar işlətmək təhlükəsiz olmalıdır
$P -d $DB -f supabase/seed/demo-shops.sql > /dev/null
out=$(psql -X -d $DB -f supabase/dev/e2e-actions.sql 2>&1)
echo "$out"
if echo "$out" | grep -E "ERROR" ; then echo "E2E: XƏTA VAR"; exit 1; fi
echo "E2E: hamısı OK"
