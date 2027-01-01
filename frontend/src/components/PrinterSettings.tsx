import { UnstyledButton } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useConfig, useRemovePrinter, useReorderPrinters } from "../hooks";
import type { PrinterConfig } from "../api";
import { Section } from "./Section";
import { SettingRow } from "./SettingRow";
import { SortablePrinterRow } from "./SortablePrinterRow";
import { PrinterFormModal } from "./PrinterFormModal";
import { ConfirmModal } from "./ConfirmModal";
import classes from "./PrinterSettings.module.css";

export function PrinterSettings() {
  const { data, error } = useConfig();
  const { t } = useTranslation();
  const remove = useRemovePrinter();
  const reorder = useReorderPrinters();
  const [opened, { open, close }] = useDisclosure(false);
  const [editing, setEditing] = useState<PrinterConfig | null>(null);
  const [toRemove, setToRemove] = useState<PrinterConfig | null>(null);

  // Auto-open the add-printer modal when routed here with state.openAdd
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const state = location.state as { openAdd?: boolean } | null;
    if (state?.openAdd) {
      setEditing(null);
      open();
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // Local mirror of printer order for smooth DnD animation
  const remotePrinters = useMemo(() => data?.printers ?? [], [data]);
  const [orderedPrinters, setOrderedPrinters] =
    useState<PrinterConfig[]>(remotePrinters);
  const remoteKey = useMemo(
    () => remotePrinters.map((p) => p.serial).join("|"),
    [remotePrinters],
  );
  useEffect(() => {
    setOrderedPrinters((prev) => {
      const prevKey = prev.map((p) => p.serial).join("|");
      if (prevKey === remoteKey) {
        const bySerial = new Map(remotePrinters.map((p) => [p.serial, p]));
        return prev.map((p) => bySerial.get(p.serial) ?? p);
      }
      return remotePrinters;
    });
  }, [remoteKey, remotePrinters]);

  const openNew = () => {
    setEditing(null);
    open();
  };
  const openEdit = (p: PrinterConfig) => {
    setEditing(p);
    open();
  };

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !data) return;
    const oldIndex = orderedPrinters.findIndex((p) => p.serial === active.id);
    const newIndex = orderedPrinters.findIndex((p) => p.serial === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const next = arrayMove(orderedPrinters, oldIndex, newIndex);
    setOrderedPrinters(next);
    reorder.mutate({ ...data, printers: next });
  };

  return (
    <>
      <Section title={t("printers.title")}>
        {!data ? (
          <SettingRow
            label={error ? t("printers.failed_to_load") : "…"}
            hint={error?.message}
          />
        ) : orderedPrinters.length === 0 ? (
          <SettingRow label={t("printers.none")} />
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={onDragEnd}
          >
            <SortableContext
              items={orderedPrinters.map((p) => p.serial)}
              strategy={verticalListSortingStrategy}
            >
              {orderedPrinters.map((p) => (
                <SortablePrinterRow
                  key={p.serial}
                  printer={p}
                  canMove={orderedPrinters.length > 1}
                  onOpen={() => openEdit(p)}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}
        <UnstyledButton className={classes.add} onClick={openNew}>
          {t("printers.add_printer")}
        </UnstyledButton>
      </Section>

      <PrinterFormModal
        opened={opened}
        onClose={close}
        editing={editing}
        onDelete={(p) => {
          close();
          setToRemove(p);
        }}
      />

      <ConfirmModal
        opened={toRemove !== null}
        onClose={() => setToRemove(null)}
        onConfirm={() => {
          if (!toRemove) return;
          remove.mutate(toRemove.serial, {
            onSettled: () => setToRemove(null),
          });
        }}
        title={t("printers.remove_confirm_title")}
        body={t("printers.remove_confirm_body", { name: toRemove?.name ?? "" })}
        loading={remove.isPending}
      />
    </>
  );
}
