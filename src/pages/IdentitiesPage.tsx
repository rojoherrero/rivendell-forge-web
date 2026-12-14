import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, RefreshCw } from "lucide-react";
import {
  extractApiError,
  identityClient,
  type Identity,
  type IdentityStatus,
  type Role,
} from "../api/client";
import { ALL_ROLES } from "../components/Badges";
import { useToast } from "../components/ToastContext";
import { CreateIdentityModal } from "../features/identities/CreateIdentityModal";
import { DeactivateIdentityModal } from "../features/identities/DeactivateIdentityModal";
import { EditRolesModal } from "../features/identities/EditRolesModal";
import { IdentityTable } from "../features/identities/IdentityTable";

function hasWorkerRole(roles: Role[]): boolean {
  return roles.includes("smith") || roles.includes("master_smith");
}

export function IdentitiesPage() {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<IdentityStatus | "">("");
  const [roleFilter, setRoleFilter] = useState<Role | "">("");
  const [showCreate, setShowCreate] = useState(false);
  const [editingRoles, setEditingRoles] = useState<Identity | null>(null);
  const [deactivating, setDeactivating] = useState<Identity | null>(null);

  const query = useQuery({
    queryKey: ["identities", { statusFilter, roleFilter }],
    queryFn: async () => {
      const { data, error } = await identityClient.GET("/v1/identities", {
        params: {
          query: {
            status: statusFilter || undefined,
            role: roleFilter || undefined,
            limit: 100,
            offset: 0,
          },
        },
      });
      if (error || !data) {
        throw new Error(
          extractApiError(error, "Failed to load identities").message,
        );
      }
      return data;
    },
  });

  function scheduleSmithsSyncRefresh(message: string) {
    pushToast("info", message, "Outbox → NATS JetStream → Smiths roster");
    window.setTimeout(() => {
      void queryClient.invalidateQueries({ queryKey: ["smiths"] });
    }, 600);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-widest text-ember-400 uppercase">
            Steward Administration
          </p>
          <h2 className="mt-1 font-display text-3xl font-semibold tracking-wide text-mithril-50">
            Identity Directory
          </h2>
          <p className="mt-1 text-sm text-mithril-300">
            Onboard accounts, manage RBAC roles, and revoke access across the Forge.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void query.refetch()}
            className="inline-flex items-center gap-2 rounded-xl border border-forge-border bg-forge-obsidian px-3.5 py-2 text-xs font-medium text-mithril-100 transition hover:border-ember-500/50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${query.isFetching ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-ember-500 to-ember-400 px-4 py-2 text-xs font-semibold text-forge-void shadow-lg shadow-ember-500/15 transition hover:brightness-110"
          >
            <Plus className="h-4 w-4" />
            Onboard Identity
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-forge-border bg-forge-obsidian/80 p-4">
        <select
          aria-label="Filter identities by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as IdentityStatus | "")}
          className="rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 text-sm text-mithril-100 focus:border-ember-400 focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="deactivated">Deactivated</option>
        </select>

        <select
          aria-label="Filter identities by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as Role | "")}
          className="rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 text-sm text-mithril-100 focus:border-ember-400 focus:outline-none"
        >
          <option value="">All Roles</option>
          {ALL_ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        {query.data && (
          <span className="ml-auto font-mono text-xs text-mithril-500">
            {query.data.total} {query.data.total === 1 ? "account" : "accounts"}
          </span>
        )}
      </div>

      <IdentityTable
        isLoading={query.isLoading}
        isError={query.isError}
        errorMessage={query.error instanceof Error ? query.error.message : undefined}
        identities={query.data?.items ?? []}
        onEditRoles={setEditingRoles}
        onDeactivate={setDeactivating}
      />

      {showCreate && (
        <CreateIdentityModal
          onClose={() => setShowCreate(false)}
          onCreated={(created) => {
            void queryClient.invalidateQueries({ queryKey: ["identities"] });
            pushToast(
              "success",
              "Identity onboarded",
              `${created.display_name} created`,
            );
            if (hasWorkerRole(created.roles)) {
              scheduleSmithsSyncRefresh("Syncing new smith to Forge Roster...");
            }
          }}
        />
      )}

      {editingRoles && (
        <EditRolesModal
          identity={editingRoles}
          onClose={() => setEditingRoles(null)}
          onUpdated={(updated, prevRoles) => {
            void queryClient.invalidateQueries({ queryKey: ["identities"] });
            pushToast("success", "Roles updated", `${updated.display_name}`);
            if (hasWorkerRole(updated.roles) || hasWorkerRole(prevRoles)) {
              scheduleSmithsSyncRefresh("Syncing role change to Forge Roster...");
            }
          }}
        />
      )}

      {deactivating && (
        <DeactivateIdentityModal
          identity={deactivating}
          onClose={() => setDeactivating(null)}
          onDeactivated={(updated) => {
            void queryClient.invalidateQueries({ queryKey: ["identities"] });
            pushToast(
              "success",
              "Identity deactivated",
              `${updated.display_name} access revoked`,
            );
            if (hasWorkerRole(updated.roles)) {
              scheduleSmithsSyncRefresh("Syncing deactivation to Forge Roster...");
            }
          }}
        />
      )}
    </div>
  );
}
