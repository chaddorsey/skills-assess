// Plan 018, X1 Defect 1 (docs/completion/018-X1.md, "Defects fixed"): a run started after a natural end and a reload
// of the activity's page is a new run. The simulation's frame starts afresh at a reload, so the "finished" state of
// flood's lifecycle (a Start after a natural end with no Restart is a re-watch) must end at the `session` entry the
// reload writes. Found in X1's scratch run `x1-try5`: visit 2's run ended by itself, the page was reloaded with no
// Restart, and visit 3's run (Start, natural end) wrote no time-course entry ("the end closes no completed run").
//
// Each reader of flood's lifecycle is asserted on the same synthetic record, so they all read it the same way.
import { describe, expect, it } from "vitest";
import type { EvidenceEntry, StreamEvent } from "@hazbot/contracts";
import { readRecord } from "@hazbot/reporting";
import { createFloodTriggerReader } from "../engine/external/flood-triggers";
import { floodRunChoices, floodRunOpen } from "../features/flood-statement";
import { floodConsultedEvents } from "../sims/flooding-model/facts/consulted";
import { deriveFloodFacts } from "../sims/flooding-model/facts/fold";
import { deriveLiveReads } from "../sims/flooding-model/facts/seen-enough";
import { floodExtractor } from "../sims/flooding-model/reporting/extractor";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { createRecord, type EvidenceRecord } from "./record";
import { deriveRunCores } from "./runs";
import { createMemoryStore } from "./store";
import { timeCourseWanted } from "./time-course";

const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const started = ev("SimulationStarted", { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
const ended = ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: 14, timeInHours: 336, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } });
const stopped = ev("SimulationStopped", { outcome: { timeInHours: 40 } });
const PAGE = "a2p1";

let t = 9_000;
// One page load: a record over `store` (a reload is a second record over the same store), on PAGE.
const load = (store: ReturnType<typeof createMemoryStore>, sessionId: string): EvidenceRecord => {
  const r = createRecord({ store, now: () => ++t, sessionId, runLifecycle: floodRunLifecycle });
  r.setRung(PAGE);
  return r;
};

// Visit 1: Start, natural end. Reload with no Restart. Visit 2: Start, then `then` (the natural end by default).
function afterReload(then: readonly StreamEvent[] = [ended]): { entries: EvidenceEntry[]; start2: EvidenceEntry; last: EvidenceEntry } {
  const store = createMemoryStore([], "flooding-model");
  const r1 = load(store, "visit-1");
  r1.appendStreamEvent(started);
  r1.appendStreamEvent(ended);
  const r2 = load(store, "visit-2");
  const start2 = r2.appendStreamEvent(started)!;
  let last = start2;
  for (const e of then) last = r2.appendStreamEvent(e)!;
  return { entries: [...r2.entries()], start2, last };
}

describe("a run after a natural end and a reload (X1 Defect 1)", () => {
  it("is a completed run: the lifecycle derivation and timeCourseWanted", () => {
    const { entries, start2, last } = afterReload();
    expect(deriveRunCores(entries, floodRunLifecycle).map((r) => [r.core.run, r.core.startedSeq, r.core.endedSeq])).toEqual([
      [1, expect.any(Number), expect.any(Number)],
      [2, start2.seq, last.seq],
    ]);
    expect(timeCourseWanted(entries, last, floodRunLifecycle)).toEqual({ ok: true });
  });

  it("without a reload, a second Start and end after a natural end is still a re-watch (K6, unchanged)", () => {
    const store = createMemoryStore([], "flooding-model");
    const r = load(store, "visit-1");
    r.appendStreamEvent(started);
    r.appendStreamEvent(ended);
    r.appendStreamEvent(started);
    const end2 = r.appendStreamEvent(ended)!;
    expect(deriveRunCores(r.entries(), floodRunLifecycle)).toHaveLength(1);
    expect(timeCourseWanted(r.entries(), end2, floodRunLifecycle)).toEqual({ ok: false, reason: "the end closes no completed run" });
  });

  it("is open while it runs, so a Restart abandons it in the live record", () => {
    const { entries, start2 } = afterReload([ev("SimulationRestarted")]);
    expect(entries.filter((e) => e.kind === "abandoned").map((e) => (e as { startedSeq: number }).startedSeq)).toEqual([start2.seq]);
  });

  it("the card's run picker and its open-run check read it", () => {
    expect(floodRunChoices(afterReload().entries).map((c) => c.run)).toEqual([1, 2]);
    expect(floodRunOpen(afterReload([]).entries)).toBe(true);
  });

  it("F2's facts fold and live reads read it", () => {
    const { entries, start2, last } = afterReload();
    expect(deriveFloodFacts(entries, PAGE).runs.map((r) => [r.run, r.startedSeq, r.endedSeq])).toEqual([
      [1, expect.any(Number), expect.any(Number)],
      [2, start2.seq, last.seq],
    ]);
    const open = afterReload([]);
    expect(deriveFloodFacts(open.entries, PAGE).inProgress?.startedSeq ?? null).toBe(open.start2.seq);
    expect(deriveLiveReads(entries, PAGE).visits.map((v) => v.runsStarted)).toEqual([1, 1]);
  });

  it("the consulted fold sees it open (a pause in it is a pause mid-run; a tab opened in it carries it)", () => {
    const paused = afterReload([stopped]);
    expect(floodConsultedEvents(paused.entries).map((c) => [c.kind, c.openRunSeq])).toEqual([["pause-mid-run", paused.start2.seq]]);
    const tab = afterReload([ev("SidePanelTabChanged", { value: "gauge1" })]);
    expect(deriveFloodFacts(tab.entries, PAGE).consulted.map((c) => [c.kind, c.whileRunOpenFromSeq])).toEqual([["gauge-tab", tab.start2.seq]]);
  });

  it("T1's trigger reader sees it start and end", () => {
    const { entries } = afterReload();
    const reader = createFloodTriggerReader();
    const fired = entries.map((e) => reader.read(e)).filter((x) => x === "run-started" || x === "run-ended");
    expect(fired).toEqual(["run-started", "run-ended", "run-started", "run-ended"]);
  });

  it("R1's extractor reads a pause in it as a pause in a run", () => {
    const { entries } = afterReload([stopped]);
    const items = floodExtractor.extract(readRecord(entries, "visit-1", { sim: "flooding-model", page: PAGE }, { "visit-1": "learner-1", "visit-2": "learner-1" }));
    expect(items.filter((i) => i.descriptor === "paused-a-run-midway")).toHaveLength(1);
  });
});
