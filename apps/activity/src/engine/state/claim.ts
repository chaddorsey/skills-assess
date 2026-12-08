import type {
  ClaimState,
  ClaimVersion,
  Facts,
  FrameBearing,
  RunBearing,
  RunFacts,
  ThinkingEntry,
  ThinkingFrame,
} from "@hazbot/contracts";
import { bearingOf } from "../facts/thinking";
import { between } from "./seqs";
import { citedRunNumbers } from "../../evidence/refs"; // Plan 016, unit L6c (b): run numbers by kind

// The current claim (REQ §4.3, §7.2): the `think` box's versions on this
// page, each placed among the runs and supports around it. Free text is
// carried for the current version and otherwise reduced to presence; it is
// never read.

// The first completed run's start, else a run still in progress, else none.
// A version saved before it is a prediction. Abandoned runs do not count
// (plan amendment 16): a version saved after a run that was cut short is still
// a prediction if no run has completed.
export function firstRunStart(facts: Facts): number | null {
  return facts.runs[0]?.startedSeq ?? facts.inProgress?.startedSeq ?? null;
}

export const isPrediction = (facts: Facts, seq: number): boolean => {
  const first = firstRunStart(facts);
  return first === null || seq < first;
};

// One bearing in the state's form. The within-run comparison is preferred:
// zones compared inside one run share every other condition of the run.
export function summariseBearing(b: FrameBearing, runs: readonly RunFacts[]): RunBearing | null {
  const c = b.within ?? b.fromPrevious;
  if (!b.bears || c === null) return null;
  return {
    run: b.run,
    endedSeq: runs.find((r) => r.run === b.run)!.endedSeq,
    endedAfterSave: b.endedAfterSave,
    comparison: b.within !== null ? "within" : "from-previous",
    controlled: c.alsoVaried.length === 0,
    observed: c.observed,
    agrees: c.agrees,
    undetermined: c.undetermined,
  };
}

// The latest of `runs` that bears on `frame`, read as facts read the last run.
export function latestBearing(frame: ThinkingFrame, runs: readonly RunFacts[], savedSeq: number): RunBearing | null {
  for (let i = runs.length; i >= 1; i--) {
    const b = bearingOf(frame, runs.slice(0, i), savedSeq);
    if (b !== null && b.bears) return summariseBearing(b, runs);
  }
  return null;
}

const sameFrame = (a: ThinkingFrame | null, b: ThinkingFrame | null) =>
  a === b || (a !== null && b !== null && a.variable === b.variable && a.outcome === b.outcome && a.direction === b.direction);

export function claimVersions(facts: Facts, thinking: readonly ThinkingEntry[]): ClaimVersion[] {
  const versions = thinking.filter((t) => t.box === "think");
  return versions.map((e, i) => {
    const prev = versions[i - 1] ?? null;
    const before = facts.runs.filter((r) => r.endedSeq < e.seq);
    return {
      seq: e.seq,
      version: e.version,
      previousSeq: e.previousSeq,
      textPresent: e.text.trim() !== "",
      becausePresent: e.because.trim() !== "",
      frame: e.frame,
      ideaSource: e.ideaSource,
      assistance: e.assistance,
      supportSeq: e.supportSeq,
      citedRuns: citedRunNumbers(e.evidence),
      prediction: isPrediction(facts, e.seq),
      savedAfterRun: before.at(-1)?.run ?? null,
      // From the previous version ON THIS PAGE (not `previousSeq`, which may
      // name an entry on another page), or from the start of the page.
      between: between(facts, prev?.seq ?? 0, e.seq),
      frameChanged: prev === null ? null : !sameFrame(prev.frame, e.frame),
      previousTestedBy: prev?.frame ? latestBearing(prev.frame, before, prev.seq) : null,
    };
  });
}

export function claimState(facts: Facts, thinking: readonly ThinkingEntry[]): ClaimState | null {
  const history = claimVersions(facts, thinking);
  const last = history.at(-1);
  if (!last) return null;
  const entry = thinking.find((t) => t.seq === last.seq)!;
  return {
    current: { ...last, text: entry.text },
    latestRelevantRun: last.frame ? latestBearing(last.frame, facts.runs, last.seq) : null,
    sinceCurrent: between(facts, last.seq, null),
    history,
  };
}
