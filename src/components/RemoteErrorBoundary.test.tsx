import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RemoteRoute } from "./RemoteRoute";
import {
  RemoteErrorBoundary,
  RemoteLoadingFallback,
} from "./RemoteErrorBoundary";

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

  it("falls back to default message when an empty-message error is thrown and handles Retry without onRetry", async () => {
    const user = userEvent.setup();
    vi.spyOn(console, "error").mockImplementation(() => {});
    let shouldFail = true;
    function EmptyErrorRemote() {
      if (shouldFail) {
        throw new Error("");
      }
      return <div>Recovered Without Callback</div>;
    }

    render(
      <RemoteErrorBoundary remoteName="Forge Roster">
        <EmptyErrorRemote />
      </RemoteErrorBoundary>,
    );

    expect(
      screen.getByText("Failed to load microfrontend module"),
    ).toBeInTheDocument();

    shouldFail = false;
    await user.click(screen.getByRole("button", { name: /Retry Module/i }));
    expect(screen.getByText("Recovered Without Callback")).toBeInTheDocument();
  });

  it("renders RemoteLoadingFallback with accessible status and remoteName label", () => {
    render(<RemoteLoadingFallback remoteName="Materials Vault" />);
    const status = screen.getByRole("status", {
      name: "Loading Materials Vault",
    });
    expect(status).toHaveTextContent("Loading Materials Vault...");
  });

  it("recovers a failed lazy RemoteRoute load across multiple retries", async () => {
    const user = userEvent.setup();
    vi.spyOn(console, "error").mockImplementation(() => {});

    let calls = 0;
    const loader = vi.fn(async () => {
      calls += 1;
      if (calls <= 2) {
        throw new Error(`Failed attempt ${calls}`);
      }
      return {
        default: function RecoveredPage() {
          return <h2>Forge Roster Live</h2>;
        },
      };
    });

    render(<RemoteRoute remoteName="Forge Roster" load={loader} />);

    expect(
      await screen.findByText(/Failed attempt 1/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Retry Module/i }));
    expect(
      await screen.findByText(/Failed attempt 2/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Retry Module/i }));

    expect(
      await screen.findByRole("heading", { name: "Forge Roster Live" }),
    ).toBeInTheDocument();
    expect(loader).toHaveBeenCalledTimes(3);
  });
});
