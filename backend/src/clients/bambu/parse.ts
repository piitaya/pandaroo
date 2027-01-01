import type { AmsModel, SpoolReading } from "@pandaroo/shared";
import type { ParsedAmsUnit } from "./types.js";

export function toSpoolReading(tray: unknown): SpoolReading | null {
  const t = tray as Record<string, unknown> | null;

  const rawUuid = t?.tray_uuid as string | undefined;
  const tag_id = rawUuid && !/^0+$/.test(rawUuid) ? rawUuid : null;

  const rawCols = t?.cols;
  const colorHexes = Array.isArray(rawCols)
    ? (rawCols as unknown[]).filter((c): c is string => typeof c === "string")
    : null;

  const hasInfo =
    !!tag_id || !!t?.tray_id_name || !!t?.tray_type || !!t?.tray_sub_brands;
  if (!hasInfo) return null;

  const rawWeight = (t?.tray_weight as string) ?? null;
  const weight = rawWeight && rawWeight !== "0" ? Number(rawWeight) : null;
  const rawRemain = t?.remain != null ? Number(t.remain) : null;
  const remain = rawRemain != null && rawRemain >= 0 ? rawRemain : null;

  return {
    tag_id,
    variant_id: (t?.tray_id_name as string) ?? null,
    material: (t?.tray_type as string) ?? null,
    product: (t?.tray_sub_brands as string) ?? null,
    color_hex: (t?.tray_color as string) ?? null,
    color_hexes: colorHexes,
    weight,
    temp_min: t?.nozzle_temp_min != null ? Number(t.nozzle_temp_min) : null,
    temp_max: t?.nozzle_temp_max != null ? Number(t.nozzle_temp_max) : null,
    remain,
  };
}

export function decodeNozzleId(info: unknown): number | null {
  if (info == null) return null;
  const parsed = parseInt(String(info), 16);
  if (!Number.isFinite(parsed)) return null;
  const id = (parsed >> 8) & 0xf;
  if (id === 0xe) return null;
  return id;
}

export function decodeAmsType(info: unknown): number | null {
  if (info == null) return null;
  const parsed = parseInt(String(info), 16);
  if (!Number.isFinite(parsed)) return null;
  return parsed & 0xf;
}

const AMS_MODELS: Record<number, AmsModel> = {
  1: "AMS",
  2: "AMS Lite",
  3: "AMS 2 Pro",
  4: "AMS HT",
  5: "AMS Lite",
  6: "AMS 3H",
  7: "AMS 3P",
};

export function amsModel(type: number | null): AmsModel | null {
  return type != null ? (AMS_MODELS[type] ?? null) : null;
}

function parseHexBits(value: unknown): bigint | null {
  if (typeof value !== "string" || !/^[0-9a-f]+$/i.test(value)) return null;
  return BigInt(`0x${value}`);
}

// Bit position in `tray_exist_bits` per AMS type, as in Bambu Studio's DevAms::GetTrayId.
function trayExistBit(
  type: number | null,
  amsId: number,
  slotId: number,
): number | null {
  switch (type) {
    case 1:
    case 2:
    case 3:
      return amsId * 4 + slotId;
    case 4:
      return 16 + (amsId - 128) + slotId;
    case 5:
      return 24 + slotId;
    case 6:
      return 28 + slotId;
    case 7:
      return 37 + slotId;
    case null:
      if (amsId < 4) return amsId * 4 + slotId;
      if (amsId >= 128) return 16 + (amsId - 128) + slotId;
      return null;
    default:
      return null;
  }
}

function toNumber(value: unknown): number | null {
  if (value == null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseHumidity(source: Record<string, unknown> | undefined) {
  const percent = toNumber(source?.humidity_raw);
  return percent != null && percent > 0 && percent <= 100 ? percent : null;
}

// The heated zones of an AMS 3P or 3H hold two slots each. The other zone is the ambient one.
function ambientZone(zones: unknown): Record<string, unknown> | undefined {
  if (!Array.isArray(zones)) return undefined;
  return (
    zones.find(
      (z) => !Array.isArray(z?.zone_slots) || z.zone_slots.length !== 2,
    ) ?? zones[0]
  );
}

function parseClimate(
  ams: Record<string, unknown>,
  type: number | null,
  previous: ParsedAmsUnit | undefined,
) {
  if (amsModel(type) === "AMS Lite")
    return { humidity: null, temperature: null };
  const zone = ambientZone(ams.zone_info);
  return {
    humidity:
      parseHumidity(ams) ?? parseHumidity(zone) ?? previous?.humidity ?? null,
    temperature:
      toNumber(ams.temp) ??
      toNumber(zone?.temp) ??
      previous?.temperature ??
      null,
  };
}

export function parseAmsReport(
  printerSerial: string,
  payload: unknown,
  previousUnits: ReadonlyArray<ParsedAmsUnit> = [],
): ParsedAmsUnit[] {
  const amsPayload = (
    payload as {
      print?: { ams?: { tray_exist_bits?: unknown; ams?: unknown } };
    } | null
  )?.print?.ams;
  const trayExistBits = parseHexBits(amsPayload?.tray_exist_bits);
  const amsList = amsPayload?.ams;
  if (!Array.isArray(amsList)) return [];

  const previousById = new Map<number, ParsedAmsUnit>();
  for (const u of previousUnits) previousById.set(u.id, u);

  const units: ParsedAmsUnit[] = [];
  for (const ams of amsList) {
    const amsId = Number(ams?.id ?? 0);
    const previous = previousById.get(amsId);
    // Bambu sends partial AMS updates without `info`; fall back to the last
    // known values so they don't flicker to null between pushalls.
    const nozzleId = decodeNozzleId(ams?.info) ?? previous?.nozzle_id ?? null;
    const type = decodeAmsType(ams?.info) ?? previous?.type ?? null;
    const trays: unknown[] = Array.isArray(ams?.tray) ? ams.tray : [];
    const slots = trays.map((tray) => {
      const t = tray as Record<string, unknown> | null;
      const slotId = Number(t?.id ?? 0);
      const bit = trayExistBit(type, amsId, slotId);
      const hasSpool =
        trayExistBits != null && bit != null
          ? ((trayExistBits >> BigInt(bit)) & 1n) === 1n
          : true;
      return {
        printer_serial: printerSerial,
        ams_id: amsId,
        slot_id: slotId,
        nozzle_id: nozzleId,
        has_spool: hasSpool,
        spool: hasSpool ? toSpoolReading(tray) : null,
      };
    });
    slots.sort((a, b) => a.slot_id - b.slot_id);
    units.push({
      id: amsId,
      type,
      nozzle_id: nozzleId,
      ...parseClimate(ams ?? {}, type, previous),
      slots,
    });
  }
  return units;
}
