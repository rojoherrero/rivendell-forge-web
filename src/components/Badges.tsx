import type { IdentityStatus, Role } from "../api/client";

export const ALL_ROLES: Role[] = ["steward", "master_smith", "smith", "patron"];

const ROLE_STYLES: Record<Role, { label: string; cls: string }> = {
  steward: {
    label: "Steward",
    cls: "bg-ember-500/15 text-ember-300 border-ember-500/35",
  },
  master_smith: {
    label: "Master Smith",
    cls: "bg-purple-500/15 text-purple-200 border-purple-400/35",
  },
  smith: {
    label: "Smith",
    cls: "bg-sky-500/15 text-sky-200 border-sky-400/35",
  },
  patron: {
    label: "Patron",
    cls: "bg-mithril-500/20 text-mithril-100 border-mithril-500/35",
  },
};

export function RoleBadge({ role }: { role: Role }) {
  const s = ROLE_STYLES[role];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${s.cls}`}
    >
      {s.label}
    </span>
  );
}

export function StatusBadge({ status }: { status: IdentityStatus | boolean }) {
  const isActive = status === true || status === "active";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        isActive
          ? "border-lorien-500/30 bg-lorien-500/15 text-lorien-400"
          : "border-crimson-500/30 bg-crimson-500/15 text-crimson-400"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isActive ? "bg-lorien-400" : "bg-crimson-400"
        }`}
      />
      {isActive ? "Active" : "Deactivated"}
    </span>
  );
}
