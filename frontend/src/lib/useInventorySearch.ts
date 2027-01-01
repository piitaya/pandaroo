import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import type { Spool } from "../api";
import { groupFilaments, toFilaments } from "./filamentSearch";
import { useFilamentSearch } from "./useFilamentSearch";

export type InventorySearch = ReturnType<typeof useInventorySearch>;

export function useInventorySearch(spools: readonly Spool[]) {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const filaments = useMemo(() => toFilaments(spools), [spools]);

  const variantParam = searchParams.get("variant");
  const variantMatches = useMemo(() => {
    if (!variantParam) return null;
    const ids = variantParam.split(",");
    return filaments.filter((f) =>
      f.spools.some((s) => s.variant_id && ids.includes(s.variant_id)),
    );
  }, [filaments, variantParam]);

  const clearVariant = () => {
    if (!variantParam) return;
    const params = new URLSearchParams(searchParams);
    params.delete("variant");
    setSearchParams(params, { replace: true });
  };

  const search = useFilamentSearch(
    filaments,
    "pandaroo.inventory.search",
    () => {
      clearVariant();
      setExpandedKey(null);
    },
  );
  const { results, startOver } = search;

  const [openedVariant, setOpenedVariant] = useState<string | null>(null);
  if (variantParam !== openedVariant) {
    setOpenedVariant(variantParam);
    if (variantMatches) startOver(variantMatches[0]?.material);
  }

  const groups = useMemo(
    () => groupFilaments(variantMatches ?? results.matches, results),
    [variantMatches, results],
  );

  const toggleExpanded = (key: string) =>
    setExpandedKey(key === expandedKey ? null : key);

  return {
    ...search,
    groups,
    terms: variantMatches
      ? [
          {
            label: variantMatches[0]?.name ?? t("inventory.selected_filament"),
            remove: clearVariant,
          },
        ]
      : search.terms,
    expandedKey,
    toggleExpanded,
  };
}
