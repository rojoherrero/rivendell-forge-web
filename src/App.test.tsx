import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import App, { AppRoutes, createAppQueryClient } from "./App";
import { AuthProvider } from "./auth/AuthContext";
import { ToastProvider } from "./components/ToastContext";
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
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("handles steward BFF cookie login and navigates across federated Workforce, Inventory, and Commerce routes", async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const req = input instanceof Request ? input : new Request(input, init);
      const url = new URL(req.url, "http://localhost:8080");

      if (url.pathname === "/bff/auth/session") {
        return new Response("unauth", { status: 401 });
      }
      if (url.pathname === "/bff/auth/login" && req.method === "POST") {
        return jsonResp({ user: STEWARD_USER });
      }
      if (url.pathname === "/bff/health") {
        return jsonResp({
          status: "ok",
          services: {
            identity: true,
            smiths: true,
            materials: true,
            commissions: true,
          },
        });
      }
      return new Response("not found", { status: 404 });
    });

    renderApp(["/smiths"]);

    expect(
      await screen.findByText(/The Forge of Rivendell/i),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/^Email$/i), "elrond@rivendell.elf");
    await user.type(
      screen.getByLabelText(/^Password$/i),
      "mithril-steward-secret",
    );
    await user.click(screen.getByRole("button", { name: /Sign In/i }));

    expect(
      await screen.findByRole("heading", { name: "Forge Roster" }),
    ).toBeInTheDocument();

    const healthPill = screen.getByRole("button", { name: "Service health" });
    expect(await screen.findByText("Services 4/4")).toBeInTheDocument();
    await user.click(healthPill);
    expect(screen.getByRole("region", { name: "Forge Services status" })).toBeInTheDocument();
    await user.keyboard("{Escape}");

    await user.click(screen.getByRole("link", { name: /Materials Vault/i }));
    expect(
      await screen.findByRole("heading", { name: "Materials Vault" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: /Commissions/i }));
    expect(
      await screen.findByRole("heading", { name: "Commissions" }),
    ).toBeInTheDocument();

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
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const req = input instanceof Request ? input : new Request(input, init);
      const url = new URL(req.url, "http://localhost:8080");

      if (url.pathname === "/bff/auth/session") {
        return jsonResp({ user: SMITH_USER });
      }
      if (url.pathname === "/bff/health") {
        return jsonResp({
          status: "ok",
          services: {
            identity: true,
            smiths: true,
            materials: true,
            commissions: true,
          },
        });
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

  it("renders root App shell with BrowserRouter and redirects unauthenticated visitors to /login", async () => {
    window.history.pushState({}, "", "/smiths");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("unauth", { status: 401 }),
    );

    render(<App />);

    expect(
      await screen.findByText(/The Forge of Rivendell/i),
    ).toBeInTheDocument();
  });

  it("configures QueryClient default query options explicitly", () => {
    const qc = createAppQueryClient();
    expect(qc.getDefaultOptions().queries).toEqual({
      retry: 1,
      staleTime: 10_000,
      refetchOnWindowFocus: false,
    });
  });
});
