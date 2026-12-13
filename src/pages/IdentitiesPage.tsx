import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  RefreshCw,
  ShieldAlert,
  UserMinus,
  UserCog,
  X,
} from "lucide-react";
import {
  extractApiError,
  identityClient,
  type Identity,
  type IdentityStatus,
  type Role,
} from "../api/client";
import { ALL_ROLES, RoleBadge, StatusBadge } from "../components/Badges";
import { useToast } from "../components/ToastContext";

function hasWorkerRole(roles: Role[]): boolean {
  return roles.includes("smith") || roles.includes("master_smith");
}

function CreateIdentityModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (created: Identity) => void;
}) {
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [roles, setRoles] = useState<Role[]>(["smith"]);
  const [error, setError] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: async () => {
      const { data, error: apiErr } = await identityClient.POST("/v1/identities", {
        body: {
          email: email.trim(),
          display_name: displayName.trim(),
          password,
          roles,
        },
      });
      if (apiErr || !data) {
        throw new Error(extractApiError(apiErr, "Failed to create identity").message);
      }
      return data;
    },
    onSuccess: (created) => {
      onCreated(created);
      onClose();
    },
    onError: (err: Error) => {
      setError(err.message);
    },
  });

  function toggleRole(r: Role) {
    setRoles((prev) =>
      prev.includes(r) ? prev.filter((item) => item !== r) : [...prev, r],
    );
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (roles.length === 0) {
      setError("Select at least one RBAC role.");
      return;
    }
    setError(null);
    createMutation.mutate();
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Onboard new identity"
    >
      <div className="w-full max-w-md rounded-2xl border border-forge-border bg-forge-obsidian p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="font-display text-xl font-semibold text-mithril-50">
            Onboard New Identity
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-mithril-400 hover:text-mithril-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-crimson-500/40 bg-crimson-500/10 px-4 py-2.5 text-sm text-crimson-400"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="new-email"
              className="mb-1 block text-xs font-medium tracking-wide text-mithril-300 uppercase"
            >
              Email
            </label>
            <input
              id="new-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="celebrimbor@rivendell.elf"
              className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-3.5 py-2 text-sm text-mithril-50 focus:border-ember-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-name"
              className="mb-1 block text-xs font-medium tracking-wide text-mithril-300 uppercase"
            >
              Display Name
            </label>
            <input
              id="new-name"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Celebrimbor"
              className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-3.5 py-2 text-sm text-mithril-50 focus:border-ember-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-password"
              className="mb-1 block text-xs font-medium tracking-wide text-mithril-300 uppercase"
            >
              Temporary Password (min 12 chars)
            </label>
            <input
              id="new-password"
              type="password"
              required
              minLength={12}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="mithril-forging-secret"
              className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-3.5 py-2 text-sm text-mithril-50 focus:border-ember-400 focus:outline-none"
            />
          </div>

          <div>
            <span className="mb-2 block text-xs font-medium tracking-wide text-mithril-300 uppercase">
              RBAC Roles
            </span>
            <div className="grid grid-cols-2 gap-2">
              {ALL_ROLES.map((r) => {
                const checked = roles.includes(r);
                return (
                  <label
                    key={r}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                      checked
                        ? "border-ember-400/60 bg-ember-500/15 text-ember-300"
                        : "border-forge-border bg-forge-void/60 text-mithril-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleRole(r)}
                      className="accent-ember-400"
                    />
                    {r}
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-forge-border px-4 py-2 text-sm text-mithril-300 hover:text-mithril-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="rounded-xl bg-gradient-to-r from-ember-500 to-ember-400 px-4 py-2 text-sm font-semibold text-forge-void transition hover:brightness-110 disabled:opacity-60"
            >
              {createMutation.isPending ? "Creating..." : "Create Identity"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EditRolesModal({
  identity,
  onClose,
  onUpdated,
}: {
  identity: Identity;
  onClose: () => void;
  onUpdated: (updated: Identity, prevRoles: Role[]) => void;
}) {
  const [roles, setRoles] = useState<Role[]>(identity.roles);
  const [error, setError] = useState<string | null>(null);

  const updateMutation = useMutation({
    mutationFn: async () => {
      const { data, error: apiErr } = await identityClient.PUT(
        "/v1/identities/{identity_id}/roles",
        {
          params: { path: { identity_id: identity.id } },
          body: { roles },
        },
      );
      if (apiErr || !data) {
        throw new Error(extractApiError(apiErr, "Failed to update roles").message);
      }
      return data;
    },
    onSuccess: (updated) => {
      onUpdated(updated, identity.roles);
      onClose();
    },
    onError: (err: Error) => {
      setError(err.message);
    },
  });

  function toggleRole(r: Role) {
    setRoles((prev) =>
      prev.includes(r) ? prev.filter((item) => item !== r) : [...prev, r],
    );
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (roles.length === 0) {
      setError("At least one role is required.");
      return;
    }
    setError(null);
    updateMutation.mutate();
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Edit roles for ${identity.display_name}`}
    >
      <div className="w-full max-w-md rounded-2xl border border-forge-border bg-forge-obsidian p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold text-mithril-50">
              Manage Roles
            </h3>
            <p className="text-xs text-mithril-300">
              {identity.display_name} ({identity.email})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-mithril-400 hover:text-mithril-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl border border-crimson-500/40 bg-crimson-500/10 px-4 py-2.5 text-sm text-crimson-400"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {ALL_ROLES.map((r) => {
              const checked = roles.includes(r);
              return (
                <label
                  key={r}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
                    checked
                      ? "border-ember-400/60 bg-ember-500/15 text-ember-300"
                      : "border-forge-border bg-forge-void/60 text-mithril-300"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleRole(r)}
                    className="accent-ember-400"
                  />
                  {r}
                </label>
              );
            })}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-forge-border px-4 py-2 text-sm text-mithril-300 hover:text-mithril-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="rounded-xl bg-gradient-to-r from-ember-500 to-ember-400 px-4 py-2 text-sm font-semibold text-forge-void transition hover:brightness-110 disabled:opacity-60"
            >
              {updateMutation.isPending ? "Saving..." : "Save Roles"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DeactivateDialog({
  identity,
  onClose,
  onDeactivated,
}: {
  identity: Identity;
  onClose: () => void;
  onDeactivated: (updated: Identity) => void;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const deactivateMutation = useMutation({
    mutationFn: async () => {
      const { data, error: apiErr } = await identityClient.POST(
        "/v1/identities/{identity_id}/deactivate",
        {
          params: { path: { identity_id: identity.id } },
          body: { reason: reason.trim() },
        },
      );
      if (apiErr || !data) {
        throw new Error(
          extractApiError(apiErr, "Failed to deactivate identity").message,
        );
      }
      return data;
    },
    onSuccess: (updated) => {
      onDeactivated(updated);
      onClose();
    },
    onError: (err: Error) => {
      setError(err.message);
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    deactivateMutation.mutate();
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Deactivate ${identity.display_name}`}
    >
      <div className="w-full max-w-md rounded-2xl border border-crimson-500/35 bg-forge-obsidian p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-crimson-400">
            Deactivate Identity
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-mithril-400 hover:text-mithril-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 text-sm text-mithril-300">
          Deactivating{" "}
          <span className="font-semibold text-mithril-50">
            {identity.display_name}
          </span>{" "}
          revokes all refresh tokens and marks any linked Forge Smith profile inactive.
        </p>

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl border border-crimson-500/40 bg-crimson-500/10 px-4 py-2.5 text-sm text-crimson-400"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="deactivate-reason"
              className="mb-1 block text-xs font-medium tracking-wide text-mithril-300 uppercase"
            >
              Reason (optional)
            </label>
            <input
              id="deactivate-reason"
              type="text"
              maxLength={256}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Sailed west to Valinor"
              className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-3.5 py-2 text-sm text-mithril-50 focus:border-crimson-400 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-forge-border px-4 py-2 text-sm text-mithril-300 hover:text-mithril-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={deactivateMutation.isPending}
              className="rounded-xl bg-crimson-500 px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
            >
              {deactivateMutation.isPending ? "Deactivating..." : "Deactivate"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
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
        throw new Error(extractApiError(error, "Failed to load identities").message);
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

      {/* Filters */}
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

      {/* Table */}
      {query.isLoading ? (
        <div className="h-56 animate-pulse rounded-2xl border border-forge-border bg-forge-obsidian/60" />
      ) : query.isError ? (
        <div
          role="alert"
          className="rounded-2xl border border-crimson-500/40 bg-crimson-500/10 p-6 text-sm text-crimson-400"
        >
          {(query.error as Error).message}
        </div>
      ) : (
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
              {(query.data?.items ?? []).map((id) => (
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
                        onClick={() => setEditingRoles(id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-forge-border bg-forge-void/70 px-2.5 py-1.5 text-xs font-medium text-mithril-100 transition hover:border-ember-400/50 hover:text-ember-300"
                      >
                        <UserCog className="h-3.5 w-3.5" />
                        Roles
                      </button>
                      {id.status === "active" && (
                        <button
                          type="button"
                          onClick={() => setDeactivating(id)}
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
      )}

      {showCreate && (
        <CreateIdentityModal
          onClose={() => setShowCreate(false)}
          onCreated={(created) => {
            void queryClient.invalidateQueries({ queryKey: ["identities"] });
            pushToast("success", "Identity onboarded", `${created.display_name} created`);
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
        <DeactivateDialog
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
