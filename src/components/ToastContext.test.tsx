import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { ToastProvider, useToast } from "./ToastContext";

function ToastProbe() {
  const { pushToast } = useToast();
  return (
    <div>
      <button
        type="button"
        onClick={() => pushToast("success", "Forged", "Blade tempered")}
      >
        Push Success
      </button>
      <button type="button" onClick={() => pushToast("error", "Broken")}>
        Push Error
      </button>
      <button type="button" onClick={() => pushToast("info", "Notice")}>
        Push Info
      </button>
    </div>
  );
}

describe("ToastContext", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("throws when useToast is called outside ToastProvider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ToastProbe />)).toThrow(
      /useToast must be used within ToastProvider/,
    );
    spy.mockRestore();
  });

  it("renders tones, auto-dismisses after timeout, and clears timers on manual dismiss and unmount", () => {
    vi.useFakeTimers();
    const clearSpy = vi.spyOn(window, "clearTimeout");

    const { unmount } = render(
      <ToastProvider>
        <ToastProbe />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Push Success" }));
    fireEvent.click(screen.getByRole("button", { name: "Push Error" }));
    fireEvent.click(screen.getByRole("button", { name: "Push Info" }));

    expect(screen.getByText("Forged")).toBeInTheDocument();
    expect(screen.getByText("Blade tempered")).toBeInTheDocument();
    expect(screen.getByText("Broken")).toBeInTheDocument();
    expect(screen.getByText("Notice")).toBeInTheDocument();

    const statuses = screen.getAllByRole("status");
    expect(statuses).toHaveLength(3);
    // Success toast renders CheckCircle2 only
    expect(statuses[0]!.querySelector(".text-lorien-400")).toBeInTheDocument();
    expect(statuses[0]!.querySelector(".text-crimson-400")).toBeNull();
    expect(statuses[0]!.querySelector(".text-ember-400")).toBeNull();
    // Error toast renders AlertTriangle only and omits description when not provided
    expect(statuses[1]!.querySelector(".text-crimson-400")).toBeInTheDocument();
    expect(statuses[1]!.querySelector(".text-lorien-400")).toBeNull();
    expect(statuses[1]!.querySelector(".text-ember-400")).toBeNull();
    expect(statuses[1]!.querySelector("p.text-mithril-300")).toBeNull();
    // Info toast renders Info icon only
    expect(statuses[2]!.querySelector(".text-ember-400")).toBeInTheDocument();
    expect(statuses[2]!.querySelector(".text-lorien-400")).toBeNull();
    expect(statuses[2]!.querySelector(".text-crimson-400")).toBeNull();

    const dismissButtons = screen.getAllByRole("button", {
      name: "Dismiss notification",
    });
    fireEvent.click(dismissButtons[0]!);
    expect(screen.queryByText("Forged")).not.toBeInTheDocument();
    expect(screen.getByText("Broken")).toBeInTheDocument();
    expect(screen.getByText("Notice")).toBeInTheDocument();
    expect(clearSpy).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(4500);
    });
    expect(screen.queryByText("Broken")).not.toBeInTheDocument();
    expect(screen.queryByText("Notice")).not.toBeInTheDocument();
    // Auto-dismissed timers are removed before dismiss(), so clearTimeout is not redundantly called
    expect(clearSpy).toHaveBeenCalledTimes(1);

    // Unmounting after all toasts were already dismissed/expired must not clear stale timer IDs
    unmount();
    expect(clearSpy).toHaveBeenCalledTimes(1);

    // Unmounting while a toast is still pending clears its active timeout
    const { unmount: unmountActive } = render(
      <ToastProvider>
        <ToastProbe />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Push Info" }));
    expect(screen.getByText("Notice")).toBeInTheDocument();
    unmountActive();
    expect(clearSpy).toHaveBeenCalledTimes(2);
  });
});
