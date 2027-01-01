import { expect, it } from "vitest";
import { createTestDb } from "../test-helpers/db.js";
import { historyStart } from "./schema.js";

it("records when the history starts being complete", () => {
  const { db } = createTestDb();
  const rows = db.select().from(historyStart).all();
  expect(rows).toHaveLength(1);
  const since = Date.parse(`${rows[0].completeSince.replace(" ", "T")}Z`);
  expect(Math.abs(Date.now() - since)).toBeLessThan(60_000);
});
