// Offline replay of the causal policy over one student's runs (plan Unit E9).
//
// Pure: no file, no clock, no DOM. The caller reads the replay file in place
// (plan KE11) and passes one student's runs; this walks them run by run,
// derives facts and learner state from the entries so far, asks the causal
// policy what it would do, and keeps the books the engine keeps (a decision
// key fires once; the page's budget of six interventions).
//
// WHAT THE DATA IS. The researchers' export keeps per run only the start time
// `t`, the two zones' setting codes, a spark COUNT per zone, and the wind. It
// has no spark positions, no graph events, no thinking-box entries, no
// SparkPlaced events and no burned-acre outcomes (facts/replay.ts makes up
// positions and writes zero acres). So the policy rows that read any of those
// cannot be evaluated here; EVALUABLE_ROWS names the ones that can.
//
// ASSUMPTIONS (every one is repeated in docs/completion/E9.md):
//  A1. The student does nothing in response to any support: no graph opened,
//      no thinking-box entry, no spark; no ladder episode is taken up.
//  A2. Scenario "unanswered": every question card goes unanswered and lapses
//      after ENGINE_TIMING.elicitTimeoutMs, if the student's next run has not
//      started by then; the last run's card is assumed to lapse (the student
//      stays on the page 45 s).
//      Scenario "third-option": every card is answered at once with its
//      third statement ("Find out what changes how a fire spreads" on row 2;
//      "Not sure what to change" on row 6).
//  A3. An open question card blocks every other decision until it is answered
//      or lapses (as the engine does).
//  A4. The 20 s quiet interval is NOT modelled (episode lengths are unknown),
//      nor is a decision delayed past a later run. A decision is acted on at
//      the run end it is first available.
//  A5. A ladder episode that gets no uptake ends `timed-out` 30 s after its
//      start (the rung 6/7 wait) before the next decision is considered.
//  A6. Fade is never on: it needs uptake, and A1 gives none.
//  A7. A run's end is taken to be its start time `t` (the export has no
//      duration).
import type { EvidenceEntry } from "@hazbot/contracts";
import { ENGINE_BUDGET, ENGINE_TIMING, LADDER_WAIT_MS } from "@hazbot/contracts";
import { deriveFacts } from "../facts/index";
import { presenterOf } from "../ladder/assist";
import { replayEntries, type ReplayRun } from "../facts/replay";
import { decide, policySignals, type Decision, type RowNumber } from "../policy/causal";
import { deriveState } from "../state/index";

export const RUNG = "a2p3";

// Rows the replay file can speak to: row 2 (setup at the page's starting state,
// not a fair test), row 3 (zones differ on drought and on another variable),
// row 6 (third identical setup). They read only the runs' zone settings, spark
// counts and wind. The others read data the file does not have.
export const EVALUABLE_ROWS: ReadonlySet<RowNumber> = new Set<RowNumber>([2, 3, 6]);

export const NOT_EVALUABLE_WHY: Readonly<Record<number, string>> = {
  1: "Needs a SparkPlaced event and the thinking-box state; the file has neither (only a spark count per zone per run), and the legacy page had no thinking box.",
  4: "Needs a burned-acre outcome (some zone at 6,000 acres or more) and whether the student opened the graph; the file has no outcome and no graph events.",
  5: "Needs a thinking-box claim; the legacy page had no thinking box.",
  7: "Needs the graph in view after the run and a thinking-box version written after it; the file has neither.",
  8: "Needs a burned-acre outcome (no zone at 6,000 acres); the file has none, so the condition would hold after every fair run and would say nothing.",
};

export type Scenario = "unanswered" | "third-option";

export interface FiredDecision {
  readonly row: number;
  readonly intent: string;
  // The completed run number the decision was acted on after (1 = after the first run).
  readonly run: number;
  // Whether it spent one of the page's interventions.
  readonly counted: boolean;
  readonly refused: boolean;
}

export interface StudentResult {
  readonly runs: number;
  readonly simGroup: number;
  readonly fired: readonly FiredDecision[];
  readonly interventions: number;
  readonly refusedForBudget: number;
  // The run after which the sixth intervention was spent, or null.
  readonly exhaustedAtRun: number | null;
}

const THIRD_OPTION: Readonly<Record<number, string>> = { 2: "find-out", 6: "not-sure" };
const MAX_INTERVENTIONS = ENGINE_BUDGET.maxInterventionsPerPageVisit;

export function simulate(runs: readonly ReplayRun[], scenario: Scenario): StudentResult {
  const entries: EvidenceEntry[] = [];
  let seq = 0;
  const fired = new Set<string>();
  const log: FiredDecision[] = [];
  let interventions = 0;
  let refusedForBudget = 0;
  let exhaustedAtRun: number | null = null;
  let openAskedAt: number | null = null;
  const timeoutMs = ENGINE_TIMING.elicitTimeoutMs;

  const push = (e: object): EvidenceEntry => {
    const entry = { ...e, seq: ++seq, rung: RUNG } as unknown as EvidenceEntry;
    entries.push(entry);
    return entry;
  };
  const spend = (runNo: number) => {
    interventions++;
    if (interventions === MAX_INTERVENTIONS && exhaustedAtRun === null) exhaustedAtRun = runNo;
  };
  const refuse = (d: Decision, now: number, runNo: number) => {
    push({ kind: "intent-refused", at: now, intent: d.intent, target: d.target, reason: "budget" });
    refusedForBudget++;
    log.push({ row: d.row, intent: d.intent, run: runNo, counted: false, refused: true });
  };

  // The engine's step loop, at time `startNow`, after `runNo` completed runs.
  const evaluate = (startNow: number, runNo: number) => {
    let now = startNow;
    if (openAskedAt !== null && now - openAskedAt >= timeoutMs) openAskedAt = null;
    for (let i = 0; i < 32; i++) {
      if (openAskedAt !== null) return;
      const facts = deriveFacts(entries, RUNG);
      const state = deriveState(entries, facts, RUNG);
      const d = decide(facts, state, { now, fired, signals: policySignals(entries, RUNG) }).find((x) => EVALUABLE_ROWS.has(x.row));
      if (!d) return;
      fired.add(d.key);

      if (d.intent === "holdBack") {
        push({ kind: "support", at: now, intent: "holdBack", target: d.target, ladderRung: 0, presenter: "activity", source: "rules", decisionKey: d.key });
        log.push({ row: d.row, intent: d.intent, run: runNo, counted: false, refused: false });
        continue;
      }

      if (d.intent === "elicit") {
        if (!d.question) continue;
        if (interventions >= MAX_INTERVENTIONS) {
          refuse(d, now, runNo);
          continue;
        }
        spend(runNo);
        log.push({ row: d.row, intent: d.intent, run: runNo, counted: true, refused: false });
        const q = d.question;
        const card = { kind: "elicitation", questionId: q.questionId, format: "statements", question: q.text, assistance: "prompted-neutral", supportSeq: null };
        push({ ...card, at: now, response: null });
        if (scenario === "unanswered") {
          openAskedAt = now;
          return;
        }
        now += 1000;
        push({ ...card, at: now, response: { choice: THIRD_OPTION[d.row] ?? null, text: null } });
        continue;
      }

      // A ladder episode. A reply to a question is part of the question's intervention (amendment 48).
      const counted = !d.continues && (d.startRung ?? 1) >= 1;
      if (counted && interventions >= MAX_INTERVENTIONS) {
        refuse(d, now, runNo);
        continue;
      }
      if (counted) spend(runNo);
      log.push({ row: d.row, intent: d.intent, run: runNo, counted, refused: false });
      const support = push({
        kind: "support",
        at: now,
        intent: d.intent,
        target: d.target,
        ladderRung: d.startRung ?? 1,
        presenter: presenterOf(d.startRung ?? 1),
        source: "rules",
        decisionKey: d.key,
      });
      now += LADDER_WAIT_MS[6];
      push({ kind: "uptake", at: now, supportSeq: support.seq, outcome: "timed-out" });
    }
  };

  runs.forEach((run, i) => {
    const startsAt = (run.t ?? 0) * 1000;
    // A card still open when this run starts lapses first if its 45 s are up.
    for (let k = 0; k < 8 && openAskedAt !== null && openAskedAt + timeoutMs < startsAt; k++) evaluate(openAskedAt + timeoutMs, i);
    for (const e of replayEntries([run], RUNG)) push(e);
    evaluate(startsAt, i + 1);
  });
  for (let k = 0; k < 8 && openAskedAt !== null; k++) evaluate(openAskedAt + timeoutMs, runs.length);

  const facts = deriveFacts(entries, RUNG);
  return { runs: runs.length, simGroup: facts.codes.simGroup, fired: log, interventions, refusedForBudget, exhaustedAtRun };
}
