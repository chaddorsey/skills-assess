// Plan 018, unit RR1: the shape of a simulation's saved-runs member (its
// adapter's `runRecord`; features/run-record.ts says what it is for and how
// the shelf and viewer find it). Types only. Here, not under features/, because
// a member lives under sims/ and nothing under sims/ may import features/
// (actions/import-graph.test.ts, "nothing under sims/ realises an action").
import type { SimRunRead } from "@hazbot/contracts";
import type { RunCardFace } from "./run-card-face";
import type { Reproducibility } from "./saved";

// The fields every stored `replay` piece has beside the simulation's record
// (evidence/saved.ts, REPLAY_PIECE_FORMAT and its comment).
export interface RunPieceCommon {
  readonly pieceFormat: number;
  readonly params: string;
  readonly build: string;
  readonly digest: string;
  readonly engine: { readonly family: string; readonly major: number };
  // Plan 019, unit N3 (optional, last): what the live page showed during the run (RunDisplayState), filled by the
  // simulation's `replayView.display` at the save and kept when a later read completes the piece. Nothing reads it
  // yet: the replay shows every tab for now (the owner, 2026-12-06), and a later change can restrict it to this.
  readonly display?: RunDisplayState;
}

// ---- Plan 019, unit N3: the replay is the simulation -------------------------------------------

// The owner (plan 019 section 6d): "save the state of what was visible (tabs/controls) and not visible during a run
// as metadata so we can change that later." One common shape for every simulation, filled by its member; every
// name in it is the simulation's own (its tab and control names, its settings' keys).
export const RUN_DISPLAY_FORMAT = 1;
export interface RunDisplayState {
  readonly format: typeof RUN_DISPLAY_FORMAT;
  // The simulation's tabs: shown on the page during the run, and not shown.
  readonly tabs: { readonly shown: readonly string[]; readonly hidden: readonly string[] };
  // The simulation's controls whose presence the page's settings decide: shown and usable; shown but never usable
  // in this page (an availability flag off); not shown.
  readonly controls: { readonly shown: readonly string[]; readonly unavailable: readonly string[]; readonly hidden: readonly string[] };
  // The tab open at the save, by name; null when there is none or it could not be read.
  readonly open: string | null;
  // The simulation's own settings these were read from, as the run's resolved configuration held them.
  readonly settings: { readonly [key: string]: unknown };
}

// A control of the simulation: a name, and a CSS selector for it in the simulation's own document.
export interface ReplayControl {
  readonly id: string;
  readonly selector: string;
}

// What a simulation supplies so its replay is the simulation itself, looked at but never changed (an optional part
// of the saved-runs member; without it the replay frame stays inert, as plan 005 built it).
export interface SimReplayView<Read = any> {
  // The replay frame's query: the replay query with the simulation's replay mode on. The simulation's patch then
  // disables every control that would change the run, so the frame may take the student's clicks.
  query(replayQuery: string): string;
  // The simulation's viewing controls (usable in the replay, as in a live run) and the controls that would change
  // the run (disabled in the replay, or not shown there). Lists only: the common viewer never reaches into the frame.
  readonly viewing: readonly ReplayControl[];
  readonly runChanging: readonly ReplayControl[];
  // The live page's display state during a run, from the run read at the save (its resolved configuration) and the
  // run hook's view read (the tab open now; null when it cannot be read). Null when the read has none.
  display(read: Read, view: unknown): RunDisplayState | null;
}

// A stored piece: the common fields, and a record of `ticks` ticks.
export interface RunPiece extends RunPieceCommon {
  readonly ticks: number;
}

// What K12 is decided from (evidence/saved.ts `ReplayFacts`, for any simulation).
export interface RunFacts<Read> {
  // The hook's read at the save; null when the simulation has no run now, or
  // "no-hook" when it has no run hook.
  readonly run: Read | null | "no-hook";
  // The data of the run's first `SimulationStarted`.
  readonly started: unknown;
  readonly params: string | null;
  readonly build: string | null;
  // The digest of the read's model state, or null.
  readonly digest: string | null;
}

export type CardStatus = "finished" | "stopped-early" | "running" | "moment";

// Per zone (or series), points [hour, value]; the last hour drawn.
export interface Graph {
  readonly zones: readonly (readonly (readonly [number, number])[])[];
  readonly endHour: number;
}

// A card's simulation lines.
export interface SimRunCard<Outcome = unknown> {
  // The setup lines, from the run's `SimulationStarted` data.
  setup(startData: unknown): readonly string[];
  // Absent: the card has no outcome line and no graph.
  readonly outcome?: {
    // From an end or stop entry's data, or from an end state.
    read(data: unknown): Outcome | null;
    words(o: Outcome, status: CardStatus): string;
    graph(o: Outcome | null): Graph | null;
    graphFromState(state: unknown): Graph | null;
  };
  // Plan 016, unit L6c (b): the label of this simulation's completed run `n` (its own ordinal) when a saved item of it is
  // offered among the statement card's evidence choices on another simulation's page (the companion page), told apart
  // from that page's own "Run n". Null when its words may not be shown there (a draft without drafts=1); absent, a
  // saved run of this simulation is never offered on another simulation's card.
  choiceLabel?(n: number): string | null;
  // Plan 026, unit S1 (optional): this simulation's own title for a saved item's card, in place of the shared "Run n"
  // and "Moment in run n" (features/saved-runs.ts cardModel). `n`: the run's started number, null when the lifecycle
  // gave it none; `stopData`: the data of a moment's stop entry (null for a run). Null or "": the shared title
  // stands (the words may not be shown, or the simulation has none for this case). Absent: as before.
  title?(info: { readonly n: number | null; readonly kind: "run" | "moment"; readonly stopData: unknown }): string | null;
  // Plan 028, unit FX (optional; the owner's D-paused-card, 2026-12-10): true when this simulation counts a paused run
  // as closed (its facts member's rule), so a saved run's card reads "Paused" while its run is paused, not "Still
  // running" (features/saved-runs.ts cardModel). Absent: "Still running", as before (flood, wildfire, the Lab).
  readonly pausedIsClosed?: boolean;
  // Plan 020, unit RN1 (optional): the rich card face (evidence/run-card-face.ts), drawn only behind notebook=1 and when
  // its words may be shown (features/run-cards.ts). Absent: the card is as before.
  readonly face?: RunCardFace;
}

export interface SimRunRecord<Read extends SimRunRead = any, Piece extends RunPiece = any, Rec extends { readonly ticks: number } = any> {
  reproducibility(f: RunFacts<Read>): Reproducibility;
  // The piece for a reproducible read (its state is not stored).
  piece(run: Read, common: RunPieceCommon): Piece;
  isPiece(x: unknown): x is Piece;
  // The record the replay instance loads; null when the piece does not unpack.
  unpack(piece: Piece): Rec | null;
  // The replay frame's query from the page's parameters as saved.
  replayQuery(params: string, piece: Piece): string;
  // K11.
  digest(state: unknown): Promise<string>;
  // A piece read later of the same run that has gone on from `was`.
  continues(was: Piece, next: Piece): boolean;
  // Model minutes after each count of ticks, 0..ticks.
  tickMinutes(record: Rec): number[];
  // The replay instance's own record (Replayer.read()) did what `record` says.
  sameRecord(own: unknown, record: Rec): boolean;
  // What the headless check reports of the state reached, beside the digest.
  checkFacts(state: unknown): { readonly [key: string]: unknown };
  readonly card: SimRunCard;
  // Plan 026, unit S2 (optional): the film's position words from the model minutes at the tick shown and at the last
  // tick (`tickMinutes`), in place of the shared "Hour h of H" (features/replay.ts). Null or "": the shared words
  // stand. Absent: as before.
  positionWords?(minutesAt: number, minutesLast: number): string | null;
  // Plan 019, unit N3 (optional): the replay as the simulation, with its own tabs to flip.
  readonly replayView?: SimReplayView<Read>;
}
