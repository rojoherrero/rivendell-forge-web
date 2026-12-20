# Slice 7 — Staff Commissions UI Implementation Plan (`rivendell-forge-web`)

> **Status:** Planned *(Not Started — awaiting Wave 0 `openapi/commissions-v1.yaml` contract freeze)*  
> **Specs & Plans:** [Spec 007](../../rivendell-forge-docs/specs/007-commissions-service.md), [Cross-Repo Plan](../../rivendell-forge-docs/dev/slice-7-commissions-plan.md).  
> **Guardrails:** Strictly OpenAPI-generated types (`make gen-api`), Twilight Forge aesthetic, cohesive SRP components ≤ 350 LOC, Vitest coverage ≥ 80%.

---

## File-Level Implementation Checklist

### 1. API Client & OpenAPI Codegen (`Makefile`, `src/api/`)
- [ ] Update `Makefile` `gen-api` target to generate `src/api/gen/commissions.d.ts` from `../rivendell-forge-docs/openapi/commissions-v1.yaml` via `openapi-typescript`.
- [ ] Export typed `commissionsClient` in `src/api/client.ts` sharing the existing Bearer auth / single-flight refresh middleware (`globalThis.fetch` wrapper preserved for Vitest spying).
- [ ] Extend `src/api/client.test.ts` to verify `commissionsClient` header injection and refresh behavior.

### 2. Navigation, Routing & Live Service Health (`src/App.tsx`, `src/components/Layout.tsx`, `src/pages/WorkbenchPage.tsx`)
- [ ] Add `/commissions` route to `src/App.tsx` and navigation link in `src/components/Layout.tsx`.
- [ ] Add live **Commissions (Go)** health dot probing `GET /health/commissions` on `WorkbenchPage.tsx` (matching Identity, Smiths, and Materials health indicators) and update `WorkbenchPage.test.tsx`.

### 3. Modular Commissions Feature (`src/features/commissions/` & `src/pages/CommissionsPage.tsx`)
- [ ] `src/features/commissions/constants.ts` — Twilight Forge status badges (`submitted`, `approved`, `materials_expired`, `in_progress`, `completed`, `cancelled`), priority badges (`standard`, `urgent`, `royal`), item category labels, and reservation status pills.
- [ ] `src/features/commissions/CommissionFilters.tsx` — filter bar for `status`, `item_category`, `priority`, and `assigned_smith_id`.
- [ ] `src/features/commissions/CommissionCard.tsx` — compact summary card showing title, status/priority badges, quote summary (`quoted_amount` + `quoted_currency`), reservation status, and assigned smith (with inactive-smith warning if applicable).
- [ ] `src/features/commissions/SubmitCommissionModal.tsx` — create commission modal (`title`, `description`, `item_category`, `priority`, dynamic `required_materials` picker populated from `GET /v1/materials`).
- [ ] `src/features/commissions/ApproveCommissionModal.tsx` — review/approve/re-reserve modal with live `POST /v1/commissions/{id}/check-materials` availability preview, editable material quantities, optional quote (`quoted_amount` / `quoted_currency`), optional reservation TTL, and optional initial smith assignment from `GET /v1/commissions/smiths`.
- [ ] `src/features/commissions/CommissionDetailDrawer.tsx` — detail drawer showing timeline, material requirements, reservation metadata (`reservation_key`, `reservation_status`, `expires_at`), quote summary, and role-gated actions (`Approve` / `Re-reserve`, `Assign Smith`, `Start Forging`, `Complete` with notes, `Cancel` with reason).
- [ ] `src/pages/CommissionsPage.tsx` — orchestrates TanStack Query queries/mutations, filters, grid/list layout, modal/drawer state, and toast feedback (≤ 350 LOC).

### 4. Tests & Verification Exit Gates
- [ ] `src/features/commissions/commissions.test.tsx` — Vitest + React Testing Library tests covering role gating (`patron`, `smith`, `master_smith`, `steward`), submit flow, check-materials + approve/re-reserve flow, smith assignment, start/complete/cancel transitions, and error handling.
- [ ] `make gen-api` clean (no manual DTO drift).
- [ ] `make typecheck` (`tsc --noEmit`) PASS.
- [ ] `make lint` PASS.
- [ ] `make test` & `make coverage` PASS (maintain ≥ 80% line coverage, all source files ≤ 350 LOC).
