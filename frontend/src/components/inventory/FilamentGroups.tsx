import { UnstyledButton } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { Spool } from "../../api";
import { useSpoolLocation, useSpoolLocations } from "../../hooks";
import {
  FILAMENT_COLOR_BACKGROUND,
  remainingWeight,
  totalWeight,
  type Filament,
  type FilamentGroup,
} from "../../lib/filamentSearch";
import { formatDate, formatWeight } from "../../lib/format";
import type { InventorySearch } from "../../lib/useInventorySearch";
import { AmsIcon } from "../AmsIcon";
import { ColorSwatch } from "../ColorSwatch";
import { SpoolGauges } from "../SpoolGauges";
import classes from "./FilamentGroups.module.css";

export function FilamentGroups({
  groups,
  search,
  onOpen,
  compact = false,
}: {
  groups: readonly FilamentGroup[];
  search: InventorySearch;
  onOpen: (tagId: string) => void;
  compact?: boolean;
}) {
  const { t } = useTranslation();

  const title = ({ color, finish }: FilamentGroup) => {
    if (finish != null) return finish || t("inventory.other_finish");
    if (!color) return t("inventory.unknown_color");
    return (
      <>
        <span
          className={classes.groupDot}
          style={{ background: FILAMENT_COLOR_BACKGROUND[color] }}
        />
        {t(`color_family.${color}`)}
      </>
    );
  };

  return (
    <div className={classes.groups} data-compact={compact || undefined}>
      {groups.map((group) => (
        <section key={group.key}>
          <h2 className={classes.groupTitle}>{title(group)}</h2>
          <div className={classes.card}>
            {group.filaments.map((filament) => (
              <FilamentRow
                key={filament.key}
                filament={filament}
                subtitle={
                  group.finish != null
                    ? null
                    : filament.name === filament.product
                      ? filament.spools[0].variant_id
                      : filament.finish || filament.product
                }
                swatchSize={compact ? 28 : 34}
                isExpanded={filament.key === search.expandedKey}
                onToggle={() => search.toggleExpanded(filament.key)}
                onOpen={onOpen}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function FilamentRow({
  filament,
  subtitle,
  swatchSize,
  isExpanded,
  onToggle,
  onOpen,
}: {
  filament: Filament;
  subtitle: string | null;
  swatchSize: number;
  isExpanded: boolean;
  onToggle: () => void;
  onOpen: (tagId: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const { spools } = filament;
  const locations = useSpoolLocations(spools);
  const printers = new Set(locations.map((l) => l.printer_name));
  const isSingle = spools.length === 1;
  const isOpen = isExpanded && !isSingle;

  return (
    <div className={classes.filament} data-open={isOpen || undefined}>
      <UnstyledButton
        className={classes.row}
        aria-expanded={isSingle ? undefined : isOpen}
        onClick={isSingle ? () => onOpen(spools[0].tag_id) : onToggle}
      >
        <div className={classes.swatch}>
          {!isSingle && (
            <div className={classes.behind}>
              <ColorSwatch hexes={filament.hexes} size={swatchSize} />
            </div>
          )}
          <div className={classes.front}>
            <ColorSwatch hexes={filament.hexes} size={swatchSize} />
          </div>
        </div>
        <div className={classes.names}>
          <div className={classes.name}>
            {filament.name || t("slot.unidentified")}
          </div>
          {subtitle && <div className={classes.finish}>{subtitle}</div>}
        </div>
        {locations.length > 0 && (
          <div className={classes.location}>
            <AmsIcon label={t("inventory.in_ams")} />
            <span className={classes.printers}>{[...printers].join(", ")}</span>
          </div>
        )}
        <div className={classes.gauges}>
          <SpoolGauges spools={spools} />
        </div>
        <div className={classes.weights}>
          <div className={classes.weight}>
            {formatWeight(totalWeight(spools), i18n.language)}
          </div>
          {!isSingle && (
            <div className={classes.count}>
              {t("inventory.n_spools", { count: spools.length })}
            </div>
          )}
        </div>
      </UnstyledButton>
      {isOpen && (
        <div>
          {spools.map((s) => (
            <SpoolRow
              key={s.tag_id}
              spool={s}
              hexes={filament.hexes}
              onOpen={onOpen}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function SpoolRow({
  spool,
  hexes,
  onOpen,
}: {
  spool: Spool;
  hexes: readonly string[];
  onOpen: (tagId: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const location = useSpoolLocation(spool.tag_id);
  const weight = formatWeight(remainingWeight(spool), i18n.language);
  const label = t("inventory.spool_aria", { weight });

  return (
    <UnstyledButton
      className={classes.spool}
      aria-label={location ? `${label}, ${location.printer_name}` : label}
      onClick={() => onOpen(spool.tag_id)}
    >
      <div className={classes.miniSpool}>
        <ColorSwatch hexes={hexes} size={18} />
      </div>
      <div className={classes.lastUsed}>
        {spool.last_used
          ? t("inventory.last_used", {
              date: formatDate(spool.last_used, i18n.language),
            })
          : t("inventory.spool_never_used")}
      </div>
      {location && (
        <div className={classes.location}>
          <AmsIcon label={t("inventory.in_ams")} />
          <span className={classes.printers}>{location.printer_name}</span>
        </div>
      )}
      <div className={classes.gauges}>
        <SpoolGauges spools={[spool]} />
      </div>
      <div className={classes.weights}>
        <div className={classes.weight}>{weight}</div>
      </div>
    </UnstyledButton>
  );
}
