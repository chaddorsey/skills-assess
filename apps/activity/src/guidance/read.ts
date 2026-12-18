// Plan 033, unit G3 (docs/completion/033-G3.md): `readInvestigation(prefix, ui, capabilities)`. A NEUTRAL reading of
// what the student has done, from the visible prefix of the native record and the interface as it stood. No
// pedagogical ranking happens here: every decision maker (the local selector, a recorded partner, a reviewer) is
// handed this same frozen reading. It is pure: the same inputs give deeply equal output, and nothing is written.
//
// It never reads a learner's words. A claim is its id, its version's seq, whether it is committed, and what it
// cites; a storyboard is which blocks sit where. Whether an explanation is GOOD is not something this module knows,
// and it says `unknown` rather than guess.
import type { EvidenceEntry } from "@hazbot/contracts";
import { claimEvidence, claimsOf } from "../evidence/claims";
import { shelf } from "../evidence/saved";
import { foldStoryboard } from "../storyboard/journal";

// ---- What the caller supplies --------------------------------------------------------------------------------------------

// The student's purpose, when it is known. Wildfire has no central question, so a scripted research scenario states
// one; nothing here invents it. Absent means uncertain.
export interface StatedGoal {
  readonly status: "confirmed" | "uncertain";
  readonly kind: "causal" | "optimization" | "exploration" | null;
  // The factor under study (a simulation adapter's factor name), or null.
  readonly focal: string | null;
  readonly revision: string;
}

export interface UiState {
  readonly revision: string;
  // The student is typing, composing or annotating (a draft is open).
  readonly editing: boolean;
  // A view other than the model and its graph is in use for looking at results (a replay viewer, a run card), by name.
  readonly alternativeView: string | null;
  readonly quiet: boolean;
  // Why the page is busy now (a tour, an opening, a debate), by code. Empty: not busy.
  readonly busy: readonly string[];
  readonly foreground: boolean;
}
export const UI_AT_REST: UiState = { revision: "ui-0", editing: false, alternativeView: null, quiet: false, busy: [], foreground: true };

// What this page can observe and show. A capability that is false means "cannot be known here", never "did not happen".
export interface Capabilities {
  readonly graph: boolean;
  readonly graphTelemetry: boolean;
  readonly claims: boolean;
  readonly savedRuns: boolean;
  readonly storyboard: boolean;
  // Unit Q1: the page has the owl (`owl=1`), so a question can be put to the student. Absent: it cannot.
  readonly owl?: boolean;
  // Unit M1: the siblings of the page's family (`family=`), in the family's order. Absent or empty: the page has no
  // family, and no sign or triad can be shown.
  readonly family?: readonly string[];
}

// How one simulation's native events read (guidance/adapters/*.ts).
export interface SimAdapterReading {
  readonly sim: string;
  readonly curriculum: string | null;
  // The flat settings of a run from its start event's data; null when the data cannot be read.
  settingsOf(startData: unknown): Readonly<Record<string, string | number>> | null;
  // The factors that differ between two zones of one run (wildfire); null when the simulation has no zones.
  zoneContrast(startData: unknown): { readonly changed: readonly string[]; readonly unknown: readonly string[] } | null;
  // The factor a flat setting key belongs to ("zone2.drought" -> "drought").
  factorOf(key: string): string;
}

// ---- The reading --------------------------------------------------------------------------------------------------------

export interface RunRead {
  readonly n: number;
  readonly startedSeq: number;
  readonly endedSeq: number | null;
  readonly complete: boolean;
  readonly settings: Readonly<Record<string, string | number>> | null;
  // Factors that differ between this run's zones (wildfire), or null.
  readonly zones: { readonly changed: readonly string[]; readonly unknown: readonly string[] } | null;
}
export interface ClaimRead {
  readonly id: string;
  readonly versionSeq: number;
  readonly versions: number;
  readonly committed: boolean;
  readonly removed: boolean;
  readonly page: string | null;
  // Runs it names and saved items attached to it now.
  readonly citedRuns: readonly number[];
  readonly citedItems: readonly string[];
}
export interface FrameRead {
  readonly block: string;
  readonly kind: "claim" | "run" | "artifact" | "text";
  readonly claim: string | null;
  // The saved item a run or artifact block shows; for a claim block, the items it has selected.
  readonly items: readonly string[];
}
export interface StoryRead {
  readonly frames: readonly FrameRead[];
  readonly drawer: readonly { readonly kind: string; readonly ref: string }[];
  // The seq of the latest storyboard entry in the prefix.
  readonly lastOpSeq: number;
}
export type BoundaryKind = "run-end" | "claim-commit" | "story-review" | "none";

export interface Investigation {
  readonly sim: string;
  readonly page: string;
  readonly throughSeq: number;
  readonly ui: UiState;
  readonly capabilities: Capabilities;
  readonly goal: StatedGoal;
  readonly runs: readonly RunRead[];
  readonly runOpen: boolean;
  // The stable point the prefix ends at, from the student's last own entry.
  readonly boundary: { readonly kind: BoundaryKind; readonly seq: number };
  // Graph opens after the latest completed run ended (or still open across its end), by who opened it.
  readonly graph: { readonly studentInspected: boolean; readonly systemRevealed: boolean; readonly seqs: readonly number[] };
  // A replay viewer opened after the latest completed run ended.
  readonly replayOpenedSeq: number | null;
  readonly claims: readonly ClaimRead[];
  readonly shelf: readonly { readonly item: string; readonly startedSeq: number; readonly page: string | null }[];
  readonly story: StoryRead | null;
  // Unit M1: the ideas (statement ids) any sign has shown on this page so far, by whoever put it up, in first-shown
  // order. Ids only; never a sign's words.
  readonly signsShown: readonly string[];
  // What could not be read, by code.
  readonly unknown: readonly string[];
}

// Student events that are not a new step of the investigation: the pointer crossing the simulation's frame, and
// looking at (or away from) the graph. They leave the boundary where it was. Found in the first hosted review
// (2026-12-18): the pointer entering the simulation a moment after a run ended turned the boundary to "none", so the
// gesture just decided on was withdrawn and no question was ever asked. (Was: only ChartTabShown and ChartTabHidden.)
export const PASSIVE_EVENTS: readonly string[] = ["ChartTabShown", "ChartTabHidden", "GraphDataRangeToggled", "SimulationMouseEnter", "SimulationMouseLeave"];
const isRunEvent = (e: EvidenceEntry, name: string): boolean => e.kind === "student-event" && e.name === name;

export function readInvestigation(
  prefix: readonly EvidenceEntry[],
  o: { readonly page: string; readonly adapter: SimAdapterReading; readonly ui?: UiState; readonly capabilities: Capabilities; readonly goal?: StatedGoal },
): Investigation {
  const ui = o.ui ?? UI_AT_REST;
  const unknown: string[] = [];
  const here = prefix.filter((e) => e.rung === o.page);
  // Runs: a start opens one; an end completes it; a restart or a second start while one is open abandons it.
  const runs: RunRead[] = [];
  let open: { startedSeq: number; data: unknown } | null = null;
  for (const e of here) {
    if (e.kind !== "student-event") continue;
    if (e.name === "SimulationStarted") open = { startedSeq: e.seq, data: e.data };
    else if (e.name === "SimulationEnded" && open) {
      const settings = o.adapter.settingsOf(open.data);
      if (settings === null) unknown.push(`run-settings-${open.startedSeq}`);
      runs.push({ n: runs.length + 1, startedSeq: open.startedSeq, endedSeq: e.seq, complete: true, settings, zones: o.adapter.zoneContrast(open.data) });
      open = null;
    } else if (e.name === "SimulationRestarted") open = null;
  }
  const last = runs.at(-1) ?? null;
  // The graph: a student-authored open after the latest run ended, or one still open across its end, is an
  // inspection. One the system made (actor hazbot) is a reveal, never the student's inspection.
  let studentOpen = false;
  let studentInspected = false;
  let systemRevealed = false;
  const seqs: number[] = [];
  for (const e of here) {
    if (e.kind !== "student-event") continue;
    if (e.name === "ChartTabShown") {
      if (e.actor === "student") studentOpen = true;
      if (last && e.seq > last.endedSeq!) {
        seqs.push(e.seq);
        if (e.actor === "student") studentInspected = true;
        else systemRevealed = true;
      }
    } else if (e.name === "ChartTabHidden") studentOpen = false;
    else if (last && e.seq === last.endedSeq && studentOpen) studentInspected = true;
  }
  const replayOpened = last ? (here.find((e) => e.kind === "replay" && e.op === "opened" && e.seq > last.endedSeq!)?.seq ?? null) : null;
  // The boundary: the student's last own entry on this page.
  let boundary: Investigation["boundary"] = { kind: "none", seq: 0 };
  for (const e of here) {
    if (e.kind === "student-event" && e.actor === "student") boundary = isRunEvent(e, "SimulationEnded") ? { kind: "run-end", seq: e.seq } : PASSIVE_EVENTS.includes(e.name) ? boundary : { kind: "none", seq: e.seq };
    else if (e.kind === "thinking" && e.claim !== undefined) boundary = e.form === "claim" ? { kind: "claim-commit", seq: e.seq } : { kind: "none", seq: e.seq };
    else if (e.kind === "storyboard") boundary = { kind: "story-review", seq: e.seq };
    // A page load (the page entered again: a reload, or coming back to it) is not the moment after the run, the claim
    // or the story edit that came before it: the boundary is spent. Found in the first hosted review (2026-12-18): a
    // reloaded page asked its question at once, about a run from before the reload.
    else if (e.kind === "rung") boundary = { kind: "none", seq: e.seq };
    else if (e.kind === "attachment" || e.kind === "claim-attached" || e.kind === "claim-detached") boundary = { kind: "claim-commit", seq: e.seq };
  }
  if (ui.editing && boundary.kind !== "none") boundary = { kind: "none", seq: boundary.seq };
  const claims: ClaimRead[] = o.capabilities.claims
    ? claimsOf(prefix as EvidenceEntry[]).map((c) => {
        const ev = claimEvidence(prefix as EvidenceEntry[], c.claim);
        return {
          id: c.claim,
          versionSeq: c.latest.seq,
          versions: c.versions,
          committed: c.form === "claim" && c.latest.removed !== true,
          removed: c.latest.removed === true,
          page: c.page,
          citedRuns: [...ev.runs],
          citedItems: ev.items.map((i) => i.item),
        };
      })
    : [];
  if (!o.capabilities.claims) unknown.push("claims");
  const saved = o.capabilities.savedRuns ? shelf(prefix as EvidenceEntry[]).map((s) => ({ item: s.item, startedSeq: s.startedSeq, page: s.page })) : [];
  let story: StoryRead | null = null;
  if (o.capabilities.storyboard && o.adapter.curriculum !== null) {
    const doc = foldStoryboard(prefix as EvidenceEntry[], o.adapter.curriculum);
    if (doc) {
      const frames: FrameRead[] = doc.pages.flatMap((p) =>
        p.blocks.map((b): FrameRead =>
          b.kind === "claim" ? { block: b.id, kind: "claim", claim: b.claim, items: [...b.runs] } : b.kind === "text" ? { block: b.id, kind: "text", claim: null, items: [] } : { block: b.id, kind: b.kind, claim: null, items: [b.item] },
        ),
      );
      story = { frames, drawer: doc.drawer.map((d) => ({ kind: d.kind, ref: d.ref })), lastOpSeq: prefix.filter((e) => e.kind === "storyboard").at(-1)?.seq ?? 0 };
    }
  }
  const signsShown: string[] = [];
  for (const e of here) {
    if (e.kind !== "action-dispatched") continue;
    const a = e.action;
    const ideas = a.type === "showSigns" || a.type === "familyDeliberate" ? a.signs.map((x) => x.idea) : a.type === "changeSign" || a.type === "changeMyMind" ? [a.idea] : [];
    for (const idea of ideas) if (!signsShown.includes(idea)) signsShown.push(idea);
  }
  return {
    sim: o.adapter.sim,
    page: o.page,
    throughSeq: prefix.at(-1)?.seq ?? 0,
    ui,
    capabilities: o.capabilities,
    goal: o.goal ?? { status: "uncertain", kind: null, focal: null, revision: "goal-0" },
    runs,
    runOpen: open !== null,
    boundary,
    graph: { studentInspected, systemRevealed, seqs },
    replayOpenedSeq: replayOpened,
    claims,
    shelf: saved,
    story,
    signsShown,
    unknown,
  };
}
