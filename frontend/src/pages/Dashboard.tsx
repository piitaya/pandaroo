import { Alert, Loader } from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";
import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import type { AmsSlot, Printer } from "../api";
import { EmptyStateCard } from "../components/EmptyStateCard";
import { PrinterBlock } from "../components/live/PrinterBlock";
import { SlotSheet } from "../components/live/SlotSheet";
import { PageShell } from "../components/PageShell";
import { SpoolSheet } from "../components/SpoolSheet";
import { usePrinters, useSlotSpool } from "../hooks";
import { useDropMissingSheet, useSheetParam } from "../lib/useSheetParam";
import classes from "./Dashboard.module.css";

export default function DashboardPage() {
  const { data: allPrinters = [], isLoading, error } = usePrinters();
  const { t } = useTranslation();
  const printers = allPrinters.filter((p) => p.enabled);

  if (isLoading) {
    return (
      <PageShell title={t("nav.live")}>
        <Loader />
      </PageShell>
    );
  }
  if (error) {
    return (
      <PageShell title={t("nav.live")}>
        <Alert color="red" title={t("dashboard.failed_to_load")}>
          {error.message}
        </Alert>
      </PageShell>
    );
  }
  if (allPrinters.length === 0) {
    return (
      <PageShell title={t("nav.live")}>
        <EmptyStateCard
          title={t("dashboard.no_printers_title")}
          description={t("dashboard.no_printers_body")}
          action={{
            label: t("dashboard.no_printers_action"),
            to: "/settings",
            state: { openAdd: true },
            icon: <IconPlus size={16} />,
          }}
        />
      </PageShell>
    );
  }
  if (printers.length === 0) {
    return (
      <PageShell title={t("nav.live")}>
        <EmptyStateCard
          title={t("dashboard.all_disabled_title")}
          description={t("dashboard.all_disabled_body")}
          action={{
            label: t("dashboard.all_disabled_action"),
            to: "/settings",
            variant: "default",
          }}
        />
      </PageShell>
    );
  }
  return <Printers printers={printers} />;
}

function slotKey(printer: Printer, slot: AmsSlot): string {
  return [printer.serial, slot.ams_id, slot.slot_id].join("/");
}

function Printers({ printers }: { printers: readonly Printer[] }) {
  const { t } = useTranslation();
  const sheet = useSheetParam("slot");
  const target = printers
    .flatMap((printer) =>
      printer.ams_units
        .flatMap((u) => u.slots)
        .map((slot) => ({ printer, slot })),
    )
    .find(
      ({ printer, slot }) =>
        slot.match_type !== "empty" && slotKey(printer, slot) === sheet.value,
    );
  useDropMissingSheet("slot", sheet.value != null && !target);
  const spool = useSlotSpool(target?.slot.reading?.tag_id);

  return (
    <PageShell title={t("nav.live")}>
      <div
        className={classes.printers}
        style={{ "--columns": printers.length } as CSSProperties}
      >
        {printers.map((printer) => (
          <PrinterBlock
            key={printer.serial}
            printer={printer}
            onOpen={(slot) => sheet.open(slotKey(printer, slot))}
          />
        ))}
      </div>
      <SpoolSheet spool={spool} onClose={sheet.close} />
      <SlotSheet target={spool ? undefined : target} onClose={sheet.close} />
    </PageShell>
  );
}
