ARG			BUN_TAG=1
ARG			NODE_TAG=24.22-slim
ARG			TURBO_VERSION=^2.11.7

# ---------------------------------------------- #


FROM		oven/bun:${BUN_TAG} AS base

WORKDIR		/app

# ---------------------------------------------- #

FROM		base AS prune

ARG			APP
ARG			TURBO_VERSION

COPY		. .
RUN			bunx --bun turbo@${TURBO_VERSION} prune --docker ${APP}

# ---------------------------------------------- #

FROM		base AS build

ARG			APP
ARG			TURBO_VERSION

ENV 		NEXT_TELEMETRY_DISABLED=1 \
			TURBO_TELEMETRY_DISABLED=1

COPY 		--from=prune /app/out/json/ .
COPY		--from=prune /app/out/bun.lock ./bun.lock

RUN			bun install --frozen-lockfile

COPY		--from=prune /app/out/full/ .

RUN			bunx --bun turbo@${TURBO_VERSION} run build --filter=${APP}

# ---------------------------------------------- #

FROM		node:${NODE_TAG}

WORKDIR		/app

ARG			APP

ENV			NODE_ENV=production \
			NEXT_TELEMETRY_DISABLED=1 \
			PORT=3000 \
			HOSTNAME=0.0.0.0

COPY		--from=build --chown=node:node /app/apps/${APP}/.next/standalone/ 	./
COPY		--from=build --chown=node:node /app/apps/${APP}/.next/static/ 		./apps/${APP}/.next/static
COPY		--from=build --chown=node:node /app/apps/${APP}/public/ 			./apps/${APP}/public

WORKDIR		/app/apps/${APP}

EXPOSE		3000

USER		node

CMD			["node", "server.js"]

# ---------------------------------------------- #