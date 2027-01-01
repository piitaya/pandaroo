import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import {
  api,
  ApiError,
  type Config,
  type PrinterConfig,
  type PrinterPatch,
  type Printer,
  type Spool,
  type AmsLocation,
} from "./api";
import type { SpoolReading } from "@pandaroo/shared";
import { suggestArchive } from "./lib/archive";

const queryKeys = {
  config: ["config"] as const,
  printers: ["printers"] as const,
  spools: ["spools"] as const,
  archivedSpools: ["spools", "archived"] as const,
  usage: ["usage"] as const,
  filamentCatalog: ["filament-catalog"] as const,
  filamentCatalogEntries: ["filament-catalog", "entries"] as const,
};

const SSE_RETRY_BASE_MS = 1_000;
const SSE_RETRY_MAX_MS = 30_000;

export function useEventStream() {
  const qc = useQueryClient();
  useEffect(() => {
    let source: EventSource | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;
    let stopped = false;

    const scheduleReconnect = () => {
      if (stopped) return;
      const delay = Math.min(
        SSE_RETRY_BASE_MS * 2 ** attempts,
        SSE_RETRY_MAX_MS,
      );
      attempts += 1;
      retryTimer = setTimeout(connect, delay);
    };

    function connect() {
      if (stopped) return;
      const es = new EventSource("/api/events");
      source = es;

      // On (re)connect, re-sync the live-data queries to cover anything missed
      // while the stream was down. Scoped to avoid nuking unrelated caches.
      es.addEventListener("connected", () => {
        attempts = 0;
        qc.invalidateQueries({ queryKey: queryKeys.printers });
        qc.invalidateQueries({ queryKey: queryKeys.spools });
        qc.invalidateQueries({ queryKey: queryKeys.usage });
        qc.invalidateQueries({ queryKey: queryKeys.config });
      });
      es.addEventListener("printers-changed", () => {
        qc.invalidateQueries({ queryKey: queryKeys.printers });
      });
      es.addEventListener("spools-changed", () => {
        qc.invalidateQueries({ queryKey: queryKeys.spools });
        qc.invalidateQueries({ queryKey: queryKeys.usage });
      });
      es.addEventListener("config-changed", () => {
        qc.invalidateQueries({ queryKey: queryKeys.config });
        qc.invalidateQueries({ queryKey: queryKeys.printers });
      });
      es.addEventListener("error", () => {
        // CLOSED means the browser gave up for good, which it does on any
        // answer that is not a 200 text/event-stream. Reconnect ourselves.
        if (es.readyState !== EventSource.CLOSED) return;
        es.close();
        if (source === es) source = null;
        scheduleReconnect();
      });
    }

    connect();

    return () => {
      stopped = true;
      clearTimeout(retryTimer);
      source?.close();
      source = null;
    };
  }, [qc]);
}

export const useConfig = () =>
  useQuery({ queryKey: queryKeys.config, queryFn: api.getConfig });

export const usePrinters = () =>
  useQuery({
    queryKey: queryKeys.printers,
    queryFn: api.getPrinters,
  });

export const useSpools = () =>
  useQuery({
    queryKey: queryKeys.spools,
    queryFn: api.listSpools,
  });

export const useArchivedSpools = () =>
  useQuery({
    queryKey: queryKeys.archivedSpools,
    queryFn: api.listArchivedSpools,
  });

export function useArchiveSuggestions(spools: readonly Spool[]): Spool[] {
  const { data: printers } = usePrinters();
  if (!printers) return [];
  const slots = buildSlotInfoMap(printers);
  return suggestArchive(spools, (tagId) => slots.has(tagId));
}

export const useUsage = () =>
  useQuery({ queryKey: queryKeys.usage, queryFn: api.getUsage });

export const useFilamentCatalog = () =>
  useQuery({
    queryKey: queryKeys.filamentCatalog,
    queryFn: api.getFilamentCatalog,
  });

export const useFilamentCatalogEntries = () =>
  useQuery({
    queryKey: queryKeys.filamentCatalogEntries,
    queryFn: api.listFilamentCatalog,
  });

// Share derived Maps across callers — keyed by array identity, which React
// Query keeps stable across refetches via structural sharing.
const EMPTY_SPOOLS: readonly Spool[] = [];
const EMPTY_PRINTERS: readonly Printer[] = [];

interface AmsSlotInfo {
  location: AmsLocation;
  reading: SpoolReading;
}

const spoolMapCache = new WeakMap<readonly Spool[], Map<string, Spool>>();
const slotInfoCache = new WeakMap<
  readonly Printer[],
  Map<string, AmsSlotInfo>
>();

function buildSpoolMap(spools: readonly Spool[]): Map<string, Spool> {
  let map = spoolMapCache.get(spools);
  if (!map) {
    map = new Map(spools.map((s) => [s.tag_id, s]));
    spoolMapCache.set(spools, map);
  }
  return map;
}

function buildSlotInfoMap(
  printers: readonly Printer[],
): Map<string, AmsSlotInfo> {
  let map = slotInfoCache.get(printers);
  if (map) return map;
  map = new Map();
  for (const printer of printers) {
    for (const unit of printer.ams_units) {
      for (const slot of unit.slots) {
        const reading = slot.reading;
        if (!reading?.tag_id) continue;
        map.set(reading.tag_id, {
          location: {
            printer_serial: printer.serial,
            printer_name: printer.name,
            ams_id: unit.id,
            ams_model: unit.model,
            slot_id: slot.slot_id,
          },
          reading,
        });
      }
    }
  }
  slotInfoCache.set(printers, map);
  return map;
}

function useSpoolMap(): Map<string, Spool> {
  const { data: spools } = useSpools();
  return buildSpoolMap(spools ?? EMPTY_SPOOLS);
}

export function useSpoolLocation(tagId: string): AmsLocation | null {
  const { data: printers } = usePrinters();
  return (
    buildSlotInfoMap(printers ?? EMPTY_PRINTERS).get(tagId)?.location ?? null
  );
}

export function useSpoolLocations(spools: readonly Spool[]): AmsLocation[] {
  const { data: printers } = usePrinters();
  const slots = buildSlotInfoMap(printers ?? EMPTY_PRINTERS);
  return spools
    .map((s) => slots.get(s.tag_id)?.location)
    .filter((location) => location != null);
}

// True when the tag's AMS slot reports a remain value (not AMS Lite).
export function useSpoolReportsRemain(tagId: string): boolean {
  const { data: printers } = usePrinters();
  return (
    buildSlotInfoMap(printers ?? EMPTY_PRINTERS).get(tagId)?.reading.remain !=
    null
  );
}

export function useSlotSpool(
  tagId: string | null | undefined,
): Spool | undefined {
  const spoolMap = useSpoolMap();
  return tagId ? spoolMap.get(tagId) : undefined;
}

// ---------------------------------------------------------------------------
// Toast helpers
// ---------------------------------------------------------------------------

function useToasts() {
  const { t } = useTranslation();
  return {
    success: (message: string) =>
      notifications.show({ color: "green", message }),
    error: (err: unknown) =>
      notifications.show({
        color: "red",
        title: t("errors.generic"),
        message: err instanceof Error ? err.message : String(err),
      }),
  };
}

// ---------------------------------------------------------------------------
// Mutation factory — eliminates toast/invalidation boilerplate
// ---------------------------------------------------------------------------

function useMutationWithToast<TData, TVariables>(opts: {
  mutationFn: (vars: TVariables) => Promise<TData>;
  successMessage?: string;
  invalidate?: readonly QueryKey[];
  onError?: (err: unknown) => void;
}) {
  const qc = useQueryClient();
  const toast = useToasts();
  return useMutation({
    mutationFn: opts.mutationFn,
    onSuccess: () => {
      for (const key of opts.invalidate ?? []) {
        qc.invalidateQueries({ queryKey: key });
      }
      if (opts.successMessage) toast.success(opts.successMessage);
    },
    onError: opts.onError ?? toast.error,
  });
}

// ---------------------------------------------------------------------------
// Printer mutations
// ---------------------------------------------------------------------------

function usePrinterConflictHandler() {
  const { t } = useTranslation();
  const toast = useToasts();
  return (err: unknown) => {
    if (err instanceof ApiError && err.status === 409) {
      toast.error(new Error(t("printers.notifications.duplicate_serial")));
      return;
    }
    toast.error(err);
  };
}

export const useCreatePrinter = () => {
  const { t } = useTranslation();
  return useMutationWithToast({
    mutationFn: (input: PrinterConfig) => api.createPrinter(input),
    successMessage: t("printers.notifications.added"),
    invalidate: [queryKeys.config, queryKeys.printers],
    onError: usePrinterConflictHandler(),
  });
};

export const useUpdatePrinter = () => {
  const { t } = useTranslation();
  return useMutationWithToast({
    mutationFn: ({ serial, patch }: { serial: string; patch: PrinterPatch }) =>
      api.updatePrinter(serial, patch),
    successMessage: t("printers.notifications.updated"),
    invalidate: [queryKeys.config, queryKeys.printers],
    onError: usePrinterConflictHandler(),
  });
};

export const useRemovePrinter = () => {
  const { t } = useTranslation();
  return useMutationWithToast({
    mutationFn: (serial: string) => api.removePrinter(serial),
    successMessage: t("printers.notifications.removed"),
    invalidate: [queryKeys.config, queryKeys.printers],
  });
};

export const usePatchSpool = ({ quiet = false } = {}) => {
  const { t } = useTranslation();
  return useMutationWithToast({
    mutationFn: ({
      tagId,
      data,
    }: {
      tagId: string;
      data: { remain?: number };
    }) => api.patchSpool(tagId, data),
    successMessage: quiet ? undefined : t("spools.notifications.updated"),
    invalidate: [queryKeys.spools, queryKeys.usage],
  });
};

export const useArchiveSpool = () => {
  const { t } = useTranslation();
  return useMutationWithToast({
    mutationFn: (tagId: string) => api.archiveSpool(tagId),
    successMessage: t("archive.notifications.archived"),
    invalidate: [queryKeys.spools, queryKeys.usage],
  });
};

export const useUnarchiveSpool = () => {
  const { t } = useTranslation();
  return useMutationWithToast({
    mutationFn: (tagId: string) => api.unarchiveSpool(tagId),
    successMessage: t("archive.notifications.restored"),
    invalidate: [queryKeys.spools, queryKeys.usage],
  });
};

export const useRemoveSpool = ({ quiet = false } = {}) => {
  const { t } = useTranslation();
  return useMutationWithToast({
    mutationFn: (tagId: string) => api.removeSpool(tagId),
    successMessage: quiet ? undefined : t("spools.notifications.removed"),
    invalidate: [queryKeys.spools, queryKeys.usage],
  });
};

// ---------------------------------------------------------------------------
// Reorder — silent (no success toast, selective invalidation)
// ---------------------------------------------------------------------------

export const useReorderPrinters = () => {
  const qc = useQueryClient();
  const toast = useToasts();
  return useMutation({
    mutationFn: (config: Config) => api.putConfig(config),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.printers });
    },
    onError: (err) => {
      qc.invalidateQueries({ queryKey: queryKeys.config });
      toast.error(err);
    },
  });
};

// ---------------------------------------------------------------------------
// Mapping
// ---------------------------------------------------------------------------

export const useRefreshMapping = () => {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const toast = useToasts();
  return useMutation({
    mutationFn: () => api.refreshFilamentCatalog(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.printers });
      qc.invalidateQueries({ queryKey: queryKeys.filamentCatalog });
      qc.invalidateQueries({ queryKey: queryKeys.filamentCatalogEntries });
      qc.invalidateQueries({ queryKey: queryKeys.spools });
      qc.invalidateQueries({ queryKey: queryKeys.usage });
      toast.success(t("settings.catalog_card.refreshed"));
    },
    onError: toast.error,
  });
};
