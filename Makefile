MYSQL_DSN ?= mysql://root:password@tcp(127.0.0.1:3306)/questionapp?multiStatements=true
MYSQL_ROOT_PASSWORD ?= password
MYSQL_DATABASE ?= questionapp

ENV_FILE ?= .env
API_BIN ?= /tmp/questionapp-api
API_PID_FILE ?= /tmp/questionapp-api.pid

ifneq (,$(wildcard $(ENV_FILE)))
include $(ENV_FILE)
export DB_HOST DB_PORT DB_USERNAME DB_PASSWORD DB_DATABASE
export DEV_DB_HOST DEV_DB_PORT DEV_DB_USERNAME DEV_DB_PASSWORD DEV_DB_DATABASE
export APP_ENV
export API_ADDRESS
export PPROF_ADDRESS
endif

PRODUCTION_MYSQL_DSN ?= mysql://$(DB_USERNAME):$(DB_PASSWORD)@tcp($(DB_HOST):$(DB_PORT))/$(DB_DATABASE)?tls=true&multiStatements=true&tidb_skip_isolation_level_check=1

.PHONY: up migrate-production-up down reset db-down db-logs migrate-down migrate-version seed api web

up:
	docker compose up -d --wait mysql
	migrate -path backend/db/migrations -database '$(MYSQL_DSN)' up

migrate-production-up:
	@migrate -path backend/db/migrations -database '$(PRODUCTION_MYSQL_DSN)' up

down:
	@if [ -f "$(API_PID_FILE)" ]; then \
		pid="$$(cat "$(API_PID_FILE)")"; \
		if kill -0 "$$pid" 2>/dev/null; then \
			echo "stopping API server (PID $$pid)"; \
			kill "$$pid"; \
			while kill -0 "$$pid" 2>/dev/null; do sleep 0.1; done; \
		fi; \
		rm -f "$(API_PID_FILE)"; \
	fi
	@rm -f "$(API_BIN)"
	docker compose down -v --remove-orphans

reset: down
	$(MAKE) up
	$(MAKE) api

db-down:
	docker compose down

db-logs:
	docker compose logs -f mysql

migrate-down:
	migrate -path backend/db/migrations -database '$(MYSQL_DSN)' down 1

migrate-version:
	migrate -path backend/db/migrations -database '$(MYSQL_DSN)' version

seed:
	docker compose exec -T mysql mysql --default-character-set=utf8mb4 -uroot -p'$(MYSQL_ROOT_PASSWORD)' '$(MYSQL_DATABASE)' < backend/db/seeds/development.sql

api:
	@if [ -f "$(API_PID_FILE)" ]; then \
		pid="$$(cat "$(API_PID_FILE)")"; \
		if kill -0 "$$pid" 2>/dev/null; then \
			echo "stopping previous API server (PID $$pid)"; \
			kill "$$pid"; \
			while kill -0 "$$pid" 2>/dev/null; do sleep 0.1; done; \
		fi; \
		rm -f "$(API_PID_FILE)"; \
	fi
	@go build -C backend -o "$(API_BIN)" ./cmd/api
	@set -e; \
	"$(API_BIN)" & pid=$$!; \
	echo "$$pid" > "$(API_PID_FILE)"; \
	echo "API server started (PID $$pid)"; \
	trap 'kill "$$pid" 2>/dev/null || true; rm -f "$(API_PID_FILE)"' EXIT INT TERM; \
	wait "$$pid"

query:
	docker compose exec mysql mysql \
		--default-character-set=utf8mb4 \
		-uroot \
		-p'$(MYSQL_ROOT_PASSWORD)' \
		'$(MYSQL_DATABASE)'

web:
	npm --prefix frontend run dev
