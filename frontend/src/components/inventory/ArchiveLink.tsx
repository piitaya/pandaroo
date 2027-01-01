import { IconArchive, IconChevronRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import type { Spool } from "../../api";
import { useArchiveSuggestions } from "../../hooks";
import classes from "./ArchiveLink.module.css";

export function ArchiveLink({ spools }: { spools: readonly Spool[] }) {
  const { t } = useTranslation();
  const count = useArchiveSuggestions(spools).length;

  return (
    <Link to="/inventory/archive" className={classes.link}>
      <span className={classes.icon}>
        <IconArchive size={20} stroke={1.75} />
      </span>
      <span className={classes.label}>{t("archive.title")}</span>
      {count > 0 && (
        <span className={classes.count}>
          {t("archive.n_suggestions", { count })}
        </span>
      )}
      <IconChevronRight size={16} className={classes.count} />
    </Link>
  );
}
