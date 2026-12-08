// The support ladder (plan Unit E6, KE7, KE9; REQ §5). The model, every
// constant and every decision are in docs/completion/E6.md; read that, not
// this, to use the ladder.
//
//   const ladder = createLadder({ dispatch, append, subscribe, now, schedule, history });
//   ladder.start({ name: "notice", target: "graph-tab", rung: 1, series: "zone2" });
//
// ONE EPISODE AT A TIME. A start while an episode is open is refused
// (`episode-open`) unless it asks to supersede (`{ supersede: true }`), in
// which case the open episode ends `superseded` and the new one starts —
// still subject to the budget, but exempt from the quiet interval.
//
// No DOM, no clock, no realiser: time is `now()` and `schedule()`, the world
// is `dispatch()` and `append()`. Deterministic under a fake clock.
import {
  ENGINE_BUDGET,
  LADDER_TIMING,
  LADDER_TOP_RUNG,
  LADDER_WAIT_MS,
  type AssistanceStamp,
  type EvidenceEntry,
  type FloodLadderTargetId,
  type IdeaTargetId,
  type Intent,
  type LadderRung,
  type LadderStartRefusal,
  type SimRunLifecycle,
  type Source,
  type SupportEntry,
} from "@hazbot/contracts";
import { createRunTracker } from "../../evidence/runs";
import { assistFor, UNAIDED } from "./assist";
import { createBudget, type BudgetLimits, type BudgetSnapshot } from "./budget";
import { createEpisode, firstAvailable, type Episode, type EpisodeSnapshot } from "./episode";
import { fadeStart, memoryFromHistory, NO_MEMORY, type TargetMemory } from "./fade";
import type { LadderPorts, LadderSubject } from "./ports";
import { IDEA_RUNG, ideaTarget, isIdeaTarget, WILDFIRE_LADDER_TARGET_TABLE, wordsProblem, type LadderTarget, type LadderTargetId, type LadderTargetTable, type LadderWords } from "./targets";

export type { LadderPorts, LadderSubject, LadderDispatchHandle, LadderDispatchOutcome, LadderCard, Cancel } from "./ports";
export type { LadderWords, LadderTargetId, LadderTargetTable } from "./targets";
export type { EpisodeSnapshot, EpisodeEndReason } from "./episode";
export type { BudgetLimits, BudgetSnapshot } from "./budget";
export { LADDER_TARGETS, LADDER_TARGET_IDS, WILDFIRE_LADDER_TARGET_TABLE, isUptake, uptakeIn, realisation, isIdeaTarget, IDEA_RUNG } from "./targets";

// What `start` takes: an intent on an engine target, or (plan 007, unit T5;
// amendment 15) the same on an idea target, the statement's id. An idea
// intent is started only at the ask rung, with ceiling 6, no fade and no
// words: the engine poses the statement itself once the support exists.
// Plan 018, unit L2: or on a flood ladder target, for a ladder created with
// flood's table (flood-targets.ts). Type only; `start` refuses a target its
// table does not hold, as before.
export type LadderIntent = Intent | (Omit<Intent, "target"> & { readonly target: IdeaTargetId | FloodLadderTargetId });
export { fadeStart } from "./fade";

export interface StartOptions {
  // Start one rung below the highest rung reached in the last episode on this
  // target (floor 0), but never above `ceiling`. With no earlier episode on
  // the target, `intent.rung`.
  readonly fade?: boolean;
  // The highest rung this episode may climb to. Default 7 (rung 8 does not exist).
  readonly ceiling?: LadderRung;
  // End an open episode `superseded` and start this one. Default false.
  readonly supersede?: boolean;
  // Who chose it; recorded on every support and used for every action. Default `rules`.
  readonly source?: Source;
  // Words for rung 6 (ask) and rung 7 (tell), supplied by the policy. Without
  // them those rungs do not exist for this episode.
  readonly ask?: LadderWords;
  readonly tell?: LadderWords;
  // Written on every `support` entry of the episode (plan amendment 50).
  readonly decisionKey?: string;
  // Plan 007, unit T6 (plan 008's finding 10, the owner's answer: "the same
  // ask-rung support, with sibling added as who the student saw"): a sibling
  // poses the statement. Accepted on an idea target only; written as the
  // support's `presenter`. Absent, the rung's presenter, as before.
  readonly presenter?: "sibling";
  // Plan amendment 48: this episode is the routed reply to a question. The
  // value is the seq of that question's answering `elicitation` entry (or its
  // asking entry, when it lapsed unanswered). Plan amendment 53 adds a second
  // kind of anchor: the `uptake` entry (outcome `timed-out`) that closed an
  // earlier episode, for a telling that follows its own unanswered question
  // (row 3: `compare`, then `reason`). Accepted only when the ladder
  // has seen that entry on this page visit, no earlier start has continued
  // the same question, and the entry is no older than
  // LADDER_TIMING.continuationWindowMs. An accepted continuation is the same
  // intervention as its question: it is not counted against the budget and is
  // not held by the quiet interval (the rung cap during a run still applies).
  // One that is not accepted is an ordinary start.
  readonly continues?: number;
}

export type StartResult =
  | { readonly ok: true; readonly episode: number; readonly rung: LadderRung }
  // Plan 018, unit SC1 (G1-13): `until`, only on a `quiet-interval` refusal: when the interval ends (the last episode's
  // end + minQuietIntervalMs), so a proposer may hold a proposal until then instead of losing it.
  | { readonly ok: false; readonly reason: LadderStartRefusal; readonly detail: string; readonly until?: number };

export interface LadderOptions<Id extends string = LadderTargetId> extends LadderPorts {
  readonly budget?: Partial<BudgetLimits>;
  readonly waits?: Partial<{ readonly [R in LadderRung]: number }>;
  readonly graceMs?: number;
  readonly continuationWindowMs?: number;
  // Plan 018 unit L1 (plan 014 "Step 3 without step 4", L1; the owner's answer e7): the targets this ladder works
  // over (default wildfire's LADDER_TARGETS) and the simulation's run lifecycle, which says when a run is in
  // progress for the budget's rung cap (default wildfire's createRunTracker). Absent, the ladder is exactly as before.
  readonly targets?: LadderTargetTable<Id>;
  readonly runLifecycle?: SimRunLifecycle;
}

export interface LadderState<Id extends string = LadderTargetId> {
  readonly open: EpisodeSnapshot | null;
  // The most recently ended episode (any target).
  readonly last: EpisodeSnapshot | null;
  readonly runInProgress: boolean;
  readonly budget: BudgetSnapshot;
  readonly targets: {
    readonly [T in Id]: TargetMemory & { readonly fadeStart: LadderRung | null };
  };
}

export interface Ladder<Id extends string = LadderTargetId> {
  start(intent: LadderIntent, opts?: StartOptions): StartResult;
  // Ends the open episode (`uptake` outcome `superseded`); false if none was open.
  cancel(reason: string): boolean;
  // Every new record entry. Called by the ladder itself when `subscribe` is given.
  onEntry(entry: EvidenceEntry): void;
  // For createRecord({ assist }). Never throws.
  readonly assist: (subject: LadderSubject) => AssistanceStamp;
  state(): LadderState<Id>;
  // Plan 019, unit F4d: the open episode's latest end (episode.ts `latestEnd`), or null when none is open.
  openEndsBy(): number | null;
  // Unsubscribes, and ends an open episode as cancelled ("disposed").
  dispose(): void;
}

// Intents that are not rungs: elicitation is diagnosis, before a rung is
// chosen (REQ §5 rule 1); holding back does nothing by definition.
const NOT_A_RUNG = new Set(["elicit", "holdBack"]);

const isRung = (r: unknown): r is LadderRung =>
  typeof r === "number" && Number.isInteger(r) && r >= 0 && r <= LADDER_TOP_RUNG;

export function createLadder<Id extends string = LadderTargetId>(opts: LadderOptions<Id>): Ladder<Id> {
  const ports = opts;
  // Plan 018 unit L1: the target table and the run lifecycle, wildfire's unless given.
  const table = (opts.targets ?? WILDFIRE_LADDER_TARGET_TABLE) as LadderTargetTable<Id>;
  const isLadderTarget = (t: string): t is Id => (table.ids as readonly string[]).includes(t);
  const limits = { ...ENGINE_BUDGET, ...opts.budget };
  const budget = createBudget(limits);
  const waits = { ...LADDER_WAIT_MS, ...opts.waits };
  const graceMs = opts.graceMs ?? LADDER_TIMING.uptakeGraceMs;

  const history = opts.history ?? [];
  const memory = memoryFromHistory<Id>(history, isLadderTarget);
  const tracker: { observe(name: string, data: unknown, seq: number): unknown; observeSession?(seq: number): void; readonly openSeq: number | null } = opts.runLifecycle ? opts.runLifecycle.create() : createRunTracker();
  // Plan 018, X1 Defect 1: a load of the page is fed too (flood's lifecycle reads it; wildfire's has no observeSession).
  for (const e of history) {
    if (e.kind === "student-event") tracker.observe(e.name, e.data, e.seq);
    else if (e.kind === "session") tracker.observeSession?.(e.seq);
  }
  const runInProgress = () => tracker.openSeq !== null;

  // Questions seen on this page visit (plan amendment 48), by questionId.
  const continuationWindowMs = opts.continuationWindowMs ?? LADDER_TIMING.continuationWindowMs;
  const questions = new Map<string, { seqs: Map<number, number>; continued: boolean }>();
  const noteQuestion = (e: EvidenceEntry) => {
    if (e.kind === "rung") questions.clear();
    if (e.kind === "uptake" && e.outcome === "timed-out") {
      // An episode that ended unanswered may be continued once (amendment 53).
      questions.set(`uptake:${e.seq}`, { seqs: new Map([[e.seq, e.at]]), continued: false });
      return;
    }
    if (e.kind !== "elicitation") return;
    const q = questions.get(e.questionId) ?? { seqs: new Map<number, number>(), continued: false };
    q.seqs.set(e.seq, e.at);
    questions.set(e.questionId, q);
  };
  for (const e of history) noteQuestion(e);
  // The question a start may continue, if it may.
  const continuable = (seq: number | undefined) => {
    if (seq === undefined) return null;
    for (const q of questions.values()) {
      const at = q.seqs.get(seq);
      if (at !== undefined) return !q.continued && ports.now() - at <= continuationWindowMs ? q : null;
    }
    return null;
  };

  let open: Episode | null = null;
  let last: Episode | null = null;
  const lastEnded = new Map<Id, Episode>();
  let nextId = 1;

  const refuse = (reason: LadderStartRefusal, detail: string): StartResult => ({ ok: false, reason, detail });

  const onSupport = (s: SupportEntry) => {
    if (!isLadderTarget(s.target)) return;
    const prev = memory.get(s.target) ?? NO_MEMORY;
    memory.set(s.target, { lastRung: s.ladderRung, lastNeededSeq: s.ladderRung >= 1 ? s.seq : prev.lastNeededSeq });
  };
  const onEnded = (ep: Episode, counted: boolean) => {
    if (counted) budget.ended(ep.endedAt() ?? ports.now());
    if (isLadderTarget(ep.target.id)) lastEnded.set(ep.target.id, ep);
    last = ep;
    if (open === ep) open = null;
  };

  const ladder: Ladder<Id> = {
    start(intent, o = {}) {
      const t = intent?.target;
      const isIdea = typeof t === "string" && isIdeaTarget(t);
      if (!intent || (!isLadderTarget(t) && !isIdea)) {
        return refuse("invalid-request", `not a ladder target: ${String(intent?.target)}`);
      }
      if (isIdea && (intent.rung !== IDEA_RUNG || o.ceiling !== IDEA_RUNG || o.fade || o.ask || o.tell || o.continues !== undefined)) {
        return refuse("invalid-request", `an idea target is started at rung ${IDEA_RUNG} only, ceiling ${IDEA_RUNG}, with no fade, words or continuation`);
      }
      if (o.presenter !== undefined && (!isIdea || o.presenter !== "sibling")) {
        return refuse("invalid-request", "only a statement (an idea target) may be presented by a sibling");
      }
      if (NOT_A_RUNG.has(intent.name)) return refuse("invalid-request", `${intent.name} is not realised on the ladder`);
      for (const [rung, w] of [
        [6, o.ask],
        [7, o.tell],
      ] as const) {
        const problem = wordsProblem(w);
        if (problem) return refuse("invalid-request", `rung ${rung}: ${problem}`);
      }
      const ceiling = o.ceiling ?? LADDER_TOP_RUNG;
      if (!isRung(ceiling)) return refuse("invalid-request", `ceiling ${String(ceiling)} is not a ladder rung`);
      if (!isRung(intent.rung)) return refuse("invalid-request", `rung ${String(intent.rung)} is not a ladder rung`);

      const target: LadderTarget = isIdea ? ideaTarget(t) : table.targets[t as Id];
      const mem = (isLadderTarget(target.id) ? memory.get(target.id) : undefined) ?? NO_MEMORY;
      const faded = o.fade ? fadeStart(mem) : null;
      // A faded start above the caller's ceiling starts AT the ceiling.
      const requested = faded === null ? intent.rung : (Math.min(faded, ceiling) as LadderRung);
      const options = {
        series: intent.series,
        thinkingBox: ports.places?.thinkingBox,
        ask: o.ask,
        tell: o.tell,
        card: ports.card !== undefined,
      };
      const rung = firstAvailable(target, requested, ceiling, options);
      if (rung === null) {
        return refuse("invalid-request", `${target.id} has no realisation from rung ${requested} to rung ${ceiling}`);
      }

      if (open && !o.supersede) return refuse("episode-open", `episode ${open.id} on ${open.target.id} is open`);
      // A rung-0 start shows nothing: it is not counted against the budget or
      // the quiet interval (plan amendment 37). It is counted if and when it
      // climbs to rung 1 or above (`admit`), and cannot climb if the budget or
      // the quiet interval then forbids a start.
      let isCounted = rung >= 1;
      const question = isCounted ? continuable(o.continues) : null;
      if (question) {
        // The reply to a question: the same intervention (plan amendment 48).
        if (runInProgress() && rung > budget.cap(true)) {
          return refuse("run-in-progress", `start at rung ${rung} refused: run-in-progress`);
        }
        isCounted = false;
      } else if (isCounted) {
        const why = budget.check(rung, ports.now(), runInProgress(), open !== null);
        // Plan 018 SC1 (G1-13): a quiet-interval refusal says when the interval ends.
        if (why === "quiet-interval") return { ok: false, reason: why, detail: `start at rung ${rung} refused: ${why}`, until: (budget.snapshot().lastEndedAt ?? 0) + limits.minQuietIntervalMs };
        if (why) return refuse(why, `start at rung ${rung} refused: ${why}`);
      }
      if (open) open.end("superseded", "superseded");
      if (question) question.continued = true;
      const continuation = question !== null;

      if (isCounted) budget.started();
      const ep = createEpisode(
        { id: nextId++, intent: intent.name, target, source: o.source ?? "rules", startRung: rung, ceiling, options, decisionKey: o.decisionKey, ...(o.presenter ? { presenter: o.presenter } : {}) },
        {
          ports,
          waits,
          cap: () => budget.cap(runInProgress()),
          admit: () => {
            if (isCounted || continuation) return true;
            if (budget.check(1, ports.now(), runInProgress(), false) !== null) return false;
            isCounted = true;
            budget.started();
            return true;
          },
          onSupport,
          // A continuation showed something: its end starts a quiet interval like any other.
          onEnded: (e) => onEnded(e, isCounted || continuation),
        },
      );
      open = ep;
      ep.begin();
      return { ok: true, episode: ep.id, rung };
    },

    cancel(reason) {
      if (!open) return false;
      open.end("superseded", "cancelled", reason);
      return true;
    },

    onEntry(e) {
      noteQuestion(e);
      switch (e.kind) {
        case "rung":
          open?.end("superseded", "page-changed");
          budget.newPageVisit();
          return;
        case "student-event":
          tracker.observe(e.name, e.data, e.seq);
          open?.observe(e);
          return;
        case "session":
          tracker.observeSession?.(e.seq);
          return;
        case "thinking":
        case "statement":
          // An answer to a posed statement is the uptake of its idea episode (plan 007, T5).
          open?.observe(e);
          return;
        default:
          // The ladder's own support / uptake entries and the dispatcher's
          // entries change nothing here.
          return;
      }
    },

    assist(subject) {
      try {
        return assistFor(subject, { open, lastEnded, memory, now: ports.now(), graceMs, table });
      } catch {
        return UNAIDED;
      }
    },

    state() {
      const targets = {} as { [T in Id]: TargetMemory & { fadeStart: LadderRung | null } };
      for (const t of table.ids) {
        const m = memory.get(t) ?? NO_MEMORY;
        targets[t] = { ...m, fadeStart: fadeStart(m) };
      }
      return {
        open: open?.snapshot() ?? null,
        last: last?.snapshot() ?? null,
        runInProgress: runInProgress(),
        budget: budget.snapshot(),
        targets,
      };
    },

    openEndsBy() {
      return open === null ? null : open.latestEnd();
    },

    dispose() {
      unsubscribe?.();
      unsubscribe = null;
      open?.end("superseded", "cancelled", "disposed");
    },
  };

  let unsubscribe: (() => void) | null = opts.subscribe ? opts.subscribe((e) => ladder.onEntry(e)) : null;
  return ladder;
}
