import { UnstyledButton } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { CatalogGroup } from "../../lib/catalog";
import { swatchBackground } from "../ColorSwatch";
import { SpoolGauges } from "../SpoolGauges";
import classes from "./ColorCards.module.css";

export function ColorCards({
  groups,
  onOpen,
}: {
  groups: readonly CatalogGroup[];
  onOpen: (id: string) => void;
}) {
  const { t } = useTranslation();

  return (
    <div className={classes.groups}>
      {groups.map(({ title, filaments }) => (
        <section key={title}>
          <h2 className={classes.title}>
            {title}
            <span className={classes.count}>
              {t("catalog.n_colors", { count: filaments.length })}
            </span>
          </h2>
          <div className={classes.grid}>
            {filaments.map((f) => (
              <UnstyledButton
                key={f.id}
                className={classes.card}
                onClick={() => onOpen(f.id)}
              >
                <span
                  className={classes.color}
                  style={{
                    background: swatchBackground(f.hexes, true) ?? undefined,
                  }}
                />
                {f.owned.length > 0 && (
                  <span className={classes.spools}>
                    <SpoolGauges
                      spools={f.owned}
                      label={t("inventory.n_spools", {
                        count: f.owned.length,
                      })}
                    />
                  </span>
                )}
                <span className={classes.name}>
                  <span className={classes.nameText}>{f.name}</span>
                </span>
              </UnstyledButton>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
