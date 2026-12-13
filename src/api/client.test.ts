import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearTokens,
  getAccessToken,
  getStoredRefreshToken,
  setTokens,
  smithsClient,
} from "./client";

describe("API client single-flight refresh middleware", () => {
  beforeEach(() => {
    clearTokens();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearTokens();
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

        if (url.pathname === "/v1/smiths") {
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
      smithsClient.GET("/v1/smiths"),
      smithsClient.GET("/v1/smiths"),
    ]);

    expect(refreshCalls).toBe(1);
    expect(res1.data).toEqual({ items: [], total: 0 });
    expect(res2.data).toEqual({ items: [], total: 0 });
    expect(getAccessToken()).toBe("fresh-access");
    expect(getStoredRefreshToken()).toBe("refresh-2");
    expect(fetchSpy).toHaveBeenCalled();
  });
});
