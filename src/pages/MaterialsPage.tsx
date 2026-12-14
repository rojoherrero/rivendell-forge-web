import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Gem, Lock, Plus, RefreshCw } from "lucide-react";
import {
  extractApiError,
  materialsClient,
  type Material,
  type MaterialCategory,
  type MaterialRarity,
} from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { CreateMaterialModal } from "../features/materials/CreateMaterialModal";
import { MaterialCard } from "../features/materials/MaterialCard";
import { MaterialDetailDrawer } from "../features/materials/MaterialDetailDrawer";
import { MaterialFilters } from "../features/materials/MaterialFilters";
import { ReservationsTable } from "../features/materials/ReservationsTable";

function MaterialsCatalogGrid({
  isLoading,
  isError,
  errorMessage,
  items,
  onSelect,
}: {
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  items: Material[];
  onSelect: (material: Material) => void;
}) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-44 animate-pulse rounded-2xl border border-forge-border bg-forge-obsidian/60"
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
        <Gem className="mb-3 h-8 w-8 text-mithril-500" />
        <p className="font-display text-lg text-mithril-100">
          No materials found
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {items.map((mat) => (
        <MaterialCard key={mat.id} material={mat} onSelect={onSelect} />
      ))}
    </div>
  );
}

export function MaterialsPage() {
  const { canManageProfiles, isSteward, isWorker } = useAuth();
  const isStaff = isSteward || isWorker;

  const [tab, setTab] = useState<"catalog" | "reservations">("catalog");
  const [categoryFilter, setCategoryFilter] = useState<MaterialCategory | "">("");
  const [rarityFilter, setRarityFilter] = useState<MaterialRarity | "">("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);

  const materialsQuery = useQuery({
    queryKey: ["materials", { categoryFilter, rarityFilter, lowStockOnly }],
    queryFn: async () => {
      const { data, error } = await materialsClient.GET("/v1/materials", {
        params: {
          query: {
            category: categoryFilter || undefined,
            rarity: rarityFilter || undefined,
            low_stock: lowStockOnly ? true : undefined,
            limit: 100,
            offset: 0,
          },
        },
      });
      if (error || !data) {
        throw new Error(
          extractApiError(error, "Failed to load materials vault").message,
        );
      }
      return data;
    },
  });

  const reservationsQuery = useQuery({
    queryKey: ["material-reservations"],
    enabled: isStaff && tab === "reservations",
    queryFn: async () => {
      const { data, error } = await materialsClient.GET(
        "/v1/materials/reservations",
        { params: { query: { limit: 100, offset: 0 } } },
      );
      if (error || !data) {
        throw new Error(
          extractApiError(error, "Failed to load reservations").message,
        );
      }
      return data;
    },
  });

  const allItems = materialsQuery.data?.items ?? [];
  const queryText = search.trim().toLowerCase();
  const items = queryText
    ? allItems.filter(
        (m) =>
          m.name.toLowerCase().includes(queryText) ||
          m.code.toLowerCase().includes(queryText) ||
          m.notes.toLowerCase().includes(queryText),
      )
    : allItems;
  const lowStockCount = allItems.filter((m) => m.low_stock).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-widest text-ember-400 uppercase">
            Raw Stock Ledger · Swift + gRPC
          </p>
          <h2 className="mt-1 font-display text-3xl font-semibold tracking-wide text-mithril-50">
            Materials Vault
          </h2>
          <p className="mt-1 text-sm text-mithril-300">
            Scarce ingots, elven timber, gems, and atomic commission reservations.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {lowStockCount > 0 && (
            <button
              type="button"
              onClick={() => setLowStockOnly((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-ember-400/50 bg-ember-500/15 px-3 py-2 text-xs font-medium text-ember-300"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              {lowStockCount} Low Stock
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              void materialsQuery.refetch();
              if (tab === "reservations") void reservationsQuery.refetch();
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-forge-border bg-forge-obsidian px-3.5 py-2 text-xs font-medium text-mithril-100 hover:border-ember-500/50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${materialsQuery.isFetching ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
          {canManageProfiles && (
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-ember-500 to-ember-400 px-4 py-2 text-xs font-semibold text-forge-void shadow-lg shadow-ember-500/15 hover:brightness-110"
            >
              <Plus className="h-4 w-4" />
              Register Material
            </button>
          )}
        </div>
      </div>

      {isStaff && (
        <div className="flex gap-2 border-b border-forge-border pb-2">
          <button
            type="button"
            onClick={() => setTab("catalog")}
            className={`rounded-xl px-4 py-2 text-xs font-semibold tracking-wide transition ${
              tab === "catalog"
                ? "border border-ember-500/40 bg-ember-500/15 text-ember-300"
                : "text-mithril-300 hover:text-mithril-50"
            }`}
          >
            Stock Catalog
          </button>
          <button
            type="button"
            onClick={() => setTab("reservations")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold tracking-wide transition ${
              tab === "reservations"
                ? "border border-ember-500/40 bg-ember-500/15 text-ember-300"
                : "text-mithril-300 hover:text-mithril-50"
            }`}
          >
            <Lock className="h-3.5 w-3.5" />
            Reservations
          </button>
        </div>
      )}

      {tab === "catalog" ? (
        <>
          <MaterialFilters
            search={search}
            onSearchChange={setSearch}
            categoryFilter={categoryFilter}
            onCategoryChange={setCategoryFilter}
            rarityFilter={rarityFilter}
            onRarityChange={setRarityFilter}
          />
          <MaterialsCatalogGrid
            isLoading={materialsQuery.isLoading}
            isError={materialsQuery.isError}
            errorMessage={
              materialsQuery.error instanceof Error
                ? materialsQuery.error.message
                : undefined
            }
            items={items}
            onSelect={setSelectedMaterial}
          />
        </>
      ) : (
        <ReservationsTable
          isLoading={reservationsQuery.isLoading}
          reservations={reservationsQuery.data?.items ?? []}
        />
      )}

      {showCreate && (
        <CreateMaterialModal onClose={() => setShowCreate(false)} />
      )}
      {selectedMaterial && (
        <MaterialDetailDrawer
          material={selectedMaterial}
          onClose={() => setSelectedMaterial(null)}
        />
      )}
    </div>
  );
}
