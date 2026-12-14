import { UserCog, UserMinus } from "lucide-react";
import type { Identity } from "../../api/client";
import { RoleBadge, StatusBadge } from "../../components/Badges";

export interface IdentityTableProps {
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  identities: Identity[];
  onEditRoles: (identity: Identity) => void;
  onDeactivate: (identity: Identity) => void;
}

export function IdentityTable({
  isLoading,
  isError,
  errorMessage,
  identities,
  onEditRoles,
  onDeactivate,
}: IdentityTableProps) {
  if (isLoading) {
    return (
      <div className="h-56 animate-pulse rounded-2xl border border-forge-border bg-forge-obsidian/60" />
    );
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-crimson-500/40 bg-crimson-500/10 p-6 text-sm text-crimson-400"
      >
        {errorMessage}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-forge-border bg-forge-obsidian/85">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-forge-border bg-forge-slate/50 text-xs font-semibold tracking-wider text-mithril-300 uppercase">
            <th className="px-5 py-3.5">Identity</th>
            <th className="px-5 py-3.5">Roles</th>
            <th className="px-5 py-3.5">Status</th>
            <th className="px-5 py-3.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-forge-border/60">
          {identities.map((id) => (
            <tr key={id.id} className="transition hover:bg-forge-slate/30">
              <td className="px-5 py-4">
                <p className="font-semibold text-mithril-50">
                  {id.display_name}
                </p>
                <p className="font-mono text-xs text-mithril-300">{id.email}</p>
              </td>
              <td className="px-5 py-4">
                <div className="flex flex-wrap gap-1.5">
                  {id.roles.map((r) => (
                    <RoleBadge key={r} role={r} />
                  ))}
                </div>
              </td>
              <td className="px-5 py-4">
                <StatusBadge status={id.status} />
              </td>
              <td className="px-5 py-4 text-right">
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onEditRoles(id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-forge-border bg-forge-void/70 px-2.5 py-1.5 text-xs font-medium text-mithril-100 transition hover:border-ember-400/50 hover:text-ember-300"
                  >
                    <UserCog className="h-3.5 w-3.5" />
                    Roles
                  </button>
                  {id.status === "active" && (
                    <button
                      type="button"
                      onClick={() => onDeactivate(id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-forge-border bg-forge-void/70 px-2.5 py-1.5 text-xs font-medium text-mithril-300 transition hover:border-crimson-500/50 hover:text-crimson-400"
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                      Deactivate
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
