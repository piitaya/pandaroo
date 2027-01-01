import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { CatalogEntry } from "../api";
import { ColorCards } from "../components/catalog/ColorCards";
import { ColorSheet } from "../components/catalog/ColorSheet";
import { EmptyStateCard } from "../components/EmptyStateCard";
import { SearchLayout } from "../components/search/SearchLayout";
import { SearchPageState } from "../components/search/SearchPageState";
import {
  useFilamentCatalogEntries,
  useRefreshMapping,
  useSpools,
} from "../hooks";
import { groupByProduct, toCatalogFilaments } from "../lib/catalog";
import { useFilamentSearch } from "../lib/useFilamentSearch";
import { useSheetParam } from "../lib/useSheetParam";

export default function CatalogPage() {
  const { data: catalog, isLoading, error } = useFilamentCatalogEntries();
  const refresh = useRefreshMapping();
  const { t } = useTranslation();

  if (!catalog || catalog.length === 0) {
    return (
      <SearchPageState
        title={t("nav.catalog")}
        isLoading={isLoading}
        error={error}
        errorTitle={t("catalog.failed_to_load")}
        empty={
          <EmptyStateCard
            title={t("catalog.empty_title")}
            description={t("catalog.empty_body")}
            action={{
              label: t("catalog.empty_action"),
              onClick: () => refresh.mutate(),
              loading: refresh.isPending,
            }}
          />
        }
      />
    );
  }
  return <Catalog catalog={catalog} />;
}

function Catalog({ catalog }: { catalog: readonly CatalogEntry[] }) {
  const { t } = useTranslation();
  const { data: spools } = useSpools();
  const filaments = useMemo(
    () => toCatalogFilaments(catalog, spools),
    [catalog, spools],
  );
  const search = useFilamentSearch(filaments, "pandaroo.catalog.search");
  const { matches, inMaterial } = search.results;
  const groups = useMemo(
    () => groupByProduct(matches, inMaterial),
    [matches, inMaterial],
  );
  const sheet = useSheetParam("color");

  return (
    <>
      <SearchLayout
        title={t("nav.catalog")}
        search={search}
        isEmpty={groups.length === 0}
        hasStockFilter={spools != null}
      >
        <ColorCards groups={groups} onOpen={sheet.open} />
      </SearchLayout>
      <ColorSheet
        filament={filaments.find((f) =>
          f.entries.some((e) => e.id === sheet.value),
        )}
        onClose={sheet.close}
      />
    </>
  );
}
