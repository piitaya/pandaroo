import type { ReactNode } from "react";
import classes from "./Section.module.css";

export function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section>
      <div className={classes.header}>
        <h2 className={classes.title}>{title}</h2>
        {action}
      </div>
      <div className={classes.card}>{children}</div>
    </section>
  );
}
