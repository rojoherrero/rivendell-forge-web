import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Hammer, RefreshCw, Search, Sparkles, X } from "lucide-react";
import {
  extractApiError,
  smithsClient,
  type Availability,
  type Rank,
  type Smith,
  type Specialty,
} from "../api/client";
import { useAuth } from "../auth/AuthContext";
import {
  ALL_AVAILABILITIES,
  ALL_RANKS,
  ALL_SPECIALTIES,
  AvailabilityBadge,
  RankBadge,
  SPECIALTY_LABELS,
  SpecialtyBadge,
  StatusBadge,
} from "../components/Badges";
import { useToast } from "../components/ToastContext";

function SmithDetailDrawer({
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
        throw new Error(extractApiError(error, "Failed to update smith profile").message);
      }
      return data;
    },
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ["smiths"] });
      void queryClient.invalidateQueries({ queryKey: ["my-smith"] });
      pushToast("success", "Smith profile updated", `${updated.display_name} (${updated.rank})`);
      onClose();
    },
    onError: (err: Error) => {
      setFormError(err.message);
    },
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
    onError: (err: Error) => {
      setFormError(err.message);
    },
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
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Smith details for ${smith.display_name}`}
    >
      <div className="flex h-full w-full max-w-lg flex-col border-l border-forge-border bg-forge-obsidian shadow-2xl">
        <div className="flex items-start justify-between border-b border-forge-border px-6 py-5">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-xl font-semibold text-mithril-50">
                {smith.display_name}
              </h2>
              <StatusBadge status={smith.active} />
            </div>
            <p className="mt-1 font-mono text-xs text-mithril-300">
              {smith.email || smith.identity_id}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-mithril-400 transition hover:bg-forge-slate hover:text-mithril-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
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

          {/* Availability section */}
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
                Only stewards, master smiths, or the smith themselves can change availability.
              </p>
            )}
          </section>

          {/* Profile enrichment form or read-only summary */}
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
          )}

          <div className="border-t border-forge-border/70 pt-4 font-mono text-[11px] text-mithril-500">
            <p>identity_id: {smith.identity_id}</p>
            <p>updated_at: {new Date(smith.updated_at).toLocaleString()}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SmithsPage() {
  const [activeFilter, setActiveFilter] = useState<"all" | "active" | "inactive">(
    "active",
  );
  const [rankFilter, setRankFilter] = useState<Rank | "">("");
  const [availabilityFilter, setAvailabilityFilter] = useState<Availability | "">("");
  const [specialtyFilter, setSpecialtyFilter] = useState<Specialty | "">("");
  const [search, setSearch] = useState("");
  const [selectedSmith, setSelectedSmith] = useState<Smith | null>(null);

  const query = useQuery({
    queryKey: [
      "smiths",
      { activeFilter, rankFilter, availabilityFilter, specialtyFilter },
    ],
    queryFn: async () => {
      const { data, error } = await smithsClient.GET("/v1/smiths", {
        params: {
          query: {
            active:
              activeFilter === "all"
                ? undefined
                : activeFilter === "active",
            rank: rankFilter || undefined,
            availability: availabilityFilter || undefined,
            specialty: specialtyFilter || undefined,
            limit: 100,
            offset: 0,
          },
        },
      });
      if (error || !data) {
        throw new Error(extractApiError(error, "Failed to load smiths roster").message);
      }
      return data;
    },
  });

  const filteredItems = (query.data?.items ?? []).filter((s) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      s.display_name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.bio.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-widest text-ember-400 uppercase">
            Workforce Registry
          </p>
          <h2 className="mt-1 font-display text-3xl font-semibold tracking-wide text-mithril-50">
            Forge Roster
          </h2>
          <p className="mt-1 text-sm text-mithril-300">
            Browse Rivendell artisans, inspect specialties, and coordinate availability.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void query.refetch()}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-forge-border bg-forge-obsidian px-3.5 py-2 text-xs font-medium text-mithril-100 transition hover:border-ember-500/50 hover:text-ember-300 sm:self-auto"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${query.isFetching ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-forge-border bg-forge-obsidian/80 p-4 backdrop-blur-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-mithril-500" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search smith name, email, or bio..."
              className="w-full rounded-xl border border-forge-border bg-forge-void/80 py-2 pr-3 pl-9 text-sm text-mithril-50 placeholder:text-mithril-500 focus:border-ember-400 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={activeFilter}
            onChange={(e) =>
              setActiveFilter(e.target.value as "all" | "active" | "inactive")
            }
            className="rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 text-sm text-mithril-100 focus:border-ember-400 focus:outline-none"
          >
            <option value="active">Active Smiths</option>
            <option value="all">All Statuses</option>
            <option value="inactive">Inactive Only</option>
          </select>

          <select
            aria-label="Filter by rank"
            value={rankFilter}
            onChange={(e) => setRankFilter(e.target.value as Rank | "")}
            className="rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 text-sm text-mithril-100 focus:border-ember-400 focus:outline-none"
          >
            <option value="">All Ranks</option>
            {ALL_RANKS.map((r) => (
              <option key={r} value={r}>
                {r.charAt(0).toUpperCase() + r.slice(1)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by availability"
            value={availabilityFilter}
            onChange={(e) =>
              setAvailabilityFilter(e.target.value as Availability | "")
            }
            className="rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 text-sm text-mithril-100 focus:border-ember-400 focus:outline-none"
          >
            <option value="">Any Availability</option>
            {ALL_AVAILABILITIES.map((av) => (
              <option key={av} value={av}>
                {av.charAt(0).toUpperCase() + av.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-forge-border/60 pt-3">
          <span className="mr-1 text-xs text-mithril-500">Specialty:</span>
          <button
            type="button"
            onClick={() => setSpecialtyFilter("")}
            className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
              specialtyFilter === ""
                ? "border-ember-400/60 bg-ember-500/15 text-ember-300"
                : "border-forge-border bg-forge-void/50 text-mithril-300 hover:text-mithril-50"
            }`}
          >
            All
          </button>
          {ALL_SPECIALTIES.map((spec) => (
            <button
              key={spec}
              type="button"
              onClick={() =>
                setSpecialtyFilter((prev) => (prev === spec ? "" : spec))
              }
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                specialtyFilter === spec
                  ? "border-ember-400/60 bg-ember-500/15 text-ember-300"
                  : "border-forge-border bg-forge-void/50 text-mithril-300 hover:text-mithril-50"
              }`}
            >
              {SPECIALTY_LABELS[spec]}
            </button>
          ))}
        </div>
      </div>

      {/* Roster Grid */}
      {query.isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-48 animate-pulse rounded-2xl border border-forge-border bg-forge-obsidian/60"
            />
          ))}
        </div>
      ) : query.isError ? (
        <div
          role="alert"
          className="rounded-2xl border border-crimson-500/40 bg-crimson-500/10 p-6 text-sm text-crimson-400"
        >
          {(query.error as Error).message}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-forge-border bg-forge-obsidian/40 px-6 py-16 text-center">
          <Hammer className="mb-3 h-8 w-8 text-mithril-500" />
          <p className="font-display text-lg text-mithril-100">
            No smiths match the current filters
          </p>
          <p className="mt-1 max-w-md text-sm text-mithril-300">
            Try clearing filters, or onboard a new identity with the{" "}
            <span className="font-mono text-ember-300">smith</span> role in the
            Steward Console.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((smith) => (
            <button
              key={smith.identity_id}
              type="button"
              onClick={() => setSelectedSmith(smith)}
              className="group flex flex-col justify-between rounded-2xl border border-forge-border bg-forge-obsidian/85 p-5 text-left transition hover:-translate-y-0.5 hover:border-ember-500/50 hover:shadow-xl hover:shadow-black/30"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-lg font-semibold text-mithril-50 transition group-hover:text-ember-300">
                      {smith.display_name}
                    </h3>
                    <p className="truncate font-mono text-xs text-mithril-500">
                      {smith.email || "Provisioned via role update"}
                    </p>
                  </div>
                  <AvailabilityBadge availability={smith.availability} />
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <RankBadge rank={smith.rank} />
                  {!smith.active && <StatusBadge status={false} />}
                </div>

                <p className="mt-3 line-clamp-2 text-sm text-mithril-300">
                  {smith.bio || "Artisan of the Rivendell Forge."}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5 border-t border-forge-border/60 pt-3">
                {smith.specialties.length > 0 ? (
                  smith.specialties.map((spec) => (
                    <SpecialtyBadge key={spec} specialty={spec} />
                  ))
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs text-mithril-500">
                    <Sparkles className="h-3 w-3" />
                    Awaiting profile enrichment
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {selectedSmith && (
        <SmithDetailDrawer
          smith={selectedSmith}
          onClose={() => setSelectedSmith(null)}
        />
      )}
    </div>
  );
}
