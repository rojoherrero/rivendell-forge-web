import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { clearTokens, setTokens, type Identity } from "../../api/client";
import { SmithsPage } from "../../pages/SmithsPage";
import { SmithDetailDrawer } from "./SmithDetailDrawer";
import {
  jsonResp,
  PATRON_USER,
  renderWithProviders,
  SAMPLE_SMITH,
  STEWARD_USER,
} from "../../test/testUtils";

function authMock(identity: Identity) {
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

describe("Smiths feature components", () => {
  beforeEach(() => {
    clearTokens();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearTokens();
  });

  it("allows steward to update availability and enrich smith profile in SmithDetailDrawer", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const auth = authMock(STEWARD_USER);

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      const authRes = auth(url);
      if (authRes) return authRes;

      if (
        url.pathname === `/v1/smiths/${SAMPLE_SMITH.identity_id}/availability` &&
        req.method === "PUT"
      ) {
        return jsonResp({ ...SAMPLE_SMITH, availability: "forging" });
      }
      if (
        url.pathname === `/v1/smiths/${SAMPLE_SMITH.identity_id}` &&
        req.method === "PATCH"
      ) {
        return jsonResp({ ...SAMPLE_SMITH, rank: "master" });
      }
      return new Response("not found", { status: 404 });
    });

    renderWithProviders(
      <SmithDetailDrawer smith={SAMPLE_SMITH} onClose={onClose} />,
      { withAuth: true },
    );

    expect(
      await screen.findByLabelText(/Display Name/i),
    ).toBeInTheDocument();

    // Update availability
    await user.click(screen.getByRole("button", { name: /^forging$/i }));
    expect(
      await screen.findByText(/Availability updated/i),
    ).toBeInTheDocument();

    // Toggle specialty & save profile
    await user.click(screen.getByRole("button", { name: /^Blades$/i }));
    await user.selectOptions(screen.getByLabelText(/Forge Rank/i), "master");
    await user.clear(screen.getByLabelText(/Artisan Lore & Bio/i));
    await user.type(
      screen.getByLabelText(/Artisan Lore & Bio/i),
      "Master of Eregion rings.",
    );
    await user.click(screen.getByRole("button", { name: /Save Profile/i }));

    expect(
      await screen.findByText(/Smith profile updated/i),
    ).toBeInTheDocument();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows read-only view for patrons and deactivated notice for inactive smiths", async () => {
    const auth = authMock(PATRON_USER);
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      return auth(url) ?? new Response("not found", { status: 404 });
    });

    const inactiveSmith = {
      ...SAMPLE_SMITH,
      active: false,
      specialties: [],
      bio: "",
    };

    renderWithProviders(
      <SmithDetailDrawer smith={inactiveSmith} onClose={vi.fn()} />,
      { withAuth: true },
    );

    expect(
      await screen.findByText(/This smith is deactivated and read-only/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/No specialties recorded yet/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/No artisan notes yet/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Save Profile/i }),
    ).not.toBeInTheDocument();
  });

  it("filters smiths by search, dropdowns, specialty chips, and opens detail drawer", async () => {
    const user = userEvent.setup();
    const auth = authMock(STEWARD_USER);

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      const authRes = auth(url);
      if (authRes) return authRes;

      if (url.pathname === "/v1/smiths") {
        return jsonResp({
          items: [
            SAMPLE_SMITH,
            {
              ...SAMPLE_SMITH,
              identity_id: "99999999-9999-9999-9999-999999999999",
              display_name: "Telchar",
              email: "",
              bio: "",
              specialties: [],
              active: false,
            },
          ],
          total: 2,
        });
      }
      return new Response("not found", { status: 404 });
    });

    renderWithProviders(<SmithsPage />, { withAuth: true });

    expect(await screen.findByText("Celebrimbor")).toBeInTheDocument();
    expect(screen.getByText("Telchar")).toBeInTheDocument();
    expect(screen.getByText(/Awaiting profile enrichment/i)).toBeInTheDocument();

    // Search filters client-side
    await user.type(
      screen.getByPlaceholderText(/Search smith name/i),
      "no-such-smith",
    );
    expect(
      screen.getByText(/No smiths match the current filters/i),
    ).toBeInTheDocument();
    await user.clear(screen.getByPlaceholderText(/Search smith name/i));

    // Exercise filter controls
    await user.selectOptions(screen.getByLabelText(/Filter by status/i), "all");
    await user.selectOptions(
      screen.getByLabelText(/Filter by rank/i),
      "journeyman",
    );
    await user.selectOptions(
      screen.getByLabelText(/Filter by availability/i),
      "available",
    );
    await user.click(screen.getByRole("button", { name: /^Mithril Work$/i }));
    await user.click(screen.getByRole("button", { name: /^All$/i }));

    // Open smith drawer and close it
    await user.click(screen.getByRole("button", { name: /Celebrimbor/i }));
    expect(
      await screen.findByRole("dialog", {
        name: /Smith details for Celebrimbor/i,
      }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Close drawer/i }));
  });
});
