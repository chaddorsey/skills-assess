// The causal policy (plan Unit E7, KE8): a TABLE of rows, each a condition
// over the facts and the learner state that yields an intent, a target and a
// starting rung on the support ladder. The whole model — conditions, keys,
// follow-ups, and every decision made while building it — is written out in
// docs/completion/E7.md; read that to use or change the policy.
//
//   decide(facts, state, ctx) -> Decision[]      ordered: row order is priority
//
// PURE: no DOM, no clock (time is `ctx.now`), no import from realisers/,
// features/, the ladder or the dispatcher (asserted by the import-graph test).
// The same inputs give the same decisions.
//
// A row fires AT MOST ONCE for the evidence that triggered it: every decision
// carries `key` = `<row>:<seq of the triggering entry>`, and `decide` leaves
// out any decision whose key is in `ctx.fired`. The engine (engine/index.ts)
// remembers the keys it has acted on and, after a reload, rebuilds them from
// the record with `firedFromRecord`.
//
// ELICITATION COMES BEFORE ANY `nameGap` (KE8, owner decision 5): the only
// place `nameGap` is produced is the follow-up to an ANSWERED row-2 question.
//
// The policy acts only on a page whose inquiry type is `causal`, and falls
// silent for the rest of the page once it has recorded a page-level hold-back
// (row 7). Rows 2–8 read the LATEST completed run and are silent while a run
// is in progress: the student has moved on.
import {
  ENGINE_TIMING,
  GRAPH_SERIES,
  GRAPH_WORTH_SHOWING_ACRES,
  type EngineTargetId,
  type EvidenceEntry,
  type Facts,
  type GraphSeries,
  type IntentName,
  type LadderRung,
  type LearnerState,
  type RunFacts,
  type SupportFact,
} from "@hazbot/contracts";
import { SOMETHING_ELSE, WORDS, nameGapTell, type QuestionWords } from "./words";

// ---- What the policy needs from the record beyond facts and state -------------------

// One question put to the student on this page, with its answer if any.
// Facts carry only the seqs (ElicitationFact); routing needs the choice.
export interface QuestionSignal {
  readonly questionId: string;
  // The words asked; a row recognises its own question by them.
  readonly question: string;
  readonly askedSeq: number;
  readonly askedAt: number;
  // Null while unanswered. A dismissed card is answered with choice and text both null.
  readonly answeredSeq: number | null;
  readonly choice: string | null;
  // Whether free text was given (the text itself is never read).
  readonly textGiven: boolean;
}

export interface PolicySignals {
  // The first SparkPlaced on this page since the last run started, ended, was
  // restarted or reloaded (or since the page began); null if none.
  readonly sparkPlacedSeq: number | null;
  readonly questions: readonly QuestionSignal[];
}

const RUN_BOUNDARIES = ["SimulationStarted", "SimulationEnded", "SimulationRestarted", "SimulationReloaded"];

// A pure fold over the record for one page (entries stamped with `rung`).
export function policySignals(entries: readonly EvidenceEntry[], rung: string | null): PolicySignals {
  let sparkPlacedSeq: number | null = null;
  const questions = new Map<string, QuestionSignal>();
  for (const e of entries) {
    if (rung !== null && e.rung !== rung) continue;
    if (e.kind === "student-event") {
      if (RUN_BOUNDARIES.includes(e.name)) sparkPlacedSeq = null;
      else if (e.name === "SparkPlaced" && sparkPlacedSeq === null) sparkPlacedSeq = e.seq;
    } else if (e.kind === "elicitation") {
      const q = questions.get(e.questionId);
      if (e.response === null) {
        if (!q) {
          questions.set(e.questionId, {
            questionId: e.questionId,
            question: e.question,
            askedSeq: e.seq,
            askedAt: e.at,
            answeredSeq: null,
            choice: null,
            textGiven: false,
          });
        }
      } else if (q && q.answeredSeq === null) {
        questions.set(e.questionId, {
          ...q,
          answeredSeq: e.seq,
          choice: e.response.choice,
          textGiven: typeof e.response.text === "string" && e.response.text.trim() !== "",
        });
      }
    }
  }
  return { sparkPlacedSeq, questions: [...questions.values()] };
}

// ---- Decisions ------------------------------------------------------------------------

export type RowNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface Decision {
  readonly row: RowNumber;
  readonly intent: IntentName;
  readonly target: EngineTargetId;
  // The ladder rung the row starts from (the ladder may start lower: fade is
  // the default from a target's second episode on, plan amendment 36). Null
  // for the two intents that are not rungs: `elicit` (REQ §5 rule 1) and
  // `holdBack`.
  readonly startRung: LadderRung | null;
  // The highest rung the episode may climb to.
  readonly ceiling?: LadderRung;
  // Sentences for rung 6 (ask) and rung 7 (tell), from words.ts, shown by the page.
  readonly words?: { readonly ask?: string; readonly tell?: string };
  // The zone's line, for the graph (plan amendment 35).
  readonly series?: GraphSeries;
  // For `elicit`: the question and its statements.
  readonly question?: QuestionWords & { readonly questionId: string };
  // What the row does next, in words (for readers and the debug handle; the
  // next step is itself a decision the row produces once this one is done).
  readonly followUp?: string;
  // True when this decision continues an exchange the engine already opened
  // (the reply to an answer or to a lapse, amendment 48; row 3's telling after
  // its own unanswered question, amendment 53): it is the same intervention —
  // no second unit of the budget, no quiet interval. `triggerSeq` is then the
  // entry the ladder checks the continuation against.
  readonly continues?: boolean;
  // The entry that triggered it, and the firing key `<row>:<triggerSeq>`.
  readonly triggerSeq: number;
  readonly key: string;
}

export interface PolicyContext {
  // Milliseconds, the record's clock.
  readonly now: number;
  // Keys already acted on.
  readonly fired?: ReadonlySet<string>;
  readonly signals: PolicySignals;
  // Default ENGINE_TIMING.elicitTimeoutMs.
  readonly elicitTimeoutMs?: number;
}

interface View {
  readonly facts: Facts;
  readonly state: LearnerState;
  readonly signals: PolicySignals;
  readonly now: number;
  readonly timeoutMs: number;
  // The latest completed run, or null; null also while a run is in progress.
  readonly latest: RunFacts | null;
}

export interface PolicyRow {
  readonly row: RowNumber;
  readonly name: string;
  // Where the row comes from in docs/research/pedagogy/ and the plan.
  readonly source: string;
  when(v: View): Decision[];
}

const decision = (
  row: RowNumber,
  intent: IntentName,
  target: EngineTargetId,
  startRung: LadderRung | null,
  triggerSeq: number,
  extra: Partial<Decision> = {},
): Decision => ({ row, intent, target, startRung, ...extra, triggerSeq, key: `${row}:${triggerSeq}` });

// The latest support with this intent on this target after `seq`.
const supportAfter = (facts: Facts, intent: IntentName, target: EngineTargetId, seq: number): SupportFact | null =>
  facts.supports.filter((s) => s.intent === intent && s.target === target && s.supportSeq > seq).at(-1) ?? null;

const askedBefore = (v: View, text: string): boolean => v.signals.questions.some((q) => q.question === text);
// The question with these words that is about the latest run (asked after it ended).
const questionAbout = (v: View, text: string, run: RunFacts): QuestionSignal | null =>
  v.signals.questions.filter((q) => q.question === text && q.askedSeq > run.endedSeq).at(-1) ?? null;
// One question per run: some question has already been put since this run ended.
const anyQuestionSince = (v: View, run: RunFacts): boolean => v.signals.questions.some((q) => q.askedSeq > run.endedSeq);
const lapsed = (v: View, q: QuestionSignal): boolean => q.answeredSeq === null && v.now - q.askedAt >= v.timeoutMs;

const seriesOf = (run: RunFacts): GraphSeries => GRAPH_SERIES[run.outcome.mostBurnedZone ?? 0] ?? "zone1";
const bigEnough = (run: RunFacts): boolean => run.outcome.zones.some((z) => z.burnedAcres >= GRAPH_WORTH_SHOWING_ACRES);

// Plan amendment 53 (from the offline replay, docs/completion/E9.md).
export const ROW_3_MAX_FIRINGS = 2;

export const ROWS: readonly PolicyRow[] = [
  {
    // Source: owner decision 6 ("capture a prediction before a run"; REQ §2, §4.4 `predict`)
    // and REQ §7.2 (a prediction is an edit to the standing box). Upstream Hazbot asks for a
    // prediction in one category of 52 (1-upstream-hazbot-code.md §6.2, N6). Wordless first
    // (REQ §5 rule 3); the page asks only at the top rung (6-durable-skills.md: ask before telling).
    row: 1,
    name: "spark placed before the first completed run, thinking box empty, not yet invited",
    source: "REQ §2 decision 6, §7.2; 1-upstream-hazbot-code.md §6.2 N6",
    when(v) {
      const spark = v.signals.sparkPlacedSeq;
      if (spark === null || v.facts.inProgress !== null || v.facts.thinking.think !== null) return [];
      // Plan amendment 49: only before the first completed run, and never repeated.
      if (v.facts.runs.length > 0 || v.facts.supports.some((s) => s.intent === "predict")) return [];
      return [
        decision(1, "predict", "thinking-box", 1, spark, {
          ceiling: 6,
          words: { ask: WORDS.row1.ask },
          followUp: "none: taken up by any version of the think box",
        }),
      ];
    },
  },
  {
    // Source: upstream state S1 "ran the defaults" (1-upstream-hazbot-code.md §6.1) and
    // 12-presets.md §3.2 (the default zones are identical, so the run compares nothing);
    // owner decision 5 "ask before telling" (REQ §4.4 "elicit first": exploring or off task?);
    // 2-island-derivations.md §1.4 principle 6 (engagement over exhaustiveness: exploring is
    // affirmed, not corrected). Condition per plan amendment 12; card and routing per
    // amendment 43 as changed by amendment 47 (neutral statements; "Something else").
    row: 2,
    name: "run ended at the page's starting state and is not a fair test",
    source: "1-upstream-hazbot-code.md §6.1 S1, §6.2 N2; 12-presets.md §3.2; REQ §2 decision 5; plan amendments 12, 43, 47",
    when(v) {
      const run = v.latest;
      if (!run || run.atStartingState !== true || run.fairTest.fair !== false) return [];
      const words = WORDS.row2;
      const q = questionAbout(v, words.question.text, run);
      if (q === null) {
        // Once per page, and one question per run.
        if (askedBefore(v, words.question.text) || anyQuestionSince(v, run)) return [];
        return [
          decision(2, "elicit", "thinking-box", null, run.endedSeq, {
            question: { ...words.question, questionId: `causal.trying.${run.endedSeq}` },
            followUp:
              "explore / try -> affirm then holdBack; find-out -> nameGap; something else, dismissed or no answer in 45 s -> notice the Setup button",
          }),
        ];
      }
      if (q.answeredSeq === null) {
        if (!lapsed(v, q)) return [];
        // No answer in time: orient, wordlessly, toward Setup (amendment 43).
        return [decision(2, "notice", "setup-button", 1, q.askedSeq, { ceiling: 3, continues: true })];
      }
      const answered = q.answeredSeq;
      if (q.choice === "explore" || q.choice === "try") {
        const affirmed = supportAfter(v.facts, "affirm", "burned-region", answered);
        if (affirmed === null) {
          return [
            decision(2, "affirm", "burned-region", 7, answered, {
              ceiling: 7,
              words: { tell: words.affirm },
              continues: true,
              followUp: "holdBack until the next run",
            }),
          ];
        }
        return [decision(2, "holdBack", "burned-region", null, affirmed.supportSeq, { continues: true })];
      }
      if (q.choice === "find-out") {
        return [
          decision(2, "nameGap", "setup-button", 6, answered, {
            ceiling: 7,
            words: { ask: words.nameGapAsk, tell: nameGapTell(v.facts.rung) },
            continues: true,
          }),
        ];
      }
      // Free text ("Something else"), or the card dismissed: stored, not read.
      return [decision(2, "notice", "setup-button", 1, answered, { ceiling: 3, continues: true })];
    },
  },
  {
    // Source: upstream state S4 "target contrast set, but confounded" and nudges N2 (name the
    // gap) and N3 (give the control-of-variables reason) (1-upstream-hazbot-code.md §6.1, §6.2);
    // teacher guidance "they should only change one variable at a time"
    // (5-original-module-background.md, "Teacher-facing guidance"). Asked first, told second.
    row: 3,
    name: "run ended: the zones differ on the page's variable and on another",
    source: "1-upstream-hazbot-code.md §6.1 S4, §6.2 N2–N3; 5-original-module-background.md teacher guidance",
    when(v) {
      const run = v.latest;
      if (!run || run.fairTest.targetVaried !== true || run.fairTest.alsoVaried.length === 0) return [];
      const compared = supportAfter(v.facts, "compare", "setup-button", run.endedSeq);
      if (compared === null) {
        // Plan amendment 53: at most twice on the page; after that the row is silent.
        if (v.facts.supports.filter((s) => s.intent === "compare").length >= ROW_3_MAX_FIRINGS) return [];
        return [
          decision(3, "compare", "setup-button", 6, run.endedSeq, {
            ceiling: 6,
            words: { ask: WORDS.row3.compareAsk },
            followUp: "reason (rung 7) if the question times out",
          }),
        ];
      }
      if (compared.outcome !== "timed-out" || compared.uptakeSeq === null) return [];
      // The telling is part of the question's intervention (amendment 53): `continues`.
      return [
        decision(3, "reason", "setup-button", 7, compared.uptakeSeq, { ceiling: 7, words: { tell: WORDS.row3.reasonTell }, continues: true }),
      ];
    },
  },
  {
    // Source: think-alouds, "Nobody clicked on the Graph until asked" (2b-island-drive-additions.md
    // e3); REQ §6 (the graph as the first worked case of the ladder); 2-island-derivations.md
    // §1.4 ("draw attention to specific features of a representation"). Redefined by plan
    // amendment 29 (some zone burned >= 6,000 acres); continues to the line (34); the line is
    // the zone that burned more (35).
    row: 4,
    name: "fair test, a fire large enough to show on the graph, graph never opened by the student",
    source: "2b-island-drive-additions.md e3; REQ §6; plan amendments 29, 34, 35",
    when(v) {
      const run = v.latest;
      if (!run || run.fairTest.fair !== true || !bigEnough(run)) return [];
      if (v.facts.view.graph.firstByStudentSeq !== null) return [];
      return [
        decision(4, "notice", "graph-tab", 1, run.endedSeq, {
          ceiling: 6,
          series: seriesOf(run),
          words: { ask: WORDS.row4.ask },
          followUp: "one episode: tab (1-3), open the graph (4), light the line (5), ask about the lines (6)",
        }),
      ];
    },
  },
  {
    // Source: REQ §7.2 (every move is read against the standing claim; "whether a change of
    // mind followed evidence"); 6-durable-skills.md §2 (revision in the light of evidence);
    // upstream nudge N8 (hand judgment back to the student). Condition per plan amendment 20.
    row: 5,
    name: "fair test, and the claim has not been returned to since",
    source: "REQ §7.2; 6-durable-skills.md §2; 1-upstream-hazbot-code.md §6.2 N8; plan amendments 19, 20",
    when(v) {
      const run = v.latest;
      const claim = v.state.claim;
      if (!run || run.fairTest.fair !== true || claim === null) return [];
      if (!claim.sinceCurrent.runsCompleted.includes(run.run)) return [];
      // With a frame, a run since the save must bear on it; free text cannot be read, so any fair run counts.
      if (claim.current.frame !== null && claim.latestRelevantRun?.endedAfterSave !== true) return [];
      return [decision(5, "notice", "thinking-box", 1, run.endedSeq, { ceiling: 6, words: { ask: WORDS.row5.ask } })];
    },
  },
  {
    // Source: the researchers' repeat marker "=" and exploration streaks
    // (2-island-derivations.md §3 D2.2, §6.1); REQ §4.4 "elicit first" when the state is
    // ambiguous: repeating may be checking consistency (worth affirming) or being stuck.
    row: 6,
    name: "third run in a row with exactly the same setup",
    source: "2-island-derivations.md §3 D2.2, §6; REQ §4.4",
    when(v) {
      const run = v.latest;
      if (!run || run.identicalInARow < 3) return [];
      const words = WORDS.row6;
      const q = questionAbout(v, words.question.text, run);
      if (q === null) {
        if (askedBefore(v, words.question.text) || anyQuestionSince(v, run)) return [];
        return [
          decision(6, "elicit", "thinking-box", null, run.endedSeq, {
            question: { ...words.question, questionId: `causal.same-again.${run.endedSeq}` },
            followUp: "same-again -> affirm; not-sure -> notice the Setup button; anything else or no answer -> holdBack",
          }),
        ];
      }
      if (q.answeredSeq === null) {
        return lapsed(v, q) ? [decision(6, "holdBack", "burned-region", null, q.askedSeq)] : [];
      }
      if (q.choice === "same-again") {
        return [decision(6, "affirm", "burned-region", 7, q.answeredSeq, { ceiling: 7, words: { tell: words.affirm }, continues: true })];
      }
      if (q.choice === "not-sure") {
        return [decision(6, "notice", "setup-button", 1, q.answeredSeq, { ceiling: 3, continues: true })];
      }
      return [decision(6, "holdBack", "burned-region", null, q.answeredSeq, { continues: true })];
    },
  },
  {
    // Source: upstream state S8 and nudge N11 "affirm and release" (1-upstream-hazbot-code.md
    // §6.1, §6.2), without its verdict; REQ §4.4 "aim at independence"; plan amendments 21
    // (the narrow test, no prediction required) and 23 (affirm names what was done, whatever help it had).
    row: 7,
    name: "fair test, graph seen after it, think box written or kept after it",
    source: "1-upstream-hazbot-code.md §6.1 S8, §6.2 N11; REQ §4.4; plan amendments 14, 19, 21, 23",
    when(v) {
      const run = v.latest;
      const claim = v.state.claim;
      if (!run || run.fairTest.fair !== true || !run.graphAfter.seen || claim === null) return [];
      if (claim.current.seq <= run.endedSeq) return [];
      // Affirmed once per fair run: a version saved after the affirmation must not bring it back.
      const affirmed = supportAfter(v.facts, "affirm", "thinking-box", run.endedSeq);
      const trigger = Math.max(run.endedSeq, run.graphAfter.firstSeq ?? 0, claim.current.seq);
      if (affirmed === null) {
        return [
          decision(7, "affirm", "thinking-box", 7, trigger, {
            ceiling: 7,
            words: { tell: WORDS.row7.affirm },
            followUp: "holdBack for the rest of the page",
          }),
        ];
      }
      return [decision(7, "holdBack", "thinking-box", null, affirmed.supportSeq, { continues: true })];
    },
  },
  {
    // Source: plan amendments 30 and 44 (the same setup gave 27k/44k acres and 1.6k/2.3k acres
    // in two measured runs, docs/completion/E1.md); REQ §4.4 `seekEvidence` ("ask for a second,
    // independent line"); 10-ault-frodeman.md (converging evidence). A question by nature, so
    // it enters at rung 6 (REQ §5). Once per page.
    row: 8,
    name: "fair test in which no zone burned 6,000 acres",
    source: "plan amendments 30, 44; REQ §4.4, §5; docs/completion/E1.md",
    when(v) {
      const run = v.latest;
      if (!run || run.fairTest.fair !== true || bigEnough(run)) return [];
      if (v.facts.supports.some((s) => s.intent === "seekEvidence")) return [];
      return [decision(8, "seekEvidence", "burned-region", 6, run.endedSeq, { ceiling: 6, words: { ask: WORDS.row8.ask } })];
    },
  },
];

// The page-level hold-back row 7 records.
export const pageHeld = (facts: Facts): boolean =>
  facts.supports.some((s) => s.intent === "holdBack" && s.target === "thinking-box");

// Every decision the rows produce now, in row order, whether or not acted on.
export function candidates(facts: Facts, state: LearnerState, ctx: PolicyContext): Decision[] {
  if (state.inquiry !== "causal" || pageHeld(facts)) return [];
  const v: View = {
    facts,
    state,
    signals: ctx.signals,
    now: ctx.now,
    timeoutMs: ctx.elicitTimeoutMs ?? ENGINE_TIMING.elicitTimeoutMs,
    latest: facts.inProgress === null ? (facts.runs.at(-1) ?? null) : null,
  };
  return ROWS.flatMap((r) => r.when(v));
}

// The decisions to act on, first first: `candidates` minus those already fired.
export function decide(facts: Facts, state: LearnerState, ctx: PolicyContext): Decision[] {
  const fired = ctx.fired;
  const all = candidates(facts, state, ctx);
  return fired ? all.filter((d) => !fired.has(d.key)) : all;
}

// After a reload: which of `decisions` the record shows were already acted on.
// Acting on a decision always leaves an entry AFTER its trigger: a `support`
// (the ladder started, or the engine recorded a hold-back) or an
// `intent-refused`, with the decision's intent and target. An `elicit` leaves
// its `elicitation` entry, which the rows read directly (they stop producing
// the question), so it needs no key here.
export function firedFromRecord(entries: readonly EvidenceEntry[], rung: string | null, decisions: readonly Decision[]): string[] {
  const acted = entries.filter(
    (e): e is Extract<EvidenceEntry, { kind: "support" | "intent-refused" }> =>
      (e.kind === "support" || e.kind === "intent-refused") && (rung === null || e.rung === rung),
  );
  // Plan amendment 50: a support that carries a decision key answers for that
  // key and no other. Only entries without one (supports written before the
  // amendment, and refusals) are matched by intent and target after the trigger.
  const keyOf = (e: (typeof acted)[number]): string | undefined => (e.kind === "support" ? e.decisionKey : undefined);
  return decisions
    .filter((d) =>
      acted.some((e) => {
        const key = keyOf(e);
        return key !== undefined ? key === d.key : e.seq > d.triggerSeq && e.intent === d.intent && e.target === d.target;
      }),
    )
    .map((d) => d.key);
}

// When an unanswered question on this page will lapse, if it has not yet.
export function nextLapseAt(signals: PolicySignals, now: number, timeoutMs: number = ENGINE_TIMING.elicitTimeoutMs): number | null {
  const times = signals.questions.filter((q) => q.answeredSeq === null && q.askedAt + timeoutMs > now).map((q) => q.askedAt + timeoutMs);
  return times.length === 0 ? null : Math.min(...times);
}

export { SOMETHING_ELSE };
