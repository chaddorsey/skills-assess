// Plan 033, unit G4: which simulations guidance can read, and what each page of them can observe. A simulation with
// no entry here is observed (the journal of native supports) and nothing more: no reading, no detection.
// Adding a simulation is adding its reading (./<sim>.ts) and a row here; no feature tests a simulation's key.
import type { Capabilities, SimAdapterReading } from "../read";
import { floodReading } from "./flood";
import { wildfireReading } from "./wildfire";

const READINGS: Record<string, { readonly adapter: SimAdapterReading; readonly capabilities: Capabilities }> = {
  "wildfire-model": { adapter: wildfireReading, capabilities: { graph: true, graphTelemetry: true, claims: true, savedRuns: true, storyboard: false } },
  "flooding-model": { adapter: floodReading, capabilities: { graph: false, graphTelemetry: false, claims: true, savedRuns: true, storyboard: true } },
};

export const readingFor = (sim: string): { readonly adapter: SimAdapterReading; readonly capabilities: Capabilities } | null => READINGS[sim] ?? null;
