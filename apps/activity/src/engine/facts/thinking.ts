import {
  THINKING_BOXES,
  type FrameBearing,
  type FrameDirection,
  type FrameOutcome,
  type FrameVariable,
  type ObservedDirection,
  type OutcomeComparison,
  type RunFacts,
  type ThinkingBox,
  type ThinkingEntry,
  type ThinkingFacts,
  type ThinkingFrame,
  type ZoneOutcomeFacts,
  type ZoneSetupFacts,
} from "@hazbot/contracts";
import { DROUGHTS, TERRAINS } from "./setup";

// The latest version of each box of the thinking box, how many runs have
// completed since, and how the last completed run bears on the box's frame
// ("If I increase VARIABLE, then OUTCOME will DIRECTION").
//
// "Bears on" means the run varied the frame's variable: between its zones, or
// from the run before it. Whether the outcome agrees is read only where both
// the variable and the outcome have an order:
//  - variable order: drought No < Mild < Medium < Severe; terrain Plains <
//    Foothills < Mountains; wind speed by value; spark position bottom < top
//    (within a run only). Vegetation and wind direction have no order.
//  - outcome measure: `spread` = maxBurnRate (the steepest hour, thousands of
//    acres per hour); `burned-area` = burnedAcres. `intensity` is not in the
//    simulation's outcome, so it is undetermined.
// For wind (map-wide) the run's measure is the largest maxBurnRate of any zone
// (spread) or the total burnedAcres (burned-area).
// Equality is exact; there is no tolerance, so "stay-the-same" is observed
// only when the two values are identical (e.g. both zones burned nothing).

type Rank = (z: ZoneSetupFacts) => number | null;

const indexIn = (list: readonly string[], v: string | null): number | null => {
  const i = v === null ? -1 : list.indexOf(v);
  return i < 0 ? null : i;
};

const ZONE_RANK: { readonly [V in FrameVariable]?: Rank } = {
  drought: (z) => indexIn(DROUGHTS, z.drought),
  terrain: (z) => indexIn(TERRAINS, z.terrain),
};

const measureOf = (o: FrameOutcome): ((z: ZoneOutcomeFacts) => number) | null =>
  o === "spread" ? (z) => z.maxBurnRate : o === "burned-area" ? (z) => z.burnedAcres : null;

function direction(signs: readonly number[]): ObservedDirection | null {
  if (signs.length === 0) return null;
  if (signs.every((s) => s > 0)) return "increase";
  if (signs.every((s) => s < 0)) return "decrease";
  if (signs.every((s) => s === 0)) return "stay-the-same";
  return "mixed";
}

function comparison(
  alsoVaried: readonly FrameVariable[],
  observed: ObservedDirection | null,
  undetermined: string | null,
  want: FrameDirection,
): OutcomeComparison {
  return { alsoVaried, observed, agrees: observed === null ? null : observed === want, undetermined };
}

const undeterminedVariable = (v: FrameVariable) => `${v} has no order to compare along`;
const INTENSITY = "intensity is not in the simulation's outcome";

// The zones of one run, compared along the frame's variable.
function withinRun(run: RunFacts, frame: ThinkingFrame): OutcomeComparison | null {
  const v = frame.variable;
  const zones = run.setup.zones;
  // Spark position varies within a run when there are two sparks, one at the
  // top and one at the bottom (as fairTest reads it); a zone variable, when
  // the zones differ on it. Wind never varies within a run.
  const varied =
    v === "spark-position"
      ? run.setup.sparks.length === 2 &&
        run.setup.sparks.some((s) => s.position === "top") &&
        run.setup.sparks.some((s) => s.position === "bottom")
      : (run.zonesDifferOn as readonly string[]).includes(v);
  if (!varied) return null;
  const alsoVaried: FrameVariable[] = v === "spark-position" ? [...run.zonesDifferOn] : run.zonesDifferOn.filter((x) => x !== v);
  const measure = measureOf(frame.outcome);
  if (measure === null) return comparison(alsoVaried, null, INTENSITY, frame.direction);
  const outcomeOf = (zoneIndex: number | null) => run.outcome.zones.find((z) => z.zoneIndex === zoneIndex);

  let points: { rank: number; value: number }[] = [];
  if (v === "spark-position") {
    if (!run.setup.oneSparkPerZone) {
      return comparison(alsoVaried, null, "the two sparks are not in different zones", frame.direction);
    }
    for (const s of run.setup.sparks) {
      const o = outcomeOf(s.zoneIndex);
      if (o && (s.position === "top" || s.position === "bottom")) points.push({ rank: s.position === "top" ? 1 : 0, value: measure(o) });
    }
  } else {
    const rank = ZONE_RANK[v];
    if (!rank) return comparison(alsoVaried, null, undeterminedVariable(v), frame.direction);
    points = zones.flatMap((z) => {
      const r = rank(z);
      const o = outcomeOf(z.zoneIndex);
      return r === null || !o ? [] : [{ rank: r, value: measure(o) }];
    });
  }
  const signs: number[] = [];
  for (const a of points) for (const b of points) if (a.rank < b.rank) signs.push(Math.sign(b.value - a.value));
  const observed = direction(signs);
  return comparison(alsoVaried, observed, observed === null ? "no zone outcome to compare" : null, frame.direction);
}

// A run against the previous completed run, along the frame's variable.
function fromPrevious(prev: RunFacts, run: RunFacts, frame: ThinkingFrame): OutcomeComparison | null {
  const v = frame.variable;
  if (!run.differsFromPreviousOn?.includes(v)) return null;
  const alsoVaried = run.differsFromPreviousOn.filter((x) => x !== v);
  const measure = measureOf(frame.outcome);
  if (measure === null) return comparison(alsoVaried, null, INTENSITY, frame.direction);

  if (v === "wind-speed") {
    const whole = (r: RunFacts) =>
      frame.outcome === "spread"
        ? Math.max(0, ...r.outcome.zones.map(measure))
        : r.outcome.zones.reduce((s, z) => s + measure(z), 0);
    const sign = Math.sign(run.setup.wind.speed - prev.setup.wind.speed) * Math.sign(whole(run) - whole(prev));
    return comparison(alsoVaried, direction([sign]), null, frame.direction);
  }
  const rank = ZONE_RANK[v];
  if (!rank) return comparison(alsoVaried, null, undeterminedVariable(v), frame.direction);
  const signs: number[] = [];
  for (const z of run.setup.zones) {
    const p = prev.setup.zones[z.zoneIndex];
    if (!p) continue;
    const ra = rank(p);
    const rb = rank(z);
    if (ra === null || rb === null || ra === rb) continue;
    const oa = prev.outcome.zones.find((o) => o.zoneIndex === z.zoneIndex);
    const ob = run.outcome.zones.find((o) => o.zoneIndex === z.zoneIndex);
    if (!oa || !ob) continue;
    signs.push(Math.sign(rb - ra) * Math.sign(measure(ob) - measure(oa)));
  }
  const observed = direction(signs);
  return comparison(alsoVaried, observed, observed === null ? "no zone changed along an order" : null, frame.direction);
}

export function bearingOf(frame: ThinkingFrame, runs: readonly RunFacts[], savedSeq: number): FrameBearing | null {
  const run = runs.at(-1);
  if (!run) return null;
  const prev = runs.at(-2);
  const within = withinRun(run, frame);
  const fromPrev = prev ? fromPrevious(prev, run, frame) : null;
  return {
    run: run.run,
    endedAfterSave: run.endedSeq > savedSeq,
    bears: within !== null || fromPrev !== null,
    within,
    fromPrevious: fromPrev,
  };
}

export function thinkingFacts(
  entries: readonly ThinkingEntry[],
  runs: readonly RunFacts[],
): { readonly [B in ThinkingBox]: ThinkingFacts | null } {
  const latest = (box: ThinkingBox): ThinkingFacts | null => {
    const e = entries.filter((t) => t.box === box).at(-1);
    if (!e) return null;
    return {
      seq: e.seq,
      version: e.version,
      text: e.text,
      because: e.because,
      frame: e.frame,
      evidence: e.evidence,
      ideaSource: e.ideaSource,
      assistance: e.assistance,
      completedRunsSince: runs.filter((r) => r.endedSeq > e.seq).length,
      bearing: e.frame === null ? null : bearingOf(e.frame, runs, e.seq),
    };
  };
  const out = {} as { [B in ThinkingBox]: ThinkingFacts | null };
  for (const b of THINKING_BOXES) out[b] = latest(b);
  return out;
}
