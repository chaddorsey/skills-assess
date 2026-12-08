// Plan 014, unit T1 (step 1 of the owner's direction of 2026-12-04): flood's
// trigger vocabulary for recorded proposals (contracts FLOOD_PROPOSAL_TRIGGERS).
// `createFloodTriggerReader()` returns a STATEFUL reader: it is shown every
// record entry of a page visit in order and says which trigger, if any, the
// entry is. It keeps flood's run lifecycle (sims/flooding-model/run-lifecycle.ts,
// the same one that numbers the card's runs, features/flood-statement.ts
// floodRunChoices) and the side panel's current tab; a `rung` entry resets
// both (a new page visit). Exactly:
//
//   run-started      a student-event whose flood-lifecycle transition is
//                    `started` (a resume after a pause, and a Start after a
//                    natural end with no Restart, are not runs)
//   run-ended        a student-event whose transition is `completed` (only a
//                    SimulationEnded with reason ByItself while a run is open:
//                    the owner's "natural ends only")
//   setting-changed  a student's (actor "student") RainIntensityUpdated,
//                    StormDurationUpdated or StartingWaterLevelUpdated (the
//                    approved affordance table's `use` events of the three
//                    settings)
//   graph-shown      a student's SidePanelTabChanged whose string `value` is
//                    "graph" and differs from the current tab
//   tab-shown        the same for any other string value (gauge1..gauge3, maps)
//   map-layer-shown  a student's MapLayerChanged with a non-empty string value
//   levee-added      a student's LeveeAdded
//   thinking-saved   a `thinking` entry (flood's words box, plan 011 F8)
//
// The current tab starts unknown at each page visit and is set by EVERY
// SidePanelTabChanged with a string value, whoever caused it (the consulted
// fold's rule, sims/flooding-model/facts/consulted.ts). The run triggers
// follow the lifecycle over every student-event, whoever caused it, as the
// card's run numbering does; so "run-ended index n" is "run n completed".
// Pure: no clock, no DOM.
//
// Plan 018, unit F2 (design section 4 item 6, "one meaning of a visit"): the
// run lifecycle follows the facts' rule for a leave and a return. Before F2 a
// `rung` entry gave the reader a fresh lifecycle; the facts fold
// (sims/flooding-model/facts/fold.ts) reads each page's student-events as one
// stream across all its visits, so a run left open on a page was still open on
// return there, and a Start on return was a resume. Now the reader keeps one
// lifecycle PER PAGE (keyed by the `rung` entry's `enteredRung`), carried
// across visits: a `rung` entry switches to that page's lifecycle (a fresh one
// on a first visit). The current tab still starts unknown at each visit
// (unchanged). Plan 014's literal counts (flood-triggers.test.ts) are
// unchanged: each of its visits is a page's first.
//
// Plan 018, unit T1 (design section 7, "New triggers"; the owner's answer D11,
// approved as named): with the option `scaffold: true` the reader also fires
// the scaffolding's triggers (contracts FLOOD_SCAFFOLD_TRIGGERS). Without the
// option nothing below runs: `createFloodTriggerReader()` is the reader above,
// unchanged. With it, `readAll(e)` returns every trigger the entry is, each
// with what it carries, in this order: the plan 014 trigger (exactly as the
// plain reader gives it), then the scaffolding's; `read(e)` returns the first
// one's name (call one or the other per entry: both advance the same state).
// The two kinds never fire on the same entry. Exactly:
//
//   seen-enough       a `time-course` entry whose read makes one or more
//                     seen-enough moments (plan 018 F2: claims/seen-enough-moments.ts,
//                     reached through the flood snapshot builder with
//                     `tiers: true`, the one door to src/claims this folder
//                     may use, claims/unchanged.test.ts): ONE trigger per
//                     moment, carrying it (claim, condition, run, how, hour,
//                     staleHours, with), in the moments' order. The moment
//                     is as the record stood at that entry: its `run` is null
//                     for a run not yet ended (a pause read), where the
//                     snapshot read later gives the run's number once it has
//                     ended (F2: "every read takes the run's number as the
//                     record has it"). So a natural
//                     end that meets a condition fires `run-ended` (on its
//                     SimulationEnded) and then `seen-enough` with how
//                     "natural end" (on the time-course entry the page writes
//                     after it). Only records with time-course entries (the
//                     page's `facts=1`, and `tiers=1` for pauses and cuts)
//                     can fire it; never from elapsed time.
//   run-cut           a student-event whose flood-lifecycle transition is
//                     `abandoned` (Restart or Reload while a run was open),
//                     carrying the run's start and `conditionsMet`: the
//                     conditions the run's reads ALREADY in the record met (a
//                     pause read). The cut's own kept series is written by
//                     the page after the cut entry (features/flood-facts.ts),
//                     so what it meets arrives on the next entries as
//                     `seen-enough` with how "cut" (and in the snapshot's
//                     reads); a reader of `run-cut` that needs "no condition
//                     met" must also look there.
//   paused-past-peak  a `time-course` entry with `readAt: "pause"` whose read
//                     meets condition A, past the flood's peak (B, D and E
//                     each require A, so any of them implies it; C and
//                     water-table-at-surface alone do not), carrying the
//                     pause's seq, the run's start, the read's hour and its
//                     conditions. The plan's E2 harness counted pauses with A
//                     (`e2-offline.test.ts`, `p.seen.A`); the design's "a pause
//                     while a condition holds" is read as that. One per pause
//                     read: the page writes no read at a pause that adds no
//                     hour (F2), so such a pause fires nothing. After
//                     `seen-enough` on the same entry.
//   stance-given      a `statement` answer (any response: agree or disagree,
//                     cited or not (plan 018 I1's uncited answer is the
//                     evidence request's reply), wonder, opinion; a posing,
//                     with response null, is not), or an `opening` answer to
//                     the system-view question (`questionId` "connect"),
//                     whoever's stamp it carries.
//   page-left         a `rung` entry while a visit is open (any page, the
//                     same page included), carrying the page left and that
//                     visit's facts and run left open, if any, as the facts
//                     give them (F2's `visits` and `leftOpen` for that page).
//                     Fires before page-entered. The last visit of a record
//                     has no `rung` after it, so it never fires for it.
//   page-entered      every `rung` entry, carrying the page and the visit's
//                     number on it (1 for the first).
//   returned          a `rung` entry whose visit number is 2 or more, carrying
//                     the run left open at the last leave of that page (null
//                     if none). After page-entered.
//
// The reader keeps every entry it is shown and derives the facts from them
// (pure: the same entries in the same order give the same triggers). It knows
// only what it was shown: a reader started at a later `rung` entry (the
// recorded proposer replays from the last one) numbers visits from there.
// Nothing here reads levee state, so the open page's rule that a
// `TimePeriodChanged` clears levees (plan 018, "Amendment 2026-12-05 (P2)",
// item 4) has nothing to clear here.
import {
  FLOOD_SEEN_ENOUGH_CONDITIONS,
  type EvidenceEntry,
  type FloodLeftOpenFacts,
  type FloodProposalTrigger,
  type FloodScaffoldTrigger,
  type FloodSeenEnough,
  type FloodSeenEnoughMoment,
  type FloodVisitFacts,
  type SeenEnoughCondition,
  type SimRunTracker,
  type StatementResponse,
} from "@hazbot/contracts";
import { buildFloodSnapshot } from "../../sims/flooding-model/facts/snapshot";
import { createFloodRunTracker } from "../../sims/flooding-model/run-lifecycle";

export interface FloodTriggerReader {
  read(e: EvidenceEntry): FloodProposalTrigger | null;
}

const SETTINGS: ReadonlySet<string> = new Set(["RainIntensityUpdated", "StormDurationUpdated", "StartingWaterLevelUpdated"]);

function createPlainFloodTriggerReader(): FloodTriggerReader {
  // Plan 018, F2: one lifecycle per page, carried across visits (the header).
  // Entries read before any `rung` entry share the lifecycle under `null`.
  const trackers = new Map<string | null, SimRunTracker>();
  const trackerOf = (page: string | null): SimRunTracker => {
    let t = trackers.get(page);
    if (t === undefined) trackers.set(page, (t = createFloodRunTracker()));
    return t;
  };
  let tracker: SimRunTracker = trackerOf(null);
  let tab: string | null = null;
  return {
    read(e) {
      if (e.kind === "rung") {
        tracker = trackerOf(e.enteredRung);
        tab = null;
        return null;
      }
      if (e.kind === "thinking") return "thinking-saved";
      // Plan 018, X1 Defect 1: a load of the page reaches every page's lifecycle (run-lifecycle.ts).
      if (e.kind === "session") for (const t of trackers.values()) t.observeSession?.(e.seq);
      if (e.kind !== "student-event") return null;
      const t = tracker.observe(e.name, e.data, e.seq);
      if (t.kind === "started") return "run-started";
      if (t.kind === "completed") return "run-ended";
      const student = e.actor === "student";
      const value = (e.data as { value?: unknown } | null | undefined)?.value;
      if (e.name === "SidePanelTabChanged") {
        if (typeof value !== "string") return null;
        const changed = value !== tab;
        tab = value;
        if (!student || !changed) return null;
        return value === "graph" ? "graph-shown" : "tab-shown";
      }
      if (!student) return null;
      if (SETTINGS.has(e.name)) return "setting-changed";
      if (e.name === "MapLayerChanged") return typeof value === "string" && value !== "" ? "map-layer-shown" : null;
      if (e.name === "LeveeAdded") return "levee-added";
      return null;
    },
  };
}

// ---- Plan 018, unit T1: the scaffolding's triggers (the header).

// The seven, each with what it carries. `seq` is the entry that fired it.
export type FloodScaffoldFired =
  | { readonly trigger: "seen-enough"; readonly seq: number; readonly page: string; readonly moment: FloodSeenEnoughMoment }
  | { readonly trigger: "run-cut"; readonly seq: number; readonly startedSeq: number; readonly conditionsMet: readonly SeenEnoughCondition[] }
  | {
      readonly trigger: "paused-past-peak";
      readonly seq: number;
      readonly pauseSeq: number;
      readonly startedSeq: number;
      readonly hour: number;
      readonly conditions: readonly SeenEnoughCondition[];
    }
  | {
      readonly trigger: "stance-given";
      readonly seq: number;
      readonly source: "statement";
      readonly statementId: string;
      readonly posedSeq: number;
      readonly response: StatementResponse;
    }
  | { readonly trigger: "stance-given"; readonly seq: number; readonly source: "opening"; readonly questionId: "connect" }
  | { readonly trigger: "page-left"; readonly seq: number; readonly page: string; readonly visit: FloodVisitFacts | null; readonly leftOpen: FloodLeftOpenFacts | null }
  | { readonly trigger: "page-entered"; readonly seq: number; readonly page: string; readonly visit: number }
  | { readonly trigger: "returned"; readonly seq: number; readonly page: string; readonly visit: number; readonly leftOpen: FloodLeftOpenFacts | null };

export type FloodTriggerFired = { readonly trigger: FloodProposalTrigger; readonly seq: number } | FloodScaffoldFired;

export interface FloodScaffoldTriggerReader {
  // The first trigger readAll(e) would return, by name.
  read(e: EvidenceEntry): FloodProposalTrigger | FloodScaffoldTrigger | null;
  readAll(e: EvidenceEntry): readonly FloodTriggerFired[];
}

export interface FloodScaffoldOptions {
  readonly scaffold: true;
  // The live facts of a page (F2). Default: the flood snapshot's `seenEnough`
  // part (buildFloodSnapshot with `tiers: true`). Tests may pass their own.
  readonly seenEnough?: (entries: readonly EvidenceEntry[], page: string) => FloodSeenEnough;
}

const snapshotSeenEnough = (entries: readonly EvidenceEntry[], page: string): FloodSeenEnough => buildFloodSnapshot(entries, page, undefined, { tiers: true }).seenEnough!;

export function createFloodTriggerReader(): FloodTriggerReader;
export function createFloodTriggerReader(opts: FloodScaffoldOptions): FloodScaffoldTriggerReader;
export function createFloodTriggerReader(opts?: FloodScaffoldOptions): FloodTriggerReader | FloodScaffoldTriggerReader {
  const plain = createPlainFloodTriggerReader();
  if (opts?.scaffold !== true) return plain;
  const facts = opts.seenEnough ?? snapshotSeenEnough;
  const seen: EvidenceEntry[] = [];
  // The same per-page lifecycle rule as the plain reader (F2's visit rule), kept
  // here only to see the `abandoned` transition, which the plain reader drops.
  const trackers = new Map<string | null, SimRunTracker>();
  const trackerOf = (page: string | null): SimRunTracker => {
    let t = trackers.get(page);
    if (t === undefined) trackers.set(page, (t = createFloodRunTracker()));
    return t;
  };
  let tracker: SimRunTracker = trackerOf(null);
  let page: string | null = null;
  const visits = new Map<string, number>();
  const lastLeftOpen = new Map<string, FloodLeftOpenFacts | null>();

  const scaffold = (e: EvidenceEntry): FloodScaffoldFired[] => {
    if (e.kind === "rung") {
      const out: FloodScaffoldFired[] = [];
      if (page !== null) {
        const f = facts(seen, page);
        const leftOpen = f.leftOpen.find((l) => l.leftSeq === e.seq) ?? null;
        lastLeftOpen.set(page, leftOpen);
        out.push({ trigger: "page-left", seq: e.seq, page, visit: f.visits.find((v) => v.leftSeq === e.seq) ?? null, leftOpen });
      }
      page = e.enteredRung;
      tracker = trackerOf(page);
      const n = (visits.get(page) ?? 0) + 1;
      visits.set(page, n);
      out.push({ trigger: "page-entered", seq: e.seq, page, visit: n });
      if (n >= 2) out.push({ trigger: "returned", seq: e.seq, page, visit: n, leftOpen: lastLeftOpen.get(page) ?? null });
      return out;
    }
    // X1 Defect 1, as the plain reader. Plan 018, GF1: a run open at a load is abandoned there, but a load is not the
    // student's cut: it fires no `run-cut` (the visit's leave reads it as left open, seen-enough.ts).
    if (e.kind === "session") for (const t of trackers.values()) t.observeSession?.(e.seq);
    if (e.kind === "student-event") {
      const t = tracker.observe(e.name, e.data, e.seq);
      if (t.kind !== "abandoned") return [];
      const p = e.rung ?? page;
      const met = new Set(p === null ? [] : facts(seen, p).reads.filter((r) => r.startedSeq === t.startedSeq && r.courseSeq < e.seq).flatMap((r) => r.conditions));
      return [{ trigger: "run-cut", seq: e.seq, startedSeq: t.startedSeq, conditionsMet: FLOOD_SEEN_ENOUGH_CONDITIONS.filter((c) => met.has(c)) }];
    }
    // Plan 016, unit L4: flood's series only (a Lab read is `sim: "lab"`).
    if (e.kind === "time-course" && e.sim !== "lab") {
      const p = e.rung ?? page;
      if (p === null) return [];
      const f = facts(seen, p);
      const out: FloodScaffoldFired[] = f.moments.filter((m) => m.courseSeq === e.seq).map((moment) => ({ trigger: "seen-enough", seq: e.seq, page: p, moment }));
      const r = f.reads.find((x) => x.courseSeq === e.seq);
      if (e.readAt === "pause" && r !== undefined && r.conditions.includes("A")) {
        out.push({ trigger: "paused-past-peak", seq: e.seq, pauseSeq: r.seq, startedSeq: r.startedSeq, hour: r.hour, conditions: r.conditions });
      }
      return out;
    }
    if (e.kind === "statement" && e.response !== null) {
      return [{ trigger: "stance-given", seq: e.seq, source: "statement", statementId: e.statementId, posedSeq: e.posedSeq, response: e.response }];
    }
    if (e.kind === "opening" && e.phase === "answer" && e.questionId === "connect") {
      return [{ trigger: "stance-given", seq: e.seq, source: "opening", questionId: "connect" }];
    }
    return [];
  };

  const readAll = (e: EvidenceEntry): FloodTriggerFired[] => {
    seen.push(e);
    const first = plain.read(e);
    const rest = scaffold(e);
    return first === null ? rest : [{ trigger: first, seq: e.seq }, ...rest];
  };
  return {
    readAll,
    read: (e) => readAll(e)[0]?.trigger ?? null,
  };
}
