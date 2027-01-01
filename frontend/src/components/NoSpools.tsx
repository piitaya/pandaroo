import { IconPlus } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useArchivedSpools, usePrinters } from "../hooks";
import { EmptyStateCard } from "./EmptyStateCard";
import { ArchiveLink } from "./inventory/ArchiveLink";

export function NoSpools() {
  const { t } = useTranslation();
  const { data: printers } = usePrinters();
  const { data: archived } = useArchivedSpools();
  const needsPrinter = printers?.length === 0;

  return (
    <>
      <EmptyStateCard
        title={t("spools.empty_title")}
        description={
          needsPrinter ? t("spools.empty_no_printer") : t("spools.empty_body")
        }
        action={
          needsPrinter
            ? {
                label: t("dashboard.no_printers_action"),
                to: "/settings",
                state: { openAdd: true },
                icon: <IconPlus size={16} />,
              }
            : undefined
        }
      />
      {archived && archived.length > 0 && <ArchiveLink spools={[]} />}
    </>
  );
}
