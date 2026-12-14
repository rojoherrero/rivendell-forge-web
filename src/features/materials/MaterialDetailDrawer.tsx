import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDownUp } from "lucide-react";
import {
  extractApiError,
  materialsClient,
  type Material,
  type StockMovement,
} from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import { DrawerShell } from "../../components/DrawerShell";
import { useToast } from "../../components/ToastContext";
import { RARITY_BADGE } from "./constants";

function formatSignedDelta(delta: number): string {
  return delta > 0 ? `+${delta}` : String(delta);
}

function MovementLedgerSection({
  isLoading,
  movements,
}: {
  isLoading: boolean;
  movements: StockMovement[];
}) {
  if (isLoading) {
    return <div className="h-24 animate-pulse rounded-xl bg-forge-slate/50" />;
  }
  if (movements.length === 0) {
    return <p className="text-xs text-mithril-500">No ledger movements recorded.</p>;
  }
  return (
    <div className="space-y-2">
      {movements.map((mv) => (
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
                  mv.delta_available > 0 ? "text-lorien-400" : "text-crimson-400"
                }
              >
                {formatSignedDelta(mv.delta_available)} avail
              </span>
            )}
            {mv.delta_reserved !== 0 && (
              <p className="text-ember-300">
                {formatSignedDelta(mv.delta_reserved)} res
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export function MaterialDetailDrawer({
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

  const [movementType, setMovementType] = useState<"restock" | "adjustment">(
    "restock",
  );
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
        throw new Error(
          extractApiError(error, "Failed to load movement ledger").message,
        );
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
    <DrawerShell
      ariaLabel={`Material details for ${material.name}`}
      title={material.name}
      titleAdornment={
        <span
          className={`rounded-md border px-2 py-0.5 text-xs font-medium capitalize ${RARITY_BADGE[material.rarity]}`}
        >
          {material.rarity}
        </span>
      }
      subtitle={`${material.code} · ${material.category} (${material.unit})`}
      onClose={onClose}
    >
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

      {isStaff && (
        <section>
          <h3 className="mb-3 text-xs font-semibold tracking-wider text-mithril-300 uppercase">
            Stock Movement Ledger
          </h3>
          <MovementLedgerSection
            isLoading={movementsQuery.isLoading}
            movements={movementsQuery.data?.items ?? []}
          />
        </section>
      )}
    </DrawerShell>
  );
}
