import {
  Button,
  NativeSelect,
  Stack,
  useMantineColorScheme,
  type MantineColorScheme,
} from "@mantine/core";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { IconAlertTriangle, IconBrandGithub } from "@tabler/icons-react";
import { CATALOG_REPO, MCP_TOOLS } from "@pandaroo/shared";
import { CopyableMono } from "../components/CopyableMono";
import { PageShell } from "../components/PageShell";
import { PrinterSettings } from "../components/PrinterSettings";
import { Section } from "../components/Section";
import { SettingRow } from "../components/SettingRow";
import { useFilamentCatalog, useRefreshMapping } from "../hooks";
import { formatDate } from "../lib/format";
import { START_PAGES, useStartPage, type StartPage } from "../lib/startPage";
import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  persistLanguage,
  type Language,
} from "../i18n";
import classes from "./Settings.module.css";

export default function SettingsPage() {
  const { data: catalog, error } = useFilamentCatalog();
  const refresh = useRefreshMapping();
  const { t, i18n } = useTranslation();
  const { colorScheme, setColorScheme } = useMantineColorScheme();
  const [startPage, setStartPage] = useStartPage();

  const languageOptions = useMemo(
    () =>
      Object.entries(LANGUAGES).map(([value, info]) => ({
        value,
        label: info.label,
      })),
    [],
  );

  const onLanguageChange = (lang: Language) => {
    i18n.changeLanguage(lang);
    persistLanguage(lang);
  };

  return (
    <PageShell title={t("nav.settings")}>
      <Stack gap={20} maw={680} mx="auto">
        <PrinterSettings />
        <Section title={t("settings.display_card.title")}>
          <SettingRow label={t("settings.display_card.language")}>
            <NativeSelect
              aria-label={t("settings.display_card.language")}
              w={180}
              value={
                i18n.language in LANGUAGES ? i18n.language : DEFAULT_LANGUAGE
              }
              onChange={(e) =>
                onLanguageChange(e.currentTarget.value as Language)
              }
              data={languageOptions}
            />
          </SettingRow>
          <SettingRow label={t("settings.display_card.theme")}>
            <NativeSelect
              aria-label={t("settings.display_card.theme")}
              w={180}
              value={colorScheme}
              onChange={(e) =>
                setColorScheme(e.currentTarget.value as MantineColorScheme)
              }
              data={[
                {
                  value: "auto",
                  label: t("settings.display_card.theme_auto"),
                },
                {
                  value: "light",
                  label: t("settings.display_card.theme_light"),
                },
                {
                  value: "dark",
                  label: t("settings.display_card.theme_dark"),
                },
              ]}
            />
          </SettingRow>
          <SettingRow label={t("settings.display_card.start_page")}>
            <NativeSelect
              aria-label={t("settings.display_card.start_page")}
              w={180}
              value={startPage}
              onChange={(e) => setStartPage(e.currentTarget.value as StartPage)}
              data={START_PAGES.map((page) => ({
                value: page,
                label: t(`nav.${page}`),
              }))}
            />
          </SettingRow>
        </Section>

        <Section title={t("settings.catalog_card.title")}>
          <SettingRow
            label={
              catalog
                ? t("settings.catalog_card.count", { count: catalog.count })
                : error
                  ? t("catalog.failed_to_load")
                  : "…"
            }
            hint={
              catalog
                ? catalog.fetched_at
                  ? t("settings.catalog_card.updated", {
                      date: formatDate(catalog.fetched_at, i18n.language),
                    })
                  : t("settings.catalog_card.never")
                : error?.message
            }
          >
            <Button
              variant="default"
              size="xs"
              fz="sm"
              loading={refresh.isPending}
              onClick={() => refresh.mutate()}
            >
              {t("settings.catalog_card.refresh")}
            </Button>
          </SettingRow>
          <a
            className={classes.link}
            href={`https://github.com/${CATALOG_REPO}`}
            target="_blank"
            rel="noreferrer"
          >
            <IconBrandGithub size={18} />
            {CATALOG_REPO}
          </a>
        </Section>

        <Section title={t("settings.mcp_card.title")}>
          <p className={classes.warning}>
            <IconAlertTriangle size={18} />
            {t("settings.mcp_card.warning")}
          </p>
          <SettingRow
            label={t("settings.mcp_card.address")}
            hint={<CopyableMono value={`${window.location.origin}/mcp`} />}
          />
          <div className={classes.tools}>
            <div>{t("settings.mcp_card.tools_title")}</div>
            <ul>
              {MCP_TOOLS.map((tool) => (
                <li key={tool}>
                  {t(`settings.mcp_card.tools.${tool}`)}
                  <code>{tool}</code>
                </li>
              ))}
            </ul>
          </div>
        </Section>
      </Stack>
    </PageShell>
  );
}
