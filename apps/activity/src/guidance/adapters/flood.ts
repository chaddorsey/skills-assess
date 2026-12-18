// Plan 033, unit G3: how Flood's native events read for guidance (guidance/read.ts SimAdapterReading). The start event
// carries the storm and the starting water level. Flood has no zones. Pure.
import type { SimAdapterReading } from "../read";

// The flood curriculum's id (curricula/geo-flood-678/index.ts FLOOD_CURRICULUM_ID; opportunities.test.ts pins the two alike).
export const FLOOD_CURRICULUM_ID = "geo-flood-678";
const KEYS = ["rainIntensity", "stormDuration", "startingWaterLevel", "presetName"] as const;
const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);

export const floodReading: SimAdapterReading = {
  sim: "flooding-model",
  curriculum: FLOOD_CURRICULUM_ID,
  settingsOf(data) {
    if (!isRecord(data)) return null;
    const out: Record<string, string | number> = {};
    for (const k of KEYS) {
      const v = data[k];
      if (typeof v === "string" || typeof v === "number") out[k] = v;
    }
    if (Array.isArray(data.levees)) out.levees = data.levees.length;
    return Object.keys(out).length > 0 ? out : null;
  },
  zoneContrast: () => null,
  factorOf: (key) => key,
};
