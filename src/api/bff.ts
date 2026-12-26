import {
  CSRF_HEADER,
  CSRF_VALUE,
  extractApiError,
  getApiOrigin,
  type Identity,
} from "./client";

export interface AggregatedHealth {
  status: "ok" | "degraded";
  services: {
    identity: boolean;
    smiths: boolean;
    materials: boolean;
    commissions: boolean;
  };
}

const DEGRADED_HEALTH: AggregatedHealth = {
  status: "degraded",
  services: {
    identity: false,
    smiths: false,
    materials: false,
    commissions: false,
  },
};

export async function bffLogin(
  email: string,
  password: string,
): Promise<Identity> {
  const res = await globalThis.fetch(`${getApiOrigin()}/bff/auth/login`, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      [CSRF_HEADER]: CSRF_VALUE,
    },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    let payload: unknown = null;
    try {
      payload = await res.json();
    } catch {
      payload = null;
    }
    const info = extractApiError(payload, "Invalid email or password");
    const err = new Error(info.message) as Error & { requestId?: string };
    err.requestId = info.requestId;
    throw err;
  }

  const data = (await res.json()) as { user?: Identity };
  if (!data?.user) {
    throw new Error("Authenticated, but failed to load identity profile");
  }
  return data.user;
}

export async function bffSession(): Promise<Identity | null> {
  try {
    const res = await globalThis.fetch(`${getApiOrigin()}/bff/auth/session`, {
      method: "GET",
      credentials: "same-origin",
    });
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as { user?: Identity };
    return data?.user ?? null;
  } catch {
    return null;
  }
}

export async function bffLogout(): Promise<void> {
  await globalThis.fetch(`${getApiOrigin()}/bff/auth/logout`, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      [CSRF_HEADER]: CSRF_VALUE,
    },
  });
}

export async function fetchAggregatedHealth(): Promise<AggregatedHealth> {
  try {
    const res = await globalThis.fetch(`${getApiOrigin()}/bff/health`, {
      method: "GET",
      credentials: "same-origin",
    });
    if (!res.ok) {
      return DEGRADED_HEALTH;
    }
    return (await res.json()) as AggregatedHealth;
  } catch {
    return DEGRADED_HEALTH;
  }
}
