import { describe, expect, it } from "vitest";
import { computeUsage } from "./usage.js";

function readings(days: Record<string, number[]>, weight = 1000) {
  return Object.entries(days).flatMap(([day, remains]) =>
    remains.map((remain) => ({
      tagId: "TAG-1",
      remain,
      weight,
      createdAt: `${day} 10:00:00`,
    })),
  );
}

describe("computeUsage", () => {
  it("returns nothing without readings", () => {
    expect(computeUsage([])).toEqual({ since: null, entries: [] });
  });

  it("counts the drop between two days, in grams", () => {
    const usage = computeUsage(
      readings({ "2026-12-01": [80], "2026-12-04": [70] }, 500),
    );
    expect(usage).toEqual({
      since: "2026-12-01",
      entries: [{ tag_id: "TAG-1", day: "2026-12-04", grams: 50 }],
    });
  });

  it("ignores the ups and downs of the AMS during a print", () => {
    const { entries } = computeUsage(
      readings({
        "2026-12-14": [50, 52, 55, 51, 53, 54, 51, 48, 47, 52, 50, 53, 54, 56],
        "2026-12-31": [41],
      }),
    );
    expect(entries).toEqual([
      { tag_id: "TAG-1", day: "2026-12-31", grams: 120 },
    ]);
  });

  it("does not count a wrong 0 or a wrong 100", () => {
    const { entries } = computeUsage(
      readings({
        "2026-12-07": [87, 83, 84],
        "2026-12-08": [79, 80, 79, 74, 77, 79, 82, 79, 83],
        "2026-12-09": [0, 100],
        "2026-12-13": [61, 61],
      }),
    );
    expect(entries).toEqual([
      { tag_id: "TAG-1", day: "2026-12-07", grams: 30 },
      { tag_id: "TAG-1", day: "2026-12-13", grams: 230 },
    ]);
  });

  it("does not count a drop that is gone the next day", () => {
    const { entries } = computeUsage(
      readings({
        "2026-11-26": [87, 68, 79],
        "2026-11-27": [80, 39, 82, 53],
        "2026-11-28": [79, 79],
      }),
    );
    expect(entries).toEqual([
      { tag_id: "TAG-1", day: "2026-11-26", grams: 75 },
      { tag_id: "TAG-1", day: "2026-11-27", grams: 5 },
    ]);
  });

  it("counts what is used during the last day", () => {
    const { entries } = computeUsage(
      readings({
        "2026-12-21": [32, 30, 27, 31, 32, 28, 35],
        "2026-12-22": [41, 35, 34, 33, 32, 31, 30, 29, 28, 27, 26],
      }),
    );
    expect(entries).toEqual([
      { tag_id: "TAG-1", day: "2026-12-22", grams: 90 },
    ]);
  });

  it("counts a spool that ends up empty", () => {
    const { entries } = computeUsage(
      readings({ "2026-12-01": [20], "2026-12-02": [0] }),
    );
    expect(entries).toEqual([
      { tag_id: "TAG-1", day: "2026-12-02", grams: 200 },
    ]);
  });

  it("keeps spools apart", () => {
    const first = readings({ "2026-12-01": [80], "2026-12-02": [70] });
    const second = readings({ "2026-12-01": [40], "2026-12-02": [35] }).map(
      (r) => ({ ...r, tagId: "TAG-2" }),
    );
    const { entries } = computeUsage([...first, ...second]);
    expect(entries.map((e) => [e.tag_id, e.grams])).toEqual([
      ["TAG-1", 100],
      ["TAG-2", 50],
    ]);
  });
});
