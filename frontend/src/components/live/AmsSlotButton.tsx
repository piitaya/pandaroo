import { UnstyledButton } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { AmsSlot } from "../../api";
import { useSlotSpool } from "../../hooks";
import { remainingWeight } from "../../lib/filamentSearch";
import { formatWeight } from "../../lib/format";
import { spoolHexes, spoolLabels } from "../spoolLabel";
import classes from "./AmsBlock.module.css";
import { EmptyWheel, SpoolWheel } from "./SpoolWheel";

export function AmsSlotButton({
  slot,
  showNumber,
  onOpen,
}: {
  slot: AmsSlot;
  showNumber: boolean;
  onOpen: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { reading } = slot;
  const tracked = useSlotSpool(reading?.tag_id);
  const number = showNumber && (
    <span className={classes.number} aria-hidden>
      {slot.slot_id + 1}
    </span>
  );

  if (slot.match_type === "empty") {
    return (
      <div className={classes.slot}>
        {number}
        <EmptyWheel />
        <div className={classes.empty}>{t("status.empty.label")}</div>
      </div>
    );
  }

  const remain = reading?.remain ?? tracked?.remain ?? null;
  const weight = formatWeight(
    reading ? remainingWeight({ weight: reading.weight, remain }) : null,
    i18n.language,
  );
  const filament = reading
    ? spoolLabels({ ...reading, color_name: slot.color_name }).primary
    : t("slot.unidentified");

  return (
    <UnstyledButton
      className={classes.slot}
      aria-label={t("dashboard.slot_aria", {
        slot: slot.slot_id + 1,
        filament,
        weight,
      })}
      onClick={onOpen}
    >
      {number}
      <SpoolWheel
        hexes={reading ? spoolHexes(reading) : []}
        percent={remain ?? 100}
      />
      <div className={classes.weight}>{reading ? weight : "?"}</div>
      {reading && (
        <div className={classes.product}>
          {reading.product || reading.material}
        </div>
      )}
    </UnstyledButton>
  );
}
