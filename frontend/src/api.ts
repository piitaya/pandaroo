export type {
  Printer,
  PrinterConfig,
  PrinterPatch,
  Config,
  SlotMatchType,
  SpoolMatchType,
  Spool,
  SpoolReading,
  SpoolHistoryEvent,
  SpoolHistoryEventType,
  SpoolHistoryResponse,
  AmsSlot,
  AmsUnit,
  AmsLocation,
  AmsModel,
  PrinterErrorCode,
  CatalogEntry,
} from "@pandaroo/shared";

import type {
  CatalogEntry,
  Config,
  Printer,
  PrinterConfig,
  PrinterPatch,
  Spool,
  SpoolHistoryResponse,
} from "@pandaroo/shared";

/**
 * Thrown by `req()` on non-2xx responses. Carries the HTTP status
 * so hooks can key i18n messages off specific codes (e.g. 409 for
 * "serial already exists") instead of parsing the human message.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.name = "ApiError";
  }
}

/**
 * Thrown when a reverse proxy turned the request away instead of letting it
 * reach Pandaroo. Pandaroo has no auth of its own, so a 401/403 or a redirect
 * to a login page means the session in front of it is gone.
 */
export class AuthRequiredError extends ApiError {
  constructor(status: number, message = "Authentication required") {
    super(status, message, "auth_required");
    this.name = "AuthRequiredError";
  }
}

export const isAuthRequiredError = (err: unknown): err is AuthRequiredError =>
  err instanceof AuthRequiredError;

async function req<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers ?? {});
  if (init.body != null && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  // `redirect: "manual"` keeps the browser from chasing a login redirect
  // cross-origin, where CORS turns it into an opaque "Failed to fetch".
  const res = await fetch(path, { ...init, headers, redirect: "manual" });
  if (isLoginRedirect(res)) {
    throw new AuthRequiredError(res.status || 302);
  }
  if (res.status === 401 || res.status === 403) {
    throw new AuthRequiredError(res.status);
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    // Backend errors are `{ error: "…", code?: "…" }`. Preserve both so callers
    // can key UI off `code` without parsing the message.
    let message = res.statusText || `HTTP ${res.status}`;
    let code: string | undefined;
    if (text) {
      try {
        const body = JSON.parse(text) as { error?: unknown; code?: unknown };
        if (typeof body.error === "string") message = body.error;
        if (typeof body.code === "string") code = body.code;
      } catch {
        message = text;
      }
    }
    throw new ApiError(res.status, message, code);
  }
  if (res.status === 204) return undefined as T;
  // Every endpoint answers JSON, so HTML means a proxy answered instead.
  if (res.headers.get("content-type")?.includes("text/html")) {
    throw new AuthRequiredError(res.status);
  }
  return res.json() as Promise<T>;
}

// `redirect: "manual"` turns a same-origin 3xx into an opaque response with
// status 0; the status check covers runtimes that pass the redirect through.
function isLoginRedirect(res: Response): boolean {
  return (
    res.type === "opaqueredirect" ||
    (res.status >= 300 && res.status < 400 && res.status !== 304)
  );
}

export const api = {
  getConfig: () => req<Config>("/api/config"),
  putConfig: (config: Config) =>
    req<Config>("/api/config", {
      method: "PUT",
      body: JSON.stringify(config),
    }),
  createPrinter: (input: PrinterConfig) =>
    req<PrinterConfig>("/api/printers", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  updatePrinter: (serial: string, patch: PrinterPatch) =>
    req<PrinterConfig>(`/api/printers/${encodeURIComponent(serial)}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  removePrinter: (serial: string) =>
    req<{ ok: true }>(`/api/printers/${encodeURIComponent(serial)}`, {
      method: "DELETE",
    }),
  getPrinters: () => req<Printer[]>("/api/printer-statuses"),
  getFilamentCatalog: () =>
    req<{ count: number; fetched_at: string | null }>(
      "/api/filament-catalog/status",
    ),
  listFilamentCatalog: () => req<CatalogEntry[]>("/api/filament-catalog"),
  refreshFilamentCatalog: () =>
    req<{ count: number }>("/api/filament-catalog/refresh", { method: "POST" }),
  listSpools: () => req<Spool[]>("/api/spools"),
  getSpool: (tagId: string) =>
    req<Spool>(`/api/spools/${encodeURIComponent(tagId)}`),
  getSpoolHistory: (
    tagId: string,
    params: {
      from?: string;
      to?: string;
      before?: string;
      limit?: number;
    } = {},
  ) => {
    const search = new URLSearchParams();
    if (params.from) search.set("from", params.from);
    if (params.to) search.set("to", params.to);
    if (params.before) search.set("before", params.before);
    if (params.limit) search.set("limit", String(params.limit));
    const qs = search.toString();
    return req<SpoolHistoryResponse>(
      `/api/spools/${encodeURIComponent(tagId)}/history${qs ? `?${qs}` : ""}`,
    );
  },
  patchSpool: (tagId: string, data: { remain?: number }) =>
    req<Spool>(`/api/spools/${encodeURIComponent(tagId)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  archiveSpool: (tagId: string) =>
    req<void>(`/api/spools/${encodeURIComponent(tagId)}/archive`, {
      method: "POST",
    }),
  removeSpool: (tagId: string) =>
    req<void>(`/api/spools/${encodeURIComponent(tagId)}`, {
      method: "DELETE",
    }),
  patchHistoryEvent: (
    tagId: string,
    eventId: number,
    data: { remain: number | null },
  ) =>
    req<import("@pandaroo/shared").SpoolHistoryEvent>(
      `/api/spools/${encodeURIComponent(tagId)}/history/${eventId}`,
      { method: "PATCH", body: JSON.stringify(data) },
    ),
  deleteHistoryEvent: (tagId: string, eventId: number) =>
    req<void>(`/api/spools/${encodeURIComponent(tagId)}/history/${eventId}`, {
      method: "DELETE",
    }),
};
