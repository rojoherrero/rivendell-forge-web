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

    const dismissButtons = screen.getAllByRole("button", {
      name: "Dismiss notification",
    });
    fireEvent.click(dismissButtons[0]!);
    expect(screen.queryByText("Forged")).not.toBeInTheDocument();
    expect(clearSpy).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(4500);
    });
    expect(screen.queryByText("Broken")).not.toBeInTheDocument();
    expect(screen.queryByText("Notice")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Push Info" }));
    expect(screen.getByText("Notice")).toBeInTheDocument();
    const beforeUnmount = clearSpy.mock.calls.length;
    unmount();
    expect(clearSpy.mock.calls.length).toBeGreaterThan(beforeUnmount);
  });
});
