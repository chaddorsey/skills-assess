import type { RunSetupFacts, SparkFacts, SparkPosition, WindFacts, ZoneSetupFacts, ZoneVariable } from "@hazbot/contracts";

// One run's setup, read from its SimulationStarted payload (the configuration
// the student pressed Start on; upstream/wildfire-model/LOGGED-EVENTS.md).

export const obj = (v: unknown): Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
export const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
export const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === "string" ? v : null);

// Logged labels, in enumeration order (docs/research/pedagogy/12-presets.md
// §4.1–4.3), with the researchers' letter for each
// (2-island-derivations.md §3 D1.4).
export const TERRAINS = ["Plains", "Foothills", "Mountains"] as const;
export const VEGETATIONS = ["Grass", "Shrub", "Forest", "Forest With Suppression"] as const;
export const DROUGHTS = ["No Drought", "Mild Drought", "Medium Drought", "Severe Drought"] as const;
const TERRAIN_LETTER: Record<string, string> = { Plains: "P", Foothills: "F", Mountains: "M" };
const VEGETATION_LETTER: Record<string, string> = {
  Grass: "g",
  Shrub: "s",
  Forest: "f",
  "Forest With Suppression": "e",
};
const DROUGHT_DIGIT: Record<string, string> = {
  "No Drought": "0",
  "Mild Drought": "1",
  "Medium Drought": "2",
  "Severe Drought": "3",
};

export const ENUMERATIONS: { readonly [V in ZoneVariable]: readonly string[] } = {
  terrain: TERRAINS,
  vegetation: VEGETATIONS,
  drought: DROUGHTS,
};

export function zoneCode(terrain: string | null, vegetation: string | null, drought: string | null): string {
  const at = (table: Record<string, string>, label: string | null) =>
    (label !== null && Object.hasOwn(table, label) && table[label]) || "?";
  return at(TERRAIN_LETTER, terrain) + at(VEGETATION_LETTER, vegetation) + at(DROUGHT_DIGIT, drought);
}

export const zoneValue = (z: ZoneSetupFacts, v: ZoneVariable): string | null => z[v];

// Concord's default when a reading omits tpiMarginFraction (sim-props.ts).
const DEFAULT_TPI_MARGIN_FRACTION = 0.02;

// Concord's classifyTpi (upstream src/hazbot/wildfire/sim-props.ts), with one
// difference: where Concord fails closed to "neither", this says "unknown",
// so that "could not tell" is not read as "on the flat".
export function sparkPosition(tpi: unknown, heightmapMaxElevation: unknown, tpiMarginFraction: unknown): SparkPosition {
  const max = num(heightmapMaxElevation);
  const given = num(tpiMarginFraction);
  const fraction = given ?? DEFAULT_TPI_MARGIN_FRACTION;
  if (max === null || !(fraction > 0)) return "unknown";
  const vals = arr(tpi).filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  if (vals.length === 0) return "unknown";
  const margin = fraction * max;
  // Concord's own decision rule averages the bands; the mean is used here only
  // to classify and is not kept.
  const mean = vals.reduce((s, v) => s + v, 0) / vals.length;
  if (mean >= margin) return "top";
  if (mean <= -margin) return "bottom";
  return "neither";
}

export function readSetup(data: unknown): RunSetupFacts {
  const d = obj(data);
  const zones0 = arr(d.zones).map(obj);
  const nZones = zones0.length;
  const sparks: SparkFacts[] = arr(d.sparks).map((s0) => {
    const s = obj(s0);
    const x = num(s.x) ?? 0;
    const y = num(s.y) ?? 0;
    const given = num(s.zoneIdx);
    // The researchers assign a zone by x in equal-width strips (D1.5).
    const byX = nZones > 0 ? Math.min(nZones - 1, Math.max(0, Math.floor(x * nZones))) : null;
    return {
      x,
      y,
      zoneIndex: given ?? byX,
      position: sparkPosition(s.tpi, d.heightmapMaxElevation, d.tpiMarginFraction),
    };
  });
  const zones: ZoneSetupFacts[] = zones0.map((z, zoneIndex) => {
    const terrain = str(z.terrainType);
    const vegetation = str(z.vegetation);
    const drought = str(z.droughtLevel);
    return {
      zoneIndex,
      terrain,
      vegetation,
      drought,
      code: zoneCode(terrain, vegetation, drought),
      sparks: sparks.filter((s) => s.zoneIndex === zoneIndex).length,
    };
  });
  const w = obj(d.wind);
  const speed = num(w.speed) ?? num(d.windSpeed) ?? 0;
  const direction = num(w.direction) ?? num(d.windDirection) ?? 0;
  const scale = num(w.scaleFactor) ?? num(d.windScaleFactor);
  const wind: WindFacts = { speed, direction, mph: scale !== null && scale > 0 ? Math.round(speed / scale) : null };
  return {
    zones,
    codes: zones.map((z) => z.code),
    wind,
    sparks,
    oneSparkPerZone: nZones >= 2 && sparks.length === nZones && zones.every((z) => z.sparks === 1),
  };
}

// ---- Comparisons ----

// Wind is the same when the speed is the same and, unless both are calm, so
// is the direction (a direction with no wind moves no fire; Concord ignores it
// too, factor-variables.ts:26-30).
export const sameWindDirection = (a: WindFacts, b: WindFacts): boolean =>
  (a.speed === 0 && b.speed === 0) || a.direction === b.direction;
export const sameWind = (a: WindFacts, b: WindFacts): boolean => a.speed === b.speed && sameWindDirection(a, b);

const sameZoneLabels = (a: RunSetupFacts, b: RunSetupFacts): boolean =>
  a.zones.length === b.zones.length &&
  a.zones.every((z, i) => {
    const o = b.zones[i]!;
    return z.terrain === o.terrain && z.vegetation === o.vegetation && z.drought === o.drought;
  });

// The researchers keep sparks as one list per zone, in placement order, and
// compare them exactly (rules.py `_sparks`).
const sparksByZone = (s: RunSetupFacts): string =>
  JSON.stringify(
    s.zones.map((z) => s.sparks.filter((p) => p.zoneIndex === z.zoneIndex).map((p) => [p.x, p.y])).concat([
      s.sparks.filter((p) => p.zoneIndex === null || p.zoneIndex >= s.zones.length).map((p) => [p.x, p.y]),
    ]),
  );
export const sameSparks = (a: RunSetupFacts, b: RunSetupFacts): boolean => sparksByZone(a) === sparksByZone(b);

export const sameZones = sameZoneLabels;
export const sameSetting = (a: RunSetupFacts, b: RunSetupFacts): boolean =>
  sameZoneLabels(a, b) && sameWind(a.wind, b.wind) && sameSparks(a, b);
