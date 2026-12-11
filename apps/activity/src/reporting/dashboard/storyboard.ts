// Plan 025, unit RD1 (round 6, SBR-dash, the owner's change: "Now"; docs/plans/2026-12-10-025-feat-storyboard-plan.md,
// last section; docs/completion/025-RD1.md): the dashboard's Storyboard section, its pure part. One record in, what the
// learner built in the storyboard out: when it was made, its pages and cards counted, the runs and claims it pulled in
// (each tied to what the dashboard already shows for it), a read-only rendering of its content in page order, and the
// storyboard's edits in record order.
//
// RECORDED, NOT RATED. Nothing here is an evidence item, a descriptor, a level, a rating or a count toward a level: no
// extractor and no rule reads `storyboard` entries, and this module adds none (so every rating, packet, offer, replay
// output and report file is unchanged). It is display only, as the Inquiry section (./inquiry.ts) is.
//
// It reuses rather than copies: the record's own fold (storyboard/journal.ts `foldStoryboard`, the same fold the
// storyboard's rebuild rule uses), the inspector's one-line summary of an op (features/inspector/model.ts `summaryOf`,
// unit SB-R's `storyboardSummary`), the claims fold (evidence/claims.ts `claimsOf`) and the run cores
// (evidence/runs.ts). Every text a student wrote (a statement, a page title, a claim's words, a callout) passes
// through the report's name redaction before it leaves this module.
//
// Words: researcher-facing labels, as the rest of the dashboard's (./model.ts "Words the page shows"); none of design
// rule 4's listed words (plan 010, "Design rules", 4; storyboard.test.ts checks this file's text).
import type { EvidenceEntry, SavedEntry } from "@hazbot/contracts";
import { redactNames } from "@hazbot/reporting";
import { claimsOf } from "../../evidence/claims";
import type { CompletedRun } from "../../evidence/runs";
import { summaryOf } from "../../features/inspector/model";
import { foldStoryboard } from "../../storyboard/journal";
import type { ArtifactBlock, Block, Shape } from "../../storyboard/types";

// ---- Words (researcher-facing labels, not student wording) ------------------------------------------------------

export const STORYBOARD_NOTE =
  "What the learner built in the storyboard, rebuilt from the record's storyboard entries (plan 025). Recorded, not rated: no level, no rating, and no rule reads any of it. The learner's words are shown in full, with names withheld.";
export const STORYBOARD_WORDS = {
  title: "Storyboard",
  content: "The storyboard as the record holds it now, in page order (read only)",
  edits: "Storyboard edits, in record order",
  noTitle: "(no title)",
  emptyPage: "No card or statement on this page.",
  hasDrawing: "has a drawing",
  flipped: "showing its stats side",
  noCreate: "The record has storyboard edits for this curriculum but no entry that creates it, so its content cannot be rebuilt.",
} as const;

const words = (s: string): string => redactNames(s).text;

// ---- The view ------------------------------------------------------------------------------------------------------

// A run (or a moment of a run) the storyboard pulled in, by its saved item id (evidence/saved.ts `itemIdOf`).
export interface StoryRun {
  readonly item: string;
  readonly itemKind: "run" | "moment" | "unknown";
  // The run's number among the record's completed runs (the dashboard's "Completed runs"), null when not found.
  readonly run: number | null;
  readonly page: string | null;
  readonly startedSeq: number | null;
  readonly pausedSeq: number | null;
  // One line: "run 2, page a2p1", "a moment of run 2 (paused at #31), page a2p1", or the id when not found.
  readonly label: string;
  // The dashboard's evidence items that rest on this run's entries (its start, end, pause or save), by item id.
  readonly items: readonly string[];
}

// A claim the storyboard pulled in, by its statement id (`claim-<n>`, evidence/claims.ts).
export interface StoryClaim {
  readonly claim: string;
  // Its latest words (redacted, in full); null when the record holds no such claim.
  readonly text: string | null;
  readonly form: "think" | "claim" | null;
  // True when the dashboard's Inquiry section lists this claim.
  readonly inInquiry: boolean;
  // The dashboard's evidence items about this claim (their statement is this id).
  readonly items: readonly string[];
}

export type StoryLine =
  | { readonly kind: "text"; readonly block: string; readonly text: string }
  | { readonly kind: "claim"; readonly block: string; readonly claim: string; readonly text: string | null; readonly runs: readonly string[] }
  | { readonly kind: "run"; readonly block: string; readonly item: string; readonly label: string }
  | {
      readonly kind: "artifact";
      readonly block: string;
      readonly item: string;
      readonly label: string;
      readonly views: readonly string[];
      readonly moment: number | null;
      readonly drawn: boolean;
      readonly flipped: boolean;
      // Callout words on its drawings (redacted), in view order.
      readonly callouts: readonly string[];
    };

export interface StoryPageView {
  readonly id: string;
  readonly title: string;
  readonly lines: readonly StoryLine[];
}

export interface StoryboardCounts {
  readonly pages: number;
  readonly text: number;
  readonly claim: number;
  readonly run: number;
  readonly artifact: number;
  // Views of artifact cards that carry at least one drawn shape, now.
  readonly drawings: number;
  // `block-insert` entries whose `via` is "moment" (cards made from a replay moment), over the whole record.
  readonly fromMoment: number;
  readonly drawer: number;
}

export interface StoryboardOne {
  readonly curriculum: string;
  // The `create` entry; null when the record has none for this curriculum (then `pages` is empty and `problem` says so).
  readonly created: { readonly seq: number; readonly at: number; readonly page: string | null } | null;
  readonly lastAt: number;
  readonly edits: number;
  readonly counts: StoryboardCounts;
  readonly pages: readonly StoryPageView[];
  readonly runs: readonly StoryRun[];
  readonly claims: readonly StoryClaim[];
  readonly problem: string | null;
}

export interface StoryEdit {
  readonly seq: number;
  readonly at: number;
  readonly page: string | null;
  readonly curriculum: string;
  readonly op: string;
  // The inspector's one line for the entry (redacted).
  readonly what: string;
}

export interface StoryboardView {
  readonly any: boolean;
  readonly boards: readonly StoryboardOne[];
  readonly edits: readonly StoryEdit[];
}

export interface StoryboardContext {
  // The record's completed runs (evidence/runs.ts `deriveRunCores` under the simulation's lifecycle).
  readonly runs: readonly Pick<CompletedRun["core"], "run" | "rung" | "startedSeq" | "endedSeq">[];
  // The dashboard's evidence items, as ids with the record seqs they rest on and the statement they name.
  readonly items: readonly { readonly id: string; readonly seqs: readonly number[]; readonly statement: string | null }[];
  // The claims the dashboard's Inquiry section lists.
  readonly inquiryClaims: ReadonlySet<string>;
}

type StoryboardEntry = Extract<EvidenceEntry, { kind: "storyboard" }>;

// The shapes drawn on each of an artifact card's views (amendment 2's `drawings`; else a card saved before it: slot i's
// `annotations` belong to views[i]).
function drawingsOf(b: ArtifactBlock): readonly (readonly [string, readonly Shape[]])[] {
  if (b.drawings !== undefined) return Object.entries(b.drawings);
  return b.views.map((v, i) => [v, b.annotations[i] ?? []] as const);
}

const ITEM_ID = /^(run|moment):(.*):(\d+)$/;
const MOMENT_ID = /^moment:(.*):(\d+):(\d+)$/;

function runOf(item: string, entries: readonly EvidenceEntry[], ctx: StoryboardContext): StoryRun {
  const saved = entries.filter((e): e is SavedEntry => e.kind === "saved" && e.item === item);
  const last = saved.at(-1);
  let itemKind: StoryRun["itemKind"] = "unknown";
  let startedSeq: number | null = null;
  let pausedSeq: number | null = null;
  let page: string | null = null;
  if (last !== undefined) {
    itemKind = last.itemKind;
    startedSeq = last.startedSeq;
    pausedSeq = last.pausedSeq;
    page = last.page;
  } else {
    const m = MOMENT_ID.exec(item);
    const r = ITEM_ID.exec(item);
    if (m) {
      itemKind = "moment";
      startedSeq = Number(m[2]);
      pausedSeq = Number(m[3]);
    } else if (r && r[1] === "run") {
      itemKind = "run";
      startedSeq = Number(r[3]);
    }
  }
  const core = startedSeq === null ? undefined : ctx.runs.find((c) => c.startedSeq === startedSeq);
  if (core !== undefined && page === null) page = core.rung;
  const run = core?.run ?? null;
  const where = page !== null ? `, page ${page}` : "";
  const label =
    itemKind === "unknown" || startedSeq === null
      ? `saved item ${item} (not found in the record)`
      : itemKind === "moment"
        ? `a moment of ${run !== null ? `run ${run}` : `the run started at #${startedSeq}`} (paused at #${pausedSeq})${where}`
        : `${run !== null ? `run ${run}` : `the run started at #${startedSeq} (not completed)`}${where}`;
  const seqs = new Set<number>([...saved.map((s) => s.seq), ...(startedSeq !== null ? [startedSeq] : []), ...(pausedSeq !== null ? [pausedSeq] : []), ...(core ? [core.endedSeq] : [])]);
  const items = ctx.items.filter((i) => i.seqs.some((s) => seqs.has(s))).map((i) => i.id);
  return { item, itemKind, run, page, startedSeq, pausedSeq, label, items };
}

function lineOf(b: Block, claimText: (ref: string) => string | null, runLabel: (item: string) => string): StoryLine {
  switch (b.kind) {
    case "text":
      return { kind: "text", block: b.id, text: words(b.text) };
    case "claim":
      return { kind: "claim", block: b.id, claim: b.claim, text: claimText(b.claim), runs: b.runs.map(runLabel) };
    case "run":
      return { kind: "run", block: b.id, item: b.item, label: runLabel(b.item) };
    case "artifact": {
      const drawn = drawingsOf(b);
      return {
        kind: "artifact",
        block: b.id,
        item: b.item,
        label: runLabel(b.item),
        views: [...b.views],
        moment: typeof b.moment === "number" ? b.moment : null,
        drawn: drawn.some(([, s]) => s.length > 0),
        flipped: b.flipped,
        callouts: drawn.flatMap(([, s]) => s.flatMap((x) => (typeof x.text === "string" && x.text.trim() !== "" ? [words(x.text)] : []))),
      };
    }
  }
}

function boardOf(curriculum: string, mine: readonly StoryboardEntry[], entries: readonly EvidenceEntry[], ctx: StoryboardContext): StoryboardOne {
  const create = mine.find((e) => e.op === "create");
  const fromMoment = mine.filter((e) => e.op === "block-insert" && e.via === "moment").length;
  const base = { curriculum, lastAt: mine.at(-1)!.at, edits: mine.length };
  const doc = foldStoryboard(entries, curriculum);
  if (create === undefined || doc === null) {
    return {
      ...base,
      created: null,
      counts: { pages: 0, text: 0, claim: 0, run: 0, artifact: 0, drawings: 0, fromMoment, drawer: 0 },
      pages: [],
      runs: [],
      claims: [],
      problem: STORYBOARD_WORDS.noCreate,
    };
  }
  const blocks = doc.pages.flatMap((p) => p.blocks);
  const claims = claimsOf(entries);
  const claimText = (ref: string): string | null => {
    const c = claims.find((x) => x.claim === ref);
    return c === undefined ? null : words(c.latest.text);
  };
  const runRefs: string[] = [];
  const claimRefs: string[] = [];
  const addRun = (item: string): void => void (runRefs.includes(item) || runRefs.push(item));
  for (const b of blocks) {
    if (b.kind === "run" || b.kind === "artifact") addRun(b.item);
    if (b.kind === "claim") {
      if (!claimRefs.includes(b.claim)) claimRefs.push(b.claim);
      b.runs.forEach(addRun);
    }
  }
  const runs = runRefs.map((item) => runOf(item, entries, ctx));
  const runLabel = (item: string): string => runs.find((r) => r.item === item)?.label ?? runOf(item, entries, ctx).label;
  const count = (k: Block["kind"]): number => blocks.filter((b) => b.kind === k).length;
  return {
    ...base,
    created: { seq: create.seq, at: create.at, page: create.rung },
    counts: {
      pages: doc.pages.length,
      text: count("text"),
      claim: count("claim"),
      run: count("run"),
      artifact: count("artifact"),
      drawings: blocks.reduce((n, b) => n + (b.kind === "artifact" ? drawingsOf(b).filter(([, s]) => s.length > 0).length : 0), 0),
      fromMoment,
      drawer: doc.drawer.length,
    },
    pages: doc.pages.map((p) => ({ id: p.id, title: words(p.title), lines: p.blocks.map((b) => lineOf(b, claimText, runLabel)) })),
    runs,
    claims: claimRefs.map((claim) => {
      const c = claims.find((x) => x.claim === claim);
      return {
        claim,
        text: claimText(claim),
        form: c?.form ?? null,
        inInquiry: ctx.inquiryClaims.has(claim),
        items: ctx.items.filter((i) => i.statement === claim).map((i) => i.id),
      };
    }),
    problem: null,
  };
}

export function storyboardView(entries: readonly EvidenceEntry[], ctx: StoryboardContext): StoryboardView {
  const all = entries.filter((e): e is StoryboardEntry => e.kind === "storyboard").sort((a, b) => a.seq - b.seq);
  const curricula = [...new Set(all.map((e) => e.curriculum))];
  return {
    any: all.length > 0,
    boards: curricula.map((c) => boardOf(c, all.filter((e) => e.curriculum === c), entries, ctx)),
    edits: all.map((e) => ({ seq: e.seq, at: e.at, page: e.rung, curriculum: e.curriculum, op: e.op, what: words(summaryOf(e)) })),
  };
}
