// Flood's extractor (plan 010, C4): every descriptor only flood emits has a
// record where it fires and one where it does not. Records are built by
// replaying a stream of flood log events through the app's evidence record
// (fixtures.testkit.ts), as the page does.
import { describe, expect, it } from "vitest";
import type { StreamEvent } from "@hazbot/contracts";
import { DESCRIPTORS, itemProblem, type EvidenceItem } from "@hazbot/reporting";
import { floodExtractor } from "./extractor";
import { floodEntries, floodRecord } from "./fixtures.testkit";

interface Setup {
  rain?: string;
  storm?: number;
  water?: string;
  period?: string;
}
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const started = (s: Setup = {}): StreamEvent =>
  ev("SimulationStarted", {
    rainIntensity: s.rain ?? "medium",
    stormDuration: s.storm ?? 3,
    startingWaterLevel: s.water ?? "medium",
    simulationLength: 14,
    presetName: s.period ?? "present",
    activeTimePeriod: s.period ?? "present",
    levees: [],
  });
const ended = ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: 14, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } });
// A run to its natural end, then Restart (after a natural end only a Restart lets Start open a new run).
const run = (s: Setup = {}): StreamEvent[] => [started(s), ended, ev("SimulationRestarted")];

const extract = (stream: readonly StreamEvent[]): readonly EvidenceItem[] => floodExtractor.extract(floodRecord(floodEntries(stream, "synthetic-flood"), "synthetic-flood"));
const fired = (stream: readonly StreamEvent[], d: string) => extract(stream).filter((i) => i.descriptor === d);
const tab = (value: string) => ev("SidePanelTabChanged", { value });

const CASES: Record<string, { yes: StreamEvent[]; no: StreamEvent[] }> = {
  "touched-time-by-varying-a-setting": { yes: [...run(), ...run({ storm: 1 })], no: [...run(), ...run()] },
  "varied-rain-ground-water-and-land-across-runs": {
    yes: [...run(), ...run({ rain: "heavy" }), ...run({ water: "high" }), ...run({ period: "future" })],
    no: [...run(), ...run({ rain: "heavy" }), ...run({ water: "high" })],
  },
  "opened-a-gauge": { yes: [tab("gauge1")], no: [tab("maps")] },
  "opened-a-second-gauge": { yes: [tab("gauge1"), tab("gauge2")], no: [tab("gauge1"), tab("maps"), tab("gauge1")] },
  "moved-the-time-slider": { yes: [...run(), ev("TimeSliderChanged", { day: 4 })], no: [...run()] },
  "paused-a-run-midway": { yes: [started(), ev("SimulationStopped", { outcome: {} })], no: [ev("SimulationStopped", { outcome: {} })] },
  "placed-or-removed-a-levee": { yes: [ev("LeveeAdded", { x: 0.4, y: 0.5 })], no: [ev("AddRemoveLeveeModeEnabled")] },
  "clicked-a-place-on-the-map": { yes: [ev("SimulationClicked", { percentX: 3 })], no: [ev("SimulationMouseEnter", { percentX: 3 })] },
  "opened-the-permeability-layer": { yes: [ev("MapLayerChanged", { value: "permeability" })], no: [ev("MapLayerChanged", { value: "topo" })] },
  "opened-a-map-layer": { yes: [ev("MapLayerChanged", { value: "topo" })], no: [ev("MapLayerChanged", { value: "permeability" })] },
};

describe("flood: each descriptor only flood emits fires on one record and not on another", () => {
  it("every flood-only descriptor has a case", () => {
    const own = DESCRIPTORS.filter((d) => d.sims.length === 1 && d.sims[0] === "flooding-model").map((d) => d.id);
    expect(Object.keys(CASES).sort()).toEqual([...own].sort());
  });
  for (const [id, c] of Object.entries(CASES)) {
    it(id, () => {
      const yes = fired(c.yes, id);
      expect(yes.length).toBeGreaterThan(0);
      for (const i of yes) expect(itemProblem(i)).toBeNull();
      expect(fired(c.no, id)).toEqual([]);
    });
  }
});

describe("flood: shared descriptors on flood's record", () => {
  it("runs and sets of runs are described by what differs between them", () => {
    const items = extract([...run(), ...run({ rain: "heavy" }), ...run({ rain: "heavy", storm: 1 }), ...run({ rain: "heavy", storm: 1 })]);
    const by = (d: string) => items.filter((i) => i.descriptor === d);
    expect(by("ran-a-set-up")).toHaveLength(4);
    expect(by("ran-pair-differing-in-one-variable").map((i) => i.facets)).toContainEqual({ differsIn: ["rain-amount"] });
    expect(by("ran-pair-differing-in-two-variables").map((i) => i.facets)).toContainEqual({ differsIn: ["rain-amount", "storm-length"] });
    expect(by("repeated-a-set-up")).toHaveLength(1);
    expect(items.every((i) => i.assistance === "unaided")).toBe(true);
  });

  it("the graph tab counts as opened-the-graph", () => {
    expect(fired([tab("graph")], "opened-the-graph")).toHaveLength(1);
    expect(fired([tab("maps")], "opened-the-graph")).toEqual([]);
  });

  it("a run restarted before its end is not a run", () => {
    expect(fired([started(), ev("SimulationEnded", { reason: "SimulationRestarted" }), ev("SimulationRestarted")], "ran-a-set-up")).toEqual([]);
  });
});
