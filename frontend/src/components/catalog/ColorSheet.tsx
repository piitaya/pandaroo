import { UnstyledButton } from "@mantine/core";
import { IconChevronRight } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import type { CatalogFilament } from "../../lib/catalog";
import { formatWeight } from "../../lib/format";
import { totalWeight } from "../../lib/filamentSearch";
import { swatchBackground } from "../ColorSwatch";
import { Sheet, SheetClose, SheetDetail, type SheetParts } from "../Sheet";
import sheet from "../Sheet.module.css";
import { SpoolGauges } from "../SpoolGauges";
import classes from "./ColorSheet.module.css";

interface Props {
  filament: CatalogFilament | undefined;
  onClose: () => void;
}

export function ColorSheet({ filament, ...props }: Props) {
  const [shown, setShown] = useState(filament);
  if (filament && filament !== shown) setShown(filament);

  return (
    <Sheet opened={filament != null} onClose={props.onClose}>
      {(parts) =>
        shown && <ColorSheetContent {...props} {...parts} filament={shown} />
      }
    </Sheet>
  );
}

function ColorSheetContent({
  filament,
  onClose,
  Title,
  grip,
}: Props & SheetParts & { filament: CatalogFilament }) {
  const { t, i18n } = useTranslation();
  const { entries, name, product, hexes, owned, stock = "owned" } = filament;
  const ids = entries.map((e) => e.id);
  const references = [...new Set(entries.map((e) => e.sku))];

  return (
    <>
      <div
        className={`${sheet.grip} ${classes.color}`}
        style={{ background: swatchBackground(hexes, true) ?? undefined }}
        {...grip}
      >
        {grip && <div className={`${sheet.handle} ${classes.handle}`} />}
        <div className={classes.close}>
          <SheetClose onClick={onClose} />
        </div>
      </div>
      <Title className={sheet.title}>{name}</Title>
      <div className={sheet.secondary}>{product}</div>

      <dl className={`${sheet.details} ${classes.details}`}>
        <SheetDetail label={t("catalog.reference")}>
          {references.join(", ")}
        </SheetDetail>
        {owned.length > 0 && (
          <SheetDetail label={t(`catalog.${stock}`)}>
            <UnstyledButton
              component={Link}
              to={`/inventory?variant=${encodeURIComponent(ids.join(","))}`}
              className={classes.stock}
            >
              <SpoolGauges spools={owned} />
              {formatWeight(totalWeight(owned), i18n.language)},{" "}
              {t("inventory.n_spools", { count: owned.length })}
              <IconChevronRight size={16} className={classes.chevron} />
            </UnstyledButton>
          </SheetDetail>
        )}
      </dl>
    </>
  );
}
