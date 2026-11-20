import {
  FRAME_OUTCOME_DIMENSION,
  FRAME_VARIABLE_DIMENSION,
  REASONING_DIMENSIONS,
  type ConvergingWarrant,
  type DimensionEvidence,
  type DimensionLink,
  type DimensionSource,
  type DimensionState,
  type Facts,
  type FrameVariable,
  type ReasoningDimension,
  type ReasoningState,
  type ThinkingEntry,
} from "@hazbot/contracts";
import { runSeqs, sortedSeqs } from "./seqs";

// The reasoning axis (REQ §4.3; 8-geoscience-reasoning-frame.md §8, §9),
// derived conservatively. What maps to what is the two tables in
// packages/contracts/src/engine.ts (FRAME_VARIABLE_DIMENSION,
// FRAME_OUTCOME_DIMENSION). Nothing is read from free text: a "because" that
// names the fuel, a slope or a time is invisible here.

const dimensionOfVariable = (v: FrameVariable): ReasoningDimension | null => FRAME_VARIABLE_DIMENSION[v];

export function reasoningState(facts: Facts, thinking: readonly ThinkingEntry[]): ReasoningState {
  const framed = thinking.filter((t) => t.frame !== null);
  const bySource = (d: ReasoningDimension): DimensionEvidence[] => {
    const seqs: { [S in DimensionSource]: number[] } = {
      "frame-variable": framed.filter((t) => FRAME_VARIABLE_DIMENSION[t.frame!.variable] === d).map((t) => t.seq),
      "frame-outcome": framed.filter((t) => FRAME_OUTCOME_DIMENSION[t.frame!.outcome] === d).map((t) => t.seq),
      // A completed run varied a variable of this dimension: between its
      // zones (zonesDifferOn) or from the previous completed run.
      // The runs' starts.
      varied: facts.runs
        .filter((r) => [...r.zonesDifferOn, ...(r.differsFromPreviousOn ?? [])].some((v) => dimensionOfVariable(v) === d))
        .map((r) => r.startedSeq),
    };
    return (Object.keys(seqs) as DimensionSource[])
      .filter((s) => seqs[s].length > 0)
      .map((source) => ({ source, seqs: sortedSeqs(seqs[source]) }));
  };
  const dimensions = {} as { [D in ReasoningDimension]: DimensionState };
  for (const d of REASONING_DIMENSIONS) {
    const by = bySource(d);
    dimensions[d] = { status: by.length > 0 ? "observed" : "not-observed", by };
  }

  // A link is one framed statement whose variable and outcome sit in two
  // different dimensions (Pyle's "dimensions linked" for one statement).
  const links: DimensionLink[] = framed.flatMap((t) => {
    const a = FRAME_VARIABLE_DIMENSION[t.frame!.variable];
    const b = FRAME_OUTCOME_DIMENSION[t.frame!.outcome];
    if (a === null || b === null || a === b) return [];
    return [{ seq: t.seq, box: t.box, version: t.version, dimensions: REASONING_DIMENSIONS.filter((d) => d === a || d === b) }];
  });

  // Warrants available from the student's own evidence on the page.
  const fair = facts.runs.filter((r) => r.fairTest.fair === true);
  const sources: { source: ConvergingWarrant["sources"][number]["source"]; seqs: number[] }[] = [];
  if (fair.length > 0) sources.push({ source: "fair-run-on-map", seqs: [fair[0]!.endedSeq] });
  const graphs = fair.filter((r) => r.graphAfter.seen).map((r) => r.graphAfter.firstSeq!);
  if (graphs.length > 0) sources.push({ source: "graph-after-fair-run", seqs: sortedSeqs(graphs) });
  if (fair.length > 1) sources.push({ source: "another-fair-run", seqs: fair.slice(1).map((r) => r.endedSeq) });
  const converging = sources.length >= 2;

  return {
    dimensions,
    links,
    warrants: {
      "controlled-comparison": fair.length > 0 ? { status: "available", seqs: runSeqs(fair) } : { status: "not-available", seqs: [] },
      "converging-evidence": {
        status: converging ? "available" : "not-available",
        seqs: converging ? sortedSeqs(sources.flatMap((s) => s.seqs)) : [],
        sources,
      },
      "back-from-outcome": {
        status: "not-observable",
        reason:
          "reasoning back from an outcome to its cause is visible only in what the student writes or in an interaction not built in this pass (REQ §7.1 'match'); no free text is read",
      },
      "analogy-and-limits": {
        status: "not-observable",
        reason:
          "an analogy between the simulation and a real fire, and its limits, is visible only in what the student writes; no free text is read and no limits question exists in this pass",
      },
    },
  };
}
