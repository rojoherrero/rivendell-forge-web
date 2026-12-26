NODE_IMG := docker.io/library/node:22-alpine
OPENAPI_SRC := ../rivendell-forge-docs/openapi
CONTRACTS_SRC := ../rivendell-forge-docs/contracts/mfe
BADGE_SCRIPT := ../rivendell-forge-docs/scripts/update-coverage-badge.sh

NODE_RUN = podman run --rm --network=host --userns=keep-id \
	-v "$(CURDIR):/app:Z" \
	-w /app \
	$(NODE_IMG)

.PHONY: install gen-api gen-contracts typecheck lint test coverage build dev build-image

install:
	$(NODE_RUN) npm install

gen-api:
	podman run --rm --network=host --userns=keep-id \
		-v "$(CURDIR):/app:Z" \
		-v "$(abspath $(OPENAPI_SRC)):/openapi:ro,Z" \
		-w /app \
		$(NODE_IMG) sh -c "\
			mkdir -p src/api/gen && \
			npx openapi-typescript /openapi/identity-v1.yaml -o src/api/gen/identity.d.ts"

gen-contracts:
	mkdir -p src/contracts && \
	cp "$(CONTRACTS_SRC)/twilight-forge-theme.css" src/contracts/twilight-forge-theme.css && \
	cp "$(CONTRACTS_SRC)/mfe-css-layers.ts" src/contracts/mfe-css-layers.ts

typecheck:
	$(NODE_RUN) npm run typecheck

lint:
	$(NODE_RUN) npm run lint

test:
	$(NODE_RUN) npm test

coverage:
	$(NODE_RUN) npm run coverage
	@test -x $(BADGE_SCRIPT) && $(BADGE_SCRIPT) README.md --from-lcov coverage/lcov.info || true

build:
	$(NODE_RUN) npm run build

dev:
	podman run --rm -it --network=host --userns=keep-id \
		-v "$(CURDIR):/app:Z" \
		-w /app \
		$(NODE_IMG) npm run dev

build-image:
	podman build --network=host -t rivendell-forge-web:local -f Containerfile .
