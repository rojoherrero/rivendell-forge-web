import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Hammer, RefreshCw } from "lucide-react";
import {
  extractApiError,
  smithsClient,
  type Availability,
  type Rank,
  type Smith,
  type Specialty,
} from "../api/client";
import { SmithCard } from "../features/smiths/SmithCard";
import { SmithDetailDrawer } from "../features/smiths/SmithDetailDrawer";
import {
  SmithFilters,
  type SmithActiveFilter,
} from "../features/smiths/SmithFilters";

function SmithsRosterGrid({
  isLoading,
  isError,
  errorMessage,
  items,
  onSelect,
}: {
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  items: Smith[];
  onSelect: (smith: Smith) => void;
}) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-48 animate-pulse rounded-2xl border border-forge-border bg-forge-obsidian/60"
          />
        ))}
      </div>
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

  if (items.length === 0) {
    return (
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
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {items.map((smith) => (
        <SmithCard key={smith.identity_id} smith={smith} onSelect={onSelect} />
      ))}
    </div>
  );
}

export function SmithsPage() {
  const [activeFilter, setActiveFilter] = useState<SmithActiveFilter>("active");
  const [rankFilter, setRankFilter] = useState<Rank | "">("");
  const [availabilityFilter, setAvailabilityFilter] = useState<Availability | "">(
    "",
  );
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
        throw new Error(
          extractApiError(error, "Failed to load smiths roster").message,
        );
      }
      return data;
    },
  });

  const allItems = query.data?.items ?? [];
  const queryText = search.trim().toLowerCase();
  const filteredItems = queryText
    ? allItems.filter(
        (s) =>
          s.display_name.toLowerCase().includes(queryText) ||
          s.email.toLowerCase().includes(queryText) ||
          s.bio.toLowerCase().includes(queryText),
      )
    : allItems;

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
            Browse Rivendell artisans, inspect specialties, and coordinate
            availability.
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

      <SmithFilters
        search={search}
        onSearchChange={setSearch}
        activeFilter={activeFilter}
        onActiveFilterChange={setActiveFilter}
        rankFilter={rankFilter}
        onRankFilterChange={setRankFilter}
        availabilityFilter={availabilityFilter}
        onAvailabilityFilterChange={setAvailabilityFilter}
        specialtyFilter={specialtyFilter}
        onSpecialtyFilterChange={setSpecialtyFilter}
      />

      <SmithsRosterGrid
        isLoading={query.isLoading}
        isError={query.isError}
        errorMessage={query.error instanceof Error ? query.error.message : undefined}
        items={filteredItems}
        onSelect={setSelectedSmith}
      />

      {selectedSmith && (
        <SmithDetailDrawer
          smith={selectedSmith}
          onClose={() => setSelectedSmith(null)}
        />
      )}
    </div>
  );
}
