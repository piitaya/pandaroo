import { useTranslation } from "react-i18next";
import {
  Sheet,
  SheetActions,
  SheetButton,
  SheetCancel,
  SheetHeader,
} from "./Sheet";
import sheet from "./Sheet.module.css";

interface ConfirmModalProps {
  opened: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body?: string;
  loading?: boolean;
}

export function ConfirmModal({
  opened,
  onClose,
  onConfirm,
  title,
  body,
  loading,
}: ConfirmModalProps) {
  const { t } = useTranslation();
  return (
    <Sheet opened={opened} onClose={onClose}>
      {(parts) => (
        <>
          <SheetHeader title={title} onClose={onClose} {...parts} />
          {body && <p className={sheet.text}>{body}</p>}
          <SheetActions>
            <SheetCancel onClick={onClose} />
            <SheetButton color="red" loading={loading} onClick={onConfirm}>
              {t("common.remove")}
            </SheetButton>
          </SheetActions>
        </>
      )}
    </Sheet>
  );
}
