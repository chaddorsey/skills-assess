import {
  type CardReadingState,
  INVESTIGATION_GAPS,
  PROCESS_FACTS,
  PROCESS_PHASES,
  type CausalInvestigationState,
  type Facts,
  type InquiryType,
  type InvestigationGap,
  type InvestigationGapName,
  type ProcessFactName,
  type ProcessObservation,
  type ProcessPhase,
  type ProcessState,
  type StudentEventEntry,
  type ThinkingEntry,
} from "@hazbot/contracts";
import { lookedAgainAfter } from "./cards";
import { isPrediction } from "./claim";
import { runSeqs, sortedSeqs } from "./seqs";
import { citedRunNumbers } from "../../evidence/refs"; // Plan 016, unit L6c (b): run numbers by kind

// The process axis (REQ §4.3; 8-geoscience-reasoning-frame.md §5): what has
// been observed in each phase, and for a causal page what a well-formed
// investigation is still missing. Only COMPLETED runs are evidence generated
// (plan amendment 16); abandoned runs are listed and read by nothing else.
// No field is a level: a phase is a list of the facts observed in it.

export function processState(
  facts: Facts,
  events: readonly StudentEventEntry[],
  thinking: readonly ThinkingEntry[],
  inquiry: InquiryType | null,
  // Plan 020, unit WF5: the page's cards read card by card (state/cards.ts); absent, every note is as before.
  cards?: CardReadingState,
): ProcessState {
  const target = facts.targetVariable;
  const runs = facts.runs;
  const think = thinking.filter((t) => t.box === "think");
  const fair = runs.filter((r) => r.fairTest.fair === true);
  const named = (name: string) => events.filter((e) => e.name === name).map((e) => e.seq);
  const endOf = (run: number) => runs.find((r) => r.run === run)?.endedSeq;

  const seen: { [F in ProcessFactName]: number[] } = {
    ran: runSeqs(runs),
    "changed-setup": named("TerrainPanelSettingsSaved"),
    "predicted-before-run": think.filter((t) => isPrediction(facts, t.seq)).map((t) => t.seq),
    "varied-target": runSeqs(runs.filter((r) => r.fairTest.targetVaried === true)),
    "varied-target-between-runs":
      target === null ? [] : runSeqs(runs.filter((r) => r.differsFromPreviousOn?.includes(target) === true)),
    "fair-test": runSeqs(fair),
    "repeated-setup": runSeqs(runs.filter((r) => r.repeatOfPrevious)),
    "graph-seen-after-run": sortedSeqs(
      runs.filter((r) => r.graphAfter.seen).flatMap((r) => [r.endedSeq, r.graphAfter.firstSeq!]),
    ),
    "graph-range-changed": named("GraphDataRangeToggled"),
    "claim-stated": think.map((t) => t.seq),
    "alternative-held": thinking.filter((t) => t.box === "maybe").map((t) => t.seq),
    // A version saved after a run that completed since the previous version
    // on this page: the version and the ends of those runs.
    // Plan 020, WF5 (WE-3 B, WE-2 B): with the cards reading, a revision is an edit of the same card after new
    // evidence, as reporting's revised-a-claim-after-new-evidence names it: the version and the run ends and
    // attachment entries between it and the card's previous version. A new card, "Make this a Claim" and "Still
    // investigating" are not revisions.
    "claim-revised-after-run": cards ? sortedSeqs(cards.moves.filter((m) => m.descriptor === "revised-a-claim-after-new-evidence").flatMap((m) => [m.seq, ...m.evidenceSeqs])) : sortedSeqs(
      think.flatMap((t, i) => {
        // A kept version (plan amendment 19) is the claim looked at again and
        // NOT revised; it clears `claim-not-revisited` below and is not a revision.
        if (i === 0 || t.kept) return [];
        const ends = runs.filter((r) => r.endedSeq > think[i - 1]!.seq && r.endedSeq < t.seq).map((r) => r.endedSeq);
        return ends.length === 0 ? [] : [t.seq, ...ends];
      }),
    ),
    // The version, and the end of each cited run that exists on the page.
    // Plan 020, WF5 (WE-5 B): with the cards reading, a run of this page attached to one of the page's cards is cited
    // too: the attachment entry and the run's end.
    "run-cited": sortedSeqs([
      ...think.flatMap((t) => {
        const cited = citedRunNumbers(t.evidence);
        if (cited.length === 0) return [];
        return [t.seq, ...cited.flatMap((n) => endOf(n) ?? [])];
      }),
      ...(cards ? cards.moves.filter((m) => m.kind === "attached" && m.run !== null).flatMap((m) => [m.seq, ...m.evidenceSeqs]) : []),
    ]),
  };

  const phases = {} as { [P in ProcessPhase]: ProcessObservation[] };
  for (const p of PROCESS_PHASES) {
    phases[p] = (PROCESS_FACTS[p] as readonly ProcessFactName[])
      .filter((f) => seen[f].length > 0)
      .map((fact) => ({ fact, seqs: seen[fact] }));
  }

  return {
    phases,
    abandonedRuns: facts.abandoned.map((a) => a.startedSeq),
    investigation: inquiry === "causal" ? causalInvestigation(facts, think, cards) : null,
  };
}

// The causal success definition: a completed fair test of the page's target,
// predicted beforehand, its graph seen, and the claim stated and returned to
// after it. Each missing part is a named gap with the entries that show it.
export function causalInvestigation(facts: Facts, think: readonly ThinkingEntry[], cards?: CardReadingState): CausalInvestigationState {
  const runs = facts.runs;
  const fair = runs.filter((r) => r.fairTest.fair === true);
  const undeterminedRuns = runs.filter((r) => r.fairTest.fair === null);
  const gaps: { [G in InvestigationGapName]?: number[] } = {};

  if (runs.length === 0) {
    gaps["not-run"] = facts.abandoned.map((a) => a.startedSeq);
  } else if (!think.some((t) => isPrediction(facts, t.seq))) {
    gaps["prediction-not-made"] = [runs[0]!.startedSeq];
  }

  if (runs.length > 0 && fair.length === 0) {
    const notFairAtStart = runs.filter((r) => r.atStartingState === true && r.fairTest.fair === false);
    if (notFairAtStart.length > 0) gaps["at-starting-state"] = runSeqs(notFairAtStart);
    if (!runs.some((r) => r.fairTest.targetVaried === true)) {
      const notVaried = runs.filter((r) => r.fairTest.targetVaried === false);
      if (notVaried.length > 0) gaps["target-not-varied"] = runSeqs(notVaried);
    }
    const values = facts.coverage.targetValuesUsed;
    if (values.length === 1 && values[0] !== "unknown") gaps["single-condition"] = runSeqs(runs);
    const confounded = runs.filter((r) => r.fairTest.targetVaried === true && r.fairTest.alsoVaried.length > 0);
    if (confounded.length > 0) gaps.confounded = runSeqs(confounded);
    const sparks = runs.filter(
      (r) => r.fairTest.targetVaried === true && r.fairTest.alsoVaried.length === 0 && !r.setup.oneSparkPerZone,
    );
    if (sparks.length > 0) gaps["sparks-missing"] = runSeqs(sparks);
  }

  if (fair.length > 0 && !fair.some((r) => r.graphAfter.seen)) gaps["graph-not-seen"] = fair.map((r) => r.endedSeq);

  if (think.length === 0) {
    gaps["claim-not-stated"] = [];
  } else if (fair.length > 0) {
    const firstFairEnd = fair[0]!.endedSeq;
    // Plan 020, WF5: with the cards reading, returned to as row 5 reads it (state/cards.ts lookedAgainAfter).
    const revisited = cards ? lookedAgainAfter(cards, fair[0]!) !== null : think.some((t) => t.seq > firstFairEnd);
    if (!revisited) gaps["claim-not-revisited"] = sortedSeqs([think.at(-1)!.seq, firstFairEnd]);
  }

  const list: InvestigationGap[] = (Object.keys(INVESTIGATION_GAPS) as InvestigationGapName[])
    .filter((g) => gaps[g] !== undefined)
    .map((gap) => ({ gap, phase: INVESTIGATION_GAPS[gap], seqs: gaps[gap]! }));
  const undetermined =
    fair.length === 0 && undeterminedRuns.length > 0
      ? `whether run${undeterminedRuns.length > 1 ? "s" : ""} ${undeterminedRuns.map((r) => r.run).join(", ")} ${undeterminedRuns.length > 1 ? "were fair tests" : "was a fair test"} could not be determined`
      : null;
  return {
    inquiry: "causal",
    wellFormed: list.length > 0 ? false : undetermined !== null ? null : true,
    fairTestRuns: facts.coverage.fairTestRuns,
    gaps: list,
    undetermined,
  };
}
