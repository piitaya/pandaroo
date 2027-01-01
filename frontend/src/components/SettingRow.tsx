import type { ReactNode } from "react";
import classes from "./SettingRow.module.css";

export function SettingRow({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className={classes.row}>
      <div className={classes.text}>
        <div>{label}</div>
        {hint && <div className={classes.hint}>{hint}</div>}
      </div>
      {children}
    </div>
  );
}
