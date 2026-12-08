// Wildfire's card words and graph readers (plan 005, from features/saved-runs.ts)
// and the model minutes per tick (from features/replay.ts), moved here in plan
// 018, unit RR1 so wildfire's saved-runs member (sims/wildfire-model/run-record.ts)
// can call them. A member lives under sims/, which may not import features/
// (actions/import-graph.test.ts); and saved-runs.ts and replay.ts read the
// simulation registry (features/run-record.ts -> sims/index.ts), which imports
// wildfire's adapter, so a member importing them would also close an import
// cycle in which, entered at the adapter, the registry is built before the
// adapter exists. saved-runs.ts and replay.ts re-export everything here
// unchanged. Pure; this file imports only types.
import type { CardStatus, Graph } from "./run-record";

export const burnedWords = (acres: number, status: CardStatus): string => {
  const a = `${Math.round(acres).toLocaleString("en-US")} acres`;
  if (status === "stopped-early") return `Burned ${a} before it stopped`;
  if (status === "moment") return `Burned ${a} by the pause`;
  return `Burned ${a}`;
};
export const windWords = (speed: number): string => `Wind ${speed} mph`;
export const zoneWords = (i: number, parts: readonly string[]): string => `Zone ${i + 1}: ${parts.join(", ")}`;

export interface Outcome {
  readonly burnedAcres: number;
  readonly hours: number | null;
  // Per zone: the burn rates (thousands of acres per hour) as logged.
  readonly rates: readonly (readonly number[])[];
}

const obj = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const finite = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

// The outcome a `SimulationEnded` or `SimulationStopped` entry carries
// (upstream `getOutcomeData`), or null when it carries none.
export function outcomeOf(data: unknown): Outcome | null {
  const o = obj(data).outcome;
  if (typeof o !== "object" || o === null) return null;
  const zones = arr(obj(o).zones).map(obj);
  return {
    burnedAcres: zones.reduce((sum, z) => sum + (finite(z.burnedAcres) ?? 0), 0),
    hours: finite(obj(o).durationHours),
    rates: zones.map((z) => arr(z.burnRates).map((r) => finite(r) ?? 0)),
  };
}

// From the end state (`burnSamples`: per zone, [hour, thousands of acres]).
export function graphFromState(state: unknown): Graph | null {
  const samples = arr(obj(state).burnSamples);
  if (samples.length === 0) return null;
  const zones = samples.map((z) =>
    arr(z)
      .map((p) => arr(p))
      .filter((p) => finite(p[0]) !== null && finite(p[1]) !== null)
      .map((p) => [p[0] as number, p[1] as number] as const),
  );
  const endHour = Math.max(0, ...zones.flatMap((z) => z.map((p) => p[0])));
  return zones.some((z) => z.length > 0) ? { zones, endHour } : null;
}

// From a logged outcome: the rates added up hour by hour (the simulation
// samples the burn once an hour; `getOutcomeData`), from zero.
export function graphFromOutcome(o: Outcome | null): Graph | null {
  if (!o || o.rates.every((r) => r.length === 0)) return null;
  const zones = o.rates.map((rates) => {
    let total = 0;
    const pts: (readonly [number, number])[] = [[0, 0]];
    rates.forEach((r, i) => {
      total += r;
      pts.push([i + 1, Math.round(total * 10000) / 10000]);
    });
    return pts;
  });
  return { zones, endHour: Math.max(...o.rates.map((r) => r.length)) };
}

// Model minutes after each count of ticks: times[0] = 0, times[n] = the sum of the first n steps.
export function tickTimes(steps: readonly number[]): number[] {
  const out = [0];
  let t = 0;
  for (const s of steps) out.push((t += s));
  return out;
}

