import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "../auth/AuthContext";
import { ToastProvider } from "./ToastContext";
import { ImperativeRemoteMount } from "./ImperativeRemoteMount";
import {
  createTestQueryClient,
  jsonResp,
  STEWARD_USER,
} from "../test/testUtils";
import type { ForgeImperativeRemote } from "../shell/bridge";

function wrapWithShell(ui: React.ReactNode) {
  return (
    <QueryClientProvider client={createTestQueryClient()}>
      <ToastProvider>
        <MemoryRouter initialEntries={["/commissions"]}>
          <AuthProvider>{ui}</AuthProvider>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}

describe("ImperativeRemoteMount lifecycle and loading states", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows loading fallback until mounted, hides container before mount, and reloads when load prop changes", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("unauth", { status: 401 }),
    );

    let resolveLoad!: (remote: ForgeImperativeRemote) => void;
    const firstLoad = vi.fn(
      () =>
        new Promise<ForgeImperativeRemote>((resolve) => {
          resolveLoad = resolve;
        }),
    );
    const secondLoad = vi.fn(async (): Promise<ForgeImperativeRemote> => ({
      mount(container) {
        container.innerHTML = `<div data-testid="second-wasm">Second WASM</div>`;
        return () => {
          container.innerHTML = "";
        };
      },
    }));

    const { rerender, container } = render(
      wrapWithShell(
        <ImperativeRemoteMount remoteName="Commissions" load={firstLoad} />,
      ),
    );

    expect(
      screen.getByRole("status", { name: "Loading Commissions" }),
    ).toBeInTheDocument();
    const mountHost = container.querySelector('[data-forge-remote="Commissions"]');
    expect(mountHost).toHaveClass("hidden");

    await act(async () => {
      resolveLoad({
        mount(el) {
          el.innerHTML = `<div data-testid="first-wasm">First WASM</div>`;
          return () => {
            el.innerHTML = "";
          };
        },
      });
    });

    expect(await screen.findByTestId("first-wasm")).toBeInTheDocument();
    expect(
      screen.queryByRole("status", { name: "Loading Commissions" }),
    ).not.toBeInTheDocument();
    expect(mountHost).not.toHaveClass("hidden");

    rerender(
      wrapWithShell(
        <ImperativeRemoteMount remoteName="Commissions" load={secondLoad} />,
      ),
    );
    expect(await screen.findByTestId("second-wasm")).toBeInTheDocument();
    expect(secondLoad).toHaveBeenCalledTimes(1);
  });

  it("skips mount if unmounted before load resolves and cleans up if unmounted during async mount", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("unauth", { status: 401 }),
    );

    // Case 1: unmount while load() is still pending
    let resolvePendingLoad!: (remote: ForgeImperativeRemote) => void;
    const neverMounted = vi.fn(() => () => {});
    const { unmount: unmountBeforeLoad } = render(
      wrapWithShell(
        <ImperativeRemoteMount
          remoteName="Pending Load"
          load={
            () =>
              new Promise((resolve) => {
                resolvePendingLoad = resolve;
              })
          }
        />,
      ),
    );
    unmountBeforeLoad();
    await act(async () => {
      resolvePendingLoad({ mount: neverMounted });
    });
    expect(neverMounted).not.toHaveBeenCalled();

    // Case 2: unmount while async mount() is still resolving
    let resolveMount!: (cleanup: () => void) => void;
    const lateCleanup = vi.fn();
    const asyncRemote: ForgeImperativeRemote = {
      mount() {
        return new Promise((resolve) => {
          resolveMount = resolve;
        });
      },
    };

    const { unmount: unmountDuringMount } = render(
      wrapWithShell(
        <ImperativeRemoteMount
          remoteName="Async Mount"
          load={async () => asyncRemote}
        />,
      ),
    );

    await waitFor(() => {
      expect(resolveMount).toBeDefined();
    });
    unmountDuringMount();
    await act(async () => {
      resolveMount(lateCleanup);
    });
    expect(lateCleanup).toHaveBeenCalledTimes(1);
  });

  it("stops delivering auth updates after subscribeAuth unsubscribe", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const req = input instanceof Request ? input : new Request(input, init);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === "/bff/auth/session") {
        return jsonResp({ user: STEWARD_USER });
      }
      if (url.pathname === "/bff/auth/logout") {
        return new Response(null, { status: 204 });
      }
      return new Response("not found", { status: 404 });
    });

    const listener = vi.fn();
    let unsubscribeAuth: (() => void) | undefined;

    function LogoutTrigger() {
      const { logout } = useAuth();
      return (
        <button type="button" onClick={() => void logout()}>
          Trigger Logout
        </button>
      );
    }

    const syncRemote: ForgeImperativeRemote = {
      mount(_container, bridge) {
        unsubscribeAuth = bridge.subscribeAuth(listener);
        return () => {};
      },
    };

    render(
      wrapWithShell(
        <>
          <LogoutTrigger />
          <ImperativeRemoteMount
            remoteName="Commissions"
            load={async () => syncRemote}
          />
        </>,
      ),
    );

    await waitFor(() => {
      expect(listener).toHaveBeenCalled();
    });
    unsubscribeAuth?.();
    const callsBeforeLogout = listener.mock.calls.length;

    await user.click(screen.getByRole("button", { name: "Trigger Logout" }));
    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/bff/auth/logout"),
        expect.any(Object),
      );
    });
    expect(listener).toHaveBeenCalledTimes(callsBeforeLogout);
  });
});
