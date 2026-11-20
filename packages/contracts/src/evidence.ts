// The evidence record (R26, K7): one append-only, gap-free sequence joining
// what the student did, every action taken toward the student, and the rung.
// It is the dispatcher's only log.

import type { Action, RejectionCode, Source } from "./actions";

export const EVIDENCE_KINDS = [
  "session",
  "student-event",
  "action-dispatched",
  "action-rejected",
  "action-expired",
  "hold-released",
  "hold-expired",
  "rung",
  "abandoned",
] as const;
export type EvidenceKind = (typeof EVIDENCE_KINDS)[number];

// One event from the simulation's log stream, as the LARA host delivers it:
// the simulation's `{action, data}` renamed to `name`, stamped on arrival.
export interface StreamEvent {
  readonly name: string;
  readonly data: unknown;
  readonly at: number;
}

interface EntryBase {
  // Gap-free, starting at 1, continuing across reloads and rung changes.
  readonly seq: number;
  // Milliseconds since the epoch, stamped when appended.
  readonly at: number;
  // The rung id current when appended; null before the first rung is entered.
  readonly rung: string | null;
}

export interface SessionEntry extends EntryBase {
  readonly kind: "session";
  readonly sessionId: string;
  // False when browser storage was unavailable and the record is in memory only.
  readonly persisted: boolean;
}
export interface StudentEventEntry extends EntryBase {
  readonly kind: "student-event";
  readonly name: string;
  readonly data: unknown;
}
export interface ActionDispatchedEntry extends EntryBase {
  readonly kind: "action-dispatched";
  readonly source: Source;
  readonly action: Action;
}
export interface ActionRejectedEntry extends EntryBase {
  readonly kind: "action-rejected";
  readonly source: string;
  // As received: a rejected action may not be a valid Action at all.
  readonly action: unknown;
  readonly code: RejectionCode;
  readonly reason: string;
}
export interface ActionExpiredEntry extends EntryBase {
  readonly kind: "action-expired";
  readonly source: Source;
  readonly action: Action;
  readonly dispatchedSeq: number;
}
export interface HoldReleasedEntry extends EntryBase {
  readonly kind: "hold-released";
  readonly holdSeq: number;
  readonly anchor: string;
  readonly until: string;
}
export interface HoldExpiredEntry extends EntryBase {
  readonly kind: "hold-expired";
  readonly holdSeq: number;
  readonly anchor: string;
  readonly maxMs: number;
}
export interface RungEntry extends EntryBase {
  readonly kind: "rung";
  readonly enteredRung: string;
}
// A run that was started and then restarted or reloaded before it ended.
export interface AbandonedEntry extends EntryBase {
  readonly kind: "abandoned";
  readonly startedSeq: number;
}

export type EvidenceEntry =
  | SessionEntry
  | StudentEventEntry
  | ActionDispatchedEntry
  | ActionRejectedEntry
  | ActionExpiredEntry
  | HoldReleasedEntry
  | HoldExpiredEntry
  | RungEntry
  | AbandonedEntry;

// An entry before the record stamps it.
export type EvidenceDraft = EvidenceEntry extends infer E
  ? E extends EvidenceEntry
    ? Omit<E, "seq" | "at" | "rung">
    : never
  : never;

// One record per completed run, derived from the entries (the stand-in for a
// notebook of experimental runs, origin D4).
export interface RunRecord {
  // 1-based, in order of completion.
  readonly run: number;
  readonly rung: string | null;
  readonly startedSeq: number;
  readonly endedSeq: number;
  readonly setup: {
    readonly zones: readonly { readonly vegetation: unknown; readonly terrainType: unknown; readonly droughtLevel: unknown }[];
    readonly wind: { readonly speed: number; readonly direction: number };
    readonly sparks: readonly { readonly x: number; readonly y: number }[];
  };
  // Model time, from the simulation's own outcome.
  readonly durationMinutes: number;
  readonly burned: readonly {
    readonly zoneIndex: number;
    readonly burnPercentage: number;
    readonly burnedAcres: number;
  }[];
  // Actions dispatched toward the student while the run was in progress.
  readonly supports: readonly { readonly seq: number; readonly source: Source; readonly type: string }[];
}
