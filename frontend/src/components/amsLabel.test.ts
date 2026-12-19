import { describe, expect, it } from "vitest";
import { amsLabel } from "./amsLabel";

describe("amsLabel", () => {
  it.each([
    [0, "AMS", "AMS-A"],
    [3, "AMS 2 Pro", "AMS-D"],
    [0, null, "AMS-A"],
    [128, "AMS HT", "HT-A"],
    [135, "AMS HT", "HT-H"],
    [128, null, "HT-A"],
    [0, "AMS Lite", "AMS Lite"],
    [16, "AMS Lite", "AMS Lite"],
    [32, "AMS 3H", "AMS 3H"],
    [33, "AMS 3P", "AMS 3P"],
    [33, null, "AMS"],
  ] as const)("names unit %i of model %s %s", (id, model, label) => {
    expect(amsLabel(id, model)).toBe(label);
  });
});
