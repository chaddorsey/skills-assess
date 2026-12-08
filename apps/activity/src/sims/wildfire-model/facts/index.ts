// Plan 019, unit F2 (docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md, "F2"; section 4 item 4):
// wildfire's facts, as the common affordances read them (the evidence request, "Why?", bringing a claim back). It reads
// the record only, through functions that were already there, and changes none of them:
//  - `fold(entries, page)`: the completed runs on the page, with their settings, from the existing `deriveRuns`
//    (../run-data.ts, the same records the thinking box's and the card's run choices read);
//  - `runOpen(entries)`: whether a run is open now, by the existing run tracker (evidence/runs.ts `createRunTracker`,
//    wildfire's run lifecycle, the one the record and the engine share);
//  - `seenEnough.moments(entries, map)`: wildfire's seen-enough moments, by OD9's guess (below).
// No pause past the peak (a fire has no peak in the sense of flood's D8). No series reader.
//
// It is NOT the causal engine's facts (engine/facts, `deriveFacts`), which it neither imports nor changes: the engine,
// its policy and its facts are wildfire's existing behaviour, pinned by the replay sha1 (plan 019 section 7).
//
// ---- OD9: wildfire's seen-enough moment. PROVISIONAL: the plan's best guess, not the owner's decision. ----
// Plan 019 section 6, OD9: "a run's natural end, or a pause at which the fire has stopped spreading, on a page whose
// claims map offers the claim (provisional, labelled so in code)". The owner may revise it. Read here as:
//  - a run's natural end: the `SimulationEnded` whose reason is "ByItself" (the run tracker's "completed");
//  - a pause at which the fire has stopped spreading: a `SimulationStopped` while a run is open, whose outcome (the
//    simulation's own, logged with the pause) has at least one zone with burned acres and, in every zone, a last
//    hourly burn rate (`burnRates`, the change in burned acres per hour) of 0: the burned area did not grow in the
//    latest interval the simulation reports. This is this agent's reading of "stopped spreading"; nothing in the
//    record says it more directly.
//  - "a page whose claims map offers the claim": the claim's reveal is `conditions` and its `availableOn` names the
//    page the read was on (and its `instructionCannotReveal` does not); a `see-counterpart` claim is read through its
//    counterpart's reveal; a `cannot-show` claim has no moment.
// One moment per claim per run: the first read of that run that meets it. The moment's `condition` is
// "fire-stopped-spreading" for both reads (at a natural end the fire has stopped by itself), its `how` "natural end"
// or "pause". `run` is the run's number among the completed runs (as the card numbers them), or null while the run has
// not completed. `courseSeq` is the read's own seq: wildfire writes no separate series entry.
//
// Data only and pure (no clock, no page). Imports nothing from features/ (actions/import-graph.test.ts).
import type { ClaimMap, ClaimMapRecord, EvidenceEntry, RunRecord, SimFacts } from "@hazbot/contracts";
import { createRunTracker } from "../../../evidence/runs";
import { deriveRuns } from "../run-data";

// OD9 (provisional): the one condition wildfire's moments carry, and how the read was taken.
export const WILDFIRE_SEEN_ENOUGH_CONDITION = "fire-stopped-spreading" as const;
export type WildfireSeenEnoughCondition = typeof WILDFIRE_SEEN_ENOUGH_CONDITION;
export type WildfireSeenEnoughHow = "natural end" | "pause";

export interface WildfireSeenEnoughMoment {
  readonly claim: string;
  readonly page: string;
  readonly startedSeq: number;
  readonly run: number | null;
  readonly seq: number;
  readonly courseSeq: number;
  readonly condition: WildfireSeenEnoughCondition;
  readonly how: WildfireSeenEnoughHow;
}

export interface WildfireFactsFold {
  readonly page: string;
  // The completed runs on the page, with their settings (`setup`) and outcome, as `deriveRuns` gives them.
  readonly runs: readonly RunRecord[];
}

export interface WildfireFactsMember extends SimFacts<WildfireFactsFold> {
  readonly seenEnough: {
    // PROVISIONAL (OD9): see the head of this file.
    readonly provisional: true;
    moments(entries: readonly EvidenceEntry[], map: Pick<ClaimMap, "claims">): WildfireSeenEnoughMoment[];
  };
}

const obj = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

// OD9 (provisional): whether a pause's outcome says the fire has stopped spreading.
export function fireStoppedSpreading(stopData: unknown): boolean {
  const zones = arr(obj(obj(stopData).outcome).zones).map(obj);
  if (zones.length === 0) return false;
  if (!zones.some((z) => typeof z.burnedAcres === "number" && z.burnedAcres > 0)) return false;
  return zones.every((z) => {
    const rates = arr(z.burnRates);
    return rates.length > 0 && rates[rates.length - 1] === 0;
  });
}

// OD9 (provisional): whether `claim` is offered on `page` by its claims map.
export function claimOfferedOn(map: Pick<ClaimMap, "claims">, claim: ClaimMapRecord, page: string): boolean {
  const reveal = claim.reveal.kind === "see-counterpart" ? map.claims.find((c) => c.id === (claim.reveal as { counterpart: string }).counterpart)?.reveal : claim.reveal;
  if (reveal === undefined || reveal.kind !== "conditions") return false;
  return reveal.availableOn.some((o) => o.page === page) && !reveal.instructionCannotReveal.includes(page);
}

interface Read {
  readonly seq: number;
  readonly page: string;
  readonly startedSeq: number;
  readonly how: WildfireSeenEnoughHow;
}

// The reads that meet OD9's condition, in record order.
function reads(entries: readonly EvidenceEntry[]): Read[] {
  const tracker = createRunTracker();
  const out: Read[] = [];
  for (const e of entries) {
    if (e.kind !== "student-event") continue;
    const openBefore = tracker.openSeq;
    const t = tracker.observe(e.name, e.data, e.seq);
    if (e.rung === null || e.rung === undefined) continue;
    if (t.kind === "completed") out.push({ seq: e.seq, page: e.rung, startedSeq: t.startedSeq, how: "natural end" });
    else if (e.name === "SimulationStopped" && openBefore !== null && tracker.openSeq === openBefore && fireStoppedSpreading(e.data))
      out.push({ seq: e.seq, page: e.rung, startedSeq: openBefore, how: "pause" });
  }
  return out;
}

export function deriveWildfireSeenEnough(entries: readonly EvidenceEntry[], map: Pick<ClaimMap, "claims">): WildfireSeenEnoughMoment[] {
  const runNumber = new Map(deriveRuns(entries).map((r) => [r.startedSeq, r.run]));
  const met = new Set<string>();
  const out: WildfireSeenEnoughMoment[] = [];
  for (const r of reads(entries)) {
    for (const claim of map.claims) {
      const key = `${claim.id}@${r.startedSeq}`;
      if (met.has(key) || !claimOfferedOn(map, claim, r.page)) continue;
      met.add(key);
      out.push({
        claim: claim.id,
        page: r.page,
        startedSeq: r.startedSeq,
        run: runNumber.get(r.startedSeq) ?? null,
        seq: r.seq,
        courseSeq: r.seq,
        condition: WILDFIRE_SEEN_ENOUGH_CONDITION,
        how: r.how,
      });
    }
  }
  return out;
}

export function wildfireRunOpen(entries: readonly EvidenceEntry[]): boolean {
  const tracker = createRunTracker();
  for (const e of entries) if (e.kind === "student-event") tracker.observe(e.name, e.data, e.seq);
  return tracker.openSeq !== null;
}

export function deriveWildfireFacts(entries: readonly EvidenceEntry[], page: string): WildfireFactsFold {
  return { page, runs: deriveRuns(entries).filter((r) => r.rung === page) };
}

export const wildfireFacts: WildfireFactsMember = {
  fold: deriveWildfireFacts,
  runOpen: wildfireRunOpen,
  seenEnough: { provisional: true, moments: deriveWildfireSeenEnough },
};
