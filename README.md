# The Forge of Rivendell — Staff Console App Shell (`rivendell-forge-web`)

![React 19 + TS](https://img.shields.io/badge/React-19%20%2B%20TS-61DAFB?logo=react&logoColor=black) ![Coverage](https://img.shields.io/badge/coverage-95.9%25-brightgreen) ![Runtime](https://img.shields.io/badge/runtime-MFE%20Host%20%C2%B7%20SWS%20v3-6E56CF) ![License](https://img.shields.io/badge/license-MIT-blue)

Host **App Shell** for **The Forge of Rivendell** Staff Console, built with **React 19 + TypeScript + Vite + `@module-federation/vite` + Tailwind CSS v4 + TanStack Query** and packaged as a ~9.8 MB rootless Rust `static-web-server` v3 container (`:8080`).

## Architecture

Served behind the single-origin **Caddy Gateway** (`http://localhost:8080`) defined in `rivendell-forge-docs/infra/compose.yml`:

```mermaid
flowchart TB
    Browser["Browser (:8080)"] --> Gateway["Caddy Gateway (:8080)"]
    Gateway -->|"/* (App Shell)"| Host["web — rivendell-forge-web (:8080)<br/>SWS v3 + forge_shell/* SDK & WASM Bridge"]
    Gateway -->|"/mf/inventory/*"| Inv["mf-inventory (:8080)<br/>MaterialsPage"]
    Gateway -->|"/mf/workforce/*"| Wf["mf-workforce (:8080)<br/>SmithsPage, WorkbenchPage, IdentitiesPage"]
    Gateway -->|"/v1/* & /health/*"| Backends["Backend Services (Go / Rust / Swift)"]
```

- **Host responsibilities:** Login (`/login`), single-flight refresh-token rotation, Sidebar & backend `/health/*` pills, `<RequireRole>` RBAC route guards, `<RemoteErrorBoundary>` isolation, React Shell SDK (`forge_shell/{auth,toast,api,ui}`), and zero-React WASM mount bridge (`forge_shell/bridge` + `<ImperativeRemoteMount>` for Slice 8+ Rust+WASM remotes).

## Quickstart (Full Stack via Compose)

```bash
cd ../rivendell-forge-docs/infra
./up.sh
# Open http://localhost:8080
# Default seeded steward: elrond@rivendell.elf / mithril-steward-secret
```

## Containerized Dev Commands (No Host Node Required)

```bash
make install        # npm install inside node:22-alpine
make gen-api        # regenerate src/api/gen/identity.d.ts from identity-v1.yaml
make gen-contracts  # sync twilight-forge-theme.css from rivendell-forge-docs/contracts/mfe/
make typecheck      # tsc --noEmit
make lint           # eslint .
make test           # vitest run
make coverage       # vitest run --coverage -> coverage/index.html + coverage/lcov.info
make build          # tsc --noEmit && vite build (emits App Shell + /remoteEntry.js)
make dev            # Vite hot-reload dev server on :5173 (proxies /v1, /health, /mf -> :8080)
make build-image    # Build rootless static-web-server v3 OCI image (~9.8 MB)
```
