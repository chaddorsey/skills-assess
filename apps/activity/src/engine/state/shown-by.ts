import type { EvidenceEntry, Facts, IdeaNodeRow, IdeaShownByItem, RunSetupFacts } from "@hazbot/contracts";
import { zonesDifferOn } from "../facts/compare";
import { pageInfo } from "../facts/pages";

// Plan 007, unit T5, first part: plan 006's wildfire `shown-by` edges whose
// observable is a set-up pattern, as predicates over engine facts. Which edge
// each predicate realises (and why every other edge is not built) is data in
// the generated node table (packages/contracts/src/statements/wildfire-nodes.ts,
// from scripts/pedagogy-statement-nodes-table.mjs); this file holds only the
// predicates themselves, by name.
//
// A predicate holding is evidence that the student's set-up SHOWED the
// pattern, never a diagnosis: the item it makes has polarity `neither`, and
// nothing says the student holds the misconception (FRAMEWORK.md part 6: "No
// misconception is asserted from one trace").
//
// Pure: facts in, items out. Every run STARTED on the page is read (completed,
// abandoned, or in progress), since a set-up is what the student pressed Start
// on; the item's seq is that run's SimulationStarted entry.

export interface StartedRun {
  readonly startedSeq: number;
  readonly setup: RunSetupFacts;
}

export interface ShownByPredicate {
  // What it checks, in words (for readers; the store's observable is in the table).
  readonly what: string;
  holds(run: StartedRun, facts: Facts): boolean;
}

export const SHOWN_BY_PREDICATES: { readonly [name: string]: ShownByPredicate } = {
  // MC-W-spark-location-irrelevant, a2p3: "two sparks in the same zone, or sparks
  // placed next to each other, on a page that asks for one spark per zone". Only
  // the first half is built: "next to each other" names no distance.
  "two-sparks-in-one-zone": {
    what: "a run was started with two or more sparks in one zone",
    holds: (run) => run.setup.zones.some((z) => z.sparks >= 2),
  },
  // MC-X-confounded-comparison, a2p3: "more than one setting differs between two
  // zones". Wind is one value for the whole map, so the settings are the zone
  // variables (terrain, vegetation, drought).
  "zones-differ-on-two-or-more": {
    what: "a run was started with the zones differing on two or more of terrain, vegetation and drought",
    holds: (run) => zonesDifferOn(run.setup).length >= 2,
  },
  // MC-W-wind-not-slope, a2p5: "student raises wind speed on a2p5". The page
  // starts with no wind (facts/pages.ts).
  "wind-above-page-start": {
    what: "a run was started with the wind above the page's starting speed",
    holds: (run, facts) => {
      const start = pageInfo(facts.rung)?.start.wind.speed;
      return start !== undefined && run.setup.wind.speed > start;
    },
  },
};

export function startedRuns(facts: Facts): StartedRun[] {
  const all: StartedRun[] = [
    ...facts.runs.map((r) => ({ startedSeq: r.startedSeq, setup: r.setup })),
    ...facts.abandoned.map((r) => ({ startedSeq: r.startedSeq, setup: r.setup })),
    ...(facts.inProgress ? [{ startedSeq: facts.inProgress.startedSeq, setup: facts.inProgress.setup }] : []),
  ];
  return all.sort((a, b) => a.startedSeq - b.startedSeq);
}

export interface ShownByHit {
  readonly nodeId: string;
  readonly predicate: string;
  readonly item: IdeaShownByItem;
}

// The `shown-by` items on the facts' page: for each node edge on this page whose
// predicate is built, one item per started run for which it holds (one per
// node and run). `entries` are the page's entries, for each item's assistance
// stamp (that of its SimulationStarted entry). Ordered by node (table order),
// then seq.
export function shownByHits(facts: Facts, entries: readonly EvidenceEntry[], nodes: readonly IdeaNodeRow[]): ShownByHit[] {
  const page = facts.rung;
  if (page === null) return [];
  const runs = startedRuns(facts);
  const bySeq = new Map(entries.map((e) => [e.seq, e]));
  const out: ShownByHit[] = [];
  for (const node of nodes) {
    const seen = new Set<number>();
    for (const edge of node.shownBy) {
      if (edge.page !== page || edge.predicate === null) continue;
      const p = SHOWN_BY_PREDICATES[edge.predicate];
      if (!p) continue;
      for (const run of runs) {
        if (seen.has(run.startedSeq) || !p.holds(run, facts)) continue;
        seen.add(run.startedSeq);
        const e = bySeq.get(run.startedSeq);
        const assistance = e && e.kind === "student-event" ? e.assistance : "unaided";
        out.push({
          nodeId: node.nodeId,
          predicate: edge.predicate,
          item: { seq: run.startedSeq, page, assistance, kind: "shown-by", polarity: "neither" },
        });
      }
    }
  }
  return out;
}
