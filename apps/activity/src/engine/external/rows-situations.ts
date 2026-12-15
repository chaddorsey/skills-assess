// Plan 019, unit G2d (docs/completion/019-G2d.md, task 2): the common situations source for a curriculum face whose
// situations rows are neither flood's (flood-situations-source.ts) nor read by an engine (wildfire-situations.ts): the
// face's rows drive the COMMON scheduler (flood-scheduler.ts createFloodScheduler: the owner's D3 to D10 as the face's
// `situations.defaults`; its budget, priority, quiet interval, a card waiting while a run blocks it, held cards), fed by
// a READER the face's rows name (engine/external/situation-readers.ts `situationsReaderFor`), and carried out on the
// page by the page's own card and the single gate. Pure: no DOM, no clock, no timer of its own (`schedule` and `now`
// are handed in by features/engine.ts); nothing here writes words: every string it appends is an id, a closed word, a
// code or a bounded copy of the proposal.
//
// A READER says, for its rows: which triggers an entry fires (page-entered and page-left at a `rung` entry; run-started,
// run-ended and run-cut by the simulation's own run lifecycle; stance-given at an answer); which candidates an entry
// raises; what a delivered candidate is carried out as (a card: an intent with no words; or wordless actions, in timed
// steps); how its pick is held to the face's claims menu NOW (the pick check, channel `rule`); and, optionally, why a
// candidate went stale before it fell due (the student did it first).
//
// Carrying out a delivered candidate, as flood's rules' path does (engine/external/flood.ts `carryRule`) and nothing
// more:
//  - stale, or the pick refused by the menu: ONE `action-rejected`, source `rules`, `action: { proposal, decisionKey }`,
//    the pick check's code (or `pick-not-available` for a stale one) and reason; the decision is "refused";
//  - a card: the page's rules (the card's `whyNot`; a problem is ONE `action-rejected` `statement-refused`), then ONE
//    `support` { intent, target, ladderRung 6, source "rules", presenter "activity", decisionKey }, then the card poses it
//    with that support's seq; its ONE `uptake`: `taken` at the first answer to that posing, `superseded` if a `rung`
//    entry or another posing comes first, or at once if the card did not pose it;
//  - actions: every action must be of tier `indicate` (else `pick-mismatch`, nothing dispatched); the first step's
//    actions go through the single gate as source `rules` at once, each later step after its wait. No support (as a
//    pointing move of flood's). The gate records each `action-dispatched` or its own `action-rejected`.
import { ACTION_SPECS, PROPOSAL_REJECTIONS, type Action, type ActionRequest, type EvidenceDraft, type EvidenceEntry, type MenuPick, type ProposalRejection, type RejectionCode } from "@hazbot/contracts";
import { createFloodScheduler, introCardWaits, type FloodDecision } from "./flood-scheduler";
import { isArcRow, isFloodStudentAct, isIntroRow, type FloodCandidate, type FloodScaffoldDecisions, type FloodSituationRow } from "./flood-situations";
import { createIntroRaiser, type IntroClose, type IntroRowsOptions } from "./intro-situations";
import { createArcRaiser, type ArcRowsOptions } from "./arc-situations";
import type { CounterclaimRaiser } from "./counterclaims";
import type { FloodTriggerFired } from "./flood-triggers";
import { recordable } from "./propose";
import { BUSY_RETRY_MS } from "./flood-situations-source";

// The ask rung, where a statement is posed (flood's FLOOD_POSING_RUNG, wildfire's WILDFIRE_POSING_RUNG).
export const ROWS_POSING_RUNG = 6;

export type RowsPlan =
  | { readonly kind: "card"; readonly pick: MenuPick; readonly intent: { readonly name: "rival" | "compare"; readonly target: string; readonly rung: number } }
  | { readonly kind: "actions"; readonly pick: MenuPick; readonly steps: readonly { readonly waitMs: number; readonly actions: readonly Action[] }[] };

// A pick check's result (claims/pick.ts `PickCheck`'s shape; restated so this module imports nothing of src/claims:
// claims/unchanged.test.ts pins who does).
export type RowsPickCheck = { readonly ok: true } | { readonly ok: false; readonly code: ProposalRejection; readonly reason: string };

export interface SituationsReader {
  // The reader's name (the debug handle's `reader`).
  readonly name: string;
  // The face's rows, as the scheduler reads them (priority, card, what drops a candidate).
  readonly rows: readonly FloodSituationRow[];
  triggers(): { readAll(e: EvidenceEntry): readonly FloodTriggerFired[] };
  candidates(): { observe(e: EvidenceEntry): readonly FloodCandidate[] };
  plan(c: FloodCandidate): RowsPlan;
  // The pick held to the face's claims menu over `entries` (the record now).
  check(entries: readonly EvidenceEntry[], c: FloodCandidate, plan: RowsPlan): RowsPickCheck;
  // Why the candidate is stale now (the student did it first), or null.
  stale?(entries: readonly EvidenceEntry[], c: FloodCandidate): string | null;
  // Plan 030 EP: the family's run CLOSES, entry by entry (page, start, a key naming the run), for the intro rows
  // (./intro-situations.ts). Absent: the intro rows are never raised on this face.
  introCloses?(): { observe(e: EvidenceEntry): readonly IntroClose[] };
}

// Plan 030 EP (the owner's round-4 BR4-E-mechanism = port): the intro sequence on the rows path, only with intro=1
// (features/engine.ts). `situations`: the rows, page list, reader port, fade and Start anchor; `holds`: the face's
// ordinary statement rows, which are not raised while the sequence is live on their page (BR2) and wait while an intro
// triad's signs are on the screen (R4-card-over-signs = wait); `present`: the page's intro presenter
// (features/intro-sequence.ts createIntroPresenter, family-neutral).
export interface RowsIntro {
  readonly situations: IntroRowsOptions;
  readonly holds: ReadonlySet<string>;
  present(row: "R-intro-runs" | "R-intro-save" | "R-intro-triad", decisionKey: string, point?: string): boolean;
}

// Plan 030 EA (the owner's round-4 BR4-E-author = after-intro): the arc's point on the rows path, only with intro on
// (features/engine.ts). `situations`: the page list, stage boundaries and the family's per-run reader
// (./arc-situations.ts); `present`: the page's arc presenter (features/arc.ts createArcPresenter, family-neutral).
// Plan 031 unit M (M2; the owner, 2026-12-15: "Retire the nudge"; docs/completion/031-M.md): R-adapt is retired, and with
// it `holds` and `holdMs` (the card rows that waited while an R-adapt was pending or its point held) and
// `adaptOverBudget` (plan 030 LB2: R-adapt outside the Lab's budget) are removed.
export interface RowsArc {
  readonly situations: ArcRowsOptions;
  present(row: "R-author", decisionKey: string, anchor: string): boolean;
}

// Plan 031 unit M (M1; the owner, 2026-12-15: "build for wildfire and evo, but not for Lab"; docs/completion/031-M.md):
// "Change my mind" on the rows path (Evolution Readiness). `raiser`: the family-neutral counterclaim raiser
// (./counterclaims.ts, at the family's run closes, as the arc reads them); `present`: the page's session
// (features/change-my-mind.ts `present`). Its candidates are the row R-prove, so the COMMON scheduler applies flood's
// counterclaim limits unchanged (flood-scheduler.ts: maxProves 1 per visit, never during a run, after the quiet
// interval and the visit's last card, dropped by a card naming it or an answer first, priority 8). As on flood
// (flood-situations.ts INTRO_LIVE_HOLDS), none is raised while the intro sequence is live on its page.
export interface RowsCounterclaims {
  readonly raiser: CounterclaimRaiser;
  present(claim: string, decisionKey: string): boolean;
}

export interface RowsCardPoser {
  whyNot(id: string): string | null;
  pose(id: string, supportSeq: number): { readonly statementId: string; readonly posedSeq: number } | null;
}

export interface RowsSituationsOptions {
  readonly record: {
    entries(): readonly EvidenceEntry[];
    append(draft: EvidenceDraft): EvidenceEntry;
    subscribe(listener: (entry: EvidenceEntry) => void): () => void;
  };
  readonly reader: SituationsReader;
  // The face's situations parameters (the owner's D3 to D10).
  readonly defaults: FloodScaffoldDecisions;
  // The page's card; absent, every card is refused `statement-refused`.
  readonly poser?: RowsCardPoser;
  // The single gate (features/engine.ts: actions.dispatcher.dispatch).
  dispatch(request: ActionRequest): unknown;
  schedule(fn: () => void, ms: number): () => void;
  now(): number;
  // Plan 030 EP: the intro sequence (intro=1). Absent: exactly as before.
  readonly intro?: RowsIntro;
  // Plan 030 EA: the arc (intro on). Absent, or a reader with no run closes: exactly as before.
  readonly arc?: RowsArc;
  // Plan 031 M1: "Change my mind" (cmm=1). Absent, or a reader with no run closes: exactly as before.
  readonly counterclaims?: RowsCounterclaims;
  // Plan 031 iteration 2, I2-T2 (docs/completion/031-T.md): whether the page is busy now (a page tour waits or plays, the
  // opening or a re-opened deck is up: main.ts `busyOf`). While it is, nothing due is delivered: the delivery waits,
  // checked again every BUSY_RETRY_MS, so no situation (as on flood's path, flood-situations-source.ts) acts during a tour. Absent: never busy, as before.
  readonly busy?: () => boolean;
}

export type RowsCarryResult = { readonly ok: true; readonly form: "card" | "actions"; readonly supportSeq: number | null } | { readonly ok: false; readonly code: string; readonly reason: string };

// One decision as the debug handle shows it: ids, closed words and numbers only.
export interface RowsSourceDecision {
  readonly decisionKey: string;
  readonly row: string;
  readonly situation: string;
  readonly claim: string | null;
  readonly move: string;
  readonly points: readonly string[];
  readonly outcome: FloodDecision["outcome"] | "replayed";
  readonly why: string | null;
  readonly at: number;
  readonly result: RowsCarryResult | null;
}

export interface RowsSituationsSource {
  status(): { readonly delivered: number; readonly refused: number; readonly suppressed: number; readonly pending: number };
  decisions(): readonly RowsSourceDecision[];
  dispose(): void;
}

export function createRowsSituationsSource(opts: RowsSituationsOptions): RowsSituationsSource {
  const { record, reader } = opts;
  const triggers = reader.triggers();
  const situations = reader.candidates();
  // Plan 030 EP: the record so far (the intro holds read it) and the intro raiser, only with the intro option.
  const seenAll: EvidenceEntry[] = [];
  const intro = opts.intro !== undefined && reader.introCloses !== undefined ? { o: opts.intro, raiser: createIntroRaiser(opts.intro.situations), closes: reader.introCloses() } : null;
  let introPage: string | null = null;
  // Plan 030 EA: the arc raiser and its own watcher of the family's run closes, only with the arc option.
  const arc = opts.arc !== undefined && reader.introCloses !== undefined ? { o: opts.arc, raiser: createArcRaiser(opts.arc.situations), closes: reader.introCloses() } : null;
  // Plan 031 M1: the counterclaim raiser and its own watcher of the family's run closes, only with the option.
  const counter = opts.counterclaims !== undefined && reader.introCloses !== undefined ? { o: opts.counterclaims, closes: reader.introCloses() } : null;
  // The intro's wait (plan 030 EP). (Plan 031 M2: the arc's wait for an R-adapt point, plan 030 EA, is removed.)
  const waitsFor = intro !== null ? introCardWaits(intro.o.situations, () => seenAll, intro.o.holds) : null;
  const scheduler = createFloodScheduler(opts.defaults, { rows: reader.rows, ...(waitsFor !== null ? { waitsFor } : {}) });
  const log: RowsSourceDecision[] = [];
  const results = new Map<string, RowsCarryResult>();
  // Supports awaiting their uptake: support seq -> the posing's seq.
  const open = new Map<number, number>();
  const timers = new Set<() => void>();
  let cancel: (() => void) | null = null;
  let carrying = false;
  const queue: EvidenceEntry[] = [];

  const uptake = (supportSeq: number, outcome: "taken" | "superseded") => {
    open.delete(supportSeq);
    record.append({ kind: "uptake", supportSeq, outcome } as EvidenceDraft);
  };
  const watch = (e: EvidenceEntry) => {
    if (open.size === 0) return;
    if (e.kind === "rung") {
      for (const s of [...open.keys()]) uptake(s, "superseded");
    } else if (e.kind === "statement") {
      for (const [s, posed] of [...open]) {
        if (e.response !== null && e.posedSeq === posed) uptake(s, "taken");
        else if (e.response === null && e.seq !== posed) uptake(s, "superseded");
      }
    }
  };

  const proposalOf = (plan: RowsPlan): unknown =>
    plan.kind === "card" ? { pick: plan.pick, intent: plan.intent } : { pick: plan.pick, actions: plan.steps.flatMap((s) => s.actions) };
  const carryOne = (c: FloodCandidate, decisionKey: string): RowsCarryResult => {
    // Plan 030 EP: an intro row is the page's intro presenter's to carry (as on flood: flood-situations-source.ts).
    if (isIntroRow(c.row)) {
      const ok = intro !== null && intro.o.present(c.row as "R-intro-runs" | "R-intro-save" | "R-intro-triad", decisionKey, c.points[0]);
      return ok ? { ok: true, form: c.card ? "card" : "actions", supportSeq: null } : { ok: false, code: "intro-refused", reason: "intro-refused: the intro presenter could not show it now" };
    }
    // Plan 030 EA: an arc point is the page's arc presenter's to carry (as on flood: flood-situations-source.ts).
    if (isArcRow(c.row)) {
      const ok = arc !== null && c.points[0] !== undefined && arc.o.present("R-author", decisionKey, c.points[0]);
      return ok ? { ok: true, form: "actions", supportSeq: null } : { ok: false, code: "arc-refused", reason: "arc-refused: the arc presenter could not show it now (its control is not shown)" };
    }
    // Plan 031 M1: a counterclaim is the page's "Change my mind" session's to carry (as on flood: flood-situations-source.ts).
    if (c.row === "R-prove") {
      const ok = counter !== null && c.claim !== null && counter.o.present(c.claim, decisionKey);
      return ok ? { ok: true, form: "card", supportSeq: null } : { ok: false, code: "prove-refused", reason: "prove-refused: the Change my mind session could not pose it now" };
    }
    const entries = record.entries();
    const plan = reader.plan(c);
    const refuse = (code: ProposalRejection, reason: string): RowsCarryResult => {
      const full = reason.startsWith(`${code}: `) ? reason : `${code}: ${reason}`;
      record.append({ kind: "action-rejected", source: "rules", action: { proposal: recordable(proposalOf(plan)), decisionKey }, code: PROPOSAL_REJECTIONS[code] as RejectionCode, reason: full } as EvidenceDraft);
      return { ok: false, code, reason: full };
    };
    const stale = reader.stale?.(entries, c) ?? null;
    if (stale !== null) return refuse("pick-not-available", stale);
    const checked = reader.check(entries, c, plan);
    if (!checked.ok) return refuse(checked.code, checked.reason);
    if (plan.kind === "card") {
      const id = plan.intent.target;
      const problem = opts.poser === undefined ? "the page has no statement card (statements=1 is off)" : opts.poser.whyNot(id);
      if (problem !== null) return refuse("statement-refused", problem);
      const support = record.append({ kind: "support", intent: plan.intent.name, target: id, ladderRung: ROWS_POSING_RUNG, source: "rules", presenter: "activity", decisionKey } as EvidenceDraft);
      const posed = opts.poser!.pose(id, support.seq);
      if (posed === null) {
        uptake(support.seq, "superseded");
        return { ok: false, code: "statement-refused", reason: "statement-refused: the card did not pose it" };
      }
      open.set(support.seq, posed.posedSeq);
      return { ok: true, form: "card", supportSeq: support.seq };
    }
    const above = plan.steps.flatMap((s) => s.actions).find((a) => ACTION_SPECS[a.type].tier !== "indicate");
    if (above !== undefined) return refuse("pick-mismatch", `${above.type} is of tier ${ACTION_SPECS[above.type].tier}; the situations table only indicates`);
    let wait = 0;
    for (const step of plan.steps) {
      wait += step.waitMs;
      const send = () => {
        for (const action of step.actions) opts.dispatch({ source: "rules", action });
      };
      if (wait === 0) send();
      else {
        const stop = opts.schedule(() => {
          timers.delete(stop);
          send();
        }, wait);
        timers.add(stop);
      }
    }
    return { ok: true, form: "actions", supportSeq: null };
  };
  const carry = (c: FloodCandidate, decisionKey: string): boolean => {
    const result = carryOne(c, decisionKey);
    results.set(decisionKey, result);
    return result.ok;
  };

  const logged = (d: FloodDecision, replayed = false): RowsSourceDecision => ({
    decisionKey: d.decisionKey,
    row: d.candidate.row,
    situation: d.candidate.situation,
    claim: d.candidate.claim,
    move: d.candidate.move,
    points: d.candidate.points,
    outcome: replayed ? "replayed" : d.outcome,
    why: d.why,
    at: d.at,
    result: results.get(d.decisionKey) ?? null,
  });
  const observe = (e: EvidenceEntry) => {
    seenAll.push(e);
    const fired = triggers.readAll(e);
    let candidates = situations.observe(e);
    if (intro !== null) {
      const entered = fired.find((f) => f.trigger === "page-entered");
      if (entered !== undefined && "page" in entered) introPage = entered.page as string;
      const raised = intro.raiser.observe(e, { closes: intro.closes.observe(e), pageEntered: entered !== undefined, page: e.rung ?? introPage });
      // BR2 on this path: no ordinary statement card while the intro sequence is live on its page.
      candidates = [...candidates.filter((c) => !(intro.o.holds.has(c.row as string) && intro.raiser.live(c.page))), ...raised];
    }
    if (arc !== null) candidates = [...candidates, ...arc.raiser.observe(e, arc.closes.observe(e))];
    if (counter !== null) {
      const raised = counter.o.raiser.observe(e, counter.closes.observe(e));
      candidates = [...candidates, ...(intro !== null ? raised.filter((c) => !intro.raiser.live(c.page)) : raised)];
    }
    const { decisions, reoffer } = scheduler.observe(e, fired, [], candidates);
    for (const d of decisions) log.push(logged(d));
    // Held cards (D8 heldToNextEntry) come back at the page's next entry, raised again at that entry.
    scheduler.add(reoffer.map((c) => ({ ...c, triggerSeq: e.seq, at: e.at })));
  };
  const reschedule = () => {
    cancel?.();
    cancel = null;
    const t = scheduler.nextDue();
    if (t === null) return;
    cancel = opts.schedule(fire, Math.max(0, t - opts.now()));
  };
  function fire() {
    cancel = null;
    const t = scheduler.nextDue();
    if (t === null) return;
    if (t > opts.now()) return reschedule();
    if (opts.busy?.() === true) {
      cancel = opts.schedule(fire, BUSY_RETRY_MS);
      return;
    }
    carrying = true;
    try {
      for (const d of scheduler.deliver(t, carry)) log.push(logged(d));
    } finally {
      carrying = false;
    }
    while (queue.length > 0) {
      const e = queue.shift()!;
      watch(e);
      observe(e);
    }
    reschedule();
  }

  // At mount, the record so far is replayed: nothing is carried out again (a reload's deliveries are "replayed").
  for (const e of record.entries()) {
    const act = isFloodStudentAct(e);
    for (let t = scheduler.nextDue(); t !== null && (t < e.at || (!act && t <= e.at)); t = scheduler.nextDue()) {
      for (const d of scheduler.deliver(t)) log.push(logged(d, d.outcome === "delivered"));
    }
    observe(e);
  }
  const unsubscribe = record.subscribe((e) => {
    if (carrying) {
      queue.push(e);
      return;
    }
    watch(e);
    observe(e);
    reschedule();
  });
  reschedule();

  return {
    status: () => ({
      delivered: log.filter((d) => d.outcome === "delivered").length,
      refused: log.filter((d) => d.outcome === "refused").length,
      suppressed: log.filter((d) => d.outcome === "suppressed").length,
      pending: scheduler.pending().length,
    }),
    decisions: () => JSON.parse(JSON.stringify(log)) as RowsSourceDecision[],
    dispose() {
      unsubscribe();
      cancel?.();
      cancel = null;
      for (const stop of timers) stop();
      timers.clear();
    },
  };
}
