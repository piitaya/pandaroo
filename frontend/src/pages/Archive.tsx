import { Alert, Button, Loader } from "@mantine/core";
import { IconArrowLeft } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import type { Spool } from "../api";
import { ColorSwatch } from "../components/ColorSwatch";
import { EmptyStateCard } from "../components/EmptyStateCard";
import { PageShell } from "../components/PageShell";
import { Section } from "../components/Section";
import { spoolHexes, spoolLabels } from "../components/spoolLabel";
import {
  useArchivedSpools,
  useArchiveSpool,
  useArchiveSuggestions,
  useSpools,
  useUnarchiveSpool,
} from "../hooks";
import { remainingWeight } from "../lib/filamentSearch";
import { formatDate, formatWeight } from "../lib/format";
import classes from "./Archive.module.css";

export default function ArchivePage() {
  const { t, i18n } = useTranslation();
  const spools = useSpools();
  const archived = useArchivedSpools();
  const suggestions = useArchiveSuggestions(spools.data ?? []);
  const archive = useArchiveSpool();
  const unarchive = useUnarchiveSpool();
  const error = spools.error ?? archived.error;

  return (
    <PageShell
      title={t("archive.title")}
      back={{ to: "/inventory", label: t("nav.inventory") }}
    >
      <div className={classes.page}>
        <Link to="/inventory" className={classes.back}>
          <IconArrowLeft size={16} />
          {t("nav.inventory")}
        </Link>
        {!spools.data || !archived.data ? (
          error ? (
            <Alert color="red" title={t("spools.failed_to_load")}>
              {error.message}
            </Alert>
          ) : (
            <Loader />
          )
        ) : (
          <>
            {suggestions.length > 0 && (
              <div>
                <Section title={t("archive.suggestions")}>
                  {suggestions.map((spool) => (
                    <ArchiveRow
                      key={spool.tag_id}
                      spool={spool}
                      date={
                        spool.last_used
                          ? t("inventory.last_used", {
                              date: formatDate(spool.last_used, i18n.language),
                            })
                          : t("inventory.spool_never_used")
                      }
                      action={t("archive.archive")}
                      loading={
                        archive.isPending && archive.variables === spool.tag_id
                      }
                      onAction={() => archive.mutate(spool.tag_id)}
                    />
                  ))}
                </Section>
                <p className={classes.hint}>{t("archive.suggestions_hint")}</p>
              </div>
            )}
            {archived.data.length > 0 ? (
              <div>
                <Section title={t("archive.archived")}>
                  {archived.data.map((spool) => (
                    <ArchiveRow
                      key={spool.tag_id}
                      spool={spool}
                      date={t("archive.archived_on", {
                        date: formatDate(spool.archived_at, i18n.language),
                      })}
                      action={t("archive.restore")}
                      loading={
                        unarchive.isPending &&
                        unarchive.variables === spool.tag_id
                      }
                      onAction={() => unarchive.mutate(spool.tag_id)}
                    />
                  ))}
                </Section>
                <p className={classes.hint}>{t("archive.archived_hint")}</p>
              </div>
            ) : (
              suggestions.length === 0 && (
                <EmptyStateCard
                  title={t("archive.empty_title")}
                  description={t("archive.empty_body")}
                />
              )
            )}
          </>
        )}
      </div>
    </PageShell>
  );
}

function ArchiveRow({
  spool,
  date,
  action,
  loading,
  onAction,
}: {
  spool: Spool;
  date: string;
  action: string;
  loading: boolean;
  onAction: () => void;
}) {
  const { t, i18n } = useTranslation();
  const labels = spoolLabels(spool);
  const primary = labels.primary || t("slot.unidentified");

  return (
    <div className={classes.row}>
      <ColorSwatch hexes={spoolHexes(spool)} size={28} />
      <div className={classes.text}>
        <div className={classes.names}>
          <span className={classes.name}>{primary}</span>{" "}
          <span className={classes.product}>{labels.secondary}</span>
        </div>
        <div className={classes.details}>
          <span className={classes.weight}>
            {formatWeight(remainingWeight(spool), i18n.language)}
          </span>
          <span className={classes.date}>{date}</span>
        </div>
      </div>
      <Button
        className={classes.action}
        variant="light"
        size="xs"
        fz="sm"
        loading={loading}
        aria-label={`${action}, ${primary}`}
        onClick={onAction}
      >
        {action}
      </Button>
    </div>
  );
}
