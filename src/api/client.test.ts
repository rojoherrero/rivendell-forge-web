import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  authorizedFetch,
  bffLogin,
  bffLogout,
  bffSession,
  createAuthenticatedClient,
  extractApiError,
  fetchAggregatedHealth,
  getApiOrigin,
  getAuthMiddleware,
  identityClient,
  setOnSessionExpired,
} from "./client";
import { jsonResp, STEWARD_USER } from "../test/testUtils";

describe("BFF cookie API client & CSRF middleware", () => {
  beforeEach(() => {
    setOnSessionExpired(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    setOnSessionExpired(null);
  });

  it("attaches X-Forge-CSRF header on mutating openapi-fetch and authorizedFetch requests", async () => {
    expect(getApiOrigin()).toMatch(/^http/);
    expect(getAuthMiddleware()).toBeDefined();
    expect(createAuthenticatedClient()).toBeDefined();

    const seenHeaders: Array<{ method: string; csrf: string | null }> = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      seenHeaders.push({
        method: req.method,
        csrf: req.headers.get("X-Forge-CSRF"),
      });
      return jsonResp({ ok: true });
    });

    await identityClient.GET("/v1/identities");
    await authorizedFetch(`${getApiOrigin()}/v1/commissions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Anduril" }),
    });

    expect(seenHeaders).toEqual([
      { method: "GET", csrf: null },
      { method: "POST", csrf: "1" },
    ]);
  });

  it("triggers sessionExpired callback on 401 from protected endpoints", async () => {
    const onExpired = vi.fn();
    setOnSessionExpired(onExpired);

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResp({ code: "unauthorized", message: "expired" }, 401),
    );

    const res = await authorizedFetch(`${getApiOrigin()}/v1/commissions`);
    expect(res.status).toBe(401);
    expect(onExpired).toHaveBeenCalledTimes(1);

    await identityClient.GET("/v1/identities");
    expect(onExpired).toHaveBeenCalledTimes(2);
  });

  it("handles BFF login, session, logout, and error propagation", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const req = input instanceof Request ? input : new Request(input, init);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === "/bff/auth/login") {
        expect(req.headers.get("X-Forge-CSRF")).toBe("1");
        const body = (await req.json()) as { password: string };
        if (body.password === "good") {
          return jsonResp({ user: STEWARD_USER });
        }
        return jsonResp(
          { code: "unauthorized", message: "Bad creds", request_id: "req-1" },
          401,
        );
      }
      if (url.pathname === "/bff/auth/session") {
        return jsonResp({ user: STEWARD_USER });
      }
      if (url.pathname === "/bff/auth/logout") {
        expect(req.headers.get("X-Forge-CSRF")).toBe("1");
        return new Response(null, { status: 204 });
      }
      return new Response("not found", { status: 404 });
    });

    expect(await bffLogin("elrond@rivendell.elf", "good")).toEqual(STEWARD_USER);
    await expect(
      bffLogin("elrond@rivendell.elf", "bad"),
    ).rejects.toMatchObject({ message: "Bad creds", requestId: "req-1" });
    expect(await bffSession()).toEqual(STEWARD_USER);
    await bffLogout();
  });

  it("returns null on unauthenticated or failed bffSession", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("unauth", { status: 401 }))
      .mockRejectedValueOnce(new Error("offline"));

    expect(await bffSession()).toBeNull();
    expect(await bffSession()).toBeNull();
  });

  it("extracts structured error fields and fetches aggregated BFF health", async () => {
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
    expect(extractApiError(null)).toEqual({
      code: "error",
      message: "Unexpected error communicating with the Forge",
    });

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        jsonResp({
          status: "ok",
          services: {
            identity: true,
            smiths: true,
            materials: true,
            commissions: true,
          },
        }),
      )
      .mockResolvedValueOnce(new Response("err", { status: 502 }))
      .mockRejectedValueOnce(new Error("network"));

    expect((await fetchAggregatedHealth()).status).toBe("ok");
    expect((await fetchAggregatedHealth()).status).toBe("degraded");
    expect((await fetchAggregatedHealth()).services.identity).toBe(false);
  });
});
