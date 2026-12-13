// Plan 030, unit WR2 (docs/completion/030-WR2.md; the owner's round-8 answer WR-W-adapt-write = fund: "build a two-run
// wind reader"): a TWO-RUN reader for wildfire's adapt page a2p4 (wind), whose runs settle nothing one at a time (its
// zones are two identical Plains zones). Readers only: nothing on a student's page reads this module (no card, adapt
// point, intro port or profile names it); it is listed in docs/pedagogy/store/authored/reader-status.json and tested.
//
// THE STATEMENT. ST-W-006 ("A stronger wind makes a fire burn more acres in the same amount of time.", true in the model,
// G1) is the one approved statement whose G3 reveal (docs/pedagogy/store/authored/reveal-wildfire.json) compares RUNS at
// two wind speeds and nothing else: comparison "runs", minimumRuns 2, vary wind-speed [[0], [20]] (no anyTwo), hold
// drought, vegetation, terrain, wind direction, spark position and the tools the same, read "acres burned (the height of
// each zone's line) at the same number of hours after the spark" on the graph. The other reveals with a wind change need
// more: ST-W-010 and ST-W-027 four runs (wind AND drought), ST-W-024 eight, ST-W-037 and ST-W-050 a fire line (a4/a5).
// No misconception is read through ST-W-006 (no entry has seeCounterpart ST-W-006), so the reader settles ST-W-006 alone.
//
// Plan 030 WP (the owner's round-9 answer WR2-wind-speeds = any-two, label "any two: any two different speeds, the
// faster one should burn more"; docs/pedagogy/review/answers-2026-12-12-intro-round-9/responses.json, rows as seen in
// docs/pedagogy/review/intro-round-9-2026-12-11/extra-sections.json): ANY TWO DIFFERENT SPEEDS. Was (WR2): one run at
// 0 mph and one at 20 mph only (G3's two values); any other pair was no result. reveal-wildfire.json is unchanged (its
// 0 and 20 are one pair the reader takes).
//
// THE RULE (two runs, each read as ./claims.ts reads one: wildfireRunView, its last outcome at or before its bound):
//  - both runs fair (no setup change, no tool during either) and read (a pause, the natural end or a cut: the read is
//    "at the same number of hours", which a pause gives too; the owner's round-8 WR-W-pause = as-built);
//  - both on the same page;
//  - two DIFFERENT wind speeds, each known (the screen's miles per hour); the faster run is the higher speed. The same
//    speed twice, or a speed not logged, is no result;
//  - the same zones (terrain, vegetation, drought, zone by zone), and the sparks alike: in every zone the same number of
//    sparks standing the same way on the land (engine/facts/setup.ts sparkPosition's class: top, bottom, neither; on
//    Plains every spark is "neither"), as ./claims.ts reads "the spark position held the same";
//  - the wind DIRECTION the same when both runs have wind (the reveal holds it); when one run is calm its direction is
//    not compared (a direction with no wind moves no fire, the reason engine/facts/setup.ts sameWindDirection ignores
//    the direction of two calm runs). WP: was "not compared" (one of the two runs was always calm under WR2's rule);
//  - THE READ: for every zone with a spark, the acres its line reached by hour h (the sum of its first h hourly rates,
//    thousands of acres), h = the last hour BOTH runs report for that zone. The faster run above in every such zone:
//    "windier-more"; below in every such zone: "windier-less"; anything else (a tie, zones disagreeing) no result.
// THE VERDICT, as ./claims.ts: "windier-more" SUPPORTS ST-W-006; "windier-less" DISCOUNTS it (the other way).
import type { EvidenceEntry, RunSetupFacts, ZoneOutcomeFacts } from "@hazbot/contracts";
import { createRunTracker } from "../../../evidence/runs";
import { sameZones } from "../../../engine/facts/setup";
import { wildfireRunView, type WildfireRunView, type WildfireVerdict } from "./claims";

// G3's two values (reveal-wildfire.json ST-W-006): one pair of speeds the reader takes, no longer the only one (WP).
export const WIND_LOW_MPH = 0;
export const WIND_HIGH_MPH = 20;
export const WILDFIRE_WIND_READER_IDS: readonly string[] = ["ST-W-006"];

export interface WildfireWindResult {
  readonly result: "windier-more" | "windier-less" | null;
  readonly detail: readonly string[];
}

export interface WildfireWindReading {
  readonly claim: "ST-W-006";
  readonly page: string;
  // The two runs, the slower one first (WP; was calmSeq / windySeq, 0 and 20 mph), and their speeds.
  readonly slowerSeq: number;
  readonly fasterSeq: number;
  readonly mph: readonly [number, number];
  readonly verdict: WildfireVerdict;
  readonly result: "windier-more" | "windier-less";
  readonly detail: readonly string[];
}

const none = (...detail: string[]): WildfireWindResult => ({ result: null, detail });
const fmt = (n: number): string => String(Math.round(n * 10000) / 10000);
const acresBy = (z: ZoneOutcomeFacts, h: number): number => z.burnRates.slice(0, h).reduce((s, r) => s + r, 0);
const sparkClasses = (s: RunSetupFacts): string =>
  JSON.stringify(s.zones.map((z) => s.sparks.filter((p) => p.zoneIndex === z.zoneIndex).map((p) => p.position).sort()));

// Two run views, compared. Pure.
export function windComparison(a: WildfireRunView, b: WildfireRunView): WildfireWindResult {
  for (const [v, n] of [[a, "first"], [b, "second"]] as const) {
    if (v.read === null) return none(`the ${n} run has no outcome up to its read`);
    if (v.unfair.length) return none(`the ${n} run: ${v.unfair.join("; ")}`);
  }
  if (a.page !== b.page) return none(`the runs are on two pages (${a.page}, ${b.page})`);
  const ma = a.setup.wind.mph;
  const mb = b.setup.wind.mph;
  if (ma === null || mb === null) return none(`a run's wind speed is not known (${ma ?? "unknown"} and ${mb ?? "unknown"} mph)`);
  if (ma === mb) return none(`both runs have the same wind speed (${ma} mph)`);
  const slower = ma < mb ? a : b;
  const faster = slower === a ? b : a;
  const slow = Math.min(ma, mb);
  const fast = Math.max(ma, mb);
  if (slow > 0 && a.setup.wind.direction !== b.setup.wind.direction) return none(`both runs have wind, from two directions (${a.setup.wind.direction} and ${b.setup.wind.direction})`);
  if (!sameZones(a.setup, b.setup)) return none("the zones differ between the runs");
  if (sparkClasses(a.setup) !== sparkClasses(b.setup)) return none(`the sparks stand differently (${sparkClasses(a.setup)} against ${sparkClasses(b.setup)})`);
  const lit = slower.setup.zones.filter((z) => slower.setup.sparks.some((p) => p.zoneIndex === z.zoneIndex));
  if (!lit.length) return none("no zone has a spark");
  const signs: number[] = [];
  const detail: string[] = [];
  for (const z of lit) {
    const zs = slower.read!.outcome.zones.find((x) => x.zoneIndex === z.zoneIndex);
    const zf = faster.read!.outcome.zones.find((x) => x.zoneIndex === z.zoneIndex);
    if (!zs || !zf) return none("a zone's outcome is missing");
    const h = Math.min(zs.burnRates.length, zf.burnRates.length);
    if (h === 0) return none(`zone ${z.zoneIndex + 1} has no hour in one of the runs`);
    const c = acresBy(zs, h);
    const w = acresBy(zf, h);
    signs.push(Math.sign(w - c));
    detail.push(`zone ${z.zoneIndex + 1} by hour ${h}: ${fmt(w)} thousand acres at ${fast} mph against ${fmt(c)} at ${slow} mph`);
  }
  detail.push(`slower run (${slow} mph) seq ${slower.startedSeq} read at the ${slower.read!.how}; faster run (${fast} mph) seq ${faster.startedSeq} read at the ${faster.read!.how}`);
  if (signs.every((x) => x > 0)) return { result: "windier-more", detail };
  if (signs.every((x) => x < 0)) return { result: "windier-less", detail };
  return { result: null, detail: [...detail, "a tie, or the zones disagree: no result"] };
}

// The reading of two runs (by their startedSeq), each read at its last outcome at or before its bound (null: its close).
export function wildfireWindReading(entries: readonly EvidenceEntry[], seqA: number, seqB: number, boundA: number | null = null, boundB: number | null = null): WildfireWindReading | null {
  const a = wildfireRunView(entries, seqA, boundA);
  const b = wildfireRunView(entries, seqB, boundB);
  if (!a || !b) return null;
  const r = windComparison(a, b);
  if (r.result === null) return null;
  const aSlower = (a.setup.wind.mph ?? 0) < (b.setup.wind.mph ?? 0);
  const mph: [number, number] = aSlower ? [a.setup.wind.mph!, b.setup.wind.mph!] : [b.setup.wind.mph!, a.setup.wind.mph!];
  return { claim: "ST-W-006", page: a.page, slowerSeq: aSlower ? seqA : seqB, fasterSeq: aSlower ? seqB : seqA, mph, verdict: r.result === "windier-more" ? "supports" : "discounts", result: r.result, detail: r.detail };
}

const startsOf = (entries: readonly EvidenceEntry[]): number[] => {
  const out: number[] = [];
  const tracker = createRunTracker();
  for (const e of entries) if (e.kind === "student-event" && tracker.observe(e.name, e.data, e.seq).kind === "started") out.push(e.seq);
  return out;
};

// Every pair of runs of the record that the reader settles (each run read at its close), earlier run first.
export function deriveWildfireWindReadings(entries: readonly EvidenceEntry[]): WildfireWindReading[] {
  const s = startsOf(entries);
  const out: WildfireWindReading[] = [];
  for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) {
    const r = wildfireWindReading(entries, s[i]!, s[j]!);
    if (r) out.push(r);
  }
  return out;
}

// The intro port's shape (a saved run of `page`, read to `pausedSeq`, paired with every EARLIER run of the record): the
// ids it shows, i.e. ["ST-W-006"] when some pair supports it. Not wired anywhere (the adapt point on a2p4 is the later
// cards unit's).
export function wildfireWindReader(entries: readonly EvidenceEntry[], page: string, startedSeq: number, pausedSeq: number | null): string[] {
  const earlier = startsOf(entries).filter((s) => s < startedSeq);
  for (const e of earlier) {
    const r = wildfireWindReading(entries, e, startedSeq, null, pausedSeq);
    if (r && r.page === page && r.verdict === "supports") return ["ST-W-006"];
  }
  return [];
}
