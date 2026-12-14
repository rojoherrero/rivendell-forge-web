import type { Reservation } from "../../api/client";

export interface ReservationsTableProps {
  isLoading: boolean;
  reservations: Reservation[];
}

export function ReservationsTable({
  isLoading,
  reservations,
}: ReservationsTableProps) {
  if (isLoading) {
    return (
      <div className="overflow-x-auto rounded-2xl border border-forge-border bg-forge-obsidian/85">
        <div className="h-40 animate-pulse p-6" />
      </div>
    );
  }

  if (reservations.length === 0) {
    return (
      <div className="overflow-x-auto rounded-2xl border border-forge-border bg-forge-obsidian/85">
        <div className="p-12 text-center text-sm text-mithril-400">
          No stock reservations recorded yet. Reservations are created atomically via
          gRPC (<span className="font-mono text-ember-300">forge.materials.v1</span>).
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-forge-border bg-forge-obsidian/85">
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
          {reservations.map((res) => (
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
    </div>
  );
}
