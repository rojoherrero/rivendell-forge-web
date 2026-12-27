import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ServiceHealthPill } from "./ServiceHealthPill";
import { jsonResp, renderWithProviders } from "../test/testUtils";

describe("ServiceHealthPill", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows loading state then healthy 4/4 pill and toggles popover without language suffixes", async () => {
    const user = userEvent.setup();
    let resolveHealth!: (value: Response) => void;

    vi.spyOn(globalThis, "fetch").mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolveHealth = resolve;
        }),
    );

    const { queryClient } = renderWithProviders(<ServiceHealthPill />);

    const trigger = screen.getByRole("button", { name: "Service health" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAttribute("aria-haspopup", "true");
    expect(trigger).toHaveTextContent("Services ...");
    expect(
      trigger.querySelector(".bg-mithril-500.animate-pulse"),
    ).toBeInTheDocument();

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("checking")).toBeInTheDocument();
    const loadingPopover = screen.getByRole("region", {
      name: "Forge Services status",
    });
    expect(within(loadingPopover).getAllByText("...")).toHaveLength(4);
    expect(
      loadingPopover.querySelectorAll(".bg-mithril-500.animate-pulse"),
    ).toHaveLength(4);

    resolveHealth(
      jsonResp({
        status: "ok",
        services: {
          identity: true,
          smiths: true,
          materials: true,
          commissions: true,
        },
      }),
    );

    expect(await screen.findByText("Services 4/4")).toBeInTheDocument();
    expect(trigger.querySelector(".bg-lorien-400")).toBeInTheDocument();
    expect(queryClient.getQueryData(["bff", "health"])).toBeDefined();

    const popover = screen.getByRole("region", {
      name: "Forge Services status",
    });
    expect(within(popover).getByText("operational")).toBeInTheDocument();
    expect(within(popover).getByText("Identity")).toBeInTheDocument();
    expect(within(popover).getByText("Smiths")).toBeInTheDocument();
    expect(within(popover).getByText("Materials")).toBeInTheDocument();
    expect(within(popover).getByText("Commissions")).toBeInTheDocument();
    expect(within(popover).getAllByText("ready")).toHaveLength(4);
    expect(popover.querySelectorAll(".bg-lorien-400")).toHaveLength(4);
    expect(popover.textContent).not.toMatch(/\(Go\)|\(Rust\)|\(Swift\)/);

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("region", { name: "Forge Services status" }),
    ).not.toBeInTheDocument();
  });

  it("dismisses popover on Escape key and outside click, ignoring other keys and cleaning up listeners", async () => {
    const user = userEvent.setup();
    const addSpy = vi.spyOn(document, "addEventListener");
    const removeSpy = vi.spyOn(document, "removeEventListener");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResp({
        status: "ok",
        services: {
          identity: true,
          smiths: true,
          materials: true,
          commissions: true,
        },
      }),
    );

    renderWithProviders(
      <div>
        <ServiceHealthPill />
        <button type="button">Outside target</button>
      </div>,
    );

    const trigger = await screen.findByRole("button", {
      name: "Service health",
    });
    expect(
      addSpy.mock.calls.filter(([evt]) => evt === "keydown" || evt === "mousedown"),
    ).toHaveLength(0);

    await user.click(trigger);
    expect(
      screen.getByRole("region", { name: "Forge Services status" }),
    ).toBeInTheDocument();

    await user.keyboard("a");
    expect(
      screen.getByRole("region", { name: "Forge Services status" }),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("region", { name: "Forge Services status" }),
    ).not.toBeInTheDocument();
    expect(removeSpy).toHaveBeenCalledWith("keydown", expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith("mousedown", expect.any(Function));

    await user.click(trigger);
    expect(
      screen.getByRole("region", { name: "Forge Services status" }),
    ).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByRole("button", { name: "Outside target" }));
    expect(
      screen.queryByRole("region", { name: "Forge Services status" }),
    ).not.toBeInTheDocument();
  });

  it("renders partial and total degraded states with amber/crimson indicators", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      jsonResp({
        status: "degraded",
        services: {
          identity: true,
          smiths: false,
          materials: true,
          commissions: false,
        },
      }),
    );

    const { unmount } = renderWithProviders(<ServiceHealthPill />);

    expect(await screen.findByText("Services 2/4")).toBeInTheDocument();
    const partialTrigger = screen.getByRole("button", {
      name: "Service health",
    });
    expect(partialTrigger.querySelector(".bg-ember-400")).toBeInTheDocument();

    await user.click(partialTrigger);
    const popover = screen.getByRole("region", {
      name: "Forge Services status",
    });
    expect(within(popover).getAllByText("ready")).toHaveLength(2);
    expect(within(popover).getAllByText("degraded")).toHaveLength(3);
    expect(popover.querySelectorAll(".bg-lorien-400")).toHaveLength(2);
    expect(popover.querySelectorAll(".bg-crimson-400")).toHaveLength(2);

    unmount();

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("down", { status: 503 }),
    );
    renderWithProviders(<ServiceHealthPill />);

    expect(await screen.findByText("Services 0/4")).toBeInTheDocument();
    const downTrigger = screen.getByRole("button", { name: "Service health" });
    expect(downTrigger.querySelector(".bg-crimson-400")).toBeInTheDocument();
  });
});
