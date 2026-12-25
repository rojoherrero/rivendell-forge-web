import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { clearTokens, setTokens } from "../api/client";
import { AuthProvider } from "../auth/AuthContext";
import { ToastProvider } from "./ToastContext";
import { ImperativeRemoteMount } from "./ImperativeRemoteMount";
import { ImperativeRemoteRoute } from "./ImperativeRemoteRoute";
import { RemoteErrorBoundary } from "./RemoteErrorBoundary";
import {
  createTestQueryClient,
  jsonResp,
  STEWARD_USER,
} from "../test/testUtils";
import type { ForgeImperativeRemote, ForgeShellBridge } from "../shell/bridge";

describe("ImperativeRemoteMount (WASM / framework-agnostic contract)", () => {
  beforeEach(() => {
    clearTokens();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearTokens();
  });

  it("mounts a WASM-style imperative remote, bridges auth/fetch/toast/navigate/query, and cleans up on unmount", async () => {
    setTokens("wasm-jwt", "wasm-refresh");
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === "/v1/auth/refresh") {
        return jsonResp({
          access_token: "wasm-jwt-2",
          token_type: "Bearer",
          expires_in: 900,
          refresh_token: "wasm-refresh-2",
        });
      }
      if (url.pathname === "/v1/auth/me") {
        return jsonResp(STEWARD_USER);
      }
      if (url.pathname === "/v1/commissions") {
        return jsonResp({
          authHeader: req.headers.get("Authorization"),
          items: [],
        });
      }
      return new Response("not found", { status: 404 });
    });

    const unmountSpy = vi.fn();
    const bridgeRef: { current: ForgeShellBridge | null } = { current: null };
    const authUpdates: Array<string | null> = [];

    const fakeWasmRemote: ForgeImperativeRemote = {
      mount(container, bridge) {
        bridgeRef.current = bridge;
        const unsubscribe = bridge.subscribeAuth((snap) => {
          authUpdates.push(snap.user?.display_name ?? null);
        });
        container.innerHTML = `<div data-testid="wasm-panel">Rust WASM Commissions</div>`;
        return () => {
          unsubscribe();
          container.innerHTML = "";
          unmountSpy();
        };
      },
    };

    const queryClient = createTestQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { unmount } = render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <MemoryRouter initialEntries={["/commissions"]}>
            <AuthProvider>
              <Routes>
                <Route
                  path="/commissions"
                  element={
                    <RemoteErrorBoundary remoteName="Commissions (WASM)">
                      <ImperativeRemoteMount
                        remoteName="Commissions (WASM)"
                        load={async () => fakeWasmRemote}
                      />
                    </RemoteErrorBoundary>
                  }
                />
                <Route path="/smiths" element={<div>Navigated to Smiths</div>} />
              </Routes>
            </AuthProvider>
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>,
    );

    expect(await screen.findByTestId("wasm-panel")).toHaveTextContent(
      "Rust WASM Commissions",
    );

    await waitFor(() => {
      expect(bridgeRef.current?.getAuth().user?.display_name).toBe("Elrond");
    });
    const bridge = bridgeRef.current!;
    expect(authUpdates).toContain("Elrond");
    expect(bridge.getApiOrigin()).toMatch(/^http/);

    // Verify authorizedFetch sends Bearer token through Host single-flight layer
    const res = await bridge.authorizedFetch(
      `${bridge.getApiOrigin()}/v1/commissions`,
    );
    expect(res.ok).toBe(true);
    expect(await res.json()).toEqual({
      authHeader: "Bearer wasm-jwt-2",
      items: [],
    });

    // Verify toast & TanStack Query cache invalidation
    act(() => {
      bridge.pushToast("success", "Commission forged", "Via WASM bridge");
    });
    expect(await screen.findByText("Commission forged")).toBeInTheDocument();

    await bridge.invalidateQueries(["commissions"]);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["commissions"] });

    // Verify Host router navigation from inside WASM remote
    act(() => {
      bridge.navigate("/smiths");
    });
    expect(await screen.findByText("Navigated to Smiths")).toBeInTheDocument();
    expect(unmountSpy).toHaveBeenCalledTimes(1);

    unmount();
  });

  it("forwards async WASM load errors to RemoteErrorBoundary", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    const queryClient = createTestQueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <MemoryRouter initialEntries={["/commissions"]}>
            <AuthProvider>
              <RemoteErrorBoundary remoteName="Commissions (WASM)">
                <ImperativeRemoteMount
                  remoteName="Commissions (WASM)"
                  load={async () => {
                    throw new Error("wasm instantiateStreaming failed");
                  }}
                />
              </RemoteErrorBoundary>
            </AuthProvider>
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>,
    );

    expect(
      await screen.findByText(/Commissions \(WASM\) is temporarily unavailable/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/wasm instantiateStreaming failed/i),
    ).toBeInTheDocument();
  });

  it("retries loading an imperative remote with incremented attempt on recovery", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const user = userEvent.setup();
    const attempts: number[] = [];

    const load = async (attempt: number): Promise<ForgeImperativeRemote> => {
      attempts.push(attempt);
      if (attempt === 0) {
        throw new Error("mf-commerce temporarily down");
      }
      return {
        mount(container) {
          container.innerHTML = `<div data-testid="recovered">Recovered Go WASM</div>`;
          return () => {
            container.innerHTML = "";
          };
        },
      };
    };

    const queryClient = createTestQueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <MemoryRouter initialEntries={["/commissions"]}>
            <AuthProvider>
              <ImperativeRemoteRoute remoteName="Commissions" load={load} />
            </AuthProvider>
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>,
    );

    expect(
      await screen.findByText(/Commissions is temporarily unavailable/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Retry Module/i }));

    expect(await screen.findByTestId("recovered")).toHaveTextContent(
      "Recovered Go WASM",
    );
    expect(attempts).toEqual([0, 1]);
  });
});
