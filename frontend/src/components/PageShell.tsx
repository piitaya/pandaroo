import { IconArrowLeft } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import classes from "./PageShell.module.css";

export function PageShell({
  title,
  back,
  children,
}: {
  title?: string;
  back?: { to: string; label: string };
  children: ReactNode;
}) {
  const [isScrolled, setScrolled] = useState(false);

  return (
    <div className={classes.page}>
      {title && (
        <header
          className={classes.header}
          data-scrolled={isScrolled || undefined}
        >
          {back && (
            <Link to={back.to} className={classes.back} aria-label={back.label}>
              <IconArrowLeft size={24} />
            </Link>
          )}
          <h1 className={classes.title}>{title}</h1>
        </header>
      )}
      <div
        className={classes.scroller}
        onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 0)}
      >
        {children}
      </div>
    </div>
  );
}
