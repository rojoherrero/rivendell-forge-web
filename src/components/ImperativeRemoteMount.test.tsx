import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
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
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("mounts a WASM-style imperative remote, bridges auth/fetch/toast/navigate/query, and cleans up on unmount", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const req = input instanceof Request ? input : new Request(input, init);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === "/bff/auth/session") {
        return jsonResp({ user: STEWARD_USER });
      }
      if (url.pathname === "/v1/commissions") {
        return jsonResp({
          csrfHeader: req.headers.get("X-Forge-CSRF"),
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
        container.innerHTML = `<div data-testid="wasm-panel">Go WASM Commissions</div>`;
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
      "Go WASM Commissions",
    );

    await waitFor(() => {
      expect(bridgeRef.current?.getAuth().user?.display_name).toBe("Elrond");
    });
    const bridge = bridgeRef.current!;
    expect(authUpdates).toContain("Elrond");
    expect(bridge.getApiOrigin()).toMatch(/^http/);

    // Verify authorizedFetch attaches X-Forge-CSRF on mutations (BFF cookie mode)
    const res = await bridge.authorizedFetch(
      `${bridge.getApiOrigin()}/v1/commissions`,
      { method: "POST" },
    );
    expect(res.ok).toBe(true);
    expect(await res.json()).toEqual({
      csrfHeader: "1",
      items: [],
    });

    act(() => {
      bridge.pushToast("success", "Commission forged", "Via WASM bridge");
    });
    expect(await screen.findByText("Commission forged")).toBeInTheDocument();

    await bridge.invalidateQueries(["commissions"]);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["commissions"] });

    act(() => {
      bridge.navigate("/smiths");
    });
    expect(await screen.findByText("Navigated to Smiths")).toBeInTheDocument();
    expect(unmountSpy).toHaveBeenCalledTimes(1);

    unmount();
  });

  it("forwards async WASM load errors to RemoteErrorBoundary", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("unauth", { status: 401 }),
    );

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
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("unauth", { status: 401 }),
    );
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
