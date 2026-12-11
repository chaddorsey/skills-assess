// Plan 030 ER2: the readers of ST-E-013, 016, 017 (./inspect.ts, over the information tool's records) and ST-E-019
// (./young-places.ts, over three-sunlight's recorded places), and evo's arc port joining them (./arc-reader.ts), on
// synthetic records built as the page builds them (stream events through the app's own record; the model's state, with
// `places`, in the data of ModelStarted / ModelStopped / ModelReset). three-sunlight: one size-5 seed; young 5, 5, 5, 5,
// 4, 6 in the parent's box; boxes of light 7 (y 65-130), 6 (y 200-260), 5 (y 330-400); health = 1 - |(11 - size) -
// light| / 20 (docs/sims/evolution-readiness/inputs/model-rules/three-sunlight.md).
import type { EvidenceEntry, StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { erStreamRecord } from "../../../curricula/evolution-readiness/streams.testkit";
import { deriveErFacts } from "./fold";
import { erArcCanTell, erArcReading, erArcReads } from "./arc-reader";
import { ER_SHOWN_CLAIMS } from "./shown";
import { ER_INSPECT_CLAIMS, erInspectPieces, erInspectReads, erInspectShown, threeSunlightLight } from "./inspect";
import { erYoungPlacesPiece, erYoungPlacesShown } from "./young-places";

const BUILD = "er/867018e+5+022-ER2";
const MODEL = "three-sunlight";
type Cell = { place: number; kind: string; total: number; flowers: number; mature: number; healthy: number };
type Ev = [name: string, data: Record<string, unknown>];
const cell = (place: number, kind: string, total: number, o: Partial<Cell> = {}): Cell => ({ place, kind, total, flowers: 0, mature: 0, healthy: total, ...o });
const sizesOf = (cells: Cell[]) => {
  const by: Record<string, number> = {};
  for (const c of cells) by[c.kind] = (by[c.kind] ?? 0) + c.total;
  return by;
};
const state = (running: boolean, cells: Cell[]) => ({
  model: MODEL,
  date: 10,
  season: "summer",
  running,
  counts: { "varied plants": { total: cells.reduce((s, c) => s + c.total, 0), by: { size: sizesOf(cells) } } },
  settings: {},
  places: { by: "sunlight", kind: "size", cells },
});
const start = (cells: Cell[]): Ev => ["ModelStarted", { tick: 0, phase: "setup", state: state(true, cells) }];
const pause = (cells: Cell[]): Ev => ["ModelStopped", { by: "student", tick: 1, phase: "running", state: state(false, cells) }];
const modelStop = (cells: Cell[]): Ev => ["ModelStopped", { by: "model", tick: 1, phase: "running", state: state(false, cells) }];
const reset = (cells: Cell[]): Ev => ["ModelReset", { tick: 1, phase: "paused", state: state(false, cells) }];
const inspect = (x: number, y: number, p: Record<string, unknown>, at = true): Ev => [
  "AgentInspected",
  { species: "varied plants", properties: { gen: 2, "root size": 5, health: 1, ...p }, ...(at ? { at: { x, y } } : {}), tick: 1, phase: "paused" },
];
const carry = (from: [number, number], to: [number, number]): Ev => ["AgentCarried", { species: "varied plants", from: { x: from[0], y: from[1] }, to: { x: to[0], y: to[1] }, tick: 1, phase: "paused" }];
function record(page: string, evs: Ev[]): EvidenceEntry[] {
  const text = [["ModelLoaded", { model: MODEL, seed: 7, build: BUILD, tick: 0, phase: "setup" }] as Ev, ...evs]
    .map(([name, data], i) => JSON.stringify({ name, data, at: i * 1000 } satisfies StreamEvent))
    .join("\n");
  return erStreamRecord(text + "\n", page);
}
const runStarts = (r: EvidenceEntry[], page: string) => deriveErFacts(r, page).runs.map((x) => x.startedSeq);

const PARENT = [cell(6, "5", 1)];
const YOUNG = [cell(6, "5", 5, { flowers: 4, mature: 4 }), cell(6, "4", 1, { healthy: 0, mature: 1 }), cell(6, "6", 1, { healthy: 0, mature: 1 })];
// After the size-4 young and one size-5 young are carried to the bright box (light 7): 4 flowers there, 5 wilts there.
const MOVED = [cell(7, "4", 1, { flowers: 1, mature: 1 }), cell(7, "5", 1, { healthy: 0, mature: 1 }), cell(6, "5", 3, { flowers: 3, mature: 3 }), cell(6, "6", 1, { healthy: 0, mature: 1 })];

describe("plan 030 ER2: three-sunlight's boxes by y", () => {
  it("light 7, 6, 5 by 10 px rows (rows < 15, < 30, else)", () => {
    expect([97, 149, 150, 230, 299, 300, 365].map(threeSunlightLight)).toEqual([7, 7, 6, 6, 6, 5, 5]);
  });
});

describe("plan 030 ER2: the inspect readers (ST-E-013, 016, 017)", () => {
  // Run 1 grows the young (the model's message stops it); run 2 is the student's: paused, inspect and carry, resumed,
  // inspect again, paused (a resume continues the same run: ./runs.ts).
  it("the same size-4 plant inspected (age 45), carried from light 6 to light 7, inspected again (age 60): 013 and 017 shown by run 2; not 016 (healthy at the second)", () => {
    const r = record("a2p7", [start(PARENT), modelStop(YOUNG), start(YOUNG), pause(YOUNG), inspect(200, 230, { size: 4, age: 45, health: 0.95 }), carry([200, 230], [200, 100]), start(YOUNG), inspect(200, 100, { size: 4, age: 60, health: 1 }), pause(MOVED)]);
    const starts = runStarts(r, "a2p7");
    expect(starts).toHaveLength(2);
    expect(erInspectShown(r, "a2p7", starts[1]!)).toEqual(["ST-E-013", "ST-E-017"]);
    expect(erInspectPieces(r, "a2p7", starts[1]!).find((p) => p.claim === "ST-E-013")!.detail[0]).toMatch(/root size 5 .*light 6.*light 7/);
  });
  it("carried within the same box (light 6 to light 6): not 013; 017 still", () => {
    const r = record("a2p7", [start(PARENT), modelStop(YOUNG), start(YOUNG), inspect(200, 230, { size: 4, age: 45 }), carry([200, 230], [300, 240]), inspect(300, 240, { size: 4, age: 50 }), pause(YOUNG)]);
    const [, run2] = runStarts(r, "a2p7");
    expect(erInspectShown(r, "a2p7", run2!)).toEqual(["ST-E-017"]);
  });
  it("a root size that differs after the carry: not 013 (the reader shows what the record shows)", () => {
    const r = record("a2p7", [start(PARENT), modelStop(YOUNG), start(YOUNG), inspect(200, 230, { size: 4, age: 45 }), carry([200, 230], [200, 100]), inspect(200, 100, { size: 4, age: 50, "root size": 6 }), pause(YOUNG)]);
    const [, run2] = runStarts(r, "a2p7");
    expect(erInspectShown(r, "a2p7", run2!)).toEqual(["ST-E-017"]);
  });
  it("016: a wilted size-6 plant, inspected twice, older and still size 6 and still wilted -> shown (evidence against it); healthy at the second -> not", () => {
    const wilt = record("a2p7", [start(PARENT), modelStop(YOUNG), start(YOUNG), inspect(400, 230, { size: 6, age: 45, health: 0.95 }), inspect(400, 230, { size: 6, age: 52, health: 0.95 }), pause(YOUNG)]);
    expect(erInspectShown(wilt, "a2p7", runStarts(wilt, "a2p7")[1]!)).toEqual(["ST-E-016", "ST-E-017"]);
    const well = record("a2p7", [start(PARENT), modelStop(YOUNG), start(YOUNG), inspect(400, 230, { size: 6, age: 45, health: 0.95 }), inspect(400, 230, { size: 6, age: 52, health: 1 }), pause(YOUNG)]);
    expect(erInspectShown(well, "a2p7", runStarts(well, "a2p7")[1]!)).toEqual(["ST-E-017"]);
  });
  it("the same age at both inspections (no time passed for the plant: young are age 0 until spring): nothing", () => {
    const r = record("a2p7", [start(PARENT), modelStop(YOUNG), start(YOUNG), inspect(400, 230, { size: 6, age: 0, health: 1 }), inspect(400, 230, { size: 6, age: 0, health: 1 }), pause(YOUNG)]);
    expect(erInspectShown(r, "a2p7", runStarts(r, "a2p7")[1]!)).toEqual([]);
  });
  it("two different plants (two places), a younger plant or another generation at the same place: never joined", () => {
    const two = record("a2p7", [start(PARENT), modelStop(YOUNG), start(YOUNG), inspect(200, 230, { size: 4, age: 45 }), inspect(300, 230, { size: 4, age: 50 }), pause(YOUNG)]);
    expect(erInspectShown(two, "a2p7", runStarts(two, "a2p7")[1]!)).toEqual([]);
    const younger = record("a2p7", [start(PARENT), modelStop(YOUNG), start(YOUNG), inspect(200, 230, { size: 4, age: 45 }), inspect(200, 230, { size: 4, age: 10 }), pause(YOUNG)]);
    expect(erInspectShown(younger, "a2p7", runStarts(younger, "a2p7")[1]!)).toEqual([]);
    const gen = record("a2p7", [start(PARENT), modelStop(YOUNG), start(YOUNG), inspect(200, 230, { size: 5, age: 45, gen: 1 }), inspect(200, 230, { size: 5, age: 50, gen: 2 }), pause(YOUNG)]);
    expect(erInspectShown(gen, "a2p7", runStarts(gen, "a2p7")[1]!)).toEqual([]);
  });
  it("the pair is the run's whose stretch holds the LATER inspection: the first in run 1's, the second in run 2's -> run 2, not run 1", () => {
    const r = record("a2p7", [start(PARENT), inspect(200, 230, { size: 5, age: 20 }), modelStop(YOUNG), inspect(200, 230, { size: 5, age: 30 }), start(YOUNG), pause(YOUNG)]);
    const [run1, run2] = runStarts(r, "a2p7");
    expect(erInspectShown(r, "a2p7", run1!)).toEqual([]);
    expect(erInspectShown(r, "a2p7", run2!)).toEqual(["ST-E-017"]);
  });
  it("a pair wholly in run 1's stretch is run 1's, not shown again by run 2", () => {
    const r = record("a2p7", [start(PARENT), inspect(200, 230, { size: 5, age: 20 }), inspect(200, 230, { size: 5, age: 30 }), modelStop(YOUNG), start(YOUNG), pause(YOUNG)]);
    const [run1, run2] = runStarts(r, "a2p7");
    expect(erInspectShown(r, "a2p7", run1!)).toEqual(["ST-E-017"]);
    expect(erInspectShown(r, "a2p7", run2!)).toEqual([]);
  });
  it("across a reset (a new field): never joined", () => {
    const r = record("a2p7", [start(PARENT), inspect(200, 230, { size: 5, age: 20 }), pause(PARENT), reset(PARENT), start(PARENT), inspect(200, 230, { size: 5, age: 30 }), pause(PARENT)]);
    const [, run2] = runStarts(r, "a2p7");
    expect(erInspectShown(r, "a2p7", run2!)).toEqual([]);
  });
  it("a record without `at` (before plan 030 ER2, or another model): nothing", () => {
    const r = record("a2p7", [start(PARENT), modelStop(YOUNG), start(YOUNG), inspect(400, 230, { size: 6, age: 45, health: 0.95 }, false), inspect(400, 230, { size: 6, age: 52, health: 0.95 }, false), pause(YOUNG)]);
    expect(erInspectShown(r, "a2p7", runStarts(r, "a2p7")[1]!)).toEqual([]);
  });
  it("read on three-sunlight's reveal pages only (a2p7, a3p2); not on a3p5, a5p2 (other models: no `at`) nor a2p2 (off the reveal)", () => {
    for (const id of ER_INSPECT_CLAIMS) {
      expect([erInspectReads(id, "a2p7"), erInspectReads(id, "a3p2"), erInspectReads(id, "a2p2")]).toEqual([true, true, false]);
      expect(erInspectReads(id, "a3p5") || erInspectReads(id, "a5p2")).toBe(false);
    }
    expect(ER_INSPECT_CLAIMS.filter((c) => (ER_SHOWN_CLAIMS as readonly string[]).includes(c))).toEqual([]);
  });
  it("an open run shows nothing", () => {
    const r = record("a2p7", [start(PARENT), modelStop(YOUNG), start(YOUNG), inspect(400, 230, { size: 6, age: 45 }), inspect(400, 230, { size: 6, age: 52 })]);
    expect(erInspectShown(r, "a2p7", runStarts(r, "a2p7")[1]!)).toEqual([]);
  });
});

describe("plan 030 ER2: the reader of ST-E-019 (young-places.ts)", () => {
  it("size 4 (the parent was 5) flowers at light 7 where size 5 wilts at light 7: shown, with the three readings it rests on", () => {
    const r = record("a2p7", [start(PARENT), modelStop(YOUNG), start(YOUNG), pause(MOVED)]);
    const [run1, run2] = runStarts(r, "a2p7");
    const piece = erYoungPlacesPiece(r, "a2p7", run2!);
    expect(piece?.detail).toEqual([`parent size 5 (#${run1})`, expect.stringMatching(/^size 5 wilting at light 7 \(#\d+\)$/), expect.stringMatching(/^size 4 flowering at light 7 \(#\d+: 1 of 1\)$/)]);
  });
  it("run 1 (young made in the parent's box; sizes 4 and 6 wilt at light 6, where 5 flowers): not shown (the reverse)", () => {
    const r = record("a2p7", [start(PARENT), modelStop(YOUNG)]);
    expect(erYoungPlacesShown(r, "a2p7", runStarts(r, "a2p7")[0]!)).toEqual([]);
  });
  it("size 4 flowers at light 7 but size 5 never stood there wilting: not shown (the 'would' is not read from the rule)", () => {
    const r = record("a2p7", [start(PARENT), modelStop(YOUNG), start(YOUNG), pause([cell(7, "4", 1, { flowers: 1, mature: 1 }), cell(6, "5", 4, { flowers: 4, mature: 4 })])]);
    expect(erYoungPlacesShown(r, "a2p7", runStarts(r, "a2p7")[1]!)).toEqual([]);
  });
  it("size 5 seen wilting at light 7 in an EARLIER field of the page (the parent planted there first): counts", () => {
    const wrong = [cell(7, "5", 1, { healthy: 0, mature: 1 })];
    const r = record("a2p7", [start(wrong), pause(wrong), reset(wrong), start(PARENT), modelStop(YOUNG), start(YOUNG), pause([cell(7, "4", 1, { flowers: 1, mature: 1 }), cell(6, "5", 4, { flowers: 4, mature: 4 })])]);
    expect(erYoungPlacesShown(r, "a2p7", runStarts(r, "a2p7")[2]!)).toEqual(["ST-E-019"]);
  });
  it("size 5 stood at light 7 only as a sprout (health 1 before the light rule first runs): not a wilt, not shown", () => {
    const sprout = [cell(7, "5", 1)];
    const r = record("a2p7", [start(sprout), pause(sprout), reset(sprout), start(PARENT), modelStop(YOUNG), start(YOUNG), pause([cell(7, "4", 1, { flowers: 1, mature: 1 }), cell(6, "5", 4, { flowers: 4, mature: 4 })])]);
    expect(erYoungPlacesShown(r, "a2p7", runStarts(r, "a2p7")[2]!)).toEqual([]);
  });
  it("more than one plant at the field's first reading (no one parent): nothing", () => {
    const r = record("a2p7", [start(YOUNG), pause(MOVED)]);
    expect(erYoungPlacesShown(r, "a2p7", runStarts(r, "a2p7")[0]!)).toEqual([]);
  });
  it("only on three-sunlight's pages of its reveal (a2p7, a3p2)", () => {
    for (const page of ["a2p7", "a3p2"]) {
      const r = record(page, [start(PARENT), modelStop(YOUNG), start(YOUNG), pause(MOVED)]);
      expect(erYoungPlacesShown(r, page, runStarts(r, page)[1]!)).toEqual(["ST-E-019"]);
    }
    const r = record("a2p2", [start(PARENT), modelStop(YOUNG), start(YOUNG), pause(MOVED)]);
    expect(erYoungPlacesShown(r, "a2p2", runStarts(r, "a2p2")[1]!)).toEqual([]);
  });
});

describe("plan 030 ER2: evo's arc port with the new readers", () => {
  it("which a2 statements have a reader on a2p2 and a2p7 (030-ER2.md's table): + 013, 016, 017, 019 on a2p7; a2p2 unchanged", () => {
    const a2p2 = ["ST-E-006", "ST-E-007", "ST-E-010", "ST-E-011", "ST-E-012", "ST-E-051"];
    const a2p7 = ["ST-E-011", "ST-E-012", "ST-E-013", "ST-E-014", "ST-E-015", "ST-E-016", "ST-E-017", "ST-E-018", "ST-E-019"];
    expect(a2p2.filter((id) => erArcReads(id, "a2p2"))).toEqual(["ST-E-010", "ST-E-012", "ST-E-051"]);
    expect(a2p7.filter((id) => erArcReads(id, "a2p7"))).toEqual(["ST-E-012", "ST-E-013", "ST-E-014", "ST-E-015", "ST-E-016", "ST-E-017", "ST-E-018", "ST-E-019"]);
  });
  it("canTell on a3p2: 013, 016, 017, 019 now true; 011 still false; a3p5 (another model) still false for 016, 017, 019", () => {
    for (const id of ["ST-E-013", "ST-E-016", "ST-E-017", "ST-E-019"]) expect(erArcCanTell(id, "a3p2")).toBe(true);
    expect(erArcCanTell("ST-E-011", "a3p2")).toBe(false);
    for (const id of ["ST-E-016", "ST-E-017", "ST-E-019"]) expect(erArcCanTell(id, "a3p5")).toBe(false);
  });
  it("the reading of one run joins them (a2p7 run 2: inspect, carry to light 7, inspect; size 4 flowers there, size 5 wilts there)", () => {
    const r = record("a2p7", [
      start(PARENT),
      modelStop(YOUNG),
      start(YOUNG),
      inspect(200, 230, { size: 4, age: 45, health: 0.95 }),
      inspect(400, 230, { size: 6, age: 45, health: 0.95 }),
      carry([200, 230], [200, 100]),
      carry([300, 230], [350, 100]),
      inspect(200, 100, { size: 4, age: 55, health: 1 }),
      inspect(400, 230, { size: 6, age: 55, health: 0.95 }),
      pause(MOVED),
    ]);
    const reading = erArcReading(r, "a2p7", runStarts(r, "a2p7")[1]!);
    expect([...reading.shown].filter((id) => ["ST-E-013", "ST-E-016", "ST-E-017", "ST-E-019"].includes(id)).sort()).toEqual(["ST-E-013", "ST-E-016", "ST-E-017", "ST-E-019"]);
  });
});
