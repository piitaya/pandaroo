import { useRef, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useIsMobile } from "../../lib/breakpoints";
import { formatWeight } from "../../lib/format";
import {
  axisStep,
  fromDay,
  type UsageBucket,
  type UsagePeriod,
} from "../../lib/usage";
import { formatBucket } from "./formatBucket";
import classes from "./UsageChart.module.css";

export interface BarPart {
  key: string;
  grams: number;
  background: string;
}

const ARROWS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

export function UsageChart({
  buckets,
  partsOf,
  period,
  active,
  onActiveChange,
}: {
  buckets: readonly UsageBucket[];
  partsOf: (bucket: UsageBucket) => BarPart[];
  period: UsagePeriod;
  active: number | null;
  onActiveChange: (index: number | null) => void;
}) {
  const { t, i18n } = useTranslation();
  const isMobile = useIsMobile();
  const columns = useRef<(HTMLButtonElement | null)[]>([]);
  const isTouch = useRef(false);

  const max = Math.max(...buckets.map((b) => b.total));
  const step = axisStep(max);
  const top = Math.max(1, Math.ceil(max / step)) * step;
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);

  const axisLabel = (index: number): string | null => {
    const date = fromDay(buckets[index].from);
    if (period === "days") {
      if (index % 7 !== 1) return null;
      return date.toLocaleDateString(i18n.language, {
        day: "numeric",
        month: "short",
      });
    }
    if (period === "weeks") {
      const last = fromDay(buckets[index].to);
      if (last.getDate() > 7) return null;
      return last.toLocaleDateString(i18n.language, { month: "short" });
    }
    return date.toLocaleDateString(i18n.language, {
      month: isMobile ? "narrow" : "short",
    });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const move = ARROWS[event.key];
    if (!move) return;
    event.preventDefault();
    const next = (active ?? buckets.length - 1) + move;
    columns.current[Math.min(Math.max(next, 0), buckets.length - 1)]?.focus();
  };

  return (
    <div
      className={classes.chart}
      role="group"
      aria-label={t("stats.chart_label")}
      onKeyDown={onKeyDown}
      onPointerLeave={(e) => e.pointerType !== "touch" && onActiveChange(null)}
      onBlur={(e) =>
        !e.currentTarget.contains(e.relatedTarget) && onActiveChange(null)
      }
    >
      {ticks.map((tick) => (
        <div
          key={tick}
          className={classes.tick}
          style={{ bottom: `${(tick / top) * 100}%` }}
        >
          <span>{tick > 0 && formatWeight(tick, i18n.language)}</span>
        </div>
      ))}
      <div
        className={classes.columns}
        data-active={active != null || undefined}
      >
        {buckets.map((bucket, index) => (
          <button
            key={bucket.from}
            ref={(element) => {
              columns.current[index] = element;
            }}
            type="button"
            className={classes.slot}
            data-active={index === active || undefined}
            tabIndex={index === (active ?? buckets.length - 1) ? 0 : -1}
            aria-label={`${formatBucket(bucket, period, i18n.language)}, ${formatWeight(bucket.total, i18n.language)}`}
            onPointerEnter={(e) =>
              e.pointerType !== "touch" &&
              onActiveChange(bucket.total > 0 ? index : null)
            }
            onFocus={(e) =>
              e.target.matches(":focus-visible") && onActiveChange(index)
            }
            onPointerDown={(e) => {
              isTouch.current = e.pointerType === "touch";
            }}
            onClick={() =>
              onActiveChange(
                bucket.total === 0 || (isTouch.current && index === active)
                  ? null
                  : index,
              )
            }
          >
            {bucket.total > 0 && (
              <span
                className={classes.column}
                style={{ height: `${(bucket.total / top) * 100}%` }}
              >
                {partsOf(bucket).map(({ key, grams, background }) => (
                  <span
                    key={key}
                    className={classes.part}
                    style={{ flexGrow: grams, background }}
                  />
                ))}
              </span>
            )}
            <span className={classes.label}>{axisLabel(index)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
