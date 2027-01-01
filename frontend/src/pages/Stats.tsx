import { Alert, Loader } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { NoSpools } from "../components/NoSpools";
import { PageShell } from "../components/PageShell";
import { MaterialStock } from "../components/stats/MaterialStock";
import { UsageCard } from "../components/stats/UsageCard";
import { useSpools, useUsage } from "../hooks";
import classes from "./Stats.module.css";

export default function StatsPage() {
  const spools = useSpools();
  const usage = useUsage();
  const { t } = useTranslation();

  const error = spools.error ?? usage.error;
  if (!spools.data || !usage.data) {
    return (
      <PageShell title={t("nav.stats")}>
        {error ? (
          <Alert color="red" title={t("stats.failed_to_load")}>
            {error.message}
          </Alert>
        ) : (
          <Loader />
        )}
      </PageShell>
    );
  }
  return (
    <PageShell title={t("nav.stats")}>
      {usage.data.entries.length > 0 && (
        <section className={classes.section}>
          <h2 className={classes.title}>{t("stats.usage")}</h2>
          <UsageCard usage={usage.data} spools={spools.data} />
        </section>
      )}
      {spools.data.length === 0 ? (
        <NoSpools />
      ) : (
        <section className={classes.section}>
          <h2 className={classes.title}>{t("stats.stock")}</h2>
          <MaterialStock spools={spools.data} />
        </section>
      )}
    </PageShell>
  );
}
