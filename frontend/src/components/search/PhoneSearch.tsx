import { UnstyledButton } from "@mantine/core";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FILAMENT_COLOR_BACKGROUND } from "../../lib/filamentSearch";
import { FadedScroller } from "../FadedScroller";
import { MaterialSelect } from "./MaterialSelect";
import classes from "./PhoneSearch.module.css";
import { SearchField } from "./SearchField";
import type { SearchLayoutProps } from "./SearchLayout";

const SCROLLED_AFTER = 80;

export function PhoneSearch({
  title,
  search,
  hasStockFilter = false,
  footer,
  children,
}: SearchLayoutProps) {
  const { t } = useTranslation();
  const [isScrolled, setScrolled] = useState(false);
  const { results, scrollerRef } = search;

  return (
    <div className={classes.page}>
      <header
        className={classes.header}
        data-scrolled={isScrolled || undefined}
      >
        <h1 className={classes.title}>{title}</h1>
        <SearchField
          search={search}
          onFocus={() =>
            scrollerRef.current?.scrollTo({ top: 0, behavior: "smooth" })
          }
        />
      </header>

      <div
        ref={scrollerRef}
        className={classes.scroller}
        onScroll={(e) =>
          setScrolled(e.currentTarget.scrollTop > SCROLLED_AFTER)
        }
        onTouchMove={() => search.inputRef.current?.blur()}
      >
        <FadedScroller
          role="group"
          aria-label={t("inventory.colors")}
          className={classes.colors}
        >
          {results.colors.map((color) => (
            <UnstyledButton
              key={color}
              className={classes.color}
              aria-label={t(`color_family.${color}`)}
              aria-pressed={results.activeColors.includes(color)}
              onClick={() => search.toggleColor(color)}
            >
              <span
                className={classes.dot}
                style={{ background: FILAMENT_COLOR_BACKGROUND[color] }}
              />
            </UnstyledButton>
          ))}
        </FadedScroller>
        <FadedScroller
          role="group"
          aria-label={t("inventory.material_and_finish")}
          className={classes.pills}
        >
          {search.materials.length > 1 && <MaterialSelect search={search} />}
          {hasStockFilter && (
            <UnstyledButton
              className={classes.pill}
              aria-pressed={search.stock === "missing"}
              onClick={() => search.toggleStock("missing")}
            >
              <span className={classes.pillLabel}>{t("catalog.missing")}</span>
            </UnstyledButton>
          )}
          {results.finishes.map((finish) => (
            <UnstyledButton
              key={finish}
              className={classes.pill}
              aria-pressed={results.activeFinishes.includes(finish)}
              onClick={() => search.toggleFinish(finish)}
            >
              <span className={classes.pillLabel}>{finish}</span>
            </UnstyledButton>
          ))}
        </FadedScroller>
        <div className={classes.list}>
          {children}
          {footer}
        </div>
      </div>
    </div>
  );
}
