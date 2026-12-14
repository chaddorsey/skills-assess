// Plan 018, unit S2: the situations table as the flood chooser's source (the
// plan's S2: "the flood external takes its picks from S1 at T1's triggers
// instead of a recorded file, records each pick's situation, and carries it
// out through the single gate"). Mounted only by features/engine.ts
// mountFloodChooser, behind situations=1 (with claims=1, statements=1,
// facts=1 and tiers=1; docs/completion/018-S2.md, "How the switches combine").
//
// What it does, exactly:
//  - Every record entry, in order, goes to unit S1's scaffold
//    (flood-scheduler.ts createFloodScaffold: T1's scaffold trigger reader
//    `readAll`, the situations table, the scheduler).
//  - At mount, the entries already in the record are shown to the scaffold as
//    the offline replay shows them (replayFloodScaffold): a candidate that fell
//    due before an entry is decided before it, and nothing of it is carried out
//    again (a reload: decided "replayed", see Not verified in the note).
//  - After each entry, one timer (the injected `schedule`) is set for the
//    scaffold's `nextDue()`. When it fires, the scaffold delivers what is due
//    at that time, in its order and under its budget, and each delivered
//    candidate is carried out at once through the flood external's rule path
//    (flood.ts `carryRule`): a card move as an intent with no words; a pointing
//    move as lookAt + pointAt at the candidate's first display (an anchor, or
//    a region) through the single gate as source `rules`. A pick refused by its
//    check or by the page's rules is ONE `action-rejected` (flood.ts) and does
//    not use the visit's budget (flood-scheduler.ts `deliver(at, carry)`).
//  - A row that names no claim (R-slider, R-first-run) needs one for the
//    menu's check: the first claim within reach on the page now (the order of
//    reach's `withinReach`, the claims file's) whose path needs the affordance pointed at (R-slider: the time
//    slider; R-first-run: any claim, the move's scope is any-claim). With none
//    the pick names no claim and is refused (`pick-not-within-reach`).
//  - The situation of a pick is in the record: a card's `support` carries
//    `decisionKey` "<row>:<triggerSeq>"; a refusal's `action-rejected` carries
//    it in `action.decisionKey`. A pointing move writes no support (as a model
//    proposal's actions form; a flood display is not a SupportEntry target
//    until plan 018 L2), so its situation is the scaffold's, re-derived from
//    the record (the scaffold is deterministic on the record) and on the debug
//    handle (`decisions()`).
//  - Plan 018, unit L2: with the option `ladder` (features/engine.ts: only with
//    flood-ladder=1), a pointing row whose display is a flood ladder target
//    (R-display, R-slider; engine/ladder/flood-targets.ts) is carried as a pick
//    of that target's move `ladder:flood-<affordance>` with the intent
//    { name: "notice", target: "flood-<affordance>", rung: 1 } (D10: the ladder
//    rows' rule channel), so the flood ladder climbs from rung 1 (look) to 3
//    and writes a support per rung; its first support carries the decisionKey.
//    A point at anything else (R-first-run's Start, a display with no ladder
//    target) stays lookAt + pointAt, and the flood external adds the ring.
//  - Plan 018, unit RC1: with the option `resources` (features/engine.ts: only
//    with resources=1, from features/resources.ts), the page's resource offers
//    are R-resource candidates of the scaffold (flood-scheduler.ts, "RESOURCE
//    OFFERS"), and a delivered one is carried out by the page's presenter
//    (`present`: the card arrives in the tray and Hazbot points at it, wordless)
//    instead of the flood external. `connect()` is called once, at creation, so
//    the page knows its offers are scheduled here.
//  - Plan 018, unit FS1: with the option `signPoseable` (features/engine.ts:
//    only when the card poses through a sibling, signs=1 with a family), the
//    situations get it (D7's second half), so an R-card with an approved sign
//    pair is the move pose:sibling-sign, carried as an intent as any card move.
//  - Plan 018, unit FT2: with the option `triadPoseable` (features/engine.ts: only with triads=1 and a family, from
//    the flood card's triad poser), the situations raise R-triad (flood-situations.ts FLOOD_TRIAD_ROW), carried as a
//    pick of pose:triad on the triad's target with the intent of a card posing, its triad in the rule's `meta.triad`
//    (flood.ts carryRule). Its decision key is "R-triad:<triggerSeq>:<triad>".
//  - Plan 020, unit PW1: with the option `prove` (features/engine.ts: only with prove=1 and the "Prove me wrong" card
//    mounted, features/prove.ts), the situations raise R-prove (flood-situations.ts FLOOD_PROVE_ROW) for the
//    counterclaims the card says it can pose (`prove.poseable`), and a delivered one is carried out by the card
//    (`prove.present`: the support, the posing and the card at the bottom right) instead of the flood external. Its
//    decision key is "R-prove:<triggerSeq>:<claim>".
//  - Plan 021, unit OX4: with the option `questionPoint` (features/engine.ts: only on the open page's view with
//    question=1), the situations raise R-question (flood-situations.ts FLOOD_QUESTION_ROW) and a delivered one is
//    carried by the page (`questionPoint.present`: Hazbot looks and points at the question field, wordless). With
//    `continuesVisit`, a map switch continues the open page's visit for the cap (flood-scheduler.ts).
//  - Plan 020, unit FD1: with the option `fade` (features/engine.ts: only with fade=1, in no profile), the scheduler
//    suppresses an R-card whose claim a starter the student holds covers ("the student's own claim covers it";
//    flood-scheduler.ts option `fade`, flood-fade.ts; docs/completion/020-FD1.md).
//  - Plan 030, unit U8: with the option `intro` (features/engine.ts: only with intro=1, its requirements met), the
//    situations raise the intro rows (flood-situations.ts FLOOD_INTRO_*_ROW) over the page's intro rows, and a delivered
//    one is carried out by the page's intro presenter (`intro.present`: the wordless point at Start or at "Save this
//    run", or the intro triad chosen by the saved run; features/intro-sequence.ts) instead of the flood external.
// Pure (the engine/external rule): no DOM, no clock, no timer of its own; the
// caller gives `schedule` and `now`.
import { FLOOD_AFFORDANCES, FLOOD_CLAIM_AFFORDANCES, type EvidenceEntry, type MenuPick } from "@hazbot/contracts";
import { floodLadderTargetId } from "../ladder/flood-targets";
import { floodFadeCovers } from "./flood-fade";
import { FLOOD_POSING_RUNG, FLOOD_RULE_CARD_MOVES, floodPosingIntent, type FloodExternal, type FloodRuleResult } from "./flood";
import { createFloodScaffold, type FloodCarry, type FloodDecision, type FloodResourceOffers, type FloodScaffoldDriverOptions } from "./flood-scheduler";
import { isArcRow, isFloodStudentAct, isIntroRow, type FloodArcSituations, type FloodCandidate, type FloodIntroSituations, type FloodScaffoldDecisionsInput } from "./flood-situations";

export interface FloodSituationsSourceOptions {
  readonly record: {
    entries(): readonly EvidenceEntry[];
    subscribe(listener: (entry: EvidenceEntry) => void): () => void;
  };
  readonly external: Pick<FloodExternal, "carryRule" | "snapshot">;
  // Sets a timer; returns its cancel. (features/engine.ts: window.setTimeout.)
  schedule(fn: () => void, ms: number): () => void;
  // The record's clock (features/engine.ts: Date.now, as the record's own `at`).
  now(): number;
  readonly decisions?: FloodScaffoldDecisionsInput;
  // flood-scheduler.ts FloodSchedulerOptions (default false: a refused pick uses no budget).
  readonly refusedUsesBudget?: boolean;
  // Plan 018, L2: pointing rows on a flood ladder target start the flood ladder (flood-ladder=1). Default false.
  readonly ladder?: boolean;
  // Plan 018, RC1: the page's resource offers and their presenter (resources=1). Absent: none.
  readonly resources?: FloodResourcePresenter;
  // Plan 018, FS1: whether a sibling sign can be posed on the page (D7's second half; flood-situations.ts). Default:
  // never (features/engine.ts passes it only when the card poses through a sibling: signs=1 with a family).
  readonly signPoseable?: (page: string) => boolean;
  // Plan 018, FT2: whether a triad can come up on the page (flood-situations.ts). Default: never.
  readonly triadPoseable?: (page: string, triad: string) => boolean;
  // Plan 020, PW1: the "Prove me wrong" card (prove=1). Absent: no counterclaim is raised.
  readonly prove?: FloodProvePresenter;
  // Plan 020, FD1: fading the pushes (fade=1): an R-card for a claim a starter the student holds covers is suppressed
  // (flood-scheduler.ts option `fade`, with flood-fade.ts floodFadeCovers). Default false.
  readonly fade?: boolean;
  // Plan 021, unit OX4 (OX-D2 (b)): the open page's question field, whose presenter points at it (R-question). Absent:
  // no question point is raised.
  readonly questionPoint?: FloodQuestionPresenter;
  // Plan 021, unit OX4 (OX-D6 (c)): a map switch continues the open page's visit (open-hazbot.ts floodOpenMapSwitch).
  readonly continuesVisit?: (e: EvidenceEntry) => boolean;
  // Plan 021, unit OX4 (with OX5's measurement): a companion's span read as a run (flood-scheduler.ts companionSpans).
  readonly companionSpans?: boolean;
  // Plan 030, unit U8: the intro sequence (intro=1): the situations' intro option and the page's presenter. Absent: none.
  readonly intro?: FloodIntroPresenter;
  // Plan 030 Part C: the arc (intro=1): the situations' arc option and the page's presenter (features/arc.ts). Absent: none.
  readonly arc?: FloodArcPresenter;
  // Plan 031 iteration 2, I2-T2 (docs/completion/031-T.md): whether the page is busy now (a page tour waits or plays, the
  // opening or a re-opened deck is up: main.ts `busyOf`). While it is, nothing due is delivered: the delivery waits,
  // checked again every BUSY_RETRY_MS, so no situation (flood's R-first-run point at Start, raised by the opening's
  // answers, was measured ringing Start in the middle of the a1p7 tour) acts during a tour. Absent: never busy, as before.
  readonly busy?: () => boolean;
  // Tests only: the scaffold's facts functions.
  readonly scaffold?: Omit<FloodScaffoldDriverOptions, "decisions" | "refusedUsesBudget">;
}

// Plan 031 iteration 2, I2-T2: how often a delivery held by a busy page is tried again.
export const BUSY_RETRY_MS = 500;

// Plan 018, unit RC1: the page's resource offers (features/resources.ts), scheduled here.
export interface FloodResourcePresenter extends FloodResourceOffers {
  // Called once when this source is created: the page's offers are now scheduled by the scaffold.
  connect(): void;
  // Carries a delivered offer out (the card into the tray, Hazbot's point); false when it could not be shown.
  present(offer: string, decisionKey: string): boolean;
}

// Plan 020, unit PW1: the "Prove me wrong" card (features/prove.ts), as the scaffold reads it.
export interface FloodProvePresenter {
  // Whether counterclaim `claim` can be put in the card on `page` (its lasting checks; the situations' provePoseable).
  poseable(page: string, claim: string): boolean;
  // Carries a delivered counterclaim out (the support, the posing, the card); false when it could not be shown now.
  present(claim: string, decisionKey: string): boolean;
}

// Plan 021, unit OX4: the open page's question field (features/question-point.ts), as the scaffold reads it.
export interface FloodQuestionPresenter {
  // Hazbot looks and points at the question field, wordless; false when the field is not on the page now.
  present(decisionKey: string): boolean;
}

// Plan 030 Part C: the arc as the scaffold reads it (features/arc.ts createArcPresenter).
export interface FloodArcPresenter {
  readonly situations: FloodArcSituations;
  // Carries a delivered arc point out (a wordless look and point at `anchor`); false when its control is not shown now.
  // Plan 030 EA: `statement` (the rows path's R-adapt): the point only on that statement's card. Flood passes none.
  present(row: "R-adapt" | "R-author", decisionKey: string, anchor: string, statement?: string | null): boolean;
}

// Plan 030, unit U8: the intro sequence as the scaffold reads it (features/intro-sequence.ts createIntroPresenter).
export interface FloodIntroPresenter {
  readonly situations: FloodIntroSituations;
  // Carries a delivered intro candidate out; false when it could not be shown now.
  // Plan 030 round 3: `point`, the anchor a nudge's candidate names (its `points[0]`: R-intro-runs may point at a
  // prescribed setting after a run that flooded nothing, the owner's R2-Q3).
  present(row: "R-intro-runs" | "R-intro-save" | "R-intro-triad", decisionKey: string, point?: string): boolean;
}

// One decision as the debug handle and the inspector show it: ids, closed words and numbers only.
export interface FloodSourceDecision {
  readonly decisionKey: string;
  readonly row: string;
  readonly situation: string;
  readonly claim: string | null;
  readonly move: string;
  // Plan 018, RC1: the resource offer of an R-resource decision.
  readonly resource?: string;
  // Plan 018, FT2: the triad of an R-triad decision.
  readonly triad?: string;
  readonly outcome: FloodDecision["outcome"] | "replayed";
  readonly why: string | null;
  readonly at: number;
  // What carrying it out gave: the support's seq for a card, the number of actions dispatched, or the refusal's reason.
  readonly result: { readonly ok: true; readonly supportSeq?: number; readonly dispatched?: number } | { readonly ok: false; readonly reason: string } | null;
}

export interface FloodSituationsSourceStatus {
  readonly delivered: number;
  readonly refused: number;
  readonly suppressed: number;
  readonly pending: number;
}

export interface FloodSituationsSource {
  status(): FloodSituationsSourceStatus;
  decisions(): readonly FloodSourceDecision[];
  dispose(): void;
}

type Proposal = { readonly pick: MenuPick; readonly intent?: unknown; readonly actions?: readonly unknown[] };

// The action target of a candidate's point: an affordance's first anchor, else its first region; an id that is no
// affordance is an anchor id (R-first-run's "start-stop-button", FLOOD_FIRST_RUN_TARGET), checked by the validator.
function targetOf(affordance: string): unknown {
  const a = FLOOD_AFFORDANCES.find((x) => x.id === affordance);
  if (a === undefined) return { kind: "anchor", id: affordance };
  const anchor = a.targets.find((t) => t.kind === "anchor");
  if (anchor !== undefined && anchor.kind === "anchor") return { kind: "anchor", id: anchor.id };
  const region = a.targets.find((t) => t.kind === "region");
  if (region !== undefined && region.kind === "region") return { kind: "region", region: { name: region.name } };
  return null;
}

export function createFloodSituationsSource(opts: FloodSituationsSourceOptions): FloodSituationsSource {
  const { record, external } = opts;
  const scaffold = createFloodScaffold({
    ...(opts.scaffold ?? {}),
    ...(opts.decisions ? { decisions: opts.decisions } : {}),
    ...(opts.refusedUsesBudget !== undefined ? { refusedUsesBudget: opts.refusedUsesBudget } : {}),
    ...(opts.resources !== undefined ? { resources: opts.resources } : {}),
    ...(opts.signPoseable ? { signPoseable: opts.signPoseable } : {}),
    ...(opts.triadPoseable ? { triadPoseable: opts.triadPoseable } : {}),
    // Plan 020, PW1: only with the card (prove=1).
    ...(opts.prove !== undefined ? { provePoseable: (p: string, claim: string) => opts.prove!.poseable(p, claim) } : {}),
    // Plan 020, FD1: only with fade=1.
    ...(opts.fade === true ? { fade: floodFadeCovers } : {}),
    // Plan 021, OX4: only on the open page's view.
    ...(opts.questionPoint !== undefined ? { questionPoint: true } : {}),
    ...(opts.continuesVisit !== undefined ? { continuesVisit: opts.continuesVisit } : {}),
    ...(opts.companionSpans === true ? { companionSpans: true } : {}),
    // Plan 030, U8: only with intro=1.
    ...(opts.intro !== undefined ? { intro: opts.intro.situations } : {}),
    // Plan 030 Part C: only with intro=1.
    ...(opts.arc !== undefined ? { arc: opts.arc.situations } : {}),
  });
  opts.resources?.connect();
  const log: FloodSourceDecision[] = [];
  const results = new Map<string, FloodRuleResult>();
  let cancel: (() => void) | null = null;
  let carrying = false;
  const queue: EvidenceEntry[] = [];

  // The claim a claimless row's pick names (see the header).
  const claimFor = (c: FloodCandidate): string => {
    if (c.claim !== null) return c.claim;
    const reach = external.snapshot([]).claims?.reach;
    if (!reach) return "";
    const within = reach.withinReach;
    const needs = c.row === "R-slider" ? "time-slider" : null;
    const hit = within.find((id) => needs === null || (FLOOD_CLAIM_AFFORDANCES.find((x) => x.claim === id)?.needs ?? []).some((n) => n.affordance === needs));
    return hit ?? "";
  };

  const proposalOf = (c: FloodCandidate): Proposal => {
    const claim = claimFor(c);
    const pick = { claim, move: c.move };
    // Plan 018, FT2: a triad is carried as a card posing's intent on its target.
    if (FLOOD_RULE_CARD_MOVES.includes(c.move) || c.row === "R-triad") return { pick, intent: { name: floodPosingIntent(claim), target: claim, rung: FLOOD_POSING_RUNG } };
    // Plan 018, L2: the display's ladder target, when the ladder is on and the row points with attend:hazbot.
    if (opts.ladder === true && c.move === "attend:hazbot") {
      const lt = c.points.map(floodLadderTargetId).find((t) => t !== null) ?? null;
      if (lt !== null) return { pick: { claim, move: `ladder:${lt}` }, intent: { name: "notice", target: lt, rung: 1 } };
    }
    const target = c.points.map(targetOf).find((t) => t !== null) ?? null;
    return { pick, actions: target === null ? [] : [{ type: "lookAt", target }, { type: "pointAt", target }] };
  };

  const carry: FloodCarry = (c, decisionKey) => {
    // Plan 018, RC1: a resource offer is the page's to present, not the flood external's.
    if (c.row === "R-resource") return opts.resources !== undefined && c.resource !== undefined && opts.resources.present(c.resource, decisionKey);
    // Plan 020, PW1: a counterclaim is the card's to put up.
    if (c.row === "R-prove") return opts.prove !== undefined && c.claim !== null && opts.prove.present(c.claim, decisionKey);
    // Plan 021, OX4: the question point is the page's to carry (Hazbot at the question field, wordless).
    if (c.row === "R-question") return opts.questionPoint !== undefined && opts.questionPoint.present(decisionKey);
    // Plan 030, U8: the intro rows are the page's intro presenter's to carry.
    if (isIntroRow(c.row)) return opts.intro !== undefined && opts.intro.present(c.row as "R-intro-runs" | "R-intro-save" | "R-intro-triad", decisionKey, c.points[0]);
    // Plan 030 Part C: the arc's points are the page's arc presenter's to carry.
    if (isArcRow(c.row)) return opts.arc !== undefined && c.points[0] !== undefined && opts.arc.present(c.row as "R-adapt" | "R-author", decisionKey, c.points[0]);
    const result = external.carryRule(proposalOf(c), { decisionKey, check: c.check, moment: c.moment, ...(c.triad !== undefined ? { triad: c.triad } : {}) });
    results.set(decisionKey + "|" + (c.claim ?? ""), result);
    return result.ok;
  };

  const logged = (d: FloodDecision, replayed = false): FloodSourceDecision => {
    const r = results.get(d.decisionKey + "|" + (d.candidate.claim ?? ""));
    return {
      decisionKey: d.decisionKey,
      row: d.candidate.row,
      situation: d.candidate.situation,
      claim: d.candidate.claim,
      move: d.candidate.move,
      ...(d.candidate.resource !== undefined ? { resource: d.candidate.resource } : {}),
      ...(d.candidate.triad !== undefined ? { triad: d.candidate.triad } : {}),
      outcome: replayed ? "replayed" : d.outcome,
      why: d.why,
      at: d.at,
      result:
        r === undefined
          ? null
          : r.ok
            ? r.form === "intent" || r.form === "sign" || r.form === "triad"
              ? { ok: true, supportSeq: r.supportSeq }
              : r.form === "ladder"
                ? { ok: true, ...(r.supportSeq !== null ? { supportSeq: r.supportSeq } : {}) }
                : { ok: true, dispatched: r.dispatched }
            : { ok: false, reason: r.reason },
    };
  };

  const observe = (e: EvidenceEntry) => {
    const step = scaffold.observe(e);
    for (const d of step.decisions) log.push(logged(d));
  };

  const reschedule = () => {
    cancel?.();
    cancel = null;
    const t = scaffold.nextDue();
    if (t === null) return;
    cancel = opts.schedule(fire, Math.max(0, t - opts.now()));
  };

  function fire() {
    cancel = null;
    const t = scaffold.nextDue();
    if (t === null) return;
    if (t > opts.now()) return reschedule();
    if (opts.busy?.() === true) {
      cancel = opts.schedule(fire, BUSY_RETRY_MS);
      return;
    }
    carrying = true;
    try {
      for (const d of scaffold.deliver(t, carry)) log.push(logged(d));
    } finally {
      carrying = false;
    }
    // What carrying out appended (supports, posings, actions, refusals, uptakes), in record order.
    while (queue.length > 0) observe(queue.shift()!);
    reschedule();
  }

  // The record so far, as the offline replay reads it; nothing is carried out again.
  for (const e of record.entries()) {
    const act = isFloodStudentAct(e);
    for (let t = scaffold.nextDue(); t !== null && (t < e.at || (!act && t <= e.at)); t = scaffold.nextDue()) {
      for (const d of scaffold.deliver(t)) log.push(logged(d, d.outcome === "delivered"));
    }
    observe(e);
  }
  const unsubscribe = record.subscribe((e) => {
    if (carrying) {
      queue.push(e);
      return;
    }
    observe(e);
    reschedule();
  });
  reschedule();

  return {
    status: () => ({
      delivered: log.filter((d) => d.outcome === "delivered").length,
      refused: log.filter((d) => d.outcome === "refused").length,
      suppressed: log.filter((d) => d.outcome === "suppressed").length,
      pending: scaffold.pending().length,
    }),
    decisions: () => JSON.parse(JSON.stringify(log)) as FloodSourceDecision[],
    dispose() {
      unsubscribe();
      cancel?.();
      cancel = null;
    },
  };
}
