import { Sparkles } from "lucide-react";
import type { Smith } from "../../api/client";
import {
  AvailabilityBadge,
  RankBadge,
  SpecialtyBadge,
  StatusBadge,
} from "../../components/Badges";

export function SmithCard({
  smith,
  onSelect,
}: {
  smith: Smith;
  onSelect: (smith: Smith) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(smith)}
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
  );
}
