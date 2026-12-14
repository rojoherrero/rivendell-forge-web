import type {
  MaterialCategory,
  MaterialRarity,
  MaterialUnit,
} from "../../api/client";

export const MATERIAL_CATEGORIES: MaterialCategory[] = [
  "metal",
  "wood",
  "gem",
  "reagent",
];

export const MATERIAL_UNITS: MaterialUnit[] = [
  "ingot",
  "bar",
  "plank",
  "gram",
  "shard",
];

export const MATERIAL_RARITIES: MaterialRarity[] = [
  "common",
  "rare",
  "legendary",
];

export const RARITY_BADGE: Record<MaterialRarity, string> = {
  legendary: "border-ember-400/50 bg-ember-500/15 text-ember-300",
  rare: "border-purple-400/40 bg-purple-500/15 text-purple-200",
  common: "border-forge-border bg-forge-slate/80 text-mithril-300",
};
