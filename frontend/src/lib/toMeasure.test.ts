import { expect, it } from "vitest";
import type { Spool } from "../api";
import { spoolsToMeasure } from "./toMeasure";

const spool = (tag_id: string, remain: number | null, first_seen: string) =>
  ({ tag_id, remain, first_seen }) as Spool;

it("lists spools with an unknown weight, newest first", () => {
  const spools = [
    spool("old", null, "2026-01-01T00:00:00.000Z"),
    spool("empty", 0, "2026-02-01T00:00:00.000Z"),
    spool("full", 100, "2026-03-01T00:00:00.000Z"),
    spool("new", null, "2026-04-01T00:00:00.000Z"),
    spool("unread", -1, "2026-03-01T00:00:00.000Z"),
  ];
  expect(spoolsToMeasure(spools).map((s) => s.tag_id)).toEqual([
    "new",
    "unread",
    "old",
  ]);
});
