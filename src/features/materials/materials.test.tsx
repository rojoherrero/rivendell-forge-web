import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { clearTokens, setTokens, type Identity } from "../../api/client";
import { MaterialsPage } from "../../pages/MaterialsPage";
import { CreateMaterialModal } from "./CreateMaterialModal";
import { MaterialDetailDrawer } from "./MaterialDetailDrawer";
import { ReservationsTable } from "./ReservationsTable";
import {
  jsonResp,
  LOW_STOCK_MATERIAL,
  PATRON_USER,
  renderWithProviders,
  SAMPLE_MATERIAL,
  SAMPLE_MOVEMENT,
  SAMPLE_RESERVATION,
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

describe("Materials feature components", () => {
  beforeEach(() => {
    clearTokens();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearTokens();
  });

  it("registers a new material and surfaces API errors in CreateMaterialModal", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    let attempt = 0;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === "/v1/materials" && req.method === "POST") {
        attempt += 1;
        if (attempt === 1) {
          return jsonResp(
            { code: "conflict", message: "material code already exists" },
            409,
          );
        }
        return jsonResp(SAMPLE_MATERIAL, 201);
      }
      return new Response("not found", { status: 404 });
    });

    renderWithProviders(<CreateMaterialModal onClose={onClose} />);

    await user.type(screen.getByLabelText(/Code/i), "galvorn_plate");
    await user.type(screen.getByLabelText(/Display Name/i), "Galvorn Plate");
    await user.selectOptions(screen.getByLabelText(/Category/i), "metal");
    await user.selectOptions(screen.getByLabelText(/Unit/i), "bar");
    await user.selectOptions(screen.getByLabelText(/Rarity/i), "legendary");
    await user.type(screen.getByLabelText(/Provenance/i), "Forged by Eol");

    await user.click(screen.getByRole("button", { name: /Create Material/i }));
    expect(
      await screen.findByText(/material code already exists/i),
    ).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /Create Material/i }));
    expect(await screen.findByText(/Material registered/i)).toBeInTheDocument();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("renders movement ledger entries and adjustment error in MaterialDetailDrawer", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const auth = authMock(STEWARD_USER);

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      const authRes = auth(url);
      if (authRes) return authRes;

      if (url.pathname === `/v1/materials/${SAMPLE_MATERIAL.id}/movements`) {
        return jsonResp({
          items: [
            SAMPLE_MOVEMENT,
            {
              ...SAMPLE_MOVEMENT,
              id: 102,
              movement_type: "reserve",
              delta_available: -2,
              delta_reserved: 2,
              reason: "Reserved for Anduril",
            },
          ],
          total: 2,
        });
      }
      if (url.pathname === `/v1/materials/${SAMPLE_MATERIAL.id}/adjustments`) {
        return jsonResp(
          { code: "validation_error", message: "insufficient available stock" },
          409,
        );
      }
      return new Response("not found", { status: 404 });
    });

    renderWithProviders(
      <MaterialDetailDrawer material={SAMPLE_MATERIAL} onClose={onClose} />,
      { withAuth: true },
    );

    expect(
      await screen.findByText("Caravan from Ered Luin"),
    ).toBeInTheDocument();
    expect(screen.getByText("+10 avail")).toBeInTheDocument();
    expect(screen.getByText("-2 avail")).toBeInTheDocument();
    expect(screen.getByText("+2 res")).toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText(/Movement type/i),
      "adjustment",
    );
    await user.clear(screen.getByLabelText(/Quantity delta/i));
    await user.type(screen.getByLabelText(/Quantity delta/i), "-50");
    await user.type(screen.getByLabelText(/Adjustment reason/i), "Audit loss");
    await user.click(screen.getByRole("button", { name: /Record Movement/i }));

    expect(
      await screen.findByText(/insufficient available stock/i),
    ).toBeInTheDocument();
  });

  it("hides staff forms and ledger for patron users in MaterialDetailDrawer", async () => {
    const auth = authMock(PATRON_USER);
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      return auth(url) ?? new Response("not found", { status: 404 });
    });

    renderWithProviders(
      <MaterialDetailDrawer material={SAMPLE_MATERIAL} onClose={vi.fn()} />,
      { withAuth: true },
    );

    expect(
      await screen.findByText(SAMPLE_MATERIAL.notes),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Restock \/ Stock Adjustment/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Stock Movement Ledger/i),
    ).not.toBeInTheDocument();
  });

  it("renders loading, empty, and populated states in ReservationsTable", () => {
    const { rerender } = renderWithProviders(
      <ReservationsTable isLoading={true} reservations={[]} />,
    );
    expect(document.querySelector(".animate-pulse")).toBeInTheDocument();

    rerender(<ReservationsTable isLoading={false} reservations={[]} />);
    expect(
      screen.getByText(/No stock reservations recorded yet/i),
    ).toBeInTheDocument();

    rerender(
      <ReservationsTable
        isLoading={false}
        reservations={[SAMPLE_RESERVATION]}
      />,
    );
    expect(screen.getByText("comm-anduril-01")).toBeInTheDocument();
    expect(screen.getByText("1 item(s)")).toBeInTheDocument();
    expect(screen.getByText("Reforging shards of Narsil")).toBeInTheDocument();
  });

  it("filters materials by search/category/rarity, switches to reservations tab, and opens register modal", async () => {
    const user = userEvent.setup();
    const auth = authMock(STEWARD_USER);

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      const authRes = auth(url);
      if (authRes) return authRes;

      if (url.pathname === "/v1/materials") {
        return jsonResp({
          items: [SAMPLE_MATERIAL, LOW_STOCK_MATERIAL],
          total: 2,
        });
      }
      if (url.pathname === "/v1/materials/reservations") {
        return jsonResp({ items: [SAMPLE_RESERVATION], total: 1 });
      }
      return new Response("not found", { status: 404 });
    });

    renderWithProviders(<MaterialsPage />, { withAuth: true });

    expect(await screen.findByText("Mithril Ingot")).toBeInTheDocument();
    expect(screen.getByText("Noldorin Moonstone")).toBeInTheDocument();

    // Filter via search input
    await user.type(
      screen.getByPlaceholderText(/Search mithril/i),
      "nonexistent-ore",
    );
    expect(screen.getByText("No materials found")).toBeInTheDocument();

    await user.clear(screen.getByPlaceholderText(/Search mithril/i));
    expect(screen.getByText("Mithril Ingot")).toBeInTheDocument();

    // Toggle low-stock filter button & select filters
    await user.click(screen.getByRole("button", { name: /1 Low Stock/i }));
    await user.selectOptions(screen.getByLabelText(/Filter by category/i), "gem");
    await user.selectOptions(screen.getByLabelText(/Filter by rarity/i), "rare");

    // Open Register Material modal and close it
    await user.click(screen.getByRole("button", { name: /Register Material/i }));
    expect(
      screen.getByRole("dialog", { name: /Register new material/i }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Close modal/i }));

    // Switch to Reservations tab
    await user.click(screen.getByRole("button", { name: /Reservations/i }));
    expect(await screen.findByText("comm-anduril-01")).toBeInTheDocument();

    // Refresh while on reservations tab
    await user.click(screen.getByRole("button", { name: /Refresh/i }));
  });
});
