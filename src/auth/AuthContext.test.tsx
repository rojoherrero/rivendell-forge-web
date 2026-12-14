import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import {
  clearTokens,
  getAccessToken,
  getStoredRefreshToken,
  setTokens,
} from "../api/client";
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

describe("AuthContext and LoginPage", () => {
  beforeEach(() => {
    clearTokens();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearTokens();
  });

  it("throws when useAuth is called outside AuthProvider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<AuthProbe />)).toThrow(
      /useAuth must be used within AuthProvider/,
    );
    spy.mockRestore();
  });

  it("clears tokens when hydrate refresh succeeds but /v1/auth/me fails", async () => {
    setTokens("old-jwt", "refresh-1");

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === "/v1/auth/refresh") {
        return jsonResp({
          access_token: "new-jwt",
          token_type: "Bearer",
          expires_in: 900,
          refresh_token: "refresh-2",
        });
      }
      if (url.pathname === "/v1/auth/me") {
        return jsonResp({ code: "internal", message: "boom" }, 500);
      }
      return new Response("not found", { status: 404 });
    });

    renderWithProviders(<AuthProbe />, { withAuth: true });

    expect(await screen.findByTestId("user-name")).toHaveTextContent("anonymous");
    expect(getAccessToken()).toBeNull();
    expect(getStoredRefreshToken()).toBeNull();
  });

  it("handles logout by revoking refresh token and clearing local state", async () => {
    const user = userEvent.setup();
    setTokens("jwt-1", "refresh-1");
    let logoutCalled = false;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === "/v1/auth/refresh") {
        return jsonResp({
          access_token: "jwt-2",
          token_type: "Bearer",
          expires_in: 900,
          refresh_token: "refresh-2",
        });
      }
      if (url.pathname === "/v1/auth/me") {
        return jsonResp(STEWARD_USER);
      }
      if (url.pathname === "/v1/auth/logout" && req.method === "POST") {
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
    expect(getAccessToken()).toBeNull();
    expect(getStoredRefreshToken()).toBeNull();
  });

  it("surfaces login API error and request_id on LoginPage", async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === "/v1/auth/login") {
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

    await user.type(screen.getByLabelText(/Email/i), "elrond@rivendell.elf");
    await user.type(screen.getByLabelText(/Password/i), "wrong-passphrase");
    await user.click(screen.getByRole("button", { name: /Sign In/i }));

    expect(await screen.findByText("Invalid credentials")).toBeInTheDocument();
    expect(screen.getByText(/request_id: req-xyz-99/)).toBeInTheDocument();
  });

  it("clears tokens when login succeeds but /v1/auth/me fails", async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === "/v1/auth/login") {
        return jsonResp({
          access_token: "jwt-1",
          token_type: "Bearer",
          expires_in: 900,
          refresh_token: "refresh-1",
        });
      }
      if (url.pathname === "/v1/auth/me") {
        return jsonResp({ code: "internal", message: "db error" }, 500);
      }
      return new Response("not found", { status: 404 });
    });

    renderWithProviders(<LoginPage />, { withAuth: true });

    await user.type(screen.getByLabelText(/Email/i), "elrond@rivendell.elf");
    await user.type(screen.getByLabelText(/Password/i), "mithril-steward-secret");
    await user.click(screen.getByRole("button", { name: /Sign In/i }));

    expect(
      await screen.findByText(/Authenticated, but failed to load identity profile/i),
    ).toBeInTheDocument();
    expect(getAccessToken()).toBeNull();
  });

  it("redirects unauthenticated user from RequireRole to /login", async () => {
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
