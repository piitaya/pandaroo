import type { SpoolReading } from "@pandaroo/shared";

export interface ParsedSlot {
  printer_serial: string;
  ams_id: number;
  slot_id: number;
  nozzle_id: number | null;
  has_spool: boolean;
  spool: SpoolReading | null;
}

export interface ParsedAmsUnit {
  id: number;
  type: number | null;
  nozzle_id: number | null;
  humidity: number | null;
  temperature: number | null;
  slots: ParsedSlot[];
}
