import createClient, { type Middleware } from "openapi-fetch";
import type {
  components as IdentityComponents,
  paths as IdentityPaths,
} from "./gen/identity";
import type {
  components as SmithsComponents,
  paths as SmithsPaths,
} from "./gen/smiths";
import type {
  components as MaterialsComponents,
  paths as MaterialsPaths,
} from "./gen/materials";

export type Role = IdentityComponents["schemas"]["Role"];
export type IdentityStatus = IdentityComponents["schemas"]["IdentityStatus"];
export type Identity = IdentityComponents["schemas"]["Identity"];
export type IdentityListResponse =
  IdentityComponents["schemas"]["IdentityListResponse"];
export type TokenPairResponse =
  IdentityComponents["schemas"]["TokenPairResponse"];

export type Smith = SmithsComponents["schemas"]["Smith"];
export type SmithListResponse =
  SmithsComponents["schemas"]["SmithListResponse"];
export type Rank = SmithsComponents["schemas"]["Rank"];
export type Availability = SmithsComponents["schemas"]["Availability"];
export type Specialty = SmithsComponents["schemas"]["Specialty"];

export type Material = MaterialsComponents["schemas"]["Material"];
export type MaterialListResponse =
  MaterialsComponents["schemas"]["MaterialListResponse"];
export type MaterialCategory = MaterialsComponents["schemas"]["MaterialCategory"];
export type MaterialUnit = MaterialsComponents["schemas"]["MaterialUnit"];
export type MaterialRarity = MaterialsComponents["schemas"]["MaterialRarity"];
export type MovementType = MaterialsComponents["schemas"]["MovementType"];
export type StockMovement = MaterialsComponents["schemas"]["StockMovement"];
export type Reservation = MaterialsComponents["schemas"]["Reservation"];
export type ReservationStatus =
  MaterialsComponents["schemas"]["ReservationStatus"];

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

export const identityClient = createClient<IdentityPaths>({
  baseUrl: API_ORIGIN,
  fetch: (req) => globalThis.fetch(req),
});
export const smithsClient = createClient<SmithsPaths>({
  baseUrl: API_ORIGIN,
  fetch: (req) => globalThis.fetch(req),
});
export const materialsClient = createClient<MaterialsPaths>({
  baseUrl: API_ORIGIN,
  fetch: (req) => globalThis.fetch(req),
});

const authMiddleware = createAuthMiddleware();
identityClient.use(authMiddleware);
smithsClient.use(authMiddleware);
materialsClient.use(authMiddleware);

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
  path: "/health/identity" | "/health/smiths" | "/health/materials",
): Promise<boolean> {
  try {
    const res = await fetch(`${API_ORIGIN}${path}`, { method: "GET" });
    return res.ok;
  } catch {
    return false;
  }
}
