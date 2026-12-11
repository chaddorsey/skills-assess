// Plan 030 (unit EP): the per-box readers of the seven a1 statements (./boxes.ts). Records are built the way the page
// builds them (as ./shown.test.ts): student events appended through the app's own evidence record, the model's state
// in the DATA of ModelStarted / ModelStopped, here carrying `places` (shell/run.js `places()`, shell/log.js getState).
// The cell numbers follow the model's rules (environments/sunlight-flowerboxes.coffee: health = 1 - |(11 - size) -
// sunlight| / 20, flowers when age > 25 and health >= 0.95): size 1 does best at light 10, size 5 at 6, size 9 at 2.
import type { EvidenceEntry, StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { erStreamRecord } from "../../../curricula/evolution-readiness/streams.testkit";
import { erFacts } from "./index";
import { deriveErFacts } from "./fold";
import { readErState } from "./state-read";
import { ER_BOX_CLAIMS, ER_BOX_RULES, erBoxesIntroReader, erBoxesOnPage } from "./boxes";

const BUILD = "er/867018e+5+022-ER2";
type Cell = { place: number; kind: string; total: number; flowers: number; mature: number; healthy: number };
// young: planted this many, none mature yet.
const young = (place: number, kind: string, n = 1): Cell => ({ place, kind, total: n, flowers: 0, mature: 0, healthy: n });
const bloom = (place: number, kind: string, n = 1): Cell => ({ place, kind, total: n, flowers: n, mature: n, healthy: n });
const bare = (place: number, kind: string, n = 1): Cell => ({ place, kind, total: n, flowers: 0, mature: n, healthy: 0 });
const none = (place: number, kind: string): Cell => ({ place, kind, total: 0, flowers: 0, mature: 0, healthy: 0 });

const state = (model: string, running: boolean, cells: Cell[] | null) => ({
  model,
  date: 10,
  season: null,
  running,
  counts: {},
  settings: {},
  ...(cells ? { places: { by: "sunlight", kind: "size", cells } } : {}),
});
type Ev = [name: string, data: Record<string, unknown>];
function record(page: string, model: string, evs: Ev[]): EvidenceEntry[] {
  const text = [["ModelLoaded", { model, seed: 7, build: BUILD, tick: 0, phase: "setup" }] as Ev, ...evs]
    .map(([name, data], i) => JSON.stringify({ name, data, at: i * 1000 } satisfies StreamEvent))
    .join("\n");
  return erStreamRecord(text + "\n", page);
}
const start = (model: string, cells: Cell[] | null): Ev => ["ModelStarted", { tick: 0, phase: "setup", state: state(model, true, cells) }];
const pause = (model: string, cells: Cell[] | null): Ev => ["ModelStopped", { by: "student", tick: 1, phase: "running", state: state(model, false, cells) }];

const P3 = "five-sunlight-one-plant";
const P4 = "five-sunlight-three-plants-graph";
// a1p3: size 1 planted in boxes 1-3: box 1 flowers, box 2 barren, box 3 gone.
const A_START = [young(10, "1"), young(8, "1"), young(6, "1")];
const A_END = [bloom(10, "1"), bare(8, "1"), none(6, "1")];
// a1p4: each size flowers in its own best box and is gone from the others tried.
const B_START = [young(10, "1"), young(2, "1"), young(10, "5"), young(6, "5"), young(2, "5"), young(10, "9"), young(2, "9")];
const B_END = [bloom(10, "1"), none(2, "1"), none(10, "5"), bloom(6, "5"), none(2, "5"), none(10, "9"), bloom(2, "9")];
// Every box flowers, nothing died, nothing barren (size 1 at lights 10 and 8).
const E_START = [young(10, "1"), young(8, "1")];
const E_END = [bloom(10, "1"), bloom(8, "1")];
// Inverted, as the model does not make it: size 1 flowers in the darker box, size 9 in the brighter.
const C_END = [bloom(6, "1"), bloom(10, "9")];

const settled = (entries: EvidenceEntry[], page: string) => erBoxesOnPage(deriveErFacts(entries, page)).map((p) => p.claim);
const startedOf = (entries: EvidenceEntry[], page: string) => deriveErFacts(entries, page).runs[0]!.startedSeq;

describe("the seven rules", () => {
  it("are exactly the seven a1 statements, each with its truth from claims-evo.json", () => {
    expect([...ER_BOX_CLAIMS]).toEqual(["ST-E-001", "ST-E-002", "ST-E-004", "ST-E-005", "ST-E-006", "ST-E-007", "ST-E-008"]);
    expect(ER_BOX_RULES.map((r) => [r.claim, r.truth, r.status])).toEqual([
      ["ST-E-001", true, "computable"],
      ["ST-E-002", true, "computable"],
      ["ST-E-004", false, "computable"],
      ["ST-E-005", true, "computable"],
      ["ST-E-006", true, "computable"],
      ["ST-E-007", false, "computable"],
      ["ST-E-008", false, "computable"],
    ]);
    expect(erFacts.boxes.rules).toBe(ER_BOX_RULES);
  });

  it("a1p3 (box 1 flowers, box 2 barren, box 3 gone): 001, 002, 004 settle; 005, 006, 007, 008 do not", () => {
    const r = record("a1p3", P3, [start(P3, A_START), pause(P3, A_END)]);
    expect(settled(r, "a1p3")).toEqual(["ST-E-001", "ST-E-002", "ST-E-004"]);
    const p = erBoxesOnPage(deriveErFacts(r, "a1p3"));
    expect(p[0]).toMatchObject({ claim: "ST-E-001", page: "a1p3", run: 1, detail: ["size 1: flowers at light 10 (flowerbox-1); barren at light 8 (flowerbox-2)"] });
    expect(p[1]!.detail).toEqual(["size 1: grows well at light 10 (flowerbox-1); died at light 6 (flowerbox-3) (1 -> 0)"]);
    expect(p[2]!.detail).toEqual(["size 1: barren at light 8 (flowerbox-2) (1 living, none with flowers)"]);
    expect(p[0]!.seqs).toHaveLength(2);
  });

  it("a1p4 (each size flowers in its own box): 001, 002, 005, 006, 007, 008 settle; 004 does not", () => {
    const r = record("a1p4", P4, [start(P4, B_START), pause(P4, B_END)]);
    expect(settled(r, "a1p4")).toEqual(["ST-E-001", "ST-E-002", "ST-E-005", "ST-E-006", "ST-E-007", "ST-E-008"]);
    const d = (id: string) => erBoxesOnPage(deriveErFacts(r, "a1p4")).find((p) => p.claim === id)!.detail;
    expect(d("ST-E-005")).toEqual(["size 1 flowers at light 10 (flowerbox-1); size 5 flowers at light 6 (flowerbox-3); no box in common"]);
    expect(d("ST-E-006")[0]).toMatch(/^size 1 flowers at light 10 .*larger size 5 flowers only in darker boxes: light 6/);
    expect(d("ST-E-007")).toEqual(["size 9 (the largest planted): rank 0 at light 10 (flowerbox-1), rank 3 at light 2 (flowerbox-5)"]);
  });

  it("flowering everywhere with nothing dead or barren settles none of 001, 002, 004, 005, 006, 007, 008", () => {
    const r = record("a1p4", P4, [start(P4, E_START), pause(P4, E_END)]);
    expect(settled(r, "a1p4")).toEqual([]);
  });

  it("005 and 006 differ: size 1 and 9 flowering in different boxes is 005 but not 006 when the larger is in the brighter box", () => {
    const r = record("a1p4", P4, [start(P4, [young(6, "1"), young(10, "9")]), pause(P4, C_END)]);
    expect(settled(r, "a1p4")).toEqual(["ST-E-005"]);
  });

  it("007 and 008 do not hold when the brighter box does better", () => {
    const r = record("a1p4", P4, [start(P4, [young(10, "9"), young(2, "9")]), pause(P4, [bloom(10, "9"), none(2, "9")])]);
    expect(settled(r, "a1p4")).toEqual(["ST-E-001", "ST-E-002"]);
  });

  it("a run of young plants only settles nothing; so does a run whose readings hold no places", () => {
    const y = record("a1p3", P3, [start(P3, A_START), pause(P3, A_START)]);
    expect(settled(y, "a1p3")).toEqual([]);
    const noPlaces = record("a1p3", P3, [start(P3, null), pause(P3, null)]);
    expect(settled(noPlaces, "a1p3")).toEqual([]);
    expect(erBoxesIntroReader(noPlaces, "a1p3", startedOf(noPlaces, "a1p3"), null)).toEqual([]);
  });
});

describe("the intro reader", () => {
  const mid = [young(10, "1"), young(8, "1"), young(6, "1")];
  const r = record("a1p3", P3, [start(P3, A_START), pause(P3, mid), start(P3, mid), pause(P3, A_END)]);
  const f = deriveErFacts(r, "a1p3");
  const startedSeq = f.runs[0]!.startedSeq;
  const firstPause = f.states[1]!.seq;
  const lastSeq = f.states.at(-1)!.seq;

  it("with null, the closed run's end is the closing act's reading", () => {
    expect(f.runs).toHaveLength(1);
    expect(erBoxesIntroReader(r, "a1p3", startedSeq, null)).toEqual(["ST-E-001", "ST-E-002", "ST-E-004"]);
  });
  it("with pausedSeq, only readings at or before it count, the one at pausedSeq the end", () => {
    expect(erBoxesIntroReader(r, "a1p3", startedSeq, firstPause)).toEqual([]);
    expect(erBoxesIntroReader(r, "a1p3", startedSeq, lastSeq)).toEqual(["ST-E-001", "ST-E-002", "ST-E-004"]);
  });
  it("with null a run still running settles nothing; an unknown start settles nothing", () => {
    const open = record("a1p3", P3, [start(P3, A_END)]);
    expect(erBoxesIntroReader(open, "a1p3", startedOf(open, "a1p3"), null)).toEqual([]);
    expect(erBoxesIntroReader(r, "a1p3", 999, null)).toEqual([]);
    expect(erBoxesIntroReader(r, "a1p3", startedSeq, null)).not.toContain("ST-E-005");
  });
  it("a died-and-alive cell that never flowers ranks 1, below the flowering box (007 and 008)", () => {
    // size 1: two planted at light 10, one died, the survivor mature without flowers (rank 1); box 8 flowers (rank 3).
    const died = record("a1p4", P4, [start(P4, [young(10, "1", 2), young(8, "1")]), pause(P4, [{ place: 10, kind: "1", total: 1, flowers: 0, mature: 1, healthy: 0 }, bloom(8, "1")])]);
    expect(erBoxesIntroReader(died, "a1p4", startedOf(died, "a1p4"), null)).toEqual(["ST-E-001", "ST-E-002", "ST-E-004", "ST-E-007", "ST-E-008"]);
  });
});

describe("readErState and places", () => {
  const base = state(P3, true, null);
  it("places are present only when valid; invalid places never make the state null", () => {
    expect(readErState(base)).not.toHaveProperty("places");
    expect(readErState(state(P3, true, A_END))!.places).toEqual({ by: "sunlight", kind: "size", cells: A_END });
    for (const bad of [{ by: 1, kind: "size", cells: [] }, { by: "s", kind: "size", cells: [{ place: NaN, kind: "1", total: 1, flowers: 0, mature: 0, healthy: 0 }] }, { by: "s", kind: "size", cells: [{ place: 1, kind: 1, total: 1, flowers: 0, mature: 0, healthy: 0 }] }, { by: "s", kind: "size", cells: [{ place: 1, kind: "1", total: -1, flowers: 0, mature: 0, healthy: 0 }] }, "x"]) {
      const s = readErState({ ...base, places: bad });
      expect(s).not.toBeNull();
      expect(s).not.toHaveProperty("places");
    }
  });
});
