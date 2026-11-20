import {
  FRAME_VARIABLES,
  ZONE_VARIABLES,
  type FairTestFacts,
  type FrameVariable,
  type RunSetupFacts,
  type ZoneVariable,
} from "@hazbot/contracts";
import type { PageStart } from "./pages";
import { sameSparks, sameWindDirection, zoneValue } from "./setup";

// Within a run: the zone variables on which the zones are not all equal.
// With two zones this is exactly rules.py `_diff`; with three it is the
// variables that are not uniform across the zones (a pair of identical zones
// beside a third is a replicate, not a confound). See E3.md "three zones".
export function zonesDifferOn(setup: RunSetupFacts): ZoneVariable[] {
  return ZONE_VARIABLES.filter((v) => new Set(setup.zones.map((z) => zoneValue(z, v))).size > 1);
}

const isZoneVariable = (v: FrameVariable | null): v is ZoneVariable =>
  v !== null && (ZONE_VARIABLES as readonly string[]).includes(v);

// Is the run a fair test of the page's target variable?
//  - a zone variable (rung 1, drought): the zones differ on it and on nothing
//    else, one spark in each zone — the researchers' upper-case `O`.
//  - spark position (rung 3): Concord's top category 25/6 — one spark per
//    zone, one spark at the top and one at the bottom by TPI, and the zones
//    alike (Concord checks vegetation and drought, terrain being locked; this
//    checks all three).
//  - wind (not a target of either page): wind is one value for the whole map,
//    so no single run can be a fair test of it.
export function fairTest(setup: RunSetupFacts, target: FrameVariable | null): FairTestFacts {
  const differ = zonesDifferOn(setup);
  if (target === null) {
    return { target, targetVaried: null, alsoVaried: differ, fair: null, undetermined: "the page names no target variable" };
  }
  if (isZoneVariable(target)) {
    const targetVaried = differ.includes(target);
    const alsoVaried = differ.filter((v) => v !== target);
    return {
      target,
      targetVaried,
      alsoVaried,
      fair: targetVaried && alsoVaried.length === 0 && setup.oneSparkPerZone,
      undetermined: null,
    };
  }
  if (target === "spark-position") {
    const positions = setup.sparks.map((s) => s.position);
    if (setup.sparks.length !== 2) {
      return { target, targetVaried: false, alsoVaried: differ, fair: false, undetermined: null };
    }
    if (positions.includes("unknown")) {
      return {
        target,
        targetVaried: null,
        alsoVaried: differ,
        fair: null,
        undetermined: "a spark has no usable tpi, or the payload has no heightmapMaxElevation",
      };
    }
    const targetVaried = positions.includes("top") && positions.includes("bottom");
    return {
      target,
      targetVaried,
      alsoVaried: differ,
      fair: targetVaried && differ.length === 0 && setup.oneSparkPerZone,
      undetermined: null,
    };
  }
  return {
    target,
    targetVaried: null,
    alsoVaried: differ,
    fair: null,
    undetermined: "wind is one value for the whole map; it is compared across runs, not between zones",
  };
}

// Between runs: which variables changed from the previous run's setup, in
// FRAME_VARIABLES order.
export function differsBetween(prev: RunSetupFacts, cur: RunSetupFacts): FrameVariable[] {
  const changed = new Set<FrameVariable>();
  const n = Math.max(prev.zones.length, cur.zones.length);
  for (const v of ZONE_VARIABLES) {
    for (let i = 0; i < n; i++) {
      const a = prev.zones[i];
      const b = cur.zones[i];
      if (!a || !b || zoneValue(a, v) !== zoneValue(b, v)) changed.add(v);
    }
  }
  if (prev.wind.speed !== cur.wind.speed) changed.add("wind-speed");
  if (!sameWindDirection(prev.wind, cur.wind)) changed.add("wind-direction");
  if (!sameSparks(prev, cur)) changed.add("spark-position");
  return FRAME_VARIABLES.filter((v) => changed.has(v));
}

// Zones and wind exactly as the page starts (sparks are not compared: the
// two pages start with none). Wind compared as in sameWind.
export function atStart(setup: RunSetupFacts, start: PageStart | null): boolean | null {
  if (start === null) return null;
  if (setup.zones.length !== start.zones.length) return false;
  const zonesOk = setup.zones.every((z, i) => {
    const s = start.zones[i]!;
    return z.terrain === s.terrain && z.vegetation === s.vegetation && z.drought === s.drought;
  });
  const w = setup.wind;
  const windOk = w.speed === start.wind.speed && (w.speed === 0 || w.direction === start.wind.direction);
  return zonesOk && windOk;
}
