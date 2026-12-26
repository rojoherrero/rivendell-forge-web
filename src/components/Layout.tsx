import { NavLink, Outlet } from "react-router-dom";
import {
  Flame,
  Gem,
  Hammer,
  LogOut,
  ScrollText,
  Shield,
  UserCheck,
} from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { RoleBadge } from "./Badges";
import { ServiceHealthPill } from "./ServiceHealthPill";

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
      <aside className="flex w-full shrink-0 flex-col justify-between border-b border-forge-border bg-forge-obsidian/90 p-5 backdrop-blur-md md:sticky md:top-0 md:h-screen md:w-72 md:overflow-y-auto md:border-r md:border-b-0">
        <div>
          <div className="mb-7 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-ember-500/40 bg-gradient-to-br from-ember-500/25 to-forge-slate text-ember-300 shadow-lg shadow-ember-500/10">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-base font-semibold tracking-wider text-mithril-50">
                Rivendell Forge
              </h1>
              <p className="text-[11px] tracking-wide text-mithril-400">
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

        {user && (
          <div className="mt-6 rounded-xl border border-forge-border bg-forge-slate/60 p-3.5">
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
      </aside>

      <main className="flex-1 overflow-x-hidden p-6 md:p-10">
        <div className="mx-auto max-w-6xl">
          <div className="mb-4 flex justify-end">
            <ServiceHealthPill />
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
