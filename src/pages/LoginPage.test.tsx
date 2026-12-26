import { afterEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import { LoginPage } from "./LoginPage";
import {
  jsonResp,
  renderWithProviders,
  STEWARD_USER,
} from "../test/testUtils";

describe("LoginPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("toggles password visibility and fills credentials via Local Development Access disclosure", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("unauth", { status: 401 }),
    );

    renderWithProviders(<LoginPage />, {
      initialEntries: ["/login"],
      withAuth: true,
    });

    expect(
      await screen.findByRole("heading", { name: /The Forge of Rivendell/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Staff Console")).toBeInTheDocument();
    expect(screen.getByText("Forge Roster")).toBeInTheDocument();
    expect(screen.getByText("Materials Vault")).toBeInTheDocument();
    expect(screen.getByText("Commissions")).toBeInTheDocument();
    expect(screen.getByText("Steward Governance")).toBeInTheDocument();

    const emailInput = screen.getByLabelText(/^Email$/i);
    const passwordInput = screen.getByLabelText(/^Password$/i);
    expect(passwordInput).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(passwordInput).toHaveAttribute("type", "text");

    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(passwordInput).toHaveAttribute("type", "password");

    const summary = screen.getByText("Local Development Access");
    const details = summary.closest("details");
    expect(details).not.toHaveAttribute("open");

    await user.click(summary);
    expect(details).toHaveAttribute("open");

    await user.click(screen.getByRole("button", { name: "Fill Dev Steward" }));
    expect(emailInput).toHaveValue("elrond@rivendell.elf");
    expect(passwordInput).toHaveValue("mithril-steward-secret");
  });

  it("displays API error with request_id and navigates to target route after login", async () => {
    const user = userEvent.setup();
    let attempt = 0;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const req = input instanceof Request ? input : new Request(input, init);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === "/bff/auth/session") {
        return new Response("unauth", { status: 401 });
      }
      if (url.pathname === "/bff/auth/login" && req.method === "POST") {
        attempt += 1;
        if (attempt === 1) {
          return jsonResp(
            {
              code: "unauthorized",
              message: "Invalid credentials",
              request_id: "req-login-42",
            },
            401,
          );
        }
        return jsonResp({ user: STEWARD_USER });
      }
      return new Response("not found", { status: 404 });
    });

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/smiths" element={<h1>Forge Roster Destination</h1>} />
      </Routes>,
      { initialEntries: ["/login"], withAuth: true },
    );

    await user.type(screen.getByLabelText(/^Email$/i), "elrond@rivendell.elf");
    await user.type(screen.getByLabelText(/^Password$/i), "wrong-pass");
    await user.click(screen.getByRole("button", { name: /Sign In/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid credentials",
    );
    expect(screen.getByText(/request_id: req-login-42/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Sign In/i }));
    expect(
      await screen.findByRole("heading", { name: "Forge Roster Destination" }),
    ).toBeInTheDocument();
  });

  it("redirects already authenticated users straight to /smiths", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResp({ user: STEWARD_USER }),
    );

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/smiths" element={<h1>Already Authenticated</h1>} />
      </Routes>,
      { initialEntries: ["/login"], withAuth: true },
    );

    expect(
      await screen.findByRole("heading", { name: "Already Authenticated" }),
    ).toBeInTheDocument();
  });
});
