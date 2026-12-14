import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  extractApiError,
  smithsClient,
  type Availability,
  type Rank,
  type Smith,
  type Specialty,
} from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import {
  ALL_AVAILABILITIES,
  ALL_RANKS,
  ALL_SPECIALTIES,
  AvailabilityBadge,
  RankBadge,
  SPECIALTY_LABELS,
  SpecialtyBadge,
  StatusBadge,
} from "../../components/Badges";
import { DrawerShell } from "../../components/DrawerShell";
import { useToast } from "../../components/ToastContext";

function SmithReadOnlySummary({ smith }: { smith: Smith }) {
  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-medium tracking-wide text-mithril-500 uppercase">
          Forge Rank
        </p>
        <div className="mt-1.5">
          <RankBadge rank={smith.rank} />
        </div>
      </div>
      <div>
        <p className="text-xs font-medium tracking-wide text-mithril-500 uppercase">
          Specialties
        </p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {smith.specialties.length > 0 ? (
            smith.specialties.map((s) => (
              <SpecialtyBadge key={s} specialty={s} />
            ))
          ) : (
            <span className="text-xs text-mithril-500">
              No specialties recorded yet.
            </span>
          )}
        </div>
      </div>
      <div>
        <p className="text-xs font-medium tracking-wide text-mithril-500 uppercase">
          Bio
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-mithril-100">
          {smith.bio || "No artisan notes yet."}
        </p>
      </div>
    </div>
  );
}

export function SmithDetailDrawer({
  smith,
  onClose,
}: {
  smith: Smith;
  onClose: () => void;
}) {
  const { user, canManageProfiles, isWorker } = useAuth();
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const canEditProfile = canManageProfiles && smith.active;
  const canEditAvailability =
    smith.active &&
    (canManageProfiles || (isWorker && user?.id === smith.identity_id));

  const [displayName, setDisplayName] = useState(smith.display_name);
  const [rank, setRank] = useState<Rank>(smith.rank);
  const [specialties, setSpecialties] = useState<Specialty[]>(smith.specialties);
  const [bio, setBio] = useState(smith.bio);
  const [availability, setAvailability] = useState<Availability>(
    smith.availability,
  );
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setDisplayName(smith.display_name);
    setRank(smith.rank);
    setSpecialties(smith.specialties);
    setBio(smith.bio);
    setAvailability(smith.availability);
    setFormError(null);
  }, [smith]);

  const updateProfileMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await smithsClient.PATCH("/v1/smiths/{identity_id}", {
        params: { path: { identity_id: smith.identity_id } },
        body: {
          display_name: displayName.trim(),
          rank,
          specialties,
          bio,
        },
      });
      if (error || !data) {
        throw new Error(
          extractApiError(error, "Failed to update smith profile").message,
        );
      }
      return data;
    },
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ["smiths"] });
      void queryClient.invalidateQueries({ queryKey: ["my-smith"] });
      pushToast(
        "success",
        "Smith profile updated",
        `${updated.display_name} (${updated.rank})`,
      );
      onClose();
    },
    onError: (err: Error) => setFormError(err.message),
  });

  const updateAvailabilityMutation = useMutation({
    mutationFn: async (next: Availability) => {
      const { data, error } = await smithsClient.PUT(
        "/v1/smiths/{identity_id}/availability",
        {
          params: { path: { identity_id: smith.identity_id } },
          body: { availability: next },
        },
      );
      if (error || !data) {
        throw new Error(
          extractApiError(error, "Failed to update smith availability").message,
        );
      }
      return data;
    },
    onSuccess: (updated) => {
      setAvailability(updated.availability);
      void queryClient.invalidateQueries({ queryKey: ["smiths"] });
      void queryClient.invalidateQueries({ queryKey: ["my-smith"] });
      pushToast(
        "success",
        "Availability updated",
        `${updated.display_name} is now ${updated.availability}`,
      );
    },
    onError: (err: Error) => setFormError(err.message),
  });

  function toggleSpecialty(spec: Specialty) {
    setSpecialties((prev) =>
      prev.includes(spec) ? prev.filter((s) => s !== spec) : [...prev, spec],
    );
  }

  function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    updateProfileMutation.mutate();
  }

  return (
    <DrawerShell
      ariaLabel={`Smith details for ${smith.display_name}`}
      title={smith.display_name}
      titleAdornment={<StatusBadge status={smith.active} />}
      subtitle={smith.email || smith.identity_id}
      onClose={onClose}
    >
      {!smith.active && (
        <div className="rounded-xl border border-crimson-500/35 bg-crimson-500/10 px-4 py-3 text-xs text-crimson-400">
          This smith is deactivated and read-only. Re-assign a worker role in the
          Steward Console to reactivate them.
        </div>
      )}

      {formError && (
        <div
          role="alert"
          className="rounded-xl border border-crimson-500/40 bg-crimson-500/10 px-4 py-3 text-sm text-crimson-400"
        >
          {formError}
        </div>
      )}

      <section className="rounded-xl border border-forge-border bg-forge-slate/50 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-semibold tracking-wider text-mithril-300 uppercase">
            Workshop Availability
          </h3>
          <AvailabilityBadge availability={availability} />
        </div>
        {canEditAvailability ? (
          <div className="grid grid-cols-2 gap-2">
            {ALL_AVAILABILITIES.map((av) => (
              <button
                key={av}
                type="button"
                disabled={updateAvailabilityMutation.isPending}
                onClick={() => updateAvailabilityMutation.mutate(av)}
                className={`rounded-lg border px-3 py-2 text-xs font-medium capitalize transition ${
                  availability === av
                    ? "border-ember-400/60 bg-ember-500/15 text-ember-300"
                    : "border-forge-border bg-forge-void/70 text-mithril-300 hover:border-mithril-500 hover:text-mithril-50"
                }`}
              >
                {av}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-mithril-500">
            Only stewards, master smiths, or the smith themselves can change
            availability.
          </p>
        )}
      </section>

      {canEditProfile ? (
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label
              htmlFor="smith-display-name"
              className="mb-1.5 block text-xs font-medium tracking-wide text-mithril-300 uppercase"
            >
              Display Name
            </label>
            <input
              id="smith-display-name"
              type="text"
              required
              maxLength={120}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-3.5 py-2 text-sm text-mithril-50 focus:border-ember-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="smith-rank"
              className="mb-1.5 block text-xs font-medium tracking-wide text-mithril-300 uppercase"
            >
              Forge Rank
            </label>
            <select
              id="smith-rank"
              value={rank}
              onChange={(e) => setRank(e.target.value as Rank)}
              className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-3.5 py-2 text-sm text-mithril-50 focus:border-ember-400 focus:outline-none"
            >
              {ALL_RANKS.map((r) => (
                <option key={r} value={r}>
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="mb-2 block text-xs font-medium tracking-wide text-mithril-300 uppercase">
              Craft Specialties
            </span>
            <div className="flex flex-wrap gap-2">
              {ALL_SPECIALTIES.map((spec) => {
                const active = specialties.includes(spec);
                return (
                  <button
                    key={spec}
                    type="button"
                    onClick={() => toggleSpecialty(spec)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? "border-ember-400/60 bg-ember-500/15 text-ember-300"
                        : "border-forge-border bg-forge-void/70 text-mithril-300 hover:border-mithril-500"
                    }`}
                  >
                    {SPECIALTY_LABELS[spec]}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="smith-bio"
              className="mb-1.5 block text-xs font-medium tracking-wide text-mithril-300 uppercase"
            >
              Artisan Lore & Bio
            </label>
            <textarea
              id="smith-bio"
              rows={4}
              maxLength={500}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Notable works, mastery of mithril or runes..."
              className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-3.5 py-2 text-sm text-mithril-50 placeholder:text-mithril-500 focus:border-ember-400 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-forge-border px-4 py-2 text-sm font-medium text-mithril-300 transition hover:text-mithril-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updateProfileMutation.isPending}
              className="rounded-xl bg-gradient-to-r from-ember-500 to-ember-400 px-4 py-2 text-sm font-semibold text-forge-void transition hover:brightness-110 disabled:opacity-60"
            >
              {updateProfileMutation.isPending ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      ) : (
        <SmithReadOnlySummary smith={smith} />
      )}

      <div className="border-t border-forge-border/70 pt-4 font-mono text-[11px] text-mithril-500">
        <p>identity_id: {smith.identity_id}</p>
        <p>updated_at: {new Date(smith.updated_at).toLocaleString()}</p>
      </div>
    </DrawerShell>
  );
}
