import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RemoteRoute } from "./RemoteRoute";
import { RemoteErrorBoundary } from "./RemoteErrorBoundary";

describe("RemoteErrorBoundary and RemoteRoute", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("catches render errors and recovers cleanly when Retry Module is clicked", async () => {
    const user = userEvent.setup();
    vi.spyOn(console, "error").mockImplementation(() => {});

    let shouldFail = true;
    function FlakyRemote() {
      if (shouldFail) {
        throw new Error("remoteEntry.js returned 502");
      }
      return <h2>Materials Vault Restored</h2>;
    }

    const onRetry = vi.fn(() => {
      shouldFail = false;
    });

    render(
      <RemoteErrorBoundary remoteName="Materials Vault" onRetry={onRetry}>
        <FlakyRemote />
      </RemoteErrorBoundary>,
    );

    expect(
      screen.getByRole("alert"),
    ).toHaveTextContent("Materials Vault is temporarily unavailable");
    expect(screen.getByText("remoteEntry.js returned 502")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Retry Module/i }));

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("heading", { name: "Materials Vault Restored" }),
    ).toBeInTheDocument();
  });

  it("recovers a failed lazy RemoteRoute load on retry", async () => {
    const user = userEvent.setup();
    vi.spyOn(console, "error").mockImplementation(() => {});

    let calls = 0;
    const loader = vi.fn(async () => {
      calls += 1;
      if (calls === 1) {
        throw new Error("Failed to fetch dynamically imported module");
      }
      return {
        default: function RecoveredPage() {
          return <h2>Forge Roster Live</h2>;
        },
      };
    });

    render(<RemoteRoute remoteName="Forge Roster" load={loader} />);

    expect(
      await screen.findByText(/Forge Roster is temporarily unavailable/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Retry Module/i }));

    expect(
      await screen.findByRole("heading", { name: "Forge Roster Live" }),
    ).toBeInTheDocument();
    expect(loader).toHaveBeenCalledTimes(2);
  });
});
