import { Search } from "lucide-react";
import type { MaterialCategory, MaterialRarity } from "../../api/client";
import { MATERIAL_CATEGORIES, MATERIAL_RARITIES } from "./constants";

export interface MaterialFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  categoryFilter: MaterialCategory | "";
  onCategoryChange: (value: MaterialCategory | "") => void;
  rarityFilter: MaterialRarity | "";
  onRarityChange: (value: MaterialRarity | "") => void;
}

export function MaterialFilters({
  search,
  onSearchChange,
  categoryFilter,
  onCategoryChange,
  rarityFilter,
  onRarityChange,
}: MaterialFiltersProps) {
  return (
    <div className="grid grid-cols-1 gap-3 rounded-2xl border border-forge-border bg-forge-obsidian/80 p-4 md:grid-cols-4">
      <div className="relative md:col-span-2">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-mithril-500" />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search mithril, star-iron, mallorn..."
          className="w-full rounded-xl border border-forge-border bg-forge-void/80 py-2 pr-3 pl-9 text-sm text-mithril-50 placeholder:text-mithril-500 focus:border-ember-400 focus:outline-none"
        />
      </div>

      <select
        aria-label="Filter by category"
        value={categoryFilter}
        onChange={(e) =>
          onCategoryChange(e.target.value as MaterialCategory | "")
        }
        className="rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 text-sm text-mithril-100"
      >
        <option value="">All Categories</option>
        {MATERIAL_CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {c.charAt(0).toUpperCase() + c.slice(1)}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter by rarity"
        value={rarityFilter}
        onChange={(e) => onRarityChange(e.target.value as MaterialRarity | "")}
        className="rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 text-sm text-mithril-100"
      >
        <option value="">All Rarities</option>
        {MATERIAL_RARITIES.map((r) => (
          <option key={r} value={r}>
            {r.charAt(0).toUpperCase() + r.slice(1)}
          </option>
        ))}
      </select>
    </div>
  );
}
