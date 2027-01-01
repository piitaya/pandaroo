import { Link, NavLink } from "react-router-dom";
import type { NavItem } from "./BottomBar";
import classes from "./Header.module.css";

export function Header({ items }: { items: NavItem[] }) {
  return (
    <header className={classes.header}>
      <Link to="/" className={classes.brand}>
        <img src="/icon.svg" alt="" width={26} height={26} />
        Pandaroo
      </Link>
      <nav className={classes.nav}>
        {items.map(({ to, label }) => (
          <NavLink key={to} to={to} className={classes.link}>
            {label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
