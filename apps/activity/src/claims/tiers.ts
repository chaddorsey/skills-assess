// Plan 018, unit F3: evidence tiers. `deriveClaimTiers(entries, map, facts?)`
// gives, per flood claim, three tiers of evidence kept side by side and never
// combined (the owner's ruling of 2026-12-05, design section 2; design 4.2 and
// 4.3; docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md, F3):
//
//  - exposed: every piece of evidence that the revealing state was on screen in
//    a run.
//    (1) Today's produced pieces (./state.ts `produced`, completed runs that meet
//    the claim's reveal conditions, ./reveal.ts), unchanged, `source: "produced"`;
//    (2) every seen-enough moment of the claim (./seen-enough-moments.ts, unit F2),
//    with its condition and `how` ("natural end", "pause", "cut"),
//    `source: "seen-enough"`. A natural end that meets a condition gives both a
//    produced piece and a moment: both are listed (they are different facts).
//  - attended: an exposed piece with at least one attention signal by the
//    student, listed with the piece and the signals (design 4.3; B1 section 8).
//  - attested: a cited answer (StatementCitedEntry: agree or disagree citing a
//    completed run) to the claim's own statement whose cited run holds an
//    exposed piece of the claim that existed before the answer. A cited run that
//    holds none is a `mismatches` entry, which records only "cited does not
//    match exposed". An uncited answer (StatementUncitedEntry, unit I1) is a
//    `statedNothingBehind` entry with the student's own reason.
//
// Attention signals (decided here where the plan's list needed reading; each
// recorded in docs/completion/018-F3.md). Only the STUDENT's events
// (`actor: "student"`) count, and only the page's own. A run's window is the
// time its run is on the screen: from its SimulationStarted to the first reset
// of the simulation on the page after it (Restart, Reload, or an end that is
// not ByItself: a cut is itself a reset), or, once the run has closed, to the
// next `rung` entry (the student left the page), whichever comes first: "in its
// run or before the next run" (the plan; the next run can start only after a
// reset or a natural end, and a Start after a natural end with no reset is a
// re-watch of the same run, flood's lifecycle). B1 section 8 measured the window
// to the next Start or the visit's end; after a reset the screen no longer shows
// the run, so nothing done after one points at it. An open run stays open across
// a leave and a return (the facts' rule, design 4 item 6).
//  - display-opened: a SidePanelTabChanged to a tab other than the one showing,
//    or a MapLayerChanged with a non-empty value other than the layer last
//    chosen in the visit, in the window, where the tab ("graph", "gauge1".."3",
//    "maps") or, for a layer, "maps" is a display the claim's reveal reads (B1:
//    "a tab the claim's reveal reads"). The tab showing starts, at each visit,
//    as the page's load tab (pages.json `activeTab`, "graph" on all nine pages):
//    a tab showing on load is never attention (plan 018 TD7), and an event naming
//    the tab already showing opens nothing. Every SidePanelTabChanged sets the
//    tab showing, whoever caused it (as the consulted fold and the triggers do).
//  - time-slider: a TimeSliderChanged in the window AFTER the run's state was
//    reached (the run's natural end for a produced piece; the read that met the
//    condition for a moment): "the time slider moved after the run". A state
//    reached at a cut is never followed by one (the cut ends the window).
//  - pause-at-state: a SimulationStopped while the run is open whose recorded
//    hour (`outcome.timeInHours`) is at or after the first hour the claim's
//    seen-enough condition held in that run's series (any read of the run, F2's
//    first-meeting rule): "a pause while the condition holds". A claim with no
//    condition, or a run with no series meeting it, has no such signal. A
//    moment made at a pause is attended by that pause.
// A piece resting on several runs (a pair; a moment's `with`) is attended when
// any of its runs has a signal; each signal names its run (`startedSeq`).
//
// Every piece and every signal keeps its assistance stamp (`assistance`,
// `supportSeq`). No score, no level, no right-or-wrong label: seqs, hours, run
// numbers, ids and closed words. Exploration is never negative evidence: a
// piece without a signal is exposed, nothing less. Pure: no clock, no page.
import {
  FLOOD_CLAIM_MAP,
  type AssistanceState,
  type ClaimMap,
  type ClaimMapRecord,
  type ClaimRunPiece,
  type EvidenceEntry,
  type FloodSeenEnoughHow,
  type NoEvidenceReason,
  type SeenEnoughCondition,
  type StatementCitedEntry,
  type StatementUncitedEntry,
  type StudentEventEntry,
} from "@hazbot/contracts";
import { upgradeEntry } from "../evidence/upgrade";
import { createFloodRunTracker } from "../sims/flooding-model/run-lifecycle";
import type { LiveRead } from "../sims/flooding-model/facts/seen-enough";
import { factsOf } from "./curriculum";
import { FLOOD_LOAD_TABS } from "../sims/flooding-model/load-tabs";
import { revealFor } from "./reveal";
import { deriveSeenEnoughMoments } from "./seen-enough-moments";
import { deriveClaimStates } from "./state";

// ---- Output ------------------------------------------------------------------------------

export type ExposedPiece =
  | { readonly source: "produced"; readonly piece: ClaimRunPiece }
  | {
      readonly source: "seen-enough";
      readonly page: string;
      readonly condition: SeenEnoughCondition;
      readonly how: FloodSeenEnoughHow;
      readonly startedSeq: number;
      readonly run: number | null;
      readonly seq: number;
      readonly courseSeq: number;
      readonly hour: number;
      readonly staleHours: number | null;
      readonly with: readonly number[];
      readonly assistance: AssistanceState;
      readonly supportSeq: number | null;
    };

export const ATTENTION_SIGNALS = ["display-opened", "time-slider", "pause-at-state"] as const;
export type AttentionSignalKind = (typeof ATTENTION_SIGNALS)[number];

export interface AttentionSignal {
  readonly signal: AttentionSignalKind;
  // The student-event.
  readonly seq: number;
  // The run whose window it fell in.
  readonly startedSeq: number;
  // The tab or layer opened; null for the other two.
  readonly which: string | null;
  // The pause's recorded hour; null for the other two.
  readonly hour: number | null;
  readonly assistance: AssistanceState;
  readonly supportSeq: number | null;
}

export interface AttendedPiece {
  readonly exposed: ExposedPiece;
  readonly signals: readonly AttentionSignal[];
}

interface AnswerFields {
  readonly page: string;
  readonly seq: number;
  readonly posedSeq: number;
  readonly response: "agree" | "disagree";
  readonly assistance: AssistanceState;
  readonly supportSeq: number | null;
}

export interface AttestedCompleted extends AnswerFields {
  readonly citedRun: number;
  readonly citedStartedSeq: number;
  // The exposed pieces of the claim that the cited run holds, as they stood before the answer.
  readonly exposed: readonly ExposedPiece[];
}
// Plan 020, unit PA4 (the owner's "2) agree - count and unfinished"): the cited run is UNFINISHED (a `runPoint`: paused
// or cut), so it has no record number; `citedAtSeq` is the cited point.
export interface AttestedUnfinished extends AnswerFields {
  readonly unfinished: true;
  readonly citedStartedSeq: number;
  readonly citedAtSeq: number;
  readonly exposed: readonly ExposedPiece[];
}
export type AttestedPiece = AttestedCompleted | AttestedUnfinished;

export const MISMATCH_WORDS = "cited does not match exposed" as const;

export interface MismatchCompleted extends AnswerFields {
  readonly mismatch: typeof MISMATCH_WORDS;
  readonly citedRun: number;
  // Null when the page has no completed run with that number.
  readonly citedStartedSeq: number | null;
}
// Plan 020, unit PA4: an unfinished run cited that holds no exposed piece of the claim.
export interface MismatchUnfinished extends AnswerFields {
  readonly mismatch: typeof MISMATCH_WORDS;
  readonly unfinished: true;
  readonly citedStartedSeq: number;
  readonly citedAtSeq: number;
}
export type MismatchEntry = MismatchCompleted | MismatchUnfinished;

export interface StatedNothingBehindEntry extends AnswerFields {
  readonly noEvidence: NoEvidenceReason;
}

export interface ClaimTiers {
  readonly id: string;
  // False when the claim's produced pieces cannot be derived (./state.ts: the
  // model cannot show it, or its conditions cannot be read); its exposed tier
  // then holds seen-enough moments only (a claim no run can show has none).
  readonly exposedDerivable: boolean;
  readonly exposed: readonly ExposedPiece[];
  readonly attended: readonly AttendedPiece[];
  readonly attested: readonly AttestedPiece[];
  readonly mismatches: readonly MismatchEntry[];
  readonly statedNothingBehind: readonly StatedNothingBehindEntry[];
}

export interface ClaimTiersResult {
  readonly sim: "flooding-model";
  readonly claims: readonly ClaimTiers[];
}

// The facts the tiers read beside the record: unit F2's live reads (every page).
export interface TiersFacts {
  readonly reads: readonly LiveRead[];
}

// ---- Runs and windows --------------------------------------------------------------------

interface RunSpan {
  readonly page: string;
  readonly startedSeq: number;
  run: number | null;
  closeSeq: number | null;
  windowEnd: number;
}

const RESETS: ReadonlySet<string> = new Set(["SimulationRestarted", "SimulationReloaded", "TopBarReloadButtonClicked"]);
const isReset = (e: StudentEventEntry): boolean =>
  RESETS.has(e.name) || (e.name === "SimulationEnded" && (e.data as { reason?: unknown } | null | undefined)?.reason !== "ByItself");

const loadTab = (page: string): string | null => FLOOD_LOAD_TABS[page] ?? null;

const outcomeHour = (e: StudentEventEntry): number | null => {
  const h = (e.data as { outcome?: { timeInHours?: unknown } } | null | undefined)?.outcome?.timeInHours;
  return typeof h === "number" && Number.isFinite(h) ? h : null;
};

interface RawSignal {
  readonly signal: AttentionSignalKind;
  readonly event: StudentEventEntry;
  readonly which: string | null;
  readonly hour: number | null;
  // For a pause: the run open at the time.
  readonly openRunSeq: number | null;
}

interface RecordScan {
  readonly runs: ReadonlyMap<number, RunSpan>;
  // page -> completed run number -> startedSeq
  readonly completed: ReadonlyMap<string, ReadonlyMap<number, number>>;
  // Every student-event candidate for a signal, in order, with its page.
  readonly candidates: readonly RawSignal[];
}

function scan(entries: readonly EvidenceEntry[]): RecordScan {
  const trackers = new Map<string, ReturnType<typeof createFloodRunTracker>>();
  const trackerOf = (p: string) => {
    let t = trackers.get(p);
    if (t === undefined) trackers.set(p, (t = createFloodRunTracker()));
    return t;
  };
  const runs = new Map<number, RunSpan>();
  const completed = new Map<string, Map<number, number>>();
  const candidates: RawSignal[] = [];
  // Per page: the last run started, to close its window at the next start.
  const lastRun = new Map<string, RunSpan>();
  let visitPage: string | null = null;
  let tab: string | null = null;
  let layer: string | null = null;
  for (const e of entries) {
    if (e.kind === "rung") {
      // A leave: every closed run of the page left whose window is still open ends here.
      if (visitPage !== null) {
        const r = lastRun.get(visitPage);
        if (r && r.closeSeq !== null && r.windowEnd === Number.POSITIVE_INFINITY) r.windowEnd = e.seq;
      }
      visitPage = e.enteredRung;
      tab = loadTab(e.enteredRung);
      layer = null;
      continue;
    }
    // Plan 018, X1 Defect 1: a load of the page reaches every page's lifecycle (run-lifecycle.ts). Plan 018, GF1: a
    // run left open at the load is closed (abandoned) there.
    if (e.kind === "session") {
      for (const t of trackers.values()) {
        const x = t.observeSession?.(e.seq);
        if (x?.kind !== "abandoned") continue;
        const span = runs.get(x.startedSeq);
        if (span) span.closeSeq = e.seq;
      }
    }
    if (e.kind !== "student-event" || e.rung === null) continue;
    const p = e.rung;
    const tracker = trackerOf(p);
    const openBefore = tracker.openSeq;
    const t = tracker.observe(e.name, e.data, e.seq);
    if (t.kind === "started") {
      const prev = lastRun.get(p);
      if (prev && prev.windowEnd > e.seq) prev.windowEnd = e.seq;
      const span: RunSpan = { page: p, startedSeq: t.startedSeq, run: null, closeSeq: null, windowEnd: Number.POSITIVE_INFINITY };
      runs.set(t.startedSeq, span);
      lastRun.set(p, span);
    } else if (t.kind === "completed" || t.kind === "abandoned") {
      const span = runs.get(t.startedSeq);
      if (span) {
        span.closeSeq = e.seq;
        if (t.kind === "completed") {
          const m = completed.get(p) ?? new Map<number, number>();
          completed.set(p, m);
          span.run = m.size + 1;
          m.set(span.run, t.startedSeq);
        }
      }
    }
    if (isReset(e)) {
      // The run on the screen (open, or the last closed one) leaves it.
      const r = lastRun.get(p);
      if (r && r.windowEnd === Number.POSITIVE_INFINITY && e.seq > r.startedSeq) r.windowEnd = e.seq;
    }
    const student = e.actor === "student";
    const value = (e.data as { value?: unknown } | null | undefined)?.value;
    if (e.name === "SidePanelTabChanged" && typeof value === "string") {
      if (student && value !== tab) candidates.push({ signal: "display-opened", event: e, which: value, hour: null, openRunSeq: openBefore });
      tab = value;
    } else if (e.name === "MapLayerChanged" && typeof value === "string" && value !== "") {
      if (student && value !== layer) candidates.push({ signal: "display-opened", event: e, which: `layer:${value}`, hour: null, openRunSeq: openBefore });
      layer = value;
    } else if (e.name === "TimeSliderChanged" && student) {
      candidates.push({ signal: "time-slider", event: e, which: null, hour: null, openRunSeq: openBefore });
    } else if (e.name === "SimulationStopped" && student && openBefore !== null) {
      candidates.push({ signal: "pause-at-state", event: e, which: null, hour: outcomeHour(e), openRunSeq: openBefore });
    }
  }
  return { runs, completed, candidates };
}

// The tabs a claim's reveal reads, as SidePanelTabChanged values, and whether
// it reads the map layer ("maps").
function displaysRead(claim: ClaimMapRecord, all: readonly ClaimMapRecord[]): { tabs: ReadonlySet<string>; layer: boolean } {
  const rv = revealFor(claim, all);
  if ("cannot" in rv) return { tabs: new Set(), layer: false };
  const ds = new Set(rv.reveal.read.map((r) => r.display));
  const tabs = new Set([...ds].filter((d) => d === "graph" || d === "maps" || /^gauge\d$/.test(d)));
  return { tabs, layer: ds.has("maps") };
}

// ---- The fold ----------------------------------------------------------------------------

const piecesRuns = (p: ClaimRunPiece): { startedSeq: number; endedSeq: number }[] =>
  p.kind === "runs" ? p.runs.map((r) => ({ startedSeq: r.startedSeq, endedSeq: r.endedSeq })) : [{ startedSeq: p.run.startedSeq, endedSeq: p.run.endedSeq }];

const stampOf = (e: EvidenceEntry | undefined): { assistance: AssistanceState; supportSeq: number | null } =>
  e && e.kind === "student-event" ? { assistance: e.assistance, supportSeq: e.supportSeq } : { assistance: "unaided", supportSeq: null };

// A run of a piece: its start, the seq at which its state was reached, and whether that was a cut.
interface PieceRun {
  readonly startedSeq: number;
  readonly stateSeq: number;
  readonly cut: boolean;
}

interface Exposure {
  readonly piece: ExposedPiece;
  readonly runs: readonly PieceRun[];
  // The seq from which the piece exists (its last run's state).
  readonly fromSeq: number;
}

const isCited = (e: EvidenceEntry): e is StatementCitedEntry =>
  e.kind === "statement" && (e.response === "agree" || e.response === "disagree") && !("noEvidence" in e) && Array.isArray((e as StatementCitedEntry).evidence) && (e as StatementCitedEntry).evidence.length > 0;
const isUncited = (e: EvidenceEntry): e is StatementUncitedEntry => e.kind === "statement" && (e.response === "agree" || e.response === "disagree") && "noEvidence" in e;

export function deriveClaimTiers(entries0: readonly EvidenceEntry[], map: ClaimMap | null | undefined = FLOOD_CLAIM_MAP, facts?: TiersFacts): ClaimTiersResult | null {
  if (map === null || map === undefined) return null;
  // Plan 019, unit A6: decided by the reading set's facts member (claims/curriculum.ts `factsOf`), not by the key; the
  // error keeps its words (flood is the one simulation with a facts member today).
  const simFacts = factsOf(map.sim);
  if (simFacts === null) throw new Error(`deriveClaimTiers: tiers are flood's; the claim map is of ${map.sim}`);
  const entries = entries0.map(upgradeEntry);
  const states = deriveClaimStates(entries, map)!;
  const reads = facts?.reads ?? simFacts.seenEnough.liveReads(entries, "").reads;
  const moments = deriveSeenEnoughMoments(reads, map);
  const bySeq = new Map(entries.map((e) => [e.seq, e]));
  const rec = scan(entries);

  // The first read of a run meeting a condition: its seq, its first hour, its `how`.
  const firstMeeting = (startedSeq: number, c: SeenEnoughCondition): { seq: number; hour: number; cut: boolean } | null => {
    for (const r of reads) {
      if (r.startedSeq !== startedSeq) continue;
      const i = r.conditions.indexOf(c);
      if (i >= 0) return { seq: r.seq, hour: r.firstHours[i]!, cut: r.how === "cut" };
    }
    return null;
  };

  const claims: ClaimTiers[] = map.claims.map((claim) => {
    const state = states.claims.find((c) => c.id === claim.id)!;
    const exposures: Exposure[] = [];
    if (state.produced.derivable) {
      for (const piece of state.produced.pieces) {
        const rs = piecesRuns(piece).map((r) => ({ startedSeq: r.startedSeq, stateSeq: r.endedSeq, cut: false }));
        exposures.push({ piece: { source: "produced", piece }, runs: rs, fromSeq: Math.max(...rs.map((r) => r.stateSeq)) });
      }
    }
    for (const m of moments) {
      if (m.claim !== claim.id) continue;
      const own: PieceRun = { startedSeq: m.startedSeq, stateSeq: m.seq, cut: m.how === "cut" };
      const others = m.with.map((s) => {
        const f = firstMeeting(s, m.condition);
        return { startedSeq: s, stateSeq: f?.seq ?? m.seq, cut: f?.cut ?? false };
      });
      const piece: ExposedPiece = {
        source: "seen-enough",
        page: m.page,
        condition: m.condition,
        how: m.how,
        startedSeq: m.startedSeq,
        run: m.run,
        seq: m.seq,
        courseSeq: m.courseSeq,
        hour: m.hour,
        staleHours: m.staleHours,
        with: [...m.with],
        ...stampOf(bySeq.get(m.startedSeq)),
      };
      exposures.push({ piece, runs: [own, ...others], fromSeq: m.seq });
    }
    exposures.sort((a, b) => a.fromSeq - b.fromSeq || (a.piece.source === b.piece.source ? 0 : a.piece.source === "produced" ? -1 : 1));

    // Attention.
    const reads0 = displaysRead(claim, map.claims);
    const cond = claim.seenEnough;
    const signalsOf = (pr: PieceRun): AttentionSignal[] => {
      const span = rec.runs.get(pr.startedSeq);
      if (!span) return [];
      const out: AttentionSignal[] = [];
      for (const c of rec.candidates) {
        const e = c.event;
        if (e.rung !== span.page) continue;
        const inWindow = e.seq > span.startedSeq && e.seq < span.windowEnd;
        let ok = false;
        if (c.signal === "display-opened") {
          ok = inWindow && (c.which!.startsWith("layer:") ? reads0.layer : reads0.tabs.has(c.which!));
        } else if (c.signal === "time-slider") {
          ok = inWindow && !pr.cut && e.seq > pr.stateSeq;
        } else if (cond !== undefined && c.openRunSeq === span.startedSeq && c.hour !== null) {
          const f = firstMeeting(span.startedSeq, cond);
          ok = f !== null && c.hour >= f.hour;
        }
        if (ok) out.push({ signal: c.signal, seq: e.seq, startedSeq: span.startedSeq, which: c.which, hour: c.hour, assistance: e.assistance, supportSeq: e.supportSeq });
      }
      return out;
    };
    const attended: AttendedPiece[] = [];
    for (const x of exposures) {
      const seen = new Set<string>();
      const signals = x.runs
        .flatMap(signalsOf)
        .filter((s) => {
          const k = `${s.signal}|${s.seq}|${s.startedSeq}`;
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        })
        .sort((a, b) => a.seq - b.seq || a.startedSeq - b.startedSeq);
      if (signals.length > 0) attended.push({ exposed: x.piece, signals });
    }

    // Attested, mismatches, stated with nothing behind.
    const attested: AttestedPiece[] = [];
    const mismatches: MismatchEntry[] = [];
    const statedNothingBehind: StatedNothingBehindEntry[] = [];
    for (const e of entries) {
      if (e.kind !== "statement" || e.statementId !== claim.id) continue;
      if (isUncited(e)) {
        statedNothingBehind.push({ page: e.rung ?? "", seq: e.seq, posedSeq: e.posedSeq, response: e.response, noEvidence: e.noEvidence, assistance: e.assistance, supportSeq: e.supportSeq });
        continue;
      }
      if (!isCited(e)) continue;
      const page = e.rung ?? "";
      const base: AnswerFields = { page, seq: e.seq, posedSeq: e.posedSeq, response: e.response, assistance: e.assistance, supportSeq: e.supportSeq };
      for (const ref of e.evidence) {
        // Only flood's own runs are read here. Plan 016, unit L6c (b): an `item` reference names a saved item (a
        // companion's run on the companion page), whose tiers are the linked pieces' (claims/linked.ts), not flood's;
        // `graph` and `snapshot` are reserved and carry no run (contracts engine.ts). Plan 020, unit PA4 ("2) agree -
        // count and unfinished"): a `runPoint` (an unfinished run) is read by its start seq, against the exposed
        // pieces that run holds (a seen-enough moment of a paused or cut run is one); marked `unfinished`.
        if (ref.kind === "runPoint") {
          const held = exposures.filter((x) => x.fromSeq < e.seq && x.runs.some((r) => r.startedSeq === ref.startedSeq)).map((x) => x.piece);
          const cited = { unfinished: true as const, citedStartedSeq: ref.startedSeq, citedAtSeq: ref.atSeq };
          if (held.length > 0) attested.push({ ...base, ...cited, exposed: held });
          else mismatches.push({ ...base, mismatch: MISMATCH_WORDS, ...cited });
          continue;
        }
        if (ref.kind !== "run") continue;
        const startedSeq = rec.completed.get(page)?.get(ref.run) ?? null;
        const held = startedSeq === null ? [] : exposures.filter((x) => x.fromSeq < e.seq && x.runs.some((r) => r.startedSeq === startedSeq)).map((x) => x.piece);
        if (startedSeq !== null && held.length > 0) attested.push({ ...base, citedRun: ref.run, citedStartedSeq: startedSeq, exposed: held });
        else mismatches.push({ ...base, mismatch: MISMATCH_WORDS, citedRun: ref.run, citedStartedSeq: startedSeq });
      }
    }

    return {
      id: claim.id,
      exposedDerivable: state.produced.derivable,
      exposed: exposures.map((x) => x.piece),
      attended,
      attested,
      mismatches,
      statedNothingBehind,
    };
  });
  return JSON.parse(JSON.stringify({ sim: "flooding-model", claims })) as ClaimTiersResult;
}
