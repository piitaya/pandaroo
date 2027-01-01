import type { AmsSlot, Printer } from "../../api";
import { PrinterEmptyState } from "../PrinterEmptyState";
import { PrinterError } from "../PrinterError";
import { AmsBlock } from "./AmsBlock";
import classes from "./PrinterBlock.module.css";

export function PrinterBlock({
  printer,
  onOpen,
}: {
  printer: Printer;
  onOpen: (slot: AmsSlot) => void;
}) {
  const { name, status, ams_units: units } = printer;
  const nozzles = new Set(
    units.map((u) => u.nozzle_id).filter((id) => id != null),
  );

  return (
    <section className={classes.printer}>
      <h2 className={classes.title} title={name}>
        {name}
      </h2>
      {status.errorCode != null ? (
        <PrinterError
          errorCode={status.errorCode}
          message={status.lastError ?? ""}
        />
      ) : units.length === 0 ? (
        <PrinterEmptyState />
      ) : (
        units.map((ams) => (
          <AmsBlock
            key={ams.id}
            ams={ams}
            showNozzle={nozzles.size > 1}
            onOpen={onOpen}
          />
        ))
      )}
    </section>
  );
}
