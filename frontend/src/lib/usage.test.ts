import type { Spool } from "@pandaroo/shared";
import { describe, expect, it } from "vitest";
import { toFilaments } from "./filamentSearch";
import {
  byMaterial,
  axisStep,
  fromDay,
  spoolLevels,
  summarizeStock,
  summarizeUsage,
  toDay,
  type UsagePeriod,
} from "./usage";

const today = toDay(new Date(2026, 11, 31));

function spool(
  tag_id: string,
  color_name: string,
  color_hex: string,
  extra: Partial<Spool> = {},
): Spool {
  return {
    tag_id,
    variant_id: null,
    match_type: "known",
    material: "PLA",
    product: "PLA Basic",
    color_hex,
    color_hexes: null,
    color_name,
    weight: 1000,
    remain: 50,
    temp_min: null,
    temp_max: null,
    last_used: null,
    first_seen: "2026-01-01T00:00:00.000Z",
    last_updated: "2026-01-01T00:00:00.000Z",
    ...extra,
  };
}

const spools = [
  spool("red", "Red", "C12E1FFF", { remain: 10 }),
  spool("blue-1", "Blue", "0A2989FF"),
  spool("blue-2", "Blue", "0A2989FF", { remain: 100 }),
  spool("ocean", "Ocean to Meadow", "307FE2FF", {
    color_hexes: ["307FE2FF", "54FF9BFF"],
  }),
];
const filaments = toFilaments(spools);

const entries = [
  { tag_id: "blue-1", day: "2025-06-10", grams: 40 },
  { tag_id: "blue-1", day: "2026-11-20", grams: 60 },
  { tag_id: "blue-1", day: "2026-12-02", grams: 100 },
  { tag_id: "red", day: "2026-12-30", grams: 200 },
  { tag_id: "blue-2", day: "2026-12-31", grams: 50 },
  { tag_id: "ocean", day: "2026-12-31", grams: 30 },
  { tag_id: "removed", day: "2026-12-31", grams: 500 },
];

const summarize = (period: UsagePeriod) =>
  summarizeUsage({ entries, filaments, period, today });

describe("summarizeUsage", () => {
  it("sums the last 30 days by filament", () => {
    const { buckets, total } = summarize("days");
    expect(buckets).toHaveLength(30);
    expect(total).toBe(380);
    const last = buckets.at(-1)!;
    expect(last).toMatchObject({ from: today, total: 80 });
    expect(last.filaments.map((u) => [u.filament.name, u.grams])).toEqual([
      ["Blue", 50],
      ["Ocean to Meadow", 30],
    ]);
  });

  it("counts a use dated tomorrow in UTC as today", () => {
    const { buckets } = summarizeUsage({
      entries: [{ tag_id: "red", day: "2027-01-01", grams: 20 }],
      filaments,
      period: "days",
      today,
    });
    expect(buckets.at(-1)!.total).toBe(20);
  });

  it("adds up each material in a fixed order", () => {
    const uses = [
      { material: "ABS", grams: 10 },
      { material: "Support", grams: 5 },
      { material: "PLA", grams: 20 },
      { material: "ABS", grams: 30 },
    ].map(({ material, grams }) => ({
      filament: { ...filaments[0], material },
      grams,
    }));
    expect(byMaterial(uses)).toEqual([
      { material: "PLA", grams: 20 },
      { material: "ABS", grams: 40 },
      { material: "Support", grams: 5 },
    ]);
  });

  it("follows calendar months over a year", () => {
    const { buckets, total } = summarize("months");
    expect(buckets).toHaveLength(12);
    expect(fromDay(buckets[0].from)).toEqual(new Date(2026, 0, 1));
    expect(fromDay(buckets[11].to)).toEqual(new Date(2026, 11, 31));
    expect(buckets[10].total).toBe(60);
    expect(total).toBe(440);
  });

  it("adds up the spools of a filament", () => {
    const { filaments: used } = summarize("days");
    expect(used.map((u) => [u.filament.name, u.grams])).toEqual([
      ["Red", 200],
      ["Blue", 150],
      ["Ocean to Meadow", 30],
    ]);
  });
});

describe("spoolLevels", () => {
  const blue = spool("blue-1", "Blue", "0A2989FF");

  it("ends today when the last use is dated tomorrow in UTC", () => {
    const late = [{ tag_id: "red", day: "2027-01-01", grams: 20 }];
    expect(spoolLevels(late, spools[0], today).at(-1)!.day).toBe(today);
  });

  it("goes back in time from what is left today", () => {
    expect(spoolLevels(entries, blue, today)).toEqual([
      { day: toDay(new Date(2025, 5, 9)), grams: 700 },
      { day: toDay(new Date(2025, 5, 10)), grams: 660 },
      { day: toDay(new Date(2026, 10, 20)), grams: 600 },
      { day: toDay(new Date(2026, 11, 2)), grams: 500 },
      { day: today, grams: 500 },
    ]);
  });

  it("starts when the spool was added and never above a full spool", () => {
    const red = { ...spools[0], remain: 90 };
    expect(spoolLevels(entries, red, today)).toEqual([
      { day: toDay(new Date(2026, 0, 1)), grams: 1000 },
      { day: toDay(new Date(2026, 11, 30)), grams: 900 },
      { day: today, grams: 900 },
    ]);
  });

  it("is empty for a spool that was never used", () => {
    const unused = spool("unused", "Green", "00AE42FF");
    expect(spoolLevels(entries, unused, today)).toEqual([]);
  });
});

describe("summarizeStock", () => {
  it("adds up what is left by known material and finish, biggest first", () => {
    const petg = spool("petg", "White", "FFFFFFFF", {
      material: "PETG",
      product: "PETG HF",
      remain: 30,
    });
    const matte = spool("matte", "Ice Blue", "A3D8E1FF", {
      product: "PLA Matte",
      remain: 100,
    });
    const unmeasured = spool("new", "Green", "00AE42FF", { remain: null });
    const unknown = spool("unknown", "", "", { material: null, product: null });
    const stock = summarizeStock([petg, ...spools, matte, unmeasured, unknown]);
    expect(
      stock.map((m) => [
        m.name,
        m.grams,
        m.finishes.map((f) => [f.name, f.spools.length, f.grams]),
      ]),
    ).toEqual([
      [
        "PLA",
        3100,
        [
          ["Basic", 4, 1600],
          ["Matte", 1, 1000],
          ["Basic Gradient", 1, 500],
        ],
      ],
      ["PETG", 300, [["HF", 1, 300]]],
    ]);
    expect(stock[0].filaments.map((f) => f.name)).toEqual([
      "Red",
      "Green",
      "Ice Blue",
      "Blue",
      "Ocean to Meadow",
    ]);
  });
});

describe("axisStep", () => {
  it("gives two or three round steps", () => {
    expect([0, 45, 180, 260, 1100, 2400, 6500].map(axisStep)).toEqual([
      10, 20, 100, 100, 500, 1000, 2500,
    ]);
  });
});
