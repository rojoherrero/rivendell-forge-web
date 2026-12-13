import type { Availability, IdentityStatus, Rank, Role, Specialty } from "../api/client";

export const ALL_ROLES: Role[] = ["steward", "master_smith", "smith", "patron"];
export const ALL_RANKS: Rank[] = ["apprentice", "journeyman", "master"];
export const ALL_AVAILABILITIES: Availability[] = [
  "available",
  "forging",
  "resting",
  "unavailable",
];
export const ALL_SPECIALTIES: Specialty[] = [
  "blades",
  "armor",
  "mithril_work",
  "runesmithing",
  "jewelry",
  "archery_fletching",
  "restoration",
];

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

const RANK_STYLES: Record<Rank, { label: string; cls: string }> = {
  master: {
    label: "Master",
    cls: "bg-ember-500/15 text-ember-300 border-ember-400/40",
  },
  journeyman: {
    label: "Journeyman",
    cls: "bg-sky-500/15 text-sky-200 border-sky-400/35",
  },
  apprentice: {
    label: "Apprentice",
    cls: "bg-mithril-500/20 text-mithril-300 border-mithril-500/35",
  },
};

const AVAILABILITY_STYLES: Record<
  Availability,
  { label: string; dot: string; cls: string }
> = {
  available: {
    label: "Available",
    dot: "bg-lorien-400 shadow-[0_0_8px_rgba(52,211,153,0.65)]",
    cls: "bg-lorien-500/15 text-lorien-400 border-lorien-500/30",
  },
  forging: {
    label: "Forging",
    dot: "bg-ember-400 shadow-[0_0_8px_rgba(240,180,67,0.65)]",
    cls: "bg-ember-500/15 text-ember-300 border-ember-500/35",
  },
  resting: {
    label: "Resting",
    dot: "bg-sky-400",
    cls: "bg-sky-500/15 text-sky-200 border-sky-400/30",
  },
  unavailable: {
    label: "Unavailable",
    dot: "bg-mithril-500",
    cls: "bg-mithril-500/15 text-mithril-300 border-mithril-500/30",
  },
};

export const SPECIALTY_LABELS: Record<Specialty, string> = {
  blades: "Blades",
  armor: "Armor",
  mithril_work: "Mithril Work",
  runesmithing: "Runesmithing",
  jewelry: "Jewelry",
  archery_fletching: "Archery & Fletching",
  restoration: "Restoration",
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

export function RankBadge({ rank }: { rank: Rank }) {
  const s = RANK_STYLES[rank];
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${s.cls}`}
    >
      {s.label}
    </span>
  );
}

export function AvailabilityBadge({ availability }: { availability: Availability }) {
  const s = AVAILABILITY_STYLES[availability];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${s.cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

export function SpecialtyBadge({ specialty }: { specialty: Specialty }) {
  return (
    <span className="inline-flex items-center rounded-md border border-forge-border bg-forge-slate/80 px-2 py-0.5 text-xs text-mithril-100">
      {SPECIALTY_LABELS[specialty]}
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
