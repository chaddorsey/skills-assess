import type { EvidenceEntry } from "@hazbot/contracts";
import { DROUGHTS, TERRAINS, VEGETATIONS } from "./setup";

// Turns one student's runs from the researchers' replay export into record
// entries, so facts can be derived from them exactly as from a live record.
// Used by parity.test.ts (Unit E3) and meant for Unit E9's offline replay.
//
// The export (ISLAND-intro-analysis/scripts/export_replay.py) keeps per run
// only: `t` (seconds), `zones` (two zone codes such as "Ps1"), `sparks` (a
// COUNT per zone — positions are not kept) and `wind` ([screen MPH as a
// string, compass point; "N" whenever the speed is 0]). So the entries built
// here carry made-up spark positions — the same positions for the same count
// in the same zone, which keeps "same sparks" meaning "same count per zone" —
// and no outcome worth reading (every zone burned nothing).
//
// This module never reads the file; the caller does, in place (plan KE11).

export interface ReplayRun {
  readonly t: number | null;
  readonly zones: readonly string[];
  readonly sparks: readonly number[];
  readonly wind: readonly [string, string];
}

const TERRAIN_OF: Record<string, string> = { P: TERRAINS[0], F: TERRAINS[1], M: TERRAINS[2] };
const VEGETATION_OF: Record<string, string> = { g: VEGETATIONS[0], s: VEGETATIONS[1], f: VEGETATIONS[2], e: VEGETATIONS[3] };
const DROUGHT_OF: Record<string, string> = { "0": DROUGHTS[0], "1": DROUGHTS[1], "2": DROUGHTS[2], "3": DROUGHTS[3] };
// 16 compass points, 22.5° apart, N = 0 (the researchers' wind, D1.6).
const COMPASS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];

// A letter the scheme does not know is kept as itself, so it still compares
// as different from every known label.
export function zoneLabels(code: string): { terrainType: string; vegetation: string; droughtLevel: string } {
  const [t = "", v = "", d = ""] = [code[0], code[1], code.slice(2)];
  return {
    terrainType: TERRAIN_OF[t] ?? `?${t}`,
    vegetation: VEGETATION_OF[v] ?? `?${v}`,
    droughtLevel: DROUGHT_OF[d] ?? `?${d}`,
  };
}

export function replayEntries(runs: readonly ReplayRun[], rung: string, startAt = 0): EvidenceEntry[] {
  const out: EvidenceEntry[] = [];
  let seq = 0;
  const push = (at: number, name: string, data: unknown) => {
    out.push({
      seq: ++seq,
      at,
      rung,
      kind: "student-event",
      name,
      data,
      actor: "student",
      causeSeq: null,
      assistance: "unaided",
      supportSeq: null,
    });
  };
  for (const r of runs) {
    const at = startAt + (r.t ?? 0) * 1000;
    const n = r.zones.length;
    const sparks = r.sparks.flatMap((count, zoneIdx) =>
      Array.from({ length: count }, (_, k) => ({ x: (zoneIdx + 0.3 + 0.1 * k) / n, y: 0.5, zoneIdx })),
    );
    const mph = Number(r.wind[0]);
    const point = COMPASS.indexOf(r.wind[1]);
    push(at, "SimulationStarted", {
      zonesCount: n,
      zones: r.zones.map(zoneLabels),
      sparks,
      wind: { speed: Math.round(mph * 0.2 * 1e6) / 1e6, direction: point < 0 ? -1 : point * 22.5, scaleFactor: 0.2 },
    });
    push(at, "SimulationEnded", {
      reason: "ByItself",
      outcome: {
        durationMinutes: 0,
        durationHours: 0,
        zones: r.zones.map((_, zoneIndex) => ({
          zoneIndex,
          burnPercentage: 0,
          burnedAcres: 0,
          burnRates: [],
          maxBurnRate: 0,
          timeOfMaxBurnRate: 0,
        })),
        towns: [],
      },
    });
  }
  return out;
}
