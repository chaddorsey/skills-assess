// Flood's run data (plan 004, K5, unit S5). The slot S3 made; the adapter
// picks it up as `runData` with no change to adapter.ts
// (`FloodParts["runData"]` is the type of this export).
//
// Setup is `SimulationStarted`'s payload; outcome is the `outcome` of the
// `SimulationEnded{reason: "ByItself"}` that completed the run (FLOOD §3).
//
// What the record holds is what those two payloads carry, and no more:
//  - `floodAreaAcresAtEnd` is the flooded area AT THE END of the run (day
//    `simulationLength`). Measured: it is 0 on every natural end captured,
//    because the water has drained by day 14, even on runs that flooded
//    1,376–1,822 acres around day 4 (docs/completion/S3.md, measurement 6).
//    The log carries no peak, and flood logs nothing between Start and End
//    but the student's own actions (FLOOD §3), so no peak is recorded here;
//    the inspector line says so.
//  - Gauge readings are river depths in metres (on screen flood shows feet),
//    at the run's start (baseline) and at its end.
//  - Cross sections are not copied into the record: the run's `endedSeq`
//    points at the evidence entry, which keeps the whole payload.
// A value missing from a payload is `null`, never a made-up 0.
//
// Nothing here realises an action (`actions/import-graph.test.ts`).

import type { SimRunCore, SimRunData, SimRunLine } from "@hazbot/contracts";

export interface FloodLevee {
  readonly segmentIndex: number | null;
  readonly x: number | null;
  readonly y: number | null;
  readonly leveeHeight: number | null;
}

// `SimulationStarted.data`, field for field (FLOOD §3). `stormDuration` and
// `simulationLength` are in days.
export interface FloodSetup {
  readonly rainIntensity: string | null;
  readonly stormDuration: number | null;
  readonly startingWaterLevel: string | null;
  readonly simulationLength: number | null;
  readonly presetName: string | null;
  readonly activeTimePeriod: string | null;
  readonly levees: readonly FloodLevee[];
}

export interface FloodGaugeReading {
  readonly gaugeIndex: number | null;
  readonly riverDepth: number | null;
}

export interface FloodLeveeWaterLevel {
  readonly segmentIndex: number | null;
  readonly x: number | null;
  readonly y: number | null;
  readonly baselineWaterDepth: number | null;
  readonly finalWaterDepth: number | null;
}

// From `SimulationEnded.data.outcome`.
export interface FloodOutcome {
  readonly timeInDays: number | null;
  readonly timeInHours: number | null;
  readonly floodAreaAcresAtEnd: number | null;
  readonly baselineGaugeReadings: readonly FloodGaugeReading[];
  readonly finalGaugeReadings: readonly FloodGaugeReading[];
  readonly leveeWaterLevels: readonly FloodLeveeWaterLevel[];
}

export interface FloodRunRecord extends SimRunCore {
  readonly setup: FloodSetup;
  readonly outcome: FloodOutcome;
}

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === "string" ? v : null);
const obj = (v: unknown): Record<string, unknown> =>
  typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {};
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

function readSetup(startData: unknown): FloodSetup {
  const d = obj(startData);
  return {
    rainIntensity: str(d.rainIntensity),
    stormDuration: num(d.stormDuration),
    startingWaterLevel: str(d.startingWaterLevel),
    simulationLength: num(d.simulationLength),
    presetName: str(d.presetName),
    activeTimePeriod: str(d.activeTimePeriod),
    levees: arr(d.levees).map((l) => {
      const o = obj(l);
      return { segmentIndex: num(o.segmentIndex), x: num(o.x), y: num(o.y), leveeHeight: num(o.leveeHeight) };
    }),
  };
}

const gauges = (v: unknown): FloodGaugeReading[] =>
  arr(v).map((g) => ({ gaugeIndex: num(obj(g).gaugeIndex), riverDepth: num(obj(g).riverDepth) }));

function readOutcome(endData: unknown): FloodOutcome {
  const o = obj(obj(endData).outcome);
  return {
    timeInDays: num(o.timeInDays),
    timeInHours: num(o.timeInHours),
    floodAreaAcresAtEnd: num(o.floodAreaAcres),
    baselineGaugeReadings: gauges(o.baselineGaugeReadings),
    finalGaugeReadings: gauges(o.finalGaugeReadings),
    leveeWaterLevels: arr(o.leveeWaterLevels).map((l) => {
      const x = obj(l);
      return {
        segmentIndex: num(x.segmentIndex),
        x: num(x.x),
        y: num(x.y),
        baselineWaterDepth: num(x.baselineWaterDepth),
        finalWaterDepth: num(x.finalWaterDepth),
      };
    }),
  };
}

// Fixed, deterministic format: 2-space indent, trailing newline, key order
// stated explicitly here so it cannot drift with construction order.
export function floodRunsToJson(runs: readonly FloodRunRecord[]): string {
  const ordered = runs.map((r) => ({
    run: r.run,
    rung: r.rung,
    startedSeq: r.startedSeq,
    endedSeq: r.endedSeq,
    setup: {
      rainIntensity: r.setup.rainIntensity,
      stormDuration: r.setup.stormDuration,
      startingWaterLevel: r.setup.startingWaterLevel,
      simulationLength: r.setup.simulationLength,
      presetName: r.setup.presetName,
      activeTimePeriod: r.setup.activeTimePeriod,
      levees: r.setup.levees.map((l) => ({ segmentIndex: l.segmentIndex, x: l.x, y: l.y, leveeHeight: l.leveeHeight })),
    },
    outcome: {
      timeInDays: r.outcome.timeInDays,
      timeInHours: r.outcome.timeInHours,
      floodAreaAcresAtEnd: r.outcome.floodAreaAcresAtEnd,
      baselineGaugeReadings: r.outcome.baselineGaugeReadings.map((g) => ({ gaugeIndex: g.gaugeIndex, riverDepth: g.riverDepth })),
      finalGaugeReadings: r.outcome.finalGaugeReadings.map((g) => ({ gaugeIndex: g.gaugeIndex, riverDepth: g.riverDepth })),
      leveeWaterLevels: r.outcome.leveeWaterLevels.map((l) => ({
        segmentIndex: l.segmentIndex,
        x: l.x,
        y: l.y,
        baselineWaterDepth: l.baselineWaterDepth,
        finalWaterDepth: l.finalWaterDepth,
      })),
    },
    supports: r.supports.map((s) => ({ seq: s.seq, source: s.source, type: s.type })),
  }));
  return JSON.stringify(ordered, null, 2) + "\n";
}

const text = (v: unknown): string => (v === null || v === undefined ? "?" : String(v));
const metres = (v: number | null): string => (v === null ? "?" : `${v.toFixed(2)} m`);
const acres = (v: number | null): string => (v === null ? "?" : `${Math.round(v).toLocaleString("en-US")} ac`);

// One run as the inspector's generic Runs view shows it (K9).
function format(r: FloodRunRecord): readonly SimRunLine[] {
  const s = r.setup;
  const o = r.outcome;
  const days = (v: number | null) => (v === null ? "?" : `${v} day${v === 1 ? "" : "s"}`);
  const finalOf = (i: number | null) => o.finalGaugeReadings.find((g) => g.gaugeIndex === i)?.riverDepth ?? null;
  return [
    { label: "rain", value: text(s.rainIntensity) },
    { label: "storm", value: days(s.stormDuration) },
    { label: "starting water level", value: text(s.startingWaterLevel) },
    { label: "time period", value: text(s.activeTimePeriod) },
    { label: "levees at start", value: String(s.levees.length) },
    { label: "ended", value: `day ${text(o.timeInDays)} of ${text(s.simulationLength)}` },
    { label: "flooded area at end", value: `${acres(o.floodAreaAcresAtEnd)} (the log carries no peak)` },
    ...o.baselineGaugeReadings.map((g) => ({
      label: `gauge ${g.gaugeIndex === null ? "?" : g.gaugeIndex + 1} river depth`,
      value: `${metres(g.riverDepth)} at start, ${metres(finalOf(g.gaugeIndex))} at end`,
    })),
    ...(o.leveeWaterLevels.length > 0 ? [{ label: "levees at end", value: String(o.leveeWaterLevels.length) }] : []),
  ];
}

export const floodRunData: SimRunData<FloodSetup, FloodOutcome, FloodRunRecord> = {
  readSetup,
  readOutcome,
  record: (core, setup, outcome) => ({
    run: core.run,
    rung: core.rung,
    startedSeq: core.startedSeq,
    endedSeq: core.endedSeq,
    setup,
    outcome,
    supports: core.supports,
  }),
  serialise: floodRunsToJson,
  format,
};
