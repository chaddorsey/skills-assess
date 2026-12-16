// The simulation adapter (plan 004, unit S1; K3, K4, K5, K6, K7). One adapter
// per simulation, keyed by its entry name in `upstream.lock.json`; the
// registry is `apps/activity/src/sims/index.ts`, and each implementation is
// `apps/activity/src/sims/<key>/adapter.ts`.
//
// Contracts holds types and constant tables only (K4): this file declares the
// shape and nothing that runs. A member whose type lives in the app or in
// `@hazbot/sim-host` is left open here, through the `SimParts` parameter, so
// that contracts imports neither.
//
// Optional capabilities are absent, not stubbed (K7): where an optional member
// is missing, a consumer refuses the action that needs it with a reason.
//
// Later units may amend this file and must record why (plan 004, amendment 68).

import type { Source } from "./actions";
import type { Curriculum } from "./curriculum";
import type { EvidenceEntry } from "./evidence";
import type { DisplayMark } from "./marks";

// ---- Vocabulary (K3) --------------------------------------------------------

// How an anchor is found inside the simulation's frame. Flood's tabs carry no
// test id (FLOOD §5), so an anchor may also be a CSS selector, or a role plus
// visible text.
export type AnchorLocator =
  | { readonly by: "testId"; readonly testId: string }
  | { readonly by: "css"; readonly selector: string }
  | { readonly by: "role"; readonly role: string; readonly text: string };

// One simulation's closed lists: its anchors (id -> locator), its region names
// and its graph series. Plain strings here; the shared unions are in
// `actions.ts` (K3). The validator, the script parser, the schema builder and
// the bridge are each given one of these (S7).
//
// S7 added the two optional fields (plan 004, amendment 90(d)), because two
// action parameters name a list that is not among the three above:
//  - `gateAnchors`: the anchors `cover`, `uncover`, `hold` and `operate` may
//    name (the `anchor` parameter kind). Wildfire's are Concord's ten, a
//    subset of its anchors; `name` is how a rejection names them ("Concord's
//    ten anchors"). Absent: no anchor may be gated.
//  - `predicates`: the names a hold's `until` and a script's `wait for` / `on`
//    may use (the `predicate` parameter kind). Absent: none.
// Both are optional so that a simulation without gates or predicates (flood,
// Connected Bio) need not say so.
export interface SimVocabulary {
  readonly anchors: { readonly [id: string]: AnchorLocator };
  readonly regions: readonly string[];
  readonly graphSeries: readonly string[];
  readonly gateAnchors?: { readonly ids: readonly string[]; readonly name: string };
  readonly predicates?: readonly string[];
}

// ---- Pages ------------------------------------------------------------------

// One curriculum page that embeds the simulation. Wildfire's pages are its
// rungs (`Rung` satisfies this). `params` are the embed's parameters as parsed
// key and value pairs; a value need not be a string (Connected Bio's page
// parameter is JSON).
export interface SimPage {
  readonly id: string;
  readonly title: string;
  readonly params: { readonly [key: string]: unknown };
}

export interface SimPages<P extends SimPage = SimPage> {
  // In the curriculum's order. The first is the default page (K8).
  readonly list: readonly P[];
  // The simulation's query string for a page, without the leading "?".
  query(page: P): string;
  // Plan 018, unit P2: pages that exist only behind a page switch (off by
  // default). A page here is found by `page=<id>` only when the URL also carries
  // `<param>=1`; it is never the default page and never in `list`, so every
  // reader of the curriculum's pages sees exactly `list`. `query` is called on
  // it too, and reads only its `params`.
  readonly behindSwitch?: readonly SimSwitchedPage[];
  // Plan 020, unit PA3: page ids no longer served, each -> the page in `list` that now serves it (a combined page).
  // `page=<retired>` loads the survivor, and a reader that names a stored record's page (a saved run's label) reads
  // the survivor's row. Absent: no page is retired.
  readonly retired?: { readonly [retiredId: string]: string };
  // Plan 031, unit S (S3; docs/completion/031-S.md): the page an address that names none opens, when it is not the
  // first of `list` (Evolution Readiness lists plan 022's 24 bare model pages before its curriculum's pages, so its
  // first listed page has no opening and no tour). Must be the id of a page in `list`. Absent: the first of `list`.
  readonly first?: string;
}

// Plan 031, unit S (S4; docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "Iteration 8", "Unit
// S"; docs/completion/031-S.md): a TOUR CUE. On `page`, with tour=1, the script `script` (one of the simulation's
// `scripts`, wordless but for the page's caption and first-encounter words, as a page tour) is played once the student
// has done `count.event` `count.n` times in this page visit, counted from the simulation's own logged events: an event
// in `resetBy` sets the count back to 0, one in `cancelBy` ends the cue for the visit (nothing is shown). It is not armed
// at all when the record already holds a student event named in `notAfter`. Its last stop stands (its ring, Hazbot's
// point, its words) until the student's next act on the simulation, as a page tour that ends on Play does.
// Plan 031, unit V (V4; docs/completion/031-V.md): `count` may instead be `{ runCloses: n }`: the n-th close of a run in the
// page visit, read by the simulation's own run lifecycle (`runLifecycle`: a run completed, or cut by the student; the same
// close the intro save nudge was raised at), from the visit's own events. And `notArmedWhen`, when given: the cue is not
// armed when it returns true for the record at the page's entry (a reading of the record the event names alone cannot
// give, such as "this record already saw the cue's words" or "a run of this page has already closed").
// Plan 031, unit W (W1, W2; docs/completion/031-W.md): a run-closes count may also name
//  - `only: "completed"`: the n-th close must be a run that ended by itself; if it was cut (abandoned), the cue ends for the
//    visit unplayed (wildfire's Restart stop: skipped when the student cuts the first run short);
//  - `then`: once the n-th close has come, the cue is played at the next event named here (the event right after the
//    closing one included), not at the close itself (wildfire's Setup stop: at the Restart or Clear All after the first
//    run, once the simulation has enabled Setup again).
// Absent: played at the n-th close, of either kind, as in unit V.
export interface SimTourCue {
  readonly page: string;
  readonly script: string;
  readonly count:
    | { readonly event: string; readonly n: number }
    | { readonly runCloses: number; readonly only?: "completed"; readonly then?: readonly string[] };
  readonly resetBy: readonly string[];
  readonly cancelBy: readonly string[];
  readonly notAfter: readonly string[];
  readonly notArmedWhen?: (entries: readonly EvidenceEntry[], page: string) => boolean;
}

// Plan 018, unit P2: one page behind a switch (see `SimPages.behindSwitch`).
export interface SimSwitchedPage {
  // The URL parameter that must equal "1" for the page to exist.
  readonly param: string;
  readonly page: SimPage;
}

// ---- Layout -----------------------------------------------------------------

// The side panel, where the simulation has one: wildfire's graph panel slides
// in from the right; flood's tabbed panel does not slide.
export interface SimPanel {
  readonly slides: boolean;
  // Anchor ids, each one in the simulation's own vocabulary (K3).
  readonly panelAnchor: string;
  readonly tabAnchor: string | null;
}

// What the page surface needs to know about where the simulation's controls
// sit. Standing rules are behaviour and live in the app, which may extend this
// type through `SimParts["layout"]`.
export interface SimLayout {
  // Anchor ids of the controls in the simulation's bottom bar.
  readonly barControls: readonly string[];
  readonly panel: SimPanel | null;
}

// ---- Runs (K5, K6) ----------------------------------------------------------

// What one observed event did to the run in progress. `startedSeq` is the seq
// of the entry that opened the run.
export type SimRunTransition =
  | { readonly kind: "none" }
  | { readonly kind: "started"; readonly startedSeq: number }
  | { readonly kind: "completed"; readonly startedSeq: number }
  | { readonly kind: "abandoned"; readonly startedSeq: number };

export interface SimRunTracker {
  // `seq` is the seq of the evidence entry that carries the event.
  observe(name: string, data: unknown, seq: number): SimRunTransition;
  // The seq that opened the run in progress, or null when none is open.
  readonly openSeq: number | null;
  // Optional (plan 018, X1 Defect 1): the activity's page was loaded, a `session` entry with seq `seq`. The
  // simulation's frame starts afresh at a load. A tracker without it ignores loads (wildfire's). Plan 018, GF1
  // (owner's G1-15): a run open at the load is abandoned there, and the transition says so (`abandoned`, else `none`).
  observeSession?(seq: number): SimRunTransition;
}

// A tracker holds state, so the adapter hands out a fresh one per derivation.
export interface SimRunLifecycle {
  create(): SimRunTracker;
}

// The generic core of a completed run (K5): ordinal, page id, start and end
// seqs, and the actions dispatched toward the student while it was open.
export interface SimRunCore {
  readonly run: number;
  readonly rung: string | null;
  readonly startedSeq: number;
  readonly endedSeq: number;
  readonly supports: readonly { readonly seq: number; readonly source: Source; readonly type: string }[];
}

// ---- The run's phase (plan 005, unit V1; K5, K6, owner's answer B5) ---------
//
// Plan 004 left "paused and resumed transitions" to plan 005. The phase is a
// fold supplied by an adapter as the optional member `runPhase`; wildfire's is
// `apps/activity/src/sims/wildfire-model/run-lifecycle.ts`. It is fed the
// record's stream events in order, the simulation's handshakes (`hello`,
// which are not in the record), the page changes (`rung` entries) and the
// page's own loads (`session` entries).
//
// `saveable` is the save window (K6 as amended by 74 and B5): the run that can
// be saved now. While a run is open it is that run; after it ends (completed
// or abandoned) it stays that run until the next run starts, the page changes
// or the page loads, whichever is first. A handshake makes the phase `idle`
// but does not close the window.
export type SimRunPhaseName = "idle" | "running" | "paused" | "ended";

export interface SimSaveWindow {
  readonly startedSeq: number;
  // The entry that ended the run; null while it is open (or when its
  // document went away without an end).
  readonly endedSeq: number | null;
  readonly ended: "completed" | "abandoned" | null;
}

export interface SimRunPhase {
  readonly phase: SimRunPhaseName;
  // The run the phase is about: open (running, paused) or just ended. Null
  // when idle.
  readonly startedSeq: number | null;
  // Paused only: the entry that began the pause (a moment's identity, K2).
  readonly pausedSeq: number | null;
  // Ended only.
  readonly ended: "completed" | "abandoned" | null;
  readonly saveable: SimSaveWindow | null;
}

export interface SimRunPhaseTracker {
  // A stream event as the record holds it; `seq` is its entry's seq.
  observe(name: string, data: unknown, seq: number): SimRunPhase;
  // The simulation said hello (a new document, or a second hello of one).
  handshake(): SimRunPhase;
  // A `rung` entry: the page changed.
  pageChanged(): SimRunPhase;
  // A `session` entry: the page itself was loaded again.
  newSession(): SimRunPhase;
  readonly current: SimRunPhase;
}

export interface SimRunPhases {
  create(): SimRunPhaseTracker;
}

// One line of a run as the inspector shows it.
export interface SimRunLine {
  readonly label: string;
  readonly value: string;
}

// Per-simulation run data (K5). Wildfire's serialiser keeps its current key
// order, so `evidence-two-runs.runs.json` keeps its bytes.
export interface SimRunData<Setup = unknown, Outcome = unknown, Run = unknown> {
  readSetup(startData: unknown): Setup;
  readOutcome(endData: unknown): Outcome;
  record(core: SimRunCore, setup: Setup, outcome: Outcome): Run;
  serialise(runs: readonly Run[]): string;
  format(run: Run): readonly SimRunLine[];
}

// ---- Scripts ----------------------------------------------------------------

// Authored scripts, by name: each value is a script's source text.
export interface SimScripts {
  readonly [name: string]: string;
}

// ---- The adapter ------------------------------------------------------------

// The types of the members that live outside contracts. A simulation's adapter
// narrows them; the defaults leave them open.
export interface SimParts {
  readonly page: SimPage;
  readonly layout: SimLayout;
  readonly runData: SimRunData<unknown, unknown, unknown>;
  // Series geometry on screen (sim-host). Separate from graphControl (K7).
  readonly graphRead: unknown;
  // Open, range, halo and echo events (wildfire only).
  readonly graphControl: unknown;
  // Locate a region by name (wildfire cells; flood gauges).
  readonly regions: unknown;
  readonly highlight: unknown;
  readonly camera: unknown;
  // Implementations of the hold and wait predicates.
  readonly predicates: unknown;
  // Wildfire only: the existing pedagogical engine, unchanged (K1).
  readonly engine: unknown;
  // Plan 005, K8 (amendment of this file, plan 004 amendment 68): what takes
  // a picture of the simulation and reads its state for a saved item. Its
  // type lives in sim-host's bridge (plan 005, V2).
  readonly runCapture: unknown;
  // Plan 018, unit RR1: the simulation's saved-runs and replay member (how a
  // run read through `runCapture` is stored, unpacked, replayed, digested and
  // shown on a shelf card). Its type lives in apps/activity
  // (`src/evidence/run-record.ts`, `SimRunRecord`); the bridge checks its shape
  // (sim-host `bridgeParts`).
  readonly runRecord: unknown;
  // Plan 019, unit A1: the simulation's facts member (`SimFacts`), narrowed by an adapter that declares one.
  readonly facts: SimFacts;
}

// ---- Plan 019, unit A1: the generalized API's simulation members (section 3.2, S8, S9, S11) ----------------------
//
// Checked, as `bridgeParts` checks the bridge's members, by apps/activity/src/curricula/parts.ts `simParts`: absent,
// the features that need them are off on that page; present and malformed, a stated start-up error naming the
// simulation and the member.

// S8: the simulation's facts, read from the record. `fold` gives the page's facts (settings per run, visits, the run's
// state at a pause, seen-enough moments with their condition; the shape is the simulation's own, `F`); `runOpen`
// whether a run is open now. The optional members are what some simulations can read and others cannot.
export interface SimFacts<F = unknown> {
  fold(entries: readonly EvidenceEntry[], page: string): F;
  runOpen(entries: readonly EvidenceEntry[]): boolean;
  // A run paused past the peak of its outcome (flood's D8).
  pausedPastPeak?(entries: readonly EvidenceEntry[]): boolean;
  // Seen-enough moments and an in-frame series reader: their types live in the app (left open here).
  readonly seenEnough?: unknown;
  readonly series?: unknown;
}

// S9: the settings and outcomes a sentence starter can name, by id. Each variable is tied to the setting id the
// simulation's facts read. The words a student reads are the curriculum's (`Curriculum.starters`), never these ids.
export interface StarterVocabulary {
  readonly variables: readonly { readonly id: string; readonly setting: string }[];
  readonly outcomes: readonly string[];
  readonly directions: readonly string[];
}

// Members, by name, are those of K7 and the design sketch. Not members (S1):
// frame vocabulary and thinking words, observables and noticing, ladder
// targets, policy and words, and the engine's inquiry type, rule-set id,
// comparisons, fair test and run coding (AUDIT §2 rows 6, 7, 13, and the
// engine parts of rows 2, 3 and 5). Those stay inside `engine`.
export interface SimAdapter<T extends SimParts = SimParts> {
  // The entry name in `upstream.lock.json`.
  readonly key: string;
  // The iframe's title.
  readonly title: string;
  // The interactive's name in the LARA `initInteractive` message.
  readonly interactiveName: string;
  readonly vocabulary: SimVocabulary;
  readonly pages: SimPages<T["page"]>;
  readonly layout: T["layout"];
  readonly runLifecycle?: SimRunLifecycle;
  readonly runData?: T["runData"];
  readonly graphRead?: T["graphRead"];
  readonly graphControl?: T["graphControl"];
  readonly regions?: T["regions"];
  readonly highlight?: T["highlight"];
  readonly camera?: T["camera"];
  readonly predicates?: T["predicates"];
  readonly scripts?: SimScripts;
  readonly engine?: T["engine"];
  // Plan 005, unit V1 (K5, K8): both optional, so an adapter written without
  // them still type-checks. Absent: nothing can be saved on that simulation.
  readonly runPhase?: SimRunPhases;
  readonly runCapture?: T["runCapture"];
  // Plan 018, unit RR1: optional. Saved runs, the shelf and the replay viewer
  // mount on a page whose simulation declares it (with `runPhase`).
  readonly runRecord?: T["runRecord"];
  // Plan 019, unit A1 (section 3.2, S11): the curriculum this simulation's pages belong to. Two simulations may name
  // one curriculum (flood and the Lab model both name `geo-flood-678`).
  readonly curriculum?: Curriculum;
  // Plan 019, unit A1 (S8, S9): optional; absent until a unit declares them.
  readonly facts?: T["facts"];
  readonly starterVocabulary?: StarterVocabulary;
  // Plan 019, unit M2 (the owner's G2 mark 3c, 2026-12-07): the simulation's logged events that are the student acting
  // on it, besides every press (an event named `…Clicked`). A tour (apps/activity/src/features/tour.ts) stops at the
  // first. Each simulation declares its own (wildfire WILDFIRE_STUDENT_ACTS, flood FLOOD_STUDENT_ACTS, the Lab
  // LAB_STUDENT_ACTS). Absent: WILDFIRE_STUDENT_ACTS, the one list every simulation used before M2.
  readonly studentActs?: readonly string[];
  // Plan 031, unit S (S4; docs/completion/031-S.md): tour cues, a page tour's stop played later, when the simulation's
  // own events say the moment has come (apps/activity/src/features/tour.ts). Absent: none.
  readonly tourCues?: readonly SimTourCue[];
  // Plan 019, unit W1m (the owner's "all recommendations", 2026-12-07, item 4): the simulation's display marks, wordless
  // points and keys (contracts marks.ts), read by apps/activity/src/features/marks.ts behind glosses=1. Absent: none.
  readonly marks?: readonly DisplayMark[];
}
