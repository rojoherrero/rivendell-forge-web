import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Flame, Shield, User } from "lucide-react";
import { extractApiError, smithsClient, type Availability } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import {
  ALL_AVAILABILITIES,
  AvailabilityBadge,
  RankBadge,
  RoleBadge,
  SpecialtyBadge,
  StatusBadge,
} from "../components/Badges";
import { useToast } from "../components/ToastContext";

export function WorkbenchPage() {
  const { user, isWorker, isSteward } = useAuth();
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const mySmithQuery = useQuery({
    queryKey: ["my-smith"],
    enabled: isWorker,
    queryFn: async () => {
      const { data, error } = await smithsClient.GET("/v1/smiths/me");
      if (error || !data) {
        throw new Error(
          extractApiError(error, "Could not load your smith workbench profile").message,
        );
      }
      return data;
    },
  });

  const availabilityMutation = useMutation({
    mutationFn: async (next: Availability) => {
      if (!user) throw new Error("Not authenticated");
      const { data, error } = await smithsClient.PUT(
        "/v1/smiths/{identity_id}/availability",
        {
          params: { path: { identity_id: user.id } },
          body: { availability: next },
        },
      );
      if (error || !data) {
        throw new Error(
          extractApiError(error, "Failed to update availability").message,
        );
      }
      return data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(["my-smith"], updated);
      void queryClient.invalidateQueries({ queryKey: ["smiths"] });
      pushToast(
        "success",
        "Workbench status updated",
        `Availability set to ${updated.availability}`,
      );
    },
    onError: (err: Error) => {
      pushToast("error", "Could not update availability", err.message);
    },
  });

  if (!user) return null;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-widest text-ember-400 uppercase">
          Personal Station
        </p>
        <h2 className="mt-1 font-display text-3xl font-semibold tracking-wide text-mithril-50">
          My Workbench
        </h2>
        <p className="mt-1 text-sm text-mithril-300">
          Your Rivendell identity and live forge availability.
        </p>
      </div>

      {/* Identity Summary Card */}
      <section className="rounded-2xl border border-forge-border bg-forge-obsidian/85 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-ember-500/35 bg-forge-slate text-ember-300">
              <User className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display text-xl font-semibold text-mithril-50">
                {user.display_name}
              </h3>
              <p className="font-mono text-xs text-mithril-300">{user.email}</p>
            </div>
          </div>
          <StatusBadge status={user.status} />
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {user.roles.map((r) => (
            <RoleBadge key={r} role={r} />
          ))}
        </div>

        <div className="mt-4 font-mono text-[11px] text-mithril-500">
          identity_id: {user.id}
        </div>
      </section>

      {/* Worker Workbench or Non-Worker Guide */}
      {isWorker ? (
        <section className="rounded-2xl border border-forge-border bg-forge-obsidian/85 p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <Flame className="h-5 w-5 text-ember-400" />
            <h3 className="font-display text-lg font-semibold text-mithril-50">
              Forge Profile & Availability
            </h3>
          </div>

          {mySmithQuery.isLoading ? (
            <div className="h-32 animate-pulse rounded-xl bg-forge-slate/50" />
          ) : mySmithQuery.isError ? (
            <div
              role="alert"
              className="rounded-xl border border-ember-500/35 bg-ember-500/10 p-4 text-sm text-ember-300"
            >
              {(mySmithQuery.error as Error).message}
            </div>
          ) : mySmithQuery.data ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <RankBadge rank={mySmithQuery.data.rank} />
                <AvailabilityBadge availability={mySmithQuery.data.availability} />
              </div>

              <div>
                <p className="mb-2.5 text-xs font-medium tracking-wide text-mithril-300 uppercase">
                  One-Click Availability Switcher
                </p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {ALL_AVAILABILITIES.map((av) => {
                    const active = mySmithQuery.data?.availability === av;
                    return (
                      <button
                        key={av}
                        type="button"
                        disabled={
                          availabilityMutation.isPending || !mySmithQuery.data?.active
                        }
                        onClick={() => availabilityMutation.mutate(av)}
                        className={`rounded-xl border px-4 py-3 text-sm font-medium capitalize transition ${
                          active
                            ? "border-ember-400 bg-ember-500/18 text-ember-300 shadow-lg shadow-ember-500/10"
                            : "border-forge-border bg-forge-void/70 text-mithril-300 hover:border-mithril-500 hover:text-mithril-50"
                        }`}
                      >
                        {av}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium tracking-wide text-mithril-300 uppercase">
                  Craft Specialties
                </p>
                <div className="flex flex-wrap gap-2">
                  {mySmithQuery.data.specialties.length > 0 ? (
                    mySmithQuery.data.specialties.map((s) => (
                      <SpecialtyBadge key={s} specialty={s} />
                    ))
                  ) : (
                    <span className="text-sm text-mithril-500">
                      Ask a Steward or Master Smith to record your forge specialties.
                    </span>
                  )}
                </div>
              </div>

              {mySmithQuery.data.bio && (
                <div>
                  <p className="mb-1.5 text-xs font-medium tracking-wide text-mithril-300 uppercase">
                    Bio
                  </p>
                  <p className="text-sm leading-relaxed text-mithril-100">
                    {mySmithQuery.data.bio}
                  </p>
                </div>
              )}
            </div>
          ) : null}
        </section>
      ) : (
        <section className="rounded-2xl border border-forge-border bg-forge-obsidian/70 p-6">
          <div className="flex items-start gap-3">
            <Shield className="mt-0.5 h-5 w-5 text-ember-400" />
            <div>
              <h3 className="font-display text-lg font-semibold text-mithril-50">
                {isSteward ? "Steward Oversight Account" : "Patron Account"}
              </h3>
              <p className="mt-1 text-sm text-mithril-300">
                Your account does not hold a forge worker role (`smith` or `master_smith`),
                so no workshop bench is provisioned for you.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  to="/smiths"
                  className="inline-flex items-center gap-2 rounded-xl border border-forge-border bg-forge-slate px-4 py-2 text-xs font-medium text-mithril-100 transition hover:border-ember-400/60 hover:text-ember-300"
                >
                  Browse Forge Roster
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {isSteward && (
                  <Link
                    to="/admin/identities"
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-ember-500 to-ember-400 px-4 py-2 text-xs font-semibold text-forge-void transition hover:brightness-110"
                  >
                    Open Steward Console
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
