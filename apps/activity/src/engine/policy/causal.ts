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
  type IdeaNodeRow,
  type IntentName,
  type LadderRung,
  type ClaimState,
  type LearnerState,
  type RunFacts,
  type StatementRow,
  type SupportFact,
  WILDFIRE_IDEA_NODES,
  WILDFIRE_STATEMENTS,
  ACROSS_RUN_TARGETS,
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

// Plan 020, unit AP2 (WF2's follow-up F1; docs/completion/020-AP2.md): the words rows 2, 3 and 4 speak on a page whose
// target is compared between RUNS (acrossRuns: the wind page, a2p4), where WORDS' sentences speak of zones. They are
// the wildfire table's W-EN-W rows (contracts WILDFIRE_ENGINE_DRAFT_WORDS, approved by the owner's round 2), given by
// the page (features/engine-words.ts) only where their status allows them. A sentence left out keeps that row exactly
// as WF1 left it on such a page: row 2 and row 3 silent, row 4 wordless at rung 5.
//  - row2Tell (W-EN-W-row2-tell-a2p4, D1): row 2's tell; given it, row 2 speaks there, but only on a run whose target did
//    not change from the run before (fairTest.targetVaried === false), the only run its words describe.
//  - row3Ask (W-EN-W-row3-ask-runs, D2): row 3's ask; row 3 then stops at rung 6 there (its rung-7 tell speaks of zones).
//  - row4Ask (W-EN-W-row4-ask-runs, D3): row 4's rung-6 ask; the episode then climbs to rung 6 there.
//  - row2Ask (W-EN-W-row2-ask-a2p4; plan 020 unit SM1, the owner's round 3, WF-a2p4; a DRAFT for the owner): row 2's
//    rung-6 ask after "find-out", in place of WORDS.row2.nameGapAsk (which speaks of zones). Only where row 2 speaks
//    (row2Tell given, the wind unchanged); without it row 2 asks the approved zone sentence, as AP2 left it.
//  - row5Ask (W-EN-W-row5-ask-a2p4; plan 020 unit WF5; approved by the owner 2026-12-11, "A is good, yes.", recorded by
//    plan 020 unit WF6): row 5's ask in place of WORDS.row5.ask (which speaks of "each zone"). Without it row 5 asks the
//    approved zone sentence, as before.
export interface AcrossRunWords {
  readonly row2Tell?: string;
  readonly row2Ask?: string;
  readonly row3Ask?: string;
  readonly row4Ask?: string;
  readonly row5Ask?: string;
}

export interface PolicyContext {
  // Milliseconds, the record's clock.
  readonly now: number;
  // Keys already acted on.
  readonly fired?: ReadonlySet<string>;
  readonly signals: PolicySignals;
  // Default ENGINE_TIMING.elicitTimeoutMs.
  readonly elicitTimeoutMs?: number;
  // Plan 020, unit AP2: absent (every caller before AP2), the rows are exactly as before.
  readonly acrossRunWords?: AcrossRunWords;
  // Plan 031, unit W4 (the owner: "Let's put predictions behind a switch and off by default."): false turns row 1 off,
  // as if it had already been spent (features/predict-switch.ts; the live engine is given predictOn(search)). Absent
  // (every caller before W4: the tests, the offline replay and its pins) or true: row 1 exactly as before.
  readonly predict?: boolean;
}

interface View {
  readonly facts: Facts;
  readonly state: LearnerState;
  readonly signals: PolicySignals;
  readonly now: number;
  readonly timeoutMs: number;
  // The latest completed run, or null; null also while a run is in progress.
  readonly latest: RunFacts | null;
  // Plan 020, unit AP2: PolicyContext.acrossRunWords, or {}.
  readonly acrossRunWords: AcrossRunWords;
  // Plan 031, unit W4: PolicyContext.predict !== false.
  readonly predict: boolean;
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

// Plan 020, unit WF1 (docs/completion/020-WF1.md): the page's target is compared between RUNS (wind, a2p4), not
// between the zones of one run. Rows 2 and 3 are silent there and row 4 stays wordless: their approved words speak of
// "each zone" / "your two zones" (WORDS.row2.nameGapTell has no a2p4 entry). Drafts for those words are in the note.
const acrossRuns = (v: View): boolean => v.facts.targetVariable !== null && ACROSS_RUN_TARGETS.includes(v.facts.targetVariable);
// Plan 020, unit AP2 (WF2's F1): on such a page, row 2 speaks only with its across-run tell and only on a run whose
// target did not change from the run before (D1's words: "Both runs had the same wind…").
const row2AcrossRuns = (v: View, run: RunFacts): boolean => v.acrossRunWords.row2Tell !== undefined && run.fairTest.targetVaried === false;

// Plan 020, WF1, finding 2: on a page whose target is not a zone variable (the terrain page, a2p5: spark position),
// the zones are SUPPOSED to stay at the page's starting state; "at the starting state" is the page's intended set-up,
// not "ran the defaults". So row 2 does not fire on the page's FIRST completed run when that run has one spark in each
// zone (the shape of the page's instruction: "In Zone 1, place a spark...; In Zone 2, place a spark..."). It still
// fires on a later run at the starting state that is not a fair test (the student has seen a run and the sparks are
// still not one at the top and one at the bottom), and on a first run without one spark per zone.
const intendedFirstRun = (v: View, run: RunFacts): boolean =>
  v.facts.targetVariable === "spark-position" && run.run === 1 && run.setup.oneSparkPerZone;

// Plan 020, unit WF5 (docs/completion/020-WF5.md; the review sheet docs/pedagogy/review/wildfire-engine-claim-cards-
// 2026-12-11.md, WE-1, WE-2 B, WE-5 B, WE-6 B, approved 2026-12-11): when the state carries `cards` (deriveState with
// `claimReading: "cards"` on a page with claim cards), rows 1, 5 and 7 read the page's cards card by card
// (engine/state/cards.ts). Without `cards` every row reads exactly as before. The rows' words are unchanged.
// Row 1: the page's own idea (the claim over the page's own cards; WE-6), else the think box as before.
const ideaWritten = (v: View): { version: number; seq: number } | null =>
  v.state.cards !== undefined ? (v.state.claim?.current ?? null) : v.facts.thinking.think;
// Row 5: looked at again after the run (a return, or "Still investigating"); row 7: returned to (not "Still
// investigating"). With `cards`, as the state read them for the run (CardReadingState.byRun).
const cardsFor = (v: View, run: RunFacts) => v.state.cards?.byRun.find((r) => r.run === run.run) ?? null;
const lookedAgain = (v: View, run: RunFacts, claim: ClaimState): boolean =>
  v.state.cards !== undefined ? (cardsFor(v, run)?.lookedAgain ?? null) !== null : !claim.sinceCurrent.runsCompleted.includes(run.run);
const returnedSeq = (v: View, run: RunFacts, claim: ClaimState): number | null =>
  v.state.cards !== undefined ? (cardsFor(v, run)?.returned ?? null) : claim.current.seq > run.endedSeq ? claim.current.seq : null;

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
      // Plan 031, unit W4: off unless predictions are on (predict=1); then exactly as before.
      if (!v.predict) return [];
      const spark = v.signals.sparkPlacedSeq;
      if (spark === null || v.facts.inProgress !== null || ideaWritten(v) !== null) return [];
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
      // Plan 020, WF1: not on a page compared across runs (no words), nor on the terrain page's intended first run.
      // Plan 020, AP2: on a page compared across runs, with its across-run tell, on a run that kept the target unchanged.
      if ((acrossRuns(v) && !row2AcrossRuns(v, run)) || intendedFirstRun(v, run)) return [];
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
            words: { ask: (acrossRuns(v) ? v.acrossRunWords.row2Ask : undefined) ?? words.nameGapAsk, tell: acrossRuns(v) ? v.acrossRunWords.row2Tell! : nameGapTell(v.facts.rung) },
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
      // Plan 020, WF1: its words are about two zones; a page compared across runs has none for it.
      // Plan 020, AP2: unless the page gives its across-run ask (D2); then the row stops at rung 6 there.
      const across = acrossRuns(v);
      if (across && v.acrossRunWords.row3Ask === undefined) return [];
      const compared = supportAfter(v.facts, "compare", "setup-button", run.endedSeq);
      if (compared === null) {
        // Plan amendment 53: at most twice on the page; after that the row is silent.
        if (v.facts.supports.filter((s) => s.intent === "compare").length >= ROW_3_MAX_FIRINGS) return [];
        return [
          decision(3, "compare", "setup-button", 6, run.endedSeq, {
            ceiling: 6,
            words: { ask: across ? v.acrossRunWords.row3Ask! : WORDS.row3.compareAsk },
            followUp: across ? "none: stops at rung 6 on a page compared across runs (its rung-7 tell speaks of zones)" : "reason (rung 7) if the question times out",
          }),
        ];
      }
      if (across) return [];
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
      // Plan 020, WF1: on a page compared across runs the episode stops at rung 5 (light the line): its rung-6
      // words ask about "the two zones". Plan 020, AP2: unless the page gives its across-run ask (D3).
      const ask = acrossRuns(v) ? v.acrossRunWords.row4Ask : WORDS.row4.ask;
      const wordless = ask === undefined;
      return [
        decision(4, "notice", "graph-tab", 1, run.endedSeq, {
          ceiling: wordless ? 5 : 6,
          series: seriesOf(run),
          ...(wordless ? {} : { words: { ask } }),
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
      if (lookedAgain(v, run, claim)) return [];
      // Plan 020, unit WF7 (docs/completion/020-WF7.md; the starter words sheet's D-7/D-8, "build it"): with the cards
      // reading, when every card that stood before the run is a starter-made card about a variable the run did not
      // change (CardReadingState.byRun[].notAbout, engine/state/cards.ts), the run does not bear on the student's idea:
      // quiet. A free-text card standing keeps the row as WF5 left it.
      if (cardsFor(v, run)?.notAbout !== undefined) return [];
      // With a frame, a run since the save must bear on it; free text cannot be read, so any fair run counts.
      if (claim.current.frame !== null && claim.latestRelevantRun?.endedAfterSave !== true) return [];
      // Plan 020, WF5: on a page compared across runs, its run-worded ask when the page gives it (only once approved).
      const ask = (acrossRuns(v) ? v.acrossRunWords.row5Ask : undefined) ?? WORDS.row5.ask;
      return [decision(5, "notice", "thinking-box", 1, run.endedSeq, { ceiling: 6, words: { ask } })];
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
      const back = returnedSeq(v, run, claim);
      if (back === null) return [];
      // Affirmed once per fair run: a version saved after the affirmation must not bring it back.
      const affirmed = supportAfter(v.facts, "affirm", "thinking-box", run.endedSeq);
      const trigger = Math.max(run.endedSeq, run.graphAfter.firstSeq ?? 0, back);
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

const viewOf = (facts: Facts, state: LearnerState, ctx: PolicyContext): View => ({
  facts,
  state,
  signals: ctx.signals,
  now: ctx.now,
  timeoutMs: ctx.elicitTimeoutMs ?? ENGINE_TIMING.elicitTimeoutMs,
  latest: facts.inProgress === null ? (facts.runs.at(-1) ?? null) : null,
  acrossRunWords: ctx.acrossRunWords ?? {},
  predict: ctx.predict !== false,
});

// Every decision the rows produce now, in row order, whether or not acted on.
export function candidates(facts: Facts, state: LearnerState, ctx: PolicyContext): Decision[] {
  if (state.inquiry !== "causal" || pageHeld(facts)) return [];
  const v = viewOf(facts, state, ctx);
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

// ---- Explanation (the inspector, docs/completion/inspector.md) -------------------------
//
//   explain(facts, state, ctx) -> PolicyExplanation      pure; decide() is untouched
//
// For every row: `fired` when the row has a decision in decide()'s output now
// (the engine acts on the first such decision of the whole table); `would-fire`
// when the row's condition holds but its decision is held back (its key is in
// ctx.fired, or the page is held by row 7); `not-applicable` otherwise, with
// the first condition that fails. The status comes from the row's own `when`;
// only the plain-English reason comes from WHY_NOT below, which mirrors each
// `when` clause by clause (a test checks the two agree on every fixture).

export type RowStatus = "fired" | "would-fire" | "not-applicable";

export interface RowExplanation {
  readonly row: RowNumber;
  readonly name: string;
  readonly status: RowStatus;
  readonly reason: string;
  // The row's decisions in decide()'s output (for `fired`), else empty.
  readonly decisions: readonly Decision[];
  // The row's decisions whose keys are already in ctx.fired.
  readonly alreadyFired: readonly string[];
}

export interface PolicyExplanation {
  // Why no row can act on this page at all; null when the table is read.
  readonly gate: string | null;
  readonly latestRun: number | null;
  readonly runInProgress: boolean;
  readonly rows: readonly RowExplanation[];
}

const acres = (n: number): string => Math.round(n).toLocaleString("en-US");
const ago = (v: View, q: QuestionSignal): string => `${Math.round((v.now - q.askedAt) / 1000)} s`;

// Why the row produces nothing now; null when it produces something.
const LATEST = (v: View): string | null =>
  v.latest ? null : v.facts.inProgress !== null ? "a run is in progress (rows 2–8 read only the latest completed run)" : "no run has completed on this page yet";
const NOT_FAIR = (run: RunFacts): string | null =>
  run.fairTest.fair === true ? null : `run ${run.run} is not a fair test${run.fairTest.undetermined ? ` (${run.fairTest.undetermined})` : ""}`;
const questionWhy = (v: View, text: string, run: RunFacts): string | null => {
  const q = questionAbout(v, text, run);
  if (q === null) {
    const before = v.signals.questions.find((x) => x.question === text);
    if (before) return `its question was already asked on this page (seq ${before.askedSeq}); it is asked once per page`;
    const since = v.signals.questions.find((x) => x.askedSeq > run.endedSeq);
    if (since) return `a question was already asked since run ${run.run} ended (seq ${since.askedSeq}); one question per run`;
    return null;
  }
  if (q.answeredSeq === null && !lapsed(v, q)) return `waiting for an answer to its question (asked seq ${q.askedSeq}, ${ago(v, q)} ago; lapses at ${Math.round(v.timeoutMs / 1000)} s)`;
  return null;
};

const WHY_NOT: { readonly [R in RowNumber]: (v: View) => string | null } = {
  1(v) {
    if (!v.predict) return "predictions are off: row 1 runs only with predict=1 (plan 031 W4)";
    if (v.signals.sparkPlacedSeq === null) return "no spark placed since the last run started, ended, restarted or reloaded";
    if (v.facts.inProgress !== null) return "a run is in progress";
    const think = ideaWritten(v);
    if (think !== null) return `${v.state.cards !== undefined ? "the page's own cards already have a version" : "the think box already has version"} ${think.version} (seq ${think.seq})`;
    if (v.facts.runs.length > 0) return `${v.facts.runs.length} run(s) already completed; row 1 is only before the first run (amendment 49)`;
    const p = v.facts.supports.find((s) => s.intent === "predict");
    if (p) return `already invited to predict on this page (support seq ${p.supportSeq}); never repeated`;
    return null;
  },
  2(v) {
    const run = v.latest;
    if (!run) return LATEST(v);
    if (run.atStartingState !== true) return run.atStartingState === null ? "the page has no starting state to compare with" : `run ${run.run} is not at the page's starting state`;
    if (run.fairTest.fair !== false) return run.fairTest.fair === null ? `whether run ${run.run} is fair is undetermined` : `run ${run.run} is a fair test`;
    if (acrossRuns(v) && v.acrossRunWords.row2Tell === undefined) return `the page's variable (${v.facts.targetVariable}) is compared between runs; row 2 has no words for it (plan 020 WF1)`;
    if (acrossRuns(v) && !row2AcrossRuns(v, run))
      return `the page's variable (${v.facts.targetVariable}) is compared between runs, and run ${run.run} ${run.fairTest.targetVaried === true ? "changed it" : "has no run before it to compare with"} from the run before; row 2's words fit only a run that kept it unchanged (plan 020 AP2)`;
    if (intendedFirstRun(v, run)) return `run ${run.run} is the page's intended first run (its zones as the page set them, one spark in each zone; plan 020 WF1)`;
    return questionWhy(v, WORDS.row2.question.text, run);
  },
  3(v) {
    const run = v.latest;
    if (!run) return LATEST(v);
    if (run.fairTest.targetVaried !== true) return `run ${run.run}'s zones do not differ on the page's variable (${run.fairTest.target ?? "none"})`;
    if (run.fairTest.alsoVaried.length === 0) return `run ${run.run} varied the page's variable and nothing else`;
    if (acrossRuns(v) && v.acrossRunWords.row3Ask === undefined) return `the page's variable (${v.facts.targetVariable}) is compared between runs; row 3's words are about two zones (plan 020 WF1)`;
    const compared = supportAfter(v.facts, "compare", "setup-button", run.endedSeq);
    if (compared === null) {
      const n = v.facts.supports.filter((s) => s.intent === "compare").length;
      return n >= ROW_3_MAX_FIRINGS ? `already asked to compare ${n} times on this page (at most ${ROW_3_MAX_FIRINGS}, amendment 53)` : null;
    }
    if (acrossRuns(v)) return `the compare question about run ${run.run} (support seq ${compared.supportSeq}) was asked; on a page compared between runs the row stops at rung 6 (plan 020 AP2)`;
    if (compared.outcome !== "timed-out" || compared.uptakeSeq === null)
      return `the compare question about run ${run.run} (support seq ${compared.supportSeq}) ${compared.outcome === null ? "is still open" : `ended ${compared.outcome}`}; the reason is told only after it times out`;
    return null;
  },
  4(v) {
    const run = v.latest;
    if (!run) return LATEST(v);
    const unfair = NOT_FAIR(run);
    if (unfair) return unfair;
    if (!bigEnough(run)) return `no zone burned ${acres(GRAPH_WORTH_SHOWING_ACRES)} acres in run ${run.run} (most: ${acres(Math.max(0, ...run.outcome.zones.map((z) => z.burnedAcres)))})`;
    const by = v.facts.view.graph.firstByStudentSeq;
    if (by !== null) return `the student opened the graph themselves (seq ${by})`;
    return null;
  },
  5(v) {
    const run = v.latest;
    if (!run) return LATEST(v);
    const unfair = NOT_FAIR(run);
    if (unfair) return unfair;
    const claim = v.state.claim;
    if (claim === null) return v.state.cards !== undefined ? "no claim yet (no card first written on this page)" : "no claim yet (the think box has not been saved on this page)";
    if (v.state.cards !== undefined && lookedAgain(v, run, claim)) return `a card that stood before run ${run.run} ended was looked at again after it (seq ${cardsFor(v, run)?.lookedAgain})`;
    if (lookedAgain(v, run, claim)) return `the claim (version ${claim.current.version}, seq ${claim.current.seq}) was saved or kept after run ${run.run} ended`;
    // Plan 020, WF7.
    const notAbout = cardsFor(v, run)?.notAbout;
    if (notAbout !== undefined) return `run ${run.run} changed none of the variables of the cards that stood before it, each made with the starter (${notAbout.map((c) => `${c.claim}: ${c.variable}`).join(", ")})`;
    if (claim.current.frame !== null && claim.latestRelevantRun?.endedAfterSave !== true) return "no run since the claim was saved varied the claim's own variable";
    return null;
  },
  6(v) {
    const run = v.latest;
    if (!run) return LATEST(v);
    if (run.identicalInARow < 3) return `run ${run.run} is ${run.identicalInARow} in a row with the same setup (needs 3)`;
    return questionWhy(v, WORDS.row6.question.text, run);
  },
  7(v) {
    const run = v.latest;
    if (!run) return LATEST(v);
    const unfair = NOT_FAIR(run);
    if (unfair) return unfair;
    if (!run.graphAfter.seen) return `the graph was not in view after run ${run.run}`;
    const claim = v.state.claim;
    if (claim === null) return v.state.cards !== undefined ? "no claim yet (no card first written on this page)" : "no claim yet (the think box has not been saved on this page)";
    if (returnedSeq(v, run, claim) === null) return v.state.cards !== undefined ? `no card that stood before run ${run.run} ended was edited, made a claim, or given run ${run.run} after it` : `the claim was not written or kept after run ${run.run} ended`;
    return null;
  },
  8(v) {
    const run = v.latest;
    if (!run) return LATEST(v);
    const unfair = NOT_FAIR(run);
    if (unfair) return unfair;
    if (bigEnough(run)) return `a zone burned at least ${acres(GRAPH_WORTH_SHOWING_ACRES)} acres in run ${run.run} (the graph has something to show)`;
    const s = v.facts.supports.find((x) => x.intent === "seekEvidence");
    if (s) return `already asked for more evidence on this page (support seq ${s.supportSeq})`;
    return null;
  },
};

// What a decision is, in words.
export function describeDecision(d: Decision): string {
  const rung = d.startRung === null ? (d.intent === "elicit" ? "a question card" : "nothing shown (recorded)") : `from ladder rung ${d.startRung}${d.ceiling !== undefined ? ` up to ${d.ceiling}` : ""}`;
  return `${d.intent} → ${d.target}, ${rung}; triggered by seq ${d.triggerSeq} (key ${d.key})${d.continues ? "; continues the open exchange" : ""}${d.followUp ? `; then: ${d.followUp}` : ""}`;
}

export function explain(facts: Facts, state: LearnerState, ctx: PolicyContext): PolicyExplanation {
  const v = viewOf(facts, state, ctx);
  const fired = ctx.fired ?? new Set<string>();
  const causal = state.inquiry === "causal";
  const held = causal ? facts.supports.find((s) => s.intent === "holdBack" && s.target === "thinking-box") : undefined;
  const gate = !causal
    ? `the page (${facts.rung ?? "none"}) is not a causal page; the policy reads only a2p3, a2p4 and a2p5`
    : held
      ? `row 7 recorded a page-level hold-back (support seq ${held.supportSeq}); the policy is silent for the rest of the page`
      : null;
  const rows = ROWS.map((r): RowExplanation => {
    const base = { row: r.row, name: r.name };
    if (!causal) return { ...base, status: "not-applicable", reason: gate!, decisions: [], alreadyFired: [] };
    const all = r.when(v);
    const done = all.filter((d) => fired.has(d.key)).map((d) => d.key);
    if (all.length === 0) return { ...base, status: "not-applicable", reason: WHY_NOT[r.row](v) ?? "its condition does not hold", decisions: [], alreadyFired: [] };
    if (held) return { ...base, status: "would-fire", reason: `would decide ${all.map(describeDecision).join("; ")}, but ${gate}`, decisions: [], alreadyFired: done };
    const fresh = all.filter((d) => !fired.has(d.key));
    if (fresh.length === 0) return { ...base, status: "would-fire", reason: `its condition holds, but ${done.join(", ")} was already acted on for this evidence`, decisions: [], alreadyFired: done };
    return { ...base, status: "fired", reason: fresh.map(describeDecision).join("; "), decisions: fresh, alreadyFired: done };
  });
  return { gate, latestRun: v.latest?.run ?? null, runInProgress: facts.inProgress !== null, rows };
}

// For tests: the reason text a row gives when it produces nothing (null when it produces something).
export const whyNot = (row: RowNumber, facts: Facts, state: LearnerState, ctx: PolicyContext): string | null => WHY_NOT[row](viewOf(facts, state, ctx));
export const rowProduces = (row: RowNumber, facts: Facts, state: LearnerState, ctx: PolicyContext): boolean =>
  ROWS[row - 1]!.when(viewOf(facts, state, ctx)).length > 0;

export { SOMETHING_ELSE };

// ---- Plan 007, unit T5: the statement row ----------------------------------------------
//
// The policy row that poses a statement (plan 007, unit T5, second part). It
// follows docs/pedagogy/FRAMEWORK.md part 7 ("Choosing what to pose next") and
// the plan's T5 rules; every reading made here is in docs/completion/T5.md.
//
//   decideStatement(facts, state, ctx) -> StatementDecision | null
//
// PURE, like the rows above: no DOM, no clock, no randomness; the same inputs give
// the same decision, and ties are broken by statement id. The engine
// (engine/index.ts) consults it only when a statement table is supplied, and
// only when the causal rows have nothing left to act on (it is the table's
// last, lowest-priority row). With no table nothing here runs.
//
// THE RULES. A statement is posed on this page only if:
//  - the page is a causal page the policy reads and is not held by row 7;
//  - no run is in progress on the page (part 7 rule 4: "never during a run");
//  - some run has been completed in the record, on any page (amendment 11);
//  - nothing has been posed on this page visit (part 7 rule 4: one per visit;
//    a visit begins at the page's latest `rung` entry);
//  - the statement's `pages` include this page and it has not been posed before
//    in the record (repeated statements irritate, part 7 rule 4);
//  - its test is possible here (part 7 rules 1 and 3): a MISCONCEPTION
//    statement's node has a `usable` wildfire `tested_by` (never `needs` or
//    `none_possible`); a KNOWLEDGE statement has no `tested_by` of its own (no
//    knowledge node has one), so it is posed only BESIDE A RIVAL: one of the
//    misconception statements on this page whose node `competes-with` its node
//    and is testable here has already been posed (owner decision E5: `compare`
//    for a knowledge statement set beside a rival). Their shared test is the
//    rival's (part 5, "Distinguish").
// Among those, in this order (part 7 rule 2, prefer distinguishing two ideas):
//  1. a knowledge statement completing a pair whose rival was posed;
//  2. a statement with a `competes-with` partner statement poseable on this page
//     (a knowledge–misconception pair);
//  3. a statement whose node has a `shown-by` item on this page (part 6: a
//     shown-by match "raises the matching statement to be posed");
//  4. the lowest statement id.
// Plan 007 amendment 18 (the owner's ruling S7): a statement on a PROCEDURE node
// (the generated node table's `procedure`, from the authored
// statement-kinds.json) is eligible only when the student has signalled a wish
// to test (`StatementSignals.wishToTestSeq`), and a shown-by item never raises
// it. With no signal it is not posed, even when nothing else is left.
// Intent: `rival` for a misconception statement, `compare` for a knowledge one.
// The decision starts the ladder at the ask rung (6) with ceiling 6 (owner
// decision E6: statements stop at `ask`).

export interface StatementPolicyTable {
  readonly statements: readonly StatementRow[];
  readonly nodes: readonly IdeaNodeRow[];
}

// The generated tables (plan 007, T1 and T5): what the live wildfire page supplies.
export const WILDFIRE_STATEMENT_POLICY: StatementPolicyTable = { statements: WILDFIRE_STATEMENTS, nodes: WILDFIRE_IDEA_NODES };

// The intents the statement row poses with (owner decision E5). Plan 009, M1:
// an external proposal on an idea target names one of these, the one the row
// would use for that statement.
export const STATEMENT_INTENTS = ["rival", "compare"] as const;
export type StatementIntent = (typeof STATEMENT_INTENTS)[number];

// A statement that may be posed on a page whatever the record says (its page
// and its test), with the partners it would be set beside.
export interface PoseableStatement {
  readonly statementId: string;
  readonly nodeId: string;
  readonly intent: StatementIntent;
  // Knowledge: the testable misconception statements on the page it competes
  // with (one must have been posed first). Misconception: the knowledge
  // statements on the page it competes with.
  readonly partners: readonly string[];
}

// Part 7 rules 1 and 3, for one page: the statements whose test is possible here.
export function poseableOn(table: StatementPolicyTable, page: string): PoseableStatement[] {
  const node = new Map(table.nodes.map((n) => [n.nodeId, n]));
  const here = table.statements.filter((s) => s.pages.includes(page));
  const competes = (a: string, b: string): boolean => node.get(a)?.competesWith.includes(b) === true || node.get(b)?.competesWith.includes(a) === true;
  const testable = here.filter((s) => s.nodeKind === "misconception" && node.get(s.nodeId)?.test === "usable");
  const out: PoseableStatement[] = [];
  for (const s of here) {
    if (s.nodeKind === "misconception") {
      if (node.get(s.nodeId)?.test !== "usable") continue;
      const partners = here.filter((k) => k.nodeKind === "knowledge" && competes(k.nodeId, s.nodeId)).map((k) => k.id);
      out.push({ statementId: s.id, nodeId: s.nodeId, intent: "rival", partners });
    } else {
      const rivals = testable.filter((m) => competes(s.nodeId, m.nodeId)).map((m) => m.id);
      if (rivals.length > 0) out.push({ statementId: s.id, nodeId: s.nodeId, intent: "compare", partners: rivals });
    }
  }
  return out.sort((a, b) => (a.statementId < b.statementId ? -1 : a.statementId > b.statementId ? 1 : 0));
}

export interface StatementDecision {
  readonly row: "statement";
  readonly intent: StatementIntent;
  // The statement, which is also the idea target's id (amendment 15).
  readonly statementId: string;
  readonly nodeId: string;
  readonly startRung: 6;
  readonly ceiling: 6;
  // For `compare`: the rival statement posed earlier that it is set beside; else null.
  readonly beside: string | null;
  // Why it was preferred, for readers (the ordering above).
  readonly paired: boolean;
  readonly raised: boolean;
  // The visit's `rung` entry (0 when the record has none); key `statement:<triggerSeq>`.
  readonly triggerSeq: number;
  readonly key: string;
}

export interface StatementContext {
  readonly table: StatementPolicyTable;
  readonly signals: StatementSignals;
  // Keys already acted on (the engine's).
  readonly fired?: ReadonlySet<string>;
}

// Plan 020, unit WF2 (the orchestrator's best guess under the owner's "use your best guesses to proceed"; WF1's
// observation: on a2p4 ST-W-010, "Wind helps a fire sometimes and not other times…", reads closer to the wind page than
// ST-W-008, "…on a mountain… not because of the slope"): a page may list statements to be preferred, in this order,
// among those the ranking (FRAMEWORK.md part 7: beside a posed rival, paired, raised) leaves tied. It is consulted
// after those three and before the id, so it never overrides them. Page-level only: no id is renumbered and no other
// page's order changes.
export const STATEMENT_PAGE_ORDER: Readonly<Record<string, readonly string[]>> = {
  a2p4: ["ST-W-010", "ST-W-008"],
};

export const STATEMENT_ROW = {
  name: "pose one approved statement whose test is possible here, after a completed run, once per page visit",
  source: "docs/pedagogy/FRAMEWORK.md part 7; plan 007 T5, owner decisions E5 and E6, amendments 11, 13 and 15",
} as const;

// The page-level rules of the row (the first five above), or null when they
// allow a posing now. One copy, read by `statementWhyNot`, `decideStatement`
// and `decideStatementFor` (plan 009, M1: a proposal is bound exactly as the row).
function statementGate(facts: Facts, state: LearnerState, ctx: StatementContext): string | null {
  if (state.inquiry !== "causal") return `the page (${facts.rung ?? "none"}) is not a causal page`;
  if (pageHeld(facts)) return "row 7 recorded a page-level hold-back";
  if (facts.inProgress !== null) return "a run is in progress";
  if (ctx.signals.firstCompletedRunSeq === null) return "no run has been completed yet (amendment 11)";
  // Plan 020, unit WF2 (the orchestrator's best guess under the owner's "use your best guesses to proceed"; WF1 finding
  // 3): nothing is posed at a page's entry; the row waits for a run completed on this page during this visit, as
  // flood's cards come after a run on the page in view.
  if (ctx.signals.completedThisVisitSeq === null) return "no run has been completed on this page during this visit (plan 020 WF2)";
  if (ctx.signals.posedThisVisitSeq !== null) return `a statement was already posed on this page visit (seq ${ctx.signals.posedThisVisitSeq})`;
  if (ctx.fired?.has(keyOf(ctx.signals))) return "already acted on for this page visit";
  return null;
}

// Why nothing is posed now, or null when something would be (for tests and readers).
export function statementWhyNot(facts: Facts, state: LearnerState, ctx: StatementContext): string | null {
  const gate = statementGate(facts, state, ctx);
  if (gate !== null) return gate;
  return choose(facts, state, ctx) === null ? "no statement on this page is poseable now" : null;
}

const keyOf = (signals: StatementSignals): string => `statement:${signals.visitSeq ?? 0}`;

function choose(facts: Facts, state: LearnerState, ctx: StatementContext): StatementDecision | null {
  return rankStatements(facts, state, ctx).ranked[0] ?? null;
}

// Every statement the row may pose on this page now, best first, and why each
// other poseable statement of the page is left out.
function rankStatements(
  facts: Facts,
  state: LearnerState,
  ctx: StatementContext,
): { readonly ranked: readonly StatementDecision[]; readonly excluded: ReadonlyMap<string, string> } {
  const excluded = new Map<string, string>();
  const page = facts.rung;
  if (page === null) return { ranked: [], excluded };
  const posed = new Set(ctx.signals.posed);
  const all = poseableOn(ctx.table, page);
  // Amendment 18: a procedure statement only after a signalled wish to test.
  const procedure = new Set(ctx.table.nodes.filter((n) => n.procedure).map((n) => n.nodeId));
  const wish = ctx.signals.wishToTestSeq !== null;
  const open = all.filter((p) => {
    if (posed.has(p.statementId)) excluded.set(p.statementId, "it has been posed before in this record");
    else if (!wish && procedure.has(p.nodeId)) excluded.set(p.statementId, "a statement about procedure waits for a signalled wish to test (amendment 18)");
    else return true;
    return false;
  });
  const ideas = state.ideas ?? {};
  // Amendment 18: a shown-by item never raises a procedure statement.
  const raisedNode = (nodeId: string): boolean => {
    if (procedure.has(nodeId)) return false;
    const s = ideas[nodeId];
    return s !== undefined && s.status === "observed" && s.items.some((i) => i.kind === "shown-by" && i.page === page);
  };
  type Ranked = { readonly p: PoseableStatement; readonly beside: string | null; readonly paired: boolean; readonly raised: boolean };
  const ranked: Ranked[] = [];
  for (const p of open) {
    if (p.intent === "compare") {
      // Set beside a rival already posed; the lowest such rival id is named.
      const beside = p.partners.filter((r) => posed.has(r)).sort()[0] ?? null;
      if (beside === null) {
        excluded.set(p.statementId, "a knowledge statement is posed only beside a rival already posed");
        continue;
      }
      ranked.push({ p, beside, paired: true, raised: raisedNode(p.nodeId) });
    } else {
      ranked.push({ p, beside: null, paired: p.partners.length > 0, raised: raisedNode(p.nodeId) });
    }
  }
  // Plan 020, unit WF2: the page's own order (STATEMENT_PAGE_ORDER) breaks a tie before the id does; a page not listed,
  // or a statement not in its list, keeps the id order exactly as before.
  const order = STATEMENT_PAGE_ORDER[page] ?? [];
  const pageRank = (id: string): number => {
    const i = order.indexOf(id);
    return i < 0 ? order.length : i;
  };
  const rank = (r: Ranked): [number, number, number, number] => [r.beside !== null ? 0 : 1, r.paired ? 0 : 1, r.raised ? 0 : 1, pageRank(r.p.statementId)];
  ranked.sort((a, b) => {
    const x = rank(a);
    const y = rank(b);
    for (let i = 0; i < 4; i++) if (x[i] !== y[i]) return x[i]! - y[i]!;
    return a.p.statementId < b.p.statementId ? -1 : a.p.statementId > b.p.statementId ? 1 : 0;
  });
  const triggerSeq = ctx.signals.visitSeq ?? 0;
  return {
    excluded,
    ranked: ranked.map((best) => ({
      row: "statement",
      intent: best.p.intent,
      statementId: best.p.statementId,
      nodeId: best.p.nodeId,
      startRung: 6,
      ceiling: 6,
      beside: best.beside,
      paired: best.paired,
      raised: best.raised,
      triggerSeq,
      key: keyOf(ctx.signals),
    })),
  };
}

// Plan 020, unit WF1, finding 3: why the row posed this statement now, in words, for the engine's trace. The posing at
// a page's ENTRY (before any run on the page) is the row's rule, not a fault: amendment 11 waits for the record's first
// completed run on ANY page, and a visit begins at the page's `rung` entry, whose seq is the key's number.
// `firstRunPage` is the page of the entry `signals.firstCompletedRunSeq` (the caller reads it from the record).
export function describeStatementDecision(d: StatementDecision, signals: StatementSignals, firstRunPage: string | null, page: string | null = null): string {
  const order = page !== null ? (STATEMENT_PAGE_ORDER[page] ?? []) : [];
  const first = signals.firstCompletedRunSeq;
  const why = [
    `${d.intent} ${d.statementId} (node ${d.nodeId})${d.beside !== null ? ` beside ${d.beside}` : ""}`,
    `the record's first completed run ended at seq ${first ?? "none"}${firstRunPage !== null ? ` on ${firstRunPage}` : ""} (amendment 11: a run on any page)`,
    `one posing per page visit: this visit began at the page's rung entry, seq ${d.triggerSeq} (key ${d.key})`,
    `ranked first: ${d.beside !== null ? "completes a pair whose rival was posed" : d.paired ? "has a competing partner on the page" : "unpaired"}${d.raised ? ", raised by a shown-by item here" : ""}, ${order.length > 0 ? `, then the page's order (${order.join(", ")})` : ""}, then lowest id`,
  ];
  // Plan 020, unit WF2: the run on this page that let the row pose (nothing is posed at a page's entry).
  if (signals.completedThisVisitSeq !== null) why.splice(2, 0, `a run was completed on this page during this visit (seq ${signals.completedThisVisitSeq}; plan 020 WF2)`);
  if (signals.posed.length > 0) why.push(`posed before in the record (not again): ${signals.posed.join(", ")}`);
  return why.join("; ");
}

export function decideStatement(facts: Facts, state: LearnerState, ctx: StatementContext): StatementDecision | null {
  if (statementGate(facts, state, ctx) !== null) return null;
  return choose(facts, state, ctx);
}

// Plan 009, unit M1: the row's decision for ONE statement someone else chose
// (an external proposal names the id). The same rules as `decideStatement`:
// the page-level gate, then the statement must be one the row could pose on
// this page now (its page, its test, not posed before, beside a rival for a
// knowledge statement, amendment 18 for procedure). The ranking is not
// applied: the chooser picks among the poseable. `why` says what failed.
export function decideStatementFor(
  facts: Facts,
  state: LearnerState,
  ctx: StatementContext,
  statementId: string,
): { readonly ok: true; readonly decision: StatementDecision } | { readonly ok: false; readonly why: string } {
  const gate = statementGate(facts, state, ctx);
  if (gate !== null) return { ok: false, why: gate };
  const { ranked, excluded } = rankStatements(facts, state, ctx);
  const decision = ranked.find((d) => d.statementId === statementId);
  if (decision) return { ok: true, decision };
  const left = excluded.get(statementId);
  if (left !== undefined) return { ok: false, why: `${statementId}: ${left}` };
  const row = ctx.table.statements.find((s) => s.id === statementId);
  if (!row) return { ok: false, why: `${statementId} is not in the statement table` };
  if (!row.pages.includes(facts.rung ?? "")) return { ok: false, why: `${statementId} is not a statement of this page (${facts.rung ?? "none"})` };
  return { ok: false, why: `${statementId}: its test is not possible on this page` };
}

// What the row needs from the record beyond the page's facts and state: the
// statement entries and completed runs are read over the WHOLE record.
export interface StatementSignals {
  // The seq of the SimulationEnded that completed the record's first run (any page), or null.
  readonly firstCompletedRunSeq: number | null;
  // The page's latest `rung` entry (the start of this visit), or null when the record has none.
  readonly visitSeq: number | null;
  // Plan 020, unit WF2: the seq of the first run completed on this page since the visit began, or null.
  readonly completedThisVisitSeq: number | null;
  // The seq of a statement posed on this page since the visit began, or null.
  readonly posedThisVisitSeq: number | null;
  // Every statement id posed in the record, in order, once each.
  readonly posed: readonly string[];
  // Plan 007 amendment 18: the latest entry showing the student wishes to test
  // (a standing Wonder answer to a statement posed on this page, or a framed
  // thinking-box prediction saved on this visit), or null. Procedure
  // statements need it.
  readonly wishToTestSeq: number | null;
}

// ---- Plan 018, unit FT2 (docs/completion/018-FT2.md): the wildfire triad rule, behind `triads=1` with `family=`.
// The owner's answers of 2026-12-06 (plan 018, amendment "owner's triad answers T1-T10"; answers 2 and 7): the family
// presents statements only as triads (disputes); precedence is "a triad, else the interface's card", and a triad is
// never posed with fewer signs than it has. Wildfire has no situations table, so its rule rides on the statement row:
// when the row (never a proposal) has decided a statement, `decideTriad` names the triad to show instead of the card,
// or null for the card. A triad qualifies when
//   - it is not retired and its TARGET is the decided statement (the row's page rules already hold for the target:
//     its page, its test, the row's gate; the owner's answer 1 of 2026-12-06: a triad may come up wherever its
//     target can be posed);
//   - it fits the page now (`fits`: the page's triad poser's lasting checks: every sign in the table, the family has
//     as many siblings as it has signs; features/statement-family.ts `TriadPoser.fits`);
//   - it has not been shown to this student (`shown`: the record's showSigns, features/statement-family.ts
//     `triadsShown`; once per student).
// The first in the table's order wins. Pure; the page supplies `fits` and `shown`.
export interface TriadRuleRow {
  readonly id: string;
  readonly target: string;
  readonly retired: boolean;
}
export const TRIAD_ROW = {
  name: "show the decided statement's triad (a family dispute) in place of the card, once per student",
  source: "plan 018 FT2; the owner's answers 1, 2 and 7 of 2026-12-06 (triad, else the interface's card)",
} as const;
export function decideTriad(
  s: Pick<StatementDecision, "statementId">,
  triads: readonly TriadRuleRow[],
  ctx: { readonly fits: (triad: string) => boolean; readonly shown: ReadonlySet<string> },
): string | null {
  for (const t of triads) {
    if (t.retired || t.target !== s.statementId) continue;
    if (ctx.shown.has(t.id) || !ctx.fits(t.id)) continue;
    return t.id;
  }
  return null;
}
