// Plan 033, unit G3: how Wildfire's native events read for guidance (guidance/read.ts SimAdapterReading). The start
// event carries each zone's terrain, vegetation and drought and the wind (fixtures/wildfire-model/engine/generate.ts
// `startPayload` is the same shape the simulation logs). Pure.
import type { SimAdapterReading } from "../read";

interface Zone { readonly vegetation?: unknown; readonly terrainType?: unknown; readonly droughtLevel?: unknown }
const ZONE_FACTORS = [["terrain", "terrainType"], ["vegetation", "vegetation"], ["drought", "droughtLevel"]] as const;
const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
const scalar = (x: unknown): string | number | null => (typeof x === "string" || typeof x === "number" ? x : null);
const zonesOf = (data: unknown): Zone[] | null => (isRecord(data) && Array.isArray(data.zones) ? (data.zones as Zone[]) : null);

export const wildfireReading: SimAdapterReading = {
  sim: "wildfire-model",
  curriculum: null,
  settingsOf(data) {
    const zones = zonesOf(data);
    if (zones === null || !isRecord(data)) return null;
    const out: Record<string, string | number> = {};
    zones.forEach((z, i) => {
      for (const [factor, key] of ZONE_FACTORS) {
        const v = scalar(z[key]);
        if (v !== null) out[`zone${i + 1}.${factor}`] = v;
      }
    });
    const wind = isRecord(data.wind) ? data.wind : null;
    const speed = scalar(wind?.speed);
    const direction = scalar(wind?.direction);
    if (speed !== null) out["wind.speed"] = speed;
    if (direction !== null) out["wind.direction"] = direction;
    return out;
  },
  zoneContrast(data) {
    const zones = zonesOf(data);
    if (zones === null || zones.length < 2) return null;
    const changed: string[] = [];
    const unknown: string[] = [];
    for (const [factor, key] of ZONE_FACTORS) {
      const values = zones.map((z) => scalar(z[key]));
      if (values.some((v) => v === null)) unknown.push(factor);
      else if (new Set(values).size > 1) changed.push(factor);
    }
    return { changed, unknown };
  },
  // "zone2.drought" -> "drought"; "wind.speed" -> "wind".
  factorOf: (key) => (key.startsWith("wind.") ? "wind" : (key.split(".")[1] ?? key)),
};

// The settings a complete Wildfire start carries: a run missing any of them has an unknown setting.
export const WILDFIRE_EXPECTED_SETTINGS = ["zone1.terrain", "zone1.vegetation", "zone1.drought", "zone2.terrain", "zone2.vegetation", "zone2.drought", "wind.speed", "wind.direction"] as const;
