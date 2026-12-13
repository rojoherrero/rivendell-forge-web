import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppRoutes, createAppQueryClient } from "./App";
import { AuthProvider } from "./auth/AuthContext";
import { ToastProvider } from "./components/ToastContext";
import { clearTokens, setTokens, type Identity, type Smith } from "./api/client";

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
      if (url.pathname === "/health/identity" || url.pathname === "/health/smiths") {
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
      if (url.pathname === "/health/identity" || url.pathname === "/health/smiths") {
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
});
