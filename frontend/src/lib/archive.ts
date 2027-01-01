import type { Spool } from "../api";

export function suggestArchive(
  spools: readonly Spool[],
  isLoaded: (tagId: string) => boolean,
): Spool[] {
  return spools.filter((s) => s.remain === 0 && !isLoaded(s.tag_id));
}
