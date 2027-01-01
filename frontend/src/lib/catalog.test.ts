import type { CatalogEntry, Spool } from "@pandaroo/shared";
import { describe, expect, it } from "vitest";
import { groupByProduct, toCatalogFilaments } from "./catalog";
import { listMaterials, searchFilaments, type Stock } from "./filamentSearch";

function entry(
  id: string,
  product: string,
  color_name: string,
  color_hex: string,
  rest: Partial<CatalogEntry> = {},
): CatalogEntry {
  return {
    id,
    sku: id,
    material: product.split(" ")[0],
    product,
    color_name,
    color_hex,
    color_hexes: [color_hex],
    weight: 1000,
    temp_min: 190,
    temp_max: 230,
    integrations: {},
    ...rest,
  };
}

const CATALOG = [
  entry("black", "PLA Basic", "Black", "000000FF"),
  entry("blue", "PLA Basic", "Blue", "0A2989FF"),
  entry("cobalt", "PLA Basic", "Cobalt Blue", "0056B8FF"),
  entry("red", "PLA Basic", "Red", "C12E1FFF"),
  entry("scarlet", "PLA Matte", "Scarlet Red", "DE4343FF"),
  entry("petg-red", "PETG HF", "Red", "C12E1FFF"),
];

const names = (filaments: { name: string }[]) => filaments.map((f) => f.name);

describe("toCatalogFilaments", () => {
  it("sorts like a rainbow, lightest first", () => {
    const basic = toCatalogFilaments(CATALOG).filter(
      (f) => f.product === "PLA Basic",
    );
    expect(names(basic)).toEqual(["Red", "Cobalt Blue", "Blue", "Black"]);
  });

  it("shows a color once and keeps all its references", () => {
    const filaments = toCatalogFilaments([
      entry("a", "PLA Silk+", "White", "FFFFFFFF", { sku: "13110" }),
      entry("b", "PLA Silk+", "White", "FFFFFFFF", { sku: "13105" }),
    ]);
    expect(filaments).toHaveLength(1);
    expect(filaments[0].entries.map((e) => e.sku)).toEqual(["13110", "13105"]);
  });

  it("keeps clear and colored filaments with the same name apart", () => {
    const filaments = toCatalogFilaments([
      entry("clear", "Support for PLA", "Black", "00000000"),
      entry("black", "Support for PLA", "Black", "000000FF"),
    ]);
    expect(filaments).toHaveLength(2);
  });
});

describe("groupByProduct", () => {
  const all = toCatalogFilaments(CATALOG);
  const pla = all.filter((f) => f.material === "PLA");

  it("names groups after the finish, largest product first", () => {
    const groups = groupByProduct(pla, pla);
    expect(groups.map((g) => g.title)).toEqual(["Basic", "Matte"]);
  });

  it("drops products without a match and keeps the order", () => {
    const reds = pla.filter((f) => f.colors.includes("red"));
    const groups = groupByProduct(reds, pla);
    expect(groups.map((g) => names(g.filaments))).toEqual([
      ["Red"],
      ["Scarlet Red"],
    ]);
  });

  it("uses full product names when several materials are shown", () => {
    const groups = groupByProduct(all, all);
    expect(groups.map((g) => g.title)).toEqual([
      "PLA Basic",
      "PETG HF",
      "PLA Matte",
    ]);
  });
});

describe("stock", () => {
  const spool = (tag_id: string, variant_id: string, remain: number) =>
    ({ tag_id, variant_id, remain }) as Spool;
  const spools = [
    spool("full", "blue", 100),
    spool("started", "blue", 40),
    spool("finished", "red", 0),
  ];
  const all = toCatalogFilaments(CATALOG, spools);
  const show = (stock: Stock, from = all) =>
    searchFilaments(from, {
      material: "PLA",
      colors: [],
      finishes: [],
      stock,
      text: "",
    });

  it("lists the spools of each color, emptiest first", () => {
    const blue = all.find((f) => f.name === "Blue")!;
    expect(blue.owned.map((s) => s.tag_id)).toEqual(["started", "full"]);
  });

  it("counts a finished spool as missing", () => {
    expect(names(show("owned").matches)).toEqual(["Blue"]);
    expect(names(show("missing").matches)).toContain("Red");
    expect(show("owned").countByStock).toEqual({ owned: 1, missing: 4 });
  });

  it("keeps the materials without any spool", () => {
    expect(listMaterials(all)).toEqual(["PLA", "PETG"]);
  });

  it("shows everything until the spools are known", () => {
    const unknown = toCatalogFilaments(CATALOG);
    expect(show("missing", unknown).matches).toHaveLength(5);
  });
});
