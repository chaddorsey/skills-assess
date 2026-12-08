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

// ---- Plan 019, unit G2b: the companion SETUP of a framed entry (docs/completion/019-G2b.md, faults 4 and 5).
//
// A page may host two setups of one companion simulation (flood's open page: `companion=lab:a2p5,lab:a3p2`). Their
// entries carry the same `frame` (the simulation's key, plan 016 L3; the record stays per simulation key, plan 016
// OL12), so `frame` alone cannot tell them apart. The record already says which setup was in view: each tab press
// appends `ModelShown` with `frame` = the simulation and `data.to` = the tab id `<sim>:<page>` (features/companion.ts).
// A framed entry's setup is the `to` of the last `ModelShown` into its frame at or before it (a companion's frame only
// acts while its tab is in view: O2b keeps the tab row still while a model runs); an `abandoned` entry's is its
// start's. Null when the record has no `ModelShown` into that frame (a record written without the tab row, or a test's
// synthetic one): such entries read exactly as before, all under one key. The record's bytes are unchanged; the setup
// is derived, never stored.
//
// Where a key must be unique per setup (the record's run trackers, evidence/record.ts; the saved-runs sources and an
// item's runs, features/saved-runs.ts; a cited item's runs, evidence/statement.ts; the picker's runs,
// features/flood-statement.ts; a linked piece's pair, claims/linked.ts) it is `setupKey(frame, setup)`.

// The tab id a `ModelShown` entry shows, when it shows a companion (it carries `frame`); null otherwise.
export function shownSetup(e: EvidenceEntry): string | null {
  if (e.kind !== "student-event" || e.name !== MODEL_SHOWN_EVENT || e.frame === undefined) return null;
  const to = (e.data as { to?: unknown } | null)?.to;
  return typeof to === "string" && to !== "" ? to : null;
}

// The setup of every framed companion entry (a `frame` other than the page's own), by seq; null when none is known.
export function setupsOf(entries: readonly EvidenceEntry[]): Map<number, string | null> {
  const out = new Map<number, string | null>();
  const current = new Map<string, string>();
  for (const e of entries) {
    const shown = shownSetup(e);
    if (shown !== null && e.kind === "student-event") current.set(e.frame!, shown);
    if (e.kind === "abandoned") {
      if (out.has(e.startedSeq)) out.set(e.seq, out.get(e.startedSeq)!);
      continue;
    }
    const f = ownFrame(e);
    if (f === undefined || f === null) continue;
    out.set(e.seq, current.get(f) ?? null);
  }
  return out;
}

// A run tracker's or a source's key: the frame, and the setup when one is known.
export const setupKey = (frame: string, setup: string | null): string => (setup === null ? frame : `${frame}\u0000${setup}`);

// The page of a setup's tab id (`lab:a2p5` -> `a2p5`); null when it is not `<sim>:<page>` for this simulation.
export function setupPage(setup: string | null, sim: string): string | null {
  return setup !== null && setup.startsWith(`${sim}:`) && setup.length > sim.length + 1 ? setup.slice(sim.length + 1) : null;
}

// `frameView`, narrowed for a companion frame to the entries of one setup (`setup` as setupsOf gives it). The page's
// own (`frame` null) is frameView unchanged.
export function setupView(entries: readonly EvidenceEntry[], frame: FrameKey, setup: string | null): EvidenceEntry[] {
  const view = frameView(entries, frame);
  if (frame === null) return view;
  const setups = setupsOf(entries);
  return view.filter((e) => !setups.has(e.seq) || setups.get(e.seq) === setup);
}

// The record a saved item's runs are read over: its frame's view, narrowed to the setup it was saved on.
export function itemView(entries: readonly EvidenceEntry[], saved: { readonly seq: number; readonly frame?: string }): EvidenceEntry[] {
  if (saved.frame === undefined) return frameView(entries, null);
  return setupView(entries, saved.frame, setupsOf(entries).get(saved.seq) ?? null);
}
