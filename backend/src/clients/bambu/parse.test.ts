import { describe, expect, it } from "vitest";
import { parseAmsReport, decodeNozzleId } from "./parse.js";

describe("parseAmsReport", () => {
  it("parses ams[].tray[] into nested AmsUnit[]", () => {
    const payload = {
      print: {
        ams: {
          ams: [
            {
              id: 0,
              info: "1003",
              tray: [
                {
                  id: 0,
                  tray_id_name: "A01-B6",
                  tray_sub_brands: "PLA Matte",
                  tray_type: "PLA",
                  tray_color: "042F56FF",
                  tray_uuid: "UUID-A",
                  nozzle_temp_min: 220,
                  nozzle_temp_max: 240,
                  tray_weight: "1000",
                  remain: 87,
                },
                {
                  id: 1,
                  tray_id_name: null,
                  tray_sub_brands: null,
                  tray_type: null,
                },
              ],
            },
          ],
        },
      },
    };
    const units = parseAmsReport("AC12", payload);
    expect(units).toEqual([
      {
        id: 0,
        type: 3,
        nozzle_id: 0,
        humidity: null,
        temperature: null,
        slots: [
          expect.objectContaining({
            slot_id: 0,
            has_spool: true,
            spool: expect.objectContaining({
              tag_id: "UUID-A",
              variant_id: "A01-B6",
              remain: 87,
              temp_min: 220,
            }),
          }),
          expect.objectContaining({
            slot_id: 1,
            has_spool: true,
            spool: null,
          }),
        ],
      },
    ]);
  });

  it("returns [] when the payload has no ams report", () => {
    expect(parseAmsReport("AC12", {})).toEqual([]);
    expect(parseAmsReport("AC12", { print: {} })).toEqual([]);
    expect(parseAmsReport("AC12", null)).toEqual([]);
  });

  it("returns [] when the ams array is empty", () => {
    expect(parseAmsReport("AC12", { print: { ams: { ams: [] } } })).toEqual([]);
  });

  it("handles multiple AMS units", () => {
    const payload = {
      print: {
        ams: {
          ams: [
            { id: 0, tray: [{ id: 0, tray_id_name: "A01-B6" }] },
            { id: 1, tray: [{ id: 0, tray_id_name: "A01-B7" }] },
          ],
        },
      },
    };
    expect(parseAmsReport("AC12", payload)).toEqual([
      expect.objectContaining({ id: 0 }),
      expect.objectContaining({ id: 1 }),
    ]);
  });

  it("preserves nozzle_id from previous units when partial updates omit the info field", () => {
    const initialPayload = {
      print: {
        ams: {
          ams: [{ id: 0, info: "11002103", tray: [{ id: 0 }] }],
        },
      },
    };
    const initial = parseAmsReport("AC12", initialPayload);
    expect(initial[0]?.nozzle_id).toBe(1);

    // Bambu sends partial updates without the `info` field — should keep
    // the nozzle_id we learned from the initial pushall.
    const partialPayload = {
      print: {
        ams: {
          ams: [{ id: 0, tray: [{ id: 0, remain: 50 }] }],
        },
      },
    };
    const updated = parseAmsReport("AC12", partialPayload, initial);
    expect(updated[0]?.nozzle_id).toBe(1);
    expect(updated[0]?.slots[0]?.nozzle_id).toBe(1);
  });

  it("decodes nozzle_id from the AMS info hex field on an H2C-shaped payload", () => {
    const payload = {
      print: {
        ams: {
          ams: [
            { id: 0, info: "1003", tray: [{ id: 0 }] },
            { id: 1, info: "2003", tray: [{ id: 0 }] },
            { id: 128, info: "2104", tray: [{ id: 0 }] },
          ],
        },
      },
    };
    const units = parseAmsReport("AC12", payload);
    expect(units.map((u) => [u.id, u.nozzle_id])).toEqual([
      [0, 0],
      [1, 0],
      [128, 1],
    ]);
  });
});

describe("parseAmsReport spool presence", () => {
  const presence = (payload: unknown) =>
    parseAmsReport("AC12", payload).map((u) => [
      u.id,
      u.slots.map((s) => s.has_spool),
    ]);
  const trays = (count: number) =>
    Array.from({ length: count }, (_, id) => ({ id: String(id) }));

  it("reads the 7 slots of an AMS 3P", () => {
    const payload = {
      print: {
        ams: {
          tray_exist_bits: "d2000000000",
          ams: [{ id: "33", info: "140001007", tray: trays(7) }],
        },
      },
    };
    expect(presence(payload)).toEqual([
      [33, [true, false, false, true, false, true, true]],
    ]);
  });

  it("reads the 9 slots of an AMS 3H", () => {
    const payload = {
      print: {
        ams: {
          tray_exist_bits: "1090000000",
          ams: [{ id: "32", info: "6", tray: trays(9) }],
        },
      },
    };
    expect(presence(payload)).toEqual([
      [32, [true, false, false, true, false, false, false, false, true]],
    ]);
  });

  it("keeps a spool without a tag in an AMS 3P as unidentified", () => {
    const payload = {
      print: {
        ams: {
          tray_exist_bits: "fe000000000",
          ams: [
            {
              id: "33",
              info: "140001007",
              tray: [
                {
                  id: "0",
                  tray_id_name: "A00-P6",
                  tray_type: "PLA",
                  tray_uuid: "UUID-A",
                },
                {
                  id: "1",
                  tray_id_name: "",
                  tray_type: "",
                  tray_sub_brands: "",
                  tray_uuid: "00000000000000000000000000000000",
                },
              ],
            },
          ],
        },
      },
    };
    const [unit] = parseAmsReport("AC12", payload);
    expect(unit?.slots[0]?.spool?.variant_id).toBe("A00-P6");
    expect(unit?.slots[1]).toMatchObject({ has_spool: true, spool: null });
  });

  it("reads an AMS HT next to 4-slot units", () => {
    const payload = {
      print: {
        ams: {
          tray_exist_bits: "20061",
          ams: [
            { id: "0", info: "1003", tray: trays(4) },
            { id: "1", info: "1003", tray: trays(4) },
            { id: "128", info: "2104", tray: trays(1) },
            { id: "129", info: "2104", tray: trays(1) },
          ],
        },
      },
    };
    expect(presence(payload)).toEqual([
      [0, [true, false, false, false]],
      [1, [false, true, true, false]],
      [128, [false]],
      [129, [true]],
    ]);
  });

  it("reads 4-slot units and AMS HT when the firmware sends no info", () => {
    const payload = {
      print: {
        ams: {
          tray_exist_bits: "10020",
          ams: [
            { id: "1", tray: trays(4) },
            { id: "128", tray: trays(1) },
          ],
        },
      },
    };
    expect(presence(payload)).toEqual([
      [1, [false, true, false, false]],
      [128, [true]],
    ]);
  });

  it("keeps the AMS type from previous units when partial updates omit the info field", () => {
    const initial = parseAmsReport("AC12", {
      print: {
        ams: {
          tray_exist_bits: "0",
          ams: [{ id: "33", info: "140001007", tray: trays(7) }],
        },
      },
    });
    const updated = parseAmsReport(
      "AC12",
      {
        print: {
          ams: {
            tray_exist_bits: "2000000000",
            ams: [{ id: "33", tray: trays(7) }],
          },
        },
      },
      initial,
    );
    expect(updated[0]?.slots.map((s) => s.has_spool)).toEqual([
      true,
      false,
      false,
      false,
      false,
      false,
      false,
    ]);
  });
});

describe("AMS humidity and temperature", () => {
  const report = (ams: object, previous?: ReturnType<typeof parseAmsReport>) =>
    parseAmsReport(
      "AC12",
      { print: { ams: { ams: [{ id: "0", tray: [], ...ams }] } } },
      previous,
    );
  const climate = (...args: Parameters<typeof report>) => {
    const { humidity, temperature } = report(...args)[0]!;
    return { humidity, temperature };
  };

  it("reads the percentage, not the 1 to 5 level", () => {
    expect(
      climate({ humidity: "4", humidity_raw: "16", temp: "23.1" }),
    ).toEqual({ humidity: 16, temperature: 23.1 });
    expect(climate({ humidity: "4", temp: "23.1" }).humidity).toBeNull();
  });

  it("keeps the last values when a report leaves them out", () => {
    const first = report({ humidity_raw: "16", temp: "23.1" });
    expect(climate({}, first)).toEqual({ humidity: 16, temperature: 23.1 });
  });

  it("falls back to the zone that does not heat", () => {
    const zone_info = [
      { zone_id: 0, zone_slots: [0, 1], humidity_raw: "9", temp: "55.0" },
      { zone_id: 1, zone_slots: [2, 3, 4], humidity_raw: "32", temp: "21.0" },
    ];
    expect(climate({ info: "7", zone_info })).toEqual({
      humidity: 32,
      temperature: 21,
    });
  });

  it("has no values for an AMS Lite", () => {
    expect(climate({ info: "2", humidity_raw: "20", temp: "0.0" })).toEqual({
      humidity: null,
      temperature: null,
    });
  });

  it("drops earlier values once the unit turns out to be an AMS Lite", () => {
    const first = report({ temp: "0.0" });
    expect(climate({ info: "2" }, first).temperature).toBeNull();
  });
});

describe("decodeNozzleId", () => {
  it("decodes right-nozzle info values", () => {
    expect(decodeNozzleId("1003")).toBe(0);
    expect(decodeNozzleId("2003")).toBe(0);
  });

  it("decodes left-nozzle info values", () => {
    expect(decodeNozzleId("2104")).toBe(1);
  });

  it("returns null for the 0xE uninitialized sentinel", () => {
    expect(decodeNozzleId("1E03")).toBeNull();
  });

  it("returns null for missing or unparseable values", () => {
    expect(decodeNozzleId(null)).toBeNull();
    expect(decodeNozzleId(undefined)).toBeNull();
    expect(decodeNozzleId("zzz")).toBeNull();
  });
});
