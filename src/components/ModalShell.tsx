import { useEffect, type MouseEvent, type ReactNode } from "react";
import { X } from "lucide-react";

export interface ModalShellProps {
  ariaLabel: string;
  title: string;
  titleAdornment?: ReactNode;
  subtitle?: string;
  size?: "md" | "lg" | "detail";
  variant?: "default" | "danger";
  onClose: () => void;
  children: ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<ModalShellProps["size"]>, string> = {
  md: "max-w-md",
  lg: "max-w-2xl",
  detail: "max-w-4xl",
};

export function ModalShell({
  ariaLabel,
  title,
  titleAdornment,
  subtitle,
  size = "md",
  variant = "default",
  onClose,
  children,
}: ModalShellProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const borderClass =
    variant === "danger" ? "border-crimson-500/35" : "border-forge-border";
  const titleClass =
    variant === "danger"
      ? "font-display text-lg font-semibold text-crimson-400"
      : "font-display text-xl font-semibold text-mithril-50";

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      onClick={handleBackdropClick}
    >
      <div
        className={`flex max-h-[90vh] w-full ${SIZE_CLASSES[size]} flex-col rounded-2xl border ${borderClass} bg-forge-obsidian shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-forge-border/70 px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className={titleClass}>{title}</h3>
              {titleAdornment}
            </div>
            {subtitle && (
              <p className="mt-1 text-xs text-mithril-300">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="shrink-0 rounded-lg p-1.5 text-mithril-400 transition hover:bg-forge-slate hover:text-mithril-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
