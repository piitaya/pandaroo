import { sql } from "drizzle-orm";
import {
  index,
  integer,
  real,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

export const spools = sqliteTable(
  "spools",
  {
    tagId: text("tag_id").primaryKey(),
    variantId: text("variant_id"),
    material: text(),
    product: text(),
    colorHex: text("color_hex"),
    colorHexes: text("color_hexes"),
    weight: real(),
    remain: integer(),
    tempMin: integer("temp_min"),
    tempMax: integer("temp_max"),
    lastUsed: text("last_used"),
    firstSeen: text("first_seen")
      .notNull()
      .default(sql`(datetime('now'))`),
    lastUpdated: text("last_updated")
      .notNull()
      .default(sql`(datetime('now'))`)
      .$onUpdate(() => new Date().toISOString()),
    deletedAt: text("deleted_at"),
  },
  (t) => [index("spool_last_updated_idx").on(t.lastUpdated)],
);

export const spoolHistory = sqliteTable(
  "spool_history",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    tagId: text("tag_id")
      .notNull()
      .references(() => spools.tagId, { onDelete: "cascade" }),
    eventType: text("event_type", {
      enum: ["ams_load", "ams_unload", "ams_update", "scan", "adjust"],
    }).notNull(),
    printerSerial: text("printer_serial"),
    amsId: integer("ams_id"),
    slotId: integer("slot_id"),
    remain: integer(),
    weight: real(),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (t) => [index("spool_history_tag_created_idx").on(t.tagId, t.createdAt)],
);

export const historyStart = sqliteTable("history_start", {
  completeSince: text("complete_since").notNull(),
});
