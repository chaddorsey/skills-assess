// Plan 012, unit G6: per-claim state. `deriveClaimStates(entries, map)` gives,
// for each claim record of the map's simulation, the evidence under four
// headings kept apart and never combined (decision D3):
//  - predicted: Wonder answers to the claim's own statement (each carries a
//    prediction), and thinking-box versions built with the fill-in frame whose
//    variable is one of the claim's causes and whose outcome is the claim's
//    (any outcome when the claim names none);
//  - produced: runs, pairs of runs and pairs of zones that meet G3's reveal
//    conditions (./reveal.ts), every one of them;
//  - consulted: the student's own events that opened or moved a display the
//    claim's conditions read;
//  - stated: answers to the claim's own statement (agree, disagree, wonder);
//    an opinion answer is named in a limit, never a piece (plan 012 G15b).
// Each piece carries its assistance state and the record seqs it rests on.
// "Not observed" is an empty list; a heading that cannot be derived for a claim
// says so with reasons, and a list that cannot be complete names its limits.
//
// Pure: entries in, plain data out. With no map (`null` or `undefined`) it
// returns null and reads nothing: no existing output depends on it (nothing on
// the page, in the engine or in a snapshot calls it yet; that is unit G11).

import {
  FLOOD_FACTS_NOT_OBSERVABLE,
  type ClaimConsultedPiece,
  type ClaimEvidenceState,
  type ClaimEvidenceStates,
  type ClaimHeading,
  type ClaimLimit,
  type ClaimMap,
  type ClaimMapRecord,
  type ClaimPredictionPiece,
  type ClaimRunPiece,
  type ClaimStatementPiece,
  type EvidenceEntry,
  type StatementAnsweredEntry,
  type ThinkingEntry,
} from "@hazbot/contracts";
import { evaluateReveal, revealFor } from "./reveal";
import { readRecord, recordSim, type PageRead, type RecordRead } from "./runs";
import { factsOf, readingOf } from "./curriculum";
import { citedRunNumbers } from "../evidence/refs"; // Plan 016, unit L6c (b): an `item` reference is not a run number

const lim = (what: string, reason: string, seqs: readonly number[] = []): ClaimLimit => ({ what, reason, seqs: [...seqs] });
const notDerivable = <P>(reasons: readonly ClaimLimit[]): ClaimHeading<P> => ({ derivable: false, reasons });
const derived = <P>(pieces: readonly P[], limits: readonly ClaimLimit[]): ClaimHeading<P> => ({ derivable: true, pieces, limits });

const floodReason = (what: string) => FLOOD_FACTS_NOT_OBSERVABLE.find((n) => n.what === what)!.reason;

// ---- Displays: what event shows a student consulted each display a reveal
// condition reads, and what no event can show.
type DisplaySource =
  | { readonly kind: "events"; readonly limit: ClaimLimit | null }
  | { readonly kind: "none"; readonly reason: string };

const ON_SCREEN =
  "It is on screen whenever the page shows it; the student does not open it, and no event records looking at it.";

function displaySource(sim: ClaimMap["sim"], display: string): DisplaySource {
  // Plan 019, unit A3: by the claims reading set the curriculum names.
  if (readingOf(sim) === "wildfire-fold") {
    if (display === "graph") return { kind: "events", limit: null };
    if (display === "map") return { kind: "none", reason: `The simulation's map. ${ON_SCREEN}` };
    if (display === "burn-index")
      return { kind: "none", reason: `The Fire Intensity scale (the burn index) colours the burning cells. ${ON_SCREEN} A run's end data hold no intensity (docs/research/pedagogy/12-presets.md line 643).` };
    if (display === "town-markers") return { kind: "none", reason: `The town markers. ${ON_SCREEN}` };
    return { kind: "none", reason: `No event of the record shows the display "${display}" was consulted.` };
  }
  // Plan 023, unit EC7 ("er-fold"; no old value: before it the set fell to flood's displays below). An Evolution
  // Readiness page's graph is opened by the student's own press on "Make graph" (`make-graph`) or "Show Graph"
  // (`chart-visibility`), logged as `ControlChanged` (plan 022 K8); on the other pages a graph is on screen whenever the
  // page shows it. No other display is opened by an event.
  if (readingOf(sim) === "er-fold") {
    if (display === "graph") return { kind: "events", limit: lim("graph on screen at load", `Only a press on ${ER_GRAPH_CONTROLS.join(" or ")} is recorded; on a page whose graph is always shown it is read with no event.`) };
    return { kind: "none", reason: `No event of the record shows the display "${display}" was consulted.` };
  }
  switch (display) {
    case "graph":
      return { kind: "events", limit: lim("graph on screen at load", `The Total Flood Area graph is the active tab when every flood page loads (pages.json activeTab=graph), so it can be read with no event; only the student's return to the tab is recorded. ${floodReason("display-on-screen-without-an-event")}`) };
    case "gauge1":
    case "gauge2":
    case "gauge3":
      return { kind: "events", limit: lim("gauge opened from the map", floodReason("gauge-opened-from-the-map")) };
    case "maps":
      return { kind: "events", limit: lim("map layer showing at load", "The Maps tab's layer events (MapLayerChanged) are listed, each with the layer it names; a layer showing at load (a3p4 and a5p4 load the permeability layer, pages.json mapType) is read with no event.") };
    case "time-slider":
      return { kind: "events", limit: null };
    case "map":
      return { kind: "none", reason: `The map on the left. ${ON_SCREEN}` };
    case "time-display":
      return { kind: "none", reason: `The days and hours over the map. ${ON_SCREEN}` };
    default:
      return { kind: "none", reason: `No event of the record shows the display "${display}" was consulted.` };
  }
}

// Plan 023, unit EC7: the Evolution Readiness controls that open a graph (contracts ER_ANCHORS).
const ER_GRAPH_CONTROLS = ["make-graph", "chart-visibility"] as const;

const followsRun = (page: PageRead, seq: number): number | null => {
  let n: number | null = null;
  for (const r of page.runs) if (r.ref.endedSeq < seq) n = r.ref.run;
  return n;
};

// Every student event, on every page read, that consulted `display`.
function consultedPieces(record: RecordRead, display: string): ClaimConsultedPiece[] {
  const out: ClaimConsultedPiece[] = [];
  for (const page of record.pages) {
    const stamp = (seq: number) => {
      const e = record.bySeq.get(seq);
      return e && e.kind === "student-event" ? { assistance: e.assistance, supportSeq: e.supportSeq } : { assistance: "unaided" as const, supportSeq: null };
    };
    if (readingOf(record.sim) === "wildfire-fold") {
      if (display !== "graph") continue;
      for (const e of page.events) {
        if (e.name === "ChartTabShown" && e.actor === "student") {
          out.push({ page: page.page, display, which: null, seq: e.seq, followsRun: followsRun(page, e.seq), ...stamp(e.seq) });
        }
      }
      continue;
    }
    // Plan 023, unit EC7 ("er-fold"; no old value): the student's presses on a graph control.
    if (readingOf(record.sim) === "er-fold") {
      if (display !== "graph") continue;
      for (const e of page.events) {
        const id = (e.data as { id?: unknown } | null)?.id;
        if (e.name === "ControlChanged" && e.actor === "student" && (ER_GRAPH_CONTROLS as readonly unknown[]).includes(id)) {
          out.push({ page: page.page, display, which: id as string, seq: e.seq, followsRun: followsRun(page, e.seq), ...stamp(e.seq) });
        }
      }
      continue;
    }
    // Plan 019, unit A6: the consulted fold through the reading set's facts member (flood's `consulted`).
    for (const c of factsOf(record.sim)!.consulted(page.events)) {
      const hit =
        (display === "graph" && c.kind === "graph-tab") ||
        (/^gauge\d$/.test(display) && c.kind === "gauge-tab" && c.which === display) ||
        (display === "maps" && c.kind === "map-layer") ||
        (display === "time-slider" && c.kind === "time-slider");
      if (hit) out.push({ page: page.page, display, which: c.which, seq: c.seq, followsRun: followsRun(page, c.seq), ...stamp(c.seq) });
    }
  }
  return out;
}

function consultedHeading(record: RecordRead, claim: ClaimMapRecord, all: readonly ClaimMapRecord[]): ClaimHeading<ClaimConsultedPiece> {
  const target = revealFor(claim, all);
  if ("cannot" in target) return notDerivable([lim("reveal", `The claim has no reveal conditions: ${target.cannot}`)]);
  const displays = [...new Set(target.reveal.read.map((r) => r.display))];
  const sources = displays.map((d) => ({ d, s: displaySource(record.sim, d) }));
  const withEvents = sources.filter((x) => x.s.kind === "events");
  const without = sources.flatMap((x) => (x.s.kind === "none" ? [lim(`display ${x.d}`, x.s.reason)] : []));
  if (withEvents.length === 0) return notDerivable(without);
  const pieces = withEvents
    .flatMap((x) => consultedPieces(record, x.d))
    .sort((a, b) => a.seq - b.seq || a.display.localeCompare(b.display));
  const limits = [
    ...withEvents.flatMap((x) => (x.s.kind === "events" && x.s.limit ? [x.s.limit] : [])),
    ...without,
    ...(readingOf(record.sim) === "wildfire-fold" && displays.includes("graph")
      ? [lim("graph opened by Hazbot", "Only the student's own ChartTabShown counts; a graph Hazbot opened (actor hazbot, the record's echo) is not listed, as flood's fold counts only the student's events.")]
      : []),
  ];
  return derived(pieces, limits.filter((l, i) => limits.findIndex((m) => m.what === l.what) === i));
}

function producedHeading(record: RecordRead, claim: ClaimMapRecord, all: readonly ClaimMapRecord[]): ClaimHeading<ClaimRunPiece> {
  const target = revealFor(claim, all);
  if ("cannot" in target) return notDerivable([lim("reveal", `The model cannot show it (G3 cannotShow): ${target.cannot}`)]);
  const r = evaluateReveal(record, target.reveal, target.via);
  if (r.unevaluable !== null) return notDerivable(r.unevaluable);
  const limits = [...r.limits];
  const part = claim.reveal.kind === "conditions" || claim.reveal.kind === "see-counterpart" ? claim.reveal.partCannotShow : null;
  if (part) limits.push(lim(`part cannot show: ${part.what}`, part.reason));
  if (target.via !== null) {
    limits.push(lim("counterpart's conditions", `G3 points this claim at ${target.via}'s comparison (seeCounterpart); the pieces are runs that meet ${target.via}'s conditions.`));
  }
  return derived(r.pieces, limits);
}

const isAnswer = (e: EvidenceEntry): e is StatementAnsweredEntry => e.kind === "statement" && e.response !== null;

// Plan 012, G15b: the owner's ruling 10 of 2026-12-04 ("The claim shouldn't
// count as observed"): an `opinion` answer ("Can't test -- this statement is an
// opinion.") is never a `stated` piece, so `claimObserved` (reach.ts) and the
// menu's `observed` never count it. It is named instead in one limit of the
// heading, with its seqs, so a reader of the claims map can still find it. A
// heading with no opinion answer is exactly as before.
const opinionLimit = (seqs: readonly number[]): ClaimLimit =>
  lim(
    "opinion answers",
    "Answers \"Can't test -- this statement is an opinion.\" to this statement (response opinion) stay in the record at these seqs and are not listed as pieces: by the owner's ruling 10 of 2026-12-04 they do not make the claim observed.",
    seqs,
  );

function statedHeading(record: RecordRead, claim: ClaimMapRecord): ClaimHeading<ClaimStatementPiece> {
  const mine = record.entries.filter(isAnswer).filter((e) => e.statementId === claim.id);
  const opinions = mine.filter((e) => e.response === "opinion").map((e) => e.seq);
  const pieces = mine.flatMap((e) =>
    "evidence" in e
      ? [{ page: e.rung ?? "", seq: e.seq, posedSeq: e.posedSeq, response: e.response, citedRuns: citedRunNumbers(e.evidence), assistance: e.assistance, supportSeq: e.supportSeq }]
      : [],
  );
  return derived(pieces, opinions.length === 0 ? [] : [opinionLimit(opinions)]);
}

function predictedHeading(record: RecordRead, claim: ClaimMapRecord): ClaimHeading<ClaimPredictionPiece> {
  const pieces: ClaimPredictionPiece[] = [];
  const freeText: number[] = [];
  for (const e of record.entries) {
    // Plan 031 unit H (H1): a card-flow Wonder (`prediction: null`) predicts nothing, so it is no prediction piece.
    if (e.kind === "statement" && e.response === "wonder" && e.statementId === claim.id && e.prediction !== null) {
      pieces.push({ source: "wonder", page: e.rung ?? "", seq: e.seq, posedSeq: e.posedSeq, frame: e.prediction.frame, assistance: e.assistance, supportSeq: e.supportSeq });
    } else if (e.kind === "thinking") {
      const t = e as ThinkingEntry;
      if (t.frame === null) {
        freeText.push(t.seq);
      } else if (claim.causes.includes(t.frame.variable) && (claim.outcome === null || claim.outcome === t.frame.outcome)) {
        pieces.push({ source: "thinking-frame", page: t.rung ?? "", seq: t.seq, box: t.box, frame: t.frame, assistance: t.assistance, supportSeq: t.supportSeq });
      }
    }
  }
  const limits = freeText.length === 0 ? [] : [lim("free text", "Thinking-box versions written without the fill-in frame are stored, never interpreted, so no claim is read from them.", freeText)];
  return derived(pieces, limits);
}

export function deriveClaimStates(entries: readonly EvidenceEntry[], map: ClaimMap | null | undefined): ClaimEvidenceStates | null {
  if (map === null || map === undefined) return null;
  const sim = recordSim(entries);
  if (sim !== map.sim) throw new Error(`deriveClaimStates: the record is of ${sim}, the claim map of ${map.sim}`);
  const record = readRecord(map.sim, entries);
  const notInTable =
    record.pagesNotInTable.length === 0
      ? []
      : [lim("pages not in the page table", `Runs and displays on ${record.pagesNotInTable.join(", ")} are not read: the simulation's page table does not cover them.`)];
  const addLimits = <P>(h: ClaimHeading<P>, extra: readonly ClaimLimit[]): ClaimHeading<P> =>
    h.derivable && extra.length > 0 ? { ...h, limits: [...h.limits, ...extra] } : h;
  const claims: ClaimEvidenceState[] = map.claims.map((c) => ({
    id: c.id,
    predicted: predictedHeading(record, c),
    produced: addLimits(producedHeading(record, c, map.claims), notInTable),
    consulted: addLimits(consultedHeading(record, c, map.claims), notInTable),
    stated: statedHeading(record, c),
  }));
  return { sim: map.sim, pages: record.pages.map((p) => p.page), pagesNotInTable: [...record.pagesNotInTable], claims };
}
