# Lean Prometheus: the upstream image carries a second ~120 MB binary
# (promtool) that this stack never uses. Reuse only the server binary on the
# same glibc busybox base the upstream image uses.
FROM prom/prometheus:v2.45.0 AS upstream

FROM quay.io/prometheus/busybox:glibc

COPY --from=upstream /bin/prometheus /bin/prometheus
COPY --from=upstream /usr/share/prometheus/consoles /usr/share/prometheus/consoles
COPY --from=upstream /usr/share/prometheus/console_libraries /usr/share/prometheus/console_libraries

COPY infra/prometheus/prometheus.yml infra/prometheus/alerts.yml /etc/prometheus/

RUN mkdir -p /prometheus && chown 65534:65534 /prometheus

USER nobody
EXPOSE 9090
VOLUME ["/prometheus"]

ENTRYPOINT ["/bin/prometheus"]
CMD ["--config.file=/etc/prometheus/prometheus.yml", \
     "--storage.tsdb.path=/prometheus", \
     "--storage.tsdb.retention.time=14d", \
     "--storage.tsdb.retention.size=1GB", \
     "--web.external-url=/prometheus", \
     "--web.console.libraries=/usr/share/prometheus/console_libraries", \
     "--web.console.templates=/usr/share/prometheus/consoles"]
