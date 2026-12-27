# Changelog — `rivendell-forge-web`

Chronological record of completed slices, refactors, verification results, and metrics for the Staff Console App Shell (Host).

---

## 2026-12-27 — Slice 11 Wave 3: StrykerJS Mutation Testing & Shell Test Hardening

### Summary of Changes
- **StrykerJS Integration (`package.json`, `stryker.config.mjs`, `Makefile`):**
  - Added `@stryker-mutator/core@10.2.0` and `@stryker-mutator/vitest-runner@10.2.0`, wired `npm run mutants` / `npm run mutants:diff` and `make mutants` / `make mutants-diff` with `MUTATION_MIN_SCORE ?= 85` and `update-mutation-badge.sh`.
  - Extended `make gen-contracts` to sync `src/contracts/stryker-jsx-ignorer.mjs` (`jsx-ui-attributes` custom ignorer suppressing purely visual JSX styling attributes while keeping behavioral and accessibility props mutated).
  - Scoped `stryker.config.mjs` to the 10 core Shell logic/state modules (`src/api/{client,bff}.ts`, `src/auth/AuthContext.tsx`, `src/components/{RemoteRoute,RemoteErrorBoundary,ImperativeRemoteMount,ServiceHealthPill,ModalShell,ToastContext}.tsx`, `src/App.tsx`) with `coverageAnalysis: "perTest"`, `vitest.related: true`, and `thresholds: { high: 90, low: 85, break: 85 }`.
  - Updated `eslint.config.js`, `.gitignore`, `.containerignore`, and `README.md` (mutation badge + dev commands).
- **Targeted Behavioral Test Hardening:**
  - Hardened `src/api/client.test.ts` (CSRF header on all mutating HTTP verbs & `openapi-fetch` middleware, 401 expiry guard excluding auth session paths and 200 responses, BFF `Content-Type`/non-2xx JSON/null payload checks, strict `extractApiError` fallbacks).
  - Hardened `src/auth/AuthContext.test.tsx` (`queryClient.clear()` on logout/401 expiry, `setOnSessionExpired` cleanup on unmount, `smith`/`master_smith`/`patron` role flags, `<RequireAuth>` loading state & redirect `from` preservation, multi-role `<RequireRole>`).
  - Hardened `src/components/{ShellUI,ServiceHealthPill,ToastContext,RemoteErrorBoundary,RemoteRoute}.test.tsx`, `src/App.test.tsx`, and extracted `src/components/ImperativeRemoteMount.lifecycle.test.tsx` (loading/hidden states, `load` prop reload, unmount-during-load/mount cleanup, `subscribeAuth` unsubscribe, toast tone icon & timer cleanup, `ModalShell` variant/Escape/unmount listeners, `RemoteRoute` cache reuse & multi-retry recovery).

### Metrics & Verification
- **Mutation Testing (`make mutants`):** **93.2%** mutation score (**524** killed, **0** timeout, **35** survived, **3** no coverage, **19** visual JSX attributes ignored; every scoped file `>= 85%`, `App.tsx` at **100%** and `ServiceHealthPill.tsx` at **99.1%**; `concurrency: 4`, `timeoutMS: 15000`); `make mutants-diff` incremental smoke check passed.
- **Tests & Coverage (`make coverage`):** **39/39** tests passing across 11 files; **99.7%** line/statement coverage (97.79% branches, 98.59% functions).
- **Quality Gates & Image:** `make gen-contracts`, `make typecheck`, `make lint`, `make test`, `make coverage`, `make mutants`, `make mutants-diff`, `make build`, and `make build-image` (`localhost/rivendell-forge-web:local`) all green.

---

## 2026-12-26 — Slice 10 Wave 3: ModalShell Upgrade, Top-Right ServiceHealthPill, Editorial Login & Cleanups

### Summary of Changes
- **MFE Contracts Sync:** Synced `src/contracts/twilight-forge-theme.css` (`--color-mithril-400: #7f92ac`) via `make gen-contracts`.
- **Centered Detail Modals & `DrawerShell` Retirement:** Upgraded `src/components/ModalShell.tsx` with `titleAdornment`, `size?: "md" | "lg" | "detail"` (`max-w-md`/`max-w-2xl`/`max-w-4xl`), sticky header + scrollable `max-h-[90vh]` body, `Escape`-key and backdrop-click dismissal, and body scroll lock; removed `src/components/DrawerShell.tsx` and its export from `src/shell/ui.ts`.
- **Sticky Sidebar & Top-Right Service Health:** Extracted `src/components/ServiceHealthPill.tsx` (compact `● Services 4/4` top-right pill + click-to-toggle popover with outside-click/`Escape` dismissal and suffix-free service names `Identity`, `Smiths`, `Materials`, `Commissions`) and updated `src/components/Layout.tsx` to a sticky desktop sidebar (`md:sticky md:top-0 md:h-screen`).
- **Editorial `/login` Polish:** Refined `src/pages/LoginPage.tsx` (235 LOC) into a two-column Twilight Forge Staff Console entryway with ambient glow, House of Elrond crest & pillar chips, password show/hide toggle, and a collapsible `"Local Development Access"` disclosure with one-click `"Fill Dev Steward"` helper.
- **Cleanups:** Extracted Host-only BFF functions into `src/api/bff.ts`, dropped dead `identityClient`/`IdentityListResponse` from `src/api/client.ts`, tracked & cleared `ToastContext.tsx` `setTimeout` handles on manual dismiss/unmount, and added `dev` to `.containerignore`.

### Metrics & Verification
- **Tests & Coverage (`make coverage`):** **27/27** tests passing across 9 files; **98.3%** line/statement coverage (95.25% branches, 97.14% functions); max non-test prod file **235 LOC**.
- **Quality Gates & Image:** `make typecheck`, `make lint`, `make build`, and `make build-image` (`localhost/rivendell-forge-web:local`) all green; zero `DrawerShell` references remain.

### Post-E2E Browser Regression Fixes
- Cached `React.lazy` loaders per `(load, attempt)` in a module-level `WeakMap` in `src/components/RemoteRoute.tsx` and keyed each route in `src/App.tsx` to prevent React 19 + React Router v7 `startTransition` infinite Suspense loops (+ regression test in `src/components/RemoteRoute.test.tsx`).
- Wired `src/contracts/mfe-css-layers.ts` (`mfeCssLayersPlugin`) in `vite.config.ts` and `Makefile` `gen-contracts` to prevent later-loaded MFE stylesheets from clobbering Host responsive `@media` rules (`98.3%` coverage, `29/29` tests, verified live in headless Chrome).

---

## 2026-12-25 — Slice 9: Cookie-BFF Session Migration & `/bff/health`

### Summary of Changes
- Removed browser `sessionStorage` (`rf_refresh_token`), `accessTokenMemory`, and the JS single-flight `401` refresh loop from `src/api/client.ts`.
- Migrated `src/auth/AuthContext.tsx` to `GET /bff/auth/session`, `POST /bff/auth/login`, and `POST /bff/auth/logout` (zero raw tokens ever exposed to JS/WASM).
- Updated `authorizedFetch` and `authMiddleware` to send `credentials: "same-origin"`, attach `X-Forge-CSRF: 1` on mutating requests (`POST`/`PUT`/`PATCH`/`DELETE`), and notify `AuthContext` on unexpected `401` responses — requiring **zero changes** in `mf-inventory`, `mf-workforce`, and Go+WASM `mf-commerce`.
- Collapsed `ServiceHealthPill` in `src/components/Layout.tsx` from 4 separate `/health/*` queries into 1 `GET /bff/health` query, and added `/bff` proxy rule in `vite.config.ts`.

### Metrics & Verification
- **Tests & Coverage (`make coverage`):** **19/19** tests passing; **96.67%** line coverage (`AuthContext.tsx` **100%**, `Layout.tsx` **99.15%**).
- **Quality Gates:** `make typecheck`, `make lint`, `make build`, and `make build-image` all green; verified live against Rust `rivendell-forge-gateway` on `http://localhost:8080`.

---

## 2026-12-25 — Slice 8.2: Commerce MFE Route (`/commissions`) & Commissions Health Pill

### Summary of Changes
- Added `src/components/ImperativeRemoteRoute.tsx` wrapping `<RemoteErrorBoundary>` + `<ImperativeRemoteMount>` with retry attempt state so recovering from a stopped WASM remote bypasses browser ESM rejection caching (`?retry=<n>`).
- Added `src/remotes/commerce.ts` (`loadCommerceRemote`) loading `/mf/commerce/entry.js` and registered the `/commissions` route in `src/App.tsx`.
- Added the **Commissions** sidebar nav link and live **Commissions (Go)** health dot (`/health/commissions`) in `src/components/Layout.tsx` and extended `checkServiceHealth` in `src/api/client.ts`.
- Expanded `src/App.test.tsx` and `src/components/ImperativeRemoteMount.test.tsx` to verify `/commissions` routing, health dot, and retry recovery.

### Metrics & Verification
- **Tests & Coverage (`make coverage`):** **23/23** tests passing; **95.93%** line coverage (`ImperativeRemoteRoute.tsx` at 100%).
- **Quality Gates & Image:** `make typecheck`, `make lint`, `make build`, and `make build-image` (**9.85 MB** rootless SWS v3 image) all green; verified live on `http://localhost:8080`.

---

## 2026-12-24 — Slice 7: Microfrontends App Shell, Dual React/WASM Bridge & SWS v3 Runtime

### Summary of Changes
- **Module Federation Host (`vite.config.ts`, `src/shell/*`):**
  - Added `@module-federation/vite` exposing `forge_shell/{auth,toast,api,ui,bridge}` with strict shared singletons (`react`, `react-dom`, `react-router-dom`, `@tanstack/react-query`) and runtime remotes `mf_inventory` (`/mf/inventory/remoteEntry.js`) and `mf_workforce` (`/mf/workforce/remoteEntry.js`).
  - Added `createAuthenticatedClient`, `getAuthMiddleware`, `getApiOrigin`, and zero-React `authorizedFetch` in `src/api/client.ts` sharing the single-flight `401` refresh-token rotation lock.
  - Added `<RemoteErrorBoundary>`, `<RemoteRoute>` (with fresh `React.lazy` retry recovery), and `<ImperativeRemoteMount>` implementing `mount(container, bridge) => unmount` for future Rust+WASM (Leptos/Yew) remotes.
- **Domain Cleanup:**
  - Extracted Materials Vault into `rivendell-forge-mf-inventory` and Forge Roster, My Workbench (`/me`), Identities Directory, and Smith badges into `rivendell-forge-mf-workforce`.
  - Removed `src/api/gen/{smiths,materials}.d.ts`, `src/features/*`, domain page components, and Smith badges from the Host so `rivendell-forge-web` depends only on `identity-v1.yaml` and synced `src/contracts/twilight-forge-theme.css`.
- **Ultra-Lean Static Runtime (`sws.toml`, `Containerfile`):**
  - Replaced `caddy:2-alpine` static container (~47 MB) with rootless Rust `joseluisq/static-web-server:3.0.0-beta.6` (`USER 65532:65532`, `:8080`, `no-cache` on `/index.html` & `/remoteEntry.js`, `immutable` on `/assets/**` & `*.wasm`, SPA `page-fallback`, built-in `/livez` & `/readyz`).

### Metrics & Verification
- **Tests & Coverage (`make coverage`):** **22/22** unit tests passing; **95.83%** line/statement coverage (88.78% branches, 95.38% functions); max source file **258 LOC** (`src/api/client.ts`).
- **Quality Gates:** `make typecheck`, `make lint`, `make build`, and `make build-image` (`9.84 MB` OCI image, ~9.9 MB runtime RAM) all green.
- **Live Verification:** Confirmed identical shared ESM chunk hashes between `index.html` and `/remoteEntry.js`, `no-cache` on entrypoints, `immutable` on hashed assets, SPA fallback on client routes, and full-stack E2E on `http://localhost:8080`.
