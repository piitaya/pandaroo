import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  listFinishes,
  listMaterials,
  materialsFromWord,
  removeWords,
  searchFilaments,
  takeTypedTerms,
  typeText,
  type FilamentColor,
  type FilamentInfo,
  type SearchTerms,
  type Stock,
} from "./filamentSearch";

const EMPTY_SEARCH: SearchTerms = { colors: [], finishes: [], text: "" };

interface SavedSearch {
  material: string | null;
  search: SearchTerms;
}

function readSaved(storageKey: string): SavedSearch {
  const saved = sessionStorage.getItem(storageKey);
  return saved
    ? (JSON.parse(saved) as SavedSearch)
    : { material: null, search: EMPTY_SEARCH };
}

function toggled<T>(values: readonly T[], value: T): T[] {
  return values.includes(value)
    ? values.filter((v) => v !== value)
    : [...values, value];
}

export type FilamentSearch = ReturnType<typeof useFilamentSearch<FilamentInfo>>;

export function useFilamentSearch<F extends FilamentInfo>(
  filaments: readonly F[],
  storageKey: string,
  onChange?: () => void,
) {
  const { t } = useTranslation();
  const [pickedMaterial, setPickedMaterial] = useState(
    () => readSaved(storageKey).material,
  );
  const [search, setSearch] = useState(() => readSaved(storageKey).search);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { colors, finishes, stock, text } = search;

  useEffect(() => {
    const saved: SavedSearch = { material: pickedMaterial, search };
    sessionStorage.setItem(storageKey, JSON.stringify(saved));
  }, [storageKey, pickedMaterial, search]);

  const materials = useMemo(() => listMaterials(filaments), [filaments]);
  const material =
    pickedMaterial != null && materials.includes(pickedMaterial)
      ? pickedMaterial
      : materials[0];
  const results = useMemo(
    () =>
      searchFilaments(filaments, { material, colors, finishes, stock, text }),
    [filaments, material, colors, finishes, stock, text],
  );

  const showTop = () => {
    onChange?.();
    scrollerRef.current?.scrollTo({ top: 0 });
  };

  const changeText = (next: string) => {
    setSearch((s) => typeText(s, next, filaments));
    showTop();
  };

  const finishTyping = () => setSearch((s) => takeTypedTerms(s, filaments));

  const toggleColor = (color: FilamentColor) => {
    setSearch((s) => {
      const typed = takeTypedTerms(s, filaments);
      return { ...typed, colors: toggled(typed.colors, color) };
    });
    showTop();
  };

  const toggleFinish = (finish: string) => {
    setSearch((s) => {
      const typed = takeTypedTerms(s, filaments);
      return { ...typed, finishes: toggled(typed.finishes, finish) };
    });
    showTop();
  };

  const toggleStock = (next: Stock) => {
    setSearch((s) => ({ ...s, stock: s.stock === next ? undefined : next }));
    showTop();
  };

  const pickMaterial = (next: string) => {
    const offered = listFinishes(filaments.filter((f) => f.material === next));
    setPickedMaterial(next);
    setSearch((s) => ({
      ...s,
      finishes: s.finishes.filter((f) => offered.includes(f)),
      text: removeWords(
        s.text,
        (w) => materialsFromWord(w, materials).length > 0,
      ),
    }));
    showTop();
  };

  const startOver = (nextMaterial: string | undefined) => {
    if (nextMaterial != null) setPickedMaterial(nextMaterial);
    setSearch(EMPTY_SEARCH);
  };

  const clearAll = () => {
    setSearch(EMPTY_SEARCH);
    showTop();
  };

  const closingKeyboard =
    <T>(toggle: (value: T) => void) =>
    (value: T) => {
      toggle(value);
      inputRef.current?.blur();
    };

  const terms = [
    ...colors.map((c) => ({
      label: t(`color_family.${c}`),
      remove: () => toggleColor(c),
    })),
    ...finishes.map((f) => ({ label: f, remove: () => toggleFinish(f) })),
    ...(stock
      ? [{ label: t(`catalog.${stock}`), remove: () => toggleStock(stock) }]
      : []),
  ];

  return {
    results,
    materials,
    terms,
    stock,
    text,
    scrollerRef,
    inputRef,
    changeText,
    finishTyping,
    toggleColor: closingKeyboard(toggleColor),
    toggleFinish: closingKeyboard(toggleFinish),
    toggleStock: closingKeyboard(toggleStock),
    pickMaterial,
    startOver,
    clearAll,
  };
}
