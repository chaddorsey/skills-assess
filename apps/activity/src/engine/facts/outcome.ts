import type { RunOutcomeFacts, ZoneOutcomeFacts } from "@hazbot/contracts";
import { arr, num, obj } from "./setup";

// The outcome the simulation reports in SimulationEnded{reason, outcome}
// (docs/research/pedagogy/12-presets.md §5.4). Everything is copied; nothing
// is recomputed. Null when the event carries no outcome object.
export function readOutcome(data: unknown): RunOutcomeFacts | null {
  const d = obj(data);
  if (typeof d.outcome !== "object" || d.outcome === null) return null;
  const o = obj(d.outcome);
  const zones: ZoneOutcomeFacts[] = arr(o.zones).map((z0, i) => {
    const z = obj(z0);
    return {
      zoneIndex: num(z.zoneIndex) ?? i,
      burnedAcres: num(z.burnedAcres) ?? 0,
      burnPercentage: num(z.burnPercentage) ?? 0,
      burnRates: arr(z.burnRates).map((r) => num(r) ?? 0),
      maxBurnRate: num(z.maxBurnRate) ?? 0,
      timeOfMaxBurnRate: num(z.timeOfMaxBurnRate) ?? 0,
    };
  });
  const towns = arr(o.towns).map(obj);
  return {
    reason: typeof d.reason === "string" ? d.reason : "",
    durationMinutes: num(o.durationMinutes) ?? 0,
    durationHours: num(o.durationHours) ?? 0,
    zones,
    towns: towns.length,
    townsBurned: towns.filter((t) => t.burned === true).map((t) => String(t.name)),
    mostBurnedZone: strictTop(zones, (z) => z.burnedAcres),
    fastestZone: strictTop(zones, (z) => z.maxBurnRate),
  };
}

// The zone with strictly the highest value; null on a tie or under two zones.
function strictTop(zones: readonly ZoneOutcomeFacts[], f: (z: ZoneOutcomeFacts) => number): number | null {
  if (zones.length < 2) return null;
  const sorted = [...zones].sort((a, b) => f(b) - f(a));
  return f(sorted[0]!) > f(sorted[1]!) ? sorted[0]!.zoneIndex : null;
}
