// Plan 013, unit N1: flood's named places as regions (`places.ts`), against
// fake models shaped like flood at its pin (083868b) on each period's page.
// The expected places and cells are read from N0's measurement
// (`docs/completion/013-N0-data/places.json`), not typed in here.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FLOOD_REGION_NAMES, type GridInfo } from "@hazbot/contracts";
import type { LiveModel, Reach, ReachIn } from "../../bridge/reach-in";
import { isRegionLocator } from "../../bridge/regions";
import { FLOOD_PLACE_TABLE, floodGaugeLocator, floodMapLocator, floodPlaceLocator, isFloodPlace, type FloodPeriod } from "./index";

const placesJson = JSON.parse(
  readFileSync(new URL("../../../../../docs/completion/013-N0-data/places.json", import.meta.url), "utf8"),
) as {
  periods: Record<FloodPeriod, { poiImage: { file: string; sha1: string; width: number; height: number }; pins: { id: string; label: string; dot: { x: number; y: number }; cell: { x: number; y: number } }[] }>;
};

// Flood's grid on every Silver City page: 300 x 300 cells over 8000 m.
const grid: GridInfo = { gridWidth: 300, gridHeight: 300, planeWidth: 1, planeHeight: 1, ftToViewUnit: 1 / 8000 };

// The three cross-sections' river points, as upstream src/presets.ts has them
// (the same in every period), and gauge markers as flood.test.ts fakes them.
const crossSections = [
  { riverGauge: { x: 187 / 300, y: 223 / 300 }, marker: { anchorX: 0.6, anchorY: 0.35 } },
  { riverGauge: { x: 44 / 300, y: 132 / 300 }, marker: { anchorX: 0.5, anchorY: 0.5, scale: 1.3 } },
  { riverGauge: { x: 184 / 300, y: 63 / 300 }, marker: {} },
];

// The POI image as upstream's preset names it (`getSilverCityPreset`).
const poiImg = (period: FloodPeriod): string => `data/${period}-maps/${period}_map_03_point_of_interest_labels.png`;

const model = (opts: { period: FloodPeriod | null; tabs?: string[]; poi?: string | null }): Reach<LiveModel> => ({
  ok: true,
  value: {
    sim: {
      config: {
        tabs: opts.tabs ?? ["maps", "graph", "gauge1", "gauge2", "gauge3"],
        modelWidth: 8000,
        modelHeight: 8000,
        crossSections,
        timePeriod: opts.period,
        pointsOfInterestImg: opts.poi !== undefined ? opts.poi : opts.period ? poiImg(opts.period) : null,
      },
      crossSections,
    },
    grid,
    cellSize: 8000 / 300,
  },
});
const reachOf = (m: Reach<LiveModel> | null): ReachIn =>
  ({ model: () => m ?? { ok: false, reason: "data-not-ready" } }) as unknown as ReachIn;

const RIVERS = ["river-at-gauge-1", "river-at-gauge-2", "river-at-gauge-3"];

describe("the place table is N0's measurement", () => {
  it("holds, per period, exactly places.json's image (file, sha1, size) and pins (id, label, dot)", () => {
    expect(FLOOD_PLACE_TABLE.map((r) => r.image.period)).toEqual(["past", "present", "future"]);
    for (const row of FLOOD_PLACE_TABLE) {
      const m = placesJson.periods[row.image.period];
      expect(row.image.file).toBe(m.poiImage.file);
      expect(row.image.sha1).toBe(m.poiImage.sha1);
      expect([row.image.width, row.image.height]).toEqual([m.poiImage.width, m.poiImage.height]);
      expect(row.image.file.endsWith(row.image.drawnAs)).toBe(true);
      expect(row.pins.map((p) => ({ id: p.id, label: p.label, dot: p.dot }))).toEqual(m.pins.map((p) => ({ id: p.id, label: p.label, dot: { x: p.dot.x, y: p.dot.y } })));
    }
  });

  it("names only regions in FLOOD_REGION_NAMES, and every non-gauge name there is a place", () => {
    const names = new Set<string>(FLOOD_REGION_NAMES);
    for (const row of FLOOD_PLACE_TABLE) for (const p of row.pins) expect(names.has(p.id), p.id).toBe(true);
    const places = FLOOD_REGION_NAMES.filter((n) => !n.startsWith("gauge-"));
    expect(places.every(isFloodPlace)).toBe(true);
    expect(places).toHaveLength(14);
    expect(["gauge-1", "gauge-2", "gauge-3", "zone", "town"].some(isFloodPlace)).toBe(false);
  });
});

describe("the place locator", () => {
  it("has the locator shape, and is null (never a throw) while the model cannot be read", () => {
    expect(isRegionLocator(floodPlaceLocator)).toBe(true);
    expect(isRegionLocator(floodMapLocator)).toBe(true);
    expect(floodPlaceLocator.key(reachOf(null))).toBeNull();
    expect(floodPlaceLocator.locate(reachOf(null))).toBeNull();
    expect(floodMapLocator.key(reachOf(null))).toBeNull();
    expect(floodMapLocator.locate(reachOf(null))).toBeNull();
  });

  for (const period of ["past", "present", "future"] as const) {
    it(`on a ${period} page yields the three river points, then exactly N0's ${period} places at N0's cells`, () => {
      const found = floodPlaceLocator.locate(reachOf(model({ period })))!;
      const pins = placesJson.periods[period].pins;
      const order = FLOOD_REGION_NAMES as readonly string[];
      const expectedPois = [...pins].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
      expect(found.map((r) => r.name)).toEqual([...RIVERS, ...expectedPois.map((p) => p.id)]);
      for (const p of expectedPois) {
        const r = found.find((x) => x.name === p.id)!;
        expect(r.index).toBe(0);
        expect(r.centroid.x).toBeCloseTo(p.cell.x, 5);
        expect(r.centroid.y).toBeCloseTo(p.cell.y, 5);
        const cell = { x: Math.round(p.cell.x), y: Math.round(p.cell.y) };
        expect(r.cells).toEqual([cell]);
        expect(r.boundary).toEqual([cell]);
        expect(r.bounds).toEqual({ minX: cell.x, maxX: cell.x, minY: cell.y, maxY: cell.y });
        expect(r.cellCount).toBe(1);
      }
    });
  }

  it("puts each river point on the preset's riverGauge, on a page with no gauge tabs too", () => {
    const found = floodPlaceLocator.locate(reachOf(model({ period: "past", tabs: ["maps", "graph"] })))!;
    const rivers = found.filter((r) => r.name.startsWith("river-"));
    expect(rivers.map((r) => r.name)).toEqual(RIVERS);
    // The centroid is the bridge's fractional cell (world / plane * (grid - 1),
    // as gauges.ts writes a marker), so it projects exactly onto riverGauge.
    // Its rounded cell is the bridge's vertex, which is not upstream's cell
    // index: N0 item 7 read upstream's `cellAtGrid(round(300 * x))`, (187, 223)
    // for gauge 1, where the bridge's vertex is (186, 222). They differ by at
    // most one cell on each axis.
    const upstreamCells = [{ x: 187, y: 223 }, { x: 44, y: 132 }, { x: 184, y: 63 }];
    rivers.forEach((r, i) => {
      expect(r.centroid.x).toBeCloseTo(crossSections[i]!.riverGauge.x * 299, 9);
      expect(r.centroid.y).toBeCloseTo(crossSections[i]!.riverGauge.y * 299, 9);
      expect(r.cells).toEqual([{ x: Math.round(r.centroid.x), y: Math.round(r.centroid.y) }]);
      expect(Math.abs(r.cells[0]!.x - upstreamCells[i]!.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(r.cells[0]!.y - upstreamCells[i]!.y)).toBeLessThanOrEqual(1);
    });
  });

  it("gives no region for a place its period does not draw (owner's answer m4: no hospital on a past page)", () => {
    const names = (period: FloodPeriod) => floodPlaceLocator.locate(reachOf(model({ period })))!.map((r) => r.name);
    expect(names("past")).not.toContain("poi-hospital");
    expect(names("past")).toContain("poi-general-store");
    expect(names("present")).not.toContain("poi-general-store");
    expect(names("present")).not.toContain("poi-3d-movie-theater");
    expect(names("future")).not.toContain("poi-general-store");
  });

  it("gives only the river points when no POI image is drawn, or one the table does not hold", () => {
    for (const poi of [null, "", "data/other-maps/other_map_03_point_of_interest_labels.png"]) {
      expect(floodPlaceLocator.locate(reachOf(model({ period: "present", poi })))!.map((r) => r.name)).toEqual(RIVERS);
    }
    // A path with a leading "./" or a longer prefix still names the image.
    const pre = floodPlaceLocator.locate(reachOf(model({ period: "present", poi: `./${poiImg("present")}` })))!;
    expect(pre.map((r) => r.name)).toContain("poi-hospital");
  });

  it("keys change when the period changes and not otherwise", () => {
    const k = (period: FloodPeriod, tabs?: string[]) => floodPlaceLocator.key(reachOf(model({ period, tabs })));
    expect(k("present")).toBe(k("present"));
    expect(k("present")).not.toBe(k("past"));
    expect(k("present")).not.toBe(k("future"));
    expect(k("past")).not.toBe(k("future"));
    // The places do not depend on the page's gauge tabs.
    expect(k("present", ["maps", "graph"])).toBe(k("present"));
    const mk = (period: FloodPeriod) => floodMapLocator.key(reachOf(model({ period })));
    expect(mk("present")).toBe(mk("present"));
    expect(mk("present")).not.toBe(mk("past"));
  });
});

describe("the map locator (the adapter's regions)", () => {
  it("gives the gauge regions byte-identical to floodGaugeLocator's, then the places, in that order", () => {
    for (const tabs of [["maps", "graph", "gauge1", "gauge2", "gauge3"], ["maps", "graph", "gauge2"], ["maps", "graph"]]) {
      for (const period of ["past", "present", "future"] as const) {
        const reach = reachOf(model({ period, tabs }));
        const gauges = floodGaugeLocator.locate(reach)!;
        const places = floodPlaceLocator.locate(reach)!;
        const all = floodMapLocator.locate(reach)!;
        expect(JSON.stringify(all.slice(0, gauges.length))).toBe(JSON.stringify(gauges));
        expect(JSON.stringify(all.slice(gauges.length))).toBe(JSON.stringify(places));
      }
    }
  });

  it("calls the places coverable and the gauge markers not (owner's answer m3)", () => {
    expect(floodMapLocator.coverable("poi-hospital")).toBe(true);
    expect(floodMapLocator.coverable("river-at-gauge-2")).toBe(true);
    expect(floodMapLocator.coverable("gauge-1")).toBe(false);
  });
});
