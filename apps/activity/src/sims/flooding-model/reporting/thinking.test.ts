// Plan 011, unit F8: flood's extractor reads the thinking box's entries through
// the shared helper (packages/reporting statements.ts `thinkingDrafts`), as it
// reads wildfire's. A flood box has no sentence frame, so its entries carry a
// null frame: the run-citing item fires; the framed-idea items cannot.
import { describe, expect, it } from "vitest";
import type { StreamEvent } from "@hazbot/contracts";
import { DESCRIPTORS, itemProblem, readRecord, type DescriptorId, type EvidenceItem } from "@hazbot/reporting";
import { createRecord, type EvidenceRecord } from "../../../evidence/record";
import { createMemoryStore } from "../../../evidence/store";
import { floodRunLifecycle } from "../run-lifecycle";
import { floodExtractor } from "./extractor";

const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const started = ev("SimulationStarted", { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
const ended = ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: 14, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } });
let t = 5_000;
const newRecord = (page: string): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "f8-report", runLifecycle: floodRunLifecycle });
  r.setRung(page);
  return r;
};
const words = (r: EvidenceRecord, text: string, version: number, previousSeq: number | null, run?: number) =>
  r.append({ kind: "thinking", box: "think", version, previousSeq, text, because: "", frame: null, evidence: run === undefined ? [] : [{ kind: "run", run }], ideaSource: "student", kept: false });
const extract = (r: EvidenceRecord, page: string): readonly EvidenceItem[] =>
  floodExtractor.extract(readRecord(r.entries(), "f8-report", { sim: "flooding-model", page }, { "f8-report": "learner-1" }));

describe("thinking items on a flood record (plan 011, F8)", () => {
  it("a written then revised thought citing a completed run fires cited-a-run-in-the-thinking-box, well formed, once per citing version", () => {
    const r = newRecord("a2p1");
    for (const e of [started, ended, ev("SimulationRestarted")]) r.appendStreamEvent(e);
    const v1 = words(r, "More rain, bigger flood.", 1, null);
    const v2 = words(r, "More rain, bigger flood, longer storm too.", 2, v1.seq, 1);
    const items = extract(r, "a2p1");
    for (const i of items) expect(itemProblem(i), i.id).toBeNull();
    const cited = items.filter((i) => i.descriptor === "cited-a-run-in-the-thinking-box");
    expect(cited).toHaveLength(1);
    expect(cited[0]!.seqs).toContain(v2.seq);
    expect(cited[0]!.seqs).not.toContain(v1.seq);
  });

  it("a null frame never fires the framed-idea items, and words with no run cite nothing", () => {
    const r = newRecord("a2p1");
    for (const e of [started, ended, ev("SimulationRestarted")]) r.appendStreamEvent(e);
    words(r, "Just words.", 1, null);
    const fired = new Set(extract(r, "a2p1").map((i) => i.descriptor as DescriptorId));
    for (const d of ["ran-after-framing-an-idea", "touched-materials-in-a-framed-idea", "touched-space-in-a-framed-idea", "touched-time-in-a-framed-idea", "cited-a-run-in-the-thinking-box"] as const) {
      expect(fired.has(d), d).toBe(false);
    }
  });

  it("the descriptor that fires is one marked for flood", () => {
    expect((DESCRIPTORS.find((d) => d.id === "cited-a-run-in-the-thinking-box")!.sims as readonly string[]).includes("flooding-model")).toBe(true);
  });
});
