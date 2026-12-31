FROM		owasp/modsecurity-crs:nginx-alpine

LABEL		maintainer="skillswap-devops"
LABEL		service="webserver"

# Runs as root only to generate certificates on first boot; nginx workers
# drop to the nginx user via "user nginx;" in nginx.conf.
USER		root

# openssl: first-boot self-signed certificate (see entrypoint.sh).
RUN		apk add --no-cache --virtual .cert-deps openssl && \
		mkdir -p /www /var/cache/nginx /var/run/nginx /var/log/nginx /etc/nginx/ssl /etc/nginx/monitoring && \
		chown -R nginx:nginx /www /var/cache/nginx /var/run/nginx /var/log/nginx /etc/nginx/ssl /etc/nginx/monitoring && \
		rm -rf /var/cache/apk/*

COPY		infra/webserver/nginx.conf /etc/nginx/nginx.conf
COPY		infra/webserver/conf.d /etc/nginx/conf.d
COPY		infra/webserver/snippets /etc/nginx/snippets
COPY		infra/webserver/modsecurity /etc/nginx/modsecurity
COPY		infra/webserver/html /www
COPY 		--chmod=755 infra/webserver/entrypoint.sh /entrypoint.sh

EXPOSE		80/tcp 443/tcp 8443/tcp 8444/tcp 8445/tcp 8446/tcp

STOPSIGNAL	SIGQUIT

ENTRYPOINT	["/entrypoint.sh"]
