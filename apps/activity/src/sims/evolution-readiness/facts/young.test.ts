// Plan 030 EA: the young readers (./young.ts, ST-E-014 and ST-E-015 on a one-parent run) and evo's arc port
// (./arc-reader.ts: what one run showed, and whether a statement can be read on a page at all). Records are built as the
// page builds them (./boxes.test.ts): stream events through the app's record, the model's state in the DATA of
// ModelStarted / ModelStopped. three-sunlight's young are scripted 5, 5, 5, 5, 4, 6 after a size-5 parent flowers
// (docs/sims/evolution-readiness/inputs/model-rules/three-sunlight.md, lines 142-147).
import type { EvidenceEntry, StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { erStreamRecord } from "../../../curricula/evolution-readiness/streams.testkit";
import { deriveErFacts } from "./fold";
import { erArcCanTell, erArcReading, erArcReads } from "./arc-reader";
import { ER_SHOWN_CLAIMS } from "./shown";
import { ER_YOUNG_CLAIMS, erYoungShown } from "./young";

const BUILD = "er/867018e+5+022-ER2";
const MODEL = "three-sunlight";
type Sizes = Record<string, number>;
const state = (sizes: Sizes, running: boolean) => ({
  model: MODEL,
  date: 10,
  season: "summer",
  running,
  counts: { "varied plants": { total: Object.values(sizes).reduce((a, b) => a + b, 0), by: { size: sizes } } },
  settings: {},
});
function record(page: string, runs: [Sizes, ...Sizes[]][]): EvidenceEntry[] {
  const evs: [string, Record<string, unknown>][] = [["ModelLoaded", { model: MODEL, seed: 7, build: BUILD, tick: 0, phase: "setup" }]];
  runs.forEach(([first, ...later], i) => {
    if (i > 0) evs.push(["ModelReset", {}]);
    evs.push(["ModelStarted", { tick: 0, phase: "setup", state: state(first, true) }]);
    for (const s of later) evs.push(["ModelStopped", { by: "student", tick: 50, phase: "running", state: state(s, false) }]);
  });
  const text = evs.map(([name, data], i) => JSON.stringify({ name, data, at: i * 1000 } satisfies StreamEvent)).join("\n");
  return erStreamRecord(text + "\n", page);
}
const startOf = (r: EvidenceEntry[], page: string, n = 0) => deriveErFacts(r, page).runs[n]!.startedSeq;
const shownBy = (parent: Sizes, end: Sizes, page = "a2p7") => {
  const r = record(page, [[parent, end]]);
  return erYoungShown(r, page, startOf(r, page));
};

describe("plan 030 EA: the young readers (ST-E-014, ST-E-015)", () => {
  it("are not among facts/shown.ts's claims (the ordinary nudges read that list; nothing changes for them)", () => {
    expect(ER_YOUNG_CLAIMS.filter((c) => ER_SHOWN_CLAIMS.includes(c))).toEqual([]);
  });
  it("the scripted young (one size-5 parent; young 5, 5, 5, 5, 4, 6): both shown", () => {
    expect(shownBy({ "5": 1 }, { "5": 5, "4": 1, "6": 1 })).toEqual(["ST-E-014", "ST-E-015"]);
  });
  it("young all of the parent's size: neither", () => {
    expect(shownBy({ "5": 1 }, { "5": 4 })).toEqual([]);
  });
  it("a young two steps from the parent: not 014 (not 'a bit'); 015 shown", () => {
    expect(shownBy({ "5": 1 }, { "5": 3, "7": 1 })).toEqual(["ST-E-015"]);
  });
  it("as many changed young as same-size young: not 014 (not 'a few'); 015 shown", () => {
    expect(shownBy({ "5": 1 }, { "5": 2, "4": 1, "6": 1 })).toEqual(["ST-E-015"]);
  });
  it("more than one plant at the first reading (parentage not in the state): nothing", () => {
    expect(shownBy({ "5": 2 }, { "5": 5, "4": 1, "6": 1 })).toEqual([]);
  });
  it("a run with one reading (no pause after the start) shows nothing", () => {
    const r = record("a2p7", [[{ "5": 1 }]]);
    expect(erYoungShown(r, "a2p7", startOf(r, "a2p7"))).toEqual([]);
  });
  it("a page not among the reveal's pages (a2p2): nothing", () => {
    expect(shownBy({ "5": 1 }, { "5": 5, "4": 1, "6": 1 }, "a2p2")).toEqual([]);
  });
});

describe("plan 030 EA: evo's arc port (arc-reader.ts)", () => {
  it("which a2 statements have a reader on a2p2 and a2p7 (the EA note's table)", () => {
    const a2p2 = ["ST-E-006", "ST-E-007", "ST-E-010", "ST-E-011", "ST-E-012", "ST-E-051"];
    const a2p7 = ["ST-E-011", "ST-E-012", "ST-E-013", "ST-E-014", "ST-E-015", "ST-E-016", "ST-E-017", "ST-E-018", "ST-E-019"];
    expect(a2p2.filter((id) => erArcReads(id, "a2p2"))).toEqual(["ST-E-010", "ST-E-012", "ST-E-051"]);
    // Plan 030 ER2 (named edit; was 012, 014, 015, 018): + 013, 016, 017 (./inspect.ts), 019 (./young-places.ts).
    expect(a2p7.filter((id) => erArcReads(id, "a2p7"))).toEqual(["ST-E-012", "ST-E-013", "ST-E-014", "ST-E-015", "ST-E-016", "ST-E-017", "ST-E-018", "ST-E-019"]);
  });
  it("canTell: a statement off the page's reveal pages -> true (not shown, by the reveal); on them with no reader -> false", () => {
    expect(erArcCanTell("ST-E-001", "a3p2")).toBe(true);
    expect(erArcCanTell("ST-E-011", "a3p2")).toBe(false);
    // Plan 030 ER2 (named edit; was false): ST-E-019 has a reader on a3p2 now (./young-places.ts).
    expect(erArcCanTell("ST-E-019", "a3p2")).toBe(true);
    expect(erArcCanTell("ST-E-014", "a3p2")).toBe(true);
    expect(erArcCanTell("ST-E-006", "a2p2")).toBe(false);
    expect(erArcCanTell("ST-E-006", "a1p4")).toBe(true);
    expect(erArcCanTell("NOT-AN-ID", "a2p2")).toBe(false);
  });
  it("the reading of one run joins shown.ts's and the young readers' (a2p7: the scripted young)", () => {
    const r = record("a2p7", [[{ "5": 1 }, { "5": 5, "4": 1, "6": 1 }]]);
    const reading = erArcReading(r, "a2p7", startOf(r, "a2p7"));
    expect([...reading.shown].sort()).toEqual(["ST-E-012", "ST-E-014", "ST-E-015"]);
    // Plan 030 ER2 (named edit; was ST-E-013, which has a reader now): ST-E-011 has none.
    expect(reading.canTell("ST-E-013")).toBe(true);
    expect(reading.canTell("ST-E-011")).toBe(false);
  });
  it("an unknown start reads nothing", () => {
    const r = record("a2p7", [[{ "5": 1 }, { "5": 5, "4": 1, "6": 1 }]]);
    expect([...erArcReading(r, "a2p7", 99_999).shown]).toEqual([]);
  });
});
