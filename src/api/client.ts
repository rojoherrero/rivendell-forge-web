import createClient, {
  type Client,
  type ClientOptions,
  type Middleware,
} from "openapi-fetch";
import type {
  components as IdentityComponents,
  paths as IdentityPaths,
} from "./gen/identity";

export type Role = IdentityComponents["schemas"]["Role"];
export type IdentityStatus = IdentityComponents["schemas"]["IdentityStatus"];
export type Identity = IdentityComponents["schemas"]["Identity"];
export type IdentityListResponse =
  IdentityComponents["schemas"]["IdentityListResponse"];
export type TokenPairResponse =
  IdentityComponents["schemas"]["TokenPairResponse"];

export interface ApiErrorInfo {
  code: string;
  message: string;
  requestId?: string;
}

const REFRESH_TOKEN_STORAGE_KEY = "rivendell.forge.refresh_token";
const UNAUTHENTICATED_PATHS = new Set([
  "/v1/auth/login",
  "/v1/auth/refresh",
  "/v1/auth/logout",
  "/.well-known/jwks.json",
]);

let accessTokenMemory: string | null = null;
let inflightRefresh: Promise<boolean> | null = null;
let sessionExpiredHandler: (() => void) | null = null;

export function setOnSessionExpired(handler: (() => void) | null) {
  sessionExpiredHandler = handler;
}

export function getAccessToken(): string | null {
  return accessTokenMemory;
}

export function getStoredRefreshToken(): string | null {
  try {
    return window.sessionStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setTokens(accessToken: string, refreshToken: string) {
  accessTokenMemory = accessToken;
  try {
    window.sessionStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, refreshToken);
  } catch {
    // Ignore storage errors in restricted contexts.
  }
}

export function clearTokens() {
  accessTokenMemory = null;
  try {
    window.sessionStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors in restricted contexts.
  }
}

function resolveOrigin(): string {
  if (
    typeof window !== "undefined" &&
    window.location?.origin &&
    window.location.origin !== "null"
  ) {
    return window.location.origin;
  }
  return "http://localhost:8080";
}

const API_ORIGIN = resolveOrigin();

export function getApiOrigin(): string {
  return API_ORIGIN;
}

/**
 * Single-flight refresh token rotation against `POST /v1/auth/refresh`.
 * Concurrent 401 responses share one in-flight rotation so the refresh token
 * family reuse detector in `identity` is never tripped by parallel requests.
 */
export async function refreshSession(): Promise<boolean> {
  if (inflightRefresh) {
    return inflightRefresh;
  }

  const refreshToken = getStoredRefreshToken();
  if (!refreshToken) {
    clearTokens();
    return false;
  }

  inflightRefresh = (async () => {
    try {
      const res = await fetch(`${API_ORIGIN}/v1/auth/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      if (!res.ok) {
        clearTokens();
        sessionExpiredHandler?.();
        return false;
      }

      const data = (await res.json()) as TokenPairResponse;
      setTokens(data.access_token, data.refresh_token);
      return true;
    } catch {
      return false;
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

const RETRIED_HEADER = "X-Forge-Auth-Retried";

function isUnauthenticatedUrl(url: string): boolean {
  try {
    return UNAUTHENTICATED_PATHS.has(new URL(url, API_ORIGIN).pathname);
  } catch {
    return false;
  }
}

/**
 * Framework-agnostic fetch wrapper for WebAssembly / imperative remotes.
 * Injects the Bearer access token and participates in the Host's single-flight
 * 401 refresh-token rotation lock.
 */
export async function authorizedFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const baseReq = new Request(input, init);
  const skipAuth = isUnauthenticatedUrl(baseReq.url);

  if (!skipAuth && accessTokenMemory && !baseReq.headers.has("Authorization")) {
    baseReq.headers.set("Authorization", `Bearer ${accessTokenMemory}`);
  }

  const retryTemplate = !skipAuth ? baseReq.clone() : null;
  const response = await globalThis.fetch(baseReq);

  if (
    response.status !== 401 ||
    skipAuth ||
    !retryTemplate ||
    baseReq.headers.get(RETRIED_HEADER) === "1"
  ) {
    return response;
  }

  const refreshed = await refreshSession();
  if (!refreshed || !accessTokenMemory) {
    return response;
  }

  retryTemplate.headers.set("Authorization", `Bearer ${accessTokenMemory}`);
  retryTemplate.headers.set(RETRIED_HEADER, "1");
  return globalThis.fetch(retryTemplate);
}

function createAuthMiddleware(): Middleware {
  return {
    async onRequest({ request, schemaPath }) {
      if (UNAUTHENTICATED_PATHS.has(schemaPath)) {
        return request;
      }
      if (accessTokenMemory) {
        request.headers.set("Authorization", `Bearer ${accessTokenMemory}`);
      }
      return request;
    },
    async onResponse({ request, response, schemaPath }) {
      if (
        response.status !== 401 ||
        UNAUTHENTICATED_PATHS.has(schemaPath) ||
        request.headers.get(RETRIED_HEADER) === "1"
      ) {
        return response;
      }

      const refreshed = await refreshSession();
      if (!refreshed || !accessTokenMemory) {
        return response;
      }

      const retryReq = request.clone();
      retryReq.headers.set("Authorization", `Bearer ${accessTokenMemory}`);
      retryReq.headers.set(RETRIED_HEADER, "1");
      return fetch(retryReq);
    },
  };
}

const authMiddleware = createAuthMiddleware();

export function getAuthMiddleware(): Middleware {
  return authMiddleware;
}

export function createAuthenticatedClient<Paths extends object>(
  options?: Omit<ClientOptions, "baseUrl">,
): Client<Paths> {
  const client = createClient<Paths>({
    baseUrl: API_ORIGIN,
    fetch: (req) => globalThis.fetch(req),
    ...options,
  });
  client.use(authMiddleware);
  return client;
}

export const identityClient = createAuthenticatedClient<IdentityPaths>();

export function extractApiError(
  error: unknown,
  fallback = "Unexpected error communicating with the Forge",
): ApiErrorInfo {
  if (error && typeof error === "object") {
    const rec = error as Record<string, unknown>;
    const code = typeof rec.code === "string" ? rec.code : "error";
    const message = typeof rec.message === "string" ? rec.message : fallback;
    const requestId =
      typeof rec.request_id === "string" ? rec.request_id : undefined;
    return { code, message, requestId };
  }
  return { code: "error", message: fallback };
}

export async function checkServiceHealth(
  path:
    | "/health/identity"
    | "/health/smiths"
    | "/health/materials"
    | "/health/commissions",
): Promise<boolean> {
  try {
    const res = await fetch(`${API_ORIGIN}${path}`, { method: "GET" });
    return res.ok;
  } catch {
    return false;
  }
}
