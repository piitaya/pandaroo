import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useIsMobile } from "../../lib/breakpoints";
import type { FilamentSearch } from "../../lib/useFilamentSearch";
import { EmptyStateCard } from "../EmptyStateCard";
import { DesktopSearch } from "./DesktopSearch";
import { PhoneSearch } from "./PhoneSearch";

export interface SearchLayoutProps {
  title: string;
  search: FilamentSearch;
  hasStockFilter?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}

export function SearchLayout({
  isEmpty,
  children,
  ...props
}: SearchLayoutProps & { isEmpty: boolean }) {
  const { t } = useTranslation();
  const Layout = useIsMobile() ? PhoneSearch : DesktopSearch;
  return (
    <Layout {...props}>
      {isEmpty ? (
        <EmptyStateCard
          title={t("inventory.no_match_title")}
          description={t("inventory.no_match_body")}
          action={{
            label: t("inventory.clear_search"),
            onClick: props.search.clearAll,
          }}
        />
      ) : (
        children
      )}
    </Layout>
  );
}
