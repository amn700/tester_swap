#!/bin/sh
# Backup loop: dumps the database and the avatars when the newest backup is
# older than BACKUP_INTERVAL_HOURS. It never deletes anything: old backups stay
# until someone removes them from ./backups.
#
#   backup.sh        loop (the container's command)
#   backup.sh now    one backup, right away (make backup)
set -u

DIR=/backups
INTERVAL_MIN=$((${BACKUP_INTERVAL_HOURS:-24} * 60))

log() { echo "[backup] $*"; }

backup() {
	if [ ! -d $DIR ]; then
		mkdir -p $DIR
	fi

	name=skillswap-$(date -u +%Y%m%dT%H%M%SZ)
	tmp=$DIR/incomplete-$name
	umask 077
	mkdir -p "$tmp" || return 1
	# pg_dump works on a consistent snapshot, so the site can stay online.
	# Reading the dump back proves the file is complete.
	if pg_dump -Fc -f "$tmp/database.dump" &&
		pg_restore -f /dev/null "$tmp/database.dump" &&
		tar -czf "$tmp/avatars.tar.gz" -C /avatars . &&
		tar -tzf "$tmp/avatars.tar.gz" >/dev/null; then
		# Same owner as the folder, so the host user can copy the files.
		chown -R "$(stat -c %u:%g $DIR)" "$tmp"
		# Renamed only when complete: a half-written backup never looks valid.
		mv "$tmp" "$DIR/$name" && log "done: backups/$name ($(du -sh "$DIR/$name" | cut -f1))"
	else
		log "FAILED, see backups/incomplete-$name"
		return 1
	fi
}

# Is there a backup younger than $1 minutes?
recent() { [ -n "$(find $DIR -maxdepth 1 -name 'skillswap-*' -mmin "-$1" | head -n 1)" ]; }

if [ "${1:-}" = now ]; then
	backup || exit 1
	exit 0
fi

trap 'exit 0' TERM INT
wait_s=15
while :; do
	if ! recent "$INTERVAL_MIN"; then
		# After a failure, wait 5 minutes instead of retrying in a tight loop.
		backup || wait_s=300
	fi
	sleep "$wait_s" &
	wait $!
	wait_s=300
done
