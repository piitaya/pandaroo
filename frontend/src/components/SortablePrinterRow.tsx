import { ActionIcon, UnstyledButton } from "@mantine/core";
import { IconChevronRight, IconGripVertical } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import type { PrinterConfig } from "../api";
import classes from "./SortablePrinterRow.module.css";
import { useSortableItem } from "./useSortableItem";

export function SortablePrinterRow({
  printer,
  canMove,
  onOpen,
}: {
  printer: PrinterConfig;
  canMove: boolean;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, isDragging, style } =
    useSortableItem(printer.serial);

  return (
    <div ref={setNodeRef} style={style} className={classes.row}>
      <UnstyledButton className={classes.open} onClick={onOpen}>
        <span className={classes.name}>{printer.name}</span>
        <span className={classes.detail}>
          {printer.enabled ? printer.host : t("printers.disabled")}
        </span>
        <IconChevronRight size={16} className={classes.chevron} />
      </UnstyledButton>
      {canMove && (
        <ActionIcon
          variant="subtle"
          color="gray"
          size="lg"
          aria-label={t("common.drag_handle")}
          className={classes.handle}
          style={{ cursor: isDragging ? "grabbing" : "grab" }}
          {...attributes}
          {...listeners}
        >
          <IconGripVertical size={16} />
        </ActionIcon>
      )}
    </div>
  );
}
