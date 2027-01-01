import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { AmsSlot, Printer } from "../../api";
import { AmsIcon } from "../AmsIcon";
import { amsLabel } from "../amsLabel";
import { ReportUnknownFilamentAlert } from "../ReportUnknownFilamentAlert";
import { Sheet, SheetClose, SheetDetail } from "../Sheet";
import sheet from "../Sheet.module.css";
import { spoolHexes, spoolLabels } from "../spoolLabel";
import spoolSheet from "../SpoolSheet.module.css";
import classes from "./SlotSheet.module.css";
import { SpoolWheel } from "./SpoolWheel";

export interface SlotInPrinter {
  printer: Printer;
  slot: AmsSlot;
}

export function SlotSheet({
  target,
  onClose,
}: {
  target: SlotInPrinter | undefined;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [shown, setShown] = useState(target);
  if (target && target !== shown) setShown(target);
  if (!shown) return null;

  const { printer, slot } = shown;
  const { reading } = slot;
  const labels = reading && spoolLabels(reading);
  const model = printer.ams_units.find((u) => u.id === slot.ams_id)?.model;

  return (
    <Sheet opened={target != null} onClose={onClose}>
      {({ Title, grip }) => (
        <>
          <div className={sheet.grip} {...grip}>
            {grip && <div className={sheet.handle} />}
            <div className={spoolSheet.head}>
              <SpoolWheel
                hexes={reading ? spoolHexes(reading) : []}
                percent={reading?.remain ?? 100}
                size={88}
              />
              <div className={spoolSheet.titles}>
                <Title className={sheet.title}>
                  {labels?.primary || t("slot.unidentified")}
                </Title>
                {labels?.secondary && (
                  <div className={sheet.secondary}>{labels.secondary}</div>
                )}
              </div>
              <SheetClose onClick={onClose} />
            </div>
          </div>
          {slot.match_type === "unknown" && reading ? (
            <ReportUnknownFilamentAlert
              source={reading}
              matchType={slot.match_type}
            />
          ) : (
            <div className={classes.about}>
              {t(`status.${slot.match_type}.description`)}
            </div>
          )}
          <dl className={sheet.details}>
            <SheetDetail label={t("inventory.location")}>
              <AmsIcon label={t("inventory.in_ams")} />
              {[
                printer.name,
                amsLabel(slot.ams_id, model),
                slot.slot_id + 1,
              ].join(" · ")}
            </SheetDetail>
          </dl>
        </>
      )}
    </Sheet>
  );
}
