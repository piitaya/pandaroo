import { Box, useComputedColorScheme } from "@mantine/core";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Outlet, useLocation } from "react-router-dom";
import { IconChartBar, IconPalette, IconSettings } from "@tabler/icons-react";
import { useIsMobile } from "../lib/breakpoints";
import { AmsIcon } from "./AmsIcon";
import { ErrorBoundary } from "./ErrorBoundary";
import { Header } from "./Header";
import { SpoolIcon } from "./SpoolIcon";
import BottomBar, { BOTTOM_BAR_HEIGHT, type NavItem } from "./BottomBar";

function useBrowserBarColor() {
  const scheme = useComputedColorScheme("light");

  useEffect(() => {
    const surface = getComputedStyle(document.documentElement).getPropertyValue(
      "--surface",
    );
    document
      .querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
      .forEach((meta) => (meta.content = surface.trim()));
  }, [scheme]);
}

export default function Layout() {
  useBrowserBarColor();
  const location = useLocation();
  const { t } = useTranslation();
  const isMobile = useIsMobile();

  const links: NavItem[] = [
    { to: "/live", label: t("nav.live"), icon: AmsIcon },
    { to: "/inventory", label: t("nav.inventory"), icon: SpoolIcon },
    { to: "/catalog", label: t("nav.catalog"), icon: IconPalette },
    { to: "/stats", label: t("nav.stats"), icon: IconChartBar },
    { to: "/settings", label: t("nav.settings"), icon: IconSettings },
  ];

  const isActive = (to: string) =>
    location.pathname === to || location.pathname.startsWith(`${to}/`);

  return (
    <Box style={{ display: "flex", flexDirection: "column", height: "100dvh" }}>
      {!isMobile && <Header items={links} />}
      <Box
        component="main"
        style={{
          flex: 1,
          overflow: "hidden",
          minHeight: 0,
          paddingLeft: "env(safe-area-inset-left)",
          paddingRight: "env(safe-area-inset-right)",
        }}
      >
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </Box>
      {isMobile && (
        <Box
          component="footer"
          style={{
            flexShrink: 0,
            height: `calc(${BOTTOM_BAR_HEIGHT}px + env(safe-area-inset-bottom))`,
            paddingBottom: "env(safe-area-inset-bottom)",
            paddingLeft: "env(safe-area-inset-left)",
            paddingRight: "env(safe-area-inset-right)",
            borderTop: "1px solid var(--line)",
            background: "var(--mantine-color-body)",
          }}
        >
          <BottomBar items={links} isActive={isActive} />
        </Box>
      )}
    </Box>
  );
}
