import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { clearTokens, setTokens } from "../../api/client";
import { IdentitiesPage } from "../../pages/IdentitiesPage";
import { CreateIdentityModal } from "./CreateIdentityModal";
import { DeactivateIdentityModal } from "./DeactivateIdentityModal";
import { EditRolesModal } from "./EditRolesModal";
import { IdentityTable } from "./IdentityTable";
import {
  jsonResp,
  PATRON_USER,
  renderWithProviders,
  SMITH_USER,
  STEWARD_USER,
} from "../../test/testUtils";

describe("Identities feature components", () => {
  beforeEach(() => {
    clearTokens();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearTokens();
  });

  it("validates empty roles and submits CreateIdentityModal", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onCreated = vi.fn();

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === "/v1/identities" && req.method === "POST") {
        return jsonResp(SMITH_USER, 201);
      }
      return new Response("not found", { status: 404 });
    });

    renderWithProviders(
      <CreateIdentityModal onClose={onClose} onCreated={onCreated} />,
    );

    await user.type(screen.getByLabelText(/Email/i), "celebrimbor@rivendell.elf");
    await user.type(screen.getByLabelText(/Display Name/i), "Celebrimbor");
    await user.type(
      screen.getByLabelText(/Temporary Password/i),
      "mithril-forging-secret",
    );

    // Uncheck default smith role to trigger client validation
    await user.click(screen.getByLabelText("smith"));
    await user.click(screen.getByRole("button", { name: /Create Identity/i }));
    expect(
      screen.getByText(/Select at least one RBAC role/i),
    ).toBeInTheDocument();

    // Re-check smith and submit
    await user.click(screen.getByLabelText("smith"));
    await user.click(screen.getByRole("button", { name: /Create Identity/i }));

    expect(onCreated).toHaveBeenCalledWith(SMITH_USER);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("validates empty roles, shows API error, and saves roles in EditRolesModal", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onUpdated = vi.fn();
    let attempt = 0;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      if (
        url.pathname === `/v1/identities/${STEWARD_USER.id}/roles` &&
        req.method === "PUT"
      ) {
        attempt += 1;
        if (attempt === 1) {
          return jsonResp(
            { code: "conflict", message: "last active steward protected" },
            409,
          );
        }
        return jsonResp({
          ...STEWARD_USER,
          roles: ["steward", "master_smith"],
        });
      }
      return new Response("not found", { status: 404 });
    });

    renderWithProviders(
      <EditRolesModal
        identity={STEWARD_USER}
        onClose={onClose}
        onUpdated={onUpdated}
      />,
    );

    // Uncheck steward -> validation error
    await user.click(screen.getByLabelText("steward"));
    await user.click(screen.getByRole("button", { name: /Save Roles/i }));
    expect(
      screen.getByText(/At least one role is required/i),
    ).toBeInTheDocument();

    // Check master_smith -> first submit hits 409 error
    await user.click(screen.getByLabelText("master_smith"));
    await user.click(screen.getByRole("button", { name: /Save Roles/i }));
    expect(
      await screen.findByText(/last active steward protected/i),
    ).toBeInTheDocument();

    // Re-check steward -> second submit succeeds
    await user.click(screen.getByLabelText("steward"));
    await user.click(screen.getByRole("button", { name: /Save Roles/i }));
    expect(onUpdated).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("submits deactivation reason in DeactivateIdentityModal", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onDeactivated = vi.fn();
    const deactivated = { ...SMITH_USER, status: "deactivated" as const };

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === `/v1/identities/${SMITH_USER.id}/deactivate`) {
        return jsonResp(deactivated);
      }
      return new Response("not found", { status: 404 });
    });

    renderWithProviders(
      <DeactivateIdentityModal
        identity={SMITH_USER}
        onClose={onClose}
        onDeactivated={onDeactivated}
      />,
    );

    await user.type(
      screen.getByLabelText(/Reason/i),
      "Departed to the Grey Havens",
    );
    await user.click(screen.getByRole("button", { name: /^Deactivate$/i }));

    expect(onDeactivated).toHaveBeenCalledWith(deactivated);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("renders loading, error, and inactive rows in IdentityTable", () => {
    const deactivated = { ...PATRON_USER, status: "deactivated" as const };
    const { rerender } = renderWithProviders(
      <IdentityTable
        isLoading={true}
        isError={false}
        identities={[]}
        onEditRoles={vi.fn()}
        onDeactivate={vi.fn()}
      />,
    );
    expect(document.querySelector(".animate-pulse")).toBeInTheDocument();

    rerender(
      <IdentityTable
        isLoading={false}
        isError={true}
        errorMessage="Directory unavailable"
        identities={[]}
        onEditRoles={vi.fn()}
        onDeactivate={vi.fn()}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Directory unavailable");

    rerender(
      <IdentityTable
        isLoading={false}
        isError={false}
        identities={[deactivated]}
        onEditRoles={vi.fn()}
        onDeactivate={vi.fn()}
      />,
    );
    expect(screen.getByText("Arwen")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Deactivate/i }),
    ).not.toBeInTheDocument();
  });

  it("filters identities and triggers smiths sync toast on worker onboarding/roles/deactivation", async () => {
    const user = userEvent.setup();
    setTokens("jwt-1", "refresh-1");

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === "/v1/identities" && req.method === "GET") {
        return jsonResp({ items: [SMITH_USER], total: 1 });
      }
      if (url.pathname === "/v1/identities" && req.method === "POST") {
        return jsonResp(SMITH_USER, 201);
      }
      if (
        url.pathname === `/v1/identities/${SMITH_USER.id}/roles` &&
        req.method === "PUT"
      ) {
        return jsonResp({ ...SMITH_USER, roles: ["master_smith"] });
      }
      if (url.pathname === `/v1/identities/${SMITH_USER.id}/deactivate`) {
        return jsonResp({ ...SMITH_USER, status: "deactivated" });
      }
      return new Response("not found", { status: 404 });
    });

    renderWithProviders(<IdentitiesPage />);

    expect(await screen.findByText("Celebrimbor")).toBeInTheDocument();
    expect(screen.getByText("1 account")).toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText(/Filter identities by status/i),
      "active",
    );
    await user.selectOptions(
      screen.getByLabelText(/Filter identities by role/i),
      "smith",
    );

    // Onboard worker identity -> triggers sync toast
    await user.click(screen.getByRole("button", { name: /Onboard Identity/i }));
    await user.type(screen.getByLabelText(/Email/i), "new@rivendell.elf");
    await user.type(screen.getByLabelText(/Display Name/i), "Fingolfin");
    await user.type(
      screen.getByLabelText(/Temporary Password/i),
      "mithril-secret-pass",
    );
    await user.click(screen.getByRole("button", { name: /Create Identity/i }));
    expect(
      await screen.findByText(/Syncing new smith to Forge Roster/i),
    ).toBeInTheDocument();

    // Edit roles on Celebrimbor -> triggers sync toast
    await user.click(screen.getByRole("button", { name: /^Roles$/i }));
    await user.click(screen.getByRole("button", { name: /Save Roles/i }));
    expect(
      await screen.findByText(/Syncing role change to Forge Roster/i),
    ).toBeInTheDocument();

    // Deactivate Celebrimbor -> triggers sync toast
    await user.click(screen.getByRole("button", { name: /^Deactivate$/i }));
    const dialog = await screen.findByRole("dialog", {
      name: /Deactivate Celebrimbor/i,
    });
    const submitBtn = dialog.querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement;
    await user.click(submitBtn);
    expect(
      await screen.findByText(/Syncing deactivation to Forge Roster/i),
    ).toBeInTheDocument();
  });
});
