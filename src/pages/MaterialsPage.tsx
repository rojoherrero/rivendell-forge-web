import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowDownUp,
  Gem,
  Lock,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import {
  extractApiError,
  materialsClient,
  type Material,
  type MaterialCategory,
  type MaterialRarity,
  type MaterialUnit,
} from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { useToast } from "../components/ToastContext";

const CATEGORIES: MaterialCategory[] = ["metal", "wood", "gem", "reagent"];
const UNITS: MaterialUnit[] = ["ingot", "bar", "plank", "gram", "shard"];
const RARITIES: MaterialRarity[] = ["common", "rare", "legendary"];

const RARITY_BADGE: Record<MaterialRarity, string> = {
  legendary: "border-ember-400/50 bg-ember-500/15 text-ember-300",
  rare: "border-purple-400/40 bg-purple-500/15 text-purple-200",
  common: "border-forge-border bg-forge-slate/80 text-mithril-300",
};

function CreateMaterialModal({ onClose }: { onClose: () => void }) {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState<MaterialCategory>("metal");
  const [unit, setUnit] = useState<MaterialUnit>("ingot");
  const [rarity, setRarity] = useState<MaterialRarity>("rare");
  const [initialQty, setInitialQty] = useState(10);
  const [threshold, setThreshold] = useState(5);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: async () => {
      const { data, error: apiErr } = await materialsClient.POST("/v1/materials", {
        body: {
          code: code.trim(),
          name: name.trim(),
          category,
          unit,
          rarity,
          initial_qty: initialQty,
          low_stock_threshold: threshold,
          notes: notes.trim(),
        },
      });
      if (apiErr || !data) {
        throw new Error(extractApiError(apiErr, "Failed to create material").message);
      }
      return data;
    },
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ["materials"] });
      pushToast("success", "Material registered", `${created.name} (${created.available_qty} ${created.unit})`);
      onClose();
    },
    onError: (err: Error) => setError(err.message),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    createMutation.mutate();
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Register new material"
    >
      <div className="w-full max-w-md rounded-2xl border border-forge-border bg-forge-obsidian p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-xl font-semibold text-mithril-50">
            Register Material
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-mithril-400 hover:text-mithril-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-crimson-500/40 bg-crimson-500/10 px-4 py-2.5 text-sm text-crimson-400"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="mat-code"
                className="mb-1 block text-xs font-medium tracking-wide text-mithril-300 uppercase"
              >
                Code
              </label>
              <input
                id="mat-code"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="galvorn_plate"
                className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 font-mono text-xs text-mithril-50 focus:border-ember-400 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="mat-name"
                className="mb-1 block text-xs font-medium tracking-wide text-mithril-300 uppercase"
              >
                Display Name
              </label>
              <input
                id="mat-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Galvorn Plate"
                className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 text-sm text-mithril-50 focus:border-ember-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block text-xs text-mithril-300 uppercase">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MaterialCategory)}
                className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-2.5 py-2 text-xs text-mithril-50"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-mithril-300 uppercase">Unit</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as MaterialUnit)}
                className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-2.5 py-2 text-xs text-mithril-50"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-mithril-300 uppercase">Rarity</label>
              <select
                value={rarity}
                onChange={(e) => setRarity(e.target.value as MaterialRarity)}
                className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-2.5 py-2 text-xs text-mithril-50"
              >
                {RARITIES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-mithril-300 uppercase">
                Initial Qty
              </label>
              <input
                type="number"
                min={0}
                value={initialQty}
                onChange={(e) => setInitialQty(Number(e.target.value))}
                className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 text-sm text-mithril-50"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-mithril-300 uppercase">
                Low Stock Threshold
              </label>
              <input
                type="number"
                min={0}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 text-sm text-mithril-50"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-mithril-300 uppercase">
              Provenance / Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Origin, purity, crafting suitability..."
              className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 text-sm text-mithril-50 focus:border-ember-400 focus:outline-none"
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
              disabled={createMutation.isPending}
              className="rounded-xl bg-gradient-to-r from-ember-500 to-ember-400 px-4 py-2 text-sm font-semibold text-forge-void hover:brightness-110 disabled:opacity-60"
            >
              {createMutation.isPending ? "Saving..." : "Create Material"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function MaterialDetailDrawer({
  material,
  onClose,
}: {
  material: Material;
  onClose: () => void;
}) {
  const { canManageProfiles, isSteward, isWorker } = useAuth();
  const isStaff = isSteward || isWorker;
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const [movementType, setMovementType] = useState<"restock" | "adjustment">("restock");
  const [delta, setDelta] = useState(5);
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const movementsQuery = useQuery({
    queryKey: ["material-movements", material.id],
    enabled: isStaff,
    queryFn: async () => {
      const { data, error } = await materialsClient.GET(
        "/v1/materials/{material_id}/movements",
        {
          params: {
            path: { material_id: material.id },
            query: { limit: 25, offset: 0 },
          },
        },
      );
      if (error || !data) {
        throw new Error(extractApiError(error, "Failed to load movement ledger").message);
      }
      return data;
    },
  });

  const adjustMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await materialsClient.POST(
        "/v1/materials/{material_id}/adjustments",
        {
          params: { path: { material_id: material.id } },
          body: {
            movement_type: movementType,
            delta,
            reason: reason.trim(),
          },
        },
      );
      if (error || !data) {
        throw new Error(extractApiError(error, "Failed to adjust stock").message);
      }
      return data;
    },
    onSuccess: (updated) => {
      setReason("");
      void queryClient.invalidateQueries({ queryKey: ["materials"] });
      void queryClient.invalidateQueries({
        queryKey: ["material-movements", material.id],
      });
      pushToast(
        "success",
        "Stock ledger updated",
        `${updated.name}: ${updated.available_qty} ${updated.unit} available`,
      );
      onClose();
    },
    onError: (err: Error) => setFormError(err.message),
  });

  function handleAdjust(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    adjustMutation.mutate();
  }

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Material details for ${material.name}`}
    >
      <div className="flex h-full w-full max-w-lg flex-col border-l border-forge-border bg-forge-obsidian shadow-2xl">
        <div className="flex items-start justify-between border-b border-forge-border px-6 py-5">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-xl font-semibold text-mithril-50">
                {material.name}
              </h2>
              <span
                className={`rounded-md border px-2 py-0.5 text-xs font-medium capitalize ${RARITY_BADGE[material.rarity]}`}
              >
                {material.rarity}
              </span>
            </div>
            <p className="mt-1 font-mono text-xs text-mithril-300">
              {material.code} · {material.category} ({material.unit})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-mithril-400 hover:bg-forge-slate hover:text-mithril-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Stock Counters */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-forge-border bg-forge-slate/60 p-3.5 text-center">
              <p className="text-[11px] text-mithril-500 uppercase">Available</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-lorien-400">
                {material.available_qty}
              </p>
            </div>
            <div className="rounded-xl border border-forge-border bg-forge-slate/60 p-3.5 text-center">
              <p className="text-[11px] text-mithril-500 uppercase">Reserved</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-ember-300">
                {material.reserved_qty}
              </p>
            </div>
            <div className="rounded-xl border border-forge-border bg-forge-slate/60 p-3.5 text-center">
              <p className="text-[11px] text-mithril-500 uppercase">Threshold</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-mithril-100">
                {material.low_stock_threshold}
              </p>
            </div>
          </div>

          {material.notes && (
            <p className="text-sm leading-relaxed text-mithril-300">
              {material.notes}
            </p>
          )}

          {/* Restock / Adjust Form */}
          {canManageProfiles && (
            <section className="rounded-xl border border-forge-border bg-forge-slate/45 p-4">
              <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wider text-mithril-100 uppercase">
                <ArrowDownUp className="h-3.5 w-3.5 text-ember-400" />
                Restock / Stock Adjustment
              </h3>
              {formError && (
                <div
                  role="alert"
                  className="mb-3 rounded-lg border border-crimson-500/40 bg-crimson-500/10 px-3 py-2 text-xs text-crimson-400"
                >
                  {formError}
                </div>
              )}
              <form onSubmit={handleAdjust} className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    aria-label="Movement type"
                    value={movementType}
                    onChange={(e) =>
                      setMovementType(e.target.value as "restock" | "adjustment")
                    }
                    className="rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 text-xs text-mithril-50"
                  >
                    <option value="restock">Restock (+)</option>
                    <option value="adjustment">Adjustment (+/-)</option>
                  </select>
                  <input
                    aria-label="Quantity delta"
                    type="number"
                    required
                    value={delta}
                    onChange={(e) => setDelta(Number(e.target.value))}
                    className="rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 font-mono text-sm text-mithril-50"
                  />
                </div>
                <input
                  aria-label="Adjustment reason"
                  type="text"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Shipment from Ered Luin, audit recount..."
                  className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 text-xs text-mithril-50 placeholder:text-mithril-500 focus:border-ember-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={adjustMutation.isPending}
                  className="w-full rounded-xl bg-gradient-to-r from-ember-500 to-ember-400 px-4 py-2 text-xs font-semibold text-forge-void hover:brightness-110 disabled:opacity-60"
                >
                  {adjustMutation.isPending ? "Recording..." : "Record Movement"}
                </button>
              </form>
            </section>
          )}

          {/* Append-only Audit Ledger */}
          {isStaff && (
            <section>
              <h3 className="mb-3 text-xs font-semibold tracking-wider text-mithril-300 uppercase">
                Stock Movement Ledger
              </h3>
              {movementsQuery.isLoading ? (
                <div className="h-24 animate-pulse rounded-xl bg-forge-slate/50" />
              ) : (movementsQuery.data?.items.length ?? 0) === 0 ? (
                <p className="text-xs text-mithril-500">No ledger movements recorded.</p>
              ) : (
                <div className="space-y-2">
                  {movementsQuery.data?.items.map((mv) => (
                    <div
                      key={mv.id}
                      className="flex items-center justify-between rounded-xl border border-forge-border/70 bg-forge-void/60 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-mono font-semibold text-mithril-100 uppercase">
                          {mv.movement_type}
                        </span>
                        <p className="mt-0.5 text-mithril-300">{mv.reason}</p>
                      </div>
                      <div className="text-right font-mono">
                        {mv.delta_available !== 0 && (
                          <span
                            className={
                              mv.delta_available > 0
                                ? "text-lorien-400"
                                : "text-crimson-400"
                            }
                          >
                            {mv.delta_available > 0
                              ? `+${mv.delta_available}`
                              : mv.delta_available}{" "}
                            avail
                          </span>
                        )}
                        {mv.delta_reserved !== 0 && (
                          <p className="text-ember-300">
                            {mv.delta_reserved > 0
                              ? `+${mv.delta_reserved}`
                              : mv.delta_reserved}{" "}
                            res
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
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
        throw new Error(extractApiError(error, "Failed to load materials vault").message);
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
        throw new Error(extractApiError(error, "Failed to load reservations").message);
      }
      return data;
    },
  });

  const items = (materialsQuery.data?.items ?? []).filter((m) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      m.name.toLowerCase().includes(q) ||
      m.code.toLowerCase().includes(q) ||
      m.notes.toLowerCase().includes(q)
    );
  });

  const lowStockCount = (materialsQuery.data?.items ?? []).filter(
    (m) => m.low_stock,
  ).length;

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

      {/* Tabs */}
      {isStaff && (
        <div className="flex gap-2 border-b border-forge-border pb-2">
          <button
            type="button"
            onClick={() => setTab("catalog")}
            className={`rounded-xl px-4 py-2 text-xs font-semibold tracking-wide transition ${
              tab === "catalog"
                ? "bg-ember-500/15 text-ember-300 border border-ember-500/40"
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
                ? "bg-ember-500/15 text-ember-300 border border-ember-500/40"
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
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-forge-border bg-forge-obsidian/80 p-4 md:grid-cols-4">
            <div className="relative md:col-span-2">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-mithril-500" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search mithril, star-iron, mallorn..."
                className="w-full rounded-xl border border-forge-border bg-forge-void/80 py-2 pr-3 pl-9 text-sm text-mithril-50 placeholder:text-mithril-500 focus:border-ember-400 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as MaterialCategory | "")
              }
              className="rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 text-sm text-mithril-100"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by rarity"
              value={rarityFilter}
              onChange={(e) =>
                setRarityFilter(e.target.value as MaterialRarity | "")
              }
              className="rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 text-sm text-mithril-100"
            >
              <option value="">All Rarities</option>
              {RARITIES.map((r) => (
                <option key={r} value={r}>
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {materialsQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-44 animate-pulse rounded-2xl border border-forge-border bg-forge-obsidian/60"
                />
              ))}
            </div>
          ) : materialsQuery.isError ? (
            <div
              role="alert"
              className="rounded-2xl border border-crimson-500/40 bg-crimson-500/10 p-6 text-sm text-crimson-400"
            >
              {(materialsQuery.error as Error).message}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-forge-border bg-forge-obsidian/40 px-6 py-16 text-center">
              <Gem className="mb-3 h-8 w-8 text-mithril-500" />
              <p className="font-display text-lg text-mithril-100">
                No materials found
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {items.map((mat) => (
                <button
                  key={mat.id}
                  type="button"
                  onClick={() => setSelectedMaterial(mat)}
                  className="group flex flex-col justify-between rounded-2xl border border-forge-border bg-forge-obsidian/85 p-5 text-left transition hover:-translate-y-0.5 hover:border-ember-500/50 hover:shadow-xl hover:shadow-black/30"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-lg font-semibold text-mithril-50 group-hover:text-ember-300">
                          {mat.name}
                        </h3>
                        <p className="font-mono text-xs text-mithril-500">
                          {mat.code} · {mat.category}
                        </p>
                      </div>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-xs font-medium capitalize ${RARITY_BADGE[mat.rarity]}`}
                      >
                        {mat.rarity}
                      </span>
                    </div>

                    <p className="mt-3 line-clamp-2 text-xs text-mithril-300">
                      {mat.notes || "Stored in the Rivendell Vault."}
                    </p>
                  </div>

                  <div className="mt-4 flex items-end justify-between border-t border-forge-border/60 pt-3">
                    <div className="flex items-baseline gap-1.5 font-mono">
                      <span
                        className={`text-2xl font-semibold ${
                          mat.low_stock ? "text-ember-300" : "text-lorien-400"
                        }`}
                      >
                        {mat.available_qty}
                      </span>
                      <span className="text-xs text-mithril-500">{mat.unit}s</span>
                      {mat.reserved_qty > 0 && (
                        <span className="ml-2 text-xs text-ember-400">
                          ({mat.reserved_qty} reserved)
                        </span>
                      )}
                    </div>
                    {mat.low_stock && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-ember-400/40 bg-ember-500/15 px-2 py-0.5 text-[11px] font-medium text-ember-300">
                        <AlertTriangle className="h-3 w-3" />
                        Low
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-forge-border bg-forge-obsidian/85">
          {reservationsQuery.isLoading ? (
            <div className="h-40 animate-pulse p-6" />
          ) : (reservationsQuery.data?.items.length ?? 0) === 0 ? (
            <div className="p-12 text-center text-sm text-mithril-400">
              No stock reservations recorded yet. Reservations are created atomically via
              gRPC (<span className="font-mono text-ember-300">forge.materials.v1</span>).
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-forge-border bg-forge-slate/50 text-xs font-semibold tracking-wider text-mithril-300 uppercase">
                  <th className="px-5 py-3">Commission / Key</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Lines</th>
                  <th className="px-5 py-3">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forge-border/60">
                {reservationsQuery.data?.items.map((res) => (
                  <tr key={res.id}>
                    <td className="px-5 py-3.5 font-mono text-xs">
                      <p className="text-mithril-50">{res.commission_id}</p>
                      <p className="text-mithril-500">{res.reservation_key}</p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs uppercase text-ember-300">
                      {res.status}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-mithril-300">
                      {res.items.length} item(s)
                    </td>
                    <td className="px-5 py-3.5 text-xs text-mithril-300">
                      {res.reason || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {showCreate && <CreateMaterialModal onClose={() => setShowCreate(false)} />}
      {selectedMaterial && (
        <MaterialDetailDrawer
          material={selectedMaterial}
          onClose={() => setSelectedMaterial(null)}
        />
      )}
    </div>
  );
}
