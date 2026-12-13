import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppRoutes, createAppQueryClient } from "./App";
import { AuthProvider } from "./auth/AuthContext";
import { ToastProvider } from "./components/ToastContext";
import {
  clearTokens,
  setTokens,
  type Identity,
  type Material,
  type Smith,
} from "./api/client";

const ELROND: Identity = {
  id: "11111111-1111-1111-1111-111111111111",
  email: "elrond@rivendell.elf",
  display_name: "Elrond",
  roles: ["steward"],
  status: "active",
  created_at: "2026-12-13T10:00:00Z",
  updated_at: "2026-12-13T10:00:00Z",
  deactivated_at: null,
};

const CELEBRIMBOR_ID: Identity = {
  id: "22222222-2222-2222-2222-222222222222",
  email: "celebrimbor@rivendell.elf",
  display_name: "Celebrimbor",
  roles: ["smith"],
  status: "active",
  created_at: "2026-12-13T10:05:00Z",
  updated_at: "2026-12-13T10:05:00Z",
  deactivated_at: null,
};

const CELEBRIMBOR_SMITH: Smith = {
  identity_id: CELEBRIMBOR_ID.id,
  email: CELEBRIMBOR_ID.email,
  display_name: "Celebrimbor",
  rank: "journeyman",
  availability: "available",
  active: true,
  specialties: ["mithril_work"],
  bio: "Artisan of Eregion",
  created_at: "2026-12-13T10:05:00Z",
  updated_at: "2026-12-13T10:05:00Z",
  deactivated_at: null,
};

const MITHRIL_INGOT: Material = {
  id: "33333333-3333-3333-3333-333333333333",
  code: "mithril_ingot",
  name: "Mithril Ingot",
  category: "metal",
  unit: "ingot",
  rarity: "legendary",
  available_qty: 20,
  reserved_qty: 2,
  low_stock_threshold: 5,
  low_stock: false,
  notes: "Refined true-silver from Khazad-dum.",
  created_at: "2026-12-13T10:00:00Z",
  updated_at: "2026-12-13T10:00:00Z",
};

const MOONSTONE: Material = {
  id: "44444444-4444-4444-4444-444444444444",
  code: "noldorin_moonstone",
  name: "Noldorin Moonstone",
  category: "gem",
  unit: "shard",
  rarity: "legendary",
  available_qty: 3,
  reserved_qty: 0,
  low_stock_threshold: 5,
  low_stock: true,
  notes: "Holds starlight for pommel inlays.",
  created_at: "2026-12-13T10:00:00Z",
  updated_at: "2026-12-13T10:00:00Z",
};

function renderApp(initialEntries: string[]) {
  const qc = createAppQueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <ToastProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

function jsonResp(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("Rivendell Forge Web UI", () => {
  beforeEach(() => {
    clearTokens();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearTokens();
  });

  it("allows steward login, shows roster and steward console, and surfaces last-steward 409", async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");

      if (url.pathname === "/v1/auth/login" && req.method === "POST") {
        return jsonResp({
          access_token: "steward-jwt",
          token_type: "Bearer",
          expires_in: 900,
          refresh_token: "steward-refresh",
        });
      }
      if (url.pathname === "/v1/auth/me") {
        return jsonResp(ELROND);
      }
      if (url.pathname === "/v1/smiths") {
        return jsonResp({ items: [CELEBRIMBOR_SMITH], total: 1 });
      }
      if (url.pathname === "/v1/identities" && req.method === "GET") {
        return jsonResp({ items: [ELROND, CELEBRIMBOR_ID], total: 2 });
      }
      if (
        url.pathname === `/v1/identities/${ELROND.id}/deactivate` &&
        req.method === "POST"
      ) {
        return jsonResp(
          {
            code: "conflict",
            message: "cannot remove or deactivate the last active steward",
          },
          409,
        );
      }
      if (
        url.pathname === "/health/identity" ||
        url.pathname === "/health/smiths" ||
        url.pathname === "/health/materials"
      ) {
        return jsonResp({ status: "ok" });
      }
      return new Response("not found", { status: 404 });
    });

    renderApp(["/smiths"]);

    // Redirects to login initially
    expect(await screen.findByText(/The Forge of Rivendell/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Email/i), "elrond@rivendell.elf");
    await user.type(screen.getByLabelText(/Password/i), "mithril-steward-secret");
    await user.click(screen.getByRole("button", { name: /Sign In/i }));

    // Lands on Forge Roster with Celebrimbor visible
    expect(
      await screen.findByRole("heading", { name: "Forge Roster" }),
    ).toBeInTheDocument();
    expect(await screen.findByText("Celebrimbor")).toBeInTheDocument();

    // Navigate to Steward Console
    await user.click(screen.getByRole("link", { name: /Steward Console/i }));
    expect(await screen.findByText("Identity Directory")).toBeInTheDocument();

    // Attempt to deactivate Elrond (last active steward) -> surfaces 409 error
    const deactivateButtons = await screen.findAllByRole("button", {
      name: /^Deactivate$/i,
    });
    await user.click(deactivateButtons[0]!);
    const dialog = await screen.findByRole("dialog", { name: /Deactivate Elrond/i });
    const confirmBtn = dialog.querySelector('button[type="submit"]') as HTMLButtonElement;
    await user.click(confirmBtn);

    expect(
      await screen.findByText(/cannot remove or deactivate the last active steward/i),
    ).toBeInTheDocument();
  });

  it("blocks non-steward smith from accessing /admin/identities", async () => {
    setTokens("smith-jwt", "smith-refresh");

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");

      if (url.pathname === "/v1/auth/refresh") {
        return jsonResp({
          access_token: "smith-jwt-2",
          token_type: "Bearer",
          expires_in: 900,
          refresh_token: "smith-refresh-2",
        });
      }
      if (url.pathname === "/v1/auth/me") {
        return jsonResp(CELEBRIMBOR_ID);
      }
      if (url.pathname === "/v1/smiths") {
        return jsonResp({ items: [CELEBRIMBOR_SMITH], total: 1 });
      }
      if (
        url.pathname === "/health/identity" ||
        url.pathname === "/health/smiths" ||
        url.pathname === "/health/materials"
      ) {
        return jsonResp({ status: "ok" });
      }
      return new Response("not found", { status: 404 });
    });

    renderApp(["/admin/identities"]);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Forge Roster" }),
      ).toBeInTheDocument();
    });
    expect(screen.queryByRole("link", { name: /Steward Console/i })).not.toBeInTheDocument();
  });

  it("renders Materials Vault catalog, highlights low stock, and records restock adjustments", async () => {
    const user = userEvent.setup();
    setTokens("steward-jwt", "steward-refresh");

    let moonstoneQty = MOONSTONE.available_qty;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");

      if (url.pathname === "/v1/auth/refresh") {
        return jsonResp({
          access_token: "steward-jwt-2",
          token_type: "Bearer",
          expires_in: 900,
          refresh_token: "steward-refresh-2",
        });
      }
      if (url.pathname === "/v1/auth/me") {
        return jsonResp(ELROND);
      }
      if (url.pathname === "/v1/materials" && req.method === "GET") {
        const updatedMoonstone: Material = {
          ...MOONSTONE,
          available_qty: moonstoneQty,
          low_stock: moonstoneQty <= MOONSTONE.low_stock_threshold,
        };
        return jsonResp({
          items: [MITHRIL_INGOT, updatedMoonstone],
          total: 2,
        });
      }
      if (
        url.pathname === `/v1/materials/${MOONSTONE.id}/movements` &&
        req.method === "GET"
      ) {
        return jsonResp({ items: [], total: 0 });
      }
      if (
        url.pathname === `/v1/materials/${MOONSTONE.id}/adjustments` &&
        req.method === "POST"
      ) {
        const body = (await req.json()) as { delta: number; reason: string };
        moonstoneQty += body.delta;
        return jsonResp({
          ...MOONSTONE,
          available_qty: moonstoneQty,
          low_stock: moonstoneQty <= MOONSTONE.low_stock_threshold,
        });
      }
      if (
        url.pathname === "/health/identity" ||
        url.pathname === "/health/smiths" ||
        url.pathname === "/health/materials"
      ) {
        return jsonResp({ status: "ok" });
      }
      return new Response("not found", { status: 404 });
    });

    renderApp(["/materials"]);

    expect(
      await screen.findByRole("heading", { name: "Materials Vault" }),
    ).toBeInTheDocument();
    expect(await screen.findByText("Mithril Ingot")).toBeInTheDocument();
    expect(await screen.findByText("Noldorin Moonstone")).toBeInTheDocument();
    expect(screen.getByText("Low")).toBeInTheDocument();

    // Open Moonstone drawer and record a restock
    await user.click(screen.getByRole("button", { name: /Noldorin Moonstone/i }));
    const drawer = await screen.findByRole("dialog", {
      name: /Material details for Noldorin Moonstone/i,
    });
    expect(drawer).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/Adjustment reason/i),
      "Caravan from Lindon",
    );
    await user.click(screen.getByRole("button", { name: /Record Movement/i }));

    expect(
      await screen.findByText(/Stock ledger updated/i),
    ).toBeInTheDocument();
  });
});
