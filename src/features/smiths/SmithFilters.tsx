import { Search } from "lucide-react";
import type { Availability, Rank, Specialty } from "../../api/client";
import {
  ALL_AVAILABILITIES,
  ALL_RANKS,
  ALL_SPECIALTIES,
  SPECIALTY_LABELS,
} from "../../components/Badges";

export type SmithActiveFilter = "all" | "active" | "inactive";

export interface SmithFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  activeFilter: SmithActiveFilter;
  onActiveFilterChange: (value: SmithActiveFilter) => void;
  rankFilter: Rank | "";
  onRankFilterChange: (value: Rank | "") => void;
  availabilityFilter: Availability | "";
  onAvailabilityFilterChange: (value: Availability | "") => void;
  specialtyFilter: Specialty | "";
  onSpecialtyFilterChange: (value: Specialty | "") => void;
}

export function SmithFilters({
  search,
  onSearchChange,
  activeFilter,
  onActiveFilterChange,
  rankFilter,
  onRankFilterChange,
  availabilityFilter,
  onAvailabilityFilterChange,
  specialtyFilter,
  onSpecialtyFilterChange,
}: SmithFiltersProps) {
  return (
    <div className="rounded-2xl border border-forge-border bg-forge-obsidian/80 p-4 backdrop-blur-sm">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-mithril-500" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search smith name, email, or bio..."
            className="w-full rounded-xl border border-forge-border bg-forge-void/80 py-2 pr-3 pl-9 text-sm text-mithril-50 placeholder:text-mithril-500 focus:border-ember-400 focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={activeFilter}
          onChange={(e) =>
            onActiveFilterChange(e.target.value as SmithActiveFilter)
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
          onChange={(e) => onRankFilterChange(e.target.value as Rank | "")}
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
            onAvailabilityFilterChange(e.target.value as Availability | "")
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
          onClick={() => onSpecialtyFilterChange("")}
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
              onSpecialtyFilterChange(specialtyFilter === spec ? "" : spec)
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
  );
}
