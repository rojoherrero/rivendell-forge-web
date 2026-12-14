import type { ReactNode } from "react";
import { X } from "lucide-react";

export interface DrawerShellProps {
  ariaLabel: string;
  title: string;
  titleAdornment?: ReactNode;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}

export function DrawerShell({
  ariaLabel,
  title,
  titleAdornment,
  subtitle,
  onClose,
  children,
}: DrawerShellProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
    >
      <div className="flex h-full w-full max-w-lg flex-col border-l border-forge-border bg-forge-obsidian shadow-2xl">
        <div className="flex items-start justify-between border-b border-forge-border px-6 py-5">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-xl font-semibold text-mithril-50">
                {title}
              </h2>
              {titleAdornment}
            </div>
            {subtitle && (
              <p className="mt-1 font-mono text-xs text-mithril-300">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-mithril-400 transition hover:bg-forge-slate hover:text-mithril-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {children}
        </div>
      </div>
    </div>
  );
}
