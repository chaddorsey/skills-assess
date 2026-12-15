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
//
// Plan 019, unit F4c (docs/completion/019-F4c.md): the option `holdOnQuiet` (default false; flood's callers do not set
// it, so flood is unchanged). It names no simulation. With it, a candidate the CARRIER refuses because the page's own
// quiet interval has not ended, and whose refusal says when that interval ends (the carrier returns
// `{ ok: false, retryAt }` instead of `false`, FloodCarryRefusal), is HELD and offered again once that time passes:
//  - the refusal is still decided "refused" (the carrier recorded its one refusal), with `heldUntil` = retryAt;
//  - ONE candidate is held at a time: a later quiet refusal (a later `deliver` call) replaces the hold; within one
//    `deliver` call the first held is kept (the candidate the scheduler's order put first, the one it would have
//    delivered had the interval been over);
//  - the held candidate is due at the latest of retryAt and its usual due time (the scheduler's quiet interval after
//    the last student act; a card waits while a run blocks it), and goes through the budget and the carrier again
//    like any pending candidate; its decision key is unchanged;
//  - the hold is dropped, with no decision, at a page change (`page-left` or `page-entered`), when a statement is
//    posed on the page (a `statement` entry without a response: another card was posed, by anyone), when the
//    student answers the held candidate's claim (`stance-given` naming it), when a card is delivered, and when the
//    caller's `holdRecheck` says the candidate is no longer eligible at the moment it falls due (checked before it is
//    carried again). A reload builds a new scheduler, so nothing is held across one.
// A carrier that never returns a FloodCarryRefusal (every flood caller) sees nothing of this.
//
// Plan 020, unit PA1 (the owner, 2026-12-08, verbatim: "one card per run yes. … Let page claims go before repeats for
// 4."; docs/completion/020-PA1.md):
//  - FIX 1, THE BUDGET PER RUN. With D4 `per: "run"` (flood's default since PA1; absent or "visit" = plan 018's rule
//    above, which wildfire and the Lab keep), the counts of maxMoves and maxCards start again at every `run-started`
//    on the visit's page (a run's Start; a resume after a pause is no Start), as well as at `page-entered`. So the
//    stretch from the entry to the first Start has its own budget, and each run, from its Start to the next Start or
//    the leave, has its own: at most maxMoves (2) moves and maxCards (1) card. Once a run has started on the visit the
//    suppressions read "budget: two moves already this run" / "budget: one card already this run" (before the first
//    Start, "... this visit" as before). A candidate is counted against the run in which it
//    is DELIVERED, not the run that raised it (a card raised by run 1 and still pending when run 2 starts waits out
//    run 2, D8, and then competes with run 2's candidates for run 2's one card). Unchanged: quietMs (the quiet
//    interval runs within a run as before), no card during a run (D8), the hold to the next entry, maxResources (per
//    VISIT), promptsCount (it uses a move of the current run), refusals costing nothing.
//  - THE VISIT CAP (the owner's follow-up, "3) yes -- per run and four"): with D4 `maxVisitMoves` (flood's default 4),
//    a visit delivers at most that many engine moves in all, counted as maxMoves counts them (usesMoves; a stance under
//    promptsCount too), whatever the runs. It is checked first: "budget: the visit's cap of moves already reached". It
//    is reset only at `page-entered`.
//    Merged with plan 020 PW1: a counterclaim (R-prove) is NOT under the visit cap, nor under the per-run budget: it
//    is no move of the budget (usesMoves is false for it) and has its own limit, maxProves (1 per visit). Best guess,
//    recorded in docs/completion/020-PA1.md; the alternative (R-prove counted under the cap) was rejected because the
//    owner gave it a budget of its own and its own timing (after the visit's last card, in the next quiet gap).
//    Own-first ordering does not reorder it: it is not a card, and its priority 8 keeps it last.
//  - OPTION (a) (merged with PW1; the orchestrator's best guess under the owner's "use your best guesses to proceed",
//    plan 020 on flood-engine): when the budget would deliver an R-card for claim C and an R-prove for C is pending and
//    due at that moment (its own timing, without the gap after the last card: never while a run is open, never before
//    the run's close), the R-card is suppressed "replaced by the counterclaim" and the counterclaim is carried in its
//    place, as the run's card: it uses the run's card and move, the visit's cap and the visit's one counterclaim. If
//    the page refuses the counterclaim, the R-card goes as before.
//  - FIX 4, OWN CLAIMS BEFORE REPEATS. With the option `claimOrder` (createFloodScaffold gives flood-situations.ts
//    floodClaimOrder unless `ownClaimsFirst: false`; wildfire's and the Lab's schedulers give none), in D5's
//    "priority" order, among the candidates due at one time, the CARDS come first (as the rows' priorities already
//    put them), and among the cards the page's OWN claims come before the rest (repeats, and claims not of the page:
//    floodClaimOrder 0, then 1); within each group the order is as before (row priority, then due time, then raised
//    order). A card with no claim sorts as own. Points are not reordered. "first-come" is unchanged.
//
// Plan 020, unit PW1 ("Prove me wrong"; docs/completion/020-PW1.md): a COUNTERCLAIM (row R-prove, flood-situations.ts
// FLOOD_PROVE_ROW), raised only with the situations' option `provePoseable` (prove=1), so without it nothing here
// changes. It is never a card of the budget and never one of the visit's moves:
//  - its own limit `maxProves` per visit (option, default 1): "budget: one counterclaim already this visit";
//  - the quiet interval, as any candidate;
//  - never while a run is open, not even paused past the peak (the owner's "never posed during a run"), and due no
//    earlier than the `at` of the run's close on the page (so never before the first completed run);
//  - due no earlier than quietMs after the visit's last delivered card (the owner's "the R-card goes first, and Prove me
//    wrong waits for the next quiet gap"): within one `deliver` call it is re-checked after each delivery, so a card
//    delivered at the same time leaves it pending until that gap has passed;
//  - suppressed, "a card for the same claim this visit", when a card naming the counterclaim ITSELF (or a triad holding
//    it on a sign) is delivered on the visit (before or at its own turn): the claim was just put to the student; a card
//    naming its counterpart does not drop it, it only makes it wait for the next quiet gap (above), so it is never posed
//    in the same moment group as that card; and "answered unaided first" when the student answers the counterclaim's
//    statement before it is delivered;
//  - at a leave it is suppressed ("no quiet moment before the student left", or "a run in progress until the student
//    left"), never held to the next entry;
//  - priority 8: after every other row among candidates due together; in D5's "first-come" it sorts last among them.
// Its decision key is "R-prove:<triggerSeq>:<claim>" (two counterclaims can be raised at one entry).
//
// Plan 020, unit FD1 (fading the pushes; docs/completion/020-FD1.md; the owner, verbatim: "Ideally we will encourage the
// student to begin to make claims themselves in ways that obviate the pushes increasingly."): the option `fade` (the
// page passes flood-fade.ts floodFadeCovers only with fade=1, in no profile; without it nothing here changes). The
// scheduler keeps the starters the student holds (flood-fade.ts heldKey: the latest version of each statement, "I
// think" or "I claim", and of each page's single idea). When the budget would deliver an R-card (row R-card, either
// move) for claim C and a held starter covers C (`fade(starter)` names C: the student's own claim says what C says),
// the card is NOT carried: it is decided "suppressed", "the student's own claim covers it", and it is counted exactly
// as a delivered card (the run's card and move, the visit's cap, the visit's last card for R-prove's gap, the claims a
// card named), so the run stays as quiet as it would have been and no other candidate comes in its place. It only
// suppresses: no candidate is raised, and nothing else is reordered. Kept (best guesses, recorded in the note):
// R-revisit (it brings the run's evidence back to a stance the student already took), R-triad, R-prove (option (a)
// above is decided first: a counterclaim may still take the card's place), points, suggestions, resources.
//
// Plan 021, unit OX4 (Hazbot on the open page; docs/completion/021-OX4.md). Every rule below acts only on the open
// page's view pages (`open:<map>`) or with an option only the open page's view gives; every other page is unchanged:
//  - OX-D5 (a): `createFloodScaffold`'s claimOrder on a view page is the question's relevance (open-hazbot.ts
//    floodOpenClaimOrder over OX3's openRelevance, read at delivery): relevant cards first, every card when nothing is
//    relevant; floodClaimOrder elsewhere.
//  - OX-D6 (c): option `continuesVisit` (a map switch continues the host visit's cap; a new question restarts it).
//  - OX-D2 (b): row R-question (flood-situations.ts FLOOD_QUESTION_ROW), a point, dropped by a question set first.
//  - OX5's Lab span: option `companionSpans` (a companion span read as a run).
//
// Plan 030, unit U7 (docs/plans/2026-12-10-030-intro-triads-investigation.md B3; docs/completion/030-U1-U8.md): the
// INTRO SEQUENCE's rows (flood-situations.ts FLOOD_INTRO_*_ROW), raised only with the situations' option `intro`
// (intro=1), so without it nothing here changes:
//  - R-intro-runs and R-intro-save are wordless points: moves of the run's budget and the visit's cap (B9 Q5b's default,
//    the orchestrator's), priorities 6 and 5 as data; R-intro-runs is dropped by a run's Start ("did it unaided first (a
//    run started)"), R-intro-save by a run's Start or by a `saved` entry for a run of its page ("did it unaided first (a
//    save)"): the one place a save drops a candidate ("nothing reacts to a save", plan 005 R6/R21, lifted for this use
//    only: plan 030 "Owner's answers", B9 Q11);
//  - R-intro-triad is a CARD (the run's one card: the owner's IT-budget "yes", round 2), due as a card is (D8), and in D5's "priority" order
//    ranked 1.4: ahead of R-triad (1.5) and R-card (2) ("before any ordinary triad", B1); in "first-come" it sorts with
//    the triads. One is pending at a time: a later one raised while one waits is not added. Its decision key is
//    "R-intro-triad:<triggerSeq>" (the support the presenter writes carries "intro:<row>:<saved item>").
//  - Plan 030 round 2 (the owner's IF-budget "exempt", "Let the intro triad through anyway"; option introTriadOverBudget,
//    default evidence/intro-sequence.ts INTRO_TRIAD_OVER_BUDGET): R-intro-triad is never suppressed by the budget (the
//    visit's cap of moves, the run's moves, the run's one card), and still uses them when delivered.
//  - Plan 030 BR4 (the owner's BR3-budget "follow", "Yes: intro moves do not count against the limit"; option
//    introUsesVisitCap, default evidence/intro-sequence.ts INTRO_MOVES_USE_VISIT_CAP, false): the three intro rows are
//    outside the visit's cap of moves (D4 maxVisitMoves): not counted in it, not held back by it. The run's moves and
//    the run's one card are unchanged. So an ordinary card may follow the intro triad on the same visit.
import { FLOOD_TRIADS, type EvidenceEntry, type IntroTriadRow, type QuestionSetEntry, type ThinkingStarter } from "@hazbot/contracts";
import { heldKey } from "./flood-fade";
// Plan 030, unit U7: B9 Q5b's defaults for the intro rows. BR4: BR3-budget's.
import { INTRO_MOVES_USE_VISIT_CAP, INTRO_NUDGES_USE_MOVES, INTRO_TRIAD_OVER_BUDGET, INTRO_TRIAD_TAKES_CARD, introRowsOn, introSignsUp } from "../../evidence/intro-sequence";
// Plan 021, unit OX4.
import { parseViewPage } from "../../curricula/open-pages";
import { sameQuestion } from "../../evidence/question";
import { floodOpenClaimOrder, openRelevanceOn } from "./open-hazbot";
import { createFloodTriggerReader, type FloodScaffoldOptions, type FloodTriggerFired } from "./flood-triggers";
import {
  INTRO_LIVE_HOLDS,
  createFloodSituations,
  floodClaimOrder,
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
  // Plan 020, unit PA1: the same with D4 per "run".
  | "budget: two moves already this run"
  | "budget: one card already this run"
  // Plan 020, unit PA1: D4 maxVisitMoves (flood: 4) reached on this visit.
  | "budget: the visit's cap of moves already reached"
  | "did it unaided first (a run started)"
  // Plan 031 iteration 3, I3-T1: the page tour's last stop pointed at the same control (R-first-run's Start).
  | "the page tour pointed at it"
  | "did it unaided first (looked)"
  | "no quiet moment before the student left"
  | "a run in progress until the student left"
  | "held: offered at the next entry"
  // Plan 018, unit RC1.
  | "budget: one resource offer already this visit"
  // Plan 020, unit PW1.
  | "budget: one counterclaim already this visit"
  | "a card for the same claim this visit"
  | "answered unaided first"
  // Plan 020, unit PA1 merged with PW1 (option (a), the orchestrator's best guess under the owner's "use your best
  // guesses to proceed"): the R-card's place was taken by the counterclaim for the same claim.
  | "replaced by the counterclaim"
  // Plan 020, unit FD1 (option `fade`): the R-card's claim is covered by a claim of the student's own.
  | "the student's own claim covers it"
  // Plan 021, unit OX4 (OX-D2 (b)): the open page's question point, when the student sets a question first.
  | "did it unaided first (a question set)"
  // Plan 030, unit U7: the intro save point, when the student saves a run of the page first.
  | "did it unaided first (a save)"
  // Plan 030 Part C: R-adapt, when the student adapts the statement first; R-author, when the student writes on the page first.
  | "did it unaided first (adapted)"
  | "did it unaided first (wrote)";

export interface FloodDecision {
  readonly candidate: FloodCandidate;
  // "refused" (unit S2): delivered by the budget, then refused by its pick check or the page's rules.
  readonly outcome: "delivered" | "suppressed" | "refused";
  readonly why: FloodSuppression | null;
  // The time the decision was taken (an entry's `at`, or a due time).
  readonly at: number;
  readonly decisionKey: string;
  // Plan 019, unit F4c (option holdOnQuiet): a "refused" candidate held until this time, then offered again. Absent
  // otherwise (always absent without the option).
  readonly heldUntil?: number;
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
// Plan 019, unit F4c: or a FloodCarryRefusal, a refusal because the page's quiet interval runs until `retryAt` (read
// only with the option holdOnQuiet; without it, it is a refusal like `false`).
export interface FloodCarryRefusal {
  readonly ok: false;
  readonly retryAt: number;
}
export type FloodCarry = (candidate: FloodCandidate, decisionKey: string) => boolean | FloodCarryRefusal;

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
  // Plan 019, unit F4c: hold a candidate refused on the page's quiet interval and offer it again when the interval
  // ends (see the header). Default false.
  readonly holdOnQuiet?: boolean;
  // Plan 019, unit F4c: with holdOnQuiet, whether the held candidate is still eligible when it falls due again (the
  // caller's table: not answered, still raised by its rows). Absent: always.
  readonly holdRecheck?: (candidate: FloodCandidate) => boolean;
  // Plan 020, unit PA1, fix 4: where a card's claim sorts on its page (flood-situations.ts floodClaimOrder: 0 own,
  // 1 a repeat or not the page's), in D5's "priority" order (see the header). Absent: no reordering.
  readonly claimOrder?: (claim: string, page: string) => number;
  // Plan 020, unit PW1: at most this many counterclaims ("Prove me wrong") delivered per page visit. Default 1.
  readonly maxProves?: number;
  // Plan 020, unit FD1: the claims a starter the student holds covers (flood-fade.ts floodFadeCovers); an R-card for a
  // covered claim is suppressed "the student's own claim covers it" (see the header). Absent: no fading.
  readonly fade?: (starter: ThinkingStarter) => readonly string[];
  // Plan 021, unit OX4 (OX-D6 (c), the plan's best guess, taken by the owner on 2026-12-09): the visit cap
  // (D4 maxVisitMoves) on the open page counts per QUESTION IN FORCE within a visit of the host page. With this option
  // (given only on the open page's view, features/engine.ts; open-hazbot.ts floodOpenMapSwitch):
  //  - a page-entered at an entry for which it says true (a map switch) does NOT reset the visit's cap (every other
  //    count of the visit still starts again: the run's moves and card, the counterclaim, the resource offer);
  //  - a `question-set` on a view page (`open:<map>`) that is not the same question (evidence/question.ts sameQuestion:
  //    a chips confirmation is the same question) as the last one seen on a view page resets the cap: a new question is
  //    the student's new agenda.
  // Absent (every other page): the cap is reset only at page-entered, as PA1 built it.
  readonly continuesVisit?: (e: EvidenceEntry) => boolean;
  // Plan 021, unit OX4, with unit OX5's measurement (docs/completion/021-OX5.md: a Lab span is no flood run; flood's run
  // tracker sees no run-started/ended/cut from a companion frame's events, so a card could be delivered while a Lab span
  // is open). With this option (given only on the open page's view, where the Lab companion is read), a COMPANION SPAN
  // (an entry with a `frame`: its `StartedModel` opens a span when none is open, its `ReloadedModel` closes it; a load of
  // the page, a page-entered that is not a map switch, abandons it; sims/lab/run-lifecycle.ts's rule) is read as a run:
  //  - (1) its opening starts a new budget of the run's moves and card (D4 per "run"), as a flood run's Start does;
  //  - (2) while it is open, nothing that waits for a run is due (cards, triads, counterclaims, resource offers; no D8
  //    pause allowance: a Lab pause is no peak), and they are due no earlier than its close;
  //  - (3) a companion's acts stay student acts (isFloodStudentAct, unchanged: they move the quiet interval).
  // Absent (every other page): nothing of a companion's entries is read here, as before.
  readonly companionSpans?: boolean;
  // Plan 030, unit U7 (B9 Q5b, open; defaults evidence/intro-sequence.ts INTRO_NUDGES_USE_MOVES and
  // INTRO_TRIAD_TAKES_CARD, both true): whether R-intro-runs / R-intro-save are moves of the budget, and whether
  // R-intro-triad is the run's card (false: it is under neither the card nor the move budget, and uses neither).
  readonly introNudgesUseMoves?: boolean;
  readonly introTriadTakesCard?: boolean;
  // Plan 030 round 2 (the owner's IF-budget "exempt"; default INTRO_TRIAD_OVER_BUDGET, true): R-intro-triad is never
  // suppressed by the budget (visit cap, run moves, run card); false: as any card (it may wait for the next visit).
  readonly introTriadOverBudget?: boolean;
  // Plan 030 BR4 (the owner's BR3-budget "follow"; default INTRO_MOVES_USE_VISIT_CAP, false): whether the intro rows
  // (R-intro-runs, R-intro-save, R-intro-triad) count against, and are held back by, the visit's cap of moves. True is
  // the rule before BR4.
  readonly introUsesVisitCap?: boolean;
  // Plan 030 LB2 (the owner's round-8 LB-budget = exempt, "the adapt point does not count against the Lab's visit budget
  // and is not held back by it"; docs/completion/030-LB2.md): true makes R-adapt no move of the budget: not counted in
  // the moves (per visit or per run) or the visit's cap, and never suppressed by them. Its other rules stay (never
  // during a run, dropped by an adaptation). Set by the rows source only from a port that asks for it (the Lab:
  // sims/intro-ports.ts `arcAdaptOverBudget`). Absent or false: exactly as before (C-point: within the budget).
  readonly arcAdaptOverBudget?: boolean;
  // Plan 030 EP (the owner's round-4 R4-card-over-signs = wait, "Yes: the ordinary card waits until the signs are
  // cleared"): whether a pending candidate WAITS now (it is not due while this says so, and is due again, at its own
  // time, once it stops). Set by createFloodScaffold and the rows source only with intro=1: an ordinary statement card
  // while an intro triad's signs are on the screen (evidence/intro-sequence.ts introSignsUp). Absent: nothing waits.
  readonly waitsFor?: (c: FloodCandidate) => boolean;
}

// Plan 018, unit RC1: the page's resource offers (features/resources.ts). `observe` is shown every
// entry the scaffold is shown, in order, and returns the ids of the offers that fall due at it
// (each becomes an R-resource candidate on the visit's page).
export interface FloodResourceOffers {
  observe(e: EvidenceEntry): readonly string[];
}

const isResource = (c: FloodCandidate): boolean => c.row === "R-resource";
// Plan 020, unit PW1.
const isProve = (c: FloodCandidate): boolean => c.row === "R-prove";
// Plan 030, unit U7.
const isIntroTriad = (c: FloodCandidate): boolean => c.row === "R-intro-triad";
// Plan 030 Part C (flood-situations.ts FLOOD_ADAPT_ROW, FLOOD_AUTHOR_ROW; raised only with the arc option, intro=1): the
// arc's two wordless points. Moves of the run's budget and the visit's cap like any point, but, unlike the other points,
// NEVER delivered while a run is open (not even paused past the peak: the brief's "never during a run"), due no earlier
// than the run's close, as a counterclaim is; R-adapt dropped by an adaptation of its statement, R-author by a think-box
// entry on its page (the student did it unaided first).
const isArcPoint = (c: FloodCandidate): boolean => c.row === "R-adapt" || c.row === "R-author";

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
  // Plan 019, unit F4c.
  const holdOnQuiet = options.holdOnQuiet === true;
  const holdRecheck = options.holdRecheck;
  // Plan 020, unit PA1.
  const perRun = dec.d4.per === "run";
  const claimOrder = options.claimOrder;
  const repeatTier = (c: FloodCandidate): number => (claimOrder !== undefined && c.card && c.claim !== null ? claimOrder(c.claim, c.page) : 0);
  const cardGroup = (c: FloodCandidate): number => (claimOrder !== undefined && !c.card ? 1 : 0);
  // Whether a run has started on this visit (per "run": the suppressions then say "this run"; before the visit's first
  // Start the budget is the visit's so far, and they say "this visit" as before).
  let inRun = false;
  const movesFull = (): FloodSuppression => (perRun && inRun ? "budget: two moves already this run" : "budget: two moves already this visit");
  const cardsFull = (): FloodSuppression => (perRun && inRun ? "budget: one card already this run" : "budget: one card already this visit");
  // Plan 019, unit F4: the row of a candidate (the given rows first; flood's table otherwise, as before).
  const rows = options.rows;
  const rowFor = (id: FloodCandidate["row"]): FloodSituationRow => rows?.find((r) => r.id === id) ?? rowOf(id);
  // RC2: whether this candidate counts against (and uses) the visit's maxMoves.
  // Plan 030, unit U7: the intro rows by B9 Q5b's options (defaults: the nudges are moves, the triad is the card).
  const introNudgesUseMoves = options.introNudgesUseMoves ?? INTRO_NUDGES_USE_MOVES;
  const introTriadTakesCard = options.introTriadTakesCard ?? INTRO_TRIAD_TAKES_CARD;
  const introFree = (c: FloodCandidate): boolean => ((c.row === "R-intro-runs" || c.row === "R-intro-save") && !introNudgesUseMoves) || (isIntroTriad(c) && !introTriadTakesCard);
  // Plan 030 LB2 (LB-budget = exempt): R-adapt outside the budget, only with the option (usesVisitCap follows usesMoves).
  const arcAdaptOverBudget = options.arcAdaptOverBudget === true;
  const usesMoves = (c: FloodCandidate): boolean => !isProve(c) && (!isResource(c) || resourcesUseMoves) && !introFree(c) && !(arcAdaptOverBudget && c.row === "R-adapt");
  // Plan 030 round 2 (IF-budget "exempt"): the intro triad is not held back by the budget's limits.
  const introTriadOverBudget = options.introTriadOverBudget ?? INTRO_TRIAD_OVER_BUDGET;
  const overBudget = (c: FloodCandidate): boolean => introTriadOverBudget && isIntroTriad(c);
  // Plan 030 BR4 (BR3-budget "follow"): whether a delivered candidate uses, and is held back by, the visit's cap.
  const introUsesVisitCap = options.introUsesVisitCap ?? INTRO_MOVES_USE_VISIT_CAP;
  const usesVisitCap = (c: FloodCandidate): boolean => usesMoves(c) && (introUsesVisitCap || !(c.row === "R-intro-runs" || c.row === "R-intro-save" || isIntroTriad(c)));
  // Plan 020, unit PW1: the counterclaims' own limit, the visit's last card delivery, and the claims a card named.
  const maxProves = options.maxProves ?? 1;
  let proves = 0;
  // Plan 020, unit FD1: the starters the student holds (flood-fade.ts heldKey), and whether an R-card is covered.
  const fade = options.fade;
  const held_ = new Map<string, ThinkingStarter | null>();
  const covered = (c: FloodCandidate): boolean => {
    if (fade === undefined || c.row !== "R-card" || c.claim === null) return false;
    for (const s of held_.values()) if (s !== null && fade(s).includes(c.claim)) return true;
    return false;
  };
  let lastCardAt: number | null = null;
  let cardClaims = new Set<string>();
  // Plan 021, unit OX4: the cap per question in force on the open page (option continuesVisit).
  const continuesVisit = options.continuesVisit;
  let capQuestion: QuestionSetEntry | null = null;
  // Plan 021, unit OX4: the companion span (option companionSpans), whether one is open and when the last one closed.
  const companionSpans = options.companionSpans === true;
  let spanOpen = false;
  let spanClosedAt = 0;
  let page: string | null = null;
  let lastAct = 0;
  let delivered = 0;
  // Plan 020, unit PA1: the visit's moves, for D4 maxVisitMoves (reset only at page-entered).
  let visitMoves = 0;
  const maxVisitMoves = dec.d4.maxVisitMoves ?? Infinity;
  let cards = 0;
  let resources = 0;
  let pend: Pending[] = [];
  let order = 0;
  const held = new Map<string, FloodCandidate[]>();
  // Plan 019, unit F4c: the one candidate held on the quiet interval, and when that interval ends.
  let quietHold: { readonly x: Pending; readonly until: number } | null = null;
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
  const blockedFor = (c: FloodCandidate): boolean => (companionSpans && spanOpen) || (strictTriad(c) || isProve(c) || isArcPoint(c) ? runOf(c.page).open : blockedPage(c.page));
  // Plan 018 SC1: the order among candidates due together; a triad ahead of a plain card (between R-revisit and R-card).
  // Plan 030, unit U7: the intro triad at 1.4, ahead of R-triad.
  const rank = (c: FloodCandidate): number => (isIntroTriad(c) ? 1.4 : isTriad(c) ? 1.5 : rowFor(c.row).priority);
  const key = (c: FloodCandidate) =>
    isResource(c)
      ? `${c.row}:${c.triggerSeq}:${c.resource ?? ""}`
      : isTriad(c)
        ? `${c.row}:${c.triggerSeq}:${c.triad ?? ""}`
        : isProve(c)
          ? `${c.row}:${c.triggerSeq}:${c.claim ?? ""}`
          : `${c.row}:${c.triggerSeq}`;
  // A card, or a resource offer (RC1), or a counterclaim (PW1): waits while a run blocks it.
  const waitsForRun = (c: FloodCandidate): boolean => c.card || isResource(c) || isProve(c) || isArcPoint(c);
  const decide = (c: FloodCandidate, outcome: FloodDecision["outcome"], why: FloodSuppression | null, at: number): FloodDecision => ({ candidate: c, outcome, why, at, decisionKey: key(c) });

  const dueOf = (x: Pending): number | null => {
    if (waitsForRun(x.c) && blockedFor(x.c)) return null;
    // Plan 030 EP (R4-card-over-signs): a card waiting for the intro triad's signs to be cleared.
    if (options.waitsFor?.(x.c) === true) return null;
    let t = Math.max(x.c.at, lastAct + dec.d4.quietMs);
    if (waitsForRun(x.c)) t = Math.max(t, strictTriad(x.c) || isProve(x.c) || isArcPoint(x.c) ? runOf(x.c.page).closedAt : runOf(x.c.page).unblockedAt);
    // Plan 021, unit OX4 (companionSpans): no earlier than the last companion span's close.
    if (waitsForRun(x.c) && companionSpans) t = Math.max(t, spanClosedAt);
    // Plan 020 PW1: never before the page's first run's close, and the next quiet gap after the visit's last card.
    if (isProve(x.c)) {
      if (runOf(x.c.page).closedAt === 0) return null;
      if (lastCardAt !== null) t = Math.max(t, lastCardAt + dec.d4.quietMs);
    }
    return t;
  };
  // Plan 020, unit PA1 merged with PW1, option (a): a counterclaim's due time WITHOUT the gap after the visit's last card
  // (it is due "at that moment" when it would take the card's place).
  const proveDueAsCard = (x: Pending): number | null => {
    const saved = lastCardAt;
    lastCardAt = null;
    const t = dueOf(x);
    lastCardAt = saved;
    return t;
  };
  // Plan 019, unit F4c: the held candidate's due time.
  const holdDue = (): number | null => {
    if (quietHold === null) return null;
    const t = dueOf(quietHold.x);
    return t === null ? null : Math.max(t, quietHold.until);
  };

  const add = (cs: readonly FloodCandidate[]) => {
    for (const c of cs) {
      if (page === null || c.page !== page) continue;
      // Plan 030, unit U7: one intro triad pending at a time.
      if (isIntroTriad(c) && pend.some((x) => isIntroTriad(x.c) && x.c.page === c.page)) continue;
      pend.push({ c, order: order++ });
    }
  };

  const observe = (e: EvidenceEntry, fired: readonly FloodTriggerFired[], early: readonly FloodCandidate[], candidates: readonly FloodCandidate[]) => {
    const out: FloodDecision[] = [];
    let reoffer: FloodCandidate[] = [];
    // Plan 019, unit F4c: what drops the hold (see the header).
    if (quietHold !== null) {
      const claim = quietHold.x.c.claim;
      if (e.kind === "statement" && e.response === null) quietHold = null;
      else if (fired.some((f) => f.trigger === "page-left" || f.trigger === "page-entered" || (f.trigger === "stance-given" && claim !== null && "statementId" in f && f.statementId === claim))) quietHold = null;
    }
    add(early);
    const p = e.rung ?? page;
    // Plan 020 PW1: a counterclaim the student answers before it is delivered.
    if (pend.some((x) => isProve(x.c))) {
      const answered = new Set(fired.flatMap((f) => (f.trigger === "stance-given" && "statementId" in f ? [f.statementId] : [])));
      if (answered.size > 0)
        pend = pend.filter((x) => {
          if (isProve(x.c) && x.c.claim !== null && answered.has(x.c.claim)) return out.push(decide(x.c, "suppressed", "answered unaided first", e.at)), false;
          return true;
        });
    }
    // Plan 021, unit OX4: a question set on the open page drops the pending question point (OX-D2), and a new question
    // restarts the visit's cap (OX-D6 (c), only with continuesVisit).
    if (e.kind === "question-set") {
      pend = pend.filter((x) => {
        if (rowFor(x.c.row).dropWhen === "question-set") return out.push(decide(x.c, "suppressed", "did it unaided first (a question set)", e.at)), false;
        return true;
      });
      if (continuesVisit !== undefined && parseViewPage(e.rung ?? "") !== null) {
        if (!sameQuestion(capQuestion, e)) visitMoves = 0;
        capQuestion = e;
      }
    }
    // Plan 031 iteration 3, I3-T1: the page tour ringing a control a pending point names (its last stop at Start) drops
    // that point (R-first-run raised before the tour, held while it played): one Start point after the tour, not two.
    if (e.kind === "action-dispatched" && e.source === "script" && e.action.type === "pulse") {
      const anchor = (e.action as { readonly anchor?: string }).anchor;
      pend = pend.filter((x) => {
        if (x.c.row === "R-first-run" && anchor !== undefined && x.c.points.includes(anchor)) return out.push(decide(x.c, "suppressed", "the page tour pointed at it", e.at)), false;
        return true;
      });
    }
    // Plan 030, unit U7: a save of a run of its page drops the pending intro save point.
    if (e.kind === "saved" && pend.some((x) => rowFor(x.c.row).dropWhen === "saved")) {
      pend = pend.filter((x) => {
        if (rowFor(x.c.row).dropWhen === "saved" && x.c.page === e.page) return out.push(decide(x.c, "suppressed", "did it unaided first (a save)", e.at)), false;
        return true;
      });
    }
    // Plan 030 Part C: an adaptation of its statement drops a pending R-adapt; a think-box entry on its page, R-author.
    if (e.kind === "thinking" && pend.some((x) => isArcPoint(x.c))) {
      const from = (e as { from?: unknown }).from;
      pend = pend.filter((x) => {
        if (x.c.row === "R-adapt" && typeof from === "string" && from === x.c.claim) return out.push(decide(x.c, "suppressed", "did it unaided first (adapted)", e.at)), false;
        if (x.c.row === "R-author" && e.rung === x.c.page) return out.push(decide(x.c, "suppressed", "did it unaided first (wrote)", e.at)), false;
        return true;
      });
    }
    // Drops: the student did the thing first.
    if (p !== null && e.kind === "student-event" && e.actor === "student") {
      const started = fired.some((f) => f.trigger === "run-started");
      const value = (e.data as { value?: unknown } | null | undefined)?.value;
      pend = pend.filter((x) => {
        const drop = rowFor(x.c.row).dropWhen;
        // Plan 030, unit U7: the intro save point is dropped by a Start too (the save window closes).
        if ((drop === "run-started" || drop === "saved") && started) return out.push(decide(x.c, "suppressed", "did it unaided first (a run started)", e.at)), false;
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
          } else if ((isResource(x.c) || isProve(x.c) || isArcPoint(x.c)) && blockedFor(x.c)) out.push(decide(x.c, "suppressed", "a run in progress until the student left", e.at));
          else out.push(decide(x.c, "suppressed", "no quiet moment before the student left", e.at));
        }
        pend = [];
      } else if (f.trigger === "page-entered") {
        page = f.page;
        lastAct = e.at;
        delivered = 0;
        // Plan 021, unit OX4: a map switch on the open page continues the host's visit (its cap); a load abandons an
        // open companion span (companionSpans).
        if (continuesVisit === undefined || !continuesVisit(e)) {
          visitMoves = 0;
          spanOpen = false;
        }
        cards = 0;
        resources = 0;
        inRun = false;
        // Plan 020 PW1.
        proves = 0;
        lastCardAt = null;
        cardClaims = new Set();
        reoffer = held.get(f.page) ?? [];
        held.delete(f.page);
      }
    }
    // Run state, for cards.
    if (p !== null) {
      const r = runOf(p);
      const wasBlocked = blockedPage(p);
      for (const f of fired) {
        if (f.trigger === "run-started") {
          Object.assign(r, { open: true, running: true, pastPeak: false });
          // Plan 020, unit PA1: a run's Start begins a new budget (D4 per "run"), on the visit's page.
          if (perRun && p === page) {
            delivered = 0;
            cards = 0;
            inRun = true;
          }
        }
        else if (f.trigger === "run-ended" || f.trigger === "run-cut") Object.assign(r, { open: false, running: false, pastPeak: false, closedAt: e.at });
        else if (f.trigger === "paused-past-peak") r.pastPeak = true;
      }
      if (e.kind === "student-event" && r.open && !fired.some((f) => f.trigger === "run-started")) {
        if (e.name === "SimulationStopped") r.running = false;
        else if (e.name === "SimulationStarted") r.running = true;
      }
      if (wasBlocked && !blockedPage(p)) r.unblockedAt = e.at;
      // Plan 021, unit OX4 (companionSpans): a companion's span read as a run (see the option).
      const frame = (e as { frame?: unknown }).frame;
      if (companionSpans && e.kind === "student-event" && typeof frame === "string" && frame !== "") {
        if (e.name === "StartedModel" && !spanOpen) {
          spanOpen = true;
          if (perRun && p === page) {
            delivered = 0;
            cards = 0;
            inRun = true;
          }
        } else if (e.name === "ReloadedModel" && spanOpen) {
          spanOpen = false;
          spanClosedAt = e.at;
        }
      }
      // D4's alternative: an interface prompt uses one of the visit's moves.
      if (dec.d4.promptsCount) {
        const n = fired.filter((f) => f.trigger === "stance-given").length;
        delivered += n;
        visitMoves += n;
      }
    }
    if (isFloodStudentAct(e)) lastAct = Math.max(lastAct, e.at);
    // Plan 020, unit FD1.
    if (fade !== undefined && e.kind === "thinking") {
      const k = heldKey(e);
      if (k !== null) held_.set(k, e.starter ?? null);
    }
    add(candidates);
    return { decisions: out, reoffer };
  };

  const nextDue = (): number | null => {
    let best: number | null = null;
    for (const x of pend) {
      const t = dueOf(x);
      if (t !== null && (best === null || t < best)) best = t;
    }
    const h = holdDue();
    if (h !== null && (best === null || h < best)) best = h;
    return best;
  };

  const deliver = (at: number, carry?: FloodCarry): FloodDecision[] => {
    const due = pend.map((x) => ({ x, t: dueOf(x) })).filter((d): d is { x: Pending; t: number } => d.t !== null && d.t <= at);
    // Plan 019, unit F4c: the held candidate, when due, re-checked by the caller first (dropped if no longer eligible).
    const h = holdDue();
    if (quietHold !== null && h !== null && h <= at) {
      const x = quietHold.x;
      quietHold = null;
      if (holdRecheck === undefined || holdRecheck(x.c)) due.push({ x, t: h });
    }
    let heldNow = false;
    // Plan 020, unit PA1, fix 4: with claimOrder, cards first, and among the cards the page's own claims first.
    if (dec.d5 === "priority") due.sort((a, b) => cardGroup(a.x.c) - cardGroup(b.x.c) || repeatTier(a.x.c) - repeatTier(b.x.c) || rank(a.x.c) - rank(b.x.c) || a.t - b.t || a.x.order - b.x.order);
    else due.sort((a, b) => a.t - b.t || Number(isProve(a.x.c)) - Number(isProve(b.x.c)) || Number(isResource(a.x.c)) - Number(isResource(b.x.c)) || Number(!(isTriad(a.x.c) || isIntroTriad(a.x.c))) - Number(!(isTriad(b.x.c) || isIntroTriad(b.x.c))) || a.x.c.at - b.x.c.at || a.x.c.row.localeCompare(b.x.c.row) || a.x.order - b.x.order);
    const out: FloodDecision[] = [];
    const taken = new Set<Pending>();
    for (const { x, t } of due) {
      // Plan 020, unit PA1 merged with PW1: a counterclaim already decided in an R-card's place (option (a)).
      if (taken.has(x)) continue;
      // Plan 020 PW1: a counterclaim is checked again at its turn: a card delivered just before it (same call) names its
      // claim or counterpart (dropped), or starts a new quiet gap (left pending).
      if (isProve(x.c)) {
        if (x.c.claim !== null && cardClaims.has(x.c.claim)) {
          taken.add(x);
          out.push(decide(x.c, "suppressed", "a card for the same claim this visit", t));
          continue;
        }
        const now = dueOf(x);
        if (now === null || now > at) continue;
      }
      taken.add(x);
      // Plan 020, unit PA1 merged with PW1, OPTION (a): an R-card the budget would deliver, for a claim whose counterclaim
      // (R-prove, same claim) is pending and due at this moment, gives its place to the counterclaim: the R-card is
      // suppressed "replaced by the counterclaim", and the counterclaim is carried (PW1's bottom-right card) as the
      // run's card: it uses the run's card and move, the visit's cap, and the visit's one counterclaim. If the page
      // refuses the counterclaim, the R-card goes as before.
      if (x.c.row === "R-card" && x.c.claim !== null && !(usesMoves(x.c) && visitMoves >= maxVisitMoves) && !(usesMoves(x.c) && delivered >= dec.d4.maxMoves) && !(cards >= dec.d4.maxCards) && proves < maxProves) {
        const p = pend.find((y) => isProve(y.c) && y.c.claim === x.c.claim && !taken.has(y));
        const pt = p === undefined ? null : proveDueAsCard(p);
        if (p !== undefined && pt !== null && pt <= at) {
          const carried = carry === undefined ? true : carry(p.c, key(p.c));
          if (carried === true) {
            taken.add(p);
            out.push(decide(x.c, "suppressed", "replaced by the counterclaim", t));
            delivered++;
            visitMoves++;
            cards++;
            proves++;
            lastCardAt = t;
            cardClaims.add(x.c.claim);
            quietHold = null;
            out.push(decide(p.c, "delivered", null, t));
            continue;
          }
          taken.add(p);
          out.push(decide(p.c, "refused", null, t));
        }
      }
      if (usesVisitCap(x.c) && !overBudget(x.c) && visitMoves >= maxVisitMoves) out.push(decide(x.c, "suppressed", "budget: the visit's cap of moves already reached", t));
      else if (usesMoves(x.c) && !overBudget(x.c) && delivered >= dec.d4.maxMoves) out.push(decide(x.c, "suppressed", movesFull(), t));
      else if (x.c.card && !introFree(x.c) && !overBudget(x.c) && cards >= dec.d4.maxCards) out.push(decide(x.c, "suppressed", cardsFull(), t));
      else if (isResource(x.c) && resources >= maxResources) out.push(decide(x.c, "suppressed", "budget: one resource offer already this visit", t));
      else if (isProve(x.c) && proves >= maxProves) out.push(decide(x.c, "suppressed", "budget: one counterclaim already this visit", t));
      else if (covered(x.c)) {
        // Plan 020, unit FD1: not carried, counted as a delivered card (see the header).
        delivered++;
        visitMoves++;
        cards++;
        lastCardAt = t;
        if (x.c.claim !== null) cardClaims.add(x.c.claim);
        quietHold = null;
        out.push(decide(x.c, "suppressed", "the student's own claim covers it", t));
      } else {
        const carried = carry === undefined ? true : carry(x.c, key(x.c));
        if (carried !== true) {
          if (refusedUsesBudget) {
            if (usesMoves(x.c)) delivered++;
            if (usesVisitCap(x.c)) visitMoves++;
            if (x.c.card) cards++;
            if (isResource(x.c)) resources++;
            if (isProve(x.c)) proves++;
          }
          // Plan 019, unit F4c: a refusal on the quiet interval, with its end, is held (option holdOnQuiet).
          if (holdOnQuiet && !heldNow && typeof carried === "object" && carried !== null && Number.isFinite(carried.retryAt) && carried.retryAt > t) {
            heldNow = true;
            quietHold = { x, until: carried.retryAt };
            out.push({ ...decide(x.c, "refused", null, t), heldUntil: carried.retryAt });
          } else out.push(decide(x.c, "refused", null, t));
        } else {
          if (usesMoves(x.c)) delivered++;
          // Plan 030 BR4: the intro rows are outside the visit's cap (usesVisitCap).
          if (usesVisitCap(x.c)) visitMoves++;
          if (x.c.card && !introFree(x.c)) cards++;
          if (isResource(x.c)) resources++;
          // Plan 020 PW1.
          if (isProve(x.c)) proves++;
          if (x.c.card) {
            lastCardAt = t;
            if (x.c.claim !== null) cardClaims.add(x.c.claim);
            // A triad puts every one of its signs' statements up.
            if (x.c.triad !== undefined) for (const sg of FLOOD_TRIADS.find((tr) => tr.id === x.c.triad)?.signs ?? []) cardClaims.add(sg.ref);
          }
          // Plan 019, unit F4c: a card delivered drops the hold.
          if (x.c.card) quietHold = null;
          out.push(decide(x.c, "delivered", null, t));
        }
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
  // Plan 020, unit PA1, fix 4: the page's own claims before repeats (floodClaimOrder). Default true; false is the order
  // as before PA1.
  readonly ownClaimsFirst?: boolean;
}

// Plan 030 EP (the owner's round-4 R4-card-over-signs = wait; docs/pedagogy/review/answers-2026-12-11-evo-round-4/
// responses.json, rows as seen in docs/pedagogy/review/evo-round-4-2026-12-11/extra-sections.json): the scheduler's
// `waitsFor` for the intro sequence, family-neutral. An ordinary statement card (`holds`: flood's INTRO_LIVE_HOLDS, evo's
// R-er-card and R-er-revisit) waits while an intro triad of its page has its signs on the screen (introSignsUp over the
// page's intro rows, the record so far).
export function introCardWaits(
  intro: { readonly rows: readonly IntroTriadRow[]; readonly pageOrder: readonly string[]; readonly questionPages?: Readonly<Record<string, string>> },
  seen: () => readonly EvidenceEntry[],
  holds: ReadonlySet<string> = INTRO_LIVE_HOLDS as ReadonlySet<string>,
): (c: FloodCandidate) => boolean {
  return (c) => holds.has(c.row) && introSignsUp(seen(), introRowsOn(intro.rows, c.page, intro.pageOrder, intro.questionPages));
}

export function createFloodScaffold(opts: FloodScaffoldDriverOptions = {}): FloodScaffold {
  const reader = createFloodTriggerReader({ scaffold: true, ...(opts.seenEnough ? { seenEnough: opts.seenEnough } : {}) });
  // Plan 021, unit OX4: the record so far, for the open page's relevance (read only on a view page, cached per length).
  const seen: EvidenceEntry[] = [];
  let relMemo: { n: number; page: string; rel: readonly string[] | null } | null = null;
  const relevanceNow = (p: string): readonly string[] | null => {
    if (relMemo === null || relMemo.n !== seen.length || relMemo.page !== p) relMemo = { n: seen.length, page: p, rel: openRelevanceOn(seen, p) };
    return relMemo.rel;
  };
  const situations = createFloodSituations(opts);
  const scheduler = createFloodScheduler(opts.decisions, {
    ...(opts.refusedUsesBudget === undefined ? {} : { refusedUsesBudget: opts.refusedUsesBudget }),
    ...(opts.maxResources === undefined ? {} : { maxResources: opts.maxResources }),
    ...(opts.resourcesUseMoves === undefined ? {} : { resourcesUseMoves: opts.resourcesUseMoves }),
    ...(opts.triadWaitsForClose === undefined ? {} : { triadWaitsForClose: opts.triadWaitsForClose }),
    // Plan 019, unit F4c (no flood caller sets them).
    ...(opts.holdOnQuiet === undefined ? {} : { holdOnQuiet: opts.holdOnQuiet }),
    ...(opts.holdRecheck === undefined ? {} : { holdRecheck: opts.holdRecheck }),
    // Plan 020, unit PA1, fix 4. Plan 021, unit OX4 (OX-D5 (a)): on the open page's view pages the order is the
    // question's relevance instead (open-hazbot.ts floodOpenClaimOrder: relevant claims first; every claim when nothing
    // is relevant), read from the record so far at the moment of delivery; every other page exactly as before.
    ...(opts.ownClaimsFirst === false ? {} : { claimOrder: floodOpenClaimOrder(relevanceNow, floodClaimOrder) }),
    // Plan 020 PW1 (no flood caller sets it; default 1).
    ...(opts.maxProves === undefined ? {} : { maxProves: opts.maxProves }),
    // Plan 020, unit FD1 (only with fade=1).
    ...(opts.fade === undefined ? {} : { fade: opts.fade }),
    // Plan 021, unit OX4 (only on the open page's view).
    ...(opts.continuesVisit === undefined ? {} : { continuesVisit: opts.continuesVisit }),
    ...(opts.companionSpans === true ? { companionSpans: true } : {}),
    // Plan 030, unit U7 (only with intro=1 do intro rows exist; set only by a caller that names them).
    ...(opts.introNudgesUseMoves === undefined ? {} : { introNudgesUseMoves: opts.introNudgesUseMoves }),
    ...(opts.introTriadTakesCard === undefined ? {} : { introTriadTakesCard: opts.introTriadTakesCard }),
    ...(opts.introTriadOverBudget === undefined ? {} : { introTriadOverBudget: opts.introTriadOverBudget }),
    // Plan 030 BR4 (BR3-budget; set only by a caller that names it).
    ...(opts.introUsesVisitCap === undefined ? {} : { introUsesVisitCap: opts.introUsesVisitCap }),
    // Plan 030 EP (R4-card-over-signs = wait): only with the intro option (intro=1), an ordinary statement card waits
    // while an intro triad of its page has its signs on the screen (the record so far, `seen`).
    ...(opts.intro !== undefined ? { waitsFor: introCardWaits(opts.intro, () => seen) } : {}),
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
      seen.push(e);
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
