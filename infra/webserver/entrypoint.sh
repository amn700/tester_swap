#!/bin/sh
# Generate a self-signed certificate on first start, so the HTTPS server
# always has something to load. Replace both files with real certs for prod.
set -e

CERT_DIR=/etc/nginx/ssl

if [ ! -s "$CERT_DIR/fullchain.pem" ] || [ ! -s "$CERT_DIR/privkey.pem" ]; then
    echo "[entrypoint] no certificate found, generating a self-signed one (365 days)"
    mkdir -p "$CERT_DIR"
    openssl req -x509 -batch -nodes -newkey rsa:2048 -days 365 \
        -keyout "$CERT_DIR/privkey.pem" \
        -out "$CERT_DIR/fullchain.pem" \
        -subj "/C=MA/ST=Staging/O=SkillSwap/OU=DevOps/CN=localhost" \
        -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
    chown nginx:nginx "$CERT_DIR/privkey.pem" "$CERT_DIR/fullchain.pem"
    chmod 640 "$CERT_DIR/privkey.pem" "$CERT_DIR/fullchain.pem"
fi

exec nginx -g 'daemon off;'
