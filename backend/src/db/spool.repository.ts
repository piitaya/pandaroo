import { and, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { spools } from "./schema.js";
import type { AppDatabase } from "./database.js";

export type SpoolRow = typeof spools.$inferSelect;
export type SpoolInsert = typeof spools.$inferInsert;

export interface SpoolRepository {
  create(data: SpoolInsert): void;
  update(tagId: string, data: Partial<Omit<SpoolInsert, "tagId">>): void;
  /** Hides the spool and keeps its history. */
  delete(tagId: string): boolean;
  restore(tagId: string): boolean;
  findByTagId(tagId: string): SpoolRow | undefined;
  list(): SpoolRow[];
}

export function createSpoolRepository(db: AppDatabase): SpoolRepository {
  return {
    create(data) {
      db.insert(spools).values(data).run();
    },

    update(tagId, data) {
      db.update(spools).set(data).where(eq(spools.tagId, tagId)).run();
    },

    delete(tagId) {
      const result = db
        .update(spools)
        .set({ deletedAt: new Date().toISOString() })
        .where(and(eq(spools.tagId, tagId), isNull(spools.deletedAt)))
        .run();
      return result.changes > 0;
    },

    restore(tagId) {
      const result = db
        .update(spools)
        .set({ deletedAt: null })
        .where(and(eq(spools.tagId, tagId), isNotNull(spools.deletedAt)))
        .run();
      return result.changes > 0;
    },

    findByTagId(tagId) {
      return db
        .select()
        .from(spools)
        .where(and(eq(spools.tagId, tagId), isNull(spools.deletedAt)))
        .get();
    },

    list() {
      return db
        .select()
        .from(spools)
        .where(isNull(spools.deletedAt))
        .orderBy(sql`${spools.lastUpdated} DESC`)
        .all();
    },
  };
}
