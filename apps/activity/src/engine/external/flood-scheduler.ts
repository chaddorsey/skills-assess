// Plan 018, unit S1: the flood scheduler. It takes the situations table's
// candidates (flood-situations.ts) and decides which are delivered, under the
// budget (design section 7; the owner's D4, approved with E2's numbers): at
// most `maxMoves` engine moves per page visit (2), at most `maxCards` of them
// a card (1), `quietMs` (20 s) with no student act before any move, no card
// while a run is in progress (D8: a run paused past the peak lets a card
// through), and a wordless point dropped if the student does the thing first.
// Pure: no DOM, no clock, no timer. Every time is an entry's `at`, or a due
// time this module computed from them: the caller asks `nextDue()` and calls
// `deliver(at)` with that value (unit S2 sets its own timer for it; an
// offline replay calls it before the next entry, `replayFloodScaffold`).
// Nothing here writes words.
//
// Exactly:
//  - A candidate is PENDING from the entry that raised it until it is
//    delivered or suppressed. Its due time is the latest of: its `at`; the
//    last student act seen + quietMs (at entry, the visit's start counts as
//    the last act, as E2's harness has it); and, for a card, the `at` of the
//    entry at which the page's run stopped blocking cards. A card has no due
//    time while blocked: a run running; or a run open (paused, or left open)
//    that was not paused past the peak (D8 `pausedPastPeak`; its alternative
//    `false` blocks a card for as long as a run is open, C4).
//  - `deliver(at)` takes every pending candidate due at or before `at`, in
//    D5's order: "priority" = the row's priority (revisit, card, S2, S4, S1,
//    P0), then due time, then the order raised; "first-come" = due time, then
//    `at`, then row id. Each is delivered unless the visit already has
//    maxMoves deliveries ("budget: two moves already this visit") or it is a
//    card and the visit has maxCards ("budget: one card already this visit").
//    An offline replay calls deliver at one due time at a time, so the
//    priority order decides only among candidates due at the same time (an
//    online scheduler cannot know which candidates a visit will raise later;
//    E2's priority variant sorted a whole visit's candidates with hindsight).
//  - A point is dropped before delivery when the student does it first
//    (row.dropWhen): "run-started" for R-slider and R-first-run; "looked"
//    for R-display (a student's SidePanelTabChanged naming one of the
//    candidate's displays, a TimeSliderChanged, or a MapLayerChanged when the
//    displays include "maps").
//  - At a leave (`page-left`), every pending candidate of the page is
//    suppressed ("no quiet moment before the student left"), except a card
//    blocked by an open run: with D8 `heldToNextEntry` it is HELD for that
//    page ("held: offered at the next entry") and handed back at the next
//    `page-entered` of that page, with that entry's `at`; without it,
//    "a run in progress until the student left".
//  - D4 `promptsCount` (the alternative): each `stance-given` uses one of the
//    visit's moves.
//  - A moment that falls inside the quiet interval is NOT refused: the
//    candidate stays pending and is delivered when the interval has passed,
//    unless the budget is spent, the student does the thing first, a card is
//    blocked, or the student leaves first. (The open question in
//    docs/completion/HANDOFF-2026-12-05.md, "Open faults", is about a
//    proposal from the recorded or model proposer arriving inside wildfire's
//    quiet interval; it is not decided here.)
// The decision key of a delivered move is "<row>:<triggerSeq>" (wildfire's
// policy form, contracts SupportEntry.decisionKey).
//
// Plan 018, unit S2: `deliver(at, carry)`. Without `carry` (S1's tests, the
// offline replay `replayFloodScaffold`, unit H2) nothing changes. With it, the
// page carries each candidate out at the moment it is delivered (after the
// budget checks, in the same order): `carry` returns true when the pick passed
// its check and the page's rules and was carried out, false when it was
// refused (the page recorded one `action-rejected`). A refused candidate is
// decided "refused" and does NOT use the visit's budget, so the next due
// candidate may still be delivered: a refusal is no move the student saw
// (docs/completion/018-S2.md, departure 1; the alternative, counting it, is
// the option `refusedUsesBudget`).
//
// Plan 018, unit RC1 (the plan's "Amendment 2026-12-06 (resource cards:
// placement and budget; unit RC1)"): RESOURCE OFFERS as candidates. When the
// page hands the scaffold its resource offers (`createFloodScaffold`'s option
// `resources`, FloodResourceOffers: resources=1 with situations=1), each offer
// that falls due at an entry (a card arriving in the tray, the "about this
// model" note when it is relevant; features/resources.ts decides when) becomes
// a candidate of row R-resource (flood-situations.ts FLOOD_RESOURCE_ROW):
//  - it is an engine move: it counts against the visit's maxMoves and waits
//    out quietMs like any move;
//  - it waits while a run blocks a card (never during a run; D8's pause past
//    the peak lets it through as it lets a card), but it is never a card: it
//    never takes maxCards and is never held to the next entry (at a leave it is
//    suppressed, "a run in progress until the student left" when a run still
//    blocked it);
//  - its own limit `maxResources` per visit (option, default 1):
//    "budget: one resource offer already this visit";
//  - when a statement card and a resource offer are due at once, the card goes
//    first: priority 7 (after every row), and in D5's "first-come" order a
//    resource sorts after every other candidate due at the same time.
// Its decision key is "R-resource:<triggerSeq>:<offer>" (two offers can fall
// due at one entry). Without the option nothing here changes.
//
// Plan 018, unit RC2 (the plan's amendment "(owner's answers on triad pages,
// budget, re-pin, recurrence, tray polish; units FT2, RC2)", answer 2, the
// owner: "Yes"): a resource offer NO LONGER COUNTS AGAINST maxMoves. It is not
// suppressed by "budget: two moves already this visit" and its delivery uses
// none of the visit's moves, so the statement moves are delivered exactly as
// without resource offers. It keeps everything else above: its own limit
// maxResources (1 per visit), quietMs, never during a run, never maxCards, and
// a statement card due at the same time goes first. RC1's rule (an engine move
// under maxMoves) is kept as the option `resourcesUseMoves` (default false).
//
// Plan 018, unit FT2: a TRIAD (row R-triad, flood-situations.ts FLOOD_TRIAD_ROW) is a card under the budget (one
// card a visit, the quiet interval, priority 2) that is NEVER delivered while a run is open, not even paused past the
// peak (the owner's T8, "never raised during a run"; the triad poser refuses an open run): it waits until the run
// has ended or been cut (due no earlier than that entry's `at`), and at a leave with a run open it is held as a card
// (D8). Its decision key is "R-triad:<triggerSeq>:<triad>" (two triads can be raised at one entry).
//
// Plan 018, unit SC1 (the plan's amendment "(triad timing; unit SC1: triad timing, G1-6, G1-13)"; the owner, verbatim:
// "yes, make both changes"; docs/completion/018-SC1.md), replacing FT2's timing above:
//  - a triad is due at a pause past the peak EXACTLY as a card is (D8 `pausedPastPeak`): it is blocked while a run is
//    running, or open and not paused past the peak, and due no earlier than the entry at which the run stopped
//    blocking cards; at a leave with a run still blocking it, it is held as a card (D8). The owner's T8 ("never
//    during a run") is read as never while the run is playing. FT2's rule (blocked by any open run, due no earlier
//    than the run's close) is kept as the option `triadWaitsForClose` (default false);
//  - a triad goes AHEAD of a plain card when both are due for the visit's one card: in D5's "priority" order a triad
//    sorts between R-revisit (1) and R-card (2) (FLOOD_TRIAD_ROW keeps its priority 2 as data); in "first-come" a
//    triad sorts first among the candidates due at the same time.
import type { EvidenceEntry } from "@hazbot/contracts";
import { createFloodTriggerReader, type FloodScaffoldOptions, type FloodTriggerFired } from "./flood-triggers";
import {
  createFloodSituations,
  floodScaffoldDecisions,
  isFloodStudentAct,
  rowOf,
  type FloodCandidate,
  type FloodScaffoldDecisions,
  type FloodScaffoldDecisionsInput,
  type FloodSituationFact,
  type FloodSituationRow,
  type FloodSituationsOptions,
} from "./flood-situations";

export type FloodSuppression =
  | "budget: two moves already this visit"
  | "budget: one card already this visit"
  | "did it unaided first (a run started)"
  | "did it unaided first (looked)"
  | "no quiet moment before the student left"
  | "a run in progress until the student left"
  | "held: offered at the next entry"
  // Plan 018, unit RC1.
  | "budget: one resource offer already this visit";

export interface FloodDecision {
  readonly candidate: FloodCandidate;
  // "refused" (unit S2): delivered by the budget, then refused by its pick check or the page's rules.
  readonly outcome: "delivered" | "suppressed" | "refused";
  readonly why: FloodSuppression | null;
  // The time the decision was taken (an entry's `at`, or a due time).
  readonly at: number;
  readonly decisionKey: string;
}

export interface FloodScheduler {
  // Show the scheduler an entry, the triggers it fired, and the candidates the situations raised at
  // it (`early` before the entry's own triggers, `candidates` after). Returns the decisions the
  // entry caused (drops and leaves), and the cards held at a leave that the entry's
  // `page-entered` hands back (the caller passes them through FloodSituations.reoffer and then to
  // `add`).
  observe(e: EvidenceEntry, fired: readonly FloodTriggerFired[], early: readonly FloodCandidate[], candidates: readonly FloodCandidate[]): { readonly decisions: readonly FloodDecision[]; readonly reoffer: readonly FloodCandidate[] };
  add(candidates: readonly FloodCandidate[]): void;
  // The earliest due time of a pending candidate, or null.
  nextDue(): number | null;
  deliver(at: number, carry?: FloodCarry): readonly FloodDecision[];
  pending(): readonly FloodCandidate[];
}

// Plan 018, unit S2: carries a delivered candidate out on the page; true when it was, false when it was refused.
export type FloodCarry = (candidate: FloodCandidate, decisionKey: string) => boolean;

// Plan 018, unit S2: options of the scheduler beyond the owner's decisions.
export interface FloodSchedulerOptions {
  // A refused candidate uses the visit's budget as a delivered one does (E2's harness counts a
  // refused move against the budget). Default false.
  readonly refusedUsesBudget?: boolean;
  // Plan 018, unit RC1: at most this many resource offers delivered per page visit. Default 1.
  readonly maxResources?: number;
  // Plan 018, unit RC2: RC1's rule, a resource offer counted against the visit's maxMoves (it is suppressed by
  // "budget: two moves already this visit" and its delivery uses one of the moves). Default false (the owner's
  // answer 2 of 2026-12-06: resource offers do not count against maxMoves).
  readonly resourcesUseMoves?: boolean;
  // Plan 018, unit SC1: FT2's triad timing, a triad blocked by any open run (even paused past the peak) and due no
  // earlier than the run's close. Default false (the owner's "yes, make both changes": a triad is due as a card is).
  readonly triadWaitsForClose?: boolean;
  // Plan 019, unit F4: the curriculum's rows, read for each candidate's priority and what drops it (a row not among
  // them, and every row when absent, is read from flood's table, `rowOf`, exactly as before). Wildfire's situations
  // (wildfire-situations.ts) give the wildfire curriculum's rows; flood's callers give none.
  readonly rows?: readonly FloodSituationRow[];
}

// Plan 018, unit RC1: the page's resource offers (features/resources.ts). `observe` is shown every
// entry the scaffold is shown, in order, and returns the ids of the offers that fall due at it
// (each becomes an R-resource candidate on the visit's page).
export interface FloodResourceOffers {
  observe(e: EvidenceEntry): readonly string[];
}

const isResource = (c: FloodCandidate): boolean => c.row === "R-resource";

interface Pending {
  readonly c: FloodCandidate;
  readonly order: number;
}

export function createFloodScheduler(decisions: FloodScaffoldDecisionsInput = {}, options: FloodSchedulerOptions = {}): FloodScheduler {
  const dec: FloodScaffoldDecisions = floodScaffoldDecisions(decisions);
  const refusedUsesBudget = options.refusedUsesBudget === true;
  const maxResources = options.maxResources ?? 1;
  const resourcesUseMoves = options.resourcesUseMoves === true;
  const triadWaitsForClose = options.triadWaitsForClose === true;
  // Plan 019, unit F4: the row of a candidate (the given rows first; flood's table otherwise, as before).
  const rows = options.rows;
  const rowFor = (id: FloodCandidate["row"]): FloodSituationRow => rows?.find((r) => r.id === id) ?? rowOf(id);
  // RC2: whether this candidate counts against (and uses) the visit's maxMoves.
  const usesMoves = (c: FloodCandidate): boolean => !isResource(c) || resourcesUseMoves;
  let page: string | null = null;
  let lastAct = 0;
  let delivered = 0;
  let cards = 0;
  let resources = 0;
  let pend: Pending[] = [];
  let order = 0;
  const held = new Map<string, FloodCandidate[]>();
  // Per page: the open run, whether it is running, whether it was paused past the peak, and the
  // `at` at which cards were last unblocked.
  const run = new Map<string, { open: boolean; running: boolean; pastPeak: boolean; unblockedAt: number; closedAt: number }>();
  const runOf = (p: string) => run.get(p) ?? run.set(p, { open: false, running: false, pastPeak: false, unblockedAt: 0, closedAt: 0 }).get(p)!;
  const blockedPage = (p: string): boolean => {
    const r = runOf(p);
    if (r.running) return true;
    return r.open && !(dec.d8.pausedPastPeak && r.pastPeak);
  };
  // Plan 018 FT2: a triad is blocked by any open run. SC1: only with `triadWaitsForClose`; otherwise as a card (D8).
  const isTriad = (c: FloodCandidate): boolean => c.row === "R-triad";
  const strictTriad = (c: FloodCandidate): boolean => triadWaitsForClose && isTriad(c);
  const blockedFor = (c: FloodCandidate): boolean => (strictTriad(c) ? runOf(c.page).open : blockedPage(c.page));
  // Plan 018 SC1: the order among candidates due together; a triad ahead of a plain card (between R-revisit and R-card).
  const rank = (c: FloodCandidate): number => (isTriad(c) ? 1.5 : rowFor(c.row).priority);
  const key = (c: FloodCandidate) =>
    isResource(c) ? `${c.row}:${c.triggerSeq}:${c.resource ?? ""}` : isTriad(c) ? `${c.row}:${c.triggerSeq}:${c.triad ?? ""}` : `${c.row}:${c.triggerSeq}`;
  // A card, or a resource offer (RC1): waits while a run blocks it.
  const waitsForRun = (c: FloodCandidate): boolean => c.card || isResource(c);
  const decide = (c: FloodCandidate, outcome: FloodDecision["outcome"], why: FloodSuppression | null, at: number): FloodDecision => ({ candidate: c, outcome, why, at, decisionKey: key(c) });

  const dueOf = (x: Pending): number | null => {
    if (waitsForRun(x.c) && blockedFor(x.c)) return null;
    let t = Math.max(x.c.at, lastAct + dec.d4.quietMs);
    if (waitsForRun(x.c)) t = Math.max(t, strictTriad(x.c) ? runOf(x.c.page).closedAt : runOf(x.c.page).unblockedAt);
    return t;
  };

  const add = (cs: readonly FloodCandidate[]) => {
    for (const c of cs) if (page !== null && c.page === page) pend.push({ c, order: order++ });
  };

  const observe = (e: EvidenceEntry, fired: readonly FloodTriggerFired[], early: readonly FloodCandidate[], candidates: readonly FloodCandidate[]) => {
    const out: FloodDecision[] = [];
    let reoffer: FloodCandidate[] = [];
    add(early);
    const p = e.rung ?? page;
    // Drops: the student did the thing first.
    if (p !== null && e.kind === "student-event" && e.actor === "student") {
      const started = fired.some((f) => f.trigger === "run-started");
      const value = (e.data as { value?: unknown } | null | undefined)?.value;
      pend = pend.filter((x) => {
        const drop = rowFor(x.c.row).dropWhen;
        if (drop === "run-started" && started) return out.push(decide(x.c, "suppressed", "did it unaided first (a run started)", e.at)), false;
        if (drop === "looked") {
          const looked = (e.name === "SidePanelTabChanged" && typeof value === "string" && x.c.points.includes(value)) || e.name === "TimeSliderChanged" || (e.name === "MapLayerChanged" && x.c.points.includes("maps"));
          if (looked) return out.push(decide(x.c, "suppressed", "did it unaided first (looked)", e.at)), false;
        }
        return true;
      });
    }
    for (const f of fired) {
      if (f.trigger === "page-left") {
        for (const x of pend) {
          if (x.c.card && blockedFor(x.c)) {
            if (dec.d8.heldToNextEntry) {
              (held.get(x.c.page) ?? held.set(x.c.page, []).get(x.c.page)!).push(x.c);
              out.push(decide(x.c, "suppressed", "held: offered at the next entry", e.at));
            } else out.push(decide(x.c, "suppressed", "a run in progress until the student left", e.at));
          } else if (isResource(x.c) && blockedFor(x.c)) out.push(decide(x.c, "suppressed", "a run in progress until the student left", e.at));
          else out.push(decide(x.c, "suppressed", "no quiet moment before the student left", e.at));
        }
        pend = [];
      } else if (f.trigger === "page-entered") {
        page = f.page;
        lastAct = e.at;
        delivered = 0;
        cards = 0;
        resources = 0;
        reoffer = held.get(f.page) ?? [];
        held.delete(f.page);
      }
    }
    // Run state, for cards.
    if (p !== null) {
      const r = runOf(p);
      const wasBlocked = blockedPage(p);
      for (const f of fired) {
        if (f.trigger === "run-started") Object.assign(r, { open: true, running: true, pastPeak: false });
        else if (f.trigger === "run-ended" || f.trigger === "run-cut") Object.assign(r, { open: false, running: false, pastPeak: false, closedAt: e.at });
        else if (f.trigger === "paused-past-peak") r.pastPeak = true;
      }
      if (e.kind === "student-event" && r.open && !fired.some((f) => f.trigger === "run-started")) {
        if (e.name === "SimulationStopped") r.running = false;
        else if (e.name === "SimulationStarted") r.running = true;
      }
      if (wasBlocked && !blockedPage(p)) r.unblockedAt = e.at;
      // D4's alternative: an interface prompt uses one of the visit's moves.
      if (dec.d4.promptsCount) delivered += fired.filter((f) => f.trigger === "stance-given").length;
    }
    if (isFloodStudentAct(e)) lastAct = Math.max(lastAct, e.at);
    add(candidates);
    return { decisions: out, reoffer };
  };

  const nextDue = (): number | null => {
    let best: number | null = null;
    for (const x of pend) {
      const t = dueOf(x);
      if (t !== null && (best === null || t < best)) best = t;
    }
    return best;
  };

  const deliver = (at: number, carry?: FloodCarry): FloodDecision[] => {
    const due = pend.map((x) => ({ x, t: dueOf(x) })).filter((d): d is { x: Pending; t: number } => d.t !== null && d.t <= at);
    if (dec.d5 === "priority") due.sort((a, b) => rank(a.x.c) - rank(b.x.c) || a.t - b.t || a.x.order - b.x.order);
    else due.sort((a, b) => a.t - b.t || Number(isResource(a.x.c)) - Number(isResource(b.x.c)) || Number(!isTriad(a.x.c)) - Number(!isTriad(b.x.c)) || a.x.c.at - b.x.c.at || a.x.c.row.localeCompare(b.x.c.row) || a.x.order - b.x.order);
    const out: FloodDecision[] = [];
    const taken = new Set<Pending>();
    for (const { x, t } of due) {
      taken.add(x);
      if (usesMoves(x.c) && delivered >= dec.d4.maxMoves) out.push(decide(x.c, "suppressed", "budget: two moves already this visit", t));
      else if (x.c.card && cards >= dec.d4.maxCards) out.push(decide(x.c, "suppressed", "budget: one card already this visit", t));
      else if (isResource(x.c) && resources >= maxResources) out.push(decide(x.c, "suppressed", "budget: one resource offer already this visit", t));
      else if (carry !== undefined && !carry(x.c, key(x.c))) {
        if (refusedUsesBudget) {
          if (usesMoves(x.c)) delivered++;
          if (x.c.card) cards++;
          if (isResource(x.c)) resources++;
        }
        out.push(decide(x.c, "refused", null, t));
      } else {
        if (usesMoves(x.c)) delivered++;
        if (x.c.card) cards++;
        if (isResource(x.c)) resources++;
        out.push(decide(x.c, "delivered", null, t));
      }
    }
    pend = pend.filter((x) => !taken.has(x));
    return out;
  };

  return { observe, add, nextDue, deliver, pending: () => pend.map((x) => x.c) };
}

// ---- The three together: the scaffold trigger reader (T1), the situations and the scheduler.

export interface FloodScaffoldStep {
  readonly fired: readonly FloodTriggerFired[];
  readonly candidates: readonly FloodCandidate[];
  readonly facts: readonly FloodSituationFact[];
  readonly decisions: readonly FloodDecision[];
}

export interface FloodScaffold {
  observe(e: EvidenceEntry): FloodScaffoldStep;
  nextDue(): number | null;
  deliver(at: number, carry?: FloodCarry): readonly FloodDecision[];
  pending(): readonly FloodCandidate[];
}

export interface FloodScaffoldDriverOptions extends FloodSituationsOptions, FloodSchedulerOptions {
  readonly seenEnough?: FloodScaffoldOptions["seenEnough"];
  // Plan 018, unit RC1: the page's resource offers, as R-resource candidates. Absent: none.
  readonly resources?: FloodResourceOffers;
}

export function createFloodScaffold(opts: FloodScaffoldDriverOptions = {}): FloodScaffold {
  const reader = createFloodTriggerReader({ scaffold: true, ...(opts.seenEnough ? { seenEnough: opts.seenEnough } : {}) });
  const situations = createFloodSituations(opts);
  const scheduler = createFloodScheduler(opts.decisions, {
    ...(opts.refusedUsesBudget === undefined ? {} : { refusedUsesBudget: opts.refusedUsesBudget }),
    ...(opts.maxResources === undefined ? {} : { maxResources: opts.maxResources }),
    ...(opts.resourcesUseMoves === undefined ? {} : { resourcesUseMoves: opts.resourcesUseMoves }),
    ...(opts.triadWaitsForClose === undefined ? {} : { triadWaitsForClose: opts.triadWaitsForClose }),
  });
  // Plan 018, unit RC1: the visit's page, for resource candidates (T1's page-entered).
  let page: string | null = null;
  const resourceCandidates = (e: EvidenceEntry): FloodCandidate[] => {
    if (opts.resources === undefined || page === null) return [];
    const row = rowOf("R-resource");
    return opts.resources.observe(e).map((offer) => ({
      row: row.id,
      situation: row.situation,
      folded: null,
      move: row.move,
      claim: null,
      page: page!,
      triggerSeq: e.seq,
      at: e.at,
      card: row.card,
      check: row.check,
      moment: null,
      points: [],
      signPair: null,
      resource: offer,
    }));
  };
  return {
    observe(e) {
      const fired = reader.readAll(e);
      for (const f of fired) if (f.trigger === "page-entered") page = f.page;
      const { early, candidates, facts } = situations.observe(e, fired);
      const resourced = resourceCandidates(e);
      const { decisions, reoffer } = scheduler.observe(e, fired, early, resourced.length === 0 ? candidates : [...candidates, ...resourced]);
      const again = situations.reoffer(reoffer, e);
      scheduler.add(again);
      return { fired, candidates: [...early, ...candidates, ...resourced, ...again], facts, decisions };
    },
    nextDue: () => scheduler.nextDue(),
    deliver: (at, carry) => scheduler.deliver(at, carry),
    pending: () => scheduler.pending(),
  };
}

// An offline replay of a whole record: before each entry, every candidate due before it (at or
// before it, for an entry that is not a student act) is delivered; then the entry is observed.
// Pending candidates at the end stay pending (the student is still on the page).
export function replayFloodScaffold(entries: readonly EvidenceEntry[], opts: FloodScaffoldDriverOptions = {}): { readonly decisions: readonly FloodDecision[]; readonly facts: readonly FloodSituationFact[]; readonly candidates: readonly FloodCandidate[]; readonly pending: readonly FloodCandidate[] } {
  const s = createFloodScaffold(opts);
  const decisions: FloodDecision[] = [];
  const facts: FloodSituationFact[] = [];
  const candidates: FloodCandidate[] = [];
  for (const e of entries) {
    const act = isFloodStudentAct(e);
    for (let t = s.nextDue(); t !== null && (t < e.at || (!act && t <= e.at)); t = s.nextDue()) decisions.push(...s.deliver(t));
    const step = s.observe(e);
    decisions.push(...step.decisions);
    facts.push(...step.facts);
    candidates.push(...step.candidates);
  }
  return { decisions, facts, candidates, pending: s.pending() };
}
