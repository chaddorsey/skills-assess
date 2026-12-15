// Plan 005, unit V2: save a run or a paused moment, the shelf, and its cards
// (R1, R2, R4–R10, R26, R28; R3 as amended by 74 and the owner's B5; K6, K7,
// K8). Mounted only with `engine=causal` (B7, main.ts), and only for a
// simulation whose adapter has a run phase (`runPhase`); without it nothing
// of this exists.
//
// What the STUDENT does here, and nothing else does:
//  - "Save this run": while a run is running or paused, and after it ends
//    until the next run starts or the page changes (the save window, V1's
//    `runPhase`; amendment 74, B5). "Save this moment": while paused.
//  - Open a card (a <details>), and "Remove from shelf" (an `unsaved` entry;
//    both entries stay, content is kept).
// Neither Hazbot nor the page saves or removes anything (R6), and this module
// dispatches no action. Nothing reacts to a save (R21) EXCEPT, only with the
// switch intro=1 (in flood's and evo's defaults profiles since plan 030 EA; intro=0 turns it off), the two uses plan 030 lifts it for
// (docs/plans/2026-12-10-030-intro-triads-investigation.md, "Owner's answers",
// B9 Q11, 2026-12-10): the intro save point (R-intro-save) is dropped by a
// save and not raised once the page has one, and the intro triad is raised,
// selected and posed after a save, chosen by the saved run (evidence/
// intro-sequence.ts; engine/external/flood-situations.ts). No other policy
// row, prompt or engine rule reads these entries.
//
// The picture (K7, V0's method; packages/sim-host/src/bridge/capture.ts) is
// taken from a task: when a run ends by itself (the `SimulationEnded` entry,
// appended from the host's message handler), when a pause begins (the
// `SimulationStopped` entry), or at the press while a run is open. A
// finished run's picture and end state are held in memory for its window
// (K6), so a run saved after Restart and Setup still shows how it ended; a
// page reload loses them, and the window with them.
//
// The end state (K8): the host reports each state with the end events before
// it; `pairState` (evidence/saved.ts) names the run that sent it. It is kept
// for a run that started in this page load only: a run left open by a reload
// sent nothing this load can trust, and its card says it stopped early.
//
// Layout (index.html `.saved-runs`): our page's own column, in the strip
// right of Hazbot's home (grid column 1, row 1, bottom), OUTSIDE the thinking
// region (so that region's controls and rectangle are unchanged, as plan 009
// M5 kept them), clear of the "Next page" control and "Back to my view" (row
// 2) and never over the simulation's frame. No text input, except a card's
// note field (plan 019, N1, below).
//
// Plan 005, unit V7 (K9, K11, K12): a save also reads the simulation's run
// record through the bridge (`bridge.run`, patch 0005) and, when K12 is met,
// stores it as the item's `replay` piece with the page's simulation
// parameters, the build and the digest of the model state; the `saved`
// entry says reproducible, or the first reason it is not. A run saved while
// it is open is stored as far as it has gone, and its piece is completed when
// it ends (by itself or by Restart: the simulation keeps the record until the
// next run's engine is created). `__hazbot.savedRuns.checkReplay` replays an
// item in a second frame, with no viewer, and compares digests: the headless
// check V7 asks for. It drives only that second frame, never the live one.
//
// Plan 018, unit RR1: everything simulation-specific here (the run record's
// packing and K12, the digest, the replay frame's query, the card's setup,
// outcome and graph, the run ordinals) comes from the simulation's
// `runRecord` member and run lifecycle (features/run-record.ts); this file
// imports nothing of any one simulation. Mounted for any simulation whose
// adapter declares the member and a run phase (main.ts says where). The card
// words (`burnedWords`, `windWords`, `zoneWords`, `outcomeOf`, the graph
// readers) are wildfire's; they live in evidence/run-card.ts, which imports
// nothing that reaches the registry, and are re-exported here for plan 005's
// tests. Wildfire's member (sims/wildfire-model/run-record.ts) imports them
// from there, not from this file: if it imported this file, the registry
// (sims/index.ts, which features/run-record.ts reads) would sit in an import
// cycle with wildfire's adapter, and an entry at the adapter would build the
// registry before the adapter exists.
//
// Plan 019, unit N1 (the owner, 2026-12-06): "The student should be able to
// annotate run cards with a brief text note (Prompt them to add a note on
// saving, allow the note to be edited once created, and add a text "Add a
// note" link to the bottom of a card that doesn't yet have a note." Every
// saved item (run or moment), on every simulation with this feature. At the
// bottom of each card, outside its <details> (so it shows open or closed):
//  - after a save, the new card opens its note field with the prompt (the
//    prompt's words are drafts, shown only with drafts=1); Enter or leaving
//    the field keeps what was typed; Escape, or leaving it empty, skips;
//  - a card with a note shows the note; pressing it opens the field to edit;
//  - a card with no note shows the owner's text link "Add a note".
// One line, at most NOTE_MAX_CHARS characters, plain text. Each change is one
// `note` entry (evidence/note.ts); an empty note removes the note; a skip or
// an unchanged note writes nothing. Nothing reacts to a note: no policy,
// ladder, situation, family member or engine fact reads `note` entries.
//
// The first half of the file is pure (no DOM, no clock) and is what the unit
// tests cover; the mounted half follows.
import { CLAIM_CARD_WORDS, NOTE_MAX_CHARS, type ContentPiece, type EvidenceEntry, type ReplayRead, type SavedEntry, type SimAdapter, type SimRunLifecycle, type SimRunPhase, type SimRunPhaseTracker, type SimRunRead, type SimRunTracker } from "@hazbot/contracts";
import type { Bridge, CaptureResult } from "@hazbot/sim-host";
import type { EvidenceRecord } from "../evidence/record";
import { saveItem, type ContentStore } from "../evidence/content";
// Plan 029, unit DU1: the content store is the current user's (users/seam.ts); without users=1, openContentStore as before.
import { openUserContent } from "../users/seam";
import { browserEngine } from "../evidence/digest";
import { createRunTracker, deriveRunCores, startedRunNumbers } from "../evidence/runs";
import {
  REPLAY_PIECE_FORMAT,
  itemIdOf,
  itemOf,
  pairState,
  sessionAt,
  shelf,
  type ReplayPiece,
  type Reproducibility,
  type StatePosition,
} from "../evidence/saved";
import { noteOf, noteText, titleOf } from "../evidence/note";
import { itemView, setupsOf } from "../evidence/frames";
import { pageSearch } from "../defaults";
import { simUrl } from "../sim-frame";
import { draftsOn } from "./scaffold-words";
import { createReplayViewer, replayLabel, replayOffer, REPLAY_WORDS, type ReplayOffer, type ReplayOpenOptions, type ReplayViewer } from "./replay";
import { runLifecycleOf, runRecordOf, type CardStatus, type Graph, type RunDisplayState, type RunPiece, type RunsSim, type SimRunRecord } from "./run-record";
import type { FeatureContext } from "../main";
// Plan 020, unit RN1: the rich run card and the wide Runs tab's sort and filter (behind notebook=1, with their words).
import { arrangeCards, createRichCards, itemsInClaims, peakKey, peakStep, PEAK_START, type ArrangeCard, type PeakState } from "./run-cards";
import type { RunCardFaceFacts, RunCardLiveRead } from "../evidence/run-card-face";
// Plan 025, unit SB-D: the "Add to storyboard" button (only with the option `addToStoryboard`; docs/completion/025-SBD.md).
import { storyAddButton } from "../storyboard/add-button";
import type { DrawerItem } from "../storyboard/types";

export type { CardStatus, Graph };
// Wildfire's card words and graph readers, in evidence/run-card.ts since RR1
// (wildfire's member calls them there; plan 005's tests import them from here).
export { burnedWords, graphFromOutcome, graphFromState, outcomeOf, windWords, zoneWords, type Outcome } from "../evidence/run-card";

// ---- Pure: the words ---------------------------------------------------------------------

// Every string a student sees here (for the owner's review; not reviewed yet).
// Neutral, and never the word "test" (the owner's rulings).
export const SAVED_RUNS_WORDS = {
  heading: "Saved runs",
  empty: "Nothing saved yet.",
  saveRun: "Save this run",
  saveMoment: "Save this moment",
  saving: "Saving…",
  saved: "Saved.",
  notSavedRun: "This run was not saved. The browser could not store it.",
  notSavedMoment: "This moment was not saved. The browser could not store it.",
  remove: "Remove from shelf",
  finished: "Finished run",
  stoppedEarly: "Stopped early",
  running: "Still running",
  // Plan 028, unit FX (the owner's D-paused-card = "Paused", 2026-12-10, docs/completion/028-OWNER-ANSWERS-2026-12-10.md):
  // a paused run's card on a simulation whose card member says a paused run is closed (SimRunCard `pausedIsClosed`:
  // Evolution Readiness only). Every other simulation's paused run keeps "Still running" (its run stays open).
  paused: "Paused",
  moment: "Moment",
  pictureAlt: "The simulation as it was saved",
  noPicture: "Picture unavailable",
  noEndState: "No end state was kept.",
  graphLabel: "Area burned over time",
} as const;

// Plan 019, N1: the words of a card's note. "Add a note" is the owner's own
// wording (plan 019 section 6b), shown always. The prompt is approved too (the
// owner, 2026-12-06, "approve note prompt"), shown always at a save. The field
// has no placeholder (the owner, 2026-12-06, "No hint": the draft "What did you
// try, or what did you see?" is withdrawn). A future draft row here would show
// only with drafts=1, marked as the flood wording table's drafts are
// (features/scaffold-words.ts): a visible "[draft]" and data-wording="draft".
// The words are kept here, in this feature's own table beside SAVED_RUNS_WORDS,
// not as rows of the flood wording table: the note is on every simulation's
// shelf, and that table is flood's.
export const RUN_NOTE_WORDS = {
  addNote: { text: "Add a note", status: "approved" },
  // Approved by the owner, 2026-12-06: "approve note prompt" (plan 019 section 6b).
  prompt: { text: "A note about this run?", status: "approved" },
} as const;
export type RunNoteWordId = keyof typeof RUN_NOTE_WORDS;
export const DRAFT_MARK = "[draft]";

// The words of one row on a page with this search, and whether they are a
// draft; null when they may not be shown there.
export function runNoteWording(id: RunNoteWordId, search: string): { readonly text: string; readonly draft: boolean } | null {
  const row = RUN_NOTE_WORDS[id];
  if (row.status === "approved") return { text: row.text, draft: false };
  return draftsOn(search) ? { text: row.text, draft: true } : null;
}
// As shown: a draft carries its visible mark.
export const shownText = (w: { readonly text: string; readonly draft: boolean }): string => (w.draft ? `${w.text} ${DRAFT_MARK}` : w.text);

// What a card's note area shows: the field (opened by a save, with the
// prompt, or by the student, without it), the note, or the "Add a note" link.
export type NoteView =
  | { readonly mode: "editing"; readonly prompt: boolean; readonly text: string | null }
  | { readonly mode: "note"; readonly text: string }
  | { readonly mode: "add" };
export function noteView(entries: readonly EvidenceEntry[], item: string, editing: { readonly prompt: boolean } | null): NoteView {
  const text = noteOf(entries, item);
  if (editing) return { mode: "editing", prompt: editing.prompt, text };
  return text === null ? { mode: "add" } : { mode: "note", text };
}

// The `note` entry a finished edit appends, or null when it changes nothing
// (a skipped prompt, an empty field on a card with no note, the same words).
export function noteChange(entries: readonly EvidenceEntry[], item: string, typed: string): { readonly kind: "note"; readonly item: string; readonly text: string | null } | null {
  const text = noteText(typed);
  return text === noteOf(entries, item) ? null : { kind: "note", item, text };
}

export const runTitle = (n: number): string => `Run ${n}`;
export const runStartedTitle = (time: string): string => `Run started ${time}`;
export const momentTitle = (runTitleText: string): string => `Moment in ${runTitleText.charAt(0).toLowerCase()}${runTitleText.slice(1)}`;

// ---- Pure: what the control offers ------------------------------------------------------

export interface Offer {
  // The run "Save this run" saves now, or null (not shown).
  readonly run: { readonly startedSeq: number; readonly item: string } | null;
  // The moment "Save this moment" saves now, or null (not shown).
  readonly moment: { readonly startedSeq: number; readonly pausedSeq: number; readonly item: string } | null;
}

// The save window (V1's run phase) less what is already on the shelf. Null
// items when the record holds no such run (never offered then).
export function offerOf(entries: readonly EvidenceEntry[], p: SimRunPhase): Offer {
  const onShelf = new Set(shelf(entries).map((e) => e.item));
  const run = p.saveable ? itemOf(entries, p.saveable.startedSeq) : null;
  const moment = p.phase === "paused" && p.startedSeq !== null && p.pausedSeq !== null ? itemOf(entries, p.startedSeq, p.pausedSeq) : null;
  return {
    run: run && !onShelf.has(run.item) ? { startedSeq: run.startedSeq, item: run.item } : null,
    moment: moment && !onShelf.has(moment.item) ? { startedSeq: moment.startedSeq, pausedSeq: moment.pausedSeq!, item: moment.item } : null,
  };
}

// True when a run has ended, its save window is still open, and it is not on
// the shelf: the page control's status line says the window closes at the
// page change (B5).
export function unsavedEndedRun(entries: readonly EvidenceEntry[], p: SimRunPhase): boolean {
  return p.saveable !== null && p.saveable.ended !== null && offerOf(entries, p).run !== null;
}

// ---- Pure: a card --------------------------------------------------------------------------

// How a run ended, by the record's own run tracker: completed, abandoned
// (Restart, Clear All, an end of another reason), or still open in the record.
export type RunEnd =
  | { readonly kind: "completed" | "abandoned"; readonly endSeq: number; readonly endData: unknown }
  | { readonly kind: "open" };

// Plan 018, RR1: by the simulation's own lifecycle when given (flood's
// abandons an open run at a page load); else plan 005's tracker.
export function runEndOf(entries: readonly EvidenceEntry[], startedSeq: number, lifecycle?: SimRunLifecycle | null): RunEnd | null {
  const tracker: SimRunTracker = lifecycle ? lifecycle.create() : createRunTracker();
  let seen = false;
  for (const e of entries) {
    if (e.kind === "session" && tracker.observeSession) {
      const t = tracker.observeSession(e.seq);
      if (t.kind === "abandoned" && t.startedSeq === startedSeq) return { kind: "abandoned", endSeq: e.seq, endData: null };
      continue;
    }
    if (e.kind !== "student-event") continue;
    const t = tracker.observe(e.name, e.data, e.seq);
    if (t.kind === "started" && t.startedSeq === startedSeq) seen = true;
    if ((t.kind === "completed" || t.kind === "abandoned") && t.startedSeq === startedSeq) return { kind: t.kind, endSeq: e.seq, endData: e.data };
  }
  return seen ? { kind: "open" } : null;
}

// Plan 031 iteration 3 (I3-N7): the pencil's name, the approved "Edit" (W-CL-edit), and the drawn pencil.
const EDIT_WORD = CLAIM_CARD_WORDS.find((r) => r.id === "W-CL-edit")?.text ?? "";
const PENCIL_ICON = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M10.8 2.7l2.5 2.5-7.6 7.6-3.1.6.6-3.1zM9.4 4.1l2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export const SAVED_CARD_TITLE_CSS = `
.saved-card { position: relative; }
.saved-card-title-edit {
  position: absolute; top: 5px; right: 28px; z-index: 2;
  display: inline-grid; place-items: center; width: 22px; height: 22px; padding: 0;
  border: 0; border-radius: 4px; background: transparent; color: #6b6157; opacity: 0.75; cursor: pointer;
}
.saved-card[data-story-add] > .saved-card-title-edit { right: 52px; }
.saved-card-title-edit:hover, .saved-card-title-edit:focus-visible { opacity: 1; color: #2f2a24; background: rgba(255, 255, 255, 0.85); }
.saved-card-title-edit:focus-visible { outline: 3px solid #1a5fb4; outline-offset: 1px; }
.saved-card-title-editor { position: absolute; top: 2px; left: 4px; right: 4px; z-index: 3; }
.saved-card-title-input { box-sizing: border-box; width: 100%; padding: 2px 6px; font: 400 15px/1.3 "Notebook Hand", "Patrick Hand", system-ui, sans-serif; }
.saved-card-original { font-style: italic; color: #6b6157; margin-left: 4px; }
/* Plan 031 unit H (H4; the owner, 2026-12-15: "On saved runs in wildfire at least, the edit and storyboard icon buttons
   are shown on top of the screenshot and not visible. Let's add a margin above the screenshot for these icons."): a card
   whose face starts with the picture (every face but flood's rich one, whose title line comes first and already keeps
   the icons clear) has a band above the picture that holds the pencil, the storyboard button and the open/close mark. */
.saved-card:not([data-face="rich"]) > .saved-card-details > .saved-card-summary { padding-top: 30px; }
/* Plan 031 unit H (H5): a simulation's own graphs in the opened card (Evolution Readiness). */
.saved-card-figures { display: grid; gap: 6px; margin: 2px 0 6px; }
.saved-card-figure { border-radius: 3px; overflow: hidden; box-shadow: 0 0 0 1px rgba(52, 44, 34, 0.15); }
`;

export interface CardModel {
  readonly item: string;
  readonly itemKind: "run" | "moment";
  readonly status: CardStatus;
  readonly title: string;
  // Plan 031 iteration 3 (I3-N7): the generated title (what `title` was before the student renamed the item), and
  // whether `title` is the student's. Every reader of `title` (the card, the attach control's names, the storyboard's
  // run label, the replay viewer, the summary) shows the student's title.
  readonly generatedTitle: string;
  readonly titled: boolean;
  readonly kindLabel: string;
  readonly page: string | null;
  readonly pageLabel: string;
  readonly setup: readonly string[];
  readonly burned: string;
  readonly graph: Graph | null;
  readonly hasState: boolean;
}

export interface CardContext {
  // This page load's `session` entry seq.
  readonly loadSeq: number;
  // The run open in this load (running or paused), or null.
  readonly liveStartedSeq: number | null;
  // Plan 028, unit FX: whether that live run is paused now. Absent: false (the card reads as before).
  readonly livePaused?: boolean;
  readonly pageLabel: (page: string | null) => string;
  // A clock time for a run with no completed ordinal ("10:42").
  readonly timeOf: (at: number) => string;
  // Plan 018, RR1: the simulation (its `runRecord` member and run lifecycle);
  // absent, the default simulation's (features/run-record.ts).
  readonly sim?: RunsSim;
}

// Plan 016, unit L6b: the simulation whose member builds a saved item's card: its `frame`'s (a companion simulation's
// item, evidence/frames.ts), else the page's own. Read over that frame's view of the record (`frameView`).
export function cardSimOf(saved: SavedEntry, host: RunsSim | undefined): RunsSim | undefined {
  return saved.frame ? { key: saved.frame } : host;
}

export function cardModel(all: readonly EvidenceEntry[], saved: SavedEntry, state: unknown, c: CardContext): CardModel {
  const m = generatedCardModel(all, saved, state, c);
  const given = titleOf(all, saved.item);
  return given === null ? { ...m, generatedTitle: m.title, titled: false } : { ...m, title: given, generatedTitle: m.title, titled: true };
}

function generatedCardModel(all: readonly EvidenceEntry[], saved: SavedEntry, state: unknown, c: CardContext): Omit<CardModel, "generatedTitle" | "titled"> {
  const sim = cardSimOf(saved, c.sim);
  // Plan 019, unit G2b: a companion item over its setup's view (evidence/frames.ts `itemView`).
  const entries = saved.frame ? itemView(all, saved) : all;
  const member = runRecordOf(sim);
  const lifecycle = runLifecycleOf(sim);
  const start = entries.find((e) => e.seq === saved.startedSeq);
  const completed = deriveRunCores(entries, lifecycle).find((r) => r.core.startedSeq === saved.startedSeq);
  // Plan 020, unit PA4 (the owner's "3) number every started"): every started run's card is titled by its STARTED
  // number (evidence/runs.ts `startedRunNumbers`), as the picker labels it, so a run stopped early has its own number
  // too. Only a run the lifecycle did not open (no number) keeps the clock-time title.
  const startedN = startedRunNumbers(entries, lifecycle).get(saved.startedSeq);
  const runText = startedN !== undefined ? runTitle(startedN) : completed ? runTitle(completed.core.run) : runStartedTitle(c.timeOf(start?.at ?? 0));
  // Plan 026, unit S1: the simulation's own title when its member gives one (evidence/run-record.ts `SimRunCard.title`);
  // a member without `title`, or one that answers null or "", keeps the shared title (old value: always the shared).
  const ownTitle = (kind: "run" | "moment", stopData: unknown): string | null => {
    const t = member?.card.title?.({ n: startedN ?? completed?.core.run ?? null, kind, stopData });
    return typeof t === "string" && t !== "" ? t : null;
  };
  const setup = member ? [...member.card.setup(start?.kind === "student-event" ? start.data : null)] : [];
  const hasState = state !== null && state !== undefined;
  const base = { item: saved.item, itemKind: saved.itemKind, page: saved.page, pageLabel: c.pageLabel(saved.page), setup, hasState };
  // A simulation whose card has no outcome: no outcome line, no graph.
  const out = member?.card.outcome ?? null;

  if (saved.itemKind === "moment") {
    const stop = entries.find((e) => e.seq === saved.pausedSeq);
    const o = out ? out.read(stop?.kind === "student-event" ? stop.data : null) : null;
    return {
      ...base,
      status: "moment",
      title: ownTitle("moment", stop?.kind === "student-event" ? stop.data : null) ?? momentTitle(runText),
      kindLabel: SAVED_RUNS_WORDS.moment,
      burned: !out ? "" : o ? out.words(o, "moment") : SAVED_RUNS_WORDS.noEndState,
      graph: out ? out.graph(o) : null,
    };
  }
  const end = runEndOf(entries, saved.startedSeq, lifecycle);
  const live = c.liveStartedSeq === saved.startedSeq && saved.startedSeq > c.loadSeq;
  const status: CardStatus = end?.kind === "completed" ? "finished" : end?.kind === "open" && live ? "running" : "stopped-early";
  const endOutcome = out && end && end.kind !== "open" ? out.read(end.endData) : null;
  const outcome = endOutcome ?? (out && hasState ? out.read(state) : null);
  // Plan 028, unit FX (D-paused-card): a live paused run on a simulation whose paused run is closed reads "Paused"
  // (was: "Still running" for every simulation). The status stays "running": no outcome line, no graph, as before.
  const runningLabel = c.livePaused === true && member?.card.pausedIsClosed === true ? SAVED_RUNS_WORDS.paused : SAVED_RUNS_WORDS.running;
  const kindLabel = status === "finished" ? SAVED_RUNS_WORDS.finished : status === "running" ? runningLabel : SAVED_RUNS_WORDS.stoppedEarly;
  return {
    ...base,
    status,
    title: ownTitle("run", null) ?? runText,
    kindLabel,
    burned: status === "running" || !out ? "" : outcome ? out.words(outcome, status) : SAVED_RUNS_WORDS.noEndState,
    graph: status === "running" || !out ? null : (hasState ? out.graphFromState(state) : null) ?? out.graph(outcome),
  };
}

// ---- DOM -------------------------------------------------------------------------------------

export interface SavedRuns {
  // For the page control's status line (B5).
  unsavedEndedRun(): boolean;
  dispose(): void;
  // Plan 016, unit L6c: a companion frame's source (features/companion.ts supplies it when the frame is created).
  // False, and nothing added, when the simulation has no run phase or no `runRecord` member, or the id is taken.
  addSource(source: FrameSource): boolean;
  // Plan 016, unit L6c: the model now in view, by its source id (null: the page's own). "Save this run" and "Save
  // this moment" offer its run.
  show(id: string | null): void;
  // Plan 025, unit SB-D: what the storyboard's sources read of the shelf (storyboard/sources.ts). Reads only.
  readonly story: ShelfStory;
}

// Plan 025, unit SB-D (docs/completion/025-SBD.md): the shelf's content store (pictures) and its replay, for the
// storyboard. `replay` opens the item's replay exactly as its card's Replay button does; false when it cannot.
export interface ShelfStory {
  // SB-F: and `put`, for the pictures a replay takes at a moment (storyboard/moments.ts; never the record).
  readonly content: Pick<ContentStore, "get" | "put">;
  // Whether the item can be replayed here: on the shelf, saved reproducible, and its frame's source has a viewer.
  canReplay(item: string): boolean;
  // SB-F: `extras` go to the viewer's `open` ("Create a card from this moment"); the card's own Replay passes none.
  replay(item: string, extras?: ReplayOpenOptions): boolean;
}

// The words of where an item or a statement was made ("Activity 5, page 5"), by the curriculum's pages; the page id
// itself when the page names no source activity, "" for none. (Was the shelf's own closure; plan 025 SB-D shares it.)
export function savedPageLabel(pages: { readonly list: readonly unknown[]; readonly retired?: Readonly<Record<string, string>> }, page: string | null): string {
  const p = pages.list.find((x) => (x as { id?: unknown }).id === (pages.retired?.[page ?? ""] ?? page)) as { sourceActivity?: unknown; sourcePage?: unknown } | undefined;
  if (p && typeof p.sourceActivity === "number" && typeof p.sourcePage === "number") return `Activity ${p.sourceActivity}, page ${p.sourcePage}`;
  return page ?? "";
}

// Plan 016, unit L6c (6b.3 L6, "Amended ... after L6's bail-out"): one source per frame. The page's own simulation is
// the shelf's first source (its phase, `bridge.run`, `bridge.capture` and frame, as before); a companion frame is one
// more, supplied by features/companion.ts once the frame exists. Each source's phase is fed only its frame's entries
// (evidence/frames.ts: `frame` on `student-event`; the page's own carry none) and the page's shared ones (`session`,
// `rung`). A save from a companion's source writes `frame` on the `saved` entry (L3); its card is built by that
// frame's member (L6b, `cardModel`).
export interface FrameSource {
  // The source's id (the companion's tab id, `<sim>:<page>`).
  readonly id: string;
  // The `frame` its entries carry: the companion simulation's key.
  readonly frame: string;
  // The companion simulation (its run phase, run lifecycle and `runRecord` member).
  readonly sim: SimAdapter;
  // Its frame's bridge's run hook and capture.
  readonly run: RunPort;
  readonly capture: CapturePort;
  // Its live frame (the save's simulation parameters are this frame's `src` query, K12).
  readonly liveFrame: HTMLIFrameElement;
  // Its frame's hellos (its own LARA host).
  readonly subscribeHello: (listener: () => void) => () => void;
}

// What the feature needs from the bridge (packages/sim-host, capture.ts).
export interface CapturePort {
  register(): boolean;
  take(): Promise<CaptureResult>;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
};
const SVG = "http://www.w3.org/2000/svg";

function graphSvg(g: Graph): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("class", "saved-card-graph");
  svg.setAttribute("viewBox", "0 0 100 30");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", SAVED_RUNS_WORDS.graphLabel);
  const maxX = Math.max(1, g.endHour);
  const maxY = Math.max(1e-9, ...g.zones.flatMap((z) => z.map((p) => p[1])));
  g.zones.forEach((z, i) => {
    const line = document.createElementNS(SVG, "polyline");
    line.setAttribute("points", z.map(([x, y]) => `${((x / maxX) * 100).toFixed(2)},${(29 - (y / maxY) * 28).toFixed(2)}`).join(" "));
    line.setAttribute("class", `saved-card-line saved-card-line-${i}`);
    line.setAttribute("vector-effect", "non-scaling-stroke");
    svg.append(line);
  });
  return svg;
}

// What the feature needs of the bridge's run hook (sim-host, `bridge.run`).
export type RunPort = Bridge["run"];

export interface MountSavedRunsOptions {
  // Defaults to the browser's IndexedDB store for this simulation.
  readonly content?: ContentStore;
  // Where the panel goes (main.ts: the surface's root; index.html places it).
  readonly host?: HTMLElement;
  // The run hook (V7). Without it every item is saved not reproducible.
  readonly run?: RunPort;
  // Plan 019, N1: the page's search, for the note's draft words (drafts=1).
  // Defaults to the merged parameters (defaults.ts pageSearch()).
  readonly search?: string;
  // Plan 025, unit SB-D (SB-D7): with it, each card has an "Add to storyboard" button that calls it; without it (no
  // storyboard=1) there is no button and the shelf is byte-identical.
  readonly addToStoryboard?: (item: DrawerItem) => void;
  // Plan 029, "Owner's answers (2026-12-11)" (unit NB3; DU4's VIEW-saved, "the same treatment"): given by main.ts only
  // while a demo user is only viewed, it replaces "Saved." after a save. Absent, exactly as before (byte-identical).
  readonly savedWord?: string;
  // Plan 031 unit H (H5): the simulation's own drawing of a saved item's graphs from its end entry's data (Evolution
  // Readiness's `erCardFigure`, features/er-story-views.ts), shown in the opened card before its outcome line; null
  // (or absent) draws nothing, exactly as before.
  readonly cardFigure?: (endData: unknown, doc: Document) => HTMLElement | null;
}

// The page's simulation parameters as the frame was given them: its `src`
// attribute's query, exactly as written (K12).
export function frameParams(src: string | null): string | null {
  if (src === null) return null;
  const q = src.indexOf("?");
  return q >= 0 && q < src.length - 1 ? src.slice(q + 1) : null;
}

// The `replay` piece for a run as read now, with whether the item is
// reproducible (K12). The piece is null when it is not. Plan 018, RR1: by the
// simulation's member. The second signature is plan 005's, kept for its tests
// (types only): without a member, the default simulation's (wildfire's).
export type RunReadResult<R extends SimRunRead = SimRunRead> =
  | { readonly ok: true; readonly run: R | null }
  | { readonly ok: false; readonly reason: Exclude<ReturnType<RunPort["read"]>, { ok: true }>["reason"] };
export function replayPieceOf<R extends SimRunRead, P extends RunPiece>(
  read: RunReadResult<R> | null,
  started: unknown,
  params: string | null,
  build: string | null,
  userAgent: string,
  member: SimRunRecord<R, P>,
): Promise<{ readonly piece: P | null; readonly status: Reproducibility }>;
export function replayPieceOf(
  read: RunReadResult<ReplayRead> | null,
  started: unknown,
  params: string | null,
  build: string | null,
  userAgent: string,
): Promise<{ readonly piece: ReplayPiece | null; readonly status: Reproducibility }>;
export async function replayPieceOf(
  read: RunReadResult | null,
  started: unknown,
  params: string | null,
  build: string | null,
  userAgent: string,
  member: SimRunRecord | null = runRecordOf(),
): Promise<{ readonly piece: RunPiece | null; readonly status: Reproducibility }> {
  if (!member) throw new Error("no saved-runs member for this simulation");
  const run = read === null || (!read.ok && read.reason === "no-run-hook") ? "no-hook" : read.ok ? read.run : null;
  const digest = run !== null && run !== "no-hook" ? await member.digest(run.state).catch(() => null) : null;
  const status = member.reproducibility({ run, started, params, build, digest });
  if (!status.reproducible || run === null || run === "no-hook") return { piece: null, status };
  const piece = member.piece(run, {
    pieceFormat: REPLAY_PIECE_FORMAT,
    params: params!,
    build: build!,
    digest: digest!,
    engine: browserEngine(userAgent),
  });
  return { piece, status };
}

// Plan 025, unit RP8: the state reading a moment is saved with, from its stop entry's data, by the member's optional
// `momentState` (read structurally: evidence/run-record.ts is not edited; only Evolution Readiness's member has one,
// sims/evolution-readiness/run-record.ts). Null for a member without it, or when the data carries no reading.
export function momentStateOf(member: SimRunRecord | null, stopData: unknown): unknown {
  const read = (member as { readonly momentState?: unknown } | null)?.momentState;
  return typeof read === "function" ? ((read as (d: unknown) => unknown)(stopData) ?? null) : null;
}

// Plan 019, unit N3: the live page's display state during the run (evidence/run-record.ts `RunDisplayState`), by
// the simulation's member from the run read at the save and the run hook's view read; null without the member's
// `replayView`, without a read, or when it throws. Kept on the `replay` piece as its optional last field: the piece is
// what the replay reads, and neither the record (no entry changes) nor the item's pieces change for it.
export function displayOf(member: SimRunRecord, read: RunReadResult | null, view: unknown): RunDisplayState | null {
  if (!member.replayView || !read?.ok || !read.run) return null;
  try {
    return member.replayView.display(read.run, view ?? null);
  } catch {
    return null;
  }
}

export const withDisplay = <P extends RunPiece>(piece: P, display: RunDisplayState | null): P => (display ? { ...piece, display } : piece);

export function mountSavedRuns(ctx: FeatureContext, record: EvidenceRecord, capture: CapturePort, o: MountSavedRunsOptions = {}): SavedRuns | null {
  const phases = ctx.sim.runPhase;
  if (!phases) return null;
  // Plan 018, RR1: the simulation's member; without one, nothing of this exists.
  const member = runRecordOf(ctx.sim);
  if (!member) return null;
  const lifecycle = ctx.sim.runLifecycle ?? null;
  // Plan 031 unit H (H5): the data of an item's end entry (a run's end by the lifecycle; a moment's pause), as the
  // storyboard's sources read it (storyboard/sources.ts `cardData`).
  const endDataOf = (entries: readonly EvidenceEntry[], saved: SavedEntry): unknown => {
    const dataAt = (seq: number | null | undefined): unknown => {
      const e = seq == null ? undefined : entries.find((x) => x.seq === seq);
      return e?.kind === "student-event" ? e.data : null;
    };
    if (saved.itemKind === "moment") return dataAt(saved.pausedSeq);
    const end = runEndOf(entries, saved.startedSeq, lifecycle);
    return end && end.kind !== "open" ? end.endData : null;
  };
  // Plan 031 iteration 3 (I3-N7): the title pencil's and editor's style, once.
  if (!document.getElementById("saved-card-title-style")) {
    const st = document.createElement("style");
    st.id = "saved-card-title-style";
    st.textContent = SAVED_CARD_TITLE_CSS;
    document.head.append(st);
  }
  const content = o.content ?? openUserContent(ctx.sim.key);
  const host = o.host ?? ctx.surface.root;
  const search = o.search ?? pageSearch();
  const W = SAVED_RUNS_WORDS;
  // Plan 020, unit RN1: the rich cards, or null (no notebook=1, no face on the member, or a word not allowed here):
  // then every card, the shelf's order and its content are exactly as before.
  const rich = createRichCards({ search, face: member.card.face });

  // This load's `session` entry (the record appends it as it is created).
  const loadSeq = [...record.entries()].reverse().find((e) => e.kind === "session" && e.sessionId === record.sessionId)?.seq ?? 0;

  // ---- Plan 016, unit L6c: the sources, one per frame; the page's own first (its phase, run port, capture, frame)
  interface Source {
    readonly id: string | null;
    // The `frame` its entries carry; null for the page's own.
    readonly frame: string | null;
    readonly sim: SimAdapter;
    readonly member: SimRunRecord;
    readonly lifecycle: SimRunLifecycle | null;
    readonly phase: SimRunPhaseTracker;
    readonly run: RunPort | null;
    readonly capture: CapturePort;
    readonly liveFrame: HTMLIFrameElement;
    // Held in memory for the save window (K6).
    held: { startedSeq: number; picture: string | null; state: unknown } | null;
    heldMoment: { pausedSeq: number; picture: string | null } | null;
    viewer: ReplayViewer | null;
    unsubscribeHello: () => void;
  }
  // Plan 019, unit G2b: the companion setup of each framed entry (evidence/frames.ts `setupsOf`), recomputed when the
  // record has grown. A companion source's id is its tab id, the setup its `ModelShown` names.
  let setupCache: { n: number; map: Map<number, string | null> } = { n: -1, map: new Map() };
  const setupOfEntry = (seq: number): string | null => {
    const all = record.entries();
    if (setupCache.n !== all.length) setupCache = { n: all.length, map: setupsOf(all) };
    return setupCache.map.get(seq) ?? null;
  };
  // Whether a framed entry is of this source's setup (an entry whose setup is not known is of every source of its
  // frame, as before G2b).
  const ofSetup = (s: { readonly id: string | null; readonly frame: string | null }, e: EvidenceEntry): boolean => {
    if (s.frame === null) return true;
    const setup = setupOfEntry(e.seq);
    return setup === null || setup === s.id;
  };
  // The phase, fed every entry in order, then each new one and each hello: the page's shared entries, and of the
  // stream events only its own frame's (the page's own carry no `frame`).
  const feedOf = (s: Source, e: EvidenceEntry): SimRunPhase | null => {
    if (e.kind === "session") return s.phase.newSession();
    if (e.kind === "rung") return s.phase.pageChanged();
    if (e.kind === "student-event" && (e.frame ?? null) === s.frame && ofSetup(s, e)) return s.phase.observe(e.name, e.data, e.seq);
    return null;
  };
  const own: Source = {
    id: null,
    frame: null,
    sim: ctx.sim,
    member,
    lifecycle,
    phase: phases.create(),
    run: o.run ?? null,
    capture,
    liveFrame: ctx.frame,
    held: null,
    heldMoment: null,
    viewer: null,
    unsubscribeHello: () => {},
  };
  const phase = own.phase;
  const companions = new Map<string, Source>();
  const sources = (): Source[] => [own, ...companions.values()];
  let shownId: string | null = null;
  // The source of the model in view (the page's own when its companion source is not there yet).
  const shownSource = (): Source => (shownId !== null ? companions.get(shownId) : undefined) ?? own;
  // The source whose member reads an item of `frame`: the page's own for none; else the first source of that frame.
  const sourceOfFrame = (frame: string | undefined): Source | null => (frame === undefined ? own : ([...companions.values()].find((s) => s.frame === frame) ?? null));
  // Plan 019, unit G2b: the source of a saved item: of its frame, and of the setup it was saved on when that source
  // exists (two setups of one simulation share a frame key); else as sourceOfFrame.
  const sourceOfItem = (saved: SavedEntry): Source | null => {
    if (saved.frame === undefined) return own;
    const setup = setupOfEntry(saved.seq);
    return (setup !== null ? companions.get(setup) : undefined) ?? sourceOfFrame(saved.frame);
  };
  // Amendment 75 with two live models: Replay waits while either runs.
  const anyRunning = (): boolean => sources().some((s) => s.phase.current.phase === "running");
  for (const e of record.entries()) feedOf(own, e);
  // Content read for the cards, by item.
  // V8: and the item's `replay` piece (undefined until read).
  const cache = new Map<string, { picture: string | null; state: unknown; replay?: unknown; peak?: string | null }>();
  let busy = false;
  let statusText = "";
  let pendingState: (StatePosition & { state: unknown }) | null = null;

  // ---- the panel
  const root = el("section", { class: "saved-runs", "data-testid": "saved-runs", "aria-labelledby": "saved-runs-heading" });
  const heading = el("h2", { id: "saved-runs-heading", class: "saved-runs-heading" }, W.heading);
  const saveRow = el("div", { class: "saved-runs-save", "data-testid": "saved-runs-save" });
  const saveRun = el("button", { type: "button", class: "saved-runs-button", "data-testid": "saved-runs-save-run" }, W.saveRun);
  saveRun.dataset.anchor = "runs:save"; // plan 031 iteration 3 (I3-N9): the first-time flow's anchor
  const saveMoment = el("button", { type: "button", class: "saved-runs-button", "data-testid": "saved-runs-save-moment" }, W.saveMoment);
  saveRow.append(saveRun, saveMoment);
  const status = el("p", { class: "saved-runs-status", role: "status", "aria-live": "polite", "data-testid": "saved-runs-status" });
  const empty = el("p", { class: "saved-runs-empty", "data-testid": "saved-runs-empty" }, W.empty);
  const list = el("ol", { class: "saved-runs-shelf", "data-testid": "saved-runs-shelf" });
  root.append(heading, saveRow, status, empty, list);
  host.append(root);

  const pageLabel = (page: string | null): string => savedPageLabel(ctx.sim.pages, page);
  const timeOf = (at: number): string => new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const liveStartedSeq = (s: Source | null = own): number | null => (s && (s.phase.current.phase === "running" || s.phase.current.phase === "paused") ? s.phase.current.startedSeq : null);
  // L6c: an item's card reads "still running" by its own frame's source.
  // Plan 028, unit FX: and whether that source's run is paused now (a card member with `pausedIsClosed` reads "Paused").
  const cardContext = (saved?: SavedEntry): CardContext => {
    const src = saved ? sourceOfItem(saved) : own;
    return { loadSeq, liveStartedSeq: liveStartedSeq(src), livePaused: src?.phase.current.phase === "paused", pageLabel, timeOf, sim: ctx.sim };
  };

  // ---- cards, keyed by item; an open card stays open across renders
  const shown = new Map<string, { li: HTMLLIElement; key: string }>();
  const loading = new Set<string>();
  const load = (item: string): void => {
    if (cache.has(item) || loading.has(item)) return;
    loading.add(item);
    // RN1: and, with the rich cards, the item's picture at the peak (its own key, peakKey).
    void Promise.all([content.get(item, "picture"), content.get(item, "state"), content.get(item, "replay"), rich ? content.get(peakKey(item), "picture") : Promise.resolve(null)])
      .then(([picture, state, replay, peak]) => {
        cache.set(item, {
          picture: typeof picture?.value === "string" ? picture.value : null,
          state: state?.value ?? null,
          replay: replay?.value ?? null,
          // A picture at the peak stored while this read was under way (storePeak) is kept.
          ...(rich ? { peak: typeof peak?.value === "string" ? peak.value : (cache.get(item)?.peak ?? null) } : {}),
        });
      })
      .catch(() => cache.set(item, { picture: null, state: null, replay: null }))
      .finally(() => {
        loading.delete(item);
        later();
      });
  };

  // ---- V8: the replay viewer (features/replay.ts), and what a card offers
  // Plan 016, unit L6c: one viewer per source with a run port, each driving its own simulation's replay frame through
  // that source's run hook (`run.replayer`) with that source's member. The viewer covers the box of the model in view.
  const viewerOf = (s: Source): ReplayViewer | null =>
    s.run
      ? createReplayViewer({ record, content, run: s.run, simKey: s.sim.key, member: s.member, frameTitle: s.liveFrame.title, liveFrame: () => shownSource().liveFrame, onChange: () => later(), blocked: anyRunning })
      : null;
  own.viewer = viewerOf(own);
  const viewer = own.viewer;
  interface CardReplay {
    readonly offer: ReplayOffer;
    readonly label: "differs" | null;
  }
  // Plan 016, unit L6c: an item is offered a Replay through the source of its frame (the page's own for an item with
  // no `frame`; a companion's once its frame exists in this page load). A companion's item whose frame has no source
  // yet (its tab not pressed since the page loaded) is not offered one (no words: the offer is not shown): no run hook
  // can replay it until the frame exists.
  const cardReplay = (entries: readonly EvidenceEntry[], saved: SavedEntry, piece: unknown): CardReplay => {
    const s = sourceOfItem(saved);
    return {
      offer: s?.viewer ? replayOffer({ saved, piece, build: s.run?.build() ?? null, running: anyRunning(), member: s.member }) : { shown: false, why: null },
      label: replayLabel(entries, saved.item),
    };
  };
  // The viewer open now, if any.
  const openViewer = (): ReplayViewer | null => sources().find((s) => s.viewer?.status().open)?.viewer ?? null;

  const cardOf = (saved: SavedEntry, model: CardModel, picture: string | null, open: boolean, replay: CardReplay, face: { facts: RunCardFaceFacts; peak: string | null } | null = null): HTMLLIElement => {
    const li = el("li", {
      class: "saved-card",
      "data-testid": "saved-card",
      "data-item": saved.item,
      "data-item-kind": saved.itemKind,
      "data-status": model.status,
      "data-page": saved.page ?? "",
      "data-has-state": String(model.hasState),
      "data-graph-end": model.graph ? String(model.graph.endHour) : "",
      "data-replay": replay.offer.shown ? (replay.offer.enabled ? "enabled" : "disabled") : "none",
      "data-replay-label": replay.label ?? "",
    });
    const details = el("details", { class: "saved-card-details" });
    details.open = open;
    const summary = el("summary", { class: "saved-card-summary" });
    const thumb = picture
      ? el("img", { class: "saved-card-thumb", src: picture, alt: W.pictureAlt, "data-testid": "saved-card-picture" })
      : el("span", { class: "saved-card-thumb saved-card-nopicture", "data-testid": "saved-card-nopicture" }, W.noPicture);
    const words = el("span", { class: "saved-card-words" });
    words.append(
      el("span", { class: "saved-card-title", "data-testid": "saved-card-title" }, model.title),
      el("span", { class: "saved-card-kind", "data-testid": "saved-card-kind" }, model.kindLabel),
      el("span", { class: "saved-card-page", "data-testid": "saved-card-page" }, model.pageLabel),
    );
    // Plan 031 iteration 3 (I3-N7; the owner: "the current metadata should appear in italics next to the activity
    // metadata if the run title is edited"): the generated title, in italics, after the page.
    if (model.titled) words.append(el("em", { class: "saved-card-original", "data-testid": "saved-card-original" }, model.generatedTitle));
    // V8 (K11): the most recent check on the save's engine differs.
    if (replay.label === "differs") words.append(el("span", { class: "saved-card-differs", "data-testid": "saved-card-differs" }, REPLAY_WORDS.differs));
    // Plan 020, RN1: the rich face (title line, then graph | map at the peak, then chips); the picture keeps its test id.
    if (rich && face) {
      li.dataset.face = "rich";
      summary.append(words, rich.summary(saved, face.facts, { peak: face.peak, end: picture, finished: model.status === "finished" }));
    } else summary.append(thumb, words);
    // Design pass: an opened card grows its own thumbnail to the picture's full
    // shape (index.html), so the body holds no second copy of the picture. The
    // outcome and graph come before the setup, so they show first in the
    // panel's small box; the setup and "Remove from shelf" follow.
    const body = el("div", { class: "saved-card-body" });
    // Plan 031 unit H (H5): the simulation's own graphs, drawn (option `cardFigure`), for the page's own items.
    const figure = o.cardFigure && saved.frame === undefined ? o.cardFigure(endDataOf(record.entries(), saved), li.ownerDocument) : null;
    if (figure) body.append(figure);
    if (model.burned) body.append(el("p", { class: "saved-card-burned", "data-testid": "saved-card-burned" }, model.burned));
    if (model.graph) body.append(graphSvg(model.graph));
    // V8 (R11, R13, K12): Replay, or why not.
    if (replay.offer.shown) {
      const button = el("button", { type: "button", class: "saved-card-replay", "data-testid": "saved-card-replay" }, REPLAY_WORDS.replay);
      button.disabled = !replay.offer.enabled;
      if (replay.offer.why) button.setAttribute("aria-describedby", `saved-card-replay-why-${saved.seq}`);
      button.addEventListener("click", () => {
        // L6c: the viewer of the item's frame's source.
        const v = sourceOfItem(saved)?.viewer ?? null;
        if (!v) return;
        void v.open(saved, model.title).then(() => later());
      });
      body.append(button);
    }
    if (replay.offer.why) {
      body.append(el("p", { id: `saved-card-replay-why-${saved.seq}`, class: "saved-card-replay-why", "data-testid": "saved-card-replay-why" }, replay.offer.why));
    }
    const setup = el("p", { class: "saved-card-setup", "data-testid": "saved-card-setup" });
    model.setup.forEach((line, i) => {
      if (i > 0) setup.append(el("br"));
      setup.append(document.createTextNode(line));
    });
    body.append(setup);
    // Opened: the shelf's list scrolls so the card's top is at the list's top
    // (no animation). Presentation only; nothing is recorded. Plan 019, N1: the
    // card's <li> is kept across renders and this <details> moved into it, so
    // the card is read from where the <details> is now.
    details.addEventListener("toggle", () => {
      if (details.open) list.scrollTop = (details.parentElement ?? li).offsetTop;
    });
    const remove = el("button", { type: "button", class: "saved-card-remove", "data-testid": "saved-card-remove" }, W.remove);
    remove.addEventListener("click", () => {
      // The student's act: one `unsaved` entry; the content is kept (K1).
      if (shelf(record.entries()).some((e) => e.item === saved.item)) record.append({ kind: "unsaved", item: saved.item });
    });
    body.append(remove);
    details.append(summary, body);
    if (rich && face) rich.bind(details, saved.item, face.facts);
    li.append(details);
    // Plan 031 iteration 3 (I3-N7): the pencil ("Edit", W-CL-edit, approved), left of the storyboard button: the item's
    // title edited in place (a field over the card's top; Enter or leaving it keeps the words, empty going back to the
    // generated title; Escape keeps the title as it was). One `note` entry with `field: "title"` (evidence/note.ts).
    const pencil = el("button", { type: "button", class: "saved-card-title-edit", "data-testid": "saved-card-title-edit", "aria-label": EDIT_WORD, title: EDIT_WORD });
    pencil.innerHTML = PENCIL_ICON;
    pencil.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const card = pencil.closest<HTMLElement>('[data-testid="saved-card"]') ?? li;
      if (card.querySelector('[data-testid="saved-card-title-input"]')) return;
      const input = el("input", { type: "text", class: "saved-card-title-input", "data-testid": "saved-card-title-input", maxlength: String(NOTE_MAX_CHARS), autocomplete: "off", "aria-label": EDIT_WORD });
      const current = cardModel(record.entries(), saved, null, cardContext(saved));
      input.value = current.title;
      const box = el("div", { class: "saved-card-title-editor", "data-testid": "saved-card-title-editor" });
      box.append(input);
      card.prepend(box);
      let done = false;
      const finish = (keep: boolean): void => {
        if (done) return;
        done = true;
        box.remove();
        if (keep) {
          const now = titleOf(record.entries(), saved.item);
          const raw = noteText(input.value);
          const next = raw === null || raw === current.generatedTitle ? null : raw;
          if (next !== now) record.append({ kind: "note", item: saved.item, text: next, field: "title" });
        }
        later();
        (card.querySelector<HTMLElement>('[data-testid="saved-card-title-edit"]') ?? null)?.focus();
      };
      input.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Enter") {
          e.preventDefault();
          finish(true);
        } else if (e.key === "Escape") {
          e.preventDefault();
          finish(false);
        }
      });
      input.addEventListener("blur", () => finish(true));
      input.focus();
      input.select();
    });
    li.append(pencil);
    // Plan 025, unit SB-D: "Add to storyboard", only with the option.
    if (o.addToStoryboard) {
      li.dataset.storyAdd = "true";
      li.append(storyAddButton({ kind: "run", ref: saved.item }, o.addToStoryboard));
    }
    return li;
  };

  // ---- Plan 019, N1: the card's note (its field, the note, or "Add a note")
  // The card whose field is open, and whether a save opened it (the prompt).
  const editing = new Map<string, { prompt: boolean }>();
  // The card whose field takes the focus at the next render.
  let focusNote: string | null = null;
  const noteShown = new Map<string, { el: HTMLDivElement; key: string }>();
  const noteFailures: { item: string; detail: string }[] = [];
  // A field left by a press (a click elsewhere on the page) closes only once
  // the press is over and its click has been dispatched. Closing it at the
  // press would change the card's layout between mousedown and mouseup (the
  // field's card leaves the full row), so the release would land elsewhere and
  // the click (on a card's summary, a button) would be lost.
  let pressing = false;
  const openFields = new Map<string, { input: HTMLInputElement; finish: (keep: boolean) => void }>();
  const afterPress: (() => void)[] = [];
  let pressTimer: ReturnType<typeof setTimeout> | null = null;
  const flushPress = (): void => {
    if (pressTimer !== null) clearTimeout(pressTimer);
    pressTimer = null;
    for (const fn of afterPress.splice(0)) fn();
  };
  // The fields open when the press began: only those may be closed by it (a field the press's own click opens stays).
  let openAtPress: ReadonlySet<HTMLInputElement> = new Set();
  const onPress = (): void => {
    pressing = true;
    openAtPress = new Set([...openFields.values()].map((f) => f.input));
  };
  // Every note field now open, by item, with how it closes. A press that ends with the focus outside a field closes
  // it too: a field that never held the focus (its focus() was refused while it opened) fires no blur, and was left
  // open (orchestrator, 2026-12-06: flood-saved-runs 1280x800 failed 2 of 6 in N2's runs, the prompt open, unfocused,
  // 522.97 px against 497).
  const closeUnfocused = (): void => {
    for (const f of [...openFields.values()]) if (openAtPress.has(f.input) && document.activeElement !== f.input) f.finish(true);
  };
  const onRelease = (): void => {
    if (!pressing) return;
    pressing = false;
    // After this event's task: the click that follows the release comes first.
    setTimeout(() => {
      flushPress();
      closeUnfocused();
    }, 0);
  };
  const PRESS_EVENTS = ["pointerdown", "mousedown"] as const;
  const RELEASE_EVENTS = ["pointerup", "mouseup", "pointercancel"] as const;
  for (const t of PRESS_EVENTS) document.addEventListener(t, onPress, true);
  for (const t of RELEASE_EVENTS) document.addEventListener(t, onRelease, true);
  const openNote = (item: string, prompt: boolean): void => {
    editing.set(item, { prompt });
    focusNote = item;
    later();
  };
  const noteAreaOf = (item: string, view: NoteView): HTMLDivElement => {
    const box = el("div", { class: `saved-card-note saved-card-note-${view.mode}`, "data-testid": "saved-card-note", "data-mode": view.mode });
    if (view.mode === "add") {
      const add = el("button", { type: "button", class: "saved-card-add-note", "data-testid": "saved-card-add-note" }, shownText(runNoteWording("addNote", search)!));
      add.addEventListener("click", () => openNote(item, false));
      box.append(add);
      return box;
    }
    if (view.mode === "note") {
      // The note itself; pressing it opens the field to edit it.
      const note = el("button", { type: "button", class: "saved-card-note-text", "data-testid": "saved-card-note-text" }, view.text);
      note.addEventListener("click", () => openNote(item, false));
      box.append(note);
      return box;
    }
    const input = el("input", {
      type: "text",
      class: "saved-card-note-input",
      "data-testid": "saved-card-note-input",
      maxlength: String(NOTE_MAX_CHARS),
      autocomplete: "off",
    });
    input.value = view.text ?? "";
    const prompt = view.prompt ? runNoteWording("prompt", search) : null;
    if (prompt) {
      input.id = `saved-card-note-input-${noteShown.size}-${item}`;
      const label = el("label", { class: "saved-card-note-prompt", "data-testid": "saved-card-note-prompt", for: input.id }, shownText(prompt));
      if (prompt.draft) label.dataset.wording = "draft";
      box.append(label);
    }
    // Enter, or leaving the field, keeps what was typed (empty: no note);
    // Escape leaves the note as it was. Either way the field closes.
    let done = false;
    const finish = (keep: boolean): void => {
      if (done) return;
      done = true;
      if (openFields.get(item)?.input === input) openFields.delete(item);
      editing.delete(item);
      const change = keep ? noteChange(record.entries(), item, input.value) : null;
      if (change) {
        try {
          // The student's act: one `note` entry (evidence/note.ts).
          record.append(change);
        } catch (err) {
          noteFailures.push({ item, detail: String(err) });
        }
      }
      later();
    };
    input.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        finish(true);
      } else if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        finish(false);
      }
    });
    input.addEventListener("blur", () => {
      if (!pressing) return finish(true);
      afterPress.push(() => finish(true));
      // A release the page never sees (outside the window) still closes it.
      if (pressTimer === null) pressTimer = setTimeout(() => ((pressing = false), flushPress()), 2000);
    });
    openFields.set(item, { input, finish });
    box.append(input);
    return box;
  };

  // ---- Plan 020, RN1: the rich card's facts, the tools and the "none match" line
  const pageParamsOf = (page: string | null): Readonly<Record<string, string>> | null => {
    const p = ctx.sim.pages.list.find((x) => x.id === (ctx.sim.pages.retired?.[page ?? ""] ?? page)) as { params?: Readonly<Record<string, string>> } | undefined;
    return p?.params ?? null;
  };
  const faceFactsOf = (entries: readonly EvidenceEntry[], saved: SavedEntry): RunCardFaceFacts | null => {
    if (!rich) return null;
    // A companion's item (another simulation's frame) keeps the plain card.
    if (saved.frame !== undefined) return null;
    const end = saved.itemKind === "run" ? runEndOf(entries, saved.startedSeq, lifecycle) : null;
    const endSeq = end && end.kind !== "open" ? end.endSeq : null;
    try {
      return rich.face.facts({ entries, saved, endSeq, pageParams: pageParamsOf(saved.page), word: rich.words.word });
    } catch {
      return null;
    }
  };
  const none = el("p", { class: "saved-runs-none", "data-testid": "saved-runs-none" }, rich ? rich.words.word("W-NB-rc-none") : "");
  none.hidden = true;
  if (rich) list.before(none);
  let toolsMounted = false;
  let wideWatch: MutationObserver | null = null;
  const mountTools = (): void => {
    if (!rich || toolsMounted) return;
    const slot = root.closest(".notebook")?.querySelector<HTMLElement>('[data-testid="notebook-runs-tools"]') ?? null;
    if (!slot) return;
    toolsMounted = true;
    rich.mountTools(slot, () => later());
    // The arrangement applies only while wide: a change of width re-renders.
    const column = root.closest<HTMLElement>(".surface-left");
    if (column && typeof MutationObserver !== "undefined") {
      wideWatch = new MutationObserver(() => later());
      wideWatch.observe(column, { attributes: true, attributeFilter: ["data-notebook"] });
    }
  };

  const renderShelf = (): void => {
    const entries = record.entries();
    const items = [...shelf(entries)].reverse();
    empty.hidden = items.length > 0;
    const keep = new Set<string>();
    const ordered: HTMLLIElement[] = [];
    // RN1: each item's face facts, and the li of each item (for the wide tab's arrangement).
    const faces = new Map<string, RunCardFaceFacts>();
    const liOf = new Map<string, HTMLLIElement>();
    for (const saved of items) {
      keep.add(saved.item);
      load(saved.item);
      const got = cache.get(saved.item) ?? { picture: null, state: null };
      const model = cardModel(entries, saved, got.state, cardContext(saved));
      const replay = cardReplay(entries, saved, cache.has(saved.item) ? got.replay : undefined);
      const facts = rich ? faceFactsOf(entries, saved) : null;
      if (facts) faces.set(saved.item, facts);
      const peak = got.peak ?? null;
      const key = JSON.stringify([model, got.picture !== null, got.picture?.length ?? 0, cache.has(saved.item), replay, ...(rich ? [facts, peak?.length ?? 0] : [])]);
      const prev = shown.get(saved.item);
      let li: HTMLLIElement;
      if (prev && prev.key === key) li = prev.li;
      else {
        const open = prev?.li.querySelector("details")?.open ?? false;
        const fresh = cardOf(saved, model, got.picture, open, replay, facts ? { facts, peak } : null);
        li = fresh;
        if (prev) {
          // Plan 019, N1: the card's <li> stays (so a note field being typed
          // in is never taken out of the document); its attributes and its
          // <details> are the fresh card's.
          li = prev.li;
          for (const a of [...li.attributes]) if (!fresh.hasAttribute(a.name)) li.removeAttribute(a.name);
          for (const a of [...fresh.attributes]) li.setAttribute(a.name, a.value);
          const details = fresh.querySelector(":scope > details")!;
          const was = li.querySelector(":scope > details");
          if (was) was.replaceWith(details);
          else li.prepend(details);
        }
        shown.set(saved.item, { li, key });
      }
      // The note area, last in the card; rebuilt only when what it shows changes.
      const view = noteView(entries, saved.item, editing.get(saved.item) ?? null);
      const noteKey = JSON.stringify(view);
      let note = noteShown.get(saved.item);
      if (!note || note.key !== noteKey) {
        note?.el.remove();
        note = { el: noteAreaOf(saved.item, view), key: noteKey };
        noteShown.set(saved.item, note);
      }
      if (li.lastElementChild !== note.el) li.append(note.el);
      li.classList.toggle("saved-card-noting", view.mode === "editing");
      ordered.push(li);
      liOf.set(saved.item, li);
    }
    // RN1: while the notebook is wide, the tools' sort and filter (presentation only; nothing is recorded).
    if (rich) {
      list.dataset.rich = "true";
      mountTools();
      const wide = root.closest('[data-notebook="wide"]') !== null;
      if (wide) {
        const inClaims = itemsInClaims(entries, new Map(deriveRunCores(entries, lifecycle).map((r) => [r.core.run, r.core.startedSeq])), items);
        const cards: ArrangeCard[] = items.map((saved) => ({ saved, inClaim: inClaims.has(saved.item), facts: faces.get(saved.item) ?? null }));
        const arranged = arrangeCards(cards, rich.state(), rich.face).map((c) => liOf.get(c.saved.item)!);
        ordered.splice(0, ordered.length, ...arranged);
      }
      none.hidden = !(items.length > 0 && ordered.length === 0);
    }
    for (const item of [...shown.keys()]) if (!keep.has(item)) shown.delete(item);
    for (const item of [...noteShown.keys()]) {
      if (keep.has(item)) continue;
      noteShown.delete(item);
      editing.delete(item);
    }
    const same = ordered.length === list.children.length && ordered.every((li, i) => list.children[i] === li);
    if (!same) list.replaceChildren(...ordered);
    // A field just opened takes the focus; the list scrolls so the whole field
    // shows (on wildfire's short shelf the card's top alone leaves it below the
    // fold), keeping as much of the card above it as fits.
    if (focusNote !== null) {
      const area = noteShown.get(focusNote)?.el ?? null;
      const input = area?.querySelector("input") ?? null;
      const li = shown.get(focusNote)?.li ?? null;
      focusNote = null;
      if (area && input && li) {
        // Positions in the list's scrolled content.
        const origin = list.getBoundingClientRect().top - list.scrollTop;
        const liTop = li.getBoundingClientRect().top - origin;
        const areaBottom = area.getBoundingClientRect().bottom - origin;
        if (liTop < list.scrollTop) list.scrollTop = liTop;
        if (areaBottom > list.scrollTop + list.clientHeight) list.scrollTop = Math.max(0, areaBottom - list.clientHeight);
        input.focus({ preventScroll: true });
        input.setSelectionRange(input.value.length, input.value.length);
      }
    }
  };

  const renderControl = (): void => {
    // L6c: the run of the model in view.
    const offer = offerOf(record.entries(), shownSource().phase.current);
    saveRun.hidden = offer.run === null;
    saveMoment.hidden = offer.moment === null;
    saveRun.disabled = saveMoment.disabled = busy;
    saveRow.hidden = saveRun.hidden && saveMoment.hidden;
    status.textContent = statusText;
  };

  let queued = false;
  const later = (): void => {
    if (queued) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      renderControl();
      renderShelf();
    });
  };

  // ---- pictures: from a task (a message handler or a press), never a frame callback
  // L6c: by the source's own capture.
  const takePicture = (s: Source): Promise<string | null> => s.capture.take().then((r) => (r.ok ? r.picture : null), () => null);

  // ---- the end state (K8)
  const tryPair = (): void => {
    if (!pendingState || !lifecycle) return;
    const entries = record.entries();
    const paired = pairState(entries, pendingState, loadSeq, lifecycle);
    if (paired.kind === "pending") return;
    const { state } = pendingState;
    pendingState = null;
    if (paired.kind !== "run" || paired.startedSeq <= loadSeq) return;
    if (own.held && own.held.startedSeq === paired.startedSeq) own.held.state = state;
    const sessionId = sessionAt(entries, paired.startedSeq);
    if (sessionId === null) return;
    const item = itemIdOf({ sessionId, startedSeq: paired.startedSeq, pausedSeq: null });
    // A run saved while it was open gets its end state when it ends.
    if (entries.some((e) => e.kind === "saved" && e.item === item)) {
      void content
        .put(item, "state", state)
        .then(() => {
          const got = cache.get(item);
          if (got) cache.set(item, { ...got, state });
          later();
        })
        .catch(() => undefined);
    }
  };

  // V7: a run saved while it was open has its replay piece completed when it
  // ends, if the simulation's record is still that run's and has gone on
  // from what was stored. Otherwise the piece stays as saved. L6c: by the
  // source whose run ended (its run hook and member).
  const completeReplay = (src: Source, startedSeq: number): void => {
    const run = src.run;
    const member = src.member;
    if (!run || startedSeq <= loadSeq) return;
    const entries = record.entries();
    const sessionId = sessionAt(entries, startedSeq);
    if (sessionId === null) return;
    const item = itemIdOf({ sessionId, startedSeq, pausedSeq: null });
    const saved = entries.find((e): e is SavedEntry => e.kind === "saved" && e.item === item);
    if (!saved?.reproducible) return;
    const read = run.read();
    const build = run.build();
    const started = (entries.find((x) => x.seq === startedSeq) as { data?: unknown } | undefined)?.data;
    void content
      .get(item, "replay")
      .then(async (line) => {
        const was = line?.value;
        if (!member.isPiece(was)) return;
        const next = await replayPieceOf(read, started, was.params, build, navigator.userAgent, member);
        if (!next.piece || !member.continues(was, next.piece) || next.piece.ticks < was.ticks) return;
        // Plan 019, N3: the display state stays the one read at the save.
        await content.put(item, "replay", withDisplay(next.piece, was.display ?? null));
        replayCompletions.push({ item, from: was.ticks, to: next.piece.ticks });
      })
      .catch(() => undefined);
  };
  const replayCompletions: { item: string; from: number; to: number }[] = [];

  // ---- Plan 020, RN1: the picture at the peak of the page's own run (only with the rich cards and a live reader)
  // Once a second while the run is running (a task, never a frame callback: capture.ts), the face's live reader gives
  // the main series' points since the last read; when they hold a new maximum, the map is captured (the same capture as
  // the card's picture) and replaces the one kept. Kept in memory for the run, as `held` is (K6), until the next run
  // starts or the page changes; written to the content store (its own key, peakKey) when the run is saved, and again
  // at each new maximum after it was saved while open. Nothing is written for a run the student does not save.
  interface PeakHeld {
    readonly startedSeq: number;
    state: PeakState;
    // The maximum the kept picture was taken at (0: none yet).
    shotBest: number;
    picture: string | null;
    taking: boolean;
  }
  let peak: PeakHeld | null = null;
  let peakTimer: ReturnType<typeof setInterval> | null = null;
  const peakLog: { point: number; best: number; ms: number; ok: boolean }[] = [];
  const liveRead: RunCardLiveRead | null = rich?.face.liveRead ? rich.face.liveRead(ctx.frame) : null;
  const peakItem = (startedSeq: number): string | null => {
    const entries = record.entries();
    const sessionId = sessionAt(entries, startedSeq);
    if (sessionId === null) return null;
    const item = itemIdOf({ sessionId, startedSeq, pausedSeq: null });
    return shelf(entries).some((x) => x.item === item) ? item : null;
  };
  const storePeak = (h: PeakHeld): void => {
    const item = peakItem(h.startedSeq);
    if (item === null || h.picture === null) return;
    const picture = h.picture;
    void content
      .put(peakKey(item), "picture", picture)
      .then(() => {
        const got = cache.get(item);
        if (got) cache.set(item, { ...got, peak: picture });
        later();
      })
      .catch(() => undefined);
  };
  const peakRead = (): void => {
    const h = peak;
    if (!h || !liveRead) return;
    let r: ReturnType<RunCardLiveRead> = null;
    try {
      r = liveRead(h.state.from);
    } catch {
      r = null;
    }
    if (!r) return;
    h.state = peakStep(h.state, r.values).state;
    if (h.state.best <= h.shotBest || h.taking) return;
    const best = h.state.best;
    h.taking = true;
    const t0 = performance.now();
    void own.capture
      .take()
      .then(
        (res) => {
          peakLog.push({ point: h.state.from - 1, best, ms: Math.round(performance.now() - t0), ok: res.ok });
          if (peak !== h || !res.ok) return;
          h.picture = res.picture;
          h.shotBest = best;
          storePeak(h);
        },
        () => undefined,
      )
      .finally(() => {
        h.taking = false;
      });
  };
  const stopPeakTimer = (): void => {
    if (peakTimer !== null) clearInterval(peakTimer);
    peakTimer = null;
  };
  const peakPhase = (after: SimRunPhase | null, e: EvidenceEntry): void => {
    if (!liveRead) return;
    if (e.kind === "rung" || e.kind === "session") {
      stopPeakTimer();
      peak = null;
      return;
    }
    if (!after) return;
    if (after.phase === "running" && after.startedSeq !== null) {
      if (!peak || peak.startedSeq !== after.startedSeq) peak = { startedSeq: after.startedSeq, state: PEAK_START, shotBest: 0, picture: null, taking: false };
      if (peakTimer === null) peakTimer = setInterval(peakRead, 1000);
    } else if (peakTimer !== null) {
      stopPeakTimer();
      // The last points before the pause or the end.
      peakRead();
    }
  };

  // L6c: each source's phase steps by the entry (its own frame's stream events and the page's shared entries).
  const step = (src: Source, e: EvidenceEntry): void => {
    const before = src.phase.current;
    const after = feedOf(src, e);
    if (src === own) peakPhase(after, e);
    if (after && e.kind === "student-event" && after.phase === "ended" && before.phase !== "ended" && after.startedSeq !== null) {
      completeReplay(src, after.startedSeq);
    }
    if (after && e.kind === "student-event") {
      // A run ended by itself: its picture now, held for its window (K6).
      if (after.phase === "ended" && after.ended === "completed" && after.startedSeq !== null && before.phase !== "ended") {
        const startedSeq = after.startedSeq;
        src.held = { startedSeq, picture: null, state: null };
        void takePicture(src).then((picture) => {
          if (src.held?.startedSeq === startedSeq) src.held.picture = picture;
        });
      }
      // A pause began: the moment's picture now.
      if (after.phase === "paused" && after.pausedSeq !== null && after.pausedSeq !== before.pausedSeq) {
        const pausedSeq = after.pausedSeq;
        src.heldMoment = { pausedSeq, picture: null };
        void takePicture(src).then((picture) => {
          if (src.heldMoment?.pausedSeq === pausedSeq) src.heldMoment.picture = picture;
        });
      }
      // The window moved to another run: what was held for the old one goes.
      if (src.held && after.saveable?.startedSeq !== src.held.startedSeq) src.held = null;
    }
    if (e.kind === "rung" || e.kind === "session") src.held = src.heldMoment = null;
    // A new run: what was said about the last save no longer applies.
    if (after && after.phase === "running" && before.phase !== "running" && before.phase !== "paused") statusText = "";
  };
  const unsubscribeRecord = record.subscribe((e) => {
    for (const src of sources()) step(src, e);
    tryPair();
    later();
  });
  const unsubscribeState = ctx.host.subscribeState((report) => {
    pendingState = { ends: report.ends, endsAtHello: report.endsAtHello, state: report.state };
    tryPair();
  });
  // Once per document, on every hello (V0): the capture registers the
  // document; the phase goes idle, keeping the window (A9).
  const helloOf = (src: Source) => (): void => {
    src.capture.register();
    src.phase.handshake();
    later();
  };
  const unsubscribeHello = ctx.host.subscribeHello(helloOf(own));

  // ---- the student's presses
  const save = async (kind: "run" | "moment"): Promise<void> => {
    if (busy) return;
    // L6c: the source of the model in view: its phase, run hook, capture, frame and member.
    const src = shownSource();
    const { phase, run, member } = src;
    const entries = record.entries();
    const offer = offerOf(entries, phase.current);
    const target = kind === "run" ? offer.run : offer.moment;
    if (!target) return;
    const pausedSeq = kind === "moment" && offer.moment ? offer.moment.pausedSeq : null;
    // The identity is taken at the press (K2).
    const id = itemOf(entries, target.startedSeq, pausedSeq);
    if (!id) return;
    const win = phase.current.saveable;
    const runEnded = kind === "run" && win !== null && win.startedSeq === target.startedSeq && win.endedSeq !== null;
    // The picture: the one held for this moment or ended run; else, while the
    // run is open, one taken now (from this press's task). An ended run whose
    // picture was not held has none: the screen no longer shows it.
    const { held, heldMoment } = src;
    const heldPicture = kind === "moment" ? (heldMoment?.pausedSeq === pausedSeq ? heldMoment.picture : null) : held?.startedSeq === target.startedSeq ? held.picture : null;
    const picturePromise: Promise<string | null> = heldPicture !== null || runEnded ? Promise.resolve(heldPicture) : takePicture(src);
    // Plan 025, unit RP8 (the owner's decision of 2026-12-10, docs/completion/025-RP8.md): a moment has a `state`
    // piece when the simulation's member reads one from the stop entry's data (`momentStateOf`); no other member
    // does, so flood's, wildfire's and the Lab's moments keep the pieces they had.
    const stopData = pausedSeq === null ? null : (entries.find((e) => e.seq === pausedSeq) as { data?: unknown } | undefined)?.data;
    const state = kind === "run" ? (held?.startedSeq === target.startedSeq ? held.state : null) : momentStateOf(member, stopData);
    // The run's record and model state, read at the press (V7).
    const runRead = run ? run.read() : null;
    const build = run ? run.build() : null;
    // Plan 019, N3: what the page shows, read at the press too.
    const view = run?.view ? run.view() : null;
    const started = (entries.find((e) => e.seq === target.startedSeq) as { data?: unknown } | undefined)?.data;
    busy = true;
    statusText = W.saving;
    renderControl();
    const [picture, replay] = await Promise.all([
      picturePromise,
      replayPieceOf(runRead, started, frameParams(src.liveFrame.getAttribute("src")), build, navigator.userAgent, member),
    ]);
    const pieces: Partial<Record<ContentPiece, unknown>> = {};
    if (picture !== null) pieces.picture = picture;
    if (state !== null && state !== undefined) pieces.state = state;
    if (replay.piece) pieces.replay = withDisplay(replay.piece, displayOf(member, runRead, view));
    // L6c: a companion's item carries its frame (L3; evidence/saved.ts writes it last).
    const outcome = await saveItem(record, content, { kind: "saved", ...id, ...replay.status, ...(src.frame !== null ? { frame: src.frame } : {}) }, pieces);
    busy = false;
    if (outcome.ok) {
      cache.set(id.item, { picture, state: state ?? null, ...(rich ? { peak: cache.get(id.item)?.peak ?? null } : {}) });
      // RN1: the run's picture at the peak, if one was taken (its own key; written after the item is on the shelf).
      if (kind === "run" && peak && peak.startedSeq === target.startedSeq && peak.picture !== null) storePeak(peak);
      statusText = o.savedWord ?? W.saved;
      // Plan 019, N1: the new card opens its note field, with the prompt.
      editing.clear();
      openNote(id.item, true);
    } else {
      statusText = kind === "run" ? W.notSavedRun : W.notSavedMoment;
      saveFailures.push({ item: id.item, reason: outcome.reason, detail: outcome.detail });
    }
    later();
  };
  const saveFailures: { item: string; reason: string; detail: string }[] = [];
  saveRun.addEventListener("click", () => void save("run"));
  saveMoment.addEventListener("click", () => void save("moment"));

  renderControl();
  renderShelf();
  // RN1: once the notebook has taken the shelf (main.ts mounts it right after), the tools go into its slot.
  if (rich) later();

  // L6c: a companion frame's source, from features/companion.ts once the frame exists.
  const addSource = (fs: FrameSource): boolean => {
    const srcMember = runRecordOf(fs.sim);
    const phases = fs.sim.runPhase;
    if (!srcMember || !phases || companions.has(fs.id)) return false;
    const src: Source = {
      id: fs.id,
      frame: fs.frame,
      sim: fs.sim,
      member: srcMember,
      lifecycle: fs.sim.runLifecycle ?? null,
      phase: phases.create(),
      run: fs.run,
      capture: fs.capture,
      liveFrame: fs.liveFrame,
      held: null,
      heldMoment: null,
      viewer: null,
      unsubscribeHello: () => {},
    };
    for (const e of record.entries()) feedOf(src, e);
    src.viewer = viewerOf(src);
    src.unsubscribeHello = fs.subscribeHello(helloOf(src));
    companions.set(fs.id, src);
    later();
    return true;
  };
  // Plan 025, unit SB-D: the storyboard's read of the shelf; `replay` is the card's Replay button's own path.
  const shelfItem = (item: string): SavedEntry | null => shelf(record.entries()).find((s) => s.item === item) ?? null;
  const story: ShelfStory = {
    content,
    canReplay(item) {
      const saved = shelfItem(item);
      return saved !== null && saved.reproducible && (sourceOfItem(saved)?.viewer ?? null) !== null;
    },
    replay(item, extras) {
      const saved = shelfItem(item);
      const v = saved ? (sourceOfItem(saved)?.viewer ?? null) : null;
      if (!saved || !v || !saved.reproducible) return false;
      const model = cardModel(record.entries(), saved, cache.get(item)?.state ?? null, cardContext(saved));
      void (extras ? v.open(saved, model.title, extras) : v.open(saved, model.title)).then(() => later());
      return true;
    },
  };
  const feature: SavedRuns = {
    story,
    addSource,
    show(id) {
      shownId = id;
      later();
    },
    unsavedEndedRun: () => unsavedEndedRun(record.entries(), phase.current),
    dispose() {
      unsubscribeRecord();
      unsubscribeState();
      unsubscribeHello();
      stopPeakTimer();
      wideWatch?.disconnect();
      for (const t of PRESS_EVENTS) document.removeEventListener(t, onPress, true);
      for (const t of RELEASE_EVENTS) document.removeEventListener(t, onRelease, true);
      if (pressTimer !== null) clearTimeout(pressTimer);
      for (const src of sources()) {
        src.viewer?.dispose();
        if (src !== own) src.unsubscribeHello();
      }
      root.remove();
    },
  };
  // Debug: window.__hazbot.savedRuns (plain data only).
  ctx.debug.savedRuns = {
    status: () =>
      JSON.parse(
        JSON.stringify({
          phase: phase.current,
          loadSeq,
          busy,
          offer: offerOf(record.entries(), phase.current),
          unsavedEndedRun: feature.unsavedEndedRun(),
          held: own.held ? { startedSeq: own.held.startedSeq, picture: own.held.picture !== null, state: own.held.state !== null } : null,
          heldMoment: own.heldMoment ? { pausedSeq: own.heldMoment.pausedSeq, picture: own.heldMoment.picture !== null } : null,
          failures: saveFailures,
        }),
      ),
    heldPicture: () => own.held?.picture ?? null,
    // Plan 020, RN1: the rich cards (null without them), the picture at the peak kept for the run, each capture taken
    // for it, and each card's face facts (read only).
    runCards: () =>
      rich
        ? JSON.parse(
            JSON.stringify({
              state: rich.state(),
              peak: peak ? { startedSeq: peak.startedSeq, from: peak.state.from, best: peak.state.best, shotBest: peak.shotBest, picture: peak.picture !== null } : null,
              captures: peakLog,
              faces: [...shelf(record.entries())].reverse().map((s) => ({ item: s.item, flip: rich.flipOf(s.item), facts: faceFactsOf(record.entries(), s) })),
            }),
          )
        : null,
    // Plan 019, N1: each card's note area as shown, newest card first, and
    // any note the record refused (read only).
    notes: () => {
      const entries = record.entries();
      return [...shelf(entries)].reverse().map((s) => ({ item: s.item, ...noteView(entries, s.item, editing.get(s.item) ?? null) }));
    },
    noteFailures: () => noteFailures.map((f) => ({ ...f })),
    cards: () => {
      const entries = record.entries();
      return JSON.parse(JSON.stringify([...shelf(entries)].reverse().map((s) => cardModel(entries, s, cache.get(s.item)?.state ?? null, cardContext(s)))));
    },
    // V7: an item's `replay` piece as stored, or null.
    replayPiece: async (item: string) => (await content.get(item, "replay"))?.value ?? null,
    replayCompletions: () => replayCompletions.map((c) => ({ ...c })),
    // V8: the replay viewer, as plain data (read only).
    // L6c: the viewer open now (a companion item's opens its frame's), else the page's own.
    viewer: () => JSON.parse(JSON.stringify((openViewer() ?? viewer)?.status() ?? null)),
    // L6c: the sources, one per frame (plain data): the page's own first, then each companion frame's.
    sources: () =>
      JSON.parse(
        JSON.stringify({
          shown: shownId,
          sources: sources().map((src) => ({ id: src.id, frame: src.frame, sim: src.sim.key, phase: src.phase.current, offer: offerOf(record.entries(), src.phase.current), replay: src.viewer !== null })),
        }),
      ),
    // V8: what each card on the shelf offers (read only).
    replayOffers: () => {
      const entries = record.entries();
      return JSON.parse(
        JSON.stringify([...shelf(entries)].reverse().map((s) => ({ item: s.item, ...cardReplay(entries, s, cache.has(s.item) ? cache.get(s.item)?.replay : undefined) }))),
      );
    },
    // V7: the digest of the live simulation's model state now (read only).
    liveDigest: async () => {
      const s = o.run?.modelState();
      return s ? member.digest(s) : null;
    },
    // V7, the headless check: replays an item in a second frame and compares
    // its digest at the item's last tick with the item's.
    checkReplay: (item: string, options: ReplayCheckOptions = {}) => checkReplay(content, o.run ?? null, ctx.sim.key, item, options, member),
  };
  return feature;
}

// ---- The headless replay check (V7; no viewer) ------------------------------------------

// One replay of the item in the check's frame.
export interface ReplayPass {
  // Advance in 8 ms slices with a yield between (K13); otherwise in one go.
  readonly slices?: boolean;
  // A changed piece to replay instead of the stored one (a test's altered step).
  // The simulation's own piece (wildfire's `ReplayPiece`, flood's `FloodReplayPiece`).
  readonly alter?: (piece: ReplayPiece) => ReplayPiece;
}

export interface ReplayCheckOptions {
  // Each pass loads the record afresh into the same frame; default one pass in one go.
  readonly passes?: readonly ReplayPass[];
  // Leave the second frame in the document (the caller removes it).
  readonly keep?: boolean;
}

export const REPLAY_CHECK_FRAME = "replay-check-frame";
const SLICE_MS = 8;

async function checkReplay(content: ContentStore, run: RunPort | null, simKey: string, item: string, o: ReplayCheckOptions, member: SimRunRecord): Promise<unknown> {
  const fail = (reason: string, extra: object = {}) => ({ ok: false, reason, ...extra });
  if (!run) return fail("no run hook");
  const stored = (await content.get(item, "replay"))?.value;
  if (!member.isPiece(stored)) return fail("the item has no replay piece");
  const frame = document.createElement("iframe");
  frame.dataset.testid = REPLAY_CHECK_FRAME;
  frame.title = "Replay check";
  frame.allow = "fullscreen 'none'";
  // Off screen, at a real size, so the simulation lays out as it does live.
  frame.style.cssText = "position:fixed;left:-20000px;top:0;width:1092px;height:702px;border:0;";
  frame.src = simUrl(member.replayQuery(stored.params, stored), simKey);
  document.body.append(frame);
  try {
    const replayer = run.replayer(frame);
    if (!replayer) return fail("no replayer for that frame");
    const loadStarted = performance.now();
    while (!replayer.ready()) {
      if (performance.now() - loadStarted > 600_000) return fail("the replay instance did not load");
      await new Promise((r) => setTimeout(r, 250));
    }
    const loadMs = performance.now() - loadStarted;
    const results: unknown[] = [];
    for (const pass of o.passes ?? [{}]) {
      const piece = pass.alter ? (pass.alter(stored) as unknown as typeof stored) : stored;
      const record = member.unpack(piece);
      if (!record) {
        results.push(fail("the replay piece does not unpack"));
        continue;
      }
      // A load that never settles (a record the instance cannot build) fails the check.
      const refused = await Promise.race([
        replayer.load(record),
        new Promise<string>((r) => setTimeout(() => r("the replay instance did not finish loading the record in 120 s"), 120_000)),
      ]);
      if (refused !== null) {
        results.push(fail(`the replay instance refused the record: ${refused}`));
        continue;
      }
      const drive = await replayer.advanceTo(record.ticks, pass.slices ? { sliceMs: SLICE_MS } : {});
      const state = replayer.modelState();
      const digest = state ? await member.digest(state) : null;
      const own = replayer.read();
      results.push({
        ok: drive.ok && digest !== null,
        reason: drive.reason,
        exact: digest === stored.digest,
        digest,
        expected: stored.digest,
        ticks: record.ticks,
        reached: drive.progress?.ticks ?? null,
        firstDifference: drive.progress?.firstDifference ?? null,
        slices: drive.slices,
        computeMs: drive.computeMs,
        longestSliceMs: drive.longestSliceMs,
        // The replaying instance's own record: what it did, step for step.
        sameRecord: member.sameRecord(own, record),
        // Wildfire: burned cells and model time; flood: model time.
        ...member.checkFacts(state ?? null),
      });
    }
    return { ok: true, loadMs, engine: browserEngine(navigator.userAgent), savedEngine: stored.engine, results };
  } finally {
    if (!o.keep) frame.remove();
  }
}
