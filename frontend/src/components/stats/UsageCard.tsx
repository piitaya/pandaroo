import { SegmentedControl } from "@mantine/core";
import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import type { UsageResponse } from "@pandaroo/shared";
import type { Spool } from "../../api";
import {
  FILAMENT_COLOR_BACKGROUND,
  toFilaments,
} from "../../lib/filamentSearch";
import { formatWeight } from "../../lib/format";
import {
  byMaterial,
  summarizeUsage,
  toDay,
  USAGE_MATERIALS,
  USAGE_PERIODS,
  type FilamentUse,
  type UsageBucket,
  type UsagePeriod,
} from "../../lib/usage";
import { ColorSwatch, swatchBackground } from "../ColorSwatch";
import { filamentLink } from "./filamentLink";
import { formatBucket } from "./formatBucket";
import { UsageChart, type BarPart } from "./UsageChart";
import classes from "./UsageCard.module.css";

const TOP_COUNT = 6;

const GROUPINGS = ["color", "material"] as const;
type Grouping = (typeof GROUPINGS)[number];

function materialColor(material: string): string {
  const index = USAGE_MATERIALS.indexOf(material);
  return index < 0 ? "var(--material-other)" : `var(--material-${index + 1})`;
}

const PARTS: Record<Grouping, (bucket: UsageBucket) => BarPart[]> = {
  color: ({ filaments }) =>
    filaments.map(({ filament, grams }) => ({
      key: filament.key,
      grams,
      background:
        swatchBackground(filament.hexes, true) ??
        FILAMENT_COLOR_BACKGROUND.clear,
    })),
  material: ({ filaments }) =>
    byMaterial(filaments).map(({ material, grams }) => ({
      key: material,
      grams,
      background: materialColor(material),
    })),
};

export function UsageCard({
  usage,
  spools,
}: {
  usage: UsageResponse;
  spools: readonly Spool[];
}) {
  const { t, i18n } = useTranslation();
  const [period, setPeriod] = useState<UsagePeriod>("days");
  const [grouping, setGrouping] = useState<Grouping>("color");
  const [active, setActive] = useState<number | null>(null);
  const today = toDay(new Date());
  const filaments = useMemo(
    () => toFilaments([...spools, ...usage.archived_spools]),
    [spools, usage.archived_spools],
  );
  const {
    buckets,
    total,
    filaments: used,
  } = useMemo(
    () => summarizeUsage({ entries: usage.entries, filaments, period, today }),
    [usage.entries, filaments, period, today],
  );
  const bucket = active == null ? null : buckets[active];

  return (
    <div className={classes.card}>
      <div className={classes.main}>
        <div className={classes.header}>
          <div className={classes.figures}>
            <h3 className={classes.total}>
              {formatWeight(bucket ? bucket.total : total, i18n.language)}
            </h3>
            <div className={classes.caption}>
              {bucket
                ? formatBucket(bucket, period, i18n.language)
                : t(`stats.used.${period}`)}
            </div>
          </div>
          <SegmentedControl
            aria-label={t("stats.period")}
            value={period}
            onChange={(value) => {
              setPeriod(value as UsagePeriod);
              setActive(null);
            }}
            data={USAGE_PERIODS.map((value) => ({
              value,
              label: t(`stats.periods.${value}`),
            }))}
          />
        </div>
        {used.length > 0 ? (
          <UsageChart
            buckets={buckets}
            partsOf={PARTS[grouping]}
            period={period}
            active={active}
            onActiveChange={setActive}
          />
        ) : (
          <p className={classes.empty}>{t("stats.nothing_used")}</p>
        )}
      </div>
      {used.length > 0 && (
        <div className={classes.top}>
          <div className={classes.topHeader}>
            <h3 className={classes.topTitle}>{t("stats.most_used")}</h3>
            <SegmentedControl
              size="xs"
              aria-label={t("stats.group_by.label")}
              value={grouping}
              onChange={(value) => setGrouping(value as Grouping)}
              data={GROUPINGS.map((value) => ({
                value,
                label: t(`stats.group_by.${value}`),
              }))}
            />
          </div>
          {grouping === "color" ? (
            <TopFilaments
              used={bucket?.filaments ?? used}
              rows={Math.min(used.length, TOP_COUNT)}
              archivedSpools={usage.archived_spools}
            />
          ) : (
            <TopMaterials
              used={bucket?.filaments ?? used}
              rows={Math.min(byMaterial(used).length, TOP_COUNT)}
            />
          )}
        </div>
      )}
    </div>
  );
}

function TopFilaments({
  used,
  rows,
  archivedSpools,
}: {
  used: readonly FilamentUse[];
  rows: number;
  archivedSpools: readonly Spool[];
}) {
  const { t } = useTranslation();
  const shown = [...used].sort((a, b) => b.grams - a.grams).slice(0, TOP_COUNT);

  return (
    <TopList rows={rows}>
      {shown.map(({ filament, grams }) => (
        <li key={filament.key}>
          <Link
            to={filamentLink(filament, archivedSpools)}
            className={classes.topRow}
          >
            <ColorSwatch hexes={filament.hexes} size={28} />
            <TopText
              name={filament.name || t("slot.unidentified")}
              detail={filament.product}
              grams={grams}
              share={grams / shown[0].grams}
              background={swatchBackground(filament.hexes) ?? "var(--soft)"}
            />
          </Link>
        </li>
      ))}
    </TopList>
  );
}

function TopMaterials({
  used,
  rows,
}: {
  used: readonly FilamentUse[];
  rows: number;
}) {
  const { t, i18n } = useTranslation();
  const materials = byMaterial(used).sort((a, b) => b.grams - a.grams);
  const total = materials.reduce((sum, { grams }) => sum + grams, 0);

  return (
    <TopList rows={rows}>
      {materials.slice(0, TOP_COUNT).map(({ material, grams }) => (
        <li key={material} className={classes.topRow}>
          <TopText
            name={material || t("inventory.unknown_material")}
            detail={(grams / total).toLocaleString(i18n.language, {
              style: "percent",
            })}
            grams={grams}
            share={grams / total}
            background={materialColor(material)}
          />
        </li>
      ))}
    </TopList>
  );
}

function TopList({ rows, children }: { rows: number; children: ReactNode }) {
  return (
    <ol
      className={classes.topList}
      style={{ gridTemplateRows: `repeat(${rows}, 48px)` }}
    >
      {children}
    </ol>
  );
}

function TopText({
  name,
  detail,
  grams,
  share,
  background,
}: {
  name: string;
  detail: string;
  grams: number;
  share: number;
  background: string;
}) {
  const { i18n } = useTranslation();
  return (
    <span className={classes.topText}>
      <span className={classes.topName}>{name}</span>
      <span className={classes.topFinish}>{detail}</span>
      <span className={classes.topWeight}>
        {formatWeight(grams, i18n.language)}
      </span>
      <span
        className={classes.topBar}
        style={{ width: `${share * 100}%`, background }}
      />
    </span>
  );
}
