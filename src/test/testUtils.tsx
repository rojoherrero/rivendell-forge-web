import type { ReactNode } from "react";
import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../auth/AuthContext";
import { ToastProvider } from "../components/ToastContext";
import type { Identity } from "../api/client";

export const STEWARD_USER: Identity = {
  id: "11111111-1111-1111-1111-111111111111",
  email: "elrond@rivendell.elf",
  display_name: "Elrond",
  roles: ["steward"],
  status: "active",
  created_at: "2026-12-13T10:00:00Z",
  updated_at: "2026-12-13T10:00:00Z",
  deactivated_at: null,
};

export const SMITH_USER: Identity = {
  id: "22222222-2222-2222-2222-222222222222",
  email: "celebrimbor@rivendell.elf",
  display_name: "Celebrimbor",
  roles: ["smith"],
  status: "active",
  created_at: "2026-12-13T10:05:00Z",
  updated_at: "2026-12-13T10:05:00Z",
  deactivated_at: null,
};

export const PATRON_USER: Identity = {
  id: "55555555-5555-5555-5555-555555555555",
  email: "arwen@rivendell.elf",
  display_name: "Arwen",
  roles: ["patron"],
  status: "active",
  created_at: "2026-12-13T10:10:00Z",
  updated_at: "2026-12-13T10:10:00Z",
  deactivated_at: null,
};

export function jsonResp(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 0 },
      mutations: { retry: false },
    },
  });
}

export function renderWithProviders(
  ui: ReactNode,
  {
    initialEntries = ["/"],
    withAuth = false,
  }: { initialEntries?: string[]; withAuth?: boolean } = {},
) {
  const queryClient = createTestQueryClient();
  const content = withAuth ? <AuthProvider>{ui}</AuthProvider> : ui;
  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <MemoryRouter initialEntries={initialEntries}>{content}</MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>,
    ),
  };
}
