import { IconChevronDown } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import type { FilamentSearch } from "../../lib/useFilamentSearch";
import classes from "./MaterialSelect.module.css";

export function MaterialSelect({
  search,
  compact = false,
}: {
  search: FilamentSearch;
  compact?: boolean;
}) {
  const { t } = useTranslation();
  const label = (m: string) => m || t("inventory.unknown_material");
  const { material } = search.results;

  return (
    <div className={classes.material} data-compact={compact || undefined}>
      <select
        className={classes.select}
        aria-label={t("inventory.material")}
        value={material}
        onChange={(e) => search.pickMaterial(e.currentTarget.value)}
      >
        {search.materials.map((m) => (
          <option key={m} value={m}>
            {label(m)}
          </option>
        ))}
      </select>
      <span className={classes.label}>
        {label(material)}
        <IconChevronDown size={16} />
      </span>
    </div>
  );
}
