// Generator for the engine fixtures in fixtures/engine/ (plan Unit E3).
//
// Each fixture is an evidence record written by the REAL record
// (apps/activity/src/evidence/record.ts) over a memory store with a fixed
// clock, so its entries have exactly the shape and key order the record
// writes. Simulation events are shaped like the captured stream in
// fixtures/log-stream-rung1.jsonl: SimulationStarted takes that capture's
// payload as a template and overrides only zones, sparks, wind and preset.
//
// Regenerate (writes <name>.jsonl and <name>.facts.json):
//   cd apps/activity && HAZBOT_WRITE_FIXTURES=1 npx vitest run src/engine/facts/fixtures.test.ts
// Without the variable the test checks the files on disk equal what this
// generator builds, byte for byte.
//
// Nothing here is student data: every value is invented.

import { readFileSync } from "node:fs";
import type { AssistanceStamp, EvidenceEntry, EvidenceRef, ThinkingFrame } from "@hazbot/contracts";
import { createRecord, type EvidenceRecord } from "../../../apps/activity/src/evidence/record";
import { createMemoryStore } from "../../../apps/activity/src/evidence/store";

const CAPTURE = new URL("../log-stream-rung1.jsonl", import.meta.url);
const capturedStart = (): Record<string, unknown> => {
  for (const line of readFileSync(CAPTURE, "utf8").split("\n")) {
    if (line.trim() === "") continue;
    const e = JSON.parse(line) as { name: string; data: Record<string, unknown> };
    if (e.name === "SimulationStarted") return e.data;
  }
  throw new Error("no SimulationStarted in the capture");
};

export const RUNG_1 = "a2p3";
export const RUNG_3 = "a2p5";

export type Zone = readonly [terrain: string, vegetation: string, drought: string];
export const DEFAULT_ZONE: Zone = ["Plains", "Shrub", "Mild Drought"];
export const MOUNTAIN_ZONE: Zone = ["Mountains", "Shrub", "Mild Drought"];

export interface Spark {
  readonly x: number;
  readonly y: number;
  readonly zoneIdx?: number;
  readonly tpi?: readonly (number | null)[];
}
// One spark in the middle of each of two zones, on flat ground.
export const SPARK_A: Spark = { x: 0.25, y: 0.5, zoneIdx: 0, tpi: [-3.25, -1.5, 0.75] };
export const SPARK_B: Spark = { x: 0.75, y: 0.5, zoneIdx: 1, tpi: [2.5, 1.25, -0.5] };

export interface StartOptions {
  readonly zones?: readonly Zone[];
  readonly sparks?: readonly Spark[];
  // Screen MPH and degrees FROM; the payload carries model units (× 0.2).
  readonly mph?: number;
  readonly direction?: number;
  readonly preset?: string;
}

export interface ZoneResult {
  readonly acres: number;
  readonly percent: number;
  // Thousands of acres per hour, index 0 = hour 1.
  readonly rates: readonly number[];
}

export function startPayload(o: StartOptions = {}): Record<string, unknown> {
  const zones = o.zones ?? [DEFAULT_ZONE, DEFAULT_ZONE];
  const speed = Math.round((o.mph ?? 0) * 0.2 * 1e6) / 1e6;
  const direction = o.direction ?? 0;
  const base = capturedStart();
  return {
    ...base,
    preset: o.preset ?? base.preset,
    sparks: (o.sparks ?? []).map((s) => ({ ...s })),
    zonesCount: zones.length,
    zones: zones.map(([terrainType, vegetation, droughtLevel]) => ({ vegetation, terrainType, droughtLevel })),
    wind: { speed, direction, scaleFactor: 0.2 },
  };
}

export function endPayload(zones: readonly ZoneResult[], reason = "ByItself", towns: readonly { name: string; burned: boolean }[] = []) {
  const hours = Math.max(1, ...zones.map((z) => z.rates.length));
  return {
    reason,
    outcome: {
      durationMinutes: hours * 60 - 17.5,
      durationHours: Math.round((hours - 17.5 / 60) * 1e4) / 1e4,
      zones: zones.map((z, zoneIndex) => {
        const max = Math.max(0, ...z.rates);
        return {
          zoneIndex,
          burnPercentage: z.percent,
          burnedAcres: z.acres,
          burnRates: [...z.rates],
          maxBurnRate: max,
          timeOfMaxBurnRate: max === 0 ? 0 : z.rates.indexOf(max) + 1,
        };
      }),
      towns: towns.map((t) => ({ ...t })),
    },
  };
}

const UNAIDED: AssistanceStamp = { assistance: "unaided", supportSeq: null };

// A small driver over the real record.
export class Session {
  readonly record: EvidenceRecord;
  private stamp: AssistanceStamp | null = null;
  private t: number;

  constructor(name: string, rung: string) {
    this.t = 1_795_154_100_000;
    this.record = createRecord({
      store: createMemoryStore(),
      now: () => (this.t += 1500),
      sessionId: `fixture-${name}`,
      assist: () => this.stamp ?? UNAIDED,
    });
    this.record.setRung(rung);
  }

  // A stream event, as the LARA host delivers it. `stamp` sets the assistance
  // the record's hook will give it.
  ev(name: string, data?: unknown, stamp?: AssistanceStamp): EvidenceEntry {
    this.stamp = stamp ?? null;
    // Never held: nothing here registers an echo before its cause (pendEcho).
    const e = this.record.appendStreamEvent({ name, data, at: 0 })!;
    this.stamp = null;
    return e;
  }

  sparks(sparks: readonly Spark[]): this {
    for (const s of sparks) {
      this.ev("SparkButtonClicked");
      this.ev("SparkPlaced", { x: s.x, y: s.y, elevation: 600 });
    }
    return this;
  }

  // Terrain Setup: open, change zones, save.
  setup(changes: readonly { zone: number; terrain?: string; vegetation?: string; moisture?: string }[], wind?: { mph?: number; angle?: number; direction?: string }): this {
    this.ev("TerrainPanelButtonClicked");
    for (const c of changes) {
      this.ev("TerrainPanelZoneChanged", { zone: c.zone });
      this.ev("ZoneUpdated", { ...c });
    }
    this.ev("TerrainPanelNextButtonClicked");
    if (wind?.mph !== undefined) this.ev("WindUpdated", { speed: wind.mph });
    if (wind?.angle !== undefined) this.ev("WindUpdated", { angle: wind.angle, direction: wind.direction });
    this.ev("TerrainPanelSettingsSaved");
    return this;
  }

  run(start: StartOptions, result: readonly ZoneResult[]): this {
    this.ev("SimulationStarted", startPayload(start));
    this.ev("SimulationEnded", endPayload(result));
    return this;
  }

  // Restart after a run burned out: the simulation logs SimulationEnded with
  // the restart reason, then SimulationRestarted; both change nothing.
  restart(result: readonly ZoneResult[]): this {
    this.ev("SimulationEnded", endPayload(result, "SimulationRestarted"));
    this.ev("SimulationRestarted");
    return this;
  }

  think(
    box: "think" | "maybe",
    version: number,
    previousSeq: number | null,
    text: string,
    frame: ThinkingFrame | null,
    because = "",
    evidence: readonly EvidenceRef[] = [],
  ): EvidenceEntry {
    return this.record.append({
      kind: "thinking",
      box,
      version,
      previousSeq,
      text,
      because,
      frame,
      evidence: [...evidence],
      ideaSource: "student",
    });
  }

  support(intent: "notice" | "elicit" | "nameGap", target: "graph-tab" | "thinking-box", ladderRung: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7): EvidenceEntry {
    return this.record.append({ kind: "support", intent, target, ladderRung, source: "rules" });
  }

  uptake(supportSeq: number, outcome: "taken" | "timed-out" | "superseded"): EvidenceEntry {
    return this.record.append({ kind: "uptake", supportSeq, outcome });
  }

  // Hazbot opens the graph: the dispatcher records the action, the realiser
  // registers the expected echo, and the simulation's ChartTabShown arrives.
  hazbotOpensGraph(stamp: AssistanceStamp): EvidenceEntry {
    const dispatched = this.record.append({ kind: "action-dispatched", source: "rules", action: { type: "openGraph" } });
    this.record.expectEcho("ChartTabShown", dispatched.seq, 10_000);
    return this.ev("ChartTabShown", undefined, stamp);
  }

  entries(): readonly EvidenceEntry[] {
    return this.record.entries();
  }
}

const frame = (variable: ThinkingFrame["variable"], outcome: ThinkingFrame["outcome"], direction: ThinkingFrame["direction"]): ThinkingFrame => ({
  variable,
  outcome,
  direction,
});

const DROUGHT_UP = frame("drought", "spread", "increase");
const FLAT_1: ZoneResult = { acres: 11202.9385, percent: 10.0826, rates: [0.0114, 0.0342, 0.0455, 0.0797, 0.1252, 0.0683] };
const FLAT_2: ZoneResult = { acres: 10950.012, percent: 9.8549, rates: [0.0114, 0.0455, 0.0342, 0.0797, 0.1138, 0.0569] };
const MEDIUM: ZoneResult = { acres: 21430.5, percent: 19.2875, rates: [0.0228, 0.0683, 0.1366, 0.2049, 0.2618, 0.1935, 0.0911] };
const GRASS_MEDIUM: ZoneResult = { acres: 64312.25, percent: 57.8812, rates: [0.1594, 0.4553, 0.9107, 1.2522, 1.0245, 0.6831, 0.3415] };
const NONE: ZoneResult = { acres: 0, percent: 0, rates: [0, 0, 0, 0, 0, 0] };
const DRY_0: ZoneResult = { acres: 4120.75, percent: 3.7088, rates: [0.0057, 0.0114, 0.0228, 0.0342, 0.0228] };
const DRY_2: ZoneResult = { acres: 20890.5, percent: 18.8013, rates: [0.0228, 0.0683, 0.1252, 0.2163, 0.2504, 0.1821] };
const WINDY: ZoneResult = { acres: 30115.625, percent: 27.1043, rates: [0.0569, 0.2049, 0.3984, 0.4553, 0.2846] };

export const FIXTURES: { readonly [name: string]: () => readonly EvidenceEntry[] } = {
  // Looked around, placed a spark, opened and cancelled Setup, opened the
  // graph, wrote a prediction — and never pressed Start.
  "never-ran": () => {
    const s = new Session("never-ran", RUNG_1);
    s.ev("SimulationMouseEnter", { clientX: 546, clientY: 683, percentX: 46, percentY: 95 });
    s.sparks([SPARK_A]);
    s.ev("TerrainPanelButtonClicked");
    s.ev("TerrainPanelButtonClicked");
    s.ev("TerrainPanelClosed", { reason: "cancel", changed: false, panel: "zones", reachedWind: false });
    s.ev("ChartTabShown");
    s.ev("ChartTabHidden");
    s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_UP, "dry plants burn");
    return s.entries();
  },

  // A spark in each zone, the default zones, Start; then asked what they
  // were trying to find out, and answered.
  "ran-defaults": () => {
    const s = new Session("ran-defaults", RUNG_1);
    s.sparks([SPARK_A, SPARK_B]);
    s.run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]);
    s.record.append({
      kind: "elicitation",
      questionId: "q-trying",
      format: "short-question",
      question: "What were you trying to find out?",
      response: null,
      assistance: "prompted-neutral",
      supportSeq: null,
    });
    s.record.append({
      kind: "elicitation",
      questionId: "q-trying",
      format: "short-question",
      question: "What were you trying to find out?",
      response: { choice: null, text: "how fire spreads" },
      assistance: "prompted-neutral",
      supportSeq: null,
    });
    return s.entries();
  },

  // Predicted drought; then changed BOTH drought and vegetation in zone 2.
  confounded: () => {
    const s = new Session("confounded", RUNG_1);
    s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_UP);
    s.setup([{ zone: 1, vegetation: "Grass", moisture: "Medium Drought" }]);
    s.sparks([SPARK_A, SPARK_B]);
    s.run({ zones: [DEFAULT_ZONE, ["Plains", "Grass", "Medium Drought"]], sparks: [SPARK_A, SPARK_B] }, [FLAT_1, GRASS_MEDIUM]);
    return s.entries();
  },

  // Predicted drought; changed drought only in zone 2; a spark in each zone.
  // The graph is led to by the ladder (rungs 1, 2, 3 with no uptake), then
  // opened by Hazbot; afterwards the student closes it and opens it again.
  "fair-test-drought": () => {
    const s = new Session("fair-test-drought", RUNG_1);
    s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_UP);
    s.setup([{ zone: 1, moisture: "Medium Drought" }]);
    s.sparks([SPARK_A, SPARK_B]);
    s.run({ zones: [DEFAULT_ZONE, ["Plains", "Shrub", "Medium Drought"]], sparks: [SPARK_A, SPARK_B] }, [FLAT_1, MEDIUM]);
    const r1 = s.support("notice", "graph-tab", 1);
    s.uptake(r1.seq, "timed-out");
    const r2 = s.support("notice", "graph-tab", 2);
    s.uptake(r2.seq, "timed-out");
    const r3 = s.support("notice", "graph-tab", 3);
    s.uptake(r3.seq, "timed-out");
    const r4 = s.support("notice", "graph-tab", 4);
    s.hazbotOpensGraph({ assistance: "revealed", supportSeq: r4.seq });
    s.uptake(r4.seq, "taken");
    s.ev("ChartTabHidden");
    s.ev("ChartTabShown");
    return s.entries();
  },

  // The default setup with a spark in each zone, run three times with
  // Restart between; a speed change (one drag, two ticks) and the vegetation key.
  "repeat-x3": () => {
    const s = new Session("repeat-x3", RUNG_1);
    s.sparks([SPARK_A, SPARK_B]);
    s.ev("SpeedChanged", { previousMultiplier: 1, multiplier: 2, label: "1.5x" });
    s.ev("SpeedChanged", { previousMultiplier: 2, multiplier: 4, label: "2x" });
    s.run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]);
    s.restart([FLAT_1, FLAT_2]);
    s.ev("VegetationKeyShown");
    s.run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_2, FLAT_1]);
    s.restart([FLAT_2, FLAT_1]);
    s.run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_1]);
    return s.entries();
  },

  // Explores (defaults; then grass, medium drought and wind in one zone),
  // then controls: drought only (No vs Medium), then a second drought
  // contrast (Mild vs Medium) — researchers' "NMO+", level 3 "EC".
  "explore-then-control": () => {
    const s = new Session("explore-then-control", RUNG_1);
    s.sparks([SPARK_A, SPARK_B]);
    s.run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]);
    s.restart([FLAT_1, FLAT_2]);
    s.setup([{ zone: 0, vegetation: "Grass", moisture: "Medium Drought" }], { mph: 10, angle: 270, direction: "W" });
    s.run({ zones: [["Plains", "Grass", "Medium Drought"], DEFAULT_ZONE], sparks: [SPARK_A, SPARK_B], mph: 10, direction: 270 }, [GRASS_MEDIUM, WINDY]);
    s.restart([GRASS_MEDIUM, WINDY]);
    s.setup([{ zone: 0, vegetation: "Shrub", moisture: "No Drought" }, { zone: 1, moisture: "Medium Drought" }], { mph: 0 });
    s.run({ zones: [["Plains", "Shrub", "No Drought"], ["Plains", "Shrub", "Medium Drought"]], sparks: [SPARK_A, SPARK_B], direction: 270 }, [DRY_0, DRY_2]);
    s.restart([DRY_0, DRY_2]);
    s.ev("ChartTabShown");
    s.setup([{ zone: 0, moisture: "Mild Drought" }]);
    s.run({ zones: [DEFAULT_ZONE, ["Plains", "Shrub", "Medium Drought"]], sparks: [SPARK_A, SPARK_B], direction: 270 }, [FLAT_1, MEDIUM]);
    s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_UP, "drier plants catch faster");
    return s.entries();
  },
};

export const FIXTURE_NAMES = Object.keys(FIXTURES);

const DROUGHT_DOWN = frame("drought", "spread", "decrease");
const MEDIUM_ZONE_2: Zone = ["Plains", "Shrub", "Medium Drought"];

// Two more fixtures, added by Unit E5 (learner state). Kept apart from
// FIXTURES so that the E3 facts test, which names exactly six, is unchanged;
// their facts are checked by apps/activity/src/engine/state/fixtures.test.ts.
// Regenerate: cd apps/activity && HAZBOT_WRITE_FIXTURES=1 npx vitest run src/engine/state/fixtures.test.ts
export const STATE_FIXTURES: { readonly [name: string]: () => readonly EvidenceEntry[] } = {
  // A framed prediction (with a because) saved before any run; then a fair
  // test of drought that agrees with it; then the student opens the graph
  // unaided. The claim is not returned to afterwards.
  "predicted-then-ran": () => {
    const s = new Session("predicted-then-ran", RUNG_1);
    s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_UP, "dry plants catch fire faster");
    s.setup([{ zone: 1, moisture: "Medium Drought" }]);
    s.sparks([SPARK_A, SPARK_B]);
    s.run({ zones: [DEFAULT_ZONE, MEDIUM_ZONE_2], sparks: [SPARK_A, SPARK_B] }, [FLAT_1, MEDIUM]);
    s.ev("ChartTabShown");
    return s.entries();
  },

  // A framed prediction that drought DECREASES spread; a fair test whose
  // outcome disagrees; a glance at the graph tab (ladder rung 1) after which
  // the student opens the graph (cued); then a revised version citing run 1.
  "revised-after-run": () => {
    const s = new Session("revised-after-run", RUNG_1);
    const v1 = s.think("think", 1, null, "If I increase drought, then spread will decrease", DROUGHT_DOWN);
    s.setup([{ zone: 1, moisture: "Medium Drought" }]);
    s.sparks([SPARK_A, SPARK_B]);
    s.run({ zones: [DEFAULT_ZONE, MEDIUM_ZONE_2], sparks: [SPARK_A, SPARK_B] }, [FLAT_1, MEDIUM]);
    const r1 = s.support("notice", "graph-tab", 1);
    s.ev("ChartTabShown", undefined, { assistance: "cued", supportSeq: r1.seq });
    s.uptake(r1.seq, "taken");
    s.think(
      "think",
      2,
      v1.seq,
      "If I increase drought, then spread will increase",
      DROUGHT_UP,
      "the drier zone burned faster in run 1",
      [{ kind: "run", run: 1 }],
    );
    return s.entries();
  },
};

export const STATE_FIXTURE_NAMES = Object.keys(STATE_FIXTURES);

// Also used by the focused tests.
export const RESULTS = { FLAT_1, FLAT_2, MEDIUM, GRASS_MEDIUM, NONE, DRY_0, DRY_2, WINDY };
