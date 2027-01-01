import { expect, it } from "vitest";
import { spoolLabels } from "./spoolLabel";

const unknown = { material: "PLA", product: "PLA New", variant_id: "A99-Z9" };

it("names a spool after its color, then its filament, never its code", () => {
  expect(spoolLabels({ ...unknown, color_name: "Jade White" })).toEqual({
    primary: "Jade White",
    secondary: "PLA New",
  });
  expect(spoolLabels(unknown)).toEqual({
    primary: "PLA New",
    secondary: "A99-Z9",
  });
  expect(spoolLabels({ material: "PETG" })).toEqual({
    primary: "PETG",
    secondary: null,
  });
  expect(spoolLabels({ tag_id: "AABBCCDD" })).toEqual({
    primary: "",
    secondary: "AABBCCDD",
  });
});
