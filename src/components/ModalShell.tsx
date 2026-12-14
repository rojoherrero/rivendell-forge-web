import type { ReactNode } from "react";
import { X } from "lucide-react";

export interface ModalShellProps {
  ariaLabel: string;
  title: string;
  subtitle?: string;
  variant?: "default" | "danger";
  onClose: () => void;
  children: ReactNode;
}

export function ModalShell({
  ariaLabel,
  title,
  subtitle,
  variant = "default",
  onClose,
  children,
}: ModalShellProps) {
  const borderClass =
    variant === "danger" ? "border-crimson-500/35" : "border-forge-border";
  const titleClass =
    variant === "danger"
      ? "font-display text-lg font-semibold text-crimson-400"
      : "font-display text-xl font-semibold text-mithril-50";

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
    >
      <div
        className={`w-full max-w-md rounded-2xl border ${borderClass} bg-forge-obsidian p-6 shadow-2xl`}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className={titleClass}>{title}</h3>
            {subtitle && <p className="text-xs text-mithril-300">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-mithril-400 hover:text-mithril-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}
