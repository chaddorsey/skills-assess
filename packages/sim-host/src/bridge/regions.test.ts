import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { CellStateSnapshot } from "@hazbot/contracts";
import { findRegion } from "./regions";
// Plan 004, S7: wildfire's regions moved beside its other readers.
import { deriveRegions, FIRE_STATE } from "../sims/wildfire-model/regions";

const fixture = JSON.parse(
  readFileSync(new URL("../../../../fixtures/wildfire-model/grid-burnt-block.json", import.meta.url), "utf8"),
) as CellStateSnapshot;

interface Rect { x0: number; y0: number; x1: number; y1: number }

function make(
  w: number,
  h: number,
  burnt: Rect[] = [],
  extra: Partial<CellStateSnapshot> = {},
  burning: Rect[] = [],
): CellStateSnapshot {
  const fireState = new Array<number>(w * h).fill(FIRE_STATE.Unburnt);
  const paint = (rs: Rect[], v: number) => {
    for (const r of rs) for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) fireState[y * w + x] = v;
  };
  paint(burnt, FIRE_STATE.Burnt);
  paint(burning, FIRE_STATE.Burning);
  return {
    grid: { gridWidth: w, gridHeight: h, planeWidth: w, planeHeight: h, ftToViewUnit: 1 },
    cellsStateFlag: 0,
    fireState,
    zoneIndex: new Array<number>(w * h).fill(0),
    elevation: new Array<number>(w * h).fill(0),
    sparks: [],
    towns: [],
    ...extra,
  };
}

const key = (c: { x: number; y: number }) => `${c.x},${c.y}`;

describe("FIRE_STATE", () => {
  it("matches the upstream enum numbers", () => {
    expect(FIRE_STATE).toEqual({ Unburnt: 0, Burning: 1, Burnt: 2 });
  });
});

describe("deriveRegions", () => {
  it("fixture: one burned region equal to the block", () => {
    const burned = deriveRegions(fixture).filter((r) => r.name === "burned");
    expect(burned).toHaveLength(1);
    expect(burned[0]!.index).toBe(0);
    expect(burned[0]!.bounds).toEqual({ minX: 5, maxX: 9, minY: 4, maxY: 8 });
    expect(burned[0]!.cellCount).toBe(25);
    expect(burned[0]!.cells).toHaveLength(25);
    expect(burned[0]!.centroid).toEqual({ x: 7, y: 6 });
  });

  it("fixture: two zones and one spark", () => {
    const rs = deriveRegions(fixture);
    const zones = rs.filter((r) => r.name === "zone");
    expect(zones.map((z) => z.index)).toEqual([0, 1]);
    expect(zones[0]!.cellCount).toBe(12 * 16);
    expect(zones[1]!.cellCount).toBe(12 * 16);
    expect(rs.filter((r) => r.name === "spark")).toHaveLength(1);
  });

  it("two disjoint blocks give two components, largest first", () => {
    const snap = make(20, 12, [
      { x0: 1, y0: 1, x1: 2, y1: 2 }, // 4 cells, top-left-most
      { x0: 10, y0: 5, x1: 13, y1: 8 }, // 16 cells
    ]);
    const burned = deriveRegions(snap).filter((r) => r.name === "burned");
    expect(burned.map((r) => [r.index, r.cellCount])).toEqual([[0, 16], [1, 4]]);
    expect(burned[0]!.bounds).toEqual({ minX: 10, maxX: 13, minY: 5, maxY: 8 });
  });

  it("equal-size components are ordered top-left-most first (row-major)", () => {
    const snap = make(20, 12, [
      { x0: 10, y0: 1, x1: 11, y1: 2 },
      { x0: 1, y0: 5, x1: 2, y1: 6 },
    ]);
    const burned = deriveRegions(snap).filter((r) => r.name === "burned");
    expect(burned[0]!.bounds.minY).toBe(1);
    expect(burned[1]!.bounds.minY).toBe(5);
  });

  it("no burnt cells yields no burned region", () => {
    const snap = make(10, 10, [], {}, [{ x0: 2, y0: 2, x1: 2, y1: 2 }]);
    const rs = deriveRegions(snap);
    expect(rs.some((r) => r.name === "burned")).toBe(false);
    expect(rs.filter((r) => r.name === "burning")).toHaveLength(1);
    expect(deriveRegions(make(10, 10)).some((r) => r.name === "burned" || r.name === "burning")).toBe(false);
  });

  it("boundary is exactly the perimeter of a block; interior is excluded", () => {
    const snap = make(20, 12, [{ x0: 4, y0: 3, x1: 8, y1: 7 }]);
    const r = deriveRegions(snap).find((x) => x.name === "burned")!;
    const expected = new Set<string>();
    for (let y = 3; y <= 7; y++) for (let x = 4; x <= 8; x++) {
      if (x === 4 || x === 8 || y === 3 || y === 7) expected.add(`${x},${y}`);
    }
    expect(new Set(r.boundary.map(key))).toEqual(expected);
    expect(r.boundary).toHaveLength(16);
    expect(r.boundary.map(key)).not.toContain("6,5");
  });

  it("a block touching the grid edge counts edge cells as boundary", () => {
    const snap = make(10, 8, [{ x0: 0, y0: 0, x1: 3, y1: 3 }]);
    const r = deriveRegions(snap).find((x) => x.name === "burned")!;
    // 4x4 block: all but the 2x2 interior are boundary, including the edge sides.
    expect(r.boundary).toHaveLength(12);
    expect(r.boundary.map(key)).toContain("0,0");
    expect(r.boundary.map(key)).toContain("0,2");
    expect(r.boundary.map(key)).not.toContain("1,1");
    // A full-width strip along the bottom edge: every cell is boundary.
    const strip = make(6, 3, [{ x0: 0, y0: 0, x1: 5, y1: 2 }]);
    const s = deriveRegions(strip).find((x) => x.name === "burned")!;
    expect(s.boundary).toHaveLength(6 * 3 - 4 * 1); // only the 4x1 interior row excluded
  });

  it("diagonal-only contact does not join components", () => {
    const snap = make(8, 8, [
      { x0: 1, y0: 1, x1: 1, y1: 1 },
      { x0: 2, y0: 2, x1: 2, y1: 2 },
    ]);
    const burned = deriveRegions(snap).filter((r) => r.name === "burned");
    expect(burned).toHaveLength(2);
    expect(burned.every((r) => r.cellCount === 1)).toBe(true);
  });

  it("a ring-shaped burn has a centroid that is a cell in the region", () => {
    const snap = make(15, 15, [
      { x0: 2, y0: 2, x1: 12, y1: 2 },
      { x0: 2, y0: 12, x1: 12, y1: 12 },
      { x0: 2, y0: 3, x1: 2, y1: 11 },
      { x0: 12, y0: 3, x1: 12, y1: 11 },
    ]);
    const r = deriveRegions(snap).find((x) => x.name === "burned")!;
    expect(r.cellCount).toBe(40);
    // The mean is the hole's centre (7,7); the centroid must be a ring cell.
    expect(r.cells.map(key)).toContain(key(r.centroid));
    expect(key(r.centroid)).not.toBe("7,7");
  });

  it("zones, sparks and towns come back in order with the right cells", () => {
    const w = 6, h = 4;
    const zoneIndex = Array.from({ length: w * h }, (_, i) => (i % w < 2 ? 2 : i % w < 4 ? 0 : 5));
    const snap = make(w, h, [], {
      zoneIndex,
      sparks: [{ x: 3, y: 1 }, { x: 0, y: 0 }],
      towns: [{ name: "B", x: 5, y: 3 }, { name: "A", x: 1, y: 2 }],
    });
    const rs = deriveRegions(snap);
    const zones = rs.filter((r) => r.name === "zone");
    expect(zones.map((z) => z.index)).toEqual([0, 2, 5]);
    expect(zones[0]!.cells.map(key)).toEqual(["2,0", "3,0", "2,1", "3,1", "2,2", "3,2", "2,3", "3,3"]);
    const sparks = rs.filter((r) => r.name === "spark");
    expect(sparks.map((s) => [s.index, key(s.centroid), s.cellCount])).toEqual([[0, "3,1", 1], [1, "0,0", 1]]);
    expect(sparks[0]!.cells).toEqual([{ x: 3, y: 1 }]);
    const towns = rs.filter((r) => r.name === "town");
    expect(towns.map((t) => [t.index, key(t.centroid)])).toEqual([[0, "5,3"], [1, "1,2"]]);
    // Stable overall order: burned, burning, zone, spark, town.
    const order = rs.map((r) => r.name);
    expect(order).toEqual([...order].sort((a, b) => ["burned", "burning", "zone", "spark", "town"].indexOf(a) - ["burned", "burning", "zone", "spark", "town"].indexOf(b)));
  });

  it("output survives structuredClone and input is not mutated", () => {
    const before = structuredClone(fixture);
    const rs = deriveRegions(fixture);
    expect(structuredClone(rs)).toEqual(rs);
    expect(fixture).toEqual(before);
    expect(deriveRegions(fixture)).toEqual(rs);
  });

  it("handles a 240x160 grid with a large burn in well under 100 ms", () => {
    const w = 240, h = 160;
    const snap = make(w, h, [
      { x0: 10, y0: 10, x1: 200, y1: 140 },
      { x0: 205, y0: 5, x1: 235, y1: 30 },
    ], {}, [{ x0: 0, y0: 150, x1: 20, y1: 159 }]);
    deriveRegions(snap); // warm-up
    const t0 = performance.now();
    const rs = deriveRegions(snap);
    const ms = performance.now() - t0;
    expect(rs.find((r) => r.name === "burned")!.cellCount).toBe(191 * 131);
    expect(ms).toBeLessThan(100);
  });
});

describe("findRegion", () => {
  const rs = deriveRegions(
    make(20, 12, [
      { x0: 10, y0: 5, x1: 13, y1: 8 },
      { x0: 1, y0: 1, x1: 2, y1: 2 },
    ], { sparks: [{ x: 0, y: 0 }, { x: 1, y: 0 }], towns: [{ name: "T", x: 4, y: 4 }] }),
  );

  it("omitted index means index 0 (largest for burned)", () => {
    expect(findRegion(rs, { name: "burned" })!.cellCount).toBe(16);
    expect(findRegion(rs, { name: "burned", index: 1 })!.cellCount).toBe(4);
    expect(findRegion(rs, { name: "spark" })!.index).toBe(0);
    expect(findRegion(rs, { name: "spark", index: 1 })!.centroid).toEqual({ x: 1, y: 0 });
    expect(findRegion(rs, { name: "town" })!.index).toBe(0);
    expect(findRegion(rs, { name: "zone" })!.index).toBe(0);
  });

  it("returns null when absent or out of range", () => {
    expect(findRegion(rs, { name: "burned", index: 2 })).toBeNull();
    expect(findRegion(rs, { name: "burning" })).toBeNull();
    expect(findRegion(rs, { name: "spark", index: 2 })).toBeNull();
    expect(findRegion(rs, { name: "town", index: -1 })).toBeNull();
    expect(findRegion([], { name: "zone" })).toBeNull();
  });
});
