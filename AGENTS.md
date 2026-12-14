# AGENTS.md — `rivendell-forge-web`

Service-level instructions for AI agents and contributors working in **The Forge of Rivendell Web UI**.

## Authoritative Context

Always consult sibling `../rivendell-forge-docs/` before changing contracts or flows:
- `../rivendell-forge-docs/AGENTS.md`
- `../rivendell-forge-docs/docs/adr/0009-web-ui-and-gateway-baseline.md`
- `../rivendell-forge-docs/specs/003-gateway-and-web-ui.md`
- `../rivendell-forge-docs/specs/004-materials-service.md`
- `../rivendell-forge-docs/openapi/{identity,smiths,materials}-v1.yaml`

## Module Layout

- `src/api/` — Generated OpenAPI types (`src/api/gen/{identity,smiths,materials}.d.ts`) and typed `openapi-fetch` clients with single-flight `401` refresh middleware (`client.ts`).
- `src/auth/` — Session hydration, login/logout, RBAC guards (`AuthContext.tsx`).
- `src/components/` — Shared app shell and primitives (`Layout.tsx`, `Badges.tsx`, `ToastContext.tsx`, `ModalShell.tsx`, `DrawerShell.tsx`).
- `src/features/<domain>/` — Self-contained domain UI modules (`materials/`, `identities/`, `smiths/`) owning modals, drawers, cards, filters, tables, and colocated unit tests (`*.test.tsx`).
- `src/pages/` — Thin route orchestrators composing queries and `src/features/<domain>/` components.
- `src/test/` — Vitest setup and shared test fixtures/render helpers (`testUtils.tsx`).

## Conventions

- **Contract-first types:** Never hand-write API DTOs that duplicate OpenAPI schemas. Regenerate `src/api/gen/{identity,smiths,materials}.d.ts` via `make gen-api`.
- **Feature boundaries & file size:** Keep pages thin and extract modals, drawers, cards, filters, and tables into `src/features/<domain>/`, reusing `ModalShell` and `DrawerShell`. Keep non-test, non-generated source files ≤ 350 LOC (aim for ~150–300 LOC).
- **Single-origin requests:** Use relative `/v1/*` and `/health/*` paths so the SPA works identically behind the Caddy gateway (`:8080`) and Vite dev proxy (`:5173`).
- **Containerized Node 22:** Run `make install`, `make gen-api`, `make typecheck`, `make lint`, `make test`, `make coverage`, and `make build` via Podman (`node:22-alpine`)—zero host Node install required.
- **Coverage & testing:** Colocate new feature unit tests under `src/features/<domain>/*.test.tsx` (keeping `src/App.test.tsx` focused on app-level routing/smoke flows). Run `make coverage` to generate terminal summary, `coverage/index.html`, and `coverage/lcov.info` (`coverage/` is ignored in `.gitignore`, `.containerignore`, and `eslint.config.js`).
- **Quality gates:** Every change must pass `make typecheck`, `make lint`, `make coverage`, and `make build`.
