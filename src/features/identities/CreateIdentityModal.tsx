import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  extractApiError,
  identityClient,
  type Identity,
  type Role,
} from "../../api/client";
import { ALL_ROLES } from "../../components/Badges";
import { ModalShell } from "../../components/ModalShell";

export interface CreateIdentityModalProps {
  onClose: () => void;
  onCreated: (created: Identity) => void;
}

export function CreateIdentityModal({
  onClose,
  onCreated,
}: CreateIdentityModalProps) {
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
      setError("Select at least one RBAC role.");
      return;
    }
    setError(null);
    createMutation.mutate();
  }

  return (
    <ModalShell
      ariaLabel="Onboard new identity"
      title="Onboard New Identity"
      onClose={onClose}
    >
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
    </ModalShell>
  );
}
