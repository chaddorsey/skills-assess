import type {
  AttachmentStance,
  EvidenceEntry,
  Facts,
  OutcomeComparison,
  SavedItemKind,
  ThinkingEntry,
  ThinkingFrame,
} from "@hazbot/contracts";
import { deriveFacts } from "./index";
import { bearingOf } from "./thinking";

// Saved facts (plan 005, unit V4; R19–R21; amendment 73). A pure fold over
// ALL entries of a record, not one page's: an item is saved on the page its
// run happened on, and an idea may be worded on another (R9), while the
// engine's `Facts` are per page. No clock, no DOM, no content store.
//
// This is NOT part of `Facts`, the learner state, the policy or the external
// snapshot, and nothing in the engine reads it (amendment 73: attaching has no
// effect on the engine). Only the inspector reads it. It reads the engine's
// own folds (deriveFacts for the item's page, and the within-run comparison of
// thinking.ts through its exported `bearingOf`); it changes neither.
//
// "The idea" is the thinking box's `think` box (assessment A5), never plan
// 007's idea state.
//
// What it gives:
//  - every item ever saved, whether it is on the shelf, and whether it was
//    ever attached;
//  - per wording of the idea that has ever had an item tied to it, the
//    attachments standing on it (evidence/saved.ts `attachmentsOf`: attach
//    and keep entries tied to that wording, minus detaches), each with its
//    stance, the item's run on the item's own page, and whether that run
//    bears on the variable the wording's frame is about;
//  - for the current idea (the latest think version), whether it has an item
//    attached as supporting it and one attached as against it;
//  - the items never attached.
// Nothing is counted as quality: there is no score and no total.

// Why an attachment has no bearing.
export const NO_BEARING = {
  // The run was cut short (Restart, Clear All, a reload, another end reason):
  // there is no completed run to compare within. `endedBy` is appended.
  abandoned: "the run was cut short",
  // The run had not ended, on its own page, by the end of the record.
  open: "the run had not ended by the end of the record",
  // No run started at the item's start entry on its page in this record (an
  // item from a session this record does not hold).
  missing: "the item's run is not in this record",
  // The wording was written as free text, with no frame, so it names no
  // variable.
  noFrame: "the idea has no frame, so it names no variable",
} as const;

export interface SavedItemFacts {
  readonly item: string;
  readonly itemKind: SavedItemKind;
  // The page the item's run happened on (the `saved` entry's `page`).
  readonly page: string | null;
  readonly startedSeq: number;
  readonly pausedSeq: number | null;
  // The latest `saved` entry of the item.
  readonly savedSeq: number;
  // Still on the shelf: its latest saved/unsaved entry is `saved`.
  readonly onShelf: boolean;
  readonly reproducible: boolean;
  readonly reason: string | null;
  // Some `attach` entry ever named it (on any wording).
  readonly everAttached: boolean;
}

// The item's run, resolved on the item's own page: a completed run of that
// page's facts.
export interface SavedRunRef {
  // The run's number among that page's completed runs (Facts.runs[].run).
  readonly runOnPage: number;
  readonly startedSeq: number;
  readonly endedSeq: number;
}

// Whether the run bears on the wording's variable, by the within-run
// comparison only (the run's zones differ on the variable;
// engine/facts/thinking.ts). A moment bears as its run does.
export interface SavedBearing {
  readonly variable: ThinkingFrame["variable"];
  readonly bears: boolean;
  // The within-run comparison as thinking.ts computes it; null when the zones
  // do not differ on the variable (then `bears` is false).
  readonly within: OutcomeComparison | null;
}

export interface AttachmentFacts {
  readonly item: string;
  readonly itemKind: SavedItemKind | null;
  readonly stance: AttachmentStance;
  // The `attachment` entry (attach or keep) that tied it to this wording.
  readonly seq: number;
  // The item's page (null if no `saved` entry names it, which the record's
  // check does not allow).
  readonly page: string | null;
  // The item's run happened on a different page from the wording's.
  readonly fromAnotherPage: boolean;
  // The item is still on the shelf (an item removed stays attached).
  readonly onShelf: boolean;
  readonly run: SavedRunRef | null;
  // Null when there is no completed run to compare, or no frame; then
  // `noBearing` says why.
  readonly bearing: SavedBearing | null;
  readonly noBearing: string | null;
}

export interface WordingFacts {
  // The think version that began the wording (evidence/saved.ts `wordingOf`).
  readonly seq: number;
  readonly version: number;
  readonly page: string | null;
  readonly frame: ThinkingFrame | null;
  // The wording is the current idea's.
  readonly current: boolean;
  // Standing attachments, in the order they were made.
  readonly attachments: readonly AttachmentFacts[];
}

export interface CurrentIdeaFacts {
  // The latest think version, and the version that began its wording.
  readonly thinkingSeq: number;
  readonly wording: number;
  readonly hasEvidenceFor: boolean;
  readonly hasEvidenceAgainst: boolean;
}

export interface SavedFacts {
  // In order of first save.
  readonly items: readonly SavedItemFacts[];
  // Wordings that ever had an item tied to them, oldest first.
  readonly wordings: readonly WordingFacts[];
  // Null when the think box has no version.
  readonly current: CurrentIdeaFacts | null;
  // Saved items no `attach` entry ever named, in order of first save.
  readonly neverAttached: readonly string[];
}

// ---- The record's own folds, restated ------------------------------------------
// evidence/saved.ts (V1) holds the shelf and attachment folds. Its comments
// on the state pairing name a browser global (the simulation's page) that the
// purity check of engine/facts (actions/import-graph.test.ts) refuses, as
// text, in any module reachable from here. So the four folds this needs are
// restated below, rule for rule; saved.test.ts asserts they agree with V1's
// on every record it builds ("agrees with the record's own folds").

type SavedE = Extract<EvidenceEntry, { kind: "saved" }>;

// Items whose latest `saved`/`unsaved` entry is `saved` (evidence/saved.ts `shelf`).
export function shelfOf(entries: readonly EvidenceEntry[]): readonly SavedE[] {
  const latest = new Map<string, SavedE | null>();
  for (const e of entries) {
    if (e.kind === "saved") {
      latest.delete(e.item);
      latest.set(e.item, e);
    } else if (e.kind === "unsaved") latest.set(e.item, null);
  }
  return [...latest.values()].filter((e): e is SavedE => e !== null);
}

// The think version that began the wording `seq` belongs to; a version kept
// with "I still think this" has its previous version's wording
// (evidence/saved.ts `wordingOf`).
// Plan 020, unit WF5 (the bug unit WF4 reported, docs/completion/020-WF4.md "A bug"): so does a claim card's version
// that changes its form only ("Still investigating", "Make this a Claim"; plan 020 CL1), as `wordingOf` has followed
// since CL1. Was: only kept versions were followed, so after "Make this a Claim" the inspector showed the card's idea
// with no evidence (`hasEvidenceFor: false`) while the card showed the attached run.
export function wordingSeqOf(entries: readonly EvidenceEntry[], seq: number): number | null {
  const bySeq = new Map<number, EvidenceEntry>();
  for (const e of entries) bySeq.set(e.seq, e);
  let v = bySeq.get(seq);
  if (v?.kind !== "thinking" || v.box !== "think") return null;
  while (v.previousSeq !== null) {
    const prev = bySeq.get(v.previousSeq);
    if (prev?.kind !== "thinking") break;
    if (!v.kept && !formOnly(v, prev)) break;
    v = prev;
  }
  return v.seq;
}

// Plan 020, unit WF5: a claim card's version that changes its form only (evidence/saved.ts `formOnly`, rule for rule).
function formOnly(v: ThinkingEntry, prev: ThinkingEntry): boolean {
  return v.claim !== undefined && prev.claim === v.claim && prev.form !== v.form && prev.text === v.text && JSON.stringify(prev.evidence) === JSON.stringify(v.evidence);
}

export interface StandingAttachment {
  readonly item: string;
  readonly stance: AttachmentStance;
  readonly seq: number;
}

// Attach and keep entries tied to any version of the wording, minus
// detaches; one per item, a later one replacing it (evidence/saved.ts
// `attachmentsOf`).
export function standingOn(entries: readonly EvidenceEntry[], thinkingSeq: number): readonly StandingAttachment[] {
  const wording = wordingSeqOf(entries, thinkingSeq);
  if (wording === null) return [];
  const current = new Map<string, StandingAttachment>();
  for (const e of entries) {
    if (e.kind !== "attachment" || wordingSeqOf(entries, e.thinkingSeq) !== wording) continue;
    current.delete(e.item);
    if (e.op !== "detach") current.set(e.item, { item: e.item, stance: e.stance, seq: e.seq });
  }
  return [...current.values()];
}

// The latest version of the think box (evidence/saved.ts `latestThink`).
export function latestThinkSeq(entries: readonly EvidenceEntry[]): number | null {
  let seq: number | null = null;
  for (const e of entries) if (e.kind === "thinking" && e.box === "think") seq = e.seq;
  return seq;
}

// ---- The fold ---------------------------------------------------------------------

export function deriveSavedFacts(entries: readonly EvidenceEntry[]): SavedFacts {
  // ---- Items.
  const firstOrder: string[] = [];
  const latestSaved = new Map<string, Extract<EvidenceEntry, { kind: "saved" }>>();
  const attached = new Set<string>();
  for (const e of entries) {
    if (e.kind === "saved") {
      if (!latestSaved.has(e.item)) firstOrder.push(e.item);
      latestSaved.set(e.item, e);
    } else if (e.kind === "attachment" && e.op === "attach") attached.add(e.item);
  }
  const onShelf = new Set(shelfOf(entries).map((e) => e.item));
  const items: SavedItemFacts[] = firstOrder.map((id) => {
    const s = latestSaved.get(id)!;
    return {
      item: id,
      itemKind: s.itemKind,
      page: s.page,
      startedSeq: s.startedSeq,
      pausedSeq: s.pausedSeq,
      savedSeq: s.seq,
      onShelf: onShelf.has(id),
      reproducible: s.reproducible,
      reason: s.reason,
      everAttached: attached.has(id),
    };
  });

  // ---- Runs, resolved on each item's own page (one derivation per page).
  const factsByPage = new Map<string | null, Facts>();
  const factsOf = (page: string | null): Facts => {
    let f = factsByPage.get(page);
    if (!f) {
      f = deriveFacts(entries, page);
      factsByPage.set(page, f);
    }
    return f;
  };
  const resolve = (item: string): { run: SavedRunRef; facts: Facts } | { reason: string } => {
    const s = latestSaved.get(item);
    if (!s) return { reason: NO_BEARING.missing };
    const f = factsOf(s.page);
    const done = f.runs.find((r) => r.startedSeq === s.startedSeq);
    if (done) return { run: { runOnPage: done.run, startedSeq: done.startedSeq, endedSeq: done.endedSeq }, facts: f };
    const cut = f.abandoned.find((a) => a.startedSeq === s.startedSeq);
    if (cut) return { reason: `${NO_BEARING.abandoned} (${cut.endedBy})` };
    if (f.inProgress?.startedSeq === s.startedSeq) return { reason: NO_BEARING.open };
    return { reason: NO_BEARING.missing };
  };

  // ---- Wordings that ever had an item tied to them.
  const bySeq = new Map<number, EvidenceEntry>();
  for (const e of entries) bySeq.set(e.seq, e);
  const wordingSeqs: number[] = [];
  for (const e of entries) {
    if (e.kind !== "attachment" || e.op === "detach") continue;
    const w = wordingSeqOf(entries, e.thinkingSeq);
    if (w !== null && !wordingSeqs.includes(w)) wordingSeqs.push(w);
  }
  wordingSeqs.sort((a, b) => a - b);

  const latest = latestThinkSeq(entries);
  const currentWording = latest === null ? null : wordingSeqOf(entries, latest);

  const wordings: WordingFacts[] = wordingSeqs.map((w) => {
    const v = bySeq.get(w) as ThinkingEntry;
    const attachments = standingOn(entries, w).map((a): AttachmentFacts => {
      const s = latestSaved.get(a.item) ?? null;
      const page = s?.page ?? null;
      const r = resolve(a.item);
      let run: SavedRunRef | null = null;
      let bearing: SavedBearing | null = null;
      let noBearing: string | null = null;
      if ("reason" in r) noBearing = r.reason;
      else {
        run = r.run;
        if (v.frame === null) noBearing = NO_BEARING.noFrame;
        else {
          // The within-run comparison only: bearingOf over this one run has
          // no previous run, so its `fromPrevious` is null and `bears` is
          // `within !== null`.
          const ran = r.facts.runs.find((x) => x.startedSeq === r.run.startedSeq)!;
          const b = bearingOf(v.frame, [ran], ran.endedSeq)!;
          bearing = { variable: v.frame.variable, bears: b.within !== null, within: b.within };
        }
      }
      return {
        item: a.item,
        itemKind: s?.itemKind ?? null,
        stance: a.stance,
        seq: a.seq,
        page,
        fromAnotherPage: page !== v.rung,
        onShelf: onShelf.has(a.item),
        run,
        bearing,
        noBearing,
      };
    });
    return { seq: w, version: v.version, page: v.rung, frame: v.frame, current: w === currentWording, attachments };
  });

  let current: CurrentIdeaFacts | null = null;
  if (latest !== null && currentWording !== null) {
    const standing = standingOn(entries, latest);
    current = {
      thinkingSeq: latest,
      wording: currentWording,
      hasEvidenceFor: standing.some((a) => a.stance === "supports"),
      hasEvidenceAgainst: standing.some((a) => a.stance === "against"),
    };
  }

  return { items, wordings, current, neverAttached: items.filter((i) => !i.everAttached).map((i) => i.item) };
}
