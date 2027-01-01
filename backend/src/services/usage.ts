import type { UsageEntry, UsageResponse } from "@pandaroo/shared";
import type { RemainReading } from "../db/spool-history.repository.js";

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function groupBy<T>(
  items: readonly T[],
  keyOf: (item: T) => string,
): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const group = groups.get(keyOf(item));
    if (group) group.push(item);
    else groups.set(keyOf(item), [item]);
  }
  return groups;
}

// The AMS sometimes reports 0 for a spool that still has filament.
function withoutFalseZeros(readings: readonly RemainReading[]) {
  const lastFilled = readings.map((r) => r.remain > 0).lastIndexOf(true);
  return readings.filter((r, i) => r.remain > 0 || i > lastFilled);
}

// The AMS estimate goes up and down by tens of percent during a print, so only
// the first and last readings of a day are kept. Readings that go up are merged
// with the ones before them. The latest one is the level shown in the app, so it
// counts once more.
function neverRising(levels: readonly number[]): number[] {
  const blocks: number[][] = [];
  for (const level of levels) {
    let block = [level];
    while (blocks.length > 0 && median(blocks.at(-1)!) < median(block))
      block = [...blocks.pop()!, ...block];
    blocks.push(block);
  }
  return blocks.flatMap((block) => {
    const level = median(block);
    return block.map(() => level);
  });
}

export type Usage = Pick<UsageResponse, "since" | "entries">;

export function computeUsage(readings: readonly RemainReading[]): Usage {
  const entries: UsageEntry[] = [];
  for (const [tagId, all] of groupBy(readings, (r) => r.tagId)) {
    const byDay = groupBy(withoutFalseZeros(all), (r) =>
      r.createdAt.slice(0, 10),
    );
    const kept = [...byDay.values()].flatMap((day) => [day[0], day.at(-1)!]);
    kept.push(kept.at(-1)!);
    const levels = neverRising(kept.map((r) => r.remain));
    const usedByDay = new Map<string, number>();
    for (let i = 1; i < kept.length; i++) {
      const day = kept[i].createdAt.slice(0, 10);
      const used = levels[i - 1] - levels[i];
      if (used > 0) usedByDay.set(day, (usedByDay.get(day) ?? 0) + used);
    }
    for (const [day, used] of usedByDay)
      entries.push({
        tag_id: tagId,
        day,
        grams: (used * all[0].weight) / 100,
      });
  }
  return {
    since: readings[0]?.createdAt.slice(0, 10) ?? null,
    entries: entries.sort((a, b) => a.day.localeCompare(b.day)),
  };
}
