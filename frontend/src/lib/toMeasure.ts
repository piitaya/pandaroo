import type { Spool } from "../api";

export function spoolsToMeasure(spools: readonly Spool[]): Spool[] {
  return spools
    .filter((s) => s.remain == null || s.remain < 0)
    .sort((a, b) => b.first_seen.localeCompare(a.first_seen));
}
