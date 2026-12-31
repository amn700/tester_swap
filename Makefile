# SkillSwap DevOps: the whole stack in one command.
#
#   make          build and start everything, wait until healthy
#   make help     list every target

COMPOSE  := docker compose
HTPASSWD := infra/webserver/auth/.htpasswd

# When .env was last edited: a new value makes Compose recreate Vault with the new secrets.
export ENV_CHANGED = $(shell date -r .env +%s 2>/dev/null)

# $(call confirm,question): stops the target unless the answer is y.
confirm = printf '%s [y/N] ' "$(1)"; read ok; [ "$$ok" = y ] || { echo "aborted"; exit 1; }

.DEFAULT_GOAL := up
.PHONY: up down restart logs status creds backup remove-backup restore prune help

# Compose can't read its file without .env, so every target that uses it needs one.
up down restart logs status  backup backups restore prune: | .env

.env:
	cp .env.example .env

$(HTPASSWD):
	bash infra/webserver/run.sh

# A running backup container stays attached to the deleted folder until it restarts.
# It backs up as it starts: the sleep keeps `make backup` from using the same name.
backups:
	mkdir -p $@
	@$(COMPOSE) restart backup 2>/dev/null && sleep 1 || true

up: | $(HTPASSWD) backups
	@$(COMPOSE) up -d --build --remove-orphans --wait --wait-timeout 300
	@echo ""
	@echo "app:     https://localhost:1443"
	@echo "admin:   https://localhost:8444"
	@echo "vault:   https://localhost:8445  (this machine only)"
	@echo "status:  https://localhost:1443/status  (public)"
	@echo "         https://localhost:8446    (every service, this machine only)"
	@echo "monitor: https://localhost:1443/grafana/ and https://localhost:1443/prometheus/"

down:
	$(COMPOSE) down --remove-orphans

restart:
	$(COMPOSE) restart $(SERVICE)

logs:
	$(COMPOSE) logs -f --tail=100 $(SERVICE)

status:
	$(COMPOSE) ps -a

creds:
	bash infra/webserver/run.sh

backup: | backups
	$(COMPOSE) exec backup /bin/sh /scripts/backup.sh now

remove-backup:
	@rm -rf backups

restore:
	@[ -n "$(NAME)" ] && [ -d "backups/$(NAME)" ] || { \
		echo "usage: make restore NAME=<backup>, one of:"; ls -1 backups; exit 1; }
	@$(call confirm,Replace the current database with $(NAME)? The site is down meanwhile.)
	$(COMPOSE) stop backend
	@$(COMPOSE) exec backup /bin/sh /scripts/restore.sh $(NAME); r=$$?; \
	$(COMPOSE) start backend; exit $$r

prune:
	@echo "This deletes the database, avatars, Vault keys and monitoring history."
	@echo "Files in ./backups and other Docker projects are not touched."
	@$(call confirm,Continue?)
	$(COMPOSE) down -v --rmi local --remove-orphans

help:
	@echo "  up             Build and start everything, wait until healthy (default)"
	@echo "  down           Stop everything (data kept)"
	@echo "  restart        Restart everything, or one service: SERVICE=name"
	@echo "  logs           Follow the logs, or one service's: SERVICE=name"
	@echo "  status         Show the containers and their health"
	@echo "  creds          Set or reset the Grafana and Prometheus login"
	@echo "  backup         Back up the database and avatars into ./backups"
	@echo "  remove-backup  Delete every backup in ./backups"
	@echo "  restore        Restore a backup: NAME=skillswap-... (asks first)"
	@echo "  prune          Delete this project's containers, images and data (asks first)"
	@echo "  help           Show this list"
