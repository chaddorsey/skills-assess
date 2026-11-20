// Aggregates for the offline replay (plan Unit E9, KE11). Counts only.
//
// DISCLOSURE RULE: a cell with a count from 1 to 4 is the string "<5" (zero
// stays 0). No student key appears here: this module never sees one. No array
// is produced; histograms are objects with a fixed, small set of bins.
import { EVALUABLE_ROWS, NOT_EVALUABLE_WHY, type Scenario, type StudentResult } from "./simulate";

export type Cell = number | "<5";
export const cell = (n: number): Cell => (n >= 1 && n <= 4 ? "<5" : n);

const RUN_BINS = ["1", "2", "3", "4", "5+"] as const;
const runBin = (run: number): (typeof RUN_BINS)[number] => (run >= 5 ? "5+" : (String(run) as (typeof RUN_BINS)[number]));
const SIM_GROUPS = ["0", "1", "2", "3", "4"] as const;
const INTERVENTION_BINS = ["0", "1", "2", "3", "4", "5", "6", "refused-beyond-6"] as const;

const histogram = (bins: readonly string[], values: readonly string[]): Record<string, Cell> => {
  const counts = Object.fromEntries(bins.map((b) => [b, 0])) as Record<string, number>;
  for (const v of values) counts[v] = (counts[v] ?? 0) + 1;
  return Object.fromEntries(bins.map((b) => [b, cell(counts[b]!)]));
};

export const SCENARIO_LABELS: Readonly<Record<Scenario, string>> = {
  unanswered:
    "Assumption: the student does nothing in response to any support. No graph opened, no thinking-box entry, every question card unanswered (it lapses after 45 s).",
  "third-option":
    "Assumption: as above, except every question card is answered at once with its third statement (row 2: \"Find out what changes how a fire spreads\"; row 6: \"Not sure what to change\").",
};

export function aggregateScenario(results: readonly StudentResult[]) {
  const rows: Record<string, unknown> = {};
  const bySimGroup: Record<string, Record<string, unknown>> = {};
  for (const g of SIM_GROUPS) bySimGroup[g] = {};

  const groupSize = (g: string) => results.filter((r) => String(r.simGroup) === g).length;
  for (const row of [...EVALUABLE_ROWS].sort()) {
    const firedBy = results.map((r) => r.fired.filter((f) => f.row === row && !f.refused));
    const firers = results.filter((_, i) => firedBy[i]!.length > 0);
    const firstRun = results.flatMap((_, i) => (firedBy[i]!.length > 0 ? [runBin(Math.min(...firedBy[i]!.map((f) => f.run)))] : []));
    const intents = [...new Set(firedBy.flat().map((f) => f.intent))].sort();
    const refusedStudents = results.filter((r) => r.fired.some((f) => f.row === row && f.refused)).length;
    rows[String(row)] = {
      evaluable: true,
      studentsFiringAtLeastOnce: cell(firers.length),
      firstFiringRun: histogram(RUN_BINS, firstRun),
      totalFirings: cell(firedBy.flat().length),
      firingsByIntent: Object.fromEntries(intents.map((i) => [i, cell(firedBy.flat().filter((f) => f.intent === i).length)])),
      studentsRefusedForBudget: cell(refusedStudents),
    };
    for (const g of SIM_GROUPS) {
      const n = groupSize(g);
      const k = firers.filter((r) => String(r.simGroup) === g).length;
      bySimGroup[g]![`row${row}`] = { students: cell(k), share: n >= 5 && (k === 0 || k >= 5) ? `${((k / n) * 100).toFixed(1)}%` : "<5" };
    }
  }
  for (const g of SIM_GROUPS) bySimGroup[g]!.studentsInGroup = cell(groupSize(g));

  const exhausted = results.filter((r) => r.exhaustedAtRun !== null);
  const interventionBin = (r: StudentResult) => (r.refusedForBudget > 0 ? "refused-beyond-6" : String(Math.min(r.interventions, 6)));
  return {
    rows,
    budget: {
      maxInterventionsPerPageVisit: String(6),
      studentsExhaustingBudget: cell(exhausted.length),
      runAtWhichBudgetExhausted: histogram(RUN_BINS, exhausted.map((r) => runBin(r.exhaustedAtRun!))),
      interventionsPerStudent: histogram(INTERVENTION_BINS, results.map(interventionBin)),
    },
    studentsWhoNeverTriggerAnything: cell(results.filter((r) => r.fired.length === 0).length),
    bySimGroup,
  };
}

export function aggregate(args: {
  dataFile: string;
  results: Readonly<Record<Scenario, readonly StudentResult[]>>;
  runKeys: string;
  runsTotal: number;
  studentsWithNoRuns: number;
}) {
  const { results } = args;
  const students = results.unanswered.length;
  const notEvaluable = Object.fromEntries(
    Object.entries(NOT_EVALUABLE_WHY).map(([row, why]) => [row, { evaluable: false, status: "not evaluable from this data", why }]),
  );
  return {
    unit: "E9 offline replay of the causal policy (aggregates only; a count of 1 to 4 is written \"<5\")",
    dataFile: args.dataFile,
    studentsRead: students,
    runsTotal: args.runsTotal,
    studentsWithNoRuns: cell(args.studentsWithNoRuns),
    dataHasPerRun: args.runKeys,
    dataLacks: "spark positions, graph events, thinking-box entries, SparkPlaced events, burned-acre outcomes, run durations",
    rowsNotEvaluable: notEvaluable,
    scenarios: {
      unanswered: { assumption: SCENARIO_LABELS.unanswered, ...aggregateScenario(results.unanswered) },
      thirdOption: { assumption: SCENARIO_LABELS["third-option"], ...aggregateScenario(results["third-option"]) },
    },
    notModelled: "the 20 s quiet interval between interventions; ladder episode lengths; students leaving the page; fade",
  };
}

// The privacy self-check: nothing in the serialised aggregate looks like a
// pseudonymous key, no array, and no bare count of 1 to 4 outside a cell that
// is a share (a decimal) or a label string.
export function privacyViolations(aggregateJson: unknown): string[] {
  const bad: string[] = [];
  const text = JSON.stringify(aggregateJson);
  if (/R\d{4}/.test(text)) bad.push("matches R\\d{4}");
  const walk = (v: unknown, path: string) => {
    if (Array.isArray(v)) {
      if (v.length > INTERVENTION_BINS.length) bad.push(`array longer than the number of bins at ${path}`);
      v.forEach((x, i) => walk(x, `${path}[${i}]`));
    } else if (v !== null && typeof v === "object") {
      for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`);
    } else if (typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 4) {
      bad.push(`a count of 1 to 4 at ${path}`);
    }
  };
  walk(aggregateJson, "$");
  return bad;
}
