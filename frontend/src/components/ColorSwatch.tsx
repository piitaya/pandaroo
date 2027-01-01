import classes from "./ColorSwatch.module.css";

// Bambu reports `"00000000"` (all zeros, including alpha) when a tray
// has no known color. Any other value is a real color — including
// `"000000FF"` (opaque black) and `"FFFFFFFF"` (opaque white), which
// are valid filament colors we must render as-is.
export function swatchFill(hex: string | null | undefined): string | null {
  if (!hex || hex === "00000000") return null;
  const clean = hex.replace(/^#/, "").slice(0, 6);
  return clean.length > 0 ? `#${clean}` : null;
}

/**
 * Returns a CSS `background` value for a filament's color(s): a single color
 * string when there's one hex, a hard-stop 135° linear gradient when there are
 * multiple (e.g. bicolor PLA), or a smooth one when `smooth` is set. Returns
 * null when no valid colors.
 */
export function swatchBackground(
  hexes: ReadonlyArray<string | null | undefined>,
  smooth = false,
): string | null {
  const colors = hexes.map(swatchFill).filter((c): c is string => c !== null);
  if (colors.length === 0) return null;
  if (colors.length === 1) return colors[0];
  if (smooth) return `linear-gradient(135deg, ${colors.join(", ")})`;
  const stops: string[] = [];
  colors.forEach((c, i) => {
    const start = (i / colors.length) * 100;
    const end = ((i + 1) / colors.length) * 100;
    stops.push(`${c} ${start}%`, `${c} ${end}%`);
  });
  return `linear-gradient(135deg, ${stops.join(", ")})`;
}

export function ColorSwatch({
  hexes,
  size,
}: {
  hexes: ReadonlyArray<string | null | undefined>;
  size: number;
}) {
  const background = swatchBackground(hexes);

  return (
    <div
      className={classes.swatch}
      data-unknown={!background || undefined}
      style={{ width: size, height: size, background: background ?? undefined }}
    />
  );
}
