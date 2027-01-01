import { describe, expect, it, beforeEach } from "vitest";
import type { SpoolReading } from "@pandaroo/shared";
import { createTestDb } from "../test-helpers/db.js";
import { createTestLogger } from "../test-helpers/logger.js";
import { createSpoolRepository } from "../db/spool.repository.js";
import { createEventBus, type AppEventBus } from "../events.js";
import { createSpoolService, type SpoolService } from "./spool.service.js";
import type { Mapping } from "../filament-catalog.js";

const gradient = {
  id: "A00-M2",
  sku: "10903",
  material: "PLA",
  product: "PLA Basic",
  color_name: "Ocean to Meadow",
  color_hex: "307FE2FF",
  color_hexes: ["307FE2FF", "54FF9BFF"],
  weight: 1000,
  temp_min: 190,
  temp_max: 230,
  integrations: {},
};

const mapping: Mapping = {
  get byId() {
    return new Map([[gradient.id, gradient]]);
  },
  get fetchedAt() {
    return null;
  },
  async refresh() {
    return 0;
  },
  setInterval() {},
  stop() {},
};

function baseReading(overrides: Partial<SpoolReading> = {}): SpoolReading {
  return {
    tag_id: "TAG-1",
    variant_id: "A01-B6",
    material: "PLA",
    product: "PLA Matte",
    color_hex: "042F56FF",
    color_hexes: null,
    weight: 1000,
    temp_min: 200,
    temp_max: 230,
    remain: 80,
    ...overrides,
  };
}

let service: SpoolService;
let bus: AppEventBus;
let updates: string[];
let spoolRepo: ReturnType<typeof createSpoolRepository>;

beforeEach(() => {
  const { db } = createTestDb();
  spoolRepo = createSpoolRepository(db);
  bus = createEventBus();
  updates = [];
  bus.on("spool:updated", (tagId) => updates.push(tagId));
  service = createSpoolService({
    spoolRepo,
    mapping,
    bus,
    log: createTestLogger(),
    getAmsReading: () => null,
  });
});

describe("SpoolService.upsert", () => {
  it("marks new spool as created and emits spool:updated", () => {
    const result = service.upsert(baseReading(), { source: "ams" });
    expect(result?.created).toBe(true);
    expect(updates).toEqual(["TAG-1"]);
  });

  it("takes the colors of a gradient from the catalog when the spool lacks them", () => {
    service.upsert(
      baseReading({
        variant_id: gradient.id,
        product: gradient.product,
        color_hex: gradient.color_hex,
      }),
      { source: "ams" },
    );
    expect(service.findByTagId("TAG-1")!.color_hexes).toEqual(
      gradient.color_hexes,
    );
  });

  it("preserves remain when a new reading is null — null means 'could not measure'", () => {
    service.upsert(baseReading({ remain: 80 }), { source: "ams" });
    service.upsert(baseReading({ remain: null }), { source: "ams" });
    expect(service.findByTagId("TAG-1")!.remain).toBe(80);

    // Same semantics for scans.
    service.upsert(baseReading({ remain: null }), { source: "scan" });
    expect(service.findByTagId("TAG-1")!.remain).toBe(80);
  });

  it("overwrites remain with a numeric reading, including 0", () => {
    service.upsert(baseReading({ remain: 80 }), { source: "ams" });
    service.upsert(baseReading({ remain: 42 }), { source: "ams" });
    expect(service.findByTagId("TAG-1")!.remain).toBe(42);
    service.upsert(baseReading({ remain: 0 }), { source: "ams" });
    expect(service.findByTagId("TAG-1")!.remain).toBe(0);
  });

  it("merge-preserves identity fields when AMS reports null", () => {
    service.upsert(baseReading({ material: "PLA" }), { source: "ams" });
    service.upsert(baseReading({ material: null }), { source: "ams" });
    const spool = service.findByTagId("TAG-1")!;
    expect(spool.material).toBe("PLA");
  });

  it("does not emit spool:updated when nothing changed", () => {
    service.upsert(baseReading(), { source: "ams" });
    updates.length = 0;
    service.upsert(baseReading(), { source: "ams" });
    expect(updates).toHaveLength(0);
  });

  it("emits spool:updated when remain changes", () => {
    service.upsert(baseReading({ remain: 80 }), { source: "ams" });
    updates.length = 0;
    const result = service.upsert(baseReading({ remain: 70 }), {
      source: "ams",
    });
    expect(result?.created).toBe(false);
    expect(updates).toEqual(["TAG-1"]);
  });

  it("emits spool:scanned on scan source", () => {
    const scanned: string[] = [];
    bus.on("spool:scanned", (tagId) => scanned.push(tagId));
    service.upsert(baseReading(), { source: "scan" });
    expect(scanned).toEqual(["TAG-1"]);
  });

  it("still emits spool:scanned when upsert is a no-op", () => {
    service.upsert(baseReading(), { source: "scan" });
    const scanned: string[] = [];
    bus.on("spool:scanned", (tagId) => scanned.push(tagId));
    service.upsert(baseReading(), { source: "scan" });
    expect(scanned).toEqual(["TAG-1"]);
  });

  it("sets lastUpdated to a fresh ISO on each write (auto-bumped by Drizzle)", () => {
    service.upsert(baseReading(), { source: "ams" });
    const first = service.findByTagId("TAG-1")!.last_updated;
    // Wait a tick so the auto-bumped timestamp advances.
    const waited = new Promise((r) => setTimeout(r, 5));
    return waited.then(() => {
      service.upsert(baseReading({ remain: 50 }), { source: "ams" });
      const second = service.findByTagId("TAG-1")!.last_updated;
      expect(second > first).toBe(true);
    });
  });
});

describe("SpoolService.patch", () => {
  beforeEach(() => {
    service.upsert(baseReading({ remain: 80 }), { source: "ams" });
    updates.length = 0;
  });

  it("emits spool:updated with the tag id", () => {
    service.patch("TAG-1", { remain: 60 });
    expect(updates).toEqual(["TAG-1"]);
  });

  it("emits spool:adjusted for history recording", () => {
    const adjusted: string[] = [];
    bus.on("spool:adjusted", (tagId) => adjusted.push(tagId));
    service.patch("TAG-1", { remain: 60 });
    expect(adjusted).toEqual(["TAG-1"]);
  });

  it("returns not_found for non-existent spool", () => {
    expect(service.patch("MISSING", { remain: 50 })).toEqual({
      ok: false,
      reason: "not_found",
    });
  });

  it("blocks when the AMS is managing remain", () => {
    service.upsert(baseReading(), { source: "ams" });
    const blocked = createSpoolService({
      spoolRepo,
      mapping,
      bus,
      log: createTestLogger(),
      getAmsReading: () => baseReading({ remain: 80 }),
    });
    expect(blocked.patch("TAG-1", { remain: 50 })).toEqual({
      ok: false,
      reason: "ams_managed",
    });
  });
});

describe("SpoolService.archive", () => {
  it("hides the spool until it is read again", () => {
    const first = service.upsert(baseReading(), { source: "ams" })!.spool;
    updates = [];
    expect(service.archive("TAG-1")).toEqual({ ok: true });
    expect(service.list()).toEqual([]);
    expect(service.archive("TAG-1")).toEqual({
      ok: false,
      reason: "not_found",
    });
    const result = service.upsert(baseReading(), { source: "ams" })!;
    expect(result.created).toBe(true);
    expect(result.spool.first_seen).toBe(first.first_seen);
    expect(service.list()).toHaveLength(1);
    expect(updates).toEqual(["TAG-1", "TAG-1"]);
  });

  it("blocks archive when the spool is loaded in an AMS", () => {
    service.upsert(baseReading(), { source: "ams" });
    const blocked = createSpoolService({
      spoolRepo,
      mapping,
      bus,
      log: createTestLogger(),
      getAmsReading: () => baseReading({ remain: null }),
    });
    expect(blocked.archive("TAG-1")).toEqual({
      ok: false,
      reason: "ams_loaded",
    });
    expect(service.findByTagId("TAG-1")).toBeDefined();
  });

  it("puts an archived spool back", () => {
    service.upsert(baseReading(), { source: "ams" });
    service.archive("TAG-1");
    const [archived] = service.listArchived();
    expect(archived.tag_id).toBe("TAG-1");
    expect(Date.parse(archived.archived_at)).not.toBeNaN();
    expect(service.unarchive("TAG-1")).toBe(true);
    expect(service.unarchive("TAG-1")).toBe(false);
    expect(service.list()).toHaveLength(1);
    expect(service.listArchived()).toEqual([]);
  });
});

describe("SpoolService.delete", () => {
  it("returns ok when a spool was deleted", () => {
    service.upsert(baseReading(), { source: "ams" });
    expect(service.delete("TAG-1")).toEqual({ ok: true });
    expect(service.findByTagId("TAG-1")).toBeUndefined();
  });

  it("returns not_found when nothing matched", () => {
    expect(service.delete("MISSING")).toEqual({
      ok: false,
      reason: "not_found",
    });
  });

  it("blocks delete when the spool is loaded in an AMS", () => {
    service.upsert(baseReading(), { source: "ams" });
    const blocked = createSpoolService({
      spoolRepo,
      mapping,
      bus,
      log: createTestLogger(),
      getAmsReading: () => baseReading({ remain: null }),
    });
    expect(blocked.delete("TAG-1")).toEqual({
      ok: false,
      reason: "ams_loaded",
    });
    expect(service.findByTagId("TAG-1")).toBeDefined();
  });
});
