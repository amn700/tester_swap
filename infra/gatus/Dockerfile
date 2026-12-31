# Gatus: the upstream image is scratch-based (no shell, no wget), which makes
# a Docker healthcheck impossible. Rebuild the single binary on Alpine so the
# container can be probed and /data is owned by the runtime user (named volumes
# inherit that ownership on first start, so SQLite stays writable).
ARG		GATUS_TAG=v5.38.0

# --- Stage 1: source of the single binary we need ---------------------------
FROM	twinproduction/gatus:${GATUS_TAG} AS upstream

# --- Stage 2: runtime -------------------------------------------------------
FROM	alpine:3.20

LABEL	maintainer="skillswap-devops"
LABEL	service="gatus"

# ca-certificates: HTTPS endpoints. busybox (which provides wget, used by the
# healthcheck) is already part of the Alpine base image.
RUN		apk add --no-cache ca-certificates && \
		addgroup -S gatus && \
		adduser -S -D -H -G gatus -s /sbin/nologin gatus && \
		mkdir -p /config /data && \
		chown -R gatus:gatus /config /data && \
		rm -rf /var/cache/apk/*

COPY --from=upstream /gatus /gatus
# config.yaml: internal page (default). public.yaml: public page, chosen with
# GATUS_CONFIG_PATH in docker-compose.yml.
COPY		infra/gatus/config.yaml infra/gatus/public.yaml /config/

ENV		GATUS_CONFIG_PATH=/config/config.yaml \
		GATUS_LOG_LEVEL=INFO \
		PORT=8080

USER	gatus

EXPOSE	8080

# /health returns 200 once the HTTP server is up.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
	CMD wget -q -O /dev/null http://127.0.0.1:8080/health || exit 1

ENTRYPOINT	["/gatus"]
