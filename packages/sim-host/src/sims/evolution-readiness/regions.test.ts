// Plan 022, unit ER4: the Evolution Readiness region locator (`regions.ts`), against a fake frame shaped as the shell's
// page is (`ErShell.model`, one pixi canvas in `#environment`), and against the environments' barriers as ER0 recorded
// them from the pin (fixtures/evolution-readiness/environments.json; each barrier [x, y, width, height] in pixels).
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ER_INCARNATION_IDS, ER_REGION_NAMES, type ErIncarnationId } from "@hazbot/contracts";
import type { ReachIn } from "../../bridge/reach-in";
import { isRegionLocator } from "../../bridge/regions";
import { ER_ENVIRONMENTS, ER_ENVIRONMENT_OF, envSize, erPlaces, erRegionLocator, erRegions } from "./index";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../../../../..");
type Barrier = [number, number, number, number];
const ENVS: Record<string, { columns: number; rows: number; barriers: Barrier[] | null }> = JSON.parse(
  readFileSync(path.join(ROOT, "fixtures", "evolution-readiness", "environments.json"), "utf8"),
);
const INCARNATIONS: { id: string; scripts: string[] }[] = JSON.parse(
  readFileSync(path.join(ROOT, "apps", "activity", "src", "sims", "evolution-readiness", "incarnations.json"), "utf8"),
).incarnations;

// The gaps between barriers that span the whole width (horizontal bands) or the whole inner height (vertical ones), in
// order: the "row bands" a flowerbox is.
const gaps = (edges: [number, number][], from: number, to: number): [number, number][] => {
  const sorted = [...edges].sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  let at = from;
  for (const [a, b] of sorted) {
    if (a > at) out.push([at, a]);
    at = Math.max(at, b);
  }
  if (at < to) out.push([at, to]);
  return out;
};
const bandsOf = (env: string): { x: [number, number]; ys: [number, number][] } => {
  const e = ENVS[env]!;
  const W = e.columns * 10;
  const H = e.rows * 10;
  const bars = e.barriers ?? [];
  const full = bars.filter(([x, , w]) => x === 0 && w >= W);
  const sides = bars.filter(([, , w]) => w < W);
  const left = Math.max(0, ...sides.filter(([x]) => x === 0).map(([, , w]) => w));
  const right = Math.min(W, ...sides.filter(([x]) => x > 0).map(([x]) => x));
  return { x: [left, right], ys: gaps(full.map(([, y, , h]) => [y, y + h]), 0, H) };
};

// The shell frame at (fx, fy) on the page; the canvas at (cx, cy) in the frame, cw x ch.
function fakeReach(model: unknown, canvas: { cx: number; cy: number; cw: number; ch: number } | null, frame = { x: 0, y: 0 }): ReachIn {
  const el = canvas ? { getBoundingClientRect: () => ({ left: canvas.cx, top: canvas.cy, width: canvas.cw, height: canvas.ch }) } : null;
  return {
    global: (name: string) => (name === "ErShell" && model !== undefined ? { ok: true, value: { model } } : { ok: false, reason: "no-sim" }),
    find: (locator: { by: string; selector?: string }) => ({ ok: true, value: locator.by === "css" && locator.selector === "#environment canvas" ? el : null }),
    frameRect: () => ({ x: frame.x, y: frame.y, width: 1280, height: 800 }),
  } as unknown as ReachIn;
}

const rectOf = (reach: ReachIn, model: ErIncarnationId, name: string) => {
  const r = erRegions(model).find((x) => x.name === name);
  if (!r) return null;
  const [a, b] = erRegionLocator.project!(reach, [
    { x: r.bounds.minX, y: r.bounds.minY },
    { x: r.bounds.maxX, y: r.bounds.maxY },
  ])!;
  return { x: a!.x, y: a!.y, width: b!.x - a!.x, height: b!.y - a!.y };
};

describe("the Evolution Readiness region locator (plan 022, unit ER4)", () => {
  it("has the bridge's locator shape, with its own 2D projection (as the Lab's)", () => {
    expect(isRegionLocator(erRegionLocator)).toBe(true);
    expect(typeof erRegionLocator.project).toBe("function");
  });

  it("knows each incarnation's environment and its size, as the manifest and environments.json say", () => {
    expect(Object.keys(ER_ENVIRONMENT_OF)).toEqual([...ER_INCARNATION_IDS]);
    for (const m of INCARNATIONS) {
      const env = m.scripts.find((s) => s.startsWith("environments/"))!.replace(/^environments\/|\.js$/g, "");
      expect([m.id, ER_ENVIRONMENT_OF[m.id as ErIncarnationId]]).toEqual([m.id, env]);
    }
    for (const [env, size] of Object.entries(ER_ENVIRONMENTS)) {
      expect([env, size]).toEqual([env, { columns: ENVS[env]!.columns, rows: ENVS[env]!.rows }]);
    }
  });

  it("five-sunlight-one-plant, a 580x520 canvas at (10, 20): flowerbox-1 is the first row band of the barriers, offset by (10, 20), within 1 px", () => {
    const reach = fakeReach("five-sunlight-one-plant", { cx: 10, cy: 20, cw: 580, ch: 520 });
    const { x, ys } = bandsOf("sunlight-flowerboxes");
    const [y0, y1] = ys[0]!;
    const want = { x: x[0] + 10, y: y0 + 20, width: x[1] - x[0], height: y1 - y0 };
    expect(want).toEqual({ x: 105, y: 80, width: 445, height: 45 });
    const got = rectOf(reach, "five-sunlight-one-plant", "flowerbox-1")!;
    for (const k of ["x", "y", "width", "height"] as const) expect(Math.abs(got[k] - want[k]), k).toBeLessThanOrEqual(1);
    // A region not of that incarnation is null.
    expect(erRegions("five-sunlight-one-plant").find((r) => r.name === "dam-above") ?? null).toBeNull();
    expect(erRegionLocator.locate(reach)!.map((r) => r.name)).toEqual(["flowerbox-1", "flowerbox-2", "flowerbox-3", "flowerbox-4", "flowerbox-5", "field"]);
  });

  it("every flowerbox is its environment's band, in order (top to bottom; left to right for water)", () => {
    for (const [model, env] of [["five-sunlight-three-plants", "sunlight-flowerboxes"], ["three-sunlight", "sunlight-3-flowerboxes"]] as const) {
      const { x, ys } = bandsOf(env);
      const boxes = erPlaces(model).filter((p) => p.name.startsWith("flowerbox-"));
      expect(boxes.map((p) => [p.x0, p.y0, p.x1, p.y1]), model).toEqual(ys.map(([a, b]) => [x[0], a, x[1], b]));
    }
    // Water: full-height barriers between the top and bottom bands.
    const e = ENVS["water-flowerboxes"]!;
    const W = e.columns * 10;
    const full = e.barriers!.filter(([x, , w]) => x === 0 && w >= W);
    const top = Math.max(...full.filter(([, y]) => y === 0).map(([, y, , h]) => y + h));
    const bottom = Math.min(...full.filter(([, y]) => y > 0).map(([, y]) => y));
    const cols = gaps(e.barriers!.filter(([, , w]) => w < W).map(([x, , w]) => [x, x + w]), 0, W);
    const boxes = erPlaces("five-water-three-plants").filter((p) => p.name.startsWith("flowerbox-"));
    expect(boxes.map((p) => [p.x0, p.y0, p.x1, p.y1])).toEqual(cols.map(([a, b]) => [a, top, b, bottom]));
    expect(boxes).toHaveLength(5);
  });

  it("the field halves, the mountain sides and the dam halves are their environments' barriers split as the models split them", () => {
    const field = ENVS["sunlight-field"]!.barriers![0]!;
    expect(erPlaces("field-one-plant-variation").map((p) => [p.name, p.x0, p.y0, p.x1, p.y1])).toEqual([
      ["field-top", field[2], 0, 600, 350],
      ["field-bottom", field[2], 350, 600, 700],
      ["field", 0, 0, 600, 700],
    ]);
    const [l, r] = ENVS["sunlight-mountain"]!.barriers!;
    expect(erPlaces("mountain-sunlight-variation").map((p) => [p.name, p.x0, p.x1])).toEqual([
      ["mountain-left", l![2], 300],
      ["mountain-right", 300, r![0]],
      ["field", 0, 600],
    ]);
    const dam = ENVS["dam"]!.barriers![0]!;
    for (const m of ["dam-plants-rabbits", "dam-plants-rabbits-reverse", "dam-plants"] as const) {
      expect(erPlaces(m).map((p) => [p.name, p.y0, p.y1]), m).toEqual([
        ["dam-above", 0, dam[1]],
        ["dam-below", dam[1] + dam[3], 500],
        ["field", 0, 500],
      ]);
    }
  });

  it("every incarnation has `field`, the whole canvas, last; names are ER_REGION_NAMES in its order; every name is used", () => {
    const used = new Set<string>();
    for (const m of ER_INCARNATION_IDS) {
      const rs = erRegions(m);
      const names = rs.map((r) => r.name);
      names.forEach((n) => used.add(n));
      expect(names.at(-1), m).toBe("field");
      expect(names, m).toEqual([...ER_REGION_NAMES].filter((n) => names.includes(n)));
      const { width, height } = envSize(m);
      expect(rs.at(-1)!.bounds, m).toEqual({ minX: 0, maxX: width, minY: 0, maxY: height });
      for (const r of rs) {
        expect(r.cellCount, `${m} ${r.name}`).toBe(r.cells.length);
        expect(r.cellCount, `${m} ${r.name}`).toBeGreaterThan(0);
        for (const c of r.cells) {
          expect(c.x >= r.bounds.minX && c.x <= r.bounds.maxX && c.y >= r.bounds.minY && c.y <= r.bounds.maxY, `${m} ${r.name}`).toBe(true);
        }
        expect(r.centroid.x > r.bounds.minX && r.centroid.x < r.bounds.maxX && r.centroid.y > r.bounds.minY && r.centroid.y < r.bounds.maxY).toBe(true);
      }
    }
    expect([...used].sort()).toEqual([...ER_REGION_NAMES].sort());
    expect(erRegions("not-a-model")).toEqual([]);
  });

  it("projects through a scaled canvas and the frame; nothing without a model or a canvas; the key is the model", () => {
    // ER5 may scale the frame: a 580x520 field drawn 290x260, the frame at (100, 50).
    const reach = fakeReach("five-sunlight-one-plant", { cx: 10, cy: 20, cw: 290, ch: 260 }, { x: 100, y: 50 });
    const [p, q] = erRegionLocator.project!(reach, [{ x: 0, y: 0 }, { x: 580, y: 520 }])!;
    expect(p).toEqual({ x: 110, y: 70, visible: true });
    expect(q).toEqual({ x: 400, y: 330, visible: true });
    expect(erRegionLocator.project!(reach, [{ x: 600, y: 0 }])![0]!.visible).toBe(false);
    expect(erRegionLocator.key(reach)).toBe("five-sunlight-one-plant");
    expect(erRegionLocator.key(fakeReach(undefined, null))).toBeNull();
    expect(erRegionLocator.key(fakeReach("nope", null))).toBeNull();
    expect(erRegionLocator.locate(fakeReach(undefined, null))).toBeNull();
    expect(erRegionLocator.project!(fakeReach("dam-plants", null), [{ x: 0, y: 0 }])).toBeNull();
    // Plain data out.
    const rs = erRegionLocator.locate(reach)!;
    expect(structuredClone(rs)).toEqual(rs);
  });
});
