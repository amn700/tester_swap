#!/usr/bin/env bash
# Generate infra/webserver/auth/.htpasswd for the monitoring UI login.
# Usage: ./run.sh [username]      (default user: monitoring)
# The password is prompted, never passed on the command line.
set -euo pipefail
cd "$(dirname "$0")"

USER_NAME=${1:-monitoring}
AUTH_FILE=auth/.htpasswd

printf "Password for '%s': " "$USER_NAME"
read -rsp "" PASSWORD
echo

if [ -z "$PASSWORD" ]; then
    echo "error: empty password" >&2
    exit 1
fi

# htpasswd -i reads the password from stdin (not visible in the process list).
if command -v htpasswd >/dev/null 2>&1; then
    HASH=$(printf '%s\n' "$PASSWORD" | htpasswd -inB "$USER_NAME")
elif docker info >/dev/null 2>&1; then
    HASH=$(printf '%s\n' "$PASSWORD" | docker run --rm -i httpd:2.4-alpine htpasswd -inB "$USER_NAME")
else
    echo "error: need 'htpasswd' (apache2-utils) or a running Docker daemon" >&2
    exit 1
fi

mkdir -p auth
printf '%s\n' "$HASH" > "$AUTH_FILE"
# nginx workers read this as the nginx user, so 600 (host user only) gives a
# 500 on Linux. It holds a bcrypt hash, not the password.
chmod 644 "$AUTH_FILE"

echo "wrote $AUTH_FILE (user: $USER_NAME, mode 644)"
echo "monitoring: https://localhost:1443/grafana/ and https://localhost:1443/prometheus/"

if docker ps --format '{{.Names}}' 2>/dev/null | grep -qx webserver; then
    echo "reloading webserver..."
    docker exec webserver nginx -s reload || true
fi
