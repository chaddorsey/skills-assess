// Plan 018, unit F2: flood's live facts, part 2: the seen-enough moments, and
// the whole `seenEnough` part, `deriveSeenEnough(entries, page)`. Part 1 (the
// reads, the conditions each series meets, the visits and the runs left open)
// is sims/flooding-model/facts/seen-enough.ts, whose header gives every rule;
// this module adds only the claims' reveal conditions, so it lives in
// src/claims (only src/claims imports claims/reveal.ts: claims/unchanged.test.ts)
// and the flood snapshot reaches it through ./snapshot-part.ts.
//
// The rule (the plan's F2 rules; design section 4.1). Reads are taken in record
// order. A read that meets a condition for the first time for its run adds the
// run to that condition's runs; then, for each claim whose `seenEnough` is
// that condition, `evaluateReveal` (./reveal.ts, unchanged) is run over the
// runs that have met the condition so far, on every page, each run spelled as
// ./runs.ts spells a completed run (its set-up; with the end's levees only when
// it met the condition at its natural end). If a revealing piece holds this run
// and the run has no moment for the claim yet, the run gets one, at this read,
// with the first hour the condition held in this read's series. So: one moment
// per claim per run, at its first meeting; a pair claim only when both runs
// met the condition (the later run's moment names the other in `with`); a claim
// across time periods only when runs in every arm met it (reveal.ts's own f5
// rule); `how` is the read's.
//
// Pure: no clock, no page. Plain data out: seqs, hours, counts, ids, booleans.
import {
  FLOOD_CLAIM_MAP,
  type ClaimMapRecord,
  type ClaimRunPiece,
  type EvidenceEntry,
  type FloodSeenEnough,
  type FloodSeenEnoughMoment,
  type SeenEnoughCondition,
} from "@hazbot/contracts";
import { deriveLiveReads, type LiveRead } from "../sims/flooding-model/facts/seen-enough";
import { evaluateReveal, revealFor } from "./reveal";
import type { PageRead, RecordRead, RunValue, RunView } from "./runs";

export interface SeenEnoughMap {
  readonly claims: readonly ClaimMapRecord[];
}

const piecesRuns = (p: ClaimRunPiece): number[] => (p.kind === "runs" ? p.runs.map((r) => r.startedSeq) : [p.run.startedSeq]);

// The runs that have met a condition, as ./reveal.ts reads runs: pages in order
// of their first run, runs in start order. `ref.endedSeq` is the meeting read's seq.
function recordOf(metRuns: ReadonlyMap<number, LiveRead>): RecordRead {
  const pages = new Map<string, RunView[]>();
  for (const startedSeq of [...metRuns.keys()].sort((x, y) => x - y)) {
    const r = metRuns.get(startedSeq)!;
    const view: RunView = {
      ref: { page: r.page, run: r.run ?? 0, startedSeq, endedSeq: r.seq, assistance: r.assistance, supportSeq: r.supportSeq },
      global: new Map<string, RunValue>(Object.entries(r.values)),
      zones: [],
      places: new Map<string, readonly string[]>([["levees", r.levees]]),
      windSpeedModel: null,
    };
    const list = pages.get(r.page) ?? [];
    list.push(view);
    pages.set(r.page, list);
  }
  const pageReads: PageRead[] = [...pages].map(([page, runs]) => ({ page, runs, events: [] }));
  return { sim: "flooding-model", entries: [], bySeq: new Map(), pages: pageReads, pagesNotInTable: [] };
}

// Every page's moments, each with its run's page.
export function deriveSeenEnoughMoments(reads: readonly LiveRead[], map: SeenEnoughMap = FLOOD_CLAIM_MAP): (FloodSeenEnoughMoment & { readonly page: string })[] {
  const met = new Map<SeenEnoughCondition, Map<number, LiveRead>>();
  const moments: (FloodSeenEnoughMoment & { readonly page: string })[] = [];
  const has = new Set<string>();
  for (const r of reads) {
    const fresh: SeenEnoughCondition[] = [];
    for (const c of r.conditions) {
      const m = met.get(c) ?? new Map<number, LiveRead>();
      met.set(c, m);
      if (!m.has(r.startedSeq)) {
        m.set(r.startedSeq, r);
        fresh.push(c);
      }
    }
    if (fresh.length === 0) continue;
    for (const claim of map.claims) {
      const c = claim.seenEnough;
      if (c === undefined || !fresh.includes(c) || has.has(`${claim.id}|${r.startedSeq}`)) continue;
      const rv = revealFor(claim, map.claims);
      if ("cannot" in rv) continue;
      const mine = evaluateReveal(recordOf(met.get(c)!), rv.reveal, rv.via).pieces.filter((p) => piecesRuns(p).includes(r.startedSeq));
      if (mine.length === 0) continue;
      has.add(`${claim.id}|${r.startedSeq}`);
      moments.push({
        claim: claim.id,
        condition: c,
        startedSeq: r.startedSeq,
        run: r.run,
        seq: r.seq,
        courseSeq: r.courseSeq,
        hour: r.firstHours[r.conditions.indexOf(c)]!,
        how: r.how,
        staleHours: r.staleHours,
        with: [...new Set(mine.flatMap(piecesRuns).filter((s) => s !== r.startedSeq))].sort((x, y) => x - y),
        page: r.page,
      });
    }
  }
  return moments;
}

// The flood snapshot's `seenEnough` part for `page` (contracts
// sims/flood-seen-enough.ts): that page's reads and moments, and its visits and
// runs left open.
export function deriveSeenEnough(entries: readonly EvidenceEntry[], page: string, map: SeenEnoughMap = FLOOD_CLAIM_MAP): FloodSeenEnough {
  const live = deriveLiveReads(entries, page);
  return {
    reads: live.reads
      .filter((r) => r.page === page)
      .map((r) => ({ seq: r.seq, courseSeq: r.courseSeq, startedSeq: r.startedSeq, how: r.how, hour: r.hour, staleHours: r.staleHours, conditions: r.conditions })),
    moments: deriveSeenEnoughMoments(live.reads, map)
      .filter((m) => m.page === page)
      .map(({ page: _p, ...m }) => m),
    visits: live.visits,
    leftOpen: live.leftOpen,
  };
}
