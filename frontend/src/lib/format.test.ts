import { describe, expect, it } from "vitest";
import { formatDate, formatWeight } from "./format";

describe("formatWeight", () => {
  it("returns a dash for null", () => {
    expect(formatWeight(null, "fr")).toBe("—");
  });

  it("writes grams, then kilograms in the user's language", () => {
    expect(formatWeight(410, "fr")).toBe("410 g");
    expect(formatWeight(999.6, "fr")).toBe("1 kg");
    expect(formatWeight(1410, "fr")).toBe("1,41 kg");
    expect(formatWeight(1300, "en")).toBe("1.3 kg");
  });
});

describe("formatDate", () => {
  it("writes the day, month and year in the user's language", () => {
    expect(formatDate("2026-12-05T12:00:00.000Z", "fr")).toBe("5 déc. 2026");
    expect(formatDate("2026-12-05T12:00:00.000Z", "en")).toBe("Dec 5, 2026");
  });
});
