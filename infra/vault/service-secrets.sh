#!/bin/sh
# Runs once per start, after Vault: hands every service its own secrets.
#
# These services can't talk to Vault, but they can read files. For each one this
# logs in with that service's AppRole, reads secret/skillswap/<service> and writes
# the file it expects to /out/<service>, a volume only that service mounts.
# pipefail: a failed read must stop the script, not write an empty secret.
# shellcheck disable=SC3040
set -euo pipefail
umask 077

# login <service>: the token can only read that service's path.
login() {
	# shellcheck disable=SC1090
	. "/vault/secrets/approle-$1.env"
	export VAULT_ADDR
	VAULT_TOKEN=$(vault write -field=token auth/approle/login \
		role_id="$ROLE_ID" secret_id="$SECRET_ID")
	export VAULT_TOKEN
	service=$1
}

get() { vault kv get -field="$1" "secret/skillswap/$service"; }

# put <uid> <file> <content>: readable by that user only, replaced in one step.
put() {
	file=/out/$service/$2
	printf '%s' "$3" >"$file.tmp"
	chown "$1" "$file.tmp"
	chmod 400 "$file.tmp"
	mv -f "$file.tmp" "$file"
	echo "[vault-secrets] $service: $2"
}

# An assignment on its own line, so that a failed read stops the script (set -e).
login postgres
value=$(get POSTGRES_PASSWORD)
put 70 password "$value"

login postgres-exporter
value=$(get POSTGRES_PASSWORD)
put 65534 password "$value"

login backup
# .pgpass format, where ":" and "\" are special.
value=$(get POSTGRES_PASSWORD | sed 's/[\\:]/\\&/g')
put 0 pgpass "*:*:*:*:$value"

login grafana
value=$(get GRAFANA_ADMIN_PASSWORD)
put 472 admin-password "$value"

login livekit
key=$(get LIVEKIT_API_KEY | sed 's/[\\"]/\\&/g')
value=$(get LIVEKIT_API_SECRET | sed 's/[\\"]/\\&/g')
put 0 keys.yaml "\"$key\": \"$value\""

