import { Slider, UnstyledButton } from "@mantine/core";
import {
  IconArchive,
  IconHistory,
  IconTrash,
  IconWeight,
} from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Spool } from "../api";
import {
  useArchiveSpool,
  usePatchSpool,
  useRemoveSpool,
  useSpoolLocation,
  useSpoolReportsRemain,
  useSpools,
} from "../hooks";
import {
  remainingWeight,
  toFilaments,
  totalWeight,
} from "../lib/filamentSearch";
import { formatDate, formatWeight } from "../lib/format";
import { AmsIcon } from "./AmsIcon";
import { amsLabel } from "./amsLabel";
import { SpoolWheel } from "./live/SpoolWheel";
import { ReportUnknownFilamentAlert } from "./ReportUnknownFilamentAlert";
import {
  Sheet,
  SheetActions,
  SheetButton,
  SheetCancel,
  SheetClose,
  SheetDetail,
  type SheetParts,
} from "./Sheet";
import sheet from "./Sheet.module.css";
import { spoolHexes, spoolLabels } from "./spoolLabel";
import { SpoolHistory } from "./SpoolHistory";
import classes from "./SpoolSheet.module.css";

interface Props {
  spool: Spool | undefined;
  onClose: () => void;
}

export function SpoolSheet({ spool, onClose }: Props) {
  const [shown, setShown] = useState(spool);
  if (spool && spool !== shown) setShown(spool);

  return (
    <Sheet opened={spool != null} onClose={onClose}>
      {(parts) =>
        shown && (
          <SpoolSheetContent
            key={shown.tag_id}
            spool={shown}
            onClose={onClose}
            {...parts}
          />
        )
      }
    </Sheet>
  );
}

function SpoolSheetContent({
  spool,
  onClose,
  Title,
  grip,
}: SheetParts & {
  spool: Spool;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const location = useSpoolLocation(spool.tag_id);
  const amsManagesRemain = useSpoolReportsRemain(spool.tag_id);
  const patchSpool = usePatchSpool({ quiet: true });
  const archiveSpool = useArchiveSpool();
  const removeSpool = useRemoveSpool({ quiet: true });
  const [mode, setMode] = useState<
    "view" | "adjust" | "history" | "archive" | "remove"
  >("view");
  const known = spool.remain != null && spool.remain >= 0 ? spool.remain : null;
  const [draft, setDraft] = useState(known ?? 0);

  const labels = spoolLabels(spool);
  const { data: spools = [] } = useSpools();
  const others = labels.primary
    ? toFilaments(spools)
        .find((f) => f.spools.some((s) => s.tag_id === spool.tag_id))
        ?.spools.filter((s) => s.tag_id !== spool.tag_id)
    : undefined;
  const othersWeight = totalWeight(others ?? []);
  const isAdjusting = mode === "adjust";
  const percent = isAdjusting ? draft : known;
  const grams = remainingWeight({ ...spool, remain: percent });
  const back = () => setMode("view");
  const save = (remain: number) =>
    patchSpool.mutate(
      { tagId: spool.tag_id, data: { remain } },
      { onSuccess: back },
    );
  const adjustFrom = (remain: number) => {
    setDraft(remain);
    setMode("adjust");
  };

  return (
    <>
      <div className={sheet.grip} {...grip}>
        {grip && <div className={sheet.handle} />}
        <div className={classes.head}>
          <SpoolWheel
            hexes={spoolHexes(spool)}
            percent={percent ?? 100}
            size={88}
          />
          <div className={classes.titles}>
            <Title className={sheet.title}>
              {labels.primary || t("slot.unidentified")}
            </Title>
            {labels.secondary && (
              <div className={sheet.secondary}>{labels.secondary}</div>
            )}
            {percent != null && (
              <div className={classes.weight}>
                <span className={classes.grams}>
                  {grams != null
                    ? formatWeight(grams, i18n.language)
                    : `${percent}%`}
                </span>
                {grams != null && (
                  <span className={sheet.secondary}>
                    {t("inventory.of_weight", {
                      weight: formatWeight(spool.weight, i18n.language),
                    })}
                  </span>
                )}
              </div>
            )}
          </div>
          <SheetClose onClick={onClose} />
        </div>
      </div>

      {isAdjusting && (
        <>
          <Slider
            className={classes.slider}
            value={draft}
            onChange={setDraft}
            label={null}
            size="md"
            thumbSize={26}
            thumbLabel={t("inventory.remain_aria")}
          />
          <SheetActions>
            <SheetCancel onClick={back} />
            <SheetButton
              loading={patchSpool.isPending}
              onClick={() => save(draft)}
            >
              {t("common.save")}
            </SheetButton>
          </SheetActions>
        </>
      )}

      {mode === "history" && (
        <>
          <SpoolHistory spool={spool} />
          <SheetActions>
            <SheetCancel label={t("common.back")} onClick={back} />
          </SheetActions>
        </>
      )}

      {mode === "archive" && (
        <Confirmation
          title={t("archive.confirm_title")}
          text={t("archive.confirm_text")}
          action={t("archive.archive")}
          loading={archiveSpool.isPending}
          onCancel={back}
          onConfirm={() =>
            archiveSpool.mutate(spool.tag_id, { onSuccess: onClose })
          }
        />
      )}

      {mode === "remove" && (
        <Confirmation
          title={t("inventory.remove_title")}
          text={t("inventory.remove_warning")}
          action={t("common.remove")}
          color="red"
          loading={removeSpool.isPending}
          onCancel={back}
          onConfirm={() =>
            removeSpool.mutate(spool.tag_id, { onSuccess: onClose })
          }
        />
      )}

      {mode === "view" && (
        <>
          {known == null && (
            <div className={classes.ask}>
              <div className={classes.question}>
                <IconWeight size={20} stroke={1.75} />
                {t("spool_detail.remain.no_data")}
              </div>
              <SheetActions>
                <SheetButton
                  loading={patchSpool.isPending}
                  onClick={() => save(100)}
                >
                  {spool.weight != null
                    ? t("to_measure.new_with_weight", {
                        weight: formatWeight(spool.weight, i18n.language),
                      })
                    : t("to_measure.new")}
                </SheetButton>
                <SheetButton variant="default" onClick={() => adjustFrom(50)}>
                  {t("inventory.adjust")}
                </SheetButton>
              </SheetActions>
            </div>
          )}
          <ReportUnknownFilamentAlert
            source={spool}
            matchType={spool.match_type}
          />
          <dl className={sheet.details}>
            {location && (
              <SheetDetail label={t("inventory.location")}>
                <AmsIcon label={t("inventory.in_ams")} />
                {[
                  location.printer_name,
                  amsLabel(location.ams_id, location.ams_model),
                  location.slot_id + 1,
                ].join(" · ")}
              </SheetDetail>
            )}
            {others && (
              <SheetDetail label={t("inventory.others")}>
                {others.length > 0
                  ? [
                      othersWeight != null &&
                        formatWeight(othersWeight, i18n.language),
                      t("inventory.n_spools", { count: others.length }),
                    ]
                      .filter(Boolean)
                      .join(", ")
                  : t("inventory.no_others")}
              </SheetDetail>
            )}
            <SheetDetail label={t("slot.fields.last_used")}>
              {spool.last_used
                ? formatDate(spool.last_used, i18n.language)
                : t("inventory.never_used")}
            </SheetDetail>
            <SheetDetail label={t("slot.fields.first_seen")}>
              {formatDate(spool.first_seen, i18n.language)}
            </SheetDetail>
          </dl>
          <div className={classes.tiles}>
            <ActionTile
              icon={IconWeight}
              label={t("inventory.adjust")}
              disabled={amsManagesRemain}
              onClick={() => adjustFrom(known ?? 50)}
            />
            <ActionTile
              icon={IconHistory}
              label={t("history.title")}
              onClick={() => setMode("history")}
            />
            <ActionTile
              icon={IconArchive}
              label={t("archive.archive")}
              disabled={location != null}
              onClick={() => setMode("archive")}
            />
            <ActionTile
              icon={IconTrash}
              label={t("common.remove")}
              danger
              disabled={location != null}
              onClick={() => setMode("remove")}
            />
          </div>
        </>
      )}
    </>
  );
}

function Confirmation({
  title,
  text,
  action,
  color,
  loading,
  onCancel,
  onConfirm,
}: {
  title: string;
  text: string;
  action: string;
  color?: string;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <>
      <div className={classes.question}>{title}</div>
      <p className={sheet.text}>{text}</p>
      <SheetActions>
        <SheetCancel onClick={onCancel} />
        <SheetButton color={color} loading={loading} onClick={onConfirm}>
          {action}
        </SheetButton>
      </SheetActions>
    </>
  );
}

function ActionTile({
  icon: Icon,
  label,
  danger = false,
  disabled = false,
  onClick,
}: {
  icon: typeof IconTrash;
  label: string;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <UnstyledButton
      className={classes.tile}
      data-danger={danger || undefined}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon size={22} stroke={1.75} />
      {label}
    </UnstyledButton>
  );
}
