import { AlertTriangle } from "lucide-react";
import type { Material } from "../../api/client";
import { RARITY_BADGE } from "./constants";

export function MaterialCard({
  material,
  onSelect,
}: {
  material: Material;
  onSelect: (material: Material) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(material)}
      className="group flex flex-col justify-between rounded-2xl border border-forge-border bg-forge-obsidian/85 p-5 text-left transition hover:-translate-y-0.5 hover:border-ember-500/50 hover:shadow-xl hover:shadow-black/30"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-semibold text-mithril-50 group-hover:text-ember-300">
              {material.name}
            </h3>
            <p className="font-mono text-xs text-mithril-500">
              {material.code} · {material.category}
            </p>
          </div>
          <span
            className={`rounded-md border px-2 py-0.5 text-xs font-medium capitalize ${RARITY_BADGE[material.rarity]}`}
          >
            {material.rarity}
          </span>
        </div>

        <p className="mt-3 line-clamp-2 text-xs text-mithril-300">
          {material.notes || "Stored in the Rivendell Vault."}
        </p>
      </div>

      <div className="mt-4 flex items-end justify-between border-t border-forge-border/60 pt-3">
        <div className="flex items-baseline gap-1.5 font-mono">
          <span
            className={`text-2xl font-semibold ${
              material.low_stock ? "text-ember-300" : "text-lorien-400"
            }`}
          >
            {material.available_qty}
          </span>
          <span className="text-xs text-mithril-500">{material.unit}s</span>
          {material.reserved_qty > 0 && (
            <span className="ml-2 text-xs text-ember-400">
              ({material.reserved_qty} reserved)
            </span>
          )}
        </div>
        {material.low_stock && (
          <span className="inline-flex items-center gap-1 rounded-full border border-ember-400/40 bg-ember-500/15 px-2 py-0.5 text-[11px] font-medium text-ember-300">
            <AlertTriangle className="h-3 w-3" />
            Low
          </span>
        )}
      </div>
    </button>
  );
}
