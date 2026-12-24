# AGENTS.md — `rivendell-forge-web`

Service-level instructions for AI agents and contributors working in **The Forge of Rivendell Staff Console App Shell (Host)**.

## Authoritative Context

Always consult sibling `../rivendell-forge-docs/` before changing contracts or flows:
- `../rivendell-forge-docs/AGENTS.md`
- `../rivendell-forge-docs/docs/adr/0009-web-ui-and-gateway-baseline.md`
- `../rivendell-forge-docs/docs/adr/0013-microfrontends-architecture.md`
- `../rivendell-forge-docs/specs/007-microfrontends.md`
- `../rivendell-forge-docs/contracts/mfe/forge-shell-v1.d.ts`
- `../rivendell-forge-docs/contracts/mfe/twilight-forge-theme.css`
- `../rivendell-forge-docs/openapi/identity-v1.yaml`

## Module Layout

- `src/api/` — Generated `identity.d.ts` OpenAPI types + single-flight `401` refresh middleware, `createAuthenticatedClient`, `authorizedFetch` (for WASM remotes), `extractApiError`, and backend health probes (`client.ts`).
- `src/auth/` — Session hydration, login/logout, RBAC guards (`AuthContext.tsx`).
- `src/shell/` — Thin federated SDK facades (`auth.ts`, `toast.ts`, `api.ts`, `ui.ts`, `bridge.ts`) exposed as `forge_shell/*` via `@module-federation/vite`.
- `src/components/` — App shell chrome & shared cross-domain primitives (`Layout.tsx`, `Badges.tsx`, `ToastContext.tsx`, `ModalShell.tsx`, `DrawerShell.tsx`, `RemoteErrorBoundary.tsx`, `RemoteRoute.tsx`, `ImperativeRemoteMount.tsx`).
- `src/remotes/` — TypeScript declarations for federated remote pages (`remotes.d.ts`).
- `src/contracts/` — Synced Tailwind v4 Twilight Forge tokens (`twilight-forge-theme.css` via `make gen-contracts`).
- `src/pages/` — Host-owned pages only (`LoginPage.tsx`). Domain pages live in sibling `rivendell-forge-mf-*` repos.
- `src/test/` — Vitest setup, test fixtures (`testUtils.tsx`), and federated remote stubs (`remoteStubs.tsx`).

## Conventions

- **Host stays domain-agnostic:** Never add `smiths`, `materials`, `commissions`, or other domain OpenAPI specs/features into the Host; keep only `identity-v1.yaml` for `/v1/auth/*` and mount domain UIs via `<RemoteRoute>` (React MF) or `<ImperativeRemoteMount>` (WASM / framework-agnostic).
- **Contract-first types & theme:** Regenerate `src/api/gen/identity.d.ts` via `make gen-api` and sync `src/contracts/twilight-forge-theme.css` via `make gen-contracts`. Whenever changing `src/shell/*` exports, update `../rivendell-forge-docs/contracts/mfe/forge-shell-v1.d.ts` in lockstep.
- **Static runtime (`static-web-server` v3):** Packaged as a ~9.8 MB rootless Rust `joseluisq/static-web-server:3.0.0-beta.6` scratch container (`sws.toml`, `:8080`, `USER 65532:65532`, `no-cache` on `/index.html` & `/remoteEntry.js`, `immutable` on `/assets/**` & `*.wasm`, SPA `page-fallback`).
- **SOLID & coverage gates:** Keep non-test source files ≤ 350 LOC; every change must pass `make typecheck`, `make lint`, `make coverage` (≥ 80%), `make build`, and `make build-image`.
