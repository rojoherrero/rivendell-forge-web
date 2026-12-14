import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { ShieldAlert } from "lucide-react";
import {
  extractApiError,
  identityClient,
  type Identity,
} from "../../api/client";
import { ModalShell } from "../../components/ModalShell";

export interface DeactivateIdentityModalProps {
  identity: Identity;
  onClose: () => void;
  onDeactivated: (updated: Identity) => void;
}

export function DeactivateIdentityModal({
  identity,
  onClose,
  onDeactivated,
}: DeactivateIdentityModalProps) {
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
    onError: (err: Error) => setError(err.message),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    deactivateMutation.mutate();
  }

  return (
    <ModalShell
      ariaLabel={`Deactivate ${identity.display_name}`}
      title="Deactivate Identity"
      variant="danger"
      onClose={onClose}
    >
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
    </ModalShell>
  );
}
