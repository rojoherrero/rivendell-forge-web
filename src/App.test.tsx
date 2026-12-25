import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppRoutes, createAppQueryClient } from "./App";
import { AuthProvider } from "./auth/AuthContext";
import { ToastProvider } from "./components/ToastContext";
import { clearTokens, setTokens } from "./api/client";
import { jsonResp, SMITH_USER, STEWARD_USER } from "./test/testUtils";

vi.mock("./remotes/commerce", () => ({
  loadCommerceRemote: async () => ({
    mount(container: HTMLElement) {
      container.innerHTML = `<section><h2>Commissions</h2><p>Go + WebAssembly mf_commerce remote</p></section>`;
      return () => {
        container.innerHTML = "";
      };
    },
  }),
}));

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

describe("Rivendell Forge App Shell (Host)", () => {
  beforeEach(() => {
    clearTokens();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearTokens();
  });

  it("handles steward login and navigates across federated Workforce and Inventory routes", async () => {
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
        return jsonResp(STEWARD_USER);
      }
      if (
        url.pathname === "/health/identity" ||
        url.pathname === "/health/smiths" ||
        url.pathname === "/health/materials" ||
        url.pathname === "/health/commissions"
      ) {
        return jsonResp({ status: "ok" });
      }
      return new Response("not found", { status: 404 });
    });

    renderApp(["/smiths"]);

    expect(await screen.findByText(/The Forge of Rivendell/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Email/i), "elrond@rivendell.elf");
    await user.type(screen.getByLabelText(/Password/i), "mithril-steward-secret");
    await user.click(screen.getByRole("button", { name: /Sign In/i }));

    expect(
      await screen.findByRole("heading", { name: "Forge Roster" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: /Materials Vault/i }));
    expect(
      await screen.findByRole("heading", { name: "Materials Vault" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: /Commissions/i }));
    expect(
      await screen.findByRole("heading", { name: "Commissions" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Commissions (Go)")).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: /My Workbench/i }));
    expect(
      await screen.findByRole("heading", { name: "My Workbench" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: /Steward Console/i }));
    expect(
      await screen.findByRole("heading", { name: "Identity Directory" }),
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
        return jsonResp(SMITH_USER);
      }
      if (
        url.pathname === "/health/identity" ||
        url.pathname === "/health/smiths" ||
        url.pathname === "/health/materials" ||
        url.pathname === "/health/commissions"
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
    expect(
      screen.queryByRole("link", { name: /Steward Console/i }),
    ).not.toBeInTheDocument();
  });
});
