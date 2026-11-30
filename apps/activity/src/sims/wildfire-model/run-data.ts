// Wildfire's run data (plan 004, K5, unit S4): how a completed run's setup and
// outcome are read from its `SimulationStarted` and `SimulationEnded` payloads,
// how its record is built on the generic core, how a list of runs is
// serialised, and how one run is shown as lines in the inspector.
//
// The serialiser keeps the key order and the top-level `durationMinutes` and
// `burned` of the format before S4, so
// `fixtures/wildfire-model/evidence-two-runs.runs.json` keeps its bytes
// (`run-data.test.ts`, `evidence/runs.test.ts`).
//
// Nothing here realises an action (`actions/import-graph.test.ts`).

import type { EvidenceEntry, RunRecord, SimRunData, SimRunLine } from "@hazbot/contracts";
import { deriveRunsWith } from "../../evidence/runs";
import { wildfireRunLifecycle } from "./run-lifecycle";

export type WildfireSetup = RunRecord["setup"];
export interface WildfireOutcome {
  readonly durationMinutes: number;
  readonly burned: RunRecord["burned"];
}

const num = (v: unknown): number => (typeof v === "number" ? v : 0);
const obj = (v: unknown): Record<string, unknown> =>
  typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {};
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

function readSetup(startData: unknown): WildfireSetup {
  const sd = obj(startData);
  const wind = obj(sd.wind);
  return {
    zones: arr(sd.zones).map((z) => {
      const zo = obj(z);
      return {
        vegetation: zo.vegetation ?? null,
        terrainType: zo.terrainType ?? null,
        droughtLevel: zo.droughtLevel ?? null,
      };
    }),
    wind: {
      speed: num(wind.speed ?? sd.windSpeed),
      direction: num(wind.direction ?? sd.windDirection),
    },
    sparks: arr(sd.sparks).map((s) => ({ x: num(obj(s).x), y: num(obj(s).y) })),
  };
}

function readOutcome(endData: unknown): WildfireOutcome {
  const outcome = obj(obj(endData).outcome);
  return {
    durationMinutes: num(outcome.durationMinutes),
    burned: arr(outcome.zones).map((z) => {
      const zo = obj(z);
      return {
        zoneIndex: num(zo.zoneIndex),
        burnPercentage: num(zo.burnPercentage),
        burnedAcres: num(zo.burnedAcres),
      };
    }),
  };
}

// Fixed, deterministic format: 2-space indent, trailing newline, key order
// stated explicitly here so it cannot drift with construction order.
export function runsToJson(runs: readonly RunRecord[]): string {
  const ordered = runs.map((r) => ({
    run: r.run,
    rung: r.rung,
    startedSeq: r.startedSeq,
    endedSeq: r.endedSeq,
    setup: {
      zones: r.setup.zones.map((z) => ({
        vegetation: z.vegetation,
        terrainType: z.terrainType,
        droughtLevel: z.droughtLevel,
      })),
      wind: { speed: r.setup.wind.speed, direction: r.setup.wind.direction },
      sparks: r.setup.sparks.map((s) => ({ x: s.x, y: s.y })),
    },
    durationMinutes: r.durationMinutes,
    burned: r.burned.map((b) => ({
      zoneIndex: b.zoneIndex,
      burnPercentage: b.burnPercentage,
      burnedAcres: b.burnedAcres,
    })),
    supports: r.supports.map((s) => ({ seq: s.seq, source: s.source, type: s.type })),
  }));
  return JSON.stringify(ordered, null, 2) + "\n";
}

const text = (v: unknown): string => (v === null || v === undefined ? "?" : String(v));

// One run as the inspector's generic Runs view shows it. (Wildfire's inspector
// shows the engine's facts instead while the adapter has an engine, K9; this
// is what any view without the engine would show.)
function format(r: RunRecord): readonly SimRunLine[] {
  return [
    ...r.setup.zones.map((z, i) => ({
      label: `zone ${i + 1}`,
      value: `${text(z.terrainType)} · ${text(z.vegetation)} · ${text(z.droughtLevel)}`,
    })),
    { label: "wind", value: `speed ${r.setup.wind.speed}, direction ${r.setup.wind.direction}` },
    { label: "sparks", value: String(r.setup.sparks.length) },
    { label: "duration", value: `${r.durationMinutes} min (model time)` },
    ...r.burned.map((b) => ({
      label: `burned, zone ${b.zoneIndex + 1}`,
      value: `${Math.round(b.burnedAcres).toLocaleString("en-US")} ac (${b.burnPercentage}%)`,
    })),
  ];
}

export const wildfireRunData: SimRunData<WildfireSetup, WildfireOutcome, RunRecord> = {
  readSetup,
  readOutcome,
  record: (core, setup, outcome) => ({
    run: core.run,
    rung: core.rung,
    startedSeq: core.startedSeq,
    endedSeq: core.endedSeq,
    setup,
    durationMinutes: outcome.durationMinutes,
    burned: outcome.burned,
    supports: core.supports,
  }),
  serialise: runsToJson,
  format,
};

// Pure: one wildfire record per COMPLETED run, in order of completion.
export function deriveRuns(entries: readonly EvidenceEntry[]): RunRecord[] {
  return deriveRunsWith(entries, wildfireRunLifecycle, wildfireRunData);
}
