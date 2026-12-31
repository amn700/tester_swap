# Multi-stage: hashicorp/vault:1.17.6 is ~610 MB (Alpine + a ~440 MB static
# binary). Reuse only the vault binary on a fresh Alpine base so the image is
# just the binary plus a minimal OS, not the upstream image's extra tooling.
ARG		VAULT_TAG=1.17.6

# --- Stage 1: source of the single binary we need ---------------------------
FROM	hashicorp/vault:${VAULT_TAG} AS upstream

# --- Stage 2: runtime -------------------------------------------------------
FROM	alpine:3.20

LABEL	maintainer="skillswap-devops"
LABEL	service="vault"

# Directories are created and owned by the vault user at build time, so the
# named volumes inherit the right ownership on first start.
# ca-certificates: only needed if Vault ever validates a TLS endpoint.
RUN		apk add --no-cache ca-certificates jq && \
		addgroup -S vault && \
		adduser -S -D -H -G vault -s /sbin/nologin vault && \
		mkdir -p /vault/config /vault/data /vault/secrets /vault/policies /vault/bootstrap && \
		chown -R vault:vault /vault && \
		rm -rf /var/cache/apk/*

COPY --from=upstream /bin/vault /usr/local/bin/vault

COPY		infra/vault/config.hcl /vault/config/config.hcl
COPY		infra/vault/policies /vault/policies
COPY --chmod=755 infra/vault/bootstrap.sh infra/vault/service-secrets.sh /usr/local/bin/

ENV		VAULT_ADDR=http://127.0.0.1:8200

USER	vault

EXPOSE	8200

ENTRYPOINT	["/usr/local/bin/bootstrap.sh"]
