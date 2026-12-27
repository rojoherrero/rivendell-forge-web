import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes, useLocation } from "react-router-dom";
import { RequireAuth, RequireRole, useAuth } from "./AuthContext";
import { authorizedFetch, getApiOrigin } from "../api/client";
import { LoginPage } from "../pages/LoginPage";
import {
  jsonResp,
  PATRON_USER,
  renderWithProviders,
  SMITH_USER,
  STEWARD_USER,
} from "../test/testUtils";

function AuthProbe() {
  const { user, isLoading, logout, isSteward, isWorker, canManageProfiles } =
    useAuth();
  if (isLoading) return <div>loading-auth</div>;
  return (
    <div>
      <div data-testid="user-name">{user?.display_name ?? "anonymous"}</div>
      <div data-testid="flags">
        {`${isSteward}:${isWorker}:${canManageProfiles}`}
      </div>
      <button type="button" onClick={() => void logout()}>
        Logout Now
      </button>
    </div>
  );
}

describe("AuthContext and LoginPage (Cookie BFF)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("throws when useAuth is called outside AuthProvider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<AuthProbe />)).toThrow(
      /useAuth must be used within AuthProvider/,
    );
    spy.mockRestore();
  });

  it("hydrates from /bff/auth/session and handles /bff/auth/logout", async () => {
    const user = userEvent.setup();
    let logoutCalled = false;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const req = input instanceof Request ? input : new Request(input, init);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === "/bff/auth/session") {
        return jsonResp({ user: STEWARD_USER });
      }
      if (url.pathname === "/bff/auth/logout" && req.method === "POST") {
        logoutCalled = true;
        return new Response(null, { status: 204 });
      }
      return new Response("not found", { status: 404 });
    });

    const { queryClient } = renderWithProviders(<AuthProbe />, {
      withAuth: true,
    });
    queryClient.setQueryData(["smiths"], ["elrond"]);

    expect(await screen.findByTestId("user-name")).toHaveTextContent("Elrond");
    expect(screen.getByTestId("flags")).toHaveTextContent("true:false:true");

    await user.click(screen.getByRole("button", { name: "Logout Now" }));

    await waitFor(() => {
      expect(screen.getByTestId("user-name")).toHaveTextContent("anonymous");
    });
    expect(logoutCalled).toBe(true);
    expect(queryClient.getQueryData(["smiths"])).toBeUndefined();
  });

  it("surfaces login API error and request_id on LoginPage", async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const req = input instanceof Request ? input : new Request(input, init);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === "/bff/auth/session") {
        return new Response("unauth", { status: 401 });
      }
      if (url.pathname === "/bff/auth/login") {
        return jsonResp(
          {
            code: "unauthorized",
            message: "Invalid credentials",
            request_id: "req-xyz-99",
          },
          401,
        );
      }
      return new Response("not found", { status: 404 });
    });

    renderWithProviders(<LoginPage />, { withAuth: true });

    await user.type(screen.getByLabelText(/^Email$/i), "elrond@rivendell.elf");
    await user.type(screen.getByLabelText(/^Password$/i), "wrong-passphrase");
    await user.click(screen.getByRole("button", { name: /Sign In/i }));

    expect(await screen.findByText("Invalid credentials")).toBeInTheDocument();
    expect(screen.getByText(/request_id: req-xyz-99/)).toBeInTheDocument();
  });

  it("redirects unauthenticated user from RequireRole to /login", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("unauth", { status: 401 }),
    );

    renderWithProviders(
      <Routes>
        <Route
          path="/secret"
          element={
            <RequireRole roles={["steward"]}>
              <div>Secret Hall</div>
            </RequireRole>
          }
        />
        <Route path="/login" element={<div>Login Screen</div>} />
      </Routes>,
      { initialEntries: ["/secret"], withAuth: true },
    );

    expect(await screen.findByText("Login Screen")).toBeInTheDocument();
  });

  it("computes role flags for smith, master_smith, and patron and allows any matching RequireRole", async () => {
    const masterSmith = {
      ...SMITH_USER,
      display_name: "Feanor",
      roles: ["master_smith" as const],
    };

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResp({ user: SMITH_USER }));
    const { unmount: unmountSmith } = renderWithProviders(<AuthProbe />, {
      withAuth: true,
    });
    expect(await screen.findByTestId("flags")).toHaveTextContent(
      "false:true:false",
    );
    unmountSmith();

    fetchSpy.mockResolvedValueOnce(jsonResp({ user: masterSmith }));
    const { unmount: unmountMaster } = renderWithProviders(<AuthProbe />, {
      withAuth: true,
    });
    expect(await screen.findByTestId("flags")).toHaveTextContent(
      "false:true:true",
    );
    unmountMaster();

    fetchSpy.mockResolvedValueOnce(jsonResp({ user: PATRON_USER }));
    const { unmount: unmountPatron } = renderWithProviders(<AuthProbe />, {
      withAuth: true,
    });
    expect(await screen.findByTestId("flags")).toHaveTextContent(
      "false:false:false",
    );
    unmountPatron();

    fetchSpy.mockResolvedValueOnce(jsonResp({ user: STEWARD_USER }));
    renderWithProviders(
      <Routes>
        <Route
          path="/workshop"
          element={
            <RequireAuth>
              <RequireRole roles={["steward", "master_smith"]}>
                <div>Workshop Hall</div>
              </RequireRole>
            </RequireAuth>
          }
        />
      </Routes>,
      { initialEntries: ["/workshop"], withAuth: true },
    );
    expect(await screen.findByText("Workshop Hall")).toBeInTheDocument();
  });

  it("shows loading spinner in RequireAuth, preserves redirect state, and clears session on 401 expiry", async () => {
    let resolveSession!: (res: Response) => void;
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolveSession = resolve;
        }),
    );

    function LoginStateProbe() {
      const location = useLocation();
      const from = (location.state as { from?: { pathname?: string } } | null)
        ?.from?.pathname;
      return <div data-testid="redirect-from">{from ?? "none"}</div>;
    }

    const { unmount } = renderWithProviders(
      <Routes>
        <Route
          path="/protected"
          element={
            <RequireAuth>
              <div>Protected Content</div>
            </RequireAuth>
          }
        />
        <Route path="/login" element={<LoginStateProbe />} />
      </Routes>,
      { initialEntries: ["/protected"], withAuth: true },
    );

    expect(screen.getByText("Kindling the Forge...")).toBeInTheDocument();
    expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();

    await act(async () => {
      resolveSession(new Response("unauth", { status: 401 }));
    });
    expect(await screen.findByTestId("redirect-from")).toHaveTextContent(
      "/protected",
    );
    unmount();

    // Active session clears user & query cache on protected 401, and unregisters on unmount
    fetchSpy.mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      if (new URL(req.url, getApiOrigin()).pathname === "/bff/auth/session") {
        return jsonResp({ user: STEWARD_USER });
      }
      return jsonResp({ code: "unauthorized", message: "expired" }, 401);
    });

    const { queryClient, unmount: unmountActive } = renderWithProviders(
      <AuthProbe />,
      { withAuth: true },
    );
    expect(await screen.findByTestId("user-name")).toHaveTextContent("Elrond");
    const clearSpy = vi.spyOn(queryClient, "clear");

    await act(async () => {
      await authorizedFetch(`${getApiOrigin()}/v1/commissions`);
    });
    await waitFor(() => {
      expect(screen.getByTestId("user-name")).toHaveTextContent("anonymous");
    });
    expect(clearSpy).toHaveBeenCalledTimes(1);

    unmountActive();
    await authorizedFetch(`${getApiOrigin()}/v1/commissions`);
    expect(clearSpy).toHaveBeenCalledTimes(1);
  });
});
