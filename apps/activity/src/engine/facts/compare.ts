import {
  ACROSS_RUN_TARGETS,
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
//  - wind: wind is one value for the whole map, so no single run can be a
//    fair test of it. The wind page (a2p4) reads its runs with
//    fairTestAcrossRuns below instead (plan 020, WF1).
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

// Plan 020, unit WF1 (docs/completion/020-WF1.md): a target that one run cannot test (contracts' ACROSS_RUN_TARGETS).
// The wind page (a2p4) compares RUNS: wind 0, then 20 mph, the spark in the same place (PAGES.md a2p4).
export const comparedAcrossRuns = (target: FrameVariable | null): boolean => target !== null && ACROSS_RUN_TARGETS.includes(target);

// Plan 020, WF1: is the run, read against the previous completed run on the page, a fair test of an across-run target
// (wind speed)? Only these changes may separate the two runs:
//  - the wind speed (the target; it must change);
//  - the wind direction, when the earlier run had no wind (a direction at 0 mph means nothing; the page tells the
//    student to set both).
// Anything else that changed between the runs is a confound: a zone variable (listed in `alsoVaried`), a moved, added
// or removed spark (ST-W-009: "keep the spark in the same spot"), or the direction while both runs had wind. One spark
// per zone is NOT required (the page says "place sparks"); the sparks must only be the same in both runs.
// The first run has no earlier run: `targetVaried` and `fair` are null.
export function fairTestAcrossRuns(prev: RunSetupFacts | null, setup: RunSetupFacts, target: FrameVariable): FairTestFacts {
  if (prev === null) {
    return { target, targetVaried: null, alsoVaried: [], fair: null, undetermined: "the first run on the page has no earlier run to be compared with" };
  }
  const changed = differsBetween(prev, setup);
  const targetVaried = changed.includes(target);
  const alsoVaried = ZONE_VARIABLES.filter((v) => changed.includes(v));
  const others = changed.filter((v) => v !== target && !(v === "wind-direction" && prev.wind.speed === 0));
  return { target, targetVaried, alsoVaried, fair: targetVaried && others.length === 0, undetermined: null };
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
