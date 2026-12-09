import {
  ZONE_VARIABLES,
  type AbandonedRunFacts,
  type CoverageFacts,
  type ElicitationEntry,
  type EvidenceEntry,
  type Facts,
  type FrameVariable,
  type RunFacts,
  type RunSetupFacts,
  type StudentEventEntry,
  type SupportEntry,
  type ThinkingEntry,
  type UptakeEntry,
  type ZoneVariable,
} from "@hazbot/contracts";
import { createRunTracker } from "../../evidence/runs";
import { upgradeEntry } from "../../evidence/upgrade";
import { codeRuns, runCodes, symbolOf } from "./coding";
import { atStart, comparedAcrossRuns, differsBetween, fairTest, fairTestAcrossRuns, zonesDifferOn } from "./compare";
import { readOutcome } from "./outcome";
import { pageInfo, type PageInfo } from "./pages";
import { ENUMERATIONS, obj, readSetup } from "./setup";
import { elicitationFacts, supportFacts } from "./supports";
import { thinkingFacts } from "./thinking";
import { foldView, graphAfter } from "./view";

// Facts (plan KE5, REQ §4.2): a pure fold over the evidence record for one
// page. No clock, no DOM, no randomness: the same entries give the same
// facts. Only entries stamped with `rung` are read (all of them when `rung` is
// null), so runs, views and thinking on another page do not leak in. Entries
// written before KE4 are upgraded as they are read (evidence/upgrade.ts).
export function deriveFacts(entries: readonly EvidenceEntry[], rung: string | null): Facts {
  const page = pageInfo(rung);
  const target: FrameVariable | null = page?.target ?? null;
  const mine = entries.map(upgradeEntry).filter((e) => rung === null || e.rung === rung);
  const events = mine.filter((e): e is StudentEventEntry => e.kind === "student-event");

  // ---- Runs: Start opens one (a Start while open is a resume); a natural
  // burn-out completes it; Restart, Clear All or a reload abandons it
  // (evidence/runs.ts createRunTracker, shared with the record).
  const tracker = createRunTracker();
  const starts = new Map<number, RunSetupFacts>();
  const startSeqs: number[] = [];
  const completed: { startedSeq: number; endedSeq: number; setup: RunSetupFacts; end: StudentEventEntry }[] = [];
  const abandoned: AbandonedRunFacts[] = [];
  for (const e of events) {
    const t = tracker.observe(e.name, e.data, e.seq);
    if (t.kind === "started") {
      starts.set(e.seq, readSetup(e.data));
      startSeqs.push(e.seq);
    } else if (t.kind === "completed") {
      completed.push({ startedSeq: t.startedSeq, endedSeq: e.seq, setup: starts.get(t.startedSeq)!, end: e });
    } else if (t.kind === "abandoned") {
      const reason = obj(e.data).reason;
      abandoned.push({
        startedSeq: t.startedSeq,
        endedSeq: e.seq,
        endedBy: e.name === "SimulationEnded" && typeof reason === "string" ? reason : e.name,
        setup: starts.get(t.startedSeq)!,
        outcome: e.name === "SimulationEnded" ? readOutcome(e.data) : null,
      });
    }
  }
  const open = tracker.openSeq;
  const inProgress = open === null ? null : { startedSeq: open, setup: starts.get(open)! };

  const view = foldView(events);
  const setups = completed.map((c) => c.setup);
  const coded = codeRuns(setups, target);

  const runs: RunFacts[] = [];
  completed.forEach((c, i) => {
    const prev = runs[i - 1];
    const marker = coded[i]!.marker;
    const nextStart = startSeqs.find((s) => s > c.endedSeq) ?? null;
    const outcome = readOutcome(c.end.data)!;
    runs.push({
      run: i + 1,
      startedSeq: c.startedSeq,
      endedSeq: c.endedSeq,
      setup: c.setup,
      zonesDifferOn: zonesDifferOn(c.setup),
      // Plan 020, WF1: wind (a2p4) is tested between runs, so its run is read against the previous one.
      fairTest: target !== null && comparedAcrossRuns(target) ? fairTestAcrossRuns(prev?.setup ?? null, c.setup, target) : fairTest(c.setup, target),
      atStartingState: atStart(c.setup, page?.start ?? null),
      differsFromPreviousOn: prev ? differsBetween(prev.setup, c.setup) : null,
      repeatOfPrevious: marker === "=",
      identicalInARow: marker === "=" && prev ? prev.identicalInARow + 1 : 1,
      level2: { letter: coded[i]!.letter, marker, symbol: symbolOf(coded[i]!) },
      outcome,
      graphAfter: graphAfter(view.graphIntervals, c.endedSeq, nextStart),
    });
  });

  const of = <K extends EvidenceEntry["kind"]>(kind: K) =>
    mine.filter((e): e is Extract<EvidenceEntry, { kind: K }> => e.kind === kind);

  return {
    rung,
    targetVariable: target,
    runs,
    abandoned,
    inProgress,
    codes: runCodes(setups, target),
    coverage: coverage(runs, page),
    view: view.facts,
    supports: supportFacts(of("support") as SupportEntry[], of("uptake") as UptakeEntry[]),
    elicitations: elicitationFacts(of("elicitation") as ElicitationEntry[]),
    thinking: thinkingFacts(of("thinking") as ThinkingEntry[], runs),
  };
}

function coverage(runs: readonly RunFacts[], page: PageInfo | null): CoverageFacts {
  const target = page?.target ?? null;
  const valuesUsed = {} as { [V in ZoneVariable]: string[] };
  for (const v of ZONE_VARIABLES) {
    const used = new Set(runs.flatMap((r) => r.setup.zones.map((z) => z[v])));
    const known = ENUMERATIONS[v];
    // Enumeration order, then any label the enumeration does not know.
    valuesUsed[v] = [
      ...known.filter((x) => used.has(x)),
      ...[...used].filter((x): x is string => x !== null && !known.includes(x)).sort(),
    ];
  }
  let targetValuesUsed: string[] = [];
  if (target === "spark-position") {
    const used = new Set(runs.flatMap((r) => r.setup.sparks.map((s) => s.position)));
    targetValuesUsed = ["bottom", "neither", "top", "unknown"].filter((p) => used.has(p as never));
  } else if (target === "wind-speed") {
    // Plan 020, WF1: the wind speeds the runs used, in MPH as the student saw them (a run without a scale factor
    // is left out), as strings to match the page's targetValues.
    const used = new Set(runs.map((r) => r.setup.wind.mph).filter((m): m is number => m !== null));
    targetValuesUsed = [...used].sort((a, b) => a - b).map(String);
  } else if (target !== null && (ZONE_VARIABLES as readonly string[]).includes(target)) {
    targetValuesUsed = valuesUsed[target as ZoneVariable];
  }
  const available = page?.targetValues ?? null;
  return {
    target,
    targetValuesUsed,
    targetValuesAvailable: available,
    allTargetValuesUsed: available === null ? null : available.every((v) => targetValuesUsed.includes(v)),
    fairTestRuns: runs.filter((r) => r.fairTest.fair === true).map((r) => r.run),
    confoundedRuns: runs
      .filter((r) => r.fairTest.targetVaried === true && r.fairTest.alsoVaried.length > 0)
      .map((r) => r.run),
    runsAtStartingState: runs.filter((r) => r.atStartingState === true).map((r) => r.run),
    valuesUsed,
  };
}
