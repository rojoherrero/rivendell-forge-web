import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { ShieldAlert } from "lucide-react";
import {
  extractApiError,
  identityClient,
  type Identity,
  type Role,
} from "../../api/client";
import { ALL_ROLES } from "../../components/Badges";
import { ModalShell } from "../../components/ModalShell";

export interface EditRolesModalProps {
  identity: Identity;
  onClose: () => void;
  onUpdated: (updated: Identity, prevRoles: Role[]) => void;
}

export function EditRolesModal({
  identity,
  onClose,
  onUpdated,
}: EditRolesModalProps) {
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
    onError: (err: Error) => setError(err.message),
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
    <ModalShell
      ariaLabel={`Edit roles for ${identity.display_name}`}
      title="Manage Roles"
      subtitle={`${identity.display_name} (${identity.email})`}
      onClose={onClose}
    >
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
    </ModalShell>
  );
}
