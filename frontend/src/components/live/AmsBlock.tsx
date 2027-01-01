import { IconDroplet, IconTemperature } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import type { AmsSlot, AmsUnit } from "../../api";
import { amsLabel } from "../amsLabel";
import classes from "./AmsBlock.module.css";
import { AmsSlotButton } from "./AmsSlotButton";

const SLOTS_PER_ROW = 4;

function slotRows({ model, slots }: AmsUnit): AmsSlot[][] {
  // As in Bambu Studio: even slot numbers on the upper row.
  if (model === "AMS 3P" || model === "AMS 3H") {
    return [1, 0].map((side) => slots.filter((s) => s.slot_id % 2 === side));
  }
  const rows: AmsSlot[][] = [];
  for (let i = 0; i < slots.length; i += SLOTS_PER_ROW)
    rows.push(slots.slice(i, i + SLOTS_PER_ROW));
  return rows;
}

export function AmsBlock({
  ams,
  showNozzle,
  onOpen,
}: {
  ams: AmsUnit;
  showNozzle: boolean;
  onOpen: (slot: AmsSlot) => void;
}) {
  const { t } = useTranslation();
  const rows = slotRows(ams);

  return (
    <section
      className={classes.card}
      data-wide={rows.some((r) => r.length > SLOTS_PER_ROW) || undefined}
    >
      <header className={classes.header}>
        <h3 className={classes.title}>{amsLabel(ams.id, ams.model)}</h3>
        {showNozzle && ams.nozzle_id != null && (
          <span className={classes.nozzle}>
            {ams.nozzle_id === 1
              ? t("common.left_nozzle")
              : t("common.right_nozzle")}
          </span>
        )}
        <AmsClimate ams={ams} />
      </header>
      {rows.map((slots, i) => (
        <div key={i} className={classes.row}>
          {slots.map((slot) => (
            <AmsSlotButton
              key={slot.slot_id}
              slot={slot}
              showNumber={ams.slots.length > SLOTS_PER_ROW}
              onOpen={() => onOpen(slot)}
            />
          ))}
        </div>
      ))}
    </section>
  );
}

function AmsClimate({ ams: { humidity, temperature } }: { ams: AmsUnit }) {
  const { t, i18n } = useTranslation();
  const percent = new Intl.NumberFormat(i18n.language, { style: "percent" });
  const degrees = new Intl.NumberFormat(i18n.language, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  return (
    <div className={classes.climate}>
      {humidity != null && (
        <span className={classes.measure}>
          <IconDroplet
            size={16}
            className={classes.droplet}
            role="img"
            aria-label={t("dashboard.humidity")}
          />
          {percent.format(humidity / 100)}
        </span>
      )}
      {temperature != null && (
        <span className={classes.measure}>
          <IconTemperature
            size={16}
            role="img"
            aria-label={t("dashboard.temperature")}
          />
          {degrees.format(temperature)} °C
        </span>
      )}
    </div>
  );
}
