/**
 * Normalizes a spool's color fields into a single array for the swatch.
 * Prefers the multi-color list when present, falls back to the single hex.
 */
export function spoolHexes(spool: {
  color_hex?: string | null;
  color_hexes?: string[] | null;
}): readonly string[] {
  if (spool.color_hexes && spool.color_hexes.length > 0)
    return spool.color_hexes;
  if (spool.color_hex) return [spool.color_hex];
  return [];
}

export interface SpoolLabels {
  /** Empty when nothing but the tag is known. */
  primary: string;
  secondary: string | null;
}

interface SpoolLike {
  color_name?: string | null;
  variant_id?: string | null;
  product?: string | null;
  material?: string | null;
  tag_id?: string | null;
}

export function spoolLabels(spool: SpoolLike): SpoolLabels {
  const color = spool.color_name?.trim() || null;
  const variant = spool.variant_id?.trim() || null;
  const product = spool.product?.trim() || null;
  const material = spool.material?.trim() || null;
  const tag = spool.tag_id?.trim() || null;

  const filament = product ?? material;
  if (color) return { primary: color, secondary: filament };
  if (filament) return { primary: filament, secondary: variant };
  return { primary: "", secondary: variant ?? tag };
}
