// Plan 030, unit WR (docs/plans/2026-12-10-030-intro-triads-investigation.md B7 U10a, A5.3; the owner's "Do the Lab
// statements and the wildfire claim readers", 2026-12-11): wildfire's CLAIM READERS. Each says whether ONE run supports
// or discounts one approved statement, from that run's record only: the setup its `SimulationStarted` logged (zones,
// wind, sparks with their `tpi`), the outcome the simulation logged at a pause (`SimulationStopped`) or at the run's end
// (`SimulationEnded`: per zone `burnedAcres`, `burnRates`, `maxBurnRate`), and the tool and setting events between.
// Pure: entries in, plain data out; no clock, no page, no DOM. Nothing reads it on a student's page: it is listed in
// docs/pedagogy/store/authored/reader-status.json (rule IT6 of the intro-triad check) and tested; no row, nudge, card
// or profile reads it (wildfire's intro rows are not approved; its cards and "Test this" are a later unit).
//
// It is not wildfire's OD9 moment (./index.ts, one generic condition for every claim) and not the causal engine's facts
// (engine/facts), which it reads through their pure helpers (readSetup, readOutcome, zonesDifferOn) and does not change.
//
// THE RULES. Each follows the statement's G3 reveal (docs/pedagogy/store/authored/reveal-wildfire.json; a misconception
// through `seeCounterpart`). Two zones of one run are the "zones" side of `zones-or-runs`; the reveal's minimumRuns
// counts zones there. Every rule first needs a FAIR RUN:
//  - the setup did not change during the run: every Start of the run (a resume logs one) logged the same zones, wind
//    and sparks (engine/facts/setup.ts sameSetting), and no ZoneUpdated, WindUpdated, ZonesCountChanged or SparkPlaced
//    came between the run's Start and the read;
//  - no tool: no FireLineAdded, FireLineUpdated or Helitack between the Start and the read (every reveal holds the fire
//    line and the helitack the same, and "two zones of one run still pair only when the run used no tool", the owner's
//    ruling 11 of 2026-12-04, quoted in each entry's basis).
// THE READ. The run's last outcome at or before the bound (a saved moment's `pausedSeq`, else the run's close): a pause
// (`SimulationStopped` while the run is open), the natural end (`SimulationEnded` "ByItself"), or a cut (`SimulationEnded`
// with another reason). A read "when the fire burned out" (the reveal's `fire-burned-out`) needs the natural end; a read
// "at the same time after the spark" takes any of the three (in one run every spark lights at the Start, so the zones'
// lines share their hours).
// THE MEASURE of "the slope of each zone's line" (spread) is the zone's `maxBurnRate`, the steepest hour of its line
// (thousands of acres per hour; docs/research/pedagogy/12-presets.md "outcome.zones[].maxBurnRate"), the same measure
// the engine's thinking-box bearing uses for spread (engine/facts/thinking.ts measureOf). Equality is no result. This
// is a reading (row WR-W-spread-measure of docs/completion/030-WR-rows.json asks the owner); the acres each zone had
// burned by the last hour both lines report are kept in `detail` beside it, so the two can be compared on real runs.
//  - SPARK (ST-W-011's comparison): two zones, both Mountains, alike in vegetation and drought, one spark in each, one
//    spark classed "top" and one "bottom" by its tpi (engine/facts/setup.ts sparkPosition, Concord's own classifier).
//    The bottom zone's maxBurnRate above the top's: "bottom-faster"; below: "top-faster". ST-W-008's own entry also
//    holds the wind at 0 mph.
//  - DROUGHT (ST-W-001): the zones differ in drought and in nothing else, one spark in each, the sparks of one class
//    (top, bottom or neither: the reveal holds the spark position the same; on Plains every spark is "neither"). Over
//    every pair of zones at different drought levels: the drier zone's maxBurnRate above in every pair: "drier-faster";
//    below in every pair: "moister-faster"; anything else is no result.
//  - VEGETATION SPREAD (ST-W-016): the zones differ in vegetation and nothing else, one spark in each, the sparks of one
//    class, at least one Grass zone and one Forest zone; at the natural end. Its reveal reads both the line's slope and
//    the acres burned at burn-out, so both must agree: Grass above Forest in maxBurnRate AND burnedAcres for every
//    (Grass, Forest) pair: "grass-faster"; below in both: "forest-faster"; anything else is no result.
//  - VEGETATION BURNS (ST-W-018): three zones of Grass, Shrub and Forest, alike in drought and terrain (the reveal holds
//    no spark position); at the natural end; every zone burned some acres: "all-burn". A zone with nothing burned is no
//    result (the fire may not have reached it; one run cannot tell "cannot burn" from "never lit").
// THE VERDICTS. A run that comes out the model's way (G1's trueInModel) SUPPORTS the true statement and DISCOUNTS each
// false statement read through it (A5.3: "a moment that shows the counterpart discounts the misconception"). A run
// that comes out the other way DISCOUNTS the true statement and settles NO false one: the mechanism misconceptions
// (ST-W-012, 013, 014, 015, 020; G1 claim kind "mechanism") name a cause the model cannot show (the reveal's
// partCannotShow: gravity, oxygen), and the no-effect misconceptions (ST-W-003, 008) would be "supported" by any
// difference at all, which two identical zones also show (the plains fixture's twin zones: maxBurnRate 0.1252 and
// 0.1138), so a difference is not evidence of the spark's place. So no reader ever says a run supports a statement
// false in the model.
// NOT READ (docs/completion/030-WR.md gives the evidence): ST-W-039 (no model time of the move is logged; its pages are
// outside wildfire's page order; "a good move" makes it circular); ST-W-049 (four kinds of vegetation, at most three
// zones on any page); ST-W-011's second read (how far across the mountain each fire has burned at the same time: no map
// at a time is in the record).
import type { EvidenceEntry, RunOutcomeFacts, RunSetupFacts, ZoneOutcomeFacts } from "@hazbot/contracts";
import { createRunTracker } from "../../../evidence/runs";
import { zonesDifferOn } from "../../../engine/facts/compare";
import { readOutcome } from "../../../engine/facts/outcome";
import { DROUGHTS, readSetup, sameSetting } from "../../../engine/facts/setup";
import { deriveRuns } from "../run-data";

export type WildfireVerdict = "supports" | "discounts";
export type WildfireReadHow = "natural end" | "pause" | "cut";
export type WildfireComparison = "spark" | "spark-calm" | "drought" | "vegetation-spread" | "vegetation-burns";

// Events that change the setup, and the tools (named as the simulation logs them; contracts WILDFIRE_STUDENT_ACTS).
export const WILDFIRE_SETUP_EVENTS = ["ZoneUpdated", "WindUpdated", "ZonesCountChanged", "SparkPlaced"] as const;
export const WILDFIRE_TOOL_EVENTS = ["FireLineAdded", "FireLineUpdated", "Helitack"] as const;

// One run as the readers see it, read at `read`.
export interface WildfireRunView {
  readonly page: string;
  readonly startedSeq: number;
  // The run's number among the completed runs (as the card numbers them); null when it has not completed.
  readonly run: number | null;
  readonly setup: RunSetupFacts;
  // Why the run is not fair, if it is not (a setup change or a tool between the Start and the read).
  readonly unfair: readonly string[];
  readonly read: { readonly seq: number; readonly how: WildfireReadHow; readonly outcome: RunOutcomeFacts } | null;
}

export interface WildfireComparisonResult {
  // The comparison's outcome word ("bottom-faster", "drier-faster", ...), or null when the run gives none.
  readonly result: string | null;
  readonly detail: readonly string[];
}

export interface WildfireClaimRule {
  readonly claim: string;
  readonly trueInModel: boolean;
  // The statement whose G3 reveal is read (itself, or its seeCounterpart).
  readonly reveal: string;
  readonly comparison: WildfireComparison;
  // The comparison's result that comes out the model's way.
  readonly modelWay: string;
  // The other way (a true statement is then discounted; a false one is never settled).
  readonly otherWay: string | null;
}

export interface WildfireClaimReading {
  readonly claim: string;
  readonly page: string;
  readonly startedSeq: number;
  readonly run: number | null;
  readonly seq: number;
  readonly how: WildfireReadHow;
  readonly verdict: WildfireVerdict;
  readonly result: string;
  readonly detail: readonly string[];
}

const SPARK_FALSE = (claim: string, reveal = "ST-W-011", comparison: WildfireComparison = "spark"): WildfireClaimRule => ({ claim, trueInModel: false, reveal, comparison, modelWay: "bottom-faster", otherWay: null });

export const WILDFIRE_CLAIM_RULES: readonly WildfireClaimRule[] = [
  { claim: "ST-W-001", trueInModel: true, reveal: "ST-W-001", comparison: "drought", modelWay: "drier-faster", otherWay: "moister-faster" },
  SPARK_FALSE("ST-W-003"),
  SPARK_FALSE("ST-W-008", "ST-W-008", "spark-calm"),
  { claim: "ST-W-011", trueInModel: true, reveal: "ST-W-011", comparison: "spark", modelWay: "bottom-faster", otherWay: "top-faster" },
  SPARK_FALSE("ST-W-012"),
  SPARK_FALSE("ST-W-013"),
  SPARK_FALSE("ST-W-014"),
  SPARK_FALSE("ST-W-015"),
  { claim: "ST-W-016", trueInModel: true, reveal: "ST-W-016", comparison: "vegetation-spread", modelWay: "grass-faster", otherWay: "forest-faster" },
  { claim: "ST-W-018", trueInModel: false, reveal: "ST-W-018", comparison: "vegetation-burns", modelWay: "all-burn", otherWay: null },
  SPARK_FALSE("ST-W-020"),
];
export const WILDFIRE_CLAIM_READER_IDS: readonly string[] = WILDFIRE_CLAIM_RULES.map((r) => r.claim);

// ---- One run, read at its last outcome at or before `bound` (null: the run's close).

export function wildfireRunView(entries: readonly EvidenceEntry[], startedSeq: number, bound: number | null = null): WildfireRunView | null {
  const tracker = createRunTracker();
  let page: string | null = null;
  let setup: RunSetupFacts | null = null;
  let read: WildfireRunView["read"] = null;
  const unfair: string[] = [];
  let inRun = false;
  for (const e of entries) {
    if (e.kind !== "student-event") continue;
    if (bound !== null && e.seq > bound) break;
    const openBefore = tracker.openSeq;
    const t = tracker.observe(e.name, e.data, e.seq);
    if (t.kind === "started" && t.startedSeq === startedSeq) {
      inRun = true;
      page = e.rung ?? null;
      setup = readSetup(e.data);
      continue;
    }
    if (!inRun) continue;
    if (e.name === "SimulationStarted" && openBefore === startedSeq && setup && !sameSetting(setup, readSetup(e.data))) unfair.push(`the resume at seq ${e.seq} logged another setup`);
    if ((WILDFIRE_SETUP_EVENTS as readonly string[]).includes(e.name)) unfair.push(`${e.name} at seq ${e.seq} during the run`);
    if ((WILDFIRE_TOOL_EVENTS as readonly string[]).includes(e.name)) unfair.push(`${e.name} at seq ${e.seq} during the run`);
    if (e.name === "SimulationStopped" && openBefore === startedSeq && tracker.openSeq === startedSeq) {
      const o = readOutcome(e.data);
      if (o) read = { seq: e.seq, how: "pause", outcome: o };
    }
    if (openBefore === startedSeq && tracker.openSeq === null) {
      // The run closed here.
      if (e.name === "SimulationEnded") {
        const o = readOutcome(e.data);
        if (o) read = { seq: e.seq, how: t.kind === "completed" ? "natural end" : "cut", outcome: o };
      }
      break;
    }
  }
  if (!inRun || setup === null || page === null) return null;
  const run = deriveRuns(entries).find((r) => r.startedSeq === startedSeq)?.run ?? null;
  return { page, startedSeq, run, setup, unfair, read };
}

// ---- The comparisons.

const fmt = (n: number): string => String(Math.round(n * 10000) / 10000);
const zoneOut = (o: RunOutcomeFacts, zoneIndex: number | null): ZoneOutcomeFacts | undefined => (zoneIndex === null ? undefined : o.zones.find((z) => z.zoneIndex === zoneIndex));
// Thousands of acres a zone's line had reached by hour `h` (the sum of its hourly rates; 12-presets.md: "one entry per
// sampled hour, index 0 = hour 1"), for the detail only.
const acresBy = (z: ZoneOutcomeFacts, h: number): number => z.burnRates.slice(0, h).reduce((s, r) => s + r, 0);
const commonHours = (a: ZoneOutcomeFacts, b: ZoneOutcomeFacts): number => Math.min(a.burnRates.length, b.burnRates.length);
const none = (...detail: string[]): WildfireComparisonResult => ({ result: null, detail });

function fairRun(v: WildfireRunView, burnedOut: boolean): WildfireComparisonResult | null {
  if (v.read === null) return none("no outcome was logged in the run up to the read");
  if (v.unfair.length) return none(...v.unfair);
  if (burnedOut && v.read.how !== "natural end") return none(`read at a ${v.read.how}; this read needs the fire burned out (the natural end)`);
  return null;
}

// One spark in each zone, every spark of one known class (the reveal holds the spark position the same).
function sparksAlike(s: RunSetupFacts): string | null {
  if (!s.oneSparkPerZone) return `not one spark in each zone (${s.sparks.length} spark(s), ${s.zones.length} zones)`;
  const classes = new Set(s.sparks.map((p) => p.position));
  if (classes.has("unknown")) return "a spark's place on the land is unknown (no usable tpi)";
  if (classes.size !== 1) return `the sparks stand differently on the land (${s.sparks.map((p) => p.position).join(", ")})`;
  return null;
}

export function sparkComparison(v: WildfireRunView, calm = false): WildfireComparisonResult {
  const unfit = fairRun(v, false);
  if (unfit) return unfit;
  const s = v.setup;
  const o = v.read!.outcome;
  if (s.zones.length !== 2 || s.sparks.length !== 2 || !s.oneSparkPerZone) return none(`not two zones with one spark each (${s.zones.length} zones, ${s.sparks.length} sparks)`);
  if (!s.zones.every((z) => z.terrain === "Mountains")) return none(`the terrain is not Mountains in both zones (${s.zones.map((z) => z.terrain).join(", ")})`);
  const differ = zonesDifferOn(s);
  if (differ.length) return none(`the zones also differ in ${differ.join(", ")}`);
  if (calm && s.wind.speed !== 0) return none(`the wind is not 0 mph (${s.wind.mph ?? s.wind.speed})`);
  const bottom = s.sparks.find((p) => p.position === "bottom");
  const top = s.sparks.find((p) => p.position === "top");
  if (!bottom || !top) return none(`not one spark at the top and one at the bottom (${s.sparks.map((p) => p.position).join(", ")})`);
  const zb = zoneOut(o, bottom.zoneIndex);
  const zt = zoneOut(o, top.zoneIndex);
  if (!zb || !zt) return none("a zone's outcome is missing");
  const h = commonHours(zb, zt);
  const detail = [
    `bottom spark in zone ${bottom.zoneIndex! + 1}, top spark in zone ${top.zoneIndex! + 1}`,
    `steepest hour: bottom ${fmt(zb.maxBurnRate)}, top ${fmt(zt.maxBurnRate)} thousand acres per hour`,
    `by hour ${h}: bottom ${fmt(acresBy(zb, h))}, top ${fmt(acresBy(zt, h))} thousand acres`,
    `read at the ${v.read!.how}, seq ${v.read!.seq}`,
  ];
  if (zb.maxBurnRate === zt.maxBurnRate) return { result: null, detail: [...detail, "equal: no result"] };
  return { result: zb.maxBurnRate > zt.maxBurnRate ? "bottom-faster" : "top-faster", detail };
}

const droughtRank = (d: string | null): number | null => {
  const i = d === null ? -1 : (DROUGHTS as readonly string[]).indexOf(d);
  return i < 0 ? null : i;
};

export function droughtComparison(v: WildfireRunView): WildfireComparisonResult {
  const unfit = fairRun(v, false);
  if (unfit) return unfit;
  const s = v.setup;
  const o = v.read!.outcome;
  const differ = zonesDifferOn(s);
  if (differ.length !== 1 || differ[0] !== "drought") return none(`the zones do not differ in drought alone (they differ in ${differ.join(", ") || "nothing"})`);
  const sp = sparksAlike(s);
  if (sp) return none(sp);
  const signs: number[] = [];
  const detail: string[] = [];
  for (const a of s.zones) {
    for (const b of s.zones) {
      const ra = droughtRank(a.drought);
      const rb = droughtRank(b.drought);
      if (ra === null || rb === null || !(ra < rb)) continue;
      const oa = zoneOut(o, a.zoneIndex);
      const ob = zoneOut(o, b.zoneIndex);
      if (!oa || !ob) return none("a zone's outcome is missing");
      signs.push(Math.sign(ob.maxBurnRate - oa.maxBurnRate));
      const h = commonHours(oa, ob);
      detail.push(`zone ${b.zoneIndex + 1} (${b.drought}) against zone ${a.zoneIndex + 1} (${a.drought}): steepest hour ${fmt(ob.maxBurnRate)} against ${fmt(oa.maxBurnRate)}; by hour ${h} ${fmt(acresBy(ob, h))} against ${fmt(acresBy(oa, h))} thousand acres`);
    }
  }
  detail.push(`read at the ${v.read!.how}, seq ${v.read!.seq}`);
  if (signs.length === 0) return { result: null, detail: [...detail, "no pair of zones at known drought levels"] };
  if (signs.every((x) => x > 0)) return { result: "drier-faster", detail };
  if (signs.every((x) => x < 0)) return { result: "moister-faster", detail };
  return { result: null, detail: [...detail, "the pairs do not agree, or a pair is equal: no result"] };
}

export function vegetationSpreadComparison(v: WildfireRunView): WildfireComparisonResult {
  const unfit = fairRun(v, true);
  if (unfit) return unfit;
  const s = v.setup;
  const o = v.read!.outcome;
  const differ = zonesDifferOn(s);
  if (differ.length !== 1 || differ[0] !== "vegetation") return none(`the zones do not differ in vegetation alone (they differ in ${differ.join(", ") || "nothing"})`);
  const sp = sparksAlike(s);
  if (sp) return none(sp);
  const grass = s.zones.filter((z) => z.vegetation === "Grass");
  const forest = s.zones.filter((z) => z.vegetation === "Forest");
  if (!grass.length || !forest.length) return none(`no Grass zone beside a Forest zone (${s.zones.map((z) => z.vegetation).join(", ")})`);
  const rate: number[] = [];
  const acres: number[] = [];
  const detail: string[] = [];
  for (const g of grass) {
    for (const f of forest) {
      const og = zoneOut(o, g.zoneIndex);
      const of = zoneOut(o, f.zoneIndex);
      if (!og || !of) return none("a zone's outcome is missing");
      rate.push(Math.sign(og.maxBurnRate - of.maxBurnRate));
      acres.push(Math.sign(og.burnedAcres - of.burnedAcres));
      detail.push(`Grass zone ${g.zoneIndex + 1} against Forest zone ${f.zoneIndex + 1}: steepest hour ${fmt(og.maxBurnRate)} against ${fmt(of.maxBurnRate)}; burned ${Math.round(og.burnedAcres)} against ${Math.round(of.burnedAcres)} acres`);
    }
  }
  detail.push(`read at the natural end, seq ${v.read!.seq}`);
  const all = [...rate, ...acres];
  if (all.every((x) => x > 0)) return { result: "grass-faster", detail };
  if (all.every((x) => x < 0)) return { result: "forest-faster", detail };
  return { result: null, detail: [...detail, "the slope and the acres do not agree, or a pair is equal: no result"] };
}

export const BURN_KINDS = ["Grass", "Shrub", "Forest"] as const;

export function vegetationBurnsComparison(v: WildfireRunView): WildfireComparisonResult {
  const unfit = fairRun(v, true);
  if (unfit) return unfit;
  const s = v.setup;
  const o = v.read!.outcome;
  const kinds = s.zones.map((z) => z.vegetation);
  if (s.zones.length !== 3 || !BURN_KINDS.every((k) => kinds.includes(k))) return none(`not three zones of Grass, Shrub and Forest (${kinds.join(", ")})`);
  const differ = zonesDifferOn(s);
  if (differ.some((x) => x !== "vegetation")) return none(`the zones also differ in ${differ.filter((x) => x !== "vegetation").join(", ")}`);
  const burned = s.zones.map((z) => ({ z, acres: zoneOut(o, z.zoneIndex)?.burnedAcres ?? null }));
  if (burned.some((b) => b.acres === null)) return none("a zone's outcome is missing");
  const detail = [...burned.map((b) => `${b.z.vegetation} (zone ${b.z.zoneIndex + 1}) burned ${Math.round(b.acres!)} acres`), `read at the natural end, seq ${v.read!.seq}`];
  if (burned.every((b) => b.acres! > 0)) return { result: "all-burn", detail };
  return { result: null, detail: [...detail, "a zone burned nothing: the fire may not have reached it; no result"] };
}

export function compareRun(v: WildfireRunView, c: WildfireComparison): WildfireComparisonResult {
  switch (c) {
    case "spark":
      return sparkComparison(v);
    case "spark-calm":
      return sparkComparison(v, true);
    case "drought":
      return droughtComparison(v);
    case "vegetation-spread":
      return vegetationSpreadComparison(v);
    case "vegetation-burns":
      return vegetationBurnsComparison(v);
  }
}

// ---- The readings: what one run settles, statement by statement.

export function verdictOf(rule: WildfireClaimRule, result: string | null): WildfireVerdict | null {
  if (result === null) return null;
  if (result === rule.modelWay) return rule.trueInModel ? "supports" : "discounts";
  if (rule.otherWay !== null && result === rule.otherWay && rule.trueInModel) return "discounts";
  return null;
}

// Every statement one run (by its `startedSeq`) settles, read at its last outcome at or before `bound`.
export function wildfireClaimReadings(entries: readonly EvidenceEntry[], startedSeq: number, bound: number | null = null): WildfireClaimReading[] {
  const v = wildfireRunView(entries, startedSeq, bound);
  if (!v || !v.read) return [];
  const results = new Map<WildfireComparison, WildfireComparisonResult>();
  const out: WildfireClaimReading[] = [];
  for (const rule of WILDFIRE_CLAIM_RULES) {
    const r = results.get(rule.comparison) ?? compareRun(v, rule.comparison);
    results.set(rule.comparison, r);
    const verdict = verdictOf(rule, r.result);
    if (verdict === null) continue;
    out.push({ claim: rule.claim, page: v.page, startedSeq, run: v.run, seq: v.read.seq, how: v.read.how, verdict, result: r.result!, detail: r.detail });
  }
  return out;
}

// Every run of the record, each read at its close (or its last pause while it is open).
export function deriveWildfireClaimReadings(entries: readonly EvidenceEntry[]): WildfireClaimReading[] {
  const starts: number[] = [];
  const tracker = createRunTracker();
  for (const e of entries) if (e.kind === "student-event" && tracker.observe(e.name, e.data, e.seq).kind === "started") starts.push(e.seq);
  return starts.flatMap((s) => wildfireClaimReadings(entries, s));
}

// The intro port's shape (evidence/intro-sequence.ts IntroReader): the statements a saved run of `page` has SHOWN, i.e.
// supports when true in the model, discounts when false (A5.3). `pausedSeq` (a saved moment): only reads at or before
// it. Read on the page the run was made on only. Not wired into sims/intro-ports.ts (wildfire has no intro rows).
export function wildfireClaimsIntroReader(entries: readonly EvidenceEntry[], page: string, startedSeq: number, pausedSeq: number | null): string[] {
  return wildfireClaimReadings(entries, startedSeq, pausedSeq)
    .filter((r) => r.page === page)
    .filter((r) => (WILDFIRE_CLAIM_RULES.find((x) => x.claim === r.claim)!.trueInModel ? r.verdict === "supports" : r.verdict === "discounts"))
    .map((r) => r.claim);
}

// Data only, for a reader of the record (the inspector, a script): the rule a statement is read by, or null.
export const wildfireClaimRuleOf = (claim: string): WildfireClaimRule | null => WILDFIRE_CLAIM_RULES.find((r) => r.claim === claim) ?? null;
