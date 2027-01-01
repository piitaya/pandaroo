import { Loader } from "@mantine/core";
import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import type { Spool } from "../api";
import { useUsage } from "../hooks";
import { formatDate, formatWeight } from "../lib/format";
import { fromDay, spoolLevels, toDay, type SpoolLevel } from "../lib/usage";
import sheet from "./Sheet.module.css";
import classes from "./SpoolHistory.module.css";

const ARROWS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

export function SpoolHistory({ spool }: { spool: Spool }) {
  const { t, i18n } = useTranslation();
  const { data: usage, error } = useUsage();
  const [active, setActive] = useState<number | null>(null);

  if (error) return <p className={sheet.text}>{t("history.failed_to_load")}</p>;
  if (!usage) return <Loader className={classes.loader} size="sm" />;

  const today = toDay(new Date());
  const levels = spoolLevels(usage.entries, spool, today);
  if (levels.length === 0)
    return (
      <p className={`${sheet.text} ${classes.empty}`}>{t("history.empty")}</p>
    );

  const date = (day: number) => formatDate(fromDay(day), i18n.language);
  const first = levels[0];
  const last = levels[levels.length - 1];
  const level = active == null ? undefined : levels[active];

  return (
    <div className={classes.history}>
      <div className={classes.header}>
        <h3 className={classes.title}>{t("history.left")}</h3>
        {level && (
          <span className={sheet.secondary}>
            {t("history.left_on", {
              weight: formatWeight(level.grams, i18n.language),
              date: date(level.day),
            })}
          </span>
        )}
      </div>
      <LevelChart
        levels={levels}
        top={spool.weight ?? first.grams}
        active={active}
        onActiveChange={setActive}
      />
      <div className={classes.dates}>
        <span>{date(first.day)}</span>
        <span>{last.day === today ? t("history.today") : date(last.day)}</span>
      </div>
    </div>
  );
}

function LevelChart({
  levels,
  top,
  active,
  onActiveChange,
}: {
  levels: readonly SpoolLevel[];
  top: number;
  active: number | null;
  onActiveChange: (index: number | null) => void;
}) {
  const { t, i18n } = useTranslation();
  const end = levels.length - 1;
  const start = levels[0].day;
  const x = (level: SpoolLevel) =>
    ((level.day - start) / (levels[end].day - start)) * 100;
  const y = (level: SpoolLevel) => 100 - (level.grams / top) * 100;

  const line = levels
    .map((l, i) => (i === 0 ? `M0 ${y(l)}` : `H${x(l)} V${y(l)}`))
    .join(" ");
  const shown = levels[active ?? end];

  const pick = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const position = ((event.clientX - box.left) / box.width) * 100;
    const distances = levels.map((l) => Math.abs(x(l) - position));
    onActiveChange(distances.indexOf(Math.min(...distances)));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const move = ARROWS[event.key];
    if (!move) return;
    event.preventDefault();
    onActiveChange(Math.min(Math.max((active ?? end) + move, 0), end));
  };

  return (
    <div className={classes.chart}>
      {[top, top / 2, 0].map((grams) => (
        <div
          key={grams}
          className={classes.tick}
          style={{ bottom: `${(grams / top) * 100}%` }}
        >
          <span>{grams > 0 && formatWeight(grams, i18n.language)}</span>
        </div>
      ))}
      <div
        className={classes.plot}
        role="slider"
        tabIndex={0}
        aria-label={t("history.left")}
        aria-valuemin={0}
        aria-valuemax={end}
        aria-valuenow={active ?? end}
        aria-valuetext={`${formatDate(fromDay(shown.day), i18n.language)}, ${formatWeight(shown.grams, i18n.language)}`}
        onPointerDown={pick}
        onPointerMove={pick}
        onPointerLeave={(e) =>
          e.pointerType === "mouse" && onActiveChange(null)
        }
        onKeyDown={onKeyDown}
        onBlur={() => onActiveChange(null)}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <path className={classes.area} d={`${line} V100 H0 Z`} />
          <path className={classes.line} d={line} />
        </svg>
        {active != null && (
          <span className={classes.cursor} style={{ left: `${x(shown)}%` }} />
        )}
        <span
          className={classes.dot}
          style={{ left: `${x(shown)}%`, top: `${y(shown)}%` }}
        />
      </div>
    </div>
  );
}
