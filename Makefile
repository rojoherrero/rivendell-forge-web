NODE_IMG := docker.io/library/node:22-alpine
OPENAPI_SRC := ../rivendell-forge-docs/openapi
CONTRACTS_SRC := ../rivendell-forge-docs/contracts/mfe
BADGE_SCRIPT := ../rivendell-forge-docs/scripts/update-coverage-badge.sh
MUTATION_BADGE_SCRIPT := ../rivendell-forge-docs/scripts/update-mutation-badge.sh
MUTATION_MIN_SCORE ?= 85

NODE_RUN = podman run --rm --network=host --userns=keep-id \
	-v "$(CURDIR):/app:Z" \
	-w /app \
	$(NODE_IMG)

.PHONY: install gen-api gen-contracts typecheck lint test coverage mutants mutants-diff build dev build-image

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
	cp "$(CONTRACTS_SRC)/mfe-css-layers.ts" src/contracts/mfe-css-layers.ts && \
	cp "$(CONTRACTS_SRC)/stryker-jsx-ignorer.mjs" src/contracts/stryker-jsx-ignorer.mjs

typecheck:
	$(NODE_RUN) npm run typecheck

lint:
	$(NODE_RUN) npm run lint

test:
	$(NODE_RUN) npm test

coverage:
	$(NODE_RUN) npm run coverage
	@test -x $(BADGE_SCRIPT) && $(BADGE_SCRIPT) README.md --from-lcov coverage/lcov.info || true

mutants:
	$(NODE_RUN) npm run mutants
	$(MUTATION_BADGE_SCRIPT) README.md --from-stryker reports/mutation/mutation.json --min-score $(MUTATION_MIN_SCORE)

mutants-diff:
	$(NODE_RUN) npm run mutants:diff

build:
	$(NODE_RUN) npm run build

dev:
	podman run --rm -it --network=host --userns=keep-id \
		-v "$(CURDIR):/app:Z" \
		-w /app \
		$(NODE_IMG) npm run dev

build-image:
	podman build --network=host -t rivendell-forge-web:local -f Containerfile .
