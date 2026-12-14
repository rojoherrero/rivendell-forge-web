import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  extractApiError,
  materialsClient,
  type MaterialCategory,
  type MaterialRarity,
  type MaterialUnit,
} from "../../api/client";
import { ModalShell } from "../../components/ModalShell";
import { useToast } from "../../components/ToastContext";
import {
  MATERIAL_CATEGORIES,
  MATERIAL_RARITIES,
  MATERIAL_UNITS,
} from "./constants";

export function CreateMaterialModal({ onClose }: { onClose: () => void }) {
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
      pushToast(
        "success",
        "Material registered",
        `${created.name} (${created.available_qty} ${created.unit})`,
      );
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
    <ModalShell
      ariaLabel="Register new material"
      title="Register Material"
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
            <label
              htmlFor="mat-category"
              className="mb-1 block text-xs text-mithril-300 uppercase"
            >
              Category
            </label>
            <select
              id="mat-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as MaterialCategory)}
              className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-2.5 py-2 text-xs text-mithril-50"
            >
              {MATERIAL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="mat-unit"
              className="mb-1 block text-xs text-mithril-300 uppercase"
            >
              Unit
            </label>
            <select
              id="mat-unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value as MaterialUnit)}
              className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-2.5 py-2 text-xs text-mithril-50"
            >
              {MATERIAL_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="mat-rarity"
              className="mb-1 block text-xs text-mithril-300 uppercase"
            >
              Rarity
            </label>
            <select
              id="mat-rarity"
              value={rarity}
              onChange={(e) => setRarity(e.target.value as MaterialRarity)}
              className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-2.5 py-2 text-xs text-mithril-50"
            >
              {MATERIAL_RARITIES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="mat-initial-qty"
              className="mb-1 block text-xs text-mithril-300 uppercase"
            >
              Initial Qty
            </label>
            <input
              id="mat-initial-qty"
              type="number"
              min={0}
              value={initialQty}
              onChange={(e) => setInitialQty(Number(e.target.value))}
              className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 text-sm text-mithril-50"
            />
          </div>
          <div>
            <label
              htmlFor="mat-threshold"
              className="mb-1 block text-xs text-mithril-300 uppercase"
            >
              Low Stock Threshold
            </label>
            <input
              id="mat-threshold"
              type="number"
              min={0}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 text-sm text-mithril-50"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="mat-notes"
            className="mb-1 block text-xs text-mithril-300 uppercase"
          >
            Provenance / Notes
          </label>
          <textarea
            id="mat-notes"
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
    </ModalShell>
  );
}
