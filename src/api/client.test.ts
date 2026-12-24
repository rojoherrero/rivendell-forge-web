import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  authorizedFetch,
  checkServiceHealth,
  clearTokens,
  createAuthenticatedClient,
  extractApiError,
  getAccessToken,
  getApiOrigin,
  getAuthMiddleware,
  getStoredRefreshToken,
  identityClient,
  refreshSession,
  setOnSessionExpired,
  setTokens,
} from "./client";

describe("API client single-flight refresh middleware", () => {
  beforeEach(() => {
    clearTokens();
    setOnSessionExpired(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearTokens();
    setOnSessionExpired(null);
  });

  it("rotates refresh token once on concurrent 401s and retries with new access token", async () => {
    setTokens("expired-access", "refresh-1");

    let refreshCalls = 0;
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input: RequestInfo | URL) => {
        const req = input instanceof Request ? input : new Request(input);
        const url = new URL(req.url, "http://localhost:8080");

        if (url.pathname === "/v1/auth/refresh") {
          refreshCalls += 1;
          return new Response(
            JSON.stringify({
              access_token: "fresh-access",
              token_type: "Bearer",
              expires_in: 900,
              refresh_token: "refresh-2",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }

        if (url.pathname === "/v1/identities") {
          const auth = req.headers.get("Authorization");
          if (auth === "Bearer fresh-access") {
            return new Response(JSON.stringify({ items: [], total: 0 }), {
              status: 200,
              headers: { "Content-Type": "application/json" },
            });
          }
          return new Response(
            JSON.stringify({ code: "unauthorized", message: "token expired" }),
            { status: 401, headers: { "Content-Type": "application/json" } },
          );
        }

        return new Response("not found", { status: 404 });
      });

    const [res1, res2] = await Promise.all([
      identityClient.GET("/v1/identities"),
      identityClient.GET("/v1/identities"),
    ]);

    expect(refreshCalls).toBe(1);
    expect(res1.data).toEqual({ items: [], total: 0 });
    expect(res2.data).toEqual({ items: [], total: 0 });
    expect(getAccessToken()).toBe("fresh-access");
    expect(getStoredRefreshToken()).toBe("refresh-2");
    expect(fetchSpy).toHaveBeenCalled();
  });

  it("clears tokens and triggers sessionExpired handler when refresh returns non-OK", async () => {
    setTokens("expired-access", "revoked-refresh");
    const onExpired = vi.fn();
    setOnSessionExpired(onExpired);

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ code: "unauthorized" }), { status: 401 }),
    );

    const ok = await refreshSession();

    expect(ok).toBe(false);
    expect(getAccessToken()).toBeNull();
    expect(getStoredRefreshToken()).toBeNull();
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it("returns false cleanly when refresh has no stored token or encounters a network error", async () => {
    expect(await refreshSession()).toBe(false);

    setTokens("access", "refresh-1");
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network down"));

    expect(await refreshSession()).toBe(false);
  });

  it("does not retry infinitely if retry request still returns 401", async () => {
    setTokens("expired-access", "refresh-1");
    let smithsCalls = 0;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === "/v1/auth/refresh") {
        return new Response(
          JSON.stringify({
            access_token: "still-bad",
            token_type: "Bearer",
            expires_in: 900,
            refresh_token: "refresh-2",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      smithsCalls += 1;
      return new Response(JSON.stringify({ code: "unauthorized", message: "denied" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    });

    const res = await identityClient.GET("/v1/identities");
    expect(res.response.status).toBe(401);
    expect(smithsCalls).toBe(2);
  });

  it("supports authorizedFetch single-flight 401 rotation for WASM remotes and exposes Shell SDK client helpers", async () => {
    setTokens("stale-wasm-token", "wasm-refresh-1");
    expect(getApiOrigin()).toMatch(/^http/);
    expect(getAuthMiddleware()).toBeDefined();
    expect(createAuthenticatedClient()).toBeDefined();

    let refreshCount = 0;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");

      if (url.pathname === "/v1/auth/refresh") {
        refreshCount += 1;
        return new Response(
          JSON.stringify({
            access_token: "fresh-wasm-token",
            token_type: "Bearer",
            expires_in: 900,
            refresh_token: "wasm-refresh-2",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      if (url.pathname === "/v1/commissions") {
        if (req.headers.get("Authorization") === "Bearer fresh-wasm-token") {
          return new Response(JSON.stringify({ ok: true, body: await req.text() }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        return new Response(JSON.stringify({ code: "unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      return new Response("not found", { status: 404 });
    });

    const [r1, r2] = await Promise.all([
      authorizedFetch(`${getApiOrigin()}/v1/commissions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Anduril" }),
      }),
      authorizedFetch(`${getApiOrigin()}/v1/commissions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Sting" }),
      }),
    ]);

    expect(refreshCount).toBe(1);
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(await r1.json()).toEqual({
      ok: true,
      body: JSON.stringify({ title: "Anduril" }),
    });
  });
});

describe("extractApiError and checkServiceHealth", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("extracts structured error fields and falls back gracefully on invalid payloads", () => {
    expect(
      extractApiError({
        code: "conflict",
        message: "already exists",
        request_id: "req-123",
      }),
    ).toEqual({
      code: "conflict",
      message: "already exists",
      requestId: "req-123",
    });

    expect(extractApiError({ code: 42 }, "Custom fallback")).toEqual({
      code: "error",
      message: "Custom fallback",
      requestId: undefined,
    });

    expect(extractApiError(null)).toEqual({
      code: "error",
      message: "Unexpected error communicating with the Forge",
    });
    expect(extractApiError("boom", "Fallback string")).toEqual({
      code: "error",
      message: "Fallback string",
    });
  });

  it("checks service health for ok, non-ok, and network errors", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("ok", { status: 200 }))
      .mockResolvedValueOnce(new Response("down", { status: 503 }))
      .mockRejectedValueOnce(new Error("ECONNREFUSED"));

    expect(await checkServiceHealth("/health/identity")).toBe(true);
    expect(await checkServiceHealth("/health/smiths")).toBe(false);
    expect(await checkServiceHealth("/health/materials")).toBe(false);
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  });
});
