import type { Spool } from "../api";
import classes from "./SpoolGauges.module.css";

const MAX_GAUGES = 5;

export function SpoolGauges({
  spools,
  label,
}: {
  spools: readonly Spool[];
  label?: string;
}) {
  return (
    <span
      className={classes.gauges}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={!label}
    >
      {spools.slice(0, MAX_GAUGES).map((s) => (
        <span
          key={s.tag_id}
          className={classes.gauge}
          data-unknown={s.remain == null || s.remain < 0 || undefined}
        >
          <span
            className={classes.fill}
            style={{ height: `${Math.max(s.remain ?? 0, 0)}%` }}
          />
        </span>
      ))}
    </span>
  );
}
