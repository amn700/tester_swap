#!/bin/sh
# Vault bootstrap for the local SkillSwap stack.
#   start server -> init (once) -> unseal -> seed secrets -> AppRole for backend
# Nothing here is interactive. Secrets stay out of git: they live in Vault's
# encrypted backend. The root token is generated ephemerally for each
# bootstrap run and revoked immediately after, never written to disk.
set -eu

VAULT_ADDR=${VAULT_ADDR:-http://127.0.0.1:8200}
export VAULT_ADDR

# Address consumers (e.g. the backend) must use from another container on the
# skillswapnet network. approle.env ships this value, not the loopback above.
CONSUMER_VAULT_ADDR=${CONSUMER_VAULT_ADDR:-http://vault:8200}

SECRETS_DIR=/vault/secrets

# The secrets to store, one KEY=value per line, written by Compose from .env when it
# creates the container (configs: vault_seed). Deleted once Vault has them.
SEED_FILE=/vault/bootstrap/seed.env

log() { echo "[vault-bootstrap] $*"; }

# Written again at the very end. The healthcheck waits for it, so nothing reads
# Vault before this start has stored the current secrets.
rm -f "$SECRETS_DIR/approle.env"

# --- start the server (stays the container's main process) -------------------
vault server -config=/vault/config/config.hcl &
VAULT_PID=$!

trap 'kill "$VAULT_PID" 2>/dev/null; wait "$VAULT_PID" 2>/dev/null; exit 0' TERM INT

# Wait until the API answers (sealed or unsealed, both mean it is listening).
i=0
until vault status -format=json >/dev/null 2>&1 || vault status 2>&1 | grep -q "Seal Type"; do
    i=$((i + 1))
    [ "$i" -gt 60 ] && { log "vault did not start"; exit 1; }
    sleep 1
done

# --- init once, then reuse the stored unseal key -----------------------------
if ! vault operator init -status >/dev/null 2>&1; then
    log "initializing Vault (1 key share, threshold 1)"
    INIT_OUT=$(vault operator init -key-shares=1 -key-threshold=1)
    UNSEAL_KEY=$(printf '%s\n' "$INIT_OUT" | awk -F': ' '/Unseal Key 1/ {print $2}')
    ROOT_TOKEN=$(printf '%s\n' "$INIT_OUT" | awk -F': ' '/Initial Root Token/ {print $2}')
    umask 077
    printf '%s' "$UNSEAL_KEY" > "$SECRETS_DIR/unseal-key"
    log "unseal key written to $SECRETS_DIR (mode 600)"
else
    log "Vault already initialized"
    [ -s "$SECRETS_DIR/unseal-key" ] || {
        log "unseal key missing in $SECRETS_DIR but data exists — wipe the data volume"
        exit 1
    }
    UNSEAL_KEY=$(cat "$SECRETS_DIR/unseal-key")
fi

# Unseal if needed (runs again on every container restart).
if vault status -format=json 2>/dev/null | grep -q '"sealed": *true'; then
    log "unsealing"
    vault operator unseal "$UNSEAL_KEY" >/dev/null
fi

# On restart ROOT_TOKEN is unset (it was revoked last time and never saved to
# disk). Generate an ephemeral one from the unseal key so this run can seed
# secrets and configure AppRole, then revoke it again at the end.
if [ -z "${ROOT_TOKEN:-}" ]; then
    log "generating ephemeral root token"
    vault operator generate-root -cancel 2>/dev/null || true
    GEN_INIT=$(vault operator generate-root -init -format=json)
    GEN_OTP=$(printf '%s' "$GEN_INIT" | jq -r '.otp')
    GEN_NONCE=$(printf '%s' "$GEN_INIT" | jq -r '.nonce')
    GEN_PROVIDE=$(printf '%s' "$UNSEAL_KEY" | \
        vault operator generate-root -format=json -nonce="$GEN_NONCE" -)
    GEN_ENCODED=$(printf '%s' "$GEN_PROVIDE" | jq -r '.encoded_root_token')
    ROOT_TOKEN=$(vault operator generate-root -decode="$GEN_ENCODED" -otp="$GEN_OTP")
    [ -n "$ROOT_TOKEN" ] || { log "failed to generate root token"; exit 1; }
fi
export VAULT_TOKEN="$ROOT_TOKEN"

# --- idempotent configuration ------------------------------------------------
vault secrets list -format=json | grep -q '"secret/"' || {
    log "enabling KV v2 at secret/"
    vault secrets enable -path=secret kv-v2 >/dev/null
}

vault policy write backend /vault/policies/backend.hcl >/dev/null

vault auth list -format=json | grep -q '"approle/"' || {
    log "enabling AppRole auth"
    vault auth enable approle >/dev/null
}

# Backend role: 1h tokens, short-lived enough to rotate, secret_id does not
# expire so the local stack keeps working without re-bootstrapping.
vault write auth/approle/role/backend \
    token_policies=backend token_ttl=1h token_max_ttl=4h secret_id_ttl=0 >/dev/null

# Ship the audit log to a file inside the data volume (good practice).
vault audit list -format=json | grep -q '"file/"' || {
    log "enabling file audit device"
    vault audit enable file file_path=/vault/data/audit.log >/dev/null
}

# --- seed secrets from SEED_FILE ---------------------------------------------
# Everything secret or tunable the backend reads. A new variable goes here and in
# vault_seed (docker-compose.yml).
BACKEND_KEYS="
    POSTGRES_DB POSTGRES_USER POSTGRES_PASSWORD
    APP_JWT_SECRET APP_JWT_ISSUER APP_JWT_ACCESS_TTL APP_JWT_REFRESH_TTL APP_JWT_2FA_TTL
    APP_ENCRYPTION_KEY APP_TOTP_ISSUER APP_OAUTH2_REDIRECT_URI
    GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET GITHUB_CLIENT_ID GITHUB_CLIENT_SECRET
    ADMIN_EMAIL ADMIN_PASSWORD ADMIN_USERNAME
    LIVEKIT_API_KEY LIVEKIT_API_SECRET"

# JSON on stdin, so no secret shows in the process list and any character works.
# Empty variables are left out: the backend then uses its own default.
secrets_json() {
    sep='{'
    for key in "$@"; do
        value=$(sed -n "s/^$key=//p" "$SEED_FILE")
        [ -n "$value" ] || continue
        printf '%s"%s":"%s"' "$sep" "$key" \
            "$(printf '%s' "$value" | sed 's/\\/\\\\/g; s/"/\\"/g')"
        sep=','
    done
    printf '}'
}

# seed <service> <variable>...: store them in secret/skillswap/<service>.
# After a plain restart the file is gone and Vault still has them: nothing to do.
seed() {
    [ -f "$SEED_FILE" ] || return 0
    path=secret/skillswap/$1
    shift
    log "seeding $path"
    secrets_json "$@" | vault kv put "$path" - >/dev/null
}

# write_login <role> <file>: AppRole credentials of that role.
write_login() {
    ROLE_ID=$(vault read -field=role_id "auth/approle/role/$1/role-id")
    SECRET_ID=$(vault write -f -field=secret_id "auth/approle/role/$1/secret-id")
    (
        umask 077
        {
            echo "VAULT_ADDR=$CONSUMER_VAULT_ADDR"
            echo "ROLE_ID=$ROLE_ID"
            echo "SECRET_ID=$SECRET_ID"
        } > "$SECRETS_DIR/$2"
    )
    log "AppRole credentials written to $SECRETS_DIR/$2"
}

# add_service <service> <variable>...: its secrets, plus a login that can read
# them and nothing else. service-secrets.sh turns them into files.
add_service() {
    seed "$@"
    printf 'path "secret/data/skillswap/%s" { capabilities = ["read"] }\n' "$1" |
        vault policy write "$1" - >/dev/null
    vault write "auth/approle/role/$1" \
        token_policies="$1" token_ttl=5m token_max_ttl=5m secret_id_ttl=0 >/dev/null
    write_login "$1" "approle-$1.env"
}

add_service postgres POSTGRES_PASSWORD
add_service postgres-exporter POSTGRES_PASSWORD
add_service backup POSTGRES_PASSWORD
add_service grafana GRAFANA_ADMIN_PASSWORD
add_service livekit LIVEKIT_API_KEY LIVEKIT_API_SECRET

# shellcheck disable=SC2086
seed backend $BACKEND_KEYS
rm -f "$SEED_FILE"
# Last: the healthcheck takes this file as "everything above is done".
write_login backend approle.env

# --- hardening: clean up sensitive material ---------------------------------
# Revoke the root token so it cannot be reused if the container is exec'd
# into. The next restart generates a fresh ephemeral one from the unseal key.
log "revoking ephemeral root token"
vault token revoke -self >/dev/null 2>&1 || true
unset VAULT_TOKEN ROOT_TOKEN

log "ready: $VAULT_ADDR (secrets in Vault, root token revoked)"
wait "$VAULT_PID"
