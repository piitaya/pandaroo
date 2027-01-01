import {
  Button,
  Drawer,
  Modal,
  UnstyledButton,
  type ButtonProps,
} from "@mantine/core";
import { IconX } from "@tabler/icons-react";
import { useState, type ReactNode, type TouchEvent } from "react";
import { useTranslation } from "react-i18next";
import { useIsMobile } from "../lib/breakpoints";
import classes from "./Sheet.module.css";

const CLOSE_DRAG_DISTANCE = 80;

export interface SheetParts {
  Title: typeof Drawer.Title | typeof Modal.Title;
  grip?: object;
}

interface Props {
  opened: boolean;
  onClose: () => void;
  children: (parts: SheetParts) => ReactNode;
}

function CenteredDialog({ opened, onClose, children }: Props) {
  return (
    <Modal.Root
      opened={opened}
      onClose={onClose}
      centered
      size={420}
      classNames={{ content: classes.dialog }}
    >
      <Modal.Overlay backgroundOpacity={0.38} />
      <Modal.Content>
        <Modal.Body className={classes.body} tabIndex={-1} data-autofocus>
          {children({ Title: Modal.Title })}
        </Modal.Body>
      </Modal.Content>
    </Modal.Root>
  );
}

function BottomSheet({ opened, onClose, children }: Props) {
  const [dragStart, setDragStart] = useState<number | null>(null);
  const [drag, setDrag] = useState(0);

  const grip = {
    onTouchStart: (e: TouchEvent) => setDragStart(e.touches[0].clientY),
    onTouchMove: (e: TouchEvent) => {
      if (dragStart != null)
        setDrag(Math.max(0, e.touches[0].clientY - dragStart));
    },
    onTouchEnd: () => {
      setDragStart(null);
      if (drag > CLOSE_DRAG_DISTANCE) onClose();
      else setDrag(0);
    },
    onTouchCancel: () => {
      setDragStart(null);
      setDrag(0);
    },
  };

  return (
    <Drawer.Root
      opened={opened}
      onClose={onClose}
      onExitTransitionEnd={() => setDrag(0)}
      position="bottom"
      classNames={{ content: classes.sheet }}
      styles={{ content: { translate: `0 ${drag}px` } }}
    >
      <Drawer.Overlay backgroundOpacity={0.38} />
      <Drawer.Content>
        <Drawer.Body className={classes.body} tabIndex={-1} data-autofocus>
          {children({ Title: Drawer.Title, grip })}
        </Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>
  );
}

export function Sheet(props: Props) {
  const Frame = useIsMobile() ? BottomSheet : CenteredDialog;
  return <Frame {...props} />;
}

export function SheetHeader({
  title,
  onClose,
  Title,
  grip,
}: SheetParts & { title: string; onClose: () => void }) {
  return (
    <div className={classes.grip} {...grip}>
      {grip && <div className={classes.handle} />}
      <div className={classes.header}>
        <Title className={classes.title}>{title}</Title>
        <SheetClose onClick={onClose} />
      </div>
    </div>
  );
}

export function SheetActions({ children }: { children: ReactNode }) {
  return <div className={classes.actions}>{children}</div>;
}

export function SheetButton(
  props: ButtonProps & {
    children: ReactNode;
    type?: "button" | "submit";
    onClick?: () => void;
  },
) {
  return <Button flex={1} h={44} {...props} />;
}

export function SheetCancel({
  label,
  onClick,
}: {
  label?: string;
  onClick: () => void;
}) {
  const { t } = useTranslation();
  return (
    <SheetButton
      color="gray"
      variant="light"
      c="inherit"
      style={{ "--button-bg": "var(--panel)" }}
      onClick={onClick}
    >
      {label ?? t("common.cancel")}
    </SheetButton>
  );
}

export function SheetClose({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <UnstyledButton
      className={classes.close}
      aria-label={t("inventory.close_sheet")}
      onClick={onClick}
    >
      <IconX size={18} />
    </UnstyledButton>
  );
}

export function SheetDetail({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className={classes.detail}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
