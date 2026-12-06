// Plan 018, unit RR1: the shape of a simulation's saved-runs member (its
// adapter's `runRecord`; features/run-record.ts says what it is for and how
// the shelf and viewer find it). Types only. Here, not under features/, because
// a member lives under sims/ and nothing under sims/ may import features/
// (actions/import-graph.test.ts, "nothing under sims/ realises an action").
import type { SimRunRead } from "@hazbot/contracts";
import type { Reproducibility } from "./saved";

// The fields every stored `replay` piece has beside the simulation's record
// (evidence/saved.ts, REPLAY_PIECE_FORMAT and its comment).
export interface RunPieceCommon {
  readonly pieceFormat: number;
  readonly params: string;
  readonly build: string;
  readonly digest: string;
  readonly engine: { readonly family: string; readonly major: number };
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
}
