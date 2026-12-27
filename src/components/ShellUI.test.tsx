import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ALL_ROLES, RoleBadge, StatusBadge } from "./Badges";
import { ModalShell } from "./ModalShell";

describe("Shell UI exported primitives (forge_shell/ui)", () => {
  it("renders ModalShell sizes, titleAdornment, danger variant, and scroll lock", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    document.body.style.overflow = "auto";

    const { rerender, unmount } = render(
      <ModalShell
        ariaLabel="Test modal"
        title="Forge Modal"
        titleAdornment={<StatusBadge status="active" />}
        subtitle="Subheading"
        onClose={onClose}
      >
        <p>Modal body</p>
      </ModalShell>,
    );

    const dialog = screen.getByRole("dialog", { name: "Test modal" });
    expect(dialog).toBeInTheDocument();
    expect(dialog.firstElementChild).toHaveClass("max-w-md");
    expect(dialog.firstElementChild).toHaveClass("border-forge-border");
    expect(screen.getByText("Forge Modal")).toHaveClass("text-mithril-50");
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getByText("Subheading")).toBeInTheDocument();
    expect(screen.getByText("Modal body")).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");

    await user.click(screen.getByRole("button", { name: /Close modal/i }));
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(
      <ModalShell
        ariaLabel="Large modal"
        title="Large Action"
        size="lg"
        onClose={onClose}
      >
        <p>Large body</p>
      </ModalShell>,
    );
    const largeDialog = screen.getByRole("dialog", { name: "Large modal" });
    expect(largeDialog.firstElementChild).toHaveClass("max-w-2xl");
    expect(largeDialog.querySelector("p.text-mithril-300")).toBeNull();

    rerender(
      <ModalShell
        ariaLabel="Detail modal"
        title="Danger Action"
        size="detail"
        variant="danger"
        onClose={onClose}
      >
        <p>Proceed with care</p>
      </ModalShell>,
    );
    const dangerDialog = screen.getByRole("dialog", { name: "Detail modal" });
    expect(dangerDialog.firstElementChild).toHaveClass("max-w-4xl");
    expect(dangerDialog.firstElementChild).toHaveClass("border-crimson-500/35");
    expect(screen.getByText("Danger Action")).toHaveClass("text-crimson-400");

    unmount();
    expect(document.body.style.overflow).toBe("auto");
  });

  it("dismisses ModalShell on Escape key and backdrop click, updates listener, and cleans up on unmount", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onCloseUpdated = vi.fn();

    const { rerender, unmount } = render(
      <ModalShell
        ariaLabel="Dismissible modal"
        title="Dismissible"
        onClose={onClose}
      >
        <p>Inner content</p>
      </ModalShell>,
    );

    await user.click(screen.getByText("Inner content"));
    expect(onClose).not.toHaveBeenCalled();

    await user.keyboard("{Enter}");
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole("dialog", { name: "Dismissible modal" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(2);

    rerender(
      <ModalShell
        ariaLabel="Dismissible modal"
        title="Dismissible"
        onClose={onCloseUpdated}
      >
        <p>Inner content</p>
      </ModalShell>,
    );

    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(onCloseUpdated).toHaveBeenCalledTimes(1);

    unmount();
    await user.keyboard("{Escape}");
    expect(onCloseUpdated).toHaveBeenCalledTimes(1);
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
