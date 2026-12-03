// The ladder's ports: everything it needs from the world, injected. The ladder
// imports nothing from realisers/, features/, actions/ (whose dispatcher
// reaches the realisers), the bridge or the DOM, and reads no clock: these
// shapes are structural copies of what apps/activity/src/actions/dispatcher.ts
// and apps/activity/src/evidence/record.ts provide, so the real objects plug in
// directly (docs/completion/E6.md, "Wiring").
import type {
  ActionRequest,
  AssistanceStamp,
  AttachmentEntry,
  EvidenceDraft,
  EvidenceEntry,
  SavedEntry,
  SignPickEntry,
  StudentEventEntry,
  Target,
  ThinkingEntry,
  UnsavedEntry,
} from "@hazbot/contracts";

// What `dispatch` settles with: the dispatcher's DispatchOutcome, widened.
export type LadderDispatchOutcome =
  | { readonly ok: true; readonly seq: number }
  | { readonly ok: false; readonly code: string; readonly reason: string; readonly seq: number };

// The dispatcher's DispatchHandle, as much of it as the ladder reads.
export interface LadderDispatchHandle {
  // Settles when the request's fate is in the record (dispatched, rejected, expired).
  readonly accepted: Promise<LadderDispatchOutcome>;
  // Settles with the same outcome once the realisation has also finished.
  readonly completed: Promise<LadderDispatchOutcome>;
}

// Cancels a scheduled call; calling it after the call ran does nothing.
export type Cancel = () => void;

export interface LadderPorts {
  // The single gate (dispatcher.dispatch). Every action the ladder takes goes here.
  dispatch(request: ActionRequest): LadderDispatchHandle;
  // The record's append, for `support` and `uptake` entries.
  append(draft: EvidenceDraft): EvidenceEntry;
  // The record's subscribe. When given, the ladder hears every new entry
  // (calls its own onEntry); without it the caller must call onEntry.
  subscribe?(listener: (entry: EvidenceEntry) => void): () => void;
  // Milliseconds; the record's clock. Never read from Date.
  now(): number;
  // Calls `fn` once after `ms` milliseconds.
  schedule(fn: () => void, ms: number): Cancel;
  // The record's entries at the time the ladder is created (record.entries()).
  // Read once, to carry fade, "has needed support" and whether a run is in
  // progress across a reload. Budget counts are NOT carried (E6.md, "Budget").
  history?: readonly EvidenceEntry[];
  // Where the thinking box is, as a dispatcher target. No such target exists in
  // the action contract yet (SURFACE_IDS is home / prompt / sim), so until
  // Unit E4/E7 adds one the thinking box has no wordless rung (E6.md).
  places?: { readonly thinkingBox?: Target };
  // The page's card (plan amendment 46: the ACTIVITY asks and tells, in the
  // thinking region; Hazbot does not speak). When given, words whose presenter
  // is `activity` at rungs 6 and 7 are shown here instead of in the prompt
  // area, recorded in the `support` entry's `words`, and cleared when the
  // episode ends. The narrowest port: show one sentence, clear it.
  card?: LadderCard;
}

export interface LadderCard {
  show(text: string): void;
  clear(): void;
}

// What the record shows the `assist` hook: the entry about to be appended,
// without its stamps (record.ts AssistSubject, restated structurally).
type Stamped = "seq" | "at" | "rung" | "assistance" | "supportSeq";
// Plan 008, unit A3: a `sign-pick` too; no target shows one (UNAIDED).
// Plan 005, unit V1 (type only; "Exceptions to plan 004"): `saved`, `unsaved`
// and `attachment` too; no target shows any of them (UNAIDED).
export type LadderSubject =
  | Omit<StudentEventEntry, Stamped>
  | Omit<ThinkingEntry, Stamped>
  | Omit<SignPickEntry, Stamped>
  | Omit<SavedEntry, Stamped>
  | Omit<UnsavedEntry, Stamped>
  | Omit<AttachmentEntry, Stamped>;
export type LadderAssistHook = (subject: LadderSubject) => AssistanceStamp;

// The minimum an uptake test reads: a stamped entry or an assist subject.
export type Observed = LadderSubject | EvidenceEntry;
