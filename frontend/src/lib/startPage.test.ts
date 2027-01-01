import { describe, expect, it } from "vitest";
import { parseStartPage } from "./startPage";

describe("parseStartPage", () => {
  it("keeps a known page and falls back to live", () => {
    expect(parseStartPage("inventory")).toBe("inventory");
    expect(parseStartPage("old-page")).toBe("live");
    expect(parseStartPage(undefined)).toBe("live");
  });
});
