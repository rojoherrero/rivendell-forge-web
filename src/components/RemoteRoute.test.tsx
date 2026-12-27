import { startTransition, useState } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { hoistMfeBreakpointLayers } from "../contracts/mfe-css-layers";
import { RemoteRoute } from "./RemoteRoute";

describe("RemoteRoute", () => {
  it("resolves cleanly when switching loaders inside a React 19 startTransition", async () => {
    const user = userEvent.setup();
    const loadFirst = vi.fn(async () => ({
      default: function FirstRemote() {
        return <h2>First Remote View</h2>;
      },
    }));
    const loadSecond = vi.fn(async () => {
      await new Promise((resolve) => setTimeout(resolve, 15));
      return {
        default: function SecondRemote() {
          return <h2>Second Remote View</h2>;
        },
      };
    });

    function Switcher() {
      const [page, setPage] = useState<"first" | "second">("first");
      return (
        <div>
          <button
            type="button"
            onClick={() => startTransition(() => setPage("second"))}
          >
            Go Second
          </button>
          <RemoteRoute
            remoteName={page === "first" ? "First" : "Second"}
            load={page === "first" ? loadFirst : loadSecond}
          />
        </div>
      );
    }

    render(<Switcher />);
    expect(await screen.findByText("First Remote View")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Go Second" }));
    await waitFor(() => {
      expect(screen.getByText("Second Remote View")).toBeInTheDocument();
    });
    expect(loadSecond).toHaveBeenCalledTimes(1);
  });

  it("reuses cached React.lazy component across parent re-renders without re-invoking load", async () => {
    const user = userEvent.setup();
    const loadRemote = vi.fn(async () => ({
      default: function CachedRemote() {
        return <h2>Cached Remote View</h2>;
      },
    }));

    function HostWithCounter() {
      const [ticks, setTicks] = useState(0);
      return (
        <div>
          <button type="button" onClick={() => setTicks((n) => n + 1)}>
            Tick {ticks}
          </button>
          <RemoteRoute remoteName="Cached" load={loadRemote} />
        </div>
      );
    }

    render(<HostWithCounter />);
    expect(await screen.findByText("Cached Remote View")).toBeInTheDocument();
    expect(loadRemote).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Tick 0" }));
    expect(screen.getByRole("button", { name: "Tick 1" })).toBeInTheDocument();
    expect(screen.getByText("Cached Remote View")).toBeInTheDocument();
    expect(loadRemote).toHaveBeenCalledTimes(1);
  });
});

describe("hoistMfeBreakpointLayers", () => {
  it("hoists responsive and hover media rules out of @layer utilities into ordered layers", () => {
    const input =
      "@layer properties{}@layer utilities{.w-full{width:100%}@media(min-width:48rem){.md\\:w-72{width:18rem}}@media(min-width:64rem){.lg\\:grid-cols-3{grid-template-columns:repeat(3,1fr)}}@media(hover:hover){.hover\\:text-white:hover{color:#fff}}}";
    const output = hoistMfeBreakpointLayers(input);

    expect(output.startsWith("@layer properties,theme,base,components,utilities,bp-sm,bp-md,bp-lg,bp-xl,bp-2xl,bp-hover;")).toBe(true);
    expect(output).toContain("@layer utilities{.w-full{width:100%}}");
    expect(output).toContain("@layer bp-md{@media(min-width:48rem){.md\\:w-72{width:18rem}}}");
    expect(output).toContain("@layer bp-lg{@media(min-width:64rem){.lg\\:grid-cols-3{grid-template-columns:repeat(3,1fr)}}}");
    expect(output).toContain("@layer bp-hover{@media(hover:hover){.hover\\:text-white:hover{color:#fff}}}");
  });
});
