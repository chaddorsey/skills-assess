// Plan 030, unit WR2 (docs/completion/030-WR2.md; the owner's round-8 answer WR-W-intro-a2p3 = commission: "draft new
// intro-only statements for a2p3 that one drought run settles, for your approval (as flood's ST-FI-001..005)"): the
// READERS of wildfire's DRAFTED intro-only statements ST-WI-001..006. The statements are DRAFTS, status PROPOSED, in
// docs/pedagogy/store/authored/intro-drafts.json (their wording is there, never here); none is approved, and nothing on a
// student's page reads this module (no intro port, row, card, nudge or profile names it). It exists so that the owner
// sees each draft with a reader that is already built and tested on real recorded runs, as flood's ST-FI readers were.
//
// Pure: entries in, plain data out. One run, read as ./claims.ts reads it (wildfireRunView: the run's Start setup, its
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
// terrain / vegetation / drought among the values; the wind's miles per hour among the values), else no result.
// THE VERDICTS, as ./claims.ts (the owner's round-8 WR-W-other-way = as-built): a run the model's way SUPPORTS a true
// draft and DISCOUNTS a false one; a run the other way DISCOUNTS a true draft and settles no false one.
import type { EvidenceEntry, RunSetupFacts } from "@hazbot/contracts";
import { createRunTracker } from "../../../evidence/runs";
import { wildfireRunView, type WildfireRunView, type WildfireReadHow, type WildfireVerdict } from "./claims";

export const WILDFIRE_INTRO_READER_KINDS = ["most-unburned", "speeds-up", "burns-out"] as const;
export type WildfireIntroReaderKind = (typeof WILDFIRE_INTRO_READER_KINDS)[number];

export interface WildfireIntroHold {
  readonly setting: "terrain" | "vegetation" | "drought" | "wind-speed";
  readonly values: readonly (string | number)[];
}

export interface WildfireIntroDraftRule {
  readonly id: string;
  readonly trueInModel: boolean;
  readonly kind: WildfireIntroReaderKind;
  readonly hold: readonly WildfireIntroHold[];
}

// The drafts' rules (ids, truth, reader, hold), as intro-drafts.json lists them; the test keeps the two equal.
const A2P3_RUN: readonly WildfireIntroHold[] = [
  { setting: "terrain", values: ["Plains"] },
  { setting: "vegetation", values: ["Shrub"] },
  { setting: "wind-speed", values: [0] },
];
export const WILDFIRE_INTRO_DRAFT_RULES: readonly WildfireIntroDraftRule[] = [
  { id: "ST-WI-001", trueInModel: true, kind: "most-unburned", hold: A2P3_RUN },
  { id: "ST-WI-002", trueInModel: true, kind: "speeds-up", hold: [] },
  { id: "ST-WI-003", trueInModel: true, kind: "burns-out", hold: [] },
  { id: "ST-WI-004", trueInModel: false, kind: "speeds-up", hold: [] },
  { id: "ST-WI-005", trueInModel: false, kind: "most-unburned", hold: [] },
  { id: "ST-WI-006", trueInModel: false, kind: "burns-out", hold: [] },
];
export const WILDFIRE_INTRO_DRAFT_IDS: readonly string[] = WILDFIRE_INTRO_DRAFT_RULES.map((r) => r.id);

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

export function draftVerdictOf(rule: WildfireIntroDraftRule, result: string | null): WildfireVerdict | null {
  if (result === null) return null;
  const ways = KIND_WAYS[rule.kind];
  if (result === ways.modelWay) return rule.trueInModel ? "supports" : "discounts";
  if (ways.otherWay !== null && result === ways.otherWay && rule.trueInModel) return "discounts";
  return null;
}

export interface WildfireIntroDraftReading {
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

// Every draft one run (by its `startedSeq`) settles, read at its last outcome at or before `bound`.
export function wildfireIntroDraftReadings(entries: readonly EvidenceEntry[], startedSeq: number, bound: number | null = null): WildfireIntroDraftReading[] {
  const v = wildfireRunView(entries, startedSeq, bound);
  if (!v || !v.read) return [];
  const out: WildfireIntroDraftReading[] = [];
  for (const rule of WILDFIRE_INTRO_DRAFT_RULES) {
    if (holdProblem(v.setup, rule.hold) !== null) continue;
    const r = introKindResult(v, rule.kind);
    const verdict = draftVerdictOf(rule, r.result);
    if (verdict === null) continue;
    out.push({ id: rule.id, page: v.page, startedSeq, run: v.run, seq: v.read.seq, how: v.read.how, verdict, result: r.result!, detail: r.detail });
  }
  return out;
}

// Every run of the record, each read at its close (or its last pause while it is open).
export function deriveWildfireIntroDraftReadings(entries: readonly EvidenceEntry[]): WildfireIntroDraftReading[] {
  const starts: number[] = [];
  const tracker = createRunTracker();
  for (const e of entries) if (e.kind === "student-event" && tracker.observe(e.name, e.data, e.seq).kind === "started") starts.push(e.seq);
  return starts.flatMap((s) => wildfireIntroDraftReadings(entries, s));
}

// The intro port's shape (evidence/intro-sequence.ts IntroReader): the drafts a saved run of `page` has SHOWN (supports
// a true one, discounts a false one). NOT wired anywhere: the drafts are not approved.
export function wildfireIntroDraftsReader(entries: readonly EvidenceEntry[], page: string, startedSeq: number, pausedSeq: number | null): string[] {
  return wildfireIntroDraftReadings(entries, startedSeq, pausedSeq)
    .filter((r) => r.page === page)
    .filter((r) => (WILDFIRE_INTRO_DRAFT_RULES.find((x) => x.id === r.id)!.trueInModel ? r.verdict === "supports" : r.verdict === "discounts"))
    .map((r) => r.id);
}
