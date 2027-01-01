import { useId } from "react";
import { swatchFill } from "../ColorSwatch";
import classes from "./SpoolWheel.module.css";

const SIZE = 58;
const CENTER = SIZE / 2;
const RADIUS = 25;
const DEFAULT_WIDTH = 46;

function slicePath(percent: number): string {
  const angle = (2 * Math.PI * percent) / 100;
  const x = CENTER + RADIUS * Math.sin(angle);
  const y = CENTER - RADIUS * Math.cos(angle);
  const isLarge = percent > 50 ? 1 : 0;
  return `M${CENTER} ${CENTER}V${CENTER - RADIUS}A${RADIUS} ${RADIUS} 0 ${isLarge} 1 ${x} ${y}Z`;
}

export function SpoolWheel({
  hexes,
  percent,
  size = DEFAULT_WIDTH,
}: {
  hexes: readonly string[];
  percent: number;
  size?: number;
}) {
  const gradientId = useId();
  const colors = hexes.map(swatchFill).filter((c) => c != null);
  const isGradient = colors.length > 1;
  const filament = {
    className: classes.filament,
    fill: isGradient
      ? `url(#${gradientId})`
      : (colors[0] ?? "var(--mantine-color-gray-5)"),
  };

  return (
    <svg
      className={classes.wheel}
      width={size}
      height={size}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      aria-hidden
    >
      {isGradient && (
        <linearGradient
          id={gradientId}
          gradientUnits="userSpaceOnUse"
          x1={CENTER - RADIUS}
          y1={CENTER - RADIUS}
          x2={CENTER + RADIUS}
          y2={CENTER + RADIUS}
        >
          {colors.map((color, i) => (
            <stop key={i} offset={i / (colors.length - 1)} stopColor={color} />
          ))}
        </linearGradient>
      )}
      <circle className={classes.flange} cx={CENTER} cy={CENTER} r={28} />
      {percent >= 100 ? (
        <circle cx={CENTER} cy={CENTER} r={RADIUS} {...filament} />
      ) : (
        percent > 0 && <path d={slicePath(percent)} {...filament} />
      )}
      <circle className={classes.hub} cx={CENTER} cy={CENTER} r={8} />
    </svg>
  );
}

export function EmptyWheel() {
  return (
    <svg
      className={classes.wheel}
      width={DEFAULT_WIDTH}
      height={DEFAULT_WIDTH}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      aria-hidden
    >
      <circle className={classes.empty} cx={CENTER} cy={CENTER} r={27} />
    </svg>
  );
}
