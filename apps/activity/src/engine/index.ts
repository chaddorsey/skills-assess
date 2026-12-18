// The pedagogical engine, assembled (plan Unit E7, KE1, KE2): the record, the
// facts and learner state folded from it, the causal policy, and the support
// ladder — with the loop that re-reads the record and acts on at most one
// decision at a time. The model is written out in docs/completion/E7.md.
//
//   const engine = createEngine({ record, dispatch, now, schedule, ui, places });
//   createRecord({ assist: engine.assist })      // late-bound; see features/engine.ts
//
// Everything the engine does toward the student goes through `dispatch` (the
// single gate) or `ui` (the page's own card, plan amendment 46). No DOM, no
// clock, no timer of its own: time is `now()` and `schedule()`. It imports
// nothing from realisers/, features/ or actions/ (asserted by the import-graph
// test), so it runs unchanged under a fake clock and a fake dispatcher.
//
// THE LOOP. A relevant record entry (a run ended or started, a spark placed,
// the thinking box saved or kept, a question answered, an uptake, the graph
// shown, a new page) schedules one evaluation after ENGINE_TIMING.debounceMs.
// An evaluation folds facts, state and the policy's signals from the record,
// asks the policy for its decisions, and then:
//   - does nothing while an episode is open on the ladder or a question card
//     is open (it is evaluated again when that ends);
//   - `holdBack`: appends a rung-0 `support` entry with intent `holdBack`
//     (deliberately doing nothing, recorded) and goes on to the next decision;
//   - `elicit`: appends the asking `elicitation` entry and shows the card;
//   - anything else: starts a ladder episode (fade on, plan amendment 36). A
//     refused start is recorded as `intent-refused` (amendment 33) and the
//     next decision is considered.
// Before a start it waits out the quiet interval (re-evaluating when it is
// over) instead of collecting a `quiet-interval` refusal: a decision that is
// still right 20 seconds later should be acted on then, and one that is not
// should be dropped, which re-reading the record does.
// After an episode that moved Hazbot has ended, and nothing else started at
// once, Hazbot is sent home (amendment 40).
import {
  ENGINE_BUDGET,
  ENGINE_TIMING,
  type ActionRequest,
  type AssistanceStamp,
  type ElicitationResponse,
  type EvidenceDraft,
  type EvidenceEntry,
  type Facts,
  type Intent,
  type LadderRung,
  type LearnerState,
  type Source,
  type Target,
} from "@hazbot/contracts";
import { deriveFacts } from "./facts/index";
import {
  createLadder,
  IDEA_RUNG,
  isIdeaTarget,
  type Cancel,
  type Ladder,
  type LadderDispatchHandle,
  type LadderOptions,
  type LadderState,
  type LadderSubject,
  type LadderWords,
  type StartResult,
} from "./ladder/index";
import {
  candidates,
  decide,
  decideStatement,
  decideStatementFor,
  decideTriad,
  describeDecision,
  describeStatementDecision,
  type TriadRuleRow,
  firedFromRecord,
  nextLapseAt,
  policySignals,
  SOMETHING_ELSE,
  type Decision,
  type StatementDecision,
  type StatementIntent,
  type StatementPolicyTable,
  type AcrossRunWords,
} from "./policy/causal";
import { statementSignals } from "./facts/statements";
import type { QuestionOption } from "./policy/words";
import { deriveState } from "./state/index";
import { inquiryOf } from "./state/pages";

// The page's card, in the thinking region (features/engine.ts builds it).
export interface EngineUi {
  showQuestion(q: { readonly questionId: string; readonly text: string; readonly options: readonly QuestionOption[] }): void;
  hideQuestion(): void;
  // A plain sentence in the same card (ladder rungs 6 and 7).
  showSentence(text: string): void;
  hideSentence(): void;
  // Plan 007, unit T5: the page poses an approved statement on its statement
  // card (features/statement.ts `pose`), as the support `supportSeq` (the ask
  // rung's `support` entry). True when it was posed. Absent: no statement is posed.
  poseStatement?(statementId: string, supportSeq: number): boolean;
  // Plan 007, unit T6: who poses it. "sibling" when the page has a family (a
  // sibling holds a sign with the words; features/statement-family.ts): the
  // ask rung's support then records `presenter: "sibling"`. Absent or
  // "activity": the page's card, exactly as T5 built it.
  statementPresenter?(): "activity" | "sibling";
  // Plan 018, unit FT2 (docs/completion/018-FT2.md): the wildfire triad rule (policy/causal.ts `decideTriad`), given
  // ONLY with `triads=1` and a family (features/engine.ts). When the statement row has decided a statement and one of
  // its triads qualifies, the support is started as for the card (presenter `sibling`) and the page shows the triad
  // (`pose`, features/statement-family.ts) instead of posing the card; a pick then opens that statement's card with a
  // posing naming the support. Absent: exactly as before.
  readonly triads?: {
    readonly table: readonly TriadRuleRow[];
    fits(triad: string): boolean;
    shown(): ReadonlySet<string>;
    pose(triad: string, supportSeq: number): boolean;
  };
}

export interface EngineOptions {
  readonly record: {
    entries(): readonly EvidenceEntry[];
    append(draft: EvidenceDraft): EvidenceEntry;
    subscribe(listener: (entry: EvidenceEntry) => void): () => void;
  };
  dispatch(request: ActionRequest): LadderDispatchHandle;
  // The record's clock.
  now(): number;
  schedule(fn: () => void, ms: number): Cancel;
  readonly ui: EngineUi;
  readonly places?: { readonly thinkingBox?: Target };
  // Unit E8: false turns the built-in policy OFF (nothing is decided, asked or
  // started by it); the ladder, the stamps and going home still work, so an
  // external proposer's episodes are run exactly like the policy's. Default true.
  readonly policy?: boolean;
  // Plan 007, unit T5 (amendment 13): the statement table and its node table.
  // Given, the learner state has `ideas` (with T5's shown-by items) and, with
  // the policy on and `ui.poseStatement`, the statement row may pose one
  // statement per page visit. Absent (every existing caller and test), the
  // engine is exactly what it was.
  readonly statements?: StatementPolicyTable;
  // Plan 019, unit F4b (the owner's engine ruling of 2026-12-07, plan 019 section 7): who poses statements while the
  // policy is on. "policy" (the default; every existing caller): the policy's statement row poses, exactly as before.
  // "external": the policy yields its statement posings and keeps every other move (its rows' prompts, hints and
  // questions, the ladder, going home); the statement row is never consulted, so a statement (and a triad, which the
  // row chooses) is posed only through `startStatement` by an outside chooser (a situations table, a proposer). The
  // statement table still feeds the learner state and `startStatement`'s checks. With `policy: false` it changes
  // nothing (the policy, statement row included, is already off).
  readonly statementPosing?: "policy" | "external";
  // Plan 020, unit AP2 (WF2's follow-up F1; docs/completion/020-AP2.md): the words rows 2, 3 and 4 speak on a page
  // compared across runs (policy/causal.ts AcrossRunWords), given by features/engine.ts from the approved W-EN-W rows.
  // Absent (every caller before AP2 and every test that does not name it), the policy is exactly as before.
  readonly acrossRunWords?: AcrossRunWords;
  // Plan 031, unit W4 (features/predict-switch.ts): false turns the causal policy's row 1 (the prediction invitation)
  // off, as if already spent. Absent (every caller before W4) or true: exactly as before.
  readonly predict?: boolean;
  // Plan 020, unit WF5 (docs/completion/020-WF5.md; the review sheet docs/pedagogy/review/wildfire-engine-claim-cards-
  // 2026-12-11.md, WE-1, WE-2 B, WE-3 B, WE-5 B, WE-6 B, approved by the owner 2026-12-11): how the rules read the
  // claim cards. "page" (the default; every caller before WF5): every `think` version on the page is one standing
  // claim, exactly as before (020-WF3, engine/wf3.test.ts). "cards": card by card (engine/state/cards.ts), given by
  // features/engine.ts with `cards=1` (CARDS_PARAM). A page without claim cards reads the same either way. General:
  // any simulation the causal engine is mounted for gets it.
  readonly claimReading?: "page" | "cards";
  // Plan 009, unit M2: true while the page is busy with a wordless tour
  // (features/tour.ts). While it is, the engine starts nothing, asks nothing
  // and poses nothing (evaluate does nothing), and refuses an external start
  // (`startIntent`, `startStatement`) as `episode-open`; the page calls
  // `evaluate()` when the tour ends. Absent: never busy, as before.
  readonly busy?: () => boolean;
  // Plan 030 WP (docs/completion/030-WP.md; the owner's BR2 "ordinary statement cards wait until the intro triad is
  // answered" and round-4 R4-card-over-signs = wait, as on flood and Evolution Readiness): why the page's intro sequence
  // holds the statement row now (the sequence live on this page, or its signs up), or null. While it holds, the row
  // poses nothing (no card, no triad) and is not marked fired, so it is decided again at its own time once the hold
  // ends; an outside start (`startStatement`) is refused `not-poseable` with that reason. Given by features/engine.ts
  // only with intro=1 (mountEngineIntro); absent (every other caller): exactly as before.
  readonly statementHold?: () => string | null;
  // Overrides, for tests.
  readonly timing?: Partial<{ debounceMs: number; elicitTimeoutMs: number }>;
  readonly ladder?: Pick<LadderOptions, "budget" | "waits" | "graceMs">;
}

export type StatementStartResult =
  | StartResult
  // `not-poseable`: the statement row's own rules refuse this statement now (`detail` says which).
  | { readonly ok: false; readonly reason: "not-poseable"; readonly detail: string };

export interface EngineStatus {
  // The page (simulation rung) the record is on now.
  readonly page: string | null;
  // Whether the causal policy acts on this page.
  readonly active: boolean;
  readonly note: string;
  // The question card that is open, if any.
  readonly openQuestion: string | null;
  // Questions asked on this page visit (they count toward the budget).
  readonly questionsAsked: number;
}

// Plan 020, unit WF1, finding 3: one decision the engine ACTED on (a row of the policy or its statement row), kept in
// memory for readers (the debug handle `engine.trace`; the path audit). Not in the record: the record is unchanged.
// `result`: what came of it ("started", "asked", "recorded", "refused: <reason>", "waiting until <ms>").
export interface EngineTraceItem {
  readonly at: number;
  readonly page: string | null;
  readonly row: number | "statement";
  readonly key: string;
  readonly intent: string;
  readonly target: string;
  readonly triggerSeq: number;
  readonly why: string;
  readonly result: string;
}

export interface Engine {
  // For createRecord({ assist }). Never throws.
  readonly assist: (subject: LadderSubject) => AssistanceStamp;
  // The student answered (or, with choice and text both null, dismissed) the open question.
  answer(questionId: string, response: ElicitationResponse): boolean;
  // Unit E8: start an intent chosen by someone other than the policy (an
  // external proposer), through the same ladder and the same page budget —
  // questions the engine has asked count too. `holdBack` is recorded as a
  // rung-0 support; `elicit` is refused (the ladder realises neither). The
  // caller records a refusal (`intent-refused`). Never throws.
  startIntent(intent: Intent, o: { source: Source; ask?: LadderWords; tell?: LadderWords }): StartResult;
  // Plan 033, unit G5 (docs/completion/033-G5.md): a start with a hard CEILING, for the guidance coordinator's one
  // reviewed gesture. It is `startIntent` (the same ladder, the same page budget and quiet interval, the same busy
  // check) except that the episode can never climb above `ceiling`, it carries no words (so rungs 6 and 7 do not
  // exist for it), fading never moves its start, and its supports carry `decisionKey`. Not part of the external API
  // (engine/external): only the page's guidance feature is handed it. `holdBack` and `elicit` are refused. Never throws.
  startBounded(intent: Intent, o: { source: Source; ceiling: LadderRung; decisionKey: string }): StartResult;
  // Ends the open episode if, and only if, `startBounded` started it with this `decisionKey` (the guidance off
  // switch). False when no such episode is open; another owner's episode is never touched.
  cancelBounded(decisionKey: string, reason: string): boolean;
  // Plan 009, unit M1: pose an approved statement chosen by someone other than
  // the policy (an external proposer names its id; never its words). Bound by
  // the SAME checks as the statement row (`decideStatementFor` in
  // policy/causal.ts: causal page, no run open, not before the first completed
  // run, one posing per page visit, the statement poseable here, amendment 18)
  // and started the same way (`startStatement` below: budget, quiet interval,
  // the ladder at the ask rung, then the page poses the approved words). The
  // intent must be the one the row would use for that statement. Nothing is
  // recorded on a refusal; the caller records it. Never throws.
  startStatement(statementId: string, intent: StatementIntent, o: { source: Source }): StatementStartResult;
  // Plan 009, unit M5 (the owner's ruling 13): an EXPLICIT call that
  // dispatches `nextPage` as source `rules` (tier `edit`, on for `rules` under
  // DEFAULT_PERMISSIONS), through the same dispatcher as every action. The
  // dispatcher records it: `action-dispatched`, or one `action-rejected` when
  // the page refuses (a run open, a statement card waiting, the last page).
  // No policy row and no rule of the engine's own calls this: WHEN to move a
  // student on is the owner's decision, not made. Never throws.
  nextPage(): LadderDispatchHandle;
  // Evaluate now (the loop normally does this itself).
  evaluate(): void;
  status(): EngineStatus;
  facts(): Facts | null;
  state(): LearnerState | null;
  ladder(): LadderState;
  // What the policy would act on now, first first.
  decisions(): readonly Decision[];
  // The keys already acted on.
  fired(): readonly string[];
  // Plan 020, WF1: every decision acted on since the engine was created, oldest first.
  trace(): readonly EngineTraceItem[];
  dispose(): void;
}

// Stream events after which the policy's reading can change.
const RELEVANT_EVENTS = new Set([
  "SimulationStarted",
  "SimulationEnded",
  "SimulationRestarted",
  "SimulationReloaded",
  "SparkPlaced",
  "ChartTabShown",
]);
const FREE_TEXT_MAX = 280;

export function createEngine(opts: EngineOptions): Engine {
  const { record, ui } = opts;
  const timing = { ...ENGINE_TIMING, ...opts.timing };
  const maxInterventions = opts.ladder?.budget?.maxInterventionsPerPageVisit ?? ENGINE_BUDGET.maxInterventionsPerPageVisit;
  const quietMs = opts.ladder?.budget?.minQuietIntervalMs ?? ENGINE_BUDGET.minQuietIntervalMs;

  // Plan 033, unit G5: the episode `startBounded` started last, so `cancelBounded` ends only its own.
  let bounded: { readonly episode: number; readonly decisionKey: string } | null = null;
  const ladder: Ladder = createLadder({
    dispatch: opts.dispatch,
    append: (d) => record.append(d),
    subscribe: (l) => record.subscribe(l),
    now: opts.now,
    schedule: opts.schedule,
    history: record.entries().slice(),
    places: opts.places,
    card: { show: (text) => ui.showSentence(text), clear: () => ui.hideSentence() },
    ...opts.ladder,
  });

  let page: string | null = null;
  for (const e of record.entries()) if (e.kind === "rung") page = e.enteredRung;
  const active = (): boolean => inquiryOf(page) === "causal";

  const fired = new Set<string>();
  const traced: EngineTraceItem[] = [];
  const trace = (d: Decision, result: string) =>
    traced.push({ at: opts.now(), page, row: d.row, key: d.key, intent: d.intent, target: d.target, triggerSeq: d.triggerSeq, why: describeDecision(d), result });
  // Plan 019, F4b: the policy's statement row yields to an outside chooser (EngineOptions.statementPosing).
  const statementsYielded = opts.statementPosing === "external";
  let openQuestion: { id: string; askedAt: number; options: readonly QuestionOption[] } | null = null;
  let questionsAsked = 0;
  let questionClosedAt: number | null = null;
  let homedFor: number | null = null;
  let disposed = false;

  const read = () => {
    const entries = record.entries();
    const facts = deriveFacts(entries, page);
    // Plan 020, WF5: the cards reading only when asked for; without it the calls are exactly as before.
    const reading = opts.claimReading === "cards" ? ({ claimReading: "cards" } as const) : null;
    const state = opts.statements
      ? reading
        ? deriveState(entries, facts, page, opts.statements.statements, opts.statements.nodes, reading)
        : deriveState(entries, facts, page, opts.statements.statements, opts.statements.nodes)
      : reading
        ? deriveState(entries, facts, page, undefined, undefined, reading)
        : deriveState(entries, facts, page);
    const signals = policySignals(entries, page);
    return { entries, facts, state, signals };
  };
  const context = (signals: ReturnType<typeof policySignals>) => ({
    now: opts.now(),
    fired,
    signals,
    elicitTimeoutMs: timing.elicitTimeoutMs,
    ...(opts.acrossRunWords ? { acrossRunWords: opts.acrossRunWords } : {}),
    ...(opts.predict === false ? { predict: false } : {}),
  });

  // After a reload the record says what was already acted on.
  const recallFired = () => {
    fired.clear();
    if (!active()) return;
    const r = read();
    for (const key of firedFromRecord(r.entries, page, candidates(r.facts, r.state, context(r.signals)))) fired.add(key);
  };
  recallFired();

  // ---- scheduling: one debounce, one wake-up ----
  let debounce: Cancel | null = null;
  const poke = () => {
    if (disposed || debounce) return;
    debounce = opts.schedule(() => {
      debounce = null;
      evaluate();
    }, timing.debounceMs);
  };
  let wake: { at: number; cancel: Cancel } | null = null;
  const wakeAt = (at: number) => {
    if (disposed) return;
    if (wake && wake.at <= at && wake.at > opts.now()) return;
    wake?.cancel();
    const entry = {
      at,
      cancel: opts.schedule(() => {
        if (wake === entry) wake = null;
        evaluate();
      }, Math.max(0, at - opts.now())),
    };
    wake = entry;
  };

  const closeQuestion = () => {
    if (!openQuestion) return;
    openQuestion = null;
    questionClosedAt = opts.now();
    ui.hideQuestion();
  };

  const refuse = (d: Decision, reason: string) => {
    trace(d, `refused: ${reason}`);
    fired.add(d.key);
    record.append({ kind: "intent-refused", intent: d.intent, target: d.target, reason });
  };

  const interventions = (): number => ladder.state().budget.started + questionsAsked;

  // When a start that shows something may next be made, or null for now.
  const quietUntil = (d: Pick<Decision, "intent" | "continues">): number | null => {
    const ends: number[] = [];
    const ladderEnded = ladder.state().budget.lastEndedAt;
    // The ladder's own interval binds every episode start.
    if (ladderEnded !== null && d.intent !== "elicit") ends.push(ladderEnded + quietMs);
    // The engine's: a new exchange also waits after a question closed, and a
    // question waits after an episode; a reply to an answer does not.
    if (!d.continues) {
      if (ladderEnded !== null) ends.push(ladderEnded + quietMs);
      if (questionClosedAt !== null) ends.push(questionClosedAt + quietMs);
    }
    const until = Math.max(0, ...ends);
    return until > opts.now() ? until : null;
  };

  // Plan 019, unit F4d: when a start refused `episode-open` may next be made. The open episode's latest end (the ladder's
  // `openEndsBy`, episode.ts `latestEnd`: exact while it waits on its last rung, else a bound) and the open question's
  // (asked + the elicitation timeout), each plus the quiet interval that binds after it, and whatever quietUntil
  // already says: the `until` quietUntil would give once the episode has ended. Null when neither is open (a tour:
  // its end is not known).
  const openUntil = (intent: Decision["intent"]): number | null => {
    const ends: number[] = [];
    const episodeEnd = ladder.openEndsBy();
    if (episodeEnd !== null) ends.push(episodeEnd + quietMs);
    if (openQuestion !== null) ends.push(openQuestion.askedAt + timing.elicitTimeoutMs + quietMs);
    if (ends.length === 0) return null;
    const quiet = quietUntil({ intent, continues: false });
    if (quiet !== null) ends.push(quiet);
    return Math.max(...ends);
  };
  const untilOf = (until: number | null): { until?: number } => (until === null ? {} : { until });

  // One step: true when another decision should be considered at once.
  const step = (): boolean => {
    const r = read();
    if (openQuestion && opts.now() - openQuestion.askedAt >= timing.elicitTimeoutMs) closeQuestion();
    const lapse = nextLapseAt(r.signals, opts.now(), timing.elicitTimeoutMs);
    if (lapse !== null) wakeAt(lapse);
    const ls = ladder.state();
    if (ls.open !== null || openQuestion !== null) return false;

    const d = decide(r.facts, r.state, context(r.signals))[0];
    // Plan 019, F4b: with statementPosing "external" the statement row yields to an outside chooser.
    if (!d) return statementsYielded ? false : poseStatement(r);

    if (d.intent === "holdBack") {
      trace(d, "recorded");
      fired.add(d.key);
      record.append({ kind: "support", intent: "holdBack", target: d.target, ladderRung: 0, presenter: "activity", source: "rules", decisionKey: d.key });
      return true;
    }

    if (d.intent === "elicit") {
      if (!d.question) {
        refuse(d, "invalid-request");
        return true;
      }
      if (interventions() >= maxInterventions) {
        refuse(d, "budget");
        return true;
      }
      const until = quietUntil(d);
      if (until !== null) {
        wakeAt(until);
        return false;
      }
      trace(d, "asked");
      fired.add(d.key);
      questionsAsked++;
      const asked = record.append({
        kind: "elicitation",
        questionId: d.question.questionId,
        format: "statements",
        question: d.question.text,
        response: null,
        assistance: "prompted-neutral",
        supportSeq: null,
      });
      openQuestion = { id: d.question.questionId, askedAt: asked.at, options: d.question.options };
      ui.showQuestion({ questionId: d.question.questionId, text: d.question.text, options: d.question.options });
      wakeAt(asked.at + timing.elicitTimeoutMs);
      return false;
    }

    // A ladder episode. With fade on, the start may be rung 0 (watch only),
    // which costs nothing and waits for nothing (plan amendment 37).
    const startRung = (d.startRung ?? 1) as LadderRung;
    const ceiling = d.ceiling ?? 7;
    const faded = isLadderTargetState(ls, d.target) ? ls.targets[d.target].fadeStart : null;
    const expected = Math.min(faded ?? startRung, ceiling);
    // The reply to a question is the same intervention as the question (plan
    // amendment 48): no second unit of the budget, no quiet interval.
    if (expected >= 1 && !d.continues) {
      // Questions count toward the page's interventions; the ladder counts only its own.
      if (questionsAsked > 0 && interventions() >= maxInterventions) {
        // (With no question asked the ladder's own count is the whole count, and it refuses itself.)
        refuse(d, "budget");
        return true;
      }
      const until = quietUntil(d);
      if (until !== null) {
        wakeAt(until);
        return false;
      }
    }
    fired.add(d.key);
    const started = ladder.start(
      { name: d.intent, target: d.target, rung: startRung, ...(d.series ? { series: d.series } : {}) },
      {
        fade: true,
        ceiling,
        source: "rules",
        decisionKey: d.key,
        ...(d.continues ? { continues: d.triggerSeq } : {}),
        ...(d.words?.ask ? { ask: { presenter: "activity" as const, text: d.words.ask } } : {}),
        ...(d.words?.tell ? { tell: { presenter: "activity" as const, text: d.words.tell } } : {}),
      },
    );
    trace(d, started.ok ? "started" : `refused: ${started.reason}`);
    if (started.ok) return false;
    record.append({ kind: "intent-refused", intent: d.intent, target: d.target, reason: started.reason });
    return true;
  };

  // Plan 007, unit T5: the statement row, the table's last. Only with a
  // statement table and a page that can pose; only when no causal row has
  // anything left to act on. The support is started on the ladder at the ask
  // rung (budget, quiet interval and the run-in-progress cap are the ladder's
  // and the engine's as for any episode), then the page poses the statement
  // naming that support. Its uptake is an answer to the statement.
  const poseStatement = (r: ReturnType<typeof read>): boolean => {
    const table = opts.statements;
    if (!table || !ui.poseStatement) return false;
    // Plan 030 WP: held by the page's intro sequence (EngineOptions.statementHold); decided again when it ends.
    if (opts.statementHold?.() != null) return false;
    // Plan 020, unit WF7: with the cards reading, a starter-made card is a wish to test (engine/facts/statements.ts).
    const signals = statementSignals(r.entries, page, opts.claimReading === "cards" ? { claimReading: "cards" } : {});
    const s = decideStatement(r.facts, r.state, { table, signals, fired });
    if (!s) return false;
    // Plan 018, FT2: the rule's own decision only (a proposal names a statement and is posed on the card, as before).
    const triad = ui.triads ? decideTriad(s, ui.triads.table, { fits: (t) => ui.triads!.fits(t), shown: ui.triads.shown() }) : null;
    const started = startStatement(s, "rules", s.key, triad);
    // Waiting out the quiet interval, as for every start; any other refusal
    // (not an idea target of the generated table, the page's interventions
    // spent, the ladder) leaves nothing posed on this visit. It is not
    // recorded as `intent-refused`: that entry's target stays an engine
    // target (amendment 15 widens only the support's).
    // (Plan 018 SC1: the ladder's own quiet-interval refusal now carries `until` too; it cannot occur here, since the
    // engine's quietUntil above covers the ladder's interval with the same limits.)
    const waiting = !started.ok && started.reason === "quiet-interval" && "until" in started && started.until !== undefined;
    // Plan 020, WF1: the trace names why this statement, why now (a run on any page; the visit's rung entry).
    const firstRunPage = r.entries.find((e) => e.seq === signals.firstCompletedRunSeq)?.rung ?? null;
    traced.push({
      at: opts.now(),
      page,
      row: "statement",
      key: s.key,
      intent: s.intent,
      target: s.statementId,
      triggerSeq: s.triggerSeq,
      why: `${describeStatementDecision(s, signals, firstRunPage, page)}${triad !== null ? `; shown as triad ${triad}` : ""}`,
      result: started.ok ? "started" : waiting ? `waiting until ${(started as { until: number }).until}` : `refused: ${started.reason}`,
    });
    if (waiting) wakeAt((started as { until: number }).until);
    else fired.add(s.key);
    return false;
  };

  // The start of a decided statement, shared by the row (source `rules`) and
  // a proposal (plan 009, M1; source `model`): the page's budget and the quiet
  // interval, then the ladder at the ask rung, then the page poses the
  // approved words naming that support.
  const startStatement = (
    s: StatementDecision,
    source: Source,
    decisionKey?: string,
    triad: string | null = null,
  ): StartResult | { readonly ok: false; readonly reason: "quiet-interval"; readonly detail: string; readonly until: number } => {
    const target = s.statementId;
    // Not an idea target of the generated table (a test table): nothing to pose.
    if (!isIdeaTarget(target)) return { ok: false, reason: "invalid-request", detail: `${target} is not an idea target` };
    // With the page's interventions spent nothing is posed on this visit.
    if (interventions() >= maxInterventions) return { ok: false, reason: "budget", detail: `${interventions()} interventions already on this page visit` };
    const until = quietUntil({ intent: s.intent, continues: false });
    if (until !== null) return { ok: false, reason: "quiet-interval", detail: `the quiet interval runs until ${until}`, until };
    if (decisionKey !== undefined) fired.add(decisionKey);
    // Plan 007, T6: a sibling poses it when the page has a family. The words
    // are always an approved table's, shown by the engine (plan 008, the
    // owner's 1A: the model picks by id and the engine shows); a model never
    // puts words on a sign. Plan 012 G13c: on the sign, the statement's
    // approved sign wording where it has one (contracts' generated
    // WILDFIRE_SIGN_WORDINGS, also an approved table), else the statement
    // table's words (features/statement-family.ts, signWordsFor). The
    // policy's posing is source `rules`; a proposal's is `model` (plan 009, M1).
    const bySibling = triad !== null || ui.statementPresenter?.() === "sibling";
    const started = ladder.start(
      { name: s.intent, target, rung: IDEA_RUNG },
      { ceiling: IDEA_RUNG, source, ...(decisionKey !== undefined ? { decisionKey } : {}), ...(bySibling ? { presenter: "sibling" as const } : {}) },
    );
    if (!started.ok) return started;
    const ep = ladder.state().open ?? ladder.state().last;
    const supportSeq = ep?.supportSeqs[0];
    if (supportSeq !== undefined) {
      if (triad !== null) ui.triads?.pose(triad, supportSeq);
      else ui.poseStatement?.(target, supportSeq);
    }
    return started;
  };

  // Plan amendment 40: after an episode in which Hazbot looked, went or
  // pointed somewhere (rungs 1–5), and nothing else has started, it goes home.
  const goHomeIfDue = () => {
    const ls = ladder.state();
    const last = ls.last;
    if (ls.open !== null || last === null || last.id === homedFor) return;
    homedFor = last.id;
    const seqs = new Set(last.supportSeqs);
    const moved = record.entries().some((e) => e.kind === "support" && seqs.has(e.seq) && e.ladderRung >= 1 && e.ladderRung <= 5);
    // Whoever chose the episode sends Hazbot home (a model's episode: the model's source).
    if (moved) opts.dispatch({ source: last.source, action: { type: "goHome" } });
  };

  const policyOn = opts.policy !== false;
  const busy = (): boolean => opts.busy?.() === true;
  const BUSY = { ok: false, reason: "episode-open", detail: "a wordless tour is playing" } as const;
  function evaluate(): void {
    if (disposed) return;
    // Plan 009, M2: nothing while a wordless tour plays; the page evaluates again when it ends.
    if (busy()) return;
    if (!policyOn) {
      goHomeIfDue();
      return;
    }
    if (!active()) return;
    // Bounded: each pass either stops or marks one more decision as fired.
    for (let i = 0; i < 32 && step(); i++);
    goHomeIfDue();
  }

  const unsubscribe = record.subscribe((e) => {
    switch (e.kind) {
      case "rung":
        page = e.enteredRung;
        openQuestion = null;
        ui.hideQuestion();
        questionsAsked = 0;
        questionClosedAt = null;
        recallFired();
        poke();
        return;
      case "student-event":
        if (RELEVANT_EVENTS.has(e.name)) poke();
        return;
      case "thinking":
      case "uptake":
        poke();
        return;
      case "elicitation":
        if (e.response !== null) poke();
        return;
      default:
        return;
    }
  });

  // What is already in the record may call for something (a reload after a run).
  poke();

  return {
    assist: (subject) => ladder.assist(subject),
    answer(questionId, response) {
      if (disposed || !openQuestion || openQuestion.id !== questionId) return false;
      const choice =
        typeof response.choice === "string" && response.choice !== SOMETHING_ELSE && openQuestion.options.some((o) => o.id === response.choice)
          ? response.choice
          : null;
      const trimmed = typeof response.text === "string" ? response.text.trim().slice(0, FREE_TEXT_MAX) : "";
      const text = choice === null && trimmed !== "" ? trimmed : null;
      const asked = record.entries().find((e) => e.kind === "elicitation" && e.questionId === questionId);
      closeQuestion();
      record.append({
        kind: "elicitation",
        questionId,
        format: "statements",
        question: asked && asked.kind === "elicitation" ? asked.question : "",
        response: { choice, text },
        assistance: "prompted-neutral",
        supportSeq: null,
      });
      return true;
    },
    startIntent(intent, o) {
      try {
        if (disposed) return { ok: false, reason: "invalid-request", detail: "the engine is disposed" };
        if (busy()) return BUSY;
        if (intent.name === "holdBack") {
          record.append({ kind: "support", intent: "holdBack", target: intent.target, ladderRung: 0, presenter: "activity", source: o.source });
          return { ok: true, episode: 0, rung: 0 };
        }
        // Questions the engine asked count toward the page's interventions; the
        // ladder counts only its own episodes (and refuses by itself with none asked).
        if (questionsAsked > 0 && interventions() >= maxInterventions) {
          return { ok: false, reason: "budget", detail: `${interventions()} interventions already on this page visit` };
        }
        return ladder.start(intent, {
          fade: true,
          source: o.source,
          ...(o.ask ? { ask: o.ask } : {}),
          ...(o.tell ? { tell: o.tell } : {}),
        });
      } catch (e) {
        return { ok: false, reason: "invalid-request", detail: e instanceof Error ? e.message : "could not start" };
      }
    },
    startBounded(intent, o) {
      try {
        if (disposed) return { ok: false, reason: "invalid-request", detail: "the engine is disposed" };
        if (busy()) return BUSY;
        if (intent.name === "holdBack" || intent.name === "elicit") return { ok: false, reason: "invalid-request", detail: `${intent.name} is not a bounded start` };
        if (intent.rung > o.ceiling) return { ok: false, reason: "invalid-request", detail: `rung ${intent.rung} is above the ceiling ${o.ceiling}` };
        if (questionsAsked > 0 && interventions() >= maxInterventions) {
          return { ok: false, reason: "budget", detail: `${interventions()} interventions already on this page visit` };
        }
        const started = ladder.start(intent, { fade: false, source: o.source, ceiling: o.ceiling, decisionKey: o.decisionKey });
        if (started.ok) bounded = { episode: started.episode, decisionKey: o.decisionKey };
        return started;
      } catch (e) {
        return { ok: false, reason: "invalid-request", detail: e instanceof Error ? e.message : "could not start" };
      }
    },
    cancelBounded(decisionKey, reason) {
      const open = ladder.state().open;
      if (bounded === null || open === null || bounded.decisionKey !== decisionKey || open.id !== bounded.episode) return false;
      bounded = null;
      return ladder.cancel(reason);
    },
    nextPage() {
      return opts.dispatch({ source: "rules", action: { type: "nextPage" } });
    },
    startStatement(statementId, intent, o) {
      try {
        const table = opts.statements;
        if (disposed || !table || !ui.poseStatement) {
          return { ok: false, reason: "not-poseable", detail: "this page poses no statements (no statement table)" };
        }
        if (!active()) return { ok: false, reason: "not-poseable", detail: `the causal engine does not act on this page (${page ?? "no page"})` };
        if (busy()) return BUSY;
        // Plan 030 WP: held by the page's intro sequence (EngineOptions.statementHold).
        const held = opts.statementHold?.() ?? null;
        if (held !== null) return { ok: false, reason: "not-poseable", detail: held };
        // A start while an episode or a question is open is refused as for any proposal.
        // Plan 019, F4d: the refusal carries `until` (openUntil), read only by a caller that holds on it.
        if (openQuestion !== null) return { ok: false, reason: "episode-open", detail: "a question card is open", ...untilOf(openUntil(intent)) };
        const r = read();
        const d = decideStatementFor(r.facts, r.state, { table, signals: statementSignals(r.entries, page, opts.claimReading === "cards" ? { claimReading: "cards" } : {}), fired }, statementId);
        if (!d.ok) return { ok: false, reason: "not-poseable", detail: d.why };
        if (d.decision.intent !== intent) {
          return { ok: false, reason: "not-poseable", detail: `${statementId} is posed with intent ${d.decision.intent}, not ${intent}` };
        }
        // Plan 019, F4d: with statementPosing "external" (and the policy on), FT2's triad rule applies to an outside
        // rule's start as it does to the row's: the chooser decides when and which statement, decideTriad decides a
        // triad or the card. Only for source `rules` (a model's proposal is posed on the card, as before: plan 008 1A).
        // Otherwise no triad, exactly as before.
        const triad =
          policyOn && statementsYielded && ui.triads && o.source === "rules"
            ? decideTriad(d.decision, ui.triads.table, { fits: (t) => ui.triads!.fits(t), shown: ui.triads.shown() })
            : null;
        const started = startStatement(d.decision, o.source, undefined, triad);
        if (started.ok) return started;
        // Plan 018 SC1 (G1-13): a quiet-interval refusal keeps its `until` (when the interval ends).
        // Plan 019, F4d: so does an episode-open refusal (openUntil); same reason and detail as before.
        if (started.reason === "episode-open") return { ok: false, reason: started.reason, detail: started.detail, ...untilOf(openUntil(intent)) };
        return { ok: false, reason: started.reason, detail: started.detail, ...(started.reason === "quiet-interval" && started.until !== undefined ? { until: started.until } : {}) };
      } catch (e) {
        return { ok: false, reason: "invalid-request", detail: e instanceof Error ? e.message : "could not start" };
      }
    },
    evaluate,
    status: () => ({
      page,
      active: active(),
      note: active()
        ? "the causal policy is active on this page"
        : `the causal policy is inactive on this page (${page ?? "no page"}): only the drought page (a2p3), the wind page (a2p4) and the terrain page (a2p5) are supported`,
      openQuestion: openQuestion?.id ?? null,
      questionsAsked,
    }),
    facts: () => (active() ? read().facts : null),
    state: () => (active() ? read().state : null),
    ladder: () => ladder.state(),
    decisions() {
      if (!active()) return [];
      const r = read();
      return decide(r.facts, r.state, context(r.signals));
    },
    fired: () => [...fired],
    trace: () => traced.map((t) => ({ ...t })),
    dispose() {
      disposed = true;
      debounce?.();
      wake?.cancel();
      unsubscribe();
      ladder.dispose();
      ui.hideQuestion();
    },
  };
}

const isLadderTargetState = (ls: LadderState, t: string): t is keyof LadderState["targets"] => t in ls.targets;
