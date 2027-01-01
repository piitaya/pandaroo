import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useIsMobile } from "../../lib/breakpoints";
import type { FilamentSearch } from "../../lib/useFilamentSearch";
import { DesktopSearch } from "./DesktopSearch";
import { PhoneSearch } from "./PhoneSearch";
import classes from "./SearchLayout.module.css";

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
        <p className={classes.noMatch}>{t("inventory.no_match")}</p>
      ) : (
        children
      )}
    </Layout>
  );
}
