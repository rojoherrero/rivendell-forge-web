# AGENTS.md — `rivendell-forge-web`

Service-level instructions for AI agents and contributors working in **The Forge of Rivendell Web UI**.

## Authoritative Context

Always consult sibling `../rivendell-forge-docs/` before changing contracts or flows:
- `../rivendell-forge-docs/AGENTS.md`
- `../rivendell-forge-docs/docs/adr/0009-web-ui-and-gateway-baseline.md`
- `../rivendell-forge-docs/specs/003-gateway-and-web-ui.md`
- `../rivendell-forge-docs/openapi/identity-v1.yaml` & `smiths-v1.yaml`

## Conventions

- **Contract-first types:** Never hand-write API DTOs that duplicate OpenAPI schemas. Regenerate `src/api/gen/{identity,smiths}.d.ts` via `make gen-api`.
- **Single-origin requests:** Use relative `/v1/*` and `/health/*` paths so the SPA works identically behind the Caddy gateway (`:8080`) and Vite dev proxy (`:5173`).
- **Containerized Node 22:** Run `make install`, `make gen-api`, `make typecheck`, `make lint`, and `make test` via Podman (`node:22-alpine`)—zero host Node install required.
- **Quality gates:** Every change must pass `make typecheck`, `make lint`, and `make test`.
