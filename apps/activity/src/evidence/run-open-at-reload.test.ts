// Plan 018, GF1 (the owner's yes to G1-15; docs/completion/018-GF1.md): a run left OPEN at a reload of the activity's
// page is abandoned by the reload. The simulation's frame starts afresh at a load, as e5fd730 (X1 Defect 1) already
// read it for the "finished" state; before GF1 the next Start was read as a resume of the open run, and the run
// completed with the first Start's seq and settings (docs/completion/018-X1.md, "Defects fixed", "Not fixed").
//
// Each reader of flood's lifecycle is asserted on the same synthetic record (two loads over one store), as in
// run-after-reload.test.ts.
import { describe, expect, it } from "vitest";
import type { EvidenceEntry, StreamEvent } from "@hazbot/contracts";
import { createFloodTriggerReader } from "../engine/external/flood-triggers";
import { floodRunChoices, floodRunOpen } from "../features/flood-statement";
import { genericRuns } from "../features/inspector/model";
import { floodConsultedEvents } from "../sims/flooding-model/facts/consulted";
import { deriveFloodFacts } from "../sims/flooding-model/facts/fold";
import { deriveLiveReads } from "../sims/flooding-model/facts/seen-enough";
import { createFloodRunTracker, floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { createRecord, type EvidenceRecord } from "./record";
import { deriveRunCores } from "./runs";
import { createMemoryStore } from "./store";
import { timeCourseWanted } from "./time-course";

const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const startedWith = (rainIntensity: string): StreamEvent =>
  ev("SimulationStarted", { rainIntensity, stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
const heavy = startedWith("heavy");
const light = startedWith("light");
const ended = ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: 14, timeInHours: 336, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } });
const stopped = ev("SimulationStopped", { outcome: { timeInHours: 40 } });
const PAGE = "a2p1";

let t = 19_000;
const load = (store: ReturnType<typeof createMemoryStore>, sessionId: string): EvidenceRecord => {
  const r = createRecord({ store, now: () => ++t, sessionId, runLifecycle: floodRunLifecycle });
  r.setRung(PAGE);
  return r;
};

interface OpenAtReload {
  entries: EvidenceEntry[];
  start1: EvidenceEntry;
  session2: EvidenceEntry;
  start2: EvidenceEntry | null;
  last: EvidenceEntry | null;
}

// Visit 1: a Heavy Start, optionally paused (`pause`), left open. Reload with no Restart. Visit 2: `then` (by default
// a Light Start and its natural end).
function openAtReload(then: readonly StreamEvent[] = [light, ended], pause = false): OpenAtReload {
  const store = createMemoryStore([], "flooding-model");
  const r1 = load(store, "visit-1");
  const start1 = r1.appendStreamEvent(heavy)!;
  if (pause) r1.appendStreamEvent(stopped);
  const r2 = load(store, "visit-2");
  const entries0 = r2.entries();
  const session2 = [...entries0].reverse().find((e) => e.kind === "session")!;
  let start2: EvidenceEntry | null = null;
  let last: EvidenceEntry | null = null;
  for (const e of then) {
    last = r2.appendStreamEvent(e)!;
    if (start2 === null && e.name === "SimulationStarted") start2 = last;
  }
  return { entries: [...r2.entries()], start1, session2, start2, last };
}

describe("a run left open at a reload is abandoned by it (GF1, G1-15)", () => {
  it("flood's tracker: a load abandons the open run and says so; the next Start opens a new run", () => {
    const tr = createFloodRunTracker();
    expect(tr.observe("SimulationStarted", null, 1)).toEqual({ kind: "started", startedSeq: 1 });
    expect(tr.observeSession?.(2)).toEqual({ kind: "abandoned", startedSeq: 1 });
    expect(tr.openSeq).toBeNull();
    expect(tr.observe("SimulationStarted", null, 3)).toEqual({ kind: "started", startedSeq: 3 });
    // With no run open a load abandons nothing.
    const idle = createFloodRunTracker();
    expect(idle.observeSession?.(1)).toEqual({ kind: "none" });
  });

  it("the derivation: the run that completes is the one started after the reload", () => {
    const { entries, start2, last } = openAtReload();
    expect(deriveRunCores(entries, floodRunLifecycle).map((r) => [r.core.run, r.core.startedSeq, r.core.endedSeq])).toEqual([[1, start2!.seq, last!.seq]]);
    expect(timeCourseWanted(entries, last!, floodRunLifecycle)).toEqual({ ok: true });
  });

  it("the live record appends an `abandoned` entry at the reload, right after its session entry", () => {
    const { entries, start1, session2 } = openAtReload([]);
    const abandoned = entries.filter((e) => e.kind === "abandoned");
    expect(abandoned.map((e) => [e.seq, (e as { startedSeq: number }).startedSeq])).toEqual([[session2.seq + 1, start1.seq]]);
  });

  it("F2's facts fold: the run's settings are the second Start's; the first run is abandoned at the session entry", () => {
    const { entries, start1, session2, start2 } = openAtReload();
    const f = deriveFloodFacts(entries, PAGE);
    expect(f.runs.map((r) => [r.run, r.startedSeq, r.settings["rain-amount"]])).toEqual([[1, start2!.seq, "light"]]);
    expect(f.abandoned.map((a) => [a.startedSeq, a.endedSeq, a.endedBy, a.settings["rain-amount"]])).toEqual([[start1.seq, session2.seq, "session", "heavy"]]);
    expect(f.inProgress).toBeNull();
    // After the reload with nothing started, no run is in progress.
    expect(deriveFloodFacts(openAtReload([]).entries, PAGE).inProgress).toBeNull();
  });

  it("the card: no run open after the reload, and the completed run is run 1", () => {
    expect(floodRunOpen(openAtReload([]).entries)).toBe(false);
    expect(floodRunChoices(openAtReload().entries).map((c) => c.run)).toEqual([1]);
  });

  it("the inspector: nothing in progress after the reload; the record's abandoned entry is listed", () => {
    const { entries, start1 } = openAtReload([]);
    const g = genericRuns(entries, { key: "flooding-model", runLifecycle: floodRunLifecycle, runData: undefined, engine: undefined } as never);
    expect(g.inProgress).toBeNull();
    expect(g.abandoned.map((a) => a.startedSeq)).toEqual([start1.seq]);
  });

  it("T1's trigger reader: the Start after the reload is a run start; the reload itself fires no run-cut", () => {
    const { entries } = openAtReload();
    const plain = createFloodTriggerReader();
    expect(entries.map((e) => plain.read(e)).filter((x) => x === "run-started" || x === "run-ended")).toEqual(["run-started", "run-started", "run-ended"]);
    const scaffold = createFloodTriggerReader({ scaffold: true });
    const fired = entries.flatMap((e) => scaffold.readAll(e));
    expect(fired.filter((f) => f.trigger === "run-cut")).toEqual([]);
  });

  it("the visit the reload ended still left the run open (the leave reading is unchanged)", () => {
    const { entries, start1 } = openAtReload([], true);
    const lo = deriveLiveReads(entries, PAGE).leftOpen;
    expect(lo.map((l) => [l.startedSeq, l.paused])).toEqual([[start1.seq, true]]);
  });

  it("the consulted fold: a pause in the run after the reload is a pause in that run", () => {
    const { entries, start2 } = openAtReload([light, stopped]);
    expect(floodConsultedEvents(entries).filter((c) => c.kind === "pause-mid-run").map((c) => c.openRunSeq)).toEqual([start2!.seq]);
  });
});
