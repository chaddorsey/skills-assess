import { MODEL_SHOWN_EVENT, type EvidenceDraft, type EvidenceEntry } from "@hazbot/contracts";

// One record for two frames (plan 016, unit L3; section 3.4; 6b.3 L3). A page that hosts a companion simulation
// (K15, features/companion.ts) keeps ONE ordered record. The companion's stream events carry `frame` (the companion
// simulation's key); the page's own carry none. Only `student-event` and `saved` entries carry a frame. An `abandoned`
// entry belongs to the frame of the entry its `startedSeq` names (no field of its own). Every other entry (session,
// rung, actions, thinking, statements, ...) belongs to the page, and so to every frame's view.
//
// `frameView(entries, frame)` is the record as one frame's simulation reads it: its own stream events and saves, and
// the page's shared entries. `frame` null is the page's own simulation. Every per-simulation member (lifecycle, run
// data, run phase, facts, run record) is given a view, so a companion reads exactly as it reads its own page.
//
// Not filtered (plan 016 6b.3 L3, amendment 3): `action-dispatched` entries are shared, so `deriveRunCores` counts a
// Hazbot action at a companion's anchor as a support of a host run open at the time; echoes are matched by event name
// only (evidence/record.ts).
//
// Note: `thinking` entries have a field named `frame` too (the fill-in frame, contracts ThinkingEntry); it is not this
// one and is never read here.

// The page's own simulation.
export type FrameKey = string | null;

const FRAMED_KINDS: ReadonlySet<string> = new Set(["student-event", "saved"]);

// Whether entries of this kind carry `frame`.
export const carriesFrame = (kind: string): boolean => FRAMED_KINDS.has(kind);

// The frame an entry carries: its `frame`, or null (the page's own). Undefined for an entry of a kind that carries
// none (shared by every frame); see frameOf for `abandoned`.
export function ownFrame(e: EvidenceEntry): FrameKey | undefined {
  if (e.kind === "student-event" || e.kind === "saved") return e.frame ?? null;
  return undefined;
}

// The frame of every entry of `entries`, by seq: a framed kind's own; an `abandoned` entry's start's; undefined for
// a shared entry.
export function framesOf(entries: readonly EvidenceEntry[]): Map<number, FrameKey | undefined> {
  const out = new Map<number, FrameKey | undefined>();
  for (const e of entries) {
    if (e.kind === "abandoned") out.set(e.seq, out.get(e.startedSeq) ?? null);
    else out.set(e.seq, ownFrame(e));
  }
  return out;
}

// The record as `frame`'s simulation reads it (null: the page's own). Order kept; entries are the same objects.
export function frameView(entries: readonly EvidenceEntry[], frame: FrameKey): EvidenceEntry[] {
  const frames = framesOf(entries);
  return entries.filter((e) => {
    const f = frames.get(e.seq);
    return f === undefined || f === frame;
  });
}

// Why a `frame` field is malformed, or null: on a `student-event` or `saved` entry it is absent or a non-empty
// string. (A `thinking` entry's `frame` is another field; other kinds are not checked.)
export function frameProblem(x: unknown): string | null {
  if (x === null || typeof x !== "object" || Array.isArray(x)) return null;
  const r = x as Record<string, unknown>;
  if (typeof r.kind !== "string" || !carriesFrame(r.kind) || !("frame" in r)) return null;
  return typeof r.frame === "string" && r.frame.trim() !== "" ? null : "frame is neither absent nor a simulation key";
}

// The page's `ModelShown` draft (contracts MODEL_SHOWN_EVENT): the student pressed the tab of `to`. `frame` is the
// model now shown, absent when it is the page's own (`toFrame` null).
export function modelShownDraft(from: string, to: string, toFrame: FrameKey): EvidenceDraft {
  return { kind: "student-event", name: MODEL_SHOWN_EVENT, data: { from, to }, ...(toFrame !== null ? { frame: toFrame } : {}) };
}
