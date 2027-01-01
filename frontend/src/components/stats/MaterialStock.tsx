import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { Spool } from "../../api";
import {
  FILAMENT_COLOR_BACKGROUND,
  totalWeight,
  type Filament,
} from "../../lib/filamentSearch";
import { formatWeight } from "../../lib/format";
import { summarizeStock } from "../../lib/usage";
import { swatchBackground } from "../ColorSwatch";
import classes from "./MaterialStock.module.css";

export function MaterialStock({ spools }: { spools: readonly Spool[] }) {
  const { t, i18n } = useTranslation();
  const stock = useMemo(() => summarizeStock(spools), [spools]);

  return (
    <div className={classes.materials}>
      {stock.map(({ name, filaments, spools: inMaterial, grams, finishes }) => (
        <section key={name} className={classes.material}>
          <div className={classes.header}>
            <h3 className={classes.name}>{name}</h3>
            <span className={classes.count}>
              {t("inventory.n_spools", { count: inMaterial.length })}
            </span>
            <span className={classes.total}>
              {formatWeight(grams, i18n.language)}
            </span>
          </div>
          {grams != null && <Strip filaments={filaments} />}

          <ul className={classes.finishes}>
            {finishes.map((finish) => (
              <li key={finish.name}>
                <span>{finish.name}</span>
                <span className={classes.count}>
                  {t("inventory.n_spools", { count: finish.spools.length })}
                </span>
                <span>{formatWeight(finish.grams, i18n.language)}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Strip({ filaments }: { filaments: readonly Filament[] }) {
  const { i18n } = useTranslation();
  return (
    <div className={classes.strip}>
      {filaments.map(({ key, name, hexes, spools }) => {
        const grams = totalWeight(spools);
        if (!grams) return null;
        return (
          <span
            key={key}
            title={`${name}, ${formatWeight(grams, i18n.language)}`}
            style={{
              flexGrow: grams,
              background:
                swatchBackground(hexes, true) ??
                FILAMENT_COLOR_BACKGROUND.clear,
            }}
          />
        );
      })}
    </div>
  );
}
