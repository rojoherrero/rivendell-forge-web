import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { fetchAggregatedHealth } from "../api/bff";

interface ServiceRow {
  label: string;
  ok: boolean | undefined;
}

function indicatorDotClass(ok: boolean | undefined): string {
  if (ok === true) {
    return "bg-lorien-400 shadow-[0_0_6px_rgba(52,211,153,0.75)]";
  }
  if (ok === false) {
    return "bg-crimson-400";
  }
  return "bg-mithril-500 animate-pulse";
}

function summaryDotClass(healthyCount: number | null, total: number): string {
  if (healthyCount === null) {
    return "bg-mithril-500 animate-pulse";
  }
  if (healthyCount === total) {
    return "bg-lorien-400 shadow-[0_0_6px_rgba(52,211,153,0.75)]";
  }
  if (healthyCount > 0) {
    return "bg-ember-400 shadow-[0_0_6px_rgba(240,180,67,0.75)]";
  }
  return "bg-crimson-400 shadow-[0_0_6px_rgba(248,113,113,0.75)]";
}

export function ServiceHealthPill() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const healthQuery = useQuery({
    queryKey: ["bff", "health"],
    queryFn: fetchAggregatedHealth,
    refetchInterval: 30_000,
    retry: false,
  });

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    const handleMouseDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleMouseDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [open]);

  const services = healthQuery.data?.services;
  const rows: ServiceRow[] = [
    { label: "Identity", ok: services?.identity },
    { label: "Smiths", ok: services?.smiths },
    { label: "Materials", ok: services?.materials },
    { label: "Commissions", ok: services?.commissions },
  ];

  const healthyCount = services
    ? rows.filter((row) => row.ok === true).length
    : null;

  const pillLabel =
    healthyCount === null
      ? "Services ..."
      : `Services ${healthyCount}/${rows.length}`;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Service health"
        aria-expanded={open}
        aria-haspopup="true"
        className="inline-flex items-center gap-2 rounded-full border border-forge-border/80 bg-forge-obsidian/90 px-3 py-1.5 text-xs font-medium text-mithril-300 shadow-sm backdrop-blur-md transition hover:border-ember-500/40 hover:text-mithril-50"
      >
        <span
          aria-hidden="true"
          className={`h-2 w-2 rounded-full ${summaryDotClass(healthyCount, rows.length)}`}
        />
        <span className="font-mono text-[11px]">{pillLabel}</span>
        <ChevronDown
          aria-hidden="true"
          className={`h-3.5 w-3.5 text-mithril-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          role="region"
          aria-label="Forge Services status"
          className="absolute right-0 z-30 mt-2 w-60 rounded-xl border border-forge-border bg-forge-obsidian/95 p-3.5 shadow-2xl shadow-black/60 backdrop-blur-md"
        >
          <div className="mb-2.5 flex items-center justify-between border-b border-forge-border/60 pb-2">
            <p className="text-[10px] font-semibold tracking-widest text-mithril-400 uppercase">
              Forge Services
            </p>
            <span className="font-mono text-[10px] text-mithril-400">
              {healthyCount === null
                ? "checking"
                : healthyCount === rows.length
                  ? "operational"
                  : "degraded"}
            </span>
          </div>
          <ul className="flex flex-col gap-2 text-xs text-mithril-300">
            {rows.map(({ label, ok }) => (
              <li key={label} className="flex items-center justify-between">
                <span>{label}</span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${indicatorDotClass(ok)}`}
                  />
                  {ok === true ? "ready" : ok === false ? "degraded" : "..."}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
