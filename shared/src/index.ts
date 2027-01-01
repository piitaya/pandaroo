// ---------------------------------------------------------------------------
// Catalog
// ---------------------------------------------------------------------------

export const CATALOG_REPO = "piitaya/bambu-filaments";

export const MCP_TOOLS = [
  "list_spools",
  "get_spool",
  "get_ams_state",
  "search_catalog",
] as const;

// ---------------------------------------------------------------------------
// Spool reading — raw attributes from MQTT or NFC scan
// ---------------------------------------------------------------------------

export interface SpoolReading {
  tag_id: string | null;
  variant_id: string | null;
  material: string | null;
  product: string | null;
  color_hex: string | null;
  color_hexes: string[] | null;
  weight: number | null;
  temp_min: number | null;
  temp_max: number | null;
  remain: number | null;
}

// ---------------------------------------------------------------------------
// Filament matching
// ---------------------------------------------------------------------------

/** Match status for an AMS slot. Includes `empty` for slots without a spool. */
export type SlotMatchType =
  "known" | "unknown" | "third_party" | "unidentified" | "empty";

/** Match status for a stored spool. A stored spool always has a tag, so `empty` is not applicable. */
export type SpoolMatchType =
  "known" | "unknown" | "third_party" | "unidentified";

export interface CatalogEntry {
  id: string;
  sku: string;
  material: string | null;
  product: string;
  color_name: string;
  color_hex: string;
  color_hexes: string[];
  weight: number | null;
  temp_min: number | null;
  temp_max: number | null;
  integrations: Record<string, string | null>;
}

// ---------------------------------------------------------------------------
// AMS location — where a spool is physically loaded
// ---------------------------------------------------------------------------

export interface AmsLocation {
  printer_serial: string;
  printer_name: string;
  ams_id: number;
  ams_model: AmsModel | null;
  slot_id: number;
}

// ---------------------------------------------------------------------------
// Spool — the real business object (persisted + enriched)
// ---------------------------------------------------------------------------

export interface Spool {
  tag_id: string;
  variant_id: string | null;
  match_type: SpoolMatchType;
  material: string | null;
  product: string | null;
  color_hex: string | null;
  color_hexes: string[] | null;
  color_name: string | null;
  weight: number | null;
  remain: number | null;
  temp_min: number | null;
  temp_max: number | null;
  last_used: string | null;
  first_seen: string;
  last_updated: string;
}

// ---------------------------------------------------------------------------
// Spool history — append-only event log
// ---------------------------------------------------------------------------

/**
 * Canonical event taxonomy for the spool history log:
 *   - `ams_load`   — AMS reports a spool loaded into a slot
 *   - `ams_unload` — AMS reports a slot cleared / spool removed
 *   - `ams_update` — AMS re-read while the spool was loaded (remain/weight change)
 *   - `scan`       — user re-scanned the NFC tag externally
 *   - `adjust`     — user edited the spool manually in the UI
 */
export type SpoolHistoryEventType =
  "ams_load" | "ams_unload" | "ams_update" | "scan" | "adjust";

export interface SpoolHistoryEvent {
  id: number;
  tag_id: string;
  event_type: SpoolHistoryEventType;
  printer_serial: string | null;
  ams_id: number | null;
  slot_id: number | null;
  remain: number | null;
  weight: number | null;
  created_at: string;
}

export interface SpoolHistoryResponse {
  events: SpoolHistoryEvent[];
  has_more: boolean;
  range: { from: string; to: string };
}

export interface UsageEntry {
  tag_id: string;
  day: string;
  grams: number;
}

export interface ArchivedSpool extends Spool {
  archived_at: string;
}

export interface UsageResponse {
  since: string | null;
  entries: UsageEntry[];
  archived_spools: Spool[];
}

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

export interface PrinterConfig {
  name: string;
  host: string;
  serial: string;
  access_code: string;
  enabled: boolean;
}

export type PrinterPatch = Partial<PrinterConfig>;

// ---------------------------------------------------------------------------
// Saved views — saved toolbar states (filters, sort, grouping) for quick
// re-use, e.g. "Low stock" or "PLA by color".
// ---------------------------------------------------------------------------

export interface SavedViewSort {
  /** Open string: a removed sort field must not invalidate stored configs. */
  field: string;
  direction: "asc" | "desc";
}

export interface SpoolSavedViewState {
  materials: string[];
  products: string[];
  color_families: string[];
  stock: "all" | "low" | "full";
  ams_only: boolean;
  no_remain: boolean;
  sort: SavedViewSort;
  /** Open string, same reason as `SavedViewSort.field`. */
  group_by: string;
}

export interface FilamentSavedViewState {
  materials: string[];
  products: string[];
  color_families: string[];
  ownership: "all" | "owned" | "not_owned";
  sort: SavedViewSort;
  group_by: string;
}

export interface SavedView<S> {
  id: string;
  name: string;
  state: S;
}

export type SpoolSavedView = SavedView<SpoolSavedViewState>;
export type FilamentSavedView = SavedView<FilamentSavedViewState>;

export interface Config {
  printers: PrinterConfig[];
  spool_views: SpoolSavedView[];
  filament_views: FilamentSavedView[];
}

// ---------------------------------------------------------------------------
// Printer connection status
// ---------------------------------------------------------------------------

export type PrinterErrorCode =
  "unauthorized" | "no_response" | "unreachable" | "other";

export interface PrinterStatus {
  lastError: string | null;
  errorCode: PrinterErrorCode | null;
}

// ---------------------------------------------------------------------------
// AMS slot — a physical slot in the AMS (API response shape)
// ---------------------------------------------------------------------------

export interface AmsSlot {
  ams_id: number;
  slot_id: number;
  nozzle_id: number | null;
  has_spool: boolean;
  reading: SpoolReading | null;
  match_type: SlotMatchType;
  color_name: string | null;
}

// ---------------------------------------------------------------------------
// AMS unit — a physical AMS module
// ---------------------------------------------------------------------------

export type AmsModel =
  "AMS" | "AMS Lite" | "AMS 2 Pro" | "AMS HT" | "AMS 3H" | "AMS 3P";

export interface AmsUnit {
  id: number;
  model: AmsModel | null;
  nozzle_id: number | null;
  humidity: number | null;
  temperature: number | null;
  slots: AmsSlot[];
}

// ---------------------------------------------------------------------------
// Printer — live printer with AMS data (API response shape)
// ---------------------------------------------------------------------------

export interface Printer {
  serial: string;
  name: string;
  enabled: boolean;
  status: PrinterStatus;
  ams_units: AmsUnit[];
}
