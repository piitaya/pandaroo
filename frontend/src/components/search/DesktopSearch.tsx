import { UnstyledButton } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { FILAMENT_COLOR_BACKGROUND } from "../../lib/filamentSearch";
import classes from "./DesktopSearch.module.css";
import { MaterialSelect } from "./MaterialSelect";
import { SearchField } from "./SearchField";
import type { SearchLayoutProps } from "./SearchLayout";

export function DesktopSearch({
  search,
  hasStockFilter = false,
  footer,
  children,
}: SearchLayoutProps) {
  const { t } = useTranslation();
  const { results } = search;

  return (
    <div ref={search.scrollerRef} className={classes.page}>
      <aside className={classes.sidebar}>
        {search.materials.length > 1 && (
          <MaterialSelect search={search} compact />
        )}
        {hasStockFilter && (
          <FilterList
            title={t("catalog.stock")}
            items={(["missing", "owned"] as const).map((stock) => ({
              key: stock,
              label: t(`catalog.${stock}`),
              count: results.countByStock[stock],
              isOn: search.stock === stock,
              toggle: () => search.toggleStock(stock),
            }))}
          />
        )}
        <FilterList
          title={t("inventory.colors")}
          items={results.colors.map((color) => ({
            key: color,
            label: t(`color_family.${color}`),
            background: FILAMENT_COLOR_BACKGROUND[color],
            count: results.countByColor.get(color) ?? 0,
            isOn: results.activeColors.includes(color),
            toggle: () => search.toggleColor(color),
          }))}
        />
        {results.finishes.length > 0 && (
          <FilterList
            title={t("inventory.finishes")}
            items={results.finishes.map((finish) => ({
              key: finish,
              label: finish,
              count: results.countByFinish.get(finish) ?? 0,
              isOn: results.activeFinishes.includes(finish),
              toggle: () => search.toggleFinish(finish),
            }))}
          />
        )}
      </aside>

      <div>
        <div className={classes.searchBar}>
          <SearchField search={search} compact />
        </div>
        <div className={classes.list}>
          {children}
          {footer}
        </div>
      </div>
    </div>
  );
}

interface FilterItem {
  key: string;
  label: string;
  background?: string;
  count: number;
  isOn: boolean;
  toggle: () => void;
}

function FilterList({ title, items }: { title: string; items: FilterItem[] }) {
  return (
    <>
      <h2 className={classes.filterTitle}>{title}</h2>
      <div role="group" aria-label={title}>
        {items.map((item) => (
          <UnstyledButton
            key={item.key}
            className={classes.filter}
            aria-pressed={item.isOn}
            onClick={item.toggle}
          >
            {item.background && (
              <span
                className={classes.dot}
                style={{ background: item.background }}
              />
            )}
            <span className={classes.filterLabel}>{item.label}</span>
            <span className={classes.filterCount}>{item.count}</span>
          </UnstyledButton>
        ))}
      </div>
    </>
  );
}
