FROM	grafana/grafana:10.0.0

COPY	infra/grafana/provisioning /etc/grafana/provisioning

# Everything is overridable from docker-compose.yml environment/.env —
# no secret is baked into the image.
ENV	GF_ANALYTICS_REPORTING_ENABLED=false \
    GF_AUTH_ANONYMOUS_ENABLED=false \
    GF_USERS_ALLOW_SIGN_UP=false \
    GF_SERVER_DOMAIN=localhost \
    GF_SERVER_ROOT_URL="https://localhost/grafana/" \
    GF_SERVER_SERVE_FROM_SUB_PATH=true \
    GF_DASHBOARDS_DEFAULT_HOME_DASHBOARD_PATH=/etc/grafana/provisioning/dashboards/overview.json \
    GF_LOG_LEVEL=warn \
    GF_DATABASE_WAL=true \
    GF_SNAPSHOTS_EXTERNAL_ENABLED=false \
    GF_LOG_FRONTEND_PROVIDER=grafana \
    # Auth proxy: nginx already did the .htpasswd check and forwards the
    # authenticated user, so Grafana auto-logs that user in.
    GF_AUTH_PROXY_ENABLED=true \
    GF_AUTH_PROXY_HEADER_NAME="X-WEBAUTH-USER" \
    GF_AUTH_PROXY_HEADER_PROPERTY="username" \
    GF_AUTH_PROXY_AUTO_SIGN_UP=true \
    # Only nginx (fixed IP in docker-compose.yml) may assert X-WEBAUTH-USER;
    # any other container calling grafana:3000 directly gets a normal login.
    GF_AUTH_PROXY_WHITELIST="172.30.42.10"

USER	grafana
