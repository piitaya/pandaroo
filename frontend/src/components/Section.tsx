import type { ReactNode } from "react";
import classes from "./Section.module.css";

export function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className={classes.title}>{title}</h2>
      <div className={classes.card}>{children}</div>
    </section>
  );
}
