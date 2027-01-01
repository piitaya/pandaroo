import type { Spool, UsageEntry } from "@pandaroo/shared";
import {
  FILAMENT_COLORS,
  mainColor,
  remainingWeight,
  toFilaments,
  totalWeight,
  type Filament,
} from "./filamentSearch";

const DAY_MS = 24 * 60 * 60 * 1000;

export type UsagePeriod = "days" | "weeks" | "months";
export const USAGE_PERIODS: readonly UsagePeriod[] = [
  "days",
  "weeks",
  "months",
];

export interface FilamentUse {
  filament: Filament;
  grams: number;
}

export interface UsageBucket {
  from: number;
  to: number;
  total: number;
  filaments: FilamentUse[];
}

export interface UsageSummary {
  buckets: UsageBucket[];
  total: number;
  filaments: FilamentUse[];
}

export function toDay(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;
}

export function fromDay(day: number): Date {
  const date = new Date(day * DAY_MS);
  return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function parseDay(day: string): number {
  return Date.parse(day) / DAY_MS;
}

function colorRank(filament: Filament): number {
  const color = mainColor(filament);
  return color ? FILAMENT_COLORS.indexOf(color) : FILAMENT_COLORS.length;
}

function inColorOrder(filaments: readonly Filament[]): Filament[] {
  return [...filaments].sort((a, b) => colorRank(a) - colorRank(b));
}

function sum(items: readonly { grams: number }[]): number {
  return items.reduce((total, { grams }) => total + grams, 0);
}

function periodRanges(period: UsagePeriod, today: number) {
  if (period === "months") {
    const now = fromDay(today);
    const monthStart = (offset: number) =>
      toDay(new Date(now.getFullYear(), now.getMonth() + offset, 1));
    return Array.from({ length: 12 }, (_, i) => ({
      from: monthStart(i - 11),
      to: monthStart(i - 10) - 1,
    }));
  }
  const [count, size] = period === "days" ? [30, 1] : [13, 7];
  const first = today - count * size + 1;
  return Array.from({ length: count }, (_, i) => ({
    from: first + i * size,
    to: first + (i + 1) * size - 1,
  }));
}

export function summarizeUsage({
  entries,
  filaments,
  period,
  today,
}: {
  entries: readonly UsageEntry[];
  filaments: readonly Filament[];
  period: UsagePeriod;
  today: number;
}): UsageSummary {
  const sorted = inColorOrder(filaments);
  const byTag = new Map(
    sorted.flatMap((f) => f.spools.map((s) => [s.tag_id, f] as const)),
  );
  const used = entries.map((e) => ({
    ...e,
    day: Math.min(parseDay(e.day), today),
  }));

  const usedBetween = (from: number, to: number) => {
    const grams = new Map<Filament, number>();
    for (const use of used) {
      const filament = byTag.get(use.tag_id);
      if (!filament || use.day < from || use.day > to) continue;
      grams.set(filament, (grams.get(filament) ?? 0) + use.grams);
    }
    const uses = sorted.flatMap((filament) => {
      const weight = grams.get(filament);
      return weight ? [{ filament, grams: weight }] : [];
    });
    return { total: sum(uses), filaments: uses };
  };

  const ranges = periodRanges(period, today);
  return {
    buckets: ranges.map((range) => ({
      ...range,
      ...usedBetween(range.from, range.to),
    })),
    ...usedBetween(ranges[0].from, ranges.at(-1)!.to),
  };
}

export const USAGE_MATERIALS = ["PLA", "PETG", "ABS", "ASA", "TPU-AMS", "PC"];

export interface MaterialUse {
  material: string;
  grams: number;
}

export function byMaterial(uses: readonly FilamentUse[]): MaterialUse[] {
  const rank = (material: string) => {
    const index = USAGE_MATERIALS.indexOf(material);
    return index < 0 ? USAGE_MATERIALS.length : index;
  };
  const grams = new Map<string, number>();
  for (const use of uses) {
    const { material } = use.filament;
    grams.set(material, (grams.get(material) ?? 0) + use.grams);
  }
  return [...grams]
    .map(([material, weight]) => ({ material, grams: weight }))
    .sort((a, b) => rank(a.material) - rank(b.material));
}

export interface SpoolLevel {
  day: number;
  grams: number;
}

export function spoolLevels(
  entries: readonly UsageEntry[],
  spool: Spool,
  today: number,
): SpoolLevel[] {
  const left = remainingWeight(spool);
  const uses = entries
    .filter((e) => e.tag_id === spool.tag_id)
    .map(({ day, grams }) => ({ day: Math.min(parseDay(day), today), grams }))
    .sort((a, b) => b.day - a.day);
  if (left == null || uses.length === 0) return [];

  const levels: SpoolLevel[] = [];
  if (today > uses[0].day) levels.push({ day: today, grams: left });
  let grams = left;
  for (const use of uses) {
    levels.push({ day: use.day, grams });
    grams = Math.min(grams + use.grams, spool.weight ?? Infinity);
  }
  const added = parseDay(spool.first_seen.slice(0, 10));
  levels.push({ day: Math.min(added, uses.at(-1)!.day - 1), grams });
  return levels.reverse();
}

export function summarizeStock(spools: readonly Spool[]) {
  const byWeight = (
    a: { spools: Spool[]; grams: number | null },
    b: { spools: Spool[]; grams: number | null },
  ) => (b.grams ?? 0) - (a.grams ?? 0) || b.spools.length - a.spools.length;
  const groupBy = (
    filaments: readonly Filament[],
    nameOf: (filament: Filament) => string,
  ) =>
    [...new Set(filaments.map(nameOf))]
      .map((name) => {
        const inGroup = filaments.filter((f) => nameOf(f) === name);
        const spools = inGroup.flatMap((f) => f.spools);
        return { name, filaments: inGroup, spools, grams: totalWeight(spools) };
      })
      .sort(byWeight);

  const filaments = inColorOrder(toFilaments(spools)).filter((f) => f.material);
  return groupBy(filaments, (f) => f.material).map((group) => ({
    ...group,
    finishes: groupBy(group.filaments, ({ material, finish, product }) =>
      finish && material !== "Support" ? finish : product,
    ),
  }));
}

export function axisStep(max: number): number {
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(max, 20) / 2));
  return (
    [1, 2, 2.5, 5, 10].find((n) => max / (n * magnitude) <= 3)! * magnitude
  );
}
