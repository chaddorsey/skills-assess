// Plan 018, unit F2: the `time-course` entry's optional `readAt` ("pause" or
// "cut"): the record and the parser accept it only tied to a pause (a
// SimulationStopped) or to the entry that cut a run; it is written last, so an
// entry without it keeps the bytes it had; any other value is refused; at most
// one time-course entry per pause or cut.
import type { EvidenceDraft, StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { exportJsonl, parseJsonl } from "./export";
import { createRecord, type EvidenceRecord } from "./record";
import { createMemoryStore } from "./store";
import { timeCourseDraft, timeCourseProblem, type TimeCourseSeries } from "./time-course";

const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const START = ev("SimulationStarted", { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
const s4: TimeCourseSeries = { points: 4, holes: 0, nonFinite: 0, area: [0, 1, 2, 3], gauges: [[5, 5, 6, 7]] };
let t = 1_000;
const fresh = (): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "f2-read-at", runLifecycle: floodRunLifecycle });
  r.setRung("a2p1");
  return r;
};

describe("readAt on a time-course entry", () => {
  it("a pause entry: tied to the SimulationStopped, `readAt` written last; a second one for the same pause is refused", () => {
    const r = fresh();
    r.appendStreamEvent(START);
    const pause = r.appendStreamEvent(ev("SimulationStopped", { outcome: { timeInHours: 3 } }))!;
    const e = r.append(timeCourseDraft(pause.seq, s4, "pause"));
    expect(Object.keys(e).at(-1)).toBe("readAt");
    expect(e.kind === "time-course" && e.readAt).toBe("pause");
    expect(() => r.append(timeCourseDraft(pause.seq, s4, "pause"))).toThrow(/time-course entry refused: the entry #\d+ already has a time-course entry/);
  });

  it("a cut entry: tied to the SimulationEnded that cut the run (Restart or Reload), or to SimulationRestarted; not to a natural end or a start", () => {
    const r = fresh();
    const start = r.appendStreamEvent(START)!;
    const cut = r.appendStreamEvent(ev("SimulationEnded", { reason: "SimulationRestarted", outcome: { timeInHours: 3 } }))!;
    expect(r.append(timeCourseDraft(cut.seq, s4, "cut")).kind).toBe("time-course");
    const restarted = r.appendStreamEvent(ev("SimulationRestarted"))!;
    expect(r.append(timeCourseDraft(restarted.seq, s4, "cut")).kind).toBe("time-course");
    expect(() => r.append(timeCourseDraft(start.seq, s4, "cut"))).toThrow(/is not a cut/);
    r.appendStreamEvent(START);
    const natural = r.appendStreamEvent(ev("SimulationEnded", { reason: "ByItself", outcome: { timeInHours: 3 } }))!;
    expect(() => r.append(timeCourseDraft(natural.seq, s4, "cut"))).toThrow(/is not a cut/);
    expect(() => r.append(timeCourseDraft(natural.seq, s4, "pause"))).toThrow(/is not a pause/);
  });

  it("a natural end's entry is as before: no readAt key, the same bytes", () => {
    const d = timeCourseDraft(8, s4);
    expect("readAt" in d).toBe(false);
    expect(JSON.stringify(d)).toBe(JSON.stringify(timeCourseDraft(8, s4, undefined)));
  });

  it("refuses any other readAt value", () => {
    expect(timeCourseProblem({ ...timeCourseDraft(8, s4), readAt: "leave" })).toBe("readAt is not one of pause, cut");
    expect(timeCourseProblem({ ...timeCourseDraft(8, s4), readAt: null })).toBe("readAt is not one of pause, cut");
  });

  it("parseJsonl accepts pause and cut entries and round-trips them; it refuses a pause entry tied to a start", () => {
    const r = fresh();
    const start = r.appendStreamEvent(START)!;
    const pause = r.appendStreamEvent(ev("SimulationStopped", { outcome: { timeInHours: 3 } }))!;
    r.append(timeCourseDraft(pause.seq, s4, "pause"));
    const text = exportJsonl(r.entries());
    expect(exportJsonl(parseJsonl(text))).toBe(text);
    const bad = text.replace(`"endedSeq":${pause.seq}`, `"endedSeq":${start.seq}`);
    expect(() => parseJsonl(bad)).toThrow(/time-course entry refused: endedSeq \d+ is not a pause/);
    expect(() => r.append({ ...timeCourseDraft(pause.seq, s4), readAt: "later" } as unknown as EvidenceDraft)).toThrow(/readAt is not one of/);
  });
});
