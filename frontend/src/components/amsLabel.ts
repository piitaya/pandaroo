import type { AmsModel } from "../api";

export function amsLabel(id: number, model: AmsModel | null = null): string {
  if (model !== "AMS Lite") {
    if (id >= 128 && id <= 135)
      return `HT-${String.fromCharCode(65 + id - 128)}`;
    if (id >= 0 && id < 4) return `AMS-${String.fromCharCode(65 + id)}`;
  }
  return model ?? "AMS";
}
