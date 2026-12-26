import createClient, {
  type Client,
  type ClientOptions,
  type Middleware,
} from "openapi-fetch";
import type { components as IdentityComponents } from "./gen/identity";

export type Role = IdentityComponents["schemas"]["Role"];
export type IdentityStatus = IdentityComponents["schemas"]["IdentityStatus"];
export type Identity = IdentityComponents["schemas"]["Identity"];

export interface ApiErrorInfo {
  code: string;
  message: string;
  requestId?: string;
}

export const CSRF_HEADER = "X-Forge-CSRF";
export const CSRF_VALUE = "1";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const AUTH_SESSION_PATHS = new Set([
  "/bff/auth/login",
  "/bff/auth/logout",
  "/bff/auth/session",
  "/v1/auth/login",
  "/v1/auth/refresh",
  "/v1/auth/logout",
]);

let sessionExpiredHandler: (() => void) | null = null;

export function setOnSessionExpired(handler: (() => void) | null) {
  sessionExpiredHandler = handler;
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

function isAuthSessionUrl(url: string): boolean {
  try {
    return AUTH_SESSION_PATHS.has(new URL(url, API_ORIGIN).pathname);
  } catch {
    return false;
  }
}

function applyCsrfHeader(req: Request) {
  if (
    MUTATING_METHODS.has(req.method.toUpperCase()) &&
    !req.headers.has(CSRF_HEADER)
  ) {
    req.headers.set(CSRF_HEADER, CSRF_VALUE);
  }
}

/**
 * Framework-agnostic fetch wrapper for WebAssembly / imperative remotes.
 * Relies on the BFF's HttpOnly `forge_session` cookie (zero tokens in JS/WASM),
 * attaches the stateless `X-Forge-CSRF: 1` header on mutations, and notifies
 * `AuthContext` if the edge gateway reports a 401 session expiry.
 */
export async function authorizedFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const req = new Request(input, { credentials: "same-origin", ...init });
  applyCsrfHeader(req);

  const response = await globalThis.fetch(req);
  if (response.status === 401 && !isAuthSessionUrl(req.url)) {
    sessionExpiredHandler?.();
  }
  return response;
}

function createAuthMiddleware(): Middleware {
  return {
    async onRequest({ request }) {
      applyCsrfHeader(request);
      return request;
    },
    async onResponse({ response, schemaPath }) {
      if (response.status === 401 && !AUTH_SESSION_PATHS.has(schemaPath)) {
        sessionExpiredHandler?.();
      }
      return response;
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
    credentials: "same-origin",
    fetch: (req) => globalThis.fetch(req),
    ...options,
  });
  client.use(authMiddleware);
  return client;
}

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
