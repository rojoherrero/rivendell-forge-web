import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import { RequireRole, useAuth } from "./AuthContext";
import { LoginPage } from "../pages/LoginPage";
import {
  jsonResp,
  renderWithProviders,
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

    renderWithProviders(<AuthProbe />, { withAuth: true });

    expect(await screen.findByTestId("user-name")).toHaveTextContent("Elrond");
    expect(screen.getByTestId("flags")).toHaveTextContent("true:false:true");

    await user.click(screen.getByRole("button", { name: "Logout Now" }));

    await waitFor(() => {
      expect(screen.getByTestId("user-name")).toHaveTextContent("anonymous");
    });
    expect(logoutCalled).toBe(true);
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
});
