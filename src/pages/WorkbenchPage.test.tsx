import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { clearTokens, setTokens, type Identity } from "../api/client";
import { WorkbenchPage } from "./WorkbenchPage";
import {
  jsonResp,
  PATRON_USER,
  renderWithProviders,
  SAMPLE_SMITH,
  SMITH_USER,
  STEWARD_USER,
} from "../test/testUtils";

function mockAuthenticatedUser(identity: Identity) {
  setTokens("jwt-1", "refresh-1");
  return (url: URL) => {
    if (url.pathname === "/v1/auth/refresh") {
      return jsonResp({
        access_token: "jwt-2",
        token_type: "Bearer",
        expires_in: 900,
        refresh_token: "refresh-2",
      });
    }
    if (url.pathname === "/v1/auth/me") {
      return jsonResp(identity);
    }
    return null;
  };
}

describe("WorkbenchPage", () => {
  beforeEach(() => {
    clearTokens();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearTokens();
  });

  it("renders smith workbench and updates availability on button click", async () => {
    const user = userEvent.setup();
    const authHandler = mockAuthenticatedUser(SMITH_USER);
    let capturedAvailability = "";

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      const authRes = authHandler(url);
      if (authRes) return authRes;

      if (url.pathname === "/v1/smiths/me" && req.method === "GET") {
        return jsonResp(SAMPLE_SMITH);
      }
      if (
        url.pathname === `/v1/smiths/${SMITH_USER.id}/availability` &&
        req.method === "PUT"
      ) {
        const body = (await req.json()) as { availability: string };
        capturedAvailability = body.availability;
        return jsonResp({ ...SAMPLE_SMITH, availability: body.availability });
      }
      return new Response("not found", { status: 404 });
    });

    renderWithProviders(<WorkbenchPage />, { withAuth: true });

    expect(
      await screen.findByRole("heading", { name: "My Workbench" }),
    ).toBeInTheDocument();
    expect(await screen.findByText("Artisan of Eregion")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^forging$/i }));

    expect(
      await screen.findByText(/Workbench status updated/i),
    ).toBeInTheDocument();
    expect(capturedAvailability).toBe("forging");
  });

  it("surfaces error toast when availability update fails and alert when /v1/smiths/me fails", async () => {
    const user = userEvent.setup();
    const authHandler = mockAuthenticatedUser(SMITH_USER);

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      const authRes = authHandler(url);
      if (authRes) return authRes;

      if (url.pathname === "/v1/smiths/me") {
        return jsonResp({ ...SAMPLE_SMITH, specialties: [], bio: "" });
      }
      if (url.pathname === `/v1/smiths/${SMITH_USER.id}/availability`) {
        return jsonResp(
          { code: "conflict", message: "Smith is deactivated" },
          409,
        );
      }
      return new Response("not found", { status: 404 });
    });

    renderWithProviders(<WorkbenchPage />, { withAuth: true });

    expect(
      await screen.findByText(/Ask a Steward or Master Smith/i),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^resting$/i }));

    expect(
      await screen.findByText(/Could not update availability/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Smith is deactivated/i)).toBeInTheDocument();
  });

  it("displays steward and patron oversight guidance for non-worker roles", async () => {
    const stewardAuth = mockAuthenticatedUser(STEWARD_USER);
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      return stewardAuth(url) ?? new Response("not found", { status: 404 });
    });

    const { unmount } = renderWithProviders(<WorkbenchPage />, { withAuth: true });
    expect(
      await screen.findByText("Steward Oversight Account"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Open Steward Console/i }),
    ).toBeInTheDocument();
    unmount();

    const patronAuth = mockAuthenticatedUser(PATRON_USER);
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      return patronAuth(url) ?? new Response("not found", { status: 404 });
    });

    renderWithProviders(<WorkbenchPage />, { withAuth: true });
    expect(await screen.findByText("Patron Account")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Open Steward Console/i }),
    ).not.toBeInTheDocument();
  });
});
