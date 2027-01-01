import { expect, it } from "vitest";
import type { Spool } from "../api";
import { suggestArchive } from "./archive";

const spool = (tag_id: string, remain: number | null) =>
  ({ tag_id, remain }) as Spool;

it("suggests empty spools that are not in an AMS", () => {
  const spools = [
    spool("empty", 0),
    spool("loaded", 0),
    spool("low", 1),
    spool("unknown", null),
    spool("unread", -1),
  ];
  expect(
    suggestArchive(spools, (tagId) => tagId === "loaded").map((s) => s.tag_id),
  ).toEqual(["empty"]);
});
