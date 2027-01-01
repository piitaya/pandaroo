import { UnstyledButton } from "@mantine/core";
import {
  IconChevronDown,
  IconChevronRight,
  IconWeight,
} from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Spool } from "../../api";
import { useIsMobile } from "../../lib/breakpoints";
import { formatDate } from "../../lib/format";
import { spoolsToMeasure } from "../../lib/toMeasure";
import { ColorSwatch } from "../ColorSwatch";
import { spoolHexes, spoolLabels } from "../spoolLabel";
import classes from "./SpoolsToMeasure.module.css";

export function SpoolsToMeasure({
  spools,
  onOpen,
}: {
  spools: readonly Spool[];
  onOpen: (tagId: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const isMobile = useIsMobile();
  const [isOpen, setOpen] = useState(false);
  const toMeasure = useMemo(() => spoolsToMeasure(spools), [spools]);
  if (toMeasure.length === 0) return null;

  const single = toMeasure.length === 1 ? toMeasure[0] : null;
  const nameOf = (spool: Spool) =>
    spoolLabels(spool).primary || t("slot.unidentified");

  return (
    <div className={classes.card}>
      <UnstyledButton
        className={classes.row}
        aria-expanded={single ? undefined : isOpen}
        onClick={() => (single ? onOpen(single.tag_id) : setOpen(!isOpen))}
      >
        <span className={classes.icon}>
          <IconWeight size={20} stroke={1.75} />
        </span>
        <span className={classes.label}>{t("to_measure.title")}</span>
        <span className={classes.secondary}>
          {single
            ? nameOf(single)
            : t("inventory.n_spools", { count: toMeasure.length })}
        </span>
        {single ? (
          <IconChevronRight size={16} className={classes.chevron} />
        ) : (
          <IconChevronDown
            size={16}
            className={classes.chevron}
            data-open={isOpen || undefined}
          />
        )}
      </UnstyledButton>
      {!single &&
        isOpen &&
        toMeasure.map((spool) => (
          <UnstyledButton
            key={spool.tag_id}
            className={`${classes.row} ${classes.spool}`}
            onClick={() => onOpen(spool.tag_id)}
          >
            <ColorSwatch hexes={spoolHexes(spool)} size={isMobile ? 34 : 28} />
            <span className={classes.text}>
              <span className={classes.name}>{nameOf(spool)}</span>
              <span className={classes.details}>
                <span className={classes.product}>
                  {spoolLabels(spool).secondary}
                </span>
                <span className={classes.date}>
                  {t("to_measure.added", {
                    date: formatDate(spool.first_seen, i18n.language),
                  })}
                </span>
              </span>
            </span>
            <IconChevronRight size={16} className={classes.chevron} />
          </UnstyledButton>
        ))}
    </div>
  );
}
