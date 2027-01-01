import { and, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { spools } from "./schema.js";
import type { AppDatabase } from "./database.js";

export type SpoolRow = typeof spools.$inferSelect;
export type SpoolInsert = typeof spools.$inferInsert;

export interface SpoolRepository {
  create(data: SpoolInsert): void;
  update(tagId: string, data: Partial<Omit<SpoolInsert, "tagId">>): void;
  delete(tagId: string): boolean;
  archive(tagId: string): boolean;
  restore(tagId: string): boolean;
  findByTagId(tagId: string): SpoolRow | undefined;
  list(): SpoolRow[];
  listArchived(): SpoolRow[];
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
      const result = db.delete(spools).where(eq(spools.tagId, tagId)).run();
      return result.changes > 0;
    },

    archive(tagId) {
      const result = db
        .update(spools)
        .set({ archivedAt: new Date().toISOString() })
        .where(and(eq(spools.tagId, tagId), isNull(spools.archivedAt)))
        .run();
      return result.changes > 0;
    },

    restore(tagId) {
      const result = db
        .update(spools)
        .set({ archivedAt: null })
        .where(and(eq(spools.tagId, tagId), isNotNull(spools.archivedAt)))
        .run();
      return result.changes > 0;
    },

    findByTagId(tagId) {
      return db
        .select()
        .from(spools)
        .where(and(eq(spools.tagId, tagId), isNull(spools.archivedAt)))
        .get();
    },

    list() {
      return db
        .select()
        .from(spools)
        .where(isNull(spools.archivedAt))
        .orderBy(sql`${spools.lastUpdated} DESC`)
        .all();
    },

    listArchived() {
      return db
        .select()
        .from(spools)
        .where(isNotNull(spools.archivedAt))
        .orderBy(sql`${spools.archivedAt} DESC`)
        .all();
    },
  };
}
