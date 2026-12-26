#!/usr/bin/env bash
# Runs on the server. Nightly from /etc/cron.d/dobby-pet-backup.
#
#   backup.sh                 dump the live database, keep 14 days
#   backup.sh --test-restore  restore the newest dump into a throwaway Postgres
#                             and compare row counts; never writes to the live one
set -euo pipefail
umask 077

DIR=/srv/backups/dobby-pet
DB=dobby-pet-prod-postgres
KEEP_DAYS=14
TEST=dobby-pet-restore-test
mkdir -p "$DIR"

# Exact row count of every table, one "table count" per line.
COUNTS="select table_name || ' ' || (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %I.%I', table_schema, table_name), false, true, '')))[1] from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by 1"

if [ "${1:-}" = "--test-restore" ]; then
  FILE="$(ls -1 "$DIR"/dobby-pet-*.dump | tail -1)"
  trap 'docker rm -fv "$TEST" >/dev/null 2>&1 || true' EXIT
  docker run -d --name "$TEST" --network none -e POSTGRES_HOST_AUTH_METHOD=trust \
    "$(docker inspect -f '{{.Config.Image}}' "$DB")" >/dev/null
  # TCP, because the image's first-run setup server listens on the socket only.
  for _ in $(seq 30); do
    docker exec "$TEST" pg_isready -q -h 127.0.0.1 -U postgres && break
    sleep 1
  done
  docker exec -i "$TEST" pg_restore -h 127.0.0.1 -U postgres -d postgres --no-owner --exit-on-error < "$FILE"
  RESTORED="$(docker exec "$TEST" psql -h 127.0.0.1 -U postgres -v ON_ERROR_STOP=1 -Atc "$COUNTS")"
  LIVE="$(docker exec "$DB" sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -Atc "$1"' _ "$COUNTS")"
  echo "$RESTORED" | awk -v f="$FILE" '{t++; r+=$NF} END {print "restored " f ": " t " tables, " r " rows"}'
  if [ -n "$RESTORED" ] && [ "$RESTORED" = "$LIVE" ]; then
    echo "row counts match the live database"
  else
    echo "row counts differ from the live database (expected if it changed since the dump):"
    diff <(echo "$RESTORED") <(echo "$LIVE") || true
    exit 1
  fi
  exit 0
fi

FILE="$DIR/dobby-pet-$(date +%Y%m%d-%H%M%S).dump"
trap 'rm -f "$FILE.part"' EXIT
docker exec "$DB" sh -c 'pg_dump -Fc -U "$POSTGRES_USER" "$POSTGRES_DB"' > "$FILE.part"
docker exec -i "$DB" pg_restore -l < "$FILE.part" >/dev/null
mv "$FILE.part" "$FILE"
# Only reached after a good dump, so failing nights never delete older copies.
find "$DIR" -name 'dobby-pet-*.dump' -mtime "+$KEEP_DAYS" -delete
echo "$(date '+%F %T') wrote $FILE ($(du -h "$FILE" | cut -f1))"
