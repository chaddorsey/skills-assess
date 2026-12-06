// Plan 018, unit F2 (design section 4 item 6, "one meaning of a visit"): the
// flood trigger reader follows the facts' rule for a leave and a return. Plan
// 014's own table (flood-triggers.test.ts) passes unedited beside this file;
// here: a run left open on a page is still open on return to it (a Start there
// is a resume, not a run), on the same entries the facts fold reads, and a
// visit to another page still starts that page fresh.
import type { EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { deriveFloodFacts } from "../../sims/flooding-model/facts/fold";
import { deriveSeenEnough } from "../../claims/seen-enough-moments";
import { SEEN_ENOUGH_FIXTURES } from "../../sims/flooding-model/seen-enough.testkit";
import { createFloodTriggerReader } from "./flood-triggers";

let seq = 0;
const base = (page: string) => ({ seq: ++seq, at: seq, rung: page, assistance: "unaided" as const, supportSeq: null });
const ev = (page: string, name: string, data: unknown = {}): EvidenceEntry =>
  ({ ...base(page), kind: "student-event", name, data, actor: "student", causeSeq: null }) as EvidenceEntry;
const rung = (page: string): EvidenceEntry => ({ ...base(page), kind: "rung", enteredRung: page }) as EvidenceEntry;
const readAll = (entries: readonly EvidenceEntry[]) => {
  const r = createFloodTriggerReader();
  return entries.map((e) => r.read(e));
};
const START = { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", activeTimePeriod: "past", levees: [] };

describe("flood triggers: the facts' rule for a leave and a return", () => {
  it("a run left open on a2p1 is still open on return: the Start there is a resume (no run-started), and its natural end is run-ended", () => {
    const entries = [
      rung("a2p1"),
      ev("a2p1", "SimulationStarted", START),
      ev("a2p1", "SimulationStopped", { outcome: { timeInHours: 40 } }),
      rung("a2p6"),
      rung("a2p1"),
      ev("a2p1", "SimulationStarted", START),
      ev("a2p1", "SimulationEnded", { reason: "ByItself", outcome: { timeInHours: 336 } }),
    ];
    expect(readAll(entries)).toEqual([null, "run-started", null, null, null, null, "run-ended"]);
    // The facts fold reads the same: one completed run, opened by the first Start.
    const f = deriveFloodFacts(entries, "a2p1");
    expect(f.runs.map((r) => [r.startedSeq, r.endedSeq])).toEqual([[entries[1]!.seq, entries[6]!.seq]]);
    // And the live facts: the first visit left that run open (paused).
    expect(deriveSeenEnough(entries, "a2p1").leftOpen).toEqual([{ leftSeq: entries[3]!.seq, startedSeq: entries[1]!.seq, paused: true, conditionsMet: [] }]);
  });

  it("a visit to another page starts that page's lifecycle fresh, and the first page's run is untouched by it", () => {
    const entries = [
      rung("a2p1"),
      ev("a2p1", "SimulationStarted", START),
      rung("a2p6"),
      ev("a2p6", "SimulationStarted", START),
      ev("a2p6", "SimulationEnded", { reason: "ByItself", outcome: { timeInHours: 336 } }),
      rung("a2p1"),
      ev("a2p1", "SimulationEnded", { reason: "ByItself", outcome: { timeInHours: 336 } }),
    ];
    expect(readAll(entries)).toEqual([null, "run-started", null, "run-started", "run-ended", null, "run-ended"]);
  });

  it("on the F2 fixture a2p1 (run 4 paused, the page left and entered again, resumed, cut): the resume fires nothing", () => {
    const entries = SEEN_ENOUGH_FIXTURES["facts-synthetic-a2p1-cut-past-peak"]!.build().entries();
    const fired = readAll(entries).flatMap((t, i) => (t === null ? [] : [[entries[i]!.seq, t]]));
    expect(fired).toEqual([
      [3, "run-started"],
      [4, "run-ended"],
      [7, "run-started"],
      [12, "run-started"],
      [17, "run-started"],
    ]);
  });
});
