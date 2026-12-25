import { NavLink, Outlet } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Flame,
  Gem,
  Hammer,
  LogOut,
  ScrollText,
  Shield,
  UserCheck,
} from "lucide-react";
import { checkServiceHealth } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { RoleBadge } from "./Badges";

function ServiceHealthPill() {
  const identityHealth = useQuery({
    queryKey: ["health", "identity"],
    queryFn: () => checkServiceHealth("/health/identity"),
    refetchInterval: 30_000,
    retry: false,
  });

  const smithsHealth = useQuery({
    queryKey: ["health", "smiths"],
    queryFn: () => checkServiceHealth("/health/smiths"),
    refetchInterval: 30_000,
    retry: false,
  });

  const materialsHealth = useQuery({
    queryKey: ["health", "materials"],
    queryFn: () => checkServiceHealth("/health/materials"),
    refetchInterval: 30_000,
    retry: false,
  });

  const commissionsHealth = useQuery({
    queryKey: ["health", "commissions"],
    queryFn: () => checkServiceHealth("/health/commissions"),
    refetchInterval: 30_000,
    retry: false,
  });

  const dot = (ok: boolean | undefined) =>
    ok === true
      ? "bg-lorien-400 shadow-[0_0_6px_rgba(52,211,153,0.75)]"
      : ok === false
        ? "bg-crimson-400"
        : "bg-mithril-500 animate-pulse";

  return (
    <div
      aria-label="Service health"
      className="rounded-xl border border-forge-border/80 bg-forge-void/70 px-3 py-2.5"
    >
      <p className="mb-2 text-[10px] font-semibold tracking-widest text-mithril-500 uppercase">
        Forge Services
      </p>
      <div className="flex flex-col gap-1.5 text-xs text-mithril-300">
        <div className="flex items-center justify-between">
          <span>Identity (Go)</span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
            <span className={`h-2 w-2 rounded-full ${dot(identityHealth.data)}`} />
            {identityHealth.data === true
              ? "ready"
              : identityHealth.data === false
                ? "degraded"
                : "..."}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>Smiths (Rust)</span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
            <span className={`h-2 w-2 rounded-full ${dot(smithsHealth.data)}`} />
            {smithsHealth.data === true
              ? "ready"
              : smithsHealth.data === false
                ? "degraded"
                : "..."}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>Materials (Swift)</span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
            <span className={`h-2 w-2 rounded-full ${dot(materialsHealth.data)}`} />
            {materialsHealth.data === true
              ? "ready"
              : materialsHealth.data === false
                ? "degraded"
                : "..."}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>Commissions (Go)</span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
            <span
              className={`h-2 w-2 rounded-full ${dot(commissionsHealth.data)}`}
            />
            {commissionsHealth.data === true
              ? "ready"
              : commissionsHealth.data === false
                ? "degraded"
                : "..."}
          </span>
        </div>
      </div>
    </div>
  );
}

export function Layout() {
  const { user, isSteward, logout } = useAuth();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
      isActive
        ? "border border-ember-500/35 bg-ember-500/12 text-ember-300 shadow-[inset_0_1px_0_rgba(240,180,67,0.18)]"
        : "border border-transparent text-mithril-300 hover:bg-forge-slate/80 hover:text-mithril-50"
    }`;

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex w-full shrink-0 flex-col justify-between border-b border-forge-border bg-forge-obsidian/90 p-5 backdrop-blur-md md:w-72 md:border-r md:border-b-0">
        <div>
          <div className="mb-7 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-ember-500/40 bg-gradient-to-br from-ember-500/25 to-forge-slate text-ember-300 shadow-lg shadow-ember-500/10">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-base font-semibold tracking-wider text-mithril-50">
                Rivendell Forge
              </h1>
              <p className="text-[11px] tracking-wide text-mithril-500">
                House of Elrond · Craft & Workforce
              </p>
            </div>
          </div>

          <nav className="flex flex-col gap-1.5">
            <NavLink to="/smiths" className={navLinkClass}>
              <Hammer className="h-4 w-4" />
              Forge Roster
            </NavLink>
            <NavLink to="/materials" className={navLinkClass}>
              <Gem className="h-4 w-4" />
              Materials Vault
            </NavLink>
            <NavLink to="/commissions" className={navLinkClass}>
              <ScrollText className="h-4 w-4" />
              Commissions
            </NavLink>
            <NavLink to="/me" className={navLinkClass}>
              <UserCheck className="h-4 w-4" />
              My Workbench
            </NavLink>
            {isSteward && (
              <NavLink to="/admin/identities" className={navLinkClass}>
                <Shield className="h-4 w-4" />
                Steward Console
              </NavLink>
            )}
          </nav>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <ServiceHealthPill />

          {user && (
            <div className="rounded-xl border border-forge-border bg-forge-slate/60 p-3.5">
              <p className="truncate text-sm font-semibold text-mithril-50">
                {user.display_name}
              </p>
              <p className="truncate font-mono text-[11px] text-mithril-300">
                {user.email}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {user.roles.map((r) => (
                  <RoleBadge key={r} role={r} />
                ))}
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-lg border border-forge-border bg-forge-void/60 px-3 py-1.5 text-xs font-medium text-mithril-300 transition hover:border-crimson-500/40 hover:text-crimson-400"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </aside>

      <main className="flex-1 overflow-x-hidden p-6 md:p-10">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
