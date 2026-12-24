import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ALL_ROLES, RoleBadge, StatusBadge } from "./Badges";
import { DrawerShell } from "./DrawerShell";
import { ModalShell } from "./ModalShell";

describe("Shell UI exported primitives (forge_shell/ui)", () => {
  it("renders ModalShell default and danger variants and invokes onClose", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    const { rerender } = render(
      <ModalShell
        ariaLabel="Test modal"
        title="Forge Modal"
        subtitle="Subheading"
        onClose={onClose}
      >
        <p>Modal body</p>
      </ModalShell>,
    );

    expect(screen.getByRole("dialog", { name: "Test modal" })).toBeInTheDocument();
    expect(screen.getByText("Subheading")).toBeInTheDocument();
    expect(screen.getByText("Modal body")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Close modal/i }));
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(
      <ModalShell
        ariaLabel="Danger modal"
        title="Danger Action"
        variant="danger"
        onClose={onClose}
      >
        <p>Proceed with care</p>
      </ModalShell>,
    );
    expect(screen.getByText("Danger Action")).toHaveClass("text-crimson-400");
  });

  it("renders DrawerShell with titleAdornment and subtitle and invokes onClose", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <DrawerShell
        ariaLabel="Test drawer"
        title="Forge Drawer"
        titleAdornment={<StatusBadge status="active" />}
        subtitle="item-code"
        onClose={onClose}
      >
        <p>Drawer body</p>
      </DrawerShell>,
    );

    expect(screen.getByRole("dialog", { name: "Test drawer" })).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getByText("item-code")).toBeInTheDocument();
    expect(screen.getByText("Drawer body")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Close drawer/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("renders all RoleBadge values and StatusBadge active/deactivated states", () => {
    render(
      <div>
        {ALL_ROLES.map((r) => (
          <RoleBadge key={r} role={r} />
        ))}
        <StatusBadge status={true} />
        <StatusBadge status="deactivated" />
      </div>,
    );

    expect(screen.getByText("Steward")).toBeInTheDocument();
    expect(screen.getByText("Master Smith")).toBeInTheDocument();
    expect(screen.getByText("Smith")).toBeInTheDocument();
    expect(screen.getByText("Patron")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getByText("Deactivated")).toBeInTheDocument();
  });
});
