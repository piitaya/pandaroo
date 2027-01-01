import type { Spool } from "../../api";
import type { Filament } from "../../lib/filamentSearch";

export function filamentLink(
  { spools }: Filament,
  archivedSpools: readonly Spool[],
): string {
  const ids = [...new Set(spools.flatMap((s) => s.variant_id ?? []))];
  if (ids.length === 0) return "/inventory";
  const inStock = spools.some(
    (s) => !archivedSpools.some((a) => a.tag_id === s.tag_id),
  );
  return inStock
    ? `/inventory?variant=${encodeURIComponent(ids.join(","))}`
    : `/catalog?color=${encodeURIComponent(ids[0])}`;
}
