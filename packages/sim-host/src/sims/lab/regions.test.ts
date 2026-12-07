// Plan 016, unit L1: the Lab water model's region locator (`regions.ts`), against a fake shell frame holding a fake
// water page shaped as the pinned one is (AgentScript world x -200 to 199, y -65 to 64, 2 px a patch, 800 x 260
// canvases stretched into `#layers`; docs/sims/lab/INVENTORY.md section 5).
import { describe, expect, it } from "vitest";
import { LAB_REGION_NAMES } from "@hazbot/contracts";
import type { ReachIn } from "../../bridge/reach-in";
import { isRegionLocator } from "../../bridge/regions";
import { LAB_PLACES, labRegionLocator, labRegions, patchToPage, templateOf } from "./index";

const WORLD = { minX: -200, maxX: 199, minY: -65, maxY: 64, size: 2, width: 800, height: 260 };

// AgentScript's own inverse (lib/agentscript/agentscript.js, `Patches.prototype.patchAtPixel`), on canvas pixels.
const patchAtPixel = (x: number, y: number): { x: number; y: number } => ({
  x: Math.floor(x / WORLD.size) + WORLD.minX,
  y: WORLD.maxY - Math.floor(y / WORLD.size),
});

// The shell frame at (168, 16) on the page; the model frame at (15, 15) in the shell with a 1 px border; the canvas
// filling the model frame, 1216 x 433 (L0's measured model view at 1440 x 900).
function fakeReach(template: string | null, opts: { load?: string; noApp?: boolean } = {}): ReachIn {
  const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 1216, height: 433 }) };
  const win = {
    document: { querySelector: (s: string) => (s === "#layers canvas" ? canvas : null) },
    APP: opts.noApp ? undefined : { template, world: WORLD },
  };
  const frame = {
    contentWindow: win,
    clientLeft: 1,
    clientTop: 1,
    dataset: { load: opts.load ?? "1" },
    getBoundingClientRect: () => ({ left: 15, top: 15, width: 1218, height: 435 }),
  };
  return {
    find: (locator: { by: string; selector?: string }) => ({ ok: true, value: locator.by === "css" && locator.selector === "#iframe-model" ? frame : null }),
    frameRect: () => ({ x: 168, y: 16, width: 1252, height: 802 }),
  } as unknown as ReachIn;
}

describe("the Lab water model's region locator (plan 016, unit L1)", () => {
  it("names exactly contracts' LAB_REGION_NAMES, in order, and has the bridge's locator shape with its own projection", () => {
    expect(LAB_PLACES.map((p) => p.name)).toEqual([...LAB_REGION_NAMES]);
    expect(isRegionLocator(labRegionLocator)).toBe(true);
    expect(typeof labRegionLocator.project).toBe("function");
  });

  it("knows the templates by their file names", () => {
    expect(["low", "medium", "high"].map((l) => templateOf(`state/low-res/water-table-${l}.json`))).toEqual(["water-table", "water-table", "water-table"]);
    expect(templateOf("state/low-res/permeability.json")).toBe("permeability");
    expect(templateOf("state/low-res/empty.json")).toBeNull();
    expect(templateOf(null)).toBeNull();
  });

  it("a2p5's places exist on the water-table templates and a3p2's on the permeability template, never both", () => {
    expect(labRegions("water-table").map((r) => r.name)).toEqual(["river", "left-bank", "right-bank"]);
    expect(labRegions("permeability").map((r) => r.name)).toEqual(["farm", "pavement"]);
    expect(labRegions(null)).toEqual([]);
    expect(labRegionLocator.locate(fakeReach("state/low-res/water-table-high.json"))!.map((r) => r.name)).toEqual(["river", "left-bank", "right-bank"]);
    expect(labRegionLocator.locate(fakeReach("state/low-res/permeability.json"))!.map((r) => r.name)).toEqual(["farm", "pavement"]);
    expect(labRegionLocator.locate(fakeReach(null))).toBeNull();
    expect(labRegionLocator.locate(fakeReach("x", { noApp: true }))).toBeNull();
  });

  it("each region is its rectangle: cells, bounds, boundary and centre", () => {
    const [river, left] = labRegions("water-table");
    expect(river!.bounds).toEqual({ minX: -60, maxX: 80, minY: -54, maxY: -19 });
    expect(river!.cellCount).toBe(141 * 36);
    expect(river!.centroid).toEqual({ x: 10, y: -36 });
    expect(left!.cellCount).toBe(135 * 4);
    expect(left!.boundary.length).toBe(2 * 135 + 2 * 2);
    expect(labRegions("permeability").map((r) => r.centroid)).toEqual([
      { x: -82, y: -7 },
      { x: 79, y: -7 },
    ]);
  });

  it("projects a patch to the page where the canvas draws its centre, which AgentScript's patchAtPixel reads back", () => {
    const canvas = { x: 168 + 15 + 1, y: 16 + 15 + 1, width: 1216, height: 433 };
    for (const r of [...labRegions("water-table"), ...labRegions("permeability")]) {
      for (const cell of [r.centroid, ...r.boundary.slice(0, 3)]) {
        const p = patchToPage(cell, WORLD, canvas);
        expect(p.visible).toBe(true);
        const back = patchAtPixel(((p.x - canvas.x) / canvas.width) * WORLD.width, ((p.y - canvas.y) / canvas.height) * WORLD.height);
        expect([r.name, back]).toEqual([r.name, cell]);
      }
    }
    // The world's corners map to the canvas's corners (half a patch in); a point beyond the world is not visible.
    expect(patchToPage({ x: -200, y: 64 }, WORLD, canvas)).toEqual({ x: canvas.x + 1.52, y: canvas.y + (1 / 260) * 433, visible: true });
    expect(patchToPage({ x: 260, y: 0 }, WORLD, canvas).visible).toBe(false);
  });

  it("the bridge-facing projection adds the shell frame, the model frame and its border", () => {
    const p = labRegionLocator.project!(fakeReach("state/low-res/permeability.json"), [{ x: -200, y: 64 }])!;
    expect(p[0]!.x).toBeCloseTo(168 + 15 + 1 + 1.52, 6);
    expect(p[0]!.y).toBeCloseTo(16 + 15 + 1 + 433 / 260, 6);
    expect(labRegionLocator.project!(fakeReach(null, { noApp: true }), [{ x: 0, y: 0 }])).toBeNull();
  });

  it("the key changes with the model frame's load and the template, and is null while no template is loaded", () => {
    const a = labRegionLocator.key(fakeReach("state/low-res/water-table-low.json"));
    expect(a).toBe("1/state/low-res/water-table-low.json");
    expect(labRegionLocator.key(fakeReach("state/low-res/water-table-low.json", { load: "2" }))).not.toBe(a);
    expect(labRegionLocator.key(fakeReach("state/low-res/water-table-high.json"))).not.toBe(a);
    expect(labRegionLocator.key(fakeReach(null))).toBeNull();
  });
});
