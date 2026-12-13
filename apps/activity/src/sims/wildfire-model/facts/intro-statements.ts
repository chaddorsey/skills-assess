// Plan 030, unit WR2 (docs/completion/030-WR2.md; the owner's round-8 answer WR-W-intro-a2p3 = commission: "draft new
// intro-only statements for a2p3 that one drought run settles, for your approval (as flood's ST-FI-001..005)"): the
// READERS of wildfire's intro-only statements. Was ./intro-drafts.ts, the readers of the drafts ST-WI-001..006.
//
// Plan 030 WP (docs/completion/030-WP.md; the owner's round-9 answers, docs/pedagogy/review/answers-2026-12-12-intro-
// round-9/responses.json): ST-WI-002..006 are APPROVED as written (WR2-D2..D6 = approve) and live in
// docs/pedagogy/store/authored/intro-triads.json (generated into contracts INTRO_STATEMENTS); ST-WI-001 is DROPPED
// (WR2-D1 = drop; its rule, most-unburned with a2p3's hold, is removed; the kind stays, ST-WI-005 reads it). The rules
// below are now READ FROM THE GENERATED TABLE (INTRO_STATEMENTS, curriculum wildfire-830: id, truth, reader kind, hold),
// not listed here. The page reads them only with intro=1, through ./intro-reader.ts (sims/intro-ports.ts).
//
// Pure: entries in, plain data out. One run, read as ./claims.ts reads it (wildfireRunView, its Start setup, its
// last outcome at or before the bound, and why it is not fair: a setup change or a tool during the run).
//
// THE READER KINDS (scripts/pedagogy-intro-triads.mjs WILDFIRE_INTRO_READER_KINDS lists the same three; the test keeps
// them equal). Each needs a fair run (no setup change, no tool) and, where named, the natural end:
//  - "most-unburned" (the map): at the fire's NATURAL END, every zone burned some land (a fire was in it) and every
//    zone's burnPercentage (the simulation's own percent of the zone's cells that ignited) is below 50, i.e. most of
//    the zone did not burn ("most" read as "more than half"; no other bar). Other way: a zone at 50 or more.
//  - "speeds-up" (the graph): every zone's line has at least two hours, and in every zone some later hour's rate
//    (burnRates[1..]) is above its first hour's (burnRates[0]): the line starts flat and gets steeper. Any read (a
//    pause, the natural end, a cut), as the slope readers of ./claims.ts (the owner's round-8 WR-W-pause = as-built).
//    Other way: in every zone no later hour is above the first.
//  - "burns-out" (the graph): the run reached its NATURAL END (SimulationEnded "ByItself": the fire burned out, nobody
//    put it out; the model's low-intensity end, docs/research/pedagogy/12-presets.md 5.3). No other way: a run cut or
//    paused shows nothing about whether the fire would have stopped.
// A statement's HOLD (as an intro-only statement's own hold, rule IT16): the run's setup must meet it (every zone's
// terrain / vegetation / drought among the values; the wind's miles per hour among the values), else no result. (No
// approved statement has a hold today; ST-WI-001's was the only one.)
// THE VERDICTS, as ./claims.ts (the owner's round-8 WR-W-other-way = as-built): a run the model's way SUPPORTS a true
// statement and DISCOUNTS a false one; a run the other way DISCOUNTS a true statement and settles no false one.
import { INTRO_STATEMENTS, type EvidenceEntry, type IntroStatementRow, type RunSetupFacts } from "@hazbot/contracts";
import { createRunTracker } from "../../../evidence/runs";
import { wildfireRunView, type WildfireRunView, type WildfireReadHow, type WildfireVerdict } from "./claims";

export const WILDFIRE_INTRO_READER_KINDS = ["most-unburned", "speeds-up", "burns-out"] as const;
export type WildfireIntroReaderKind = (typeof WILDFIRE_INTRO_READER_KINDS)[number];

export interface WildfireIntroHold {
  readonly setting: "terrain" | "vegetation" | "drought" | "wind-speed";
  readonly values: readonly (string | number)[];
}

export interface WildfireIntroRule {
  readonly id: string;
  readonly trueInModel: boolean;
  readonly kind: WildfireIntroReaderKind;
  readonly hold: readonly WildfireIntroHold[];
}

// The approved intro-only statements' rules, from the generated table (its holds in the claims map's spelling).
export const WILDFIRE_INTRO_CURRICULUM = "wildfire-830";
export const introRuleOf = (s: Pick<IntroStatementRow, "id" | "trueInModel" | "reader" | "hold">): WildfireIntroRule => ({
  id: s.id,
  trueInModel: s.trueInModel,
  kind: s.reader.kind as WildfireIntroReaderKind,
  hold: s.hold.map((h) => ({ setting: h.id as WildfireIntroHold["setting"], values: [...h.values] })),
});
export const WILDFIRE_INTRO_RULES: readonly WildfireIntroRule[] = INTRO_STATEMENTS.filter((s) => s.curriculum === WILDFIRE_INTRO_CURRICULUM).map(introRuleOf);
export const WILDFIRE_INTRO_IDS: readonly string[] = WILDFIRE_INTRO_RULES.map((r) => r.id);

// The model's way and the other way of each kind.
export const KIND_WAYS: { readonly [K in WildfireIntroReaderKind]: { readonly modelWay: string; readonly otherWay: string | null } } = {
  "most-unburned": { modelWay: "most-unburned", otherWay: "half-or-more-burned" },
  "speeds-up": { modelWay: "speeds-up", otherWay: "never-faster" },
  "burns-out": { modelWay: "burns-out", otherWay: null },
};

export interface WildfireIntroKindResult {
  readonly result: string | null;
  readonly detail: readonly string[];
}

const none = (...detail: string[]): WildfireIntroKindResult => ({ result: null, detail });
const fmt = (n: number): string => String(Math.round(n * 10000) / 10000);

// Does the run's setup meet the hold? Null when it does, else why not.
export function holdProblem(s: RunSetupFacts, hold: readonly WildfireIntroHold[]): string | null {
  for (const h of hold) {
    if (h.setting === "wind-speed") {
      if (!h.values.includes(s.wind.mph ?? Number.NaN)) return `the wind is ${s.wind.mph ?? "unknown"} mph, not ${h.values.join(" or ")}`;
      continue;
    }
    const key: "terrain" | "vegetation" | "drought" = h.setting;
    const bad = s.zones.filter((z) => !h.values.includes(z[key] ?? ""));
    if (bad.length) return `zone ${bad.map((z) => z.zoneIndex + 1).join(", ")}: ${h.setting} not ${h.values.join(" or ")}`;
  }
  return null;
}

export function introKindResult(v: WildfireRunView, kind: WildfireIntroReaderKind): WildfireIntroKindResult {
  if (v.read === null) return none("no outcome was logged in the run up to the read");
  if (v.unfair.length) return none(...v.unfair);
  const o = v.read.outcome;
  const at = `read at the ${v.read.how}, seq ${v.read.seq}`;
  if (kind === "burns-out") return v.read.how === "natural end" ? { result: "burns-out", detail: [`the fire burned out by itself after ${fmt(o.durationHours)} model hours`, at] } : none(`${at}; only the natural end shows the fire stopping by itself`);
  if (kind === "most-unburned") {
    if (v.read.how !== "natural end") return none(`${at}; this read needs the fire burned out (the natural end)`);
    if (o.zones.length === 0 || o.zones.length !== v.setup.zones.length) return none("a zone's outcome is missing");
    const detail = [...o.zones.map((z) => `zone ${z.zoneIndex + 1}: ${fmt(z.burnPercentage)} percent of its cells burned (${Math.round(z.burnedAcres)} acres)`), at];
    if (o.zones.some((z) => !(z.burnedAcres > 0))) return { result: null, detail: [...detail, "a zone burned nothing (no fire was in it): no result"] };
    if (o.zones.every((z) => z.burnPercentage < 50)) return { result: "most-unburned", detail };
    return { result: "half-or-more-burned", detail };
  }
  // speeds-up
  if (o.zones.length === 0) return none("no zone's outcome was logged");
  const per = o.zones.map((z) => {
    const first = z.burnRates[0];
    const later = z.burnRates.slice(1);
    return { z, first, laterMax: later.length ? Math.max(...later) : null };
  });
  const detail = [...per.map((p) => `zone ${p.z.zoneIndex + 1}: first hour ${p.first === undefined ? "none" : fmt(p.first)}, steepest later hour ${p.laterMax === null ? "none" : fmt(p.laterMax)} thousand acres per hour`), at];
  if (per.some((p) => p.first === undefined || p.laterMax === null)) return { result: null, detail: [...detail, "a zone's line has fewer than two hours: no result"] };
  if (per.every((p) => p.laterMax! > p.first!)) return { result: "speeds-up", detail };
  if (per.every((p) => p.laterMax! <= p.first!)) return { result: "never-faster", detail };
  return { result: null, detail: [...detail, "the zones do not agree: no result"] };
}

export function introVerdictOf(rule: WildfireIntroRule, result: string | null): WildfireVerdict | null {
  if (result === null) return null;
  const ways = KIND_WAYS[rule.kind];
  if (result === ways.modelWay) return rule.trueInModel ? "supports" : "discounts";
  if (ways.otherWay !== null && result === ways.otherWay && rule.trueInModel) return "discounts";
  return null;
}

export interface WildfireIntroReading {
  readonly id: string;
  readonly page: string;
  readonly startedSeq: number;
  readonly run: number | null;
  readonly seq: number;
  readonly how: WildfireReadHow;
  readonly verdict: WildfireVerdict;
  readonly result: string;
  readonly detail: readonly string[];
}

// Every approved intro-only statement one run (by its `startedSeq`) settles, read at its last outcome at or before `bound`.
export function wildfireIntroReadings(entries: readonly EvidenceEntry[], startedSeq: number, bound: number | null = null, rules: readonly WildfireIntroRule[] = WILDFIRE_INTRO_RULES): WildfireIntroReading[] {
  const v = wildfireRunView(entries, startedSeq, bound);
  if (!v || !v.read) return [];
  const out: WildfireIntroReading[] = [];
  for (const rule of rules) {
    if (holdProblem(v.setup, rule.hold) !== null) continue;
    const r = introKindResult(v, rule.kind);
    const verdict = introVerdictOf(rule, r.result);
    if (verdict === null) continue;
    out.push({ id: rule.id, page: v.page, startedSeq, run: v.run, seq: v.read.seq, how: v.read.how, verdict, result: r.result!, detail: r.detail });
  }
  return out;
}

// Every run of the record, each read at its close (or its last pause while it is open).
export function deriveWildfireIntroReadings(entries: readonly EvidenceEntry[]): WildfireIntroReading[] {
  const starts: number[] = [];
  const tracker = createRunTracker();
  for (const e of entries) if (e.kind === "student-event" && tracker.observe(e.name, e.data, e.seq).kind === "started") starts.push(e.seq);
  return starts.flatMap((s) => wildfireIntroReadings(entries, s));
}

// The intro port's shape (evidence/intro-sequence.ts IntroReader): the approved intro-only statements a saved run of
// `page` has SHOWN (supports a true one, discounts a false one). Joined with ./claims.ts's reader in ./intro-reader.ts.
export function wildfireIntroStatementsReader(entries: readonly EvidenceEntry[], page: string, startedSeq: number, pausedSeq: number | null): string[] {
  return wildfireIntroReadings(entries, startedSeq, pausedSeq)
    .filter((r) => r.page === page)
    .filter((r) => (WILDFIRE_INTRO_RULES.find((x) => x.id === r.id)!.trueInModel ? r.verdict === "supports" : r.verdict === "discounts"))
    .map((r) => r.id);
}
