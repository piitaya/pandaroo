import type { Spool } from "@pandaroo/shared";
import { spoolHexes } from "../components/spoolLabel";
import {
  COLOR_FAMILIES,
  colorFamily,
  FAMILY_HEX,
  parseHex,
  rgbToHsl,
  type ColorFamily,
} from "./colorFamily";

export type FilamentColor = ColorFamily | "clear" | "multicolor";

export const FILAMENT_COLORS: readonly FilamentColor[] = [
  ...COLOR_FAMILIES,
  "clear",
  "multicolor",
];

export const FILAMENT_COLOR_BACKGROUND: Record<FilamentColor, string> = {
  ...FAMILY_HEX,
  clear:
    "repeating-linear-gradient(45deg, var(--mantine-color-default) 0 3px, var(--line) 3px 6px)",
  multicolor: `linear-gradient(135deg, ${FAMILY_HEX.blue}, ${FAMILY_HEX.pink})`,
};

export type Stock = "owned" | "missing";

export interface FilamentInfo {
  name: string;
  product: string;
  material: string;
  finish: string;
  hexes: readonly string[];
  colors: FilamentColor[];
  lightness: number;
  spools?: Spool[];
  stock?: Stock;
}

export interface Filament extends FilamentInfo {
  key: string;
  spools: Spool[];
}

export interface SearchTerms {
  colors: FilamentColor[];
  finishes: string[];
  stock?: Stock;
  text: string;
}

export interface FilamentFilter extends SearchTerms {
  material: string;
}

const COLOR_WORDS: Record<FilamentColor, string[]> = {
  red: ["rouge", "red"],
  orange: ["orange"],
  yellow: ["jaune", "yellow"],
  green: ["vert", "green"],
  teal: ["turquoise", "teal"],
  blue: ["bleu", "blue"],
  purple: ["violet", "mauve", "purple"],
  pink: ["rose", "pink"],
  beige: ["beige", "creme", "cream"],
  brown: ["marron", "brun", "brown"],
  white: ["blanc", "white"],
  grey: ["gris", "grey", "gray"],
  black: ["noir", "black"],
  clear: ["transparent", "clear"],
  multicolor: ["multicolore", "multicolor", "multicolour"],
};

const FINISH_WORDS: Record<string, string> = {
  bois: "wood",
  translucide: "translucent",
  phosphorescent: "glow",
  mat: "matte",
  mate: "matte",
  mats: "matte",
  mates: "matte",
  gradient: "basic gradient",
  degrade: "basic gradient",
  degrades: "basic gradient",
};

const LIGHT_WORDS = ["clair", "claire", "clairs", "claires", "light"];
const DARK_WORDS = ["fonce", "foncee", "fonces", "foncees", "dark"];
const IGNORED_WORDS = ["et", "ou", "and"];

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function splitWords(text: string): string[] {
  return text.split(/[\s,;/]+/).filter(Boolean);
}

function singular(word: string): string {
  if (word.length <= 3) return word;
  const stem = word.replace(/(es|e|s)$/, "");
  return { blanch: "blanc", violett: "violet" }[stem] ?? stem;
}

export function colorFromWord(word: string): FilamentColor | null {
  const raw = normalize(word);
  return (
    FILAMENT_COLORS.find((color) =>
      COLOR_WORDS[color].some(
        (w) => w === raw || singular(w) === singular(raw),
      ),
    ) ?? null
  );
}

export function finishFromWord(
  word: string,
  finishes: readonly string[],
): string | null {
  const raw = normalize(word);
  const wanted = FINISH_WORDS[raw] ?? raw;
  return finishes.find((f) => normalize(f) === wanted) ?? null;
}

export function removeWords(
  text: string,
  matches: (word: string) => boolean,
): string {
  return splitWords(text)
    .filter((w) => !matches(w))
    .join(" ");
}

function lightnessOf(hex: string | undefined): number {
  const rgb = parseHex(hex);
  return rgb ? rgbToHsl(rgb).l : 0;
}

function colorOf(hex: string): FilamentColor | null {
  if (hex === "00000000") return "clear";
  const family = colorFamily(hex);
  const rgb = parseHex(hex);
  if (!rgb) return family;
  const { h, s } = rgbToHsl(rgb);
  if (family === "orange" && s < 0.5) return "brown";
  if (family === "yellow" && s < 0.3) return "brown";
  if (family === "yellow" && h >= 62) return "green";
  return family;
}

export function remainingWeight(
  spool: Pick<Spool, "weight" | "remain">,
): number | null {
  if (spool.weight == null || spool.remain == null || spool.remain < 0)
    return null;
  return (spool.weight * spool.remain) / 100;
}

export function totalWeight(spools: readonly Spool[]): number | null {
  const known = spools.map(remainingWeight).filter((w) => w != null);
  return known.length > 0 ? known.reduce((sum, w) => sum + w, 0) : null;
}

function fillLevel(spool: Spool): number {
  return spool.remain == null || spool.remain < 0 ? Infinity : spool.remain;
}

export function byFillLevel(a: Spool, b: Spool): number {
  const left = fillLevel(a);
  const right = fillLevel(b);
  return left === right ? 0 : left - right;
}

export function describeFilament(
  source: Pick<
    Spool,
    "material" | "product" | "color_name" | "color_hex" | "color_hexes"
  >,
): FilamentInfo {
  const hexes = spoolHexes(source);
  const named = source.product?.trim() ?? "";
  const isGradient = named === "PLA Basic" && hexes.length > 1;
  const product = isGradient ? `${named} Gradient` : named;
  const isSupport = /^support\b/i.test(product);
  const material = isSupport ? "Support" : (source.material?.trim() ?? "");
  const colors = hexes.map(colorOf).filter((c) => c != null);
  if (hexes.length > 1) colors.push("multicolor");
  return {
    name: source.color_name?.trim() ?? "",
    product: product || material,
    material,
    finish:
      material && product.startsWith(`${material} `)
        ? product.slice(material.length + 1)
        : "",
    hexes,
    colors: [...new Set(colors)],
    lightness: lightnessOf(hexes[0]),
  };
}

export function mainColor(filament: FilamentInfo): FilamentColor | undefined {
  return filament.hexes.length > 1 ? "multicolor" : filament.colors[0];
}

export function toFilaments(spools: readonly Spool[]): Filament[] {
  const byKey = new Map<string, Filament>();
  for (const spool of spools) {
    const info = describeFilament(spool);
    const isIdentified = info.name || info.product || spool.variant_id;
    const identity = info.name
      ? [info.name]
      : isIdentified
        ? [spool.variant_id, ...info.hexes]
        : [spool.tag_id];
    const key = [info.material, info.product, ...identity].join("|");
    const existing = byKey.get(key);
    if (existing) {
      existing.spools.push(spool);
      continue;
    }
    const name = info.name || info.product || spool.variant_id || "";
    byKey.set(key, { ...info, key, name, spools: [spool] });
  }
  const filaments = [...byKey.values()];
  for (const f of filaments) {
    f.spools.sort(byFillLevel);
  }
  return filaments.sort(
    (a, b) => b.lightness - a.lightness || a.name.localeCompare(b.name),
  );
}

function byCount(values: readonly string[]): string[] {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.keys()].sort(
    (a, b) => counts.get(b)! - counts.get(a)! || a.localeCompare(b),
  );
}

export function listMaterials(filaments: readonly FilamentInfo[]): string[] {
  return byCount(
    filaments.flatMap((f) => f.spools?.map(() => f.material) ?? f.material),
  );
}

export function listFinishes(filaments: readonly FilamentInfo[]): string[] {
  return byCount(filaments.map((f) => f.finish).filter(Boolean));
}

export function materialsFromWord(
  word: string,
  materials: readonly string[],
): string[] {
  const raw = normalize(word);
  const exact = materials.filter((m) => m && normalize(m) === raw);
  if (exact.length > 0 || raw.length < 3) return exact;
  return materials.filter((m) => normalize(m).startsWith(raw));
}

interface TextQuery {
  phrase: string;
  materials: string[];
  colors: { matches: FilamentColor[]; word: string }[];
  finishes: string[];
  products: string[];
  names: string[];
  tones: ("light" | "dark")[];
}

function startsAWord(text: string, start: string): boolean {
  return normalize(text)
    .split(/\s+/)
    .some((w) => w.startsWith(start));
}

function parseText(
  text: string,
  filaments: readonly FilamentInfo[],
): TextQuery {
  const materials = listMaterials(filaments);
  const finishes = listFinishes(filaments);
  const words = splitWords(normalize(text)).filter(
    (w) => w.length > 1 && !IGNORED_WORDS.includes(w),
  );
  const query: TextQuery = {
    phrase: "",
    materials: [],
    colors: [],
    finishes: [],
    products: [],
    names: [],
    tones: [],
  };
  const rest: string[] = [];
  for (const word of words) {
    const named = materialsFromWord(word, materials);
    if (named.length > 0) query.materials.push(...named);
    else rest.push(word);
  }

  const phrase = rest.join(" ");
  if (
    rest.length > 1 &&
    filaments.some((f) => normalize(f.name).includes(phrase))
  ) {
    query.phrase = phrase;
    return query;
  }

  for (const word of rest) {
    const finish = finishFromWord(word, finishes);
    const matches = FILAMENT_COLORS.filter((color) =>
      COLOR_WORDS[color].some((w) => w.startsWith(singular(word))),
    );
    if (LIGHT_WORDS.includes(word)) query.tones.push("light");
    else if (DARK_WORDS.includes(word)) query.tones.push("dark");
    else if (finish) query.finishes.push(finish);
    else if (matches.length > 0) query.colors.push({ matches, word });
    else if (filaments.some((f) => startsAWord(f.product, word)))
      query.products.push(word);
    else query.names.push(word);
  }
  return query;
}

export function takeTypedTerms(
  terms: SearchTerms,
  filaments: readonly FilamentInfo[],
): SearchTerms {
  if (parseText(terms.text, filaments).phrase) return terms;
  const offered = listFinishes(filaments);
  const words = splitWords(terms.text);
  const colors = words.map(colorFromWord).filter((c) => c != null);
  const finishes = words
    .map((w) => finishFromWord(w, offered))
    .filter((f) => f != null);
  if (colors.length === 0 && finishes.length === 0) return terms;
  return {
    ...terms,
    colors: [...new Set([...terms.colors, ...colors])],
    finishes: [...new Set([...terms.finishes, ...finishes])],
    text: removeWords(
      terms.text,
      (w) => colorFromWord(w) != null || finishFromWord(w, offered) != null,
    ),
  };
}

export function typeText(
  terms: SearchTerms,
  text: string,
  filaments: readonly FilamentInfo[],
): SearchTerms {
  const typed = { ...terms, text: splitWords(text).length > 0 ? text : "" };
  const isWordFinished = /[\s,;/]$/.test(typed.text);
  const start = `${normalize(text).trim()} `;
  const mayBeAName = filaments.some((f) => normalize(f.name).includes(start));
  if (!isWordFinished || mayBeAName) return typed;
  const taken = takeTypedTerms(typed, filaments);
  return { ...taken, text: taken.text && `${taken.text.trimEnd()} ` };
}

function hasColor(filament: FilamentInfo, color: FilamentColor): boolean {
  return (
    filament.colors.includes(color) ||
    normalize(filament.name)
      .split(/\s+/)
      .some((w) => COLOR_WORDS[color].includes(w))
  );
}

function matchesFilter(
  filament: FilamentInfo,
  filter: FilamentFilter,
  query: TextQuery,
): boolean {
  const name = normalize(filament.name);
  const wantsColor = filter.colors.length > 0 || query.colors.length > 0;
  const finishWords = [...query.finishes.map(normalize), ...query.products];
  const wantsFinish = filter.finishes.length > 0 || finishWords.length > 0;
  return (
    (!filter.stock || !filament.stock || filter.stock === filament.stock) &&
    (!wantsColor ||
      filter.colors.some((c) => hasColor(filament, c)) ||
      query.colors.some(
        ({ matches, word }) =>
          name.includes(word) || matches.some((c) => hasColor(filament, c)),
      )) &&
    (!wantsFinish ||
      filter.finishes.includes(filament.finish) ||
      query.finishes.includes(filament.finish) ||
      finishWords.some((w) => startsAWord(filament.product, w))) &&
    name.includes(query.phrase) &&
    query.names.every((w) => name.includes(w)) &&
    query.tones.every((tone) =>
      tone === "light" ? filament.lightness > 0.6 : filament.lightness < 0.4,
    )
  );
}

export interface FilamentResults<F extends FilamentInfo = FilamentInfo> {
  material: string;
  inMaterial: F[];
  matches: F[];
  activeColors: FilamentColor[];
  activeFinishes: string[];
  finishes: string[];
  colors: FilamentColor[];
  countByColor: Map<FilamentColor, number>;
  countByFinish: Map<string, number>;
  countByStock: Record<Stock, number>;
  isOneColor: boolean;
}

export function searchFilaments<F extends FilamentInfo>(
  filaments: readonly F[],
  filter: FilamentFilter,
): FilamentResults<F> {
  const query = parseText(filter.text, filaments);
  const named = query.materials;
  const shown = named.length > 0 ? named : [filter.material];
  const hits = filaments.filter((f) => matchesFilter(f, filter, query));
  const inMaterial = filaments.filter((f) => shown.includes(f.material));
  const typedColors = query.colors.map(({ word }) => colorFromWord(word));
  const activeColors = FILAMENT_COLORS.filter(
    (c) => filter.colors.includes(c) || typedColors.includes(c),
  );
  const searchedColors = new Set([
    ...filter.colors,
    ...query.colors.flatMap(({ matches }) => matches),
  ]);
  const activeFinishes = [...new Set([...filter.finishes, ...query.finishes])];
  const countWith = (terms: Partial<SearchTerms>) => {
    const counted = { ...filter, ...terms };
    const typed = {
      ...query,
      colors: terms.colors ? [] : query.colors,
      finishes: terms.finishes ? [] : query.finishes,
    };
    return inMaterial.filter((f) => matchesFilter(f, counted, typed)).length;
  };
  const colors = FILAMENT_COLORS.filter(
    (c) =>
      activeColors.includes(c) || inMaterial.some((f) => mainColor(f) === c),
  );
  const offered = listFinishes(inMaterial);
  const countByFinish = new Map(
    offered.map((f) => [f, countWith({ finishes: [f] })]),
  );
  return {
    material: shown[0],
    activeColors,
    activeFinishes,
    colors,
    countByColor: new Map(colors.map((c) => [c, countWith({ colors: [c] })])),
    countByFinish,
    countByStock: {
      owned: countWith({ stock: "owned" }),
      missing: countWith({ stock: "missing" }),
    },
    finishes:
      offered.length > 1
        ? offered.filter(
            (f) => activeFinishes.includes(f) || countByFinish.get(f)! > 0,
          )
        : [],
    inMaterial,
    matches: hits.filter((f) => shown.includes(f.material)),
    isOneColor: searchedColors.size === 1,
  };
}

export interface FilamentGroup {
  key: string;
  color?: FilamentColor;
  finish?: string;
  filaments: Filament[];
}

export function groupFilaments(
  matches: readonly Filament[],
  results: FilamentResults,
): FilamentGroup[] {
  const finishes = listFinishes(results.inMaterial);
  const groupColor = (filament: Filament) => {
    const isOn = (c: FilamentColor) => results.activeColors.includes(c);
    const main = mainColor(filament);
    return main && isOn(main) ? main : (filament.colors.find(isOn) ?? main);
  };

  const groups: FilamentGroup[] =
    results.isOneColor && finishes.length > 1
      ? [...finishes, ""].map((finish) => ({
          key: finish,
          finish,
          filaments: matches.filter((f) => f.finish === finish),
        }))
      : [
          ...FILAMENT_COLORS.map((color) => ({
            key: color,
            color,
            filaments: matches.filter((f) => groupColor(f) === color),
          })),
          { key: "", filaments: matches.filter((f) => !groupColor(f)) },
        ];
  return groups.filter((g) => g.filaments.length > 0);
}
