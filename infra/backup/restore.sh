#!/bin/sh
# Restore one backup: restore.sh skillswap-20261224T120000Z
# Run it through `make restore`, which stops the backend first.
#
# The dump is loaded into a new database, which takes the old one's place only
# once it is complete. Nothing is deleted: the replaced database is kept as
# <name>_before_<time>.
set -eu

SRC=/backups/${1:?usage: restore.sh <backup name>}
STAMP=$(date -u +%Y%m%d%H%M%S)
NEW=${PGDATABASE}_restoring_$STAMP
OLD=${PGDATABASE}_before_$STAMP
[ -s "$SRC/database.dump" ] || { echo "no such backup: $1"; exit 1; }

admin() { psql -q -v ON_ERROR_STOP=1 -d postgres "$@"; }

echo "loading $1 into a new database..."
admin -c "CREATE DATABASE \"$NEW\""
pg_restore --exit-on-error --no-owner -d "$NEW" "$SRC/database.dump"
psql -q -d "$NEW" -c "ANALYZE"

echo "switching databases..."
# Nobody may reconnect between the disconnect and the rename.
admin -c "ALTER DATABASE \"$PGDATABASE\" ALLOW_CONNECTIONS false"
admin -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$PGDATABASE'" >/dev/null
admin -c "ALTER DATABASE \"$PGDATABASE\" RENAME TO \"$OLD\""
admin -c "ALTER DATABASE \"$NEW\" RENAME TO \"$PGDATABASE\""
admin -c "ALTER DATABASE \"$OLD\" ALLOW_CONNECTIONS true"

# Brings back the pictures of that backup and leaves newer ones alone.
echo "restoring avatars..."
tar -xzf "$SRC/avatars.tar.gz" -C /avatars

echo "restored $1 (previous database kept as $OLD)"
