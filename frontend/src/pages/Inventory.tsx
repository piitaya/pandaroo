import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import type { Spool } from "../api";
import { ArchiveLink } from "../components/inventory/ArchiveLink";
import { FilamentGroups } from "../components/inventory/FilamentGroups";
import { SpoolsToMeasure } from "../components/inventory/SpoolsToMeasure";
import { NoSpools } from "../components/NoSpools";
import { SearchLayout } from "../components/search/SearchLayout";
import { SearchPageState } from "../components/search/SearchPageState";
import { SpoolSheet } from "../components/SpoolSheet";
import { useSpools } from "../hooks";
import { useIsMobile } from "../lib/breakpoints";
import { useInventorySearch } from "../lib/useInventorySearch";
import { useDropMissingSheet, useSheetParam } from "../lib/useSheetParam";

export default function InventoryPage() {
  const { data: spools, isLoading, error } = useSpools();
  const { t } = useTranslation();

  if (!spools || spools.length === 0) {
    return (
      <SearchPageState
        title={t("nav.inventory")}
        isLoading={isLoading}
        error={error}
        errorTitle={t("spools.failed_to_load")}
        empty={<NoSpools />}
      />
    );
  }
  return <Inventory spools={spools} />;
}

function Inventory({ spools }: { spools: readonly Spool[] }) {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const search = useInventorySearch(spools);
  const { groups } = search;
  const isSearching = search.terms.length > 0 || search.text !== "";
  const sheet = useSheetParam("spool");
  const { isFetching } = useSpools();
  const spool = spools.find((s) => s.tag_id === sheet.value);
  useDropMissingSheet(
    "spool",
    sheet.value != null && !spool && !isFetching,
    () =>
      notifications.show({
        id: "spool-not-found",
        message: t("spools.not_found"),
      }),
  );

  return (
    <>
      <SearchLayout
        title={t("nav.inventory")}
        search={search}
        isEmpty={groups.length === 0}
        footer={<ArchiveLink spools={spools} />}
      >
        {!isSearching && (
          <SpoolsToMeasure spools={spools} onOpen={sheet.open} />
        )}
        <FilamentGroups
          groups={groups}
          search={search}
          onOpen={sheet.open}
          compact={!isMobile}
        />
      </SearchLayout>
      <SpoolSheet spool={spool} onClose={sheet.close} />
    </>
  );
}
