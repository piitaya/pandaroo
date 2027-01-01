import type { CatalogEntry, Spool } from "@pandaroo/shared";
import {
  byFillLevel,
  describeFilament,
  FILAMENT_COLORS,
  type FilamentInfo,
} from "./filamentSearch";

export interface CatalogFilament extends FilamentInfo {
  id: string;
  entries: CatalogEntry[];
  owned: Spool[];
}

export interface CatalogGroup {
  title: string;
  filaments: CatalogFilament[];
}

function colorRank({ colors }: FilamentInfo): number {
  return colors.length > 0
    ? FILAMENT_COLORS.indexOf(colors[0])
    : FILAMENT_COLORS.length;
}

export function toCatalogFilaments(
  catalog: readonly CatalogEntry[],
  spools?: readonly Spool[],
): CatalogFilament[] {
  const byKey = new Map<string, CatalogFilament>();
  for (const entry of catalog) {
    const info = describeFilament(entry);
    const isClear = info.colors.includes("clear");
    const key = [info.product, info.name, isClear].join("|");
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, { ...info, id: entry.id, entries: [entry], owned: [] });
      continue;
    }
    existing.entries.push(entry);
    if (info.hexes.length > existing.hexes.length)
      Object.assign(existing, info);
  }
  const filaments = [...byKey.values()];
  if (spools) {
    for (const filament of filaments) {
      const ids = filament.entries.map((e) => e.id);
      filament.owned = spools
        .filter((s) => s.variant_id && ids.includes(s.variant_id))
        .sort(byFillLevel);
      const isLeft = filament.owned.some((s) => s.remain !== 0);
      filament.stock = isLeft ? "owned" : "missing";
    }
  }
  return filaments.sort(
    (a, b) =>
      colorRank(a) - colorRank(b) ||
      b.lightness - a.lightness ||
      a.name.localeCompare(b.name),
  );
}

export function groupByProduct(
  filaments: readonly CatalogFilament[],
  inMaterial: readonly CatalogFilament[],
): CatalogGroup[] {
  const sizes = new Map<string, number>();
  for (const { product } of inMaterial)
    sizes.set(product, (sizes.get(product) ?? 0) + 1);
  const isOneMaterial = new Set(inMaterial.map((f) => f.material)).size === 1;

  return [...sizes.keys()]
    .sort((a, b) => sizes.get(b)! - sizes.get(a)! || a.localeCompare(b))
    .map((product) => ({
      product,
      filaments: filaments.filter((f) => f.product === product),
    }))
    .filter((g) => g.filaments.length > 0)
    .map(({ product, filaments }) => {
      const { material, finish } = filaments[0];
      const usesFinish = isOneMaterial && finish && material !== "Support";
      return { title: usesFinish ? finish : product, filaments };
    });
}
