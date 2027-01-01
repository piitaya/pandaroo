import type { ComponentType } from "react";
import { Link } from "react-router-dom";
import classes from "./BottomBar.module.css";

export const BOTTOM_BAR_HEIGHT = 64;

export interface NavItem {
  to: string;
  label: string;
  icon: ComponentType<{ size?: number; stroke?: number }>;
}

interface BottomBarProps {
  items: NavItem[];
  isActive: (to: string) => boolean;
}

export default function BottomBar({ items, isActive }: BottomBarProps) {
  return (
    <nav className={classes.bar}>
      {items.map(({ to, label, icon: Icon }) => {
        const active = isActive(to);
        return (
          <Link
            key={to}
            to={to}
            className={classes.tab}
            aria-current={active ? "page" : undefined}
          >
            <Icon size={22} stroke={active ? 2 : 1.5} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
