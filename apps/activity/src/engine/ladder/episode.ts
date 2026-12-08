// One episode = one intent on one target (REQ §5 rules 2, 4, 6, 7).
//
// Life of an episode:
//  1. Realise the start rung: append a `support` entry (ladderRung, intent,
//     target, source), THEN dispatch the rung's actions in order, at once (the
//     dispatcher queues character actions, so they play in order).
//  2. When every action has settled `completed`:
//     - if at least one was dispatched, the rung is realised: wait
//       LADDER_WAIT_MS[rung] for uptake;
//     - if every one was refused or expired, the rung was NOT realised: its
//       support gets an `uptake` of `superseded` and the next available rung
//       is realised at once (no wait); with no next rung the episode ends
//       `timed-out`. The refusals themselves are in the record already (the
//       dispatcher writes `action-rejected` / `action-expired`).
//  3. Wait over with no uptake: the support gets `uptake` `timed-out`, and the
//     next AVAILABLE rung up to the ceiling is realised (a rung with no
//     realisation for this target is skipped). The ceiling is the caller's,
//     lowered to ENGINE_BUDGET.maxRungDuringRun while a run is in progress,
//     re-read at every climb. No next rung: the episode ends `timed-out`.
//  4. Uptake (the target's test, by the student) at any time: the episode ends
//     `taken`. On an unobservable target, the next relevant student action
//     ends it `timed-out` (it can never be `taken`).
//  5. Ending (taken / timed-out / superseded) appends ONE `uptake` entry for
//     the current support, then dispatches the clean-ups for what the episode
//     put on screen (graph highlight, map highlight, prompt), in order.
//
// So every `support` entry gets exactly one `uptake` entry: `timed-out` when
// the climb moved past it, `superseded` when it could not be realised (or the
// episode was superseded / cancelled), and the episode's ending on the last.
//
// The assistance an episode lends is that of the highest rung REALISED in it
// (REQ §5 rule 4): a rung counts as realised as soon as one of its actions is
// accepted by the dispatcher (so a Hazbot-opened graph's echo, which arrives
// after `action-dispatched`, is stamped `revealed`). Rung 0 is realised at once.
import {
  type Action,
  type IntentName,
  type LadderRung,
  type Source,
  type SupportEntry,
  type UptakeOutcome,
} from "@hazbot/contracts";
import { presenterOf } from "./assist";
import type { Cancel, LadderPorts, Observed } from "./ports";
import {
  cardWords,
  cleanupFor,
  isUptake,
  realisation,
  studentAuthored,
  type LadderTarget,
  type RealiseOptions,
} from "./targets";

// Why an episode ended (kept in the ladder's state; the record has the outcome).
export type EpisodeEndReason =
  | "uptake" // the target's uptake test came true      -> taken
  | "moved-on" // unobservable target, relevant student act -> timed-out
  | "exhausted" // no rung left under the ceiling, wait over -> timed-out
  | "superseded" // a new start replaced it                -> superseded
  | "cancelled" // cancel(reason) by the caller             -> superseded
  | "page-changed"; // a `rung` entry: a new page visit      -> superseded

export interface EpisodeSpec {
  readonly id: number;
  readonly intent: IntentName;
  readonly target: LadderTarget;
  readonly source: Source;
  readonly startRung: LadderRung;
  // The caller's ceiling (never above 7; rung 8 does not exist).
  readonly ceiling: LadderRung;
  readonly options: RealiseOptions;
  // Written on every support of the episode (plan amendment 50).
  readonly decisionKey?: string;
  // Plan 007, unit T6: who the student saw, when not the rung's presenter (a
  // sibling posing a statement). Absent: `presenterOf(rung)`, as before.
  readonly presenter?: "sibling";
}

export interface EpisodeDeps {
  readonly ports: Pick<LadderPorts, "dispatch" | "append" | "now" | "schedule" | "card">;
  readonly waits: { readonly [R in LadderRung]: number };
  // The budget's cap now (lowered during a run).
  cap(): LadderRung;
  // Asked when an episode that started at rung 0 (watch only; not counted
  // against the budget, plan amendment 37) is about to show something: true
  // if the budget admits it now, and it is then counted.
  admit(): boolean;
  onSupport(entry: SupportEntry): void;
  onEnded(episode: Episode): void;
}

export interface EpisodeSnapshot {
  readonly id: number;
  readonly intent: IntentName;
  readonly target: string;
  readonly source: Source;
  readonly startRung: LadderRung;
  readonly ceiling: LadderRung;
  // The rung being realised or waited on (the latest support's).
  readonly rung: LadderRung | null;
  readonly phase: "realising" | "waiting" | "ended";
  readonly highestRealised: LadderRung | null;
  readonly highestRealisedSeq: number | null;
  // Every support entry of the episode, in order.
  readonly supportSeqs: readonly number[];
  readonly outcome: UptakeOutcome | null;
  readonly endReason: EpisodeEndReason | null;
  readonly cancelReason: string | null;
  readonly endedAt: number | null;
}

export interface Episode {
  readonly id: number;
  readonly target: LadderTarget;
  readonly ended: boolean;
  begin(): void;
  // Every new record entry (not the ladder's own).
  observe(e: Observed): void;
  end(outcome: UptakeOutcome, reason: EpisodeEndReason, cancelReason?: string): void;
  // The highest realised rung and its support's seq; null before any.
  highest(): { readonly rung: LadderRung; readonly seq: number } | null;
  endedAt(): number | null;
  // Plan 019, unit F4d: when the episode ends at the latest if nothing takes it up (it climbs to its limit and times
  // out). Exact while it waits on its last rung; otherwise a bound: the rungs still to come are counted at their waits,
  // their realisation (character actions) at no time, and a rung still realising as if its wait began now. Not in the
  // snapshot (the ladder's state is unchanged). Ended: when it ended.
  latestEnd(): number;
  snapshot(): EpisodeSnapshot;
}

// The first rung from `from` up to `limit` that has a realisation, or null.
export function firstAvailable(
  target: LadderTarget,
  from: number,
  limit: LadderRung,
  o: RealiseOptions,
): LadderRung | null {
  for (let r = from; r <= limit; r++) {
    if (realisation(target, r as LadderRung, o) !== null) return r as LadderRung;
  }
  return null;
}

export function createEpisode(spec: EpisodeSpec, deps: EpisodeDeps): Episode {
  const { ports } = deps;
  let ended = false;
  let phase: "realising" | "waiting" | "ended" = "realising";
  let current: { rung: LadderRung; seq: number } | null = null;
  let highest: { rung: LadderRung; seq: number } | null = null;
  const supportSeqs: number[] = [];
  // Plan 018, FT2: the posings naming this episode's support (see observe).
  const posedForSupport = new Set<number>();
  const cleanups: Action[] = [];
  let cardShown = false;
  let timer: Cancel | null = null;
  // Plan 019, F4d: when the current rung's wait ends (null while realising).
  let waitEndsAt: number | null = null;
  let outcome: UptakeOutcome | null = null;
  let endReason: EpisodeEndReason | null = null;
  let cancelReason: string | null = null;
  let endedAt: number | null = null;

  const limit = (): LadderRung => Math.min(spec.ceiling, deps.cap()) as LadderRung;
  const nextRung = (after: LadderRung): LadderRung | null =>
    after >= limit() ? null : firstAvailable(spec.target, after + 1, limit(), spec.options);

  const dispatch = (action: Action) => ports.dispatch({ source: spec.source, action });
  const uptake = (supportSeq: number, o: UptakeOutcome) => ports.append({ kind: "uptake", supportSeq, outcome: o });

  const markRealised = (rung: LadderRung, seq: number) => {
    if (highest === null || rung >= highest.rung) highest = { rung, seq };
  };
  const addCleanup = (action: Action) => {
    const c = cleanupFor(action);
    if (!c) return;
    if (ended) {
      // Accepted after the episode ended: undo it at once.
      dispatch(c);
      return;
    }
    if (!cleanups.some((x) => x.type === c.type)) cleanups.push(c);
  };

  const wait = (rung: LadderRung) => {
    phase = "waiting";
    waitEndsAt = ports.now() + deps.waits[rung];
    timer = ports.schedule(() => {
      timer = null;
      if (!ended) climb(rung);
    }, deps.waits[rung]);
  };

  const climb = (from: LadderRung) => {
    const next = nextRung(from);
    if (next === null || (from === 0 && !deps.admit())) {
      self.end("timed-out", "exhausted");
      return;
    }
    uptake(current!.seq, "timed-out");
    realise(next);
  };

  const failed = (rung: LadderRung) => {
    const next = nextRung(rung);
    if (next === null) {
      self.end("timed-out", "exhausted");
      return;
    }
    uptake(current!.seq, "superseded");
    realise(next);
  };

  const realise = (rung: LadderRung) => {
    phase = "realising";
    waitEndsAt = null;
    const words = ports.card ? cardWords(rung, spec.options) : null;
    const support = ports.append({
      kind: "support",
      intent: spec.intent,
      target: spec.target.id,
      ladderRung: rung,
      presenter: spec.presenter ?? presenterOf(rung),
      source: spec.source,
      ...(words !== null ? { words } : {}),
      ...(spec.decisionKey !== undefined ? { decisionKey: spec.decisionKey } : {}),
    }) as SupportEntry;
    const seq = support.seq;
    current = { rung, seq };
    supportSeqs.push(seq);
    deps.onSupport(support);
    // A listener may have ended the episode during the append.
    if (ended) return;

    const actions = realisation(spec.target, rung, spec.options) ?? [];
    if (words !== null) {
      ports.card!.show(words);
      cardShown = true;
    }
    if (actions.length === 0) {
      markRealised(rung, seq);
      wait(rung);
      return;
    }
    const handles = actions.map((action) => {
      const h = dispatch(action);
      void h.accepted.then((o) => {
        if (!o.ok) return;
        if (!ended && current?.seq === seq) markRealised(rung, seq);
        addCleanup(action);
      });
      return h;
    });
    void Promise.all(handles.map((h) => h.completed)).then((outcomes) => {
      if (ended || current?.seq !== seq) return;
      if (outcomes.some((o) => o.ok)) wait(rung);
      else failed(rung);
    });
  };

  const self: Episode = {
    id: spec.id,
    target: spec.target,
    get ended() {
      return ended;
    },
    begin() {
      realise(spec.startRung);
    },
    observe(e) {
      if (ended) return;
      // Plan 018, unit FT2: a triad's pick opens the card of the statement picked (on wildfire's triad rule, perhaps a
      // rival of the decided target), its posing naming this episode's support; the answer to THAT posing is this
      // episode's uptake. Before FT2 every posing naming an idea episode's support was its target's own, so this adds
      // nothing to an existing record.
      if (spec.target.idea === true && e.kind === "statement" && e.response === null && typeof e.supportSeq === "number" && supportSeqs.includes(e.supportSeq)) posedForSupport.add(e.seq);
      const answersOwnSupport = spec.target.idea === true && e.kind === "statement" && e.response !== null && posedForSupport.has(e.posedSeq) && studentAuthored(e);
      if (isUptake(spec.target, e) || answersOwnSupport) self.end("taken", "uptake");
      else if (!spec.target.observable && studentAuthored(e) && spec.target.movesOn(e)) self.end("timed-out", "moved-on");
    },
    end(o, reason, why) {
      if (ended) return;
      ended = true;
      phase = "ended";
      timer?.();
      timer = null;
      outcome = o;
      endReason = reason;
      cancelReason = why ?? null;
      endedAt = ports.now();
      if (current) uptake(current.seq, o);
      for (const c of cleanups) dispatch(c);
      if (cardShown) ports.card?.clear();
      deps.onEnded(self);
    },
    highest: () => highest,
    endedAt: () => endedAt,
    latestEnd() {
      if (endedAt !== null) return endedAt;
      const rung = current?.rung ?? spec.startRung;
      let at = waitEndsAt ?? ports.now() + deps.waits[rung];
      for (let r = nextRung(rung); r !== null; r = nextRung(r)) at += deps.waits[r];
      return at;
    },
    snapshot: () => ({
      id: spec.id,
      intent: spec.intent,
      target: spec.target.id,
      source: spec.source,
      startRung: spec.startRung,
      ceiling: spec.ceiling,
      rung: current?.rung ?? null,
      phase,
      highestRealised: highest?.rung ?? null,
      highestRealisedSeq: highest?.seq ?? null,
      supportSeqs: [...supportSeqs],
      outcome,
      endReason,
      cancelReason,
      endedAt,
    }),
  };
  return self;
}
