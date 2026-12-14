# The Forge of Rivendell — Web UI (`rivendell-forge-web`)

Role-aware frontend for **The Forge of Rivendell**, built with **React 19 + TypeScript + Vite + Tailwind CSS v4 + TanStack Query** and typed API clients generated directly from `rivendell-forge-docs/openapi/`.

## Architecture

Served behind the single-origin Caddy Gateway (`http://localhost:8080`) defined in `rivendell-forge-docs/infra/compose.yml`:

```mermaid
flowchart LR
    Browser["Browser (:8080)"] --> Gateway["Caddy Gateway (:8080)"]
    Gateway -->|"/v1/auth/*, /v1/identities/*"| Identity["identity (Go :8081)"]
    Gateway -->|"/v1/smiths/*"| Smiths["smiths (Rust :8082)"]
    Gateway -->|"/v1/materials/*"| Materials["materials (Swift :8083)"]
    Gateway -->|"/health/*"| Health["/readyz probes"]
    Gateway -->|"/*"| Web["rivendell-forge-web (Caddy static SPA)"]
```

## Quickstart (Full Stack via Compose)

```bash
cd ../rivendell-forge-docs/infra
podman-compose up -d --build
# Open http://localhost:8080
# Default seeded steward: elrond@rivendell.elf / mithril-steward-secret
```

## Containerized Dev Commands (No Host Node Required)

```bash
make install     # npm install inside node:22-alpine
make gen-api     # regenerate src/api/gen/{identity,smiths,materials}.d.ts from OpenAPI specs
make typecheck   # tsc --noEmit
make lint        # eslint .
make test        # vitest run
make coverage    # vitest run --coverage -> coverage/index.html + coverage/lcov.info
make build       # tsc --noEmit && vite build
make dev         # Vite hot-reload dev server on :5173 (proxies /v1 & /health to :8080)
make build-image # Build multi-stage OCI image
```
