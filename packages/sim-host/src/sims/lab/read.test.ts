// Plan 016, unit L4 (section 6b.3, done-when: "a unit test over a synthetic world (patch grid and agent list built in the
// test) gives exact counts for each read field (each asserted by value)"): the Lab state reader `readLabWorld`, and the
// live reader `readLabState` against a fake shell frame holding a fake water page.
import { describe, expect, it } from "vitest";
import type { ReachIn } from "../../bridge/reach-in";
import { readLabState, readLabWorld, type LabWorldAgent, type LabWorldPatch } from "./index";

// A grid: for each column x, ground ("soil" unless given) from the grid's bottom up to its surface y, sky above.
function grid(minY: number, maxY: number, columns: readonly { x: number; surface: number; type?: string }[]): LabWorldPatch[] {
  const out: LabWorldPatch[] = [];
  for (const c of columns) for (let y = minY; y <= maxY; y++) out.push({ x: c.x, y, type: y <= c.surface ? (c.type ?? "soil") : "sky" });
  return out;
}
const water = (x: number, ...ys: number[]): LabWorldAgent[] => ys.map((y) => ({ x, y }));

// A water-table world (a2p5's shape, small): banks at y -17 and -18, a river bed at -50, one column in between.
const WT_PATCHES = grid(-52, -10, [
  { x: -3, surface: -17 },
  { x: -2, surface: -17 },
  { x: -1, surface: -50 },
  { x: 0, surface: -50 },
  { x: 1, surface: -50 },
  { x: 2, surface: -18 },
  { x: 3, surface: -18 },
  { x: 4, surface: -18 },
  { x: 5, surface: -30 },
  { x: 6, surface: -17 },
]);
const WT_RAIN: LabWorldAgent[] = [
  ...water(-3, -17, -18, -19, -20, -16), // saturated, standing
  ...water(-2, -17, -18, -19), // three deep: not saturated
  ...water(-1, -49, -48, -47), // river run tops at -47
  ...water(0, -49, -45), // river run tops at -49 (the drop at -45 is not in the run)
  { x: 2.4, y: -17.6 }, // rounds to (2, -18)
  ...water(2, -19, -20, -21), // with the rounded one: saturated, nothing above
  ...water(3, -18, -19, -20, -21, -17, -12), // saturated, standing (and a falling drop)
  ...water(5, -30, -31, -32, -33, -29), // neither bank nor river
  ...water(6, -17, -18, -19, -20, -15), // saturated; the drop at -15 is not on the surface
];

// A permeability world (a3p2's shape, small): surface y -6, farm (soil) x 0 to 2, pavement (rock4) x 3 to 5.
const PERM_PATCHES = grid(-10, 0, [
  { x: 0, surface: -6 },
  { x: 1, surface: -6 },
  { x: 2, surface: -6 },
  { x: 3, surface: -6, type: "rock4" },
  { x: 4, surface: -6, type: "rock4" },
  { x: 5, surface: -6, type: "rock4" },
]);
const PERM_RAIN: LabWorldAgent[] = [
  ...water(0, -5, -7, -8), // one standing; two in the ground
  ...water(1, -3), // standing (3 above the surface)
  ...water(2, -2), // falling (4 above)
  ...water(3, -5, -4),
  ...water(4, -5),
  ...water(5, -3, -1), // one standing, one falling
];

describe("the Lab state reader (plan 016, unit L4)", () => {
  it("a water-table world: 6 bank columns, 4 saturated, 2 with standing water, the river's median top -49; no farm or pavement", () => {
    expect(readLabWorld({ ticks: 1037, template: "state/low-res/water-table-high.json", patches: WT_PATCHES, rain: WT_RAIN })).toEqual({
      ticks: 1037,
      template: "state/low-res/water-table-high.json",
      bankColumns: 6,
      saturatedBankColumns: 4,
      standingBankColumns: 2,
      riverTopY: -49,
      farmStanding: null,
      pavementStanding: null,
    });
  });

  it("a permeability world: 2 standing on the farm, 4 on the pavement; no bank or river", () => {
    expect(readLabWorld({ ticks: 295, template: "state/low-res/permeability.json", patches: PERM_PATCHES, rain: PERM_RAIN })).toEqual({
      ticks: 295,
      template: "state/low-res/permeability.json",
      bankColumns: null,
      saturatedBankColumns: null,
      standingBankColumns: null,
      riverTopY: null,
      farmStanding: 2,
      pavementStanding: 4,
    });
  });

  it("no water: every count 0 and the river's top is its bed; an unknown template reads nothing", () => {
    const dry = readLabWorld({ ticks: 0, template: "state/low-res/water-table-low.json", patches: WT_PATCHES, rain: [] });
    expect([dry.bankColumns, dry.saturatedBankColumns, dry.standingBankColumns, dry.riverTopY]).toEqual([6, 0, 0, -50]);
    expect(readLabWorld({ ticks: 3, template: "state/other.json", patches: WT_PATCHES, rain: WT_RAIN })).toEqual({
      ticks: 3,
      template: "state/other.json",
      bankColumns: null,
      saturatedBankColumns: null,
      standingBankColumns: null,
      riverTopY: null,
      farmStanding: null,
      pavementStanding: null,
    });
  });

  it("the live read gathers the model's own objects through the shell's #iframe-model, and refuses when there is no model", () => {
    const reach = (app: unknown): ReachIn =>
      ({ find: () => ({ ok: true, value: { contentWindow: { APP: app } } }) }) as unknown as ReachIn;
    const app = { anim: { ticks: 295 }, template: "state/low-res/permeability.json", patches: PERM_PATCHES, rain: PERM_RAIN };
    const got = readLabState(reach(app));
    expect(got.ok && [got.read.farmStanding, got.read.pavementStanding, got.read.ticks]).toEqual([2, 4, 295]);
    expect(readLabState(reach(undefined))).toEqual({ ok: false, reason: "the model is not loaded" });
    expect(readLabState({ find: () => ({ ok: true, value: null }) } as unknown as ReachIn)).toEqual({ ok: false, reason: "no model frame in the simulation frame" });
  });
});
