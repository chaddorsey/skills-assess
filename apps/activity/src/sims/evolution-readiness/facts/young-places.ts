// Plan 030 ER2 (docs/completion/030-ER2.md; the owner's round-6 answer EA-E-places-three = fund, "record places on
// three-sunlight and build ST-E-019's reader"): the reader of ST-E-019 ("A young plant that differs from its parent can
// grow well where the parent would wilt.", true in the model) over the per-box places three-sunlight now records (shell/
// run.js `places()`: per (light of the box, leaf size), how many plants, with flowers, mature, healthy). Used only by the
// arc (R-author; R-adapt retired in plan 031 M2) and "Change my mind" (plan 031 M1), through ./arc-reader.ts; not in facts/shown.ts's list. Pure.
//
// Its reveal (reveal-evo.json): "a young plant of another leaf size flowering where its parent wilted", outcome
// `flowers`, within one run. The reading, for ONE closed run of a three-sunlight page:
//  - the parent's leaf size: the field's first reading (the first Start after the page's load or reset that the run
//    belongs to) counts exactly one plant (three-sunlight's seed pack has limit 1; its young are scripted from it), of
//    size p. Otherwise nothing is read.
//  - a young plant of another size flowering: at one of the run's readings (its Start, pauses, its close), a box of light
//    L holds plants of size k != p with flowers > 0;
//  - where the parent's size wilts: at some reading on the page up to the run's end, the box of the same light L held
//    plants of size p not all healthy (health 0.99 or less: the model's light rule, environments/sunlight-3-flowerboxes:
//    health = 1 - |(11 - size) - sunlight| / 20, so a size's health in a box depends on nothing else; a wilt seen in an
//    earlier field of the same page is the same wilt). A sprout has health 1 until the rule first runs, so "not healthy"
//    is always the rule's wilt.
// Status: computable on three-sunlight's pages (a2p7, a3p2). It needs the wilt to have been SEEN on the page: a run where
// size 4 flowers in the bright box but no size-5 plant ever stood there shows nothing (the "would" is not read from the
// model's rule; row ER2-E-019-would asks the owner).
import type { EvidenceEntry, StudentEventEntry } from "@hazbot/contracts";
import { deriveErFacts, modelOfPage, type ErStateAt } from "./fold";
import { shownPagesOf } from "./shown";

export const ER_YOUNG_PLACES_CLAIM = "ST-E-019";
const MODELS: ReadonlySet<string> = new Set(["three-sunlight"]);

export interface ErYoungPlacesPiece {
  readonly claim: typeof ER_YOUNG_PLACES_CLAIM;
  readonly seqs: readonly number[];
  readonly detail: readonly string[];
}

export const erYoungPlacesReads = (claim: string, page: string): boolean => claim === ER_YOUNG_PLACES_CLAIM && shownPagesOf(claim).includes(page) && MODELS.has(modelOfPage(page) ?? "");

const sorted = (xs: readonly ErStateAt[]) => [...xs].sort((a, b) => a.seq - b.seq);

// The piece ONE closed run of `page` (started at `startedSeq`) shows, or null.
export function erYoungPlacesPiece(entries: readonly EvidenceEntry[], page: string, startedSeq: number): ErYoungPlacesPiece | null {
  if (!erYoungPlacesReads(ER_YOUNG_PLACES_CLAIM, page)) return null;
  const facts = deriveErFacts(entries, page);
  const run = facts.runs.find((r) => r.startedSeq === startedSeq);
  if (run === undefined || !run.closed || run.endedSeq === null) return null;
  const end = run.endedSeq;
  // The field: from the last load or reset before the run's start.
  const fresh = entries.filter((e): e is StudentEventEntry => e.kind === "student-event" && e.rung === page && (e.name === "ModelLoaded" || e.name === "ModelReset")).map((e) => e.seq);
  const fieldFrom = Math.max(-Infinity, ...fresh.filter((s) => s < startedSeq));
  const firstRun = facts.runs.find((r) => r.startedSeq > fieldFrom && r.startedSeq <= startedSeq);
  if (firstRun === undefined) return null;
  const first = sorted(facts.states).find((s) => s.seq === firstRun.startedSeq);
  const f = first?.state.focus;
  if (first === undefined || f === null || f === undefined) return null;
  const c = first.state.counts[f.species];
  const sizes = Object.keys(c?.by[f.trait] ?? {}).filter((v) => (c!.by[f.trait]![v] ?? 0) > 0);
  if ((c?.total ?? 0) !== 1 || sizes.length !== 1) return null;
  const parent = sizes[0]!;
  // Where size `parent` was seen wilting on the page, up to the run's end: light -> the reading's seq.
  const wilts = new Map<number, number>();
  for (const s of sorted(facts.states))
    if (s.seq <= end)
      for (const cell of s.state.places?.cells ?? []) if (cell.kind === parent && cell.total > cell.healthy && !wilts.has(cell.place)) wilts.set(cell.place, s.seq);
  for (const s of sorted(run.states).filter((x) => x.seq <= end))
    for (const cell of s.state.places?.cells ?? []) {
      if (cell.kind === parent || cell.flowers <= 0) continue;
      const w = wilts.get(cell.place);
      if (w === undefined) continue;
      return {
        claim: ER_YOUNG_PLACES_CLAIM,
        seqs: [first.seq, w, s.seq],
        detail: [`parent size ${parent} (#${first.seq})`, `size ${parent} wilting at light ${cell.place} (#${w})`, `size ${cell.kind} flowering at light ${cell.place} (#${s.seq}: ${cell.flowers} of ${cell.total})`],
      };
    }
  return null;
}

export const erYoungPlacesShown = (entries: readonly EvidenceEntry[], page: string, startedSeq: number): string[] => (erYoungPlacesPiece(entries, page, startedSeq) === null ? [] : [ER_YOUNG_PLACES_CLAIM]);
