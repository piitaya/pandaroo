import type { Spool } from "@pandaroo/shared";
import { describe, expect, it } from "vitest";
import {
  colorFromWord,
  groupFilaments,
  listFinishes,
  listMaterials,
  searchFilaments,
  takeTypedTerms,
  toFilaments,
  totalWeight,
  typeText,
  type FilamentFilter,
  type SearchTerms,
} from "./filamentSearch";

let nextTag = 0;

function spool(
  product: string | null,
  color_name: string | null,
  color_hex: string | null,
  extra: Partial<Spool> = {},
): Spool {
  return {
    tag_id: `tag-${nextTag++}`,
    variant_id: null,
    match_type: "known",
    material: product?.split(" ")[0] ?? null,
    product,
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

const filaments = toFilaments([
  spool("PLA Basic", "Blue", "0A2989FF"),
  spool("PLA Basic", "Blue Gray", "5B6579FF"),
  spool("PLA Basic", "Red", "C12E1FFF"),
  spool("PLA Basic", "Mistletoe Green", "3F8E43FF"),
  spool("PLA Basic", "Purple", "5E43B7FF"),
  spool("PLA Matte", "Ice Blue", "A3D8E1FF"),
  spool("PLA Matte", "Dark Blue", "042F56FF"),
  spool("PLA Matte", "Caramel", "AE835BFF"),
  spool("PLA Pure", "White", "FFFFFFFF"),
  spool("PETG HF", "Blue", "002E96FF"),
  spool("PETG Translucent", "Clear", "00000000"),
  spool("PLA-CF", "Royal Blue", "2842ADFF"),
  spool("Support for PLA", "White", "FFFFFFFF", { material: "PLA-S" }),
]);

function search(filter: Partial<FilamentFilter>) {
  return searchFilaments(filaments, {
    material: "PLA",
    colors: [],
    finishes: [],
    text: "",
    ...filter,
  });
}

function names(filter: Partial<FilamentFilter>): string[] {
  return search(filter)
    .matches.map((f) => f.name)
    .sort();
}

describe("toFilaments", () => {
  it("puts spools of the same filament together, emptiest first", () => {
    const [filament, ...others] = toFilaments([
      spool("PLA Basic", "Blue", "0A2989FF", { variant_id: "A", remain: null }),
      spool("PLA Basic", "Blue", "0A2989FF", { variant_id: "B", remain: 80 }),
      spool("PLA Basic", "Blue", "0A2989FF", { variant_id: "A", remain: 20 }),
    ]);
    expect(others).toEqual([]);
    expect(filament.spools.map((s) => s.remain)).toEqual([20, 80, null]);
    expect(totalWeight(filament.spools)).toBe(1000);
  });

  it("keeps one filament when its spools report slightly different shades", () => {
    const yellows = toFilaments([
      spool("PLA Basic", "Yellow", "FCE300FF"),
      spool("PLA Basic", "Yellow", "F4EE2AFF"),
    ]);
    expect(yellows).toHaveLength(1);
    expect(yellows[0].spools).toHaveLength(2);
  });

  it("splits the product into material and finish", () => {
    expect(listMaterials(filaments)[0]).toBe("PLA");
    expect(listMaterials(filaments)).toContain("Support");
    expect(listFinishes(filaments.filter((f) => f.material === "PLA"))).toEqual(
      ["Basic", "Matte", "Pure"],
    );
  });

  it("keeps spools with no name, color or weight", () => {
    const filaments = toFilaments([
      spool(null, null, null, { tag_id: "abc", remain: null }),
      spool(null, null, null, { tag_id: "def", remain: null }),
    ]);
    expect(filaments).toHaveLength(2);
    const [filament] = filaments;
    expect(filament.name).toBe("");
    expect(filament.colors).toEqual([]);
    expect(totalWeight(filament.spools)).toBeNull();
  });
});

describe("colorFromWord", () => {
  it("understands French and English, plurals and accents", () => {
    expect(colorFromWord("Bleue")).toBe("blue");
    expect(colorFromWord("blanches")).toBe("white");
    expect(colorFromWord("crème")).toBe("beige");
    expect(colorFromWord("gray")).toBe("grey");
    expect(colorFromWord("ble")).toBeNull();
  });
});

describe("searchFilaments", () => {
  it("shows only the picked material", () => {
    expect(names({})).toHaveLength(9);
    expect(names({ material: "PETG" })).toEqual(["Blue", "Clear"]);
  });

  it("finds a color typed in either language, even unfinished", () => {
    const blues = ["Blue", "Blue Gray", "Dark Blue", "Ice Blue"];
    expect(names({ text: "bleu" })).toEqual(blues);
    expect(names({ text: "bleues" })).toEqual(blues);
    expect(names({ text: "blue" })).toEqual(blues);
    expect(names({ colors: ["blue"] })).toEqual(blues);
  });

  it("adds colors up", () => {
    expect(names({ text: "rouge, vert" })).toEqual(["Mistletoe Green", "Red"]);
    expect(names({ colors: ["red"], text: "vert" })).toEqual([
      "Mistletoe Green",
      "Red",
    ]);
  });

  it("narrows a color to a finish", () => {
    expect(names({ text: "bleu mat" })).toEqual(["Dark Blue", "Ice Blue"]);
    expect(names({ colors: ["blue"], finishes: ["Basic"] })).toEqual([
      "Blue",
      "Blue Gray",
    ]);
  });

  it("finds one filament by its full name", () => {
    expect(names({ text: "blue gray" })).toEqual(["Blue Gray"]);
    expect(names({ text: "dark blue" })).toEqual(["Dark Blue"]);
  });

  it("does not read the Pure finish as the start of purple", () => {
    expect(names({ text: "pure" })).toEqual(["White"]);
  });

  it("understands light and dark", () => {
    expect(names({ text: "bleu clair" })).toEqual(["Ice Blue"]);
  });

  it("files muted oranges under brown", () => {
    expect(names({ text: "marron" })).toEqual(["Caramel"]);
    expect(names({ text: "orange" })).toEqual([]);
  });

  it("switches to a typed material", () => {
    expect(names({ text: "petg bleu" })).toEqual(["Blue"]);
    expect(search({ text: "petg" }).material).toBe("PETG");
    expect(names({ text: "pla bleu" })).not.toContain("Royal Blue");
  });

  it("tells which colors and finishes are on, and which finishes are left", () => {
    const typed = search({ text: "violet matte" });
    expect(typed.activeColors).toEqual(["purple"]);
    expect(typed.activeFinishes).toEqual(["Matte"]);
    expect(typed.finishes).toEqual(["Basic", "Matte"]);
    expect(search({ colors: ["white"] }).finishes).toEqual(["Pure"]);
  });

  it("knows when a single color is searched", () => {
    expect(search({ text: "bl" }).isOneColor).toBe(false);
    expect(search({ text: "ble" }).isOneColor).toBe(true);
    expect(search({ colors: ["blue", "red"] }).isOneColor).toBe(false);
  });
});

describe("countByColor and countByFinish", () => {
  it("counts what each choice would show next to the other ones", () => {
    const all = search({});
    expect(all.countByColor.get("blue")).toBe(4);
    expect(all.countByFinish.get("Matte")).toBe(3);
    const matte = search({ finishes: ["Matte"] });
    expect(matte.countByColor.get("blue")).toBe(2);
    expect(matte.countByFinish.get("Basic")).toBe(5);
  });
});

describe("groupFilaments", () => {
  const groups = (filter: Partial<FilamentFilter>) => {
    const results = search(filter);
    return groupFilaments(results.matches, results).map((g) => g.key);
  };

  it("groups by color, and by finish once a single color is picked", () => {
    expect(groups({ text: "rouge, vert" })).toEqual(["red", "green"]);
    expect(groups({ colors: ["blue"] })).toEqual(["Basic", "Matte"]);
  });

  it("keeps gradients apart from the plain colors", () => {
    const withGradient = toFilaments([
      spool("PLA Basic", "Cyan", "0086D6FF"),
      spool("PLA Basic", "Ocean to Meadow", "307FE2FF", {
        color_hexes: ["307FE2FF", "54FF9BFF"],
      }),
    ]);
    const find = (filter: Partial<FilamentFilter>) => {
      const results = searchFilaments(withGradient, {
        material: "PLA",
        colors: [],
        finishes: [],
        text: "",
        ...filter,
      });
      return groupFilaments(results.matches, results).map((g) => [
        g.key,
        g.filaments.map((f) => f.name),
      ]);
    };
    expect(listFinishes(withGradient)).toEqual(["Basic", "Basic Gradient"]);
    expect(find({})).toEqual([
      ["blue", ["Cyan"]],
      ["multicolor", ["Ocean to Meadow"]],
    ]);
    expect(find({ finishes: ["Basic"] })).toEqual([["blue", ["Cyan"]]]);
    expect(find({ text: "dégradé" })).toEqual([
      ["multicolor", ["Ocean to Meadow"]],
    ]);
    expect(find({ text: "multicolore" })).toEqual([
      ["Basic Gradient", ["Ocean to Meadow"]],
    ]);
    expect(find({ colors: ["blue", "multicolor"] })).toEqual([
      ["blue", ["Cyan"]],
      ["multicolor", ["Ocean to Meadow"]],
    ]);
  });
});

describe("typed terms", () => {
  const empty: SearchTerms = { colors: [], finishes: [], text: "" };
  const type = (text: string, terms: SearchTerms = empty) =>
    typeText(terms, text, filaments);

  it("turns a color or finish into a term once the word is finished", () => {
    expect(type("bleu")).toEqual({ ...empty, text: "bleu" });
    expect(type("bleu ")).toEqual({ ...empty, colors: ["blue"] });
    expect(type("rouge,")).toEqual({ ...empty, colors: ["red"] });
    expect(type("mat ", type("bleu "))).toEqual({
      ...empty,
      colors: ["blue"],
      finishes: ["Matte"],
    });
  });

  it("waits while the words may still be a filament name", () => {
    expect(type("blue ").text).toBe("blue ");
    expect(type("dark blue ").text).toBe("dark blue ");
    expect(
      takeTypedTerms({ ...empty, text: "blue gray" }, filaments).text,
    ).toBe("blue gray");
    expect(takeTypedTerms({ ...empty, text: "blue" }, filaments)).toEqual({
      ...empty,
      colors: ["blue"],
    });
  });

  it("keeps the other words as text", () => {
    expect(
      takeTypedTerms({ ...empty, text: "petg bleu clair" }, filaments),
    ).toEqual({ ...empty, colors: ["blue"], text: "petg clair" });
  });

  it("leaves a space after the words that stay", () => {
    expect(type("clair bleu ").text).toBe("clair ");
  });

  it("does not add the same color twice", () => {
    expect(type("bleu ", { ...empty, colors: ["blue"] })).toEqual({
      ...empty,
      colors: ["blue"],
    });
  });
});
