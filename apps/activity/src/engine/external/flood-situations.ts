// Plan 018, unit S1: the flood situations table (the plan's section "The
// situations table, and the fix for each E2 misfire"; the design's section 7;
// the owner's answer e3, "A situations table over the menu whose rows are
// about claims and evidence, applying to any claim, every move an approved
// statement or a wordless point"). Pure: no DOM, no clock, no timer; every
// time is an entry's `at`. Nothing here writes words: a candidate carries ids,
// closed names and numbers only. Mounted nowhere (unit S2 wires it behind
// `situations=1`).
//
// THE ROWS (FLOOD_SITUATION_ROWS), each a rule over facts and claim state that
// raises CANDIDATES; the scheduler (flood-scheduler.ts) decides which are
// delivered (budget, priority, quiet, held cards, dropped when done unaided):
//
//   R-revisit   S9b (S9 folded in, M7): a seen-enough moment for a claim with
//               an earlier stance -> revisit-stance (a card). Priority 1.
//   R-card      S7: a seen-enough moment, no stance on the claim or on its
//               counterpart (M4) -> pose:flood-card. Priority 2.
//   R-suggest   S2: a run ended or cut with no seen-enough moment in that run
//               for the claim of the last card answer (M9), a claim the page
//               reveals in full or as a separate page piece (M9, reach's page
//               test as reach has it) -> suggest-comparison (a card).
//               Priority 3.
//   R-display   S4: a seen-enough moment with no attention signal and the
//               claim's display not already showing (M5) -> attend:hazbot
//               pointing at the display. Priority 4. Dropped if the student
//               looks first.
//   R-slider    S1: a run cut before condition A, or a return to a page left
//               with a run open not past the peak -> attend:hazbot pointing at
//               the time slider. Priority 5. Dropped if the student starts a
//               run first.
//   R-first-run P0: no run yet on the page at the student's first act (D9) ->
//               offer-first-run (a wordless point at Start). Priority 6.
//               Dropped if the student starts a run first.
// Narrowing: one candidate per row and claim per page visit (R-slider and
// R-first-run name no claim: one per visit). Facts only, no move: S3 (several
// settings moved together), S5 (a stance on a page with no run), S6 (folded,
// M7), S8 (a stance with nothing behind it), S9 (folded into S9b, M7). The
// interface's evidence request and "Why?" (S8, S5, S6) are not engine moves
// (answer e1); `evidenceRequestAsked` gives D6's rule for them.
//
// Exactly, per row (each decided as the plan's E2 harness decides it,
// apps/activity/src/sims/flooding-model/data-replay/e2-offline.test.ts, so
// that unit H2 compares like with like):
//  - A MOMENT is a `seen-enough` trigger (flood-triggers.ts readAll, T1). All
//    moments on one entry are one moment group. A stance is any answer to the
//    claim's statement (claims/stances.ts through the flood snapshot's
//    `claimTiers` part, the plan's "(F4 and P3 reviews)" amendment) with a seq
//    before the moment's entry.
//  - M4 (the owner's D7, read as a rule): a claim and its counterpart
//    (`see-counterpart` in FLOOD_CLAIM_MAP, either direction) are ONE target
//    per moment group: a revisit for each member with an earlier stance; if
//    neither has one, ONE card, on the knowledge side when it is poseable on
//    the page (its statement's pages), else the side that is, else the
//    knowledge side (D7 option `side: "rival"` swaps the preference); ONE
//    point if any member is unattended, at the knowledge side. Where the
//    option `signs: "preferred"` holds, a sibling sign pair exists for the
//    card's claim on the page (a triad of FLOOD_CLAIM_PATHS, not retired,
//    serving the claim, on the page, with two or more signs of approved
//    wording, one of them the claim's) AND the caller says signs can be posed
//    on the page (`signPoseable`, default: never, since no flood sign poser
//    exists and `pose:sibling-sign` is wildfire's), the card's move is
//    `pose:sibling-sign`. Every R-card candidate records `signPair`.
//  - S4's attention (B1's signals, as E2): within the moment's run and visit,
//    up to the moment's entry, a student's SidePanelTabChanged naming one of
//    the claim's displays, a MapLayerChanged when it reads "maps", a
//    TimeSliderChanged, or the moment made at a pause (the pause met it). M5:
//    the tab showing at the moment (set by every SidePanelTabChanged in the
//    visit, whoever caused it; at entry the page's load tab, pages.json
//    `activeTab`) is attention when it is one of the claim's displays (TD7:
//    for pointing, a display already showing counts).
//  - S1 and S2 are decided when the run's close is complete: `run-cut` and
//    `run-ended` fire on the end entry, and the page writes the run's kept or
//    natural series on the NEXT entry (`time-course` with that `endedSeq`).
//    So both rows wait for that entry (passing over the record's `abandoned`
//    entry, written between a cut and its series; or for any other entry, when
//    no series follows) before deciding (the plan's "(T1 and F3 reviews)" amendment,
//    item 3). S1: no read of the run (pause, cut or end) meets condition A
//    (E2's rule, as unit F4's positions use A; the orchestrator's F4 ruling 3).
//    S2: the claim of the last card answer before the close whose claim the
//    page can reveal (a claim with a seen-enough condition available on the
//    page, a counterpart's for a misconception that points at one); its
//    reach page fact `in-full` or `separate-page-piece` (M9; reach's rule
//    unchanged); no moment for it in that run (the moment's run or `with`).
//  - P0: at the visit's first student act, when no run was ever started on
//    the page before it and the act is not itself a run's start. D9's
//    alternative `returned-only`: only on a page's second or later visit.
//  - ST-F-040 is never a candidate's claim (held, answer f2).
import {
  type IntroTriadRow,
  FLOOD_CLAIM_MAP,
  FLOOD_CLAIM_PATHS,
  FLOOD_PAGE_IDS,
  FLOOD_STATEMENTS,
  FLOOD_TRIADS,
  STATEMENT_CLAIM_KINDS,
  type TriadRow,
  type ClaimMapRecord,
  type EvidenceEntry,
  type FloodClaimTiers,
  type FloodSeenEnough,
  type FloodSeenEnoughMoment,
} from "@hazbot/contracts";
import { buildFloodSnapshot } from "../../sims/flooding-model/facts/snapshot";
import { FLOOD_LOAD_TABS } from "../../sims/flooding-model/load-tabs";
// Plan 019, unit F5: a view page of the open page is on a list when any page of its map is; any other page exactly when
// the list includes it (curricula/open-pages.ts).
import { onPage } from "../../curricula/open-pages";
import type { FloodTriggerFired } from "./flood-triggers";
// Plan 020, unit PW1.
import { PROVE_KEY_PREFIX, floodProveShown, isProvePosing } from "../../evidence/prove";
// Plan 021, unit OX4.
import { openNoQuestionAt, openProveAllows, openProvePool } from "./open-hazbot";
// Plan 030, unit U7: the intro sequence's shared pure predicates and flood's reader port.
import { closedRunsOn, introActivityOf, introHasClaim, introLiveFor, introNudgeAtClose, introRowsOnFor, introShown, savedFrom, saveNudgesOn, settledSigns, INTRO_SAVE_ANCHOR, INTRO_SAVE_COUNTS, type IntroReader } from "../../evidence/intro-sequence";
import { floodIntroReaderFor } from "../../sims/flooding-model/facts/intro-reader";
import { floodIntroRunsPoint } from "../../sims/flooding-model/facts/intro-runs-point";
import { floodRunLifecycle } from "../../sims/flooding-model/run-lifecycle";
// Plan 030, Part C: the arc's shared pure readers.
import { ARC_ADAPT_ANCHOR, ARC_AUTHOR_ANCHOR, adaptMomentAt, adaptedFrom, effectiveStage, heldStatements, stageOf, unpromptedAdaptations, wroteOn, type ArcStageBoundaries } from "../../evidence/arc-stages";

// ---- The owner's decisions D3 to D10 as options, and the rows: plan 019, unit A7 moved them VERBATIM to the flood
// curriculum (curricula/geo-flood-678/situations.ts; the curriculum's `situations` member) and re-exports them here.
import {
  FLOOD_SCAFFOLD_DEFAULTS,
  FLOOD_SITUATION_ROWS as CURRICULUM_SITUATION_ROWS,
  type FloodCandidateRowId,
  type FloodScaffoldDecisions,
  type FloodSituationRow,
  type FloodSituationRowId,
} from "../../curricula/geo-flood-678/situations";
export { FLOOD_SCAFFOLD_DEFAULTS, type FloodCandidateRowId, type FloodScaffoldDecisions, type FloodSituationRow, type FloodSituationRowId };
// The rows stay declared here by name, bound to the curriculum's (the same array): contracts' move table cites
// `FLOOD_SITUATION_ROWS` in this file as the code of three rule moves (claim-moves.ts S1_FILES, checked by
// claims/pick-moment.test.ts), as unit A2 kept `WILDFIRE_PAGE_ORDER` in features/page-change.ts.
export const FLOOD_SITUATION_ROWS: readonly FloodSituationRow[] = CURRICULUM_SITUATION_ROWS;

export type FloodScaffoldDecisionsInput = {
  readonly [K in keyof FloodScaffoldDecisions]?: FloodScaffoldDecisions[K] extends string ? FloodScaffoldDecisions[K] : Partial<FloodScaffoldDecisions[K]>;
};

export function floodScaffoldDecisions(input: FloodScaffoldDecisionsInput = {}): FloodScaffoldDecisions {
  const d = FLOOD_SCAFFOLD_DEFAULTS;
  return {
    d3: input.d3 ?? d.d3,
    d4: { ...d.d4, ...(input.d4 ?? {}) },
    d5: input.d5 ?? d.d5,
    d6: input.d6 ?? d.d6,
    d7: { ...d.d7, ...(input.d7 ?? {}) },
    d8: { ...d.d8, ...(input.d8 ?? {}) },
    d9: input.d9 ?? d.d9,
    d10: input.d10 ?? d.d10,
  };
}

// Recorded facts with no row (rulings S4 and S7; M7 folds S6 and S9).
export const FLOOD_SITUATION_FACT_IDS = ["S3", "S5", "S6", "S8", "S9"] as const;
export type FloodSituationFactId = (typeof FLOOD_SITUATION_FACT_IDS)[number];

// The interface's row: not an engine move (answer e1), not counted against the budget unless D4's
// alternative is chosen.
export const FLOOD_INTERFACE_ROW = { situations: ["S8", "S5", "S6"], when: ["stance-given"], move: null, prompts: ["evidence request (D1, D6)", "Why?"] } as const;

// Held by the owner (answer f2): never a candidate's claim.
export const FLOOD_NEVER_POSED: readonly string[] = ["ST-F-040"];

// Plan 018, unit RC1 (the plan's "Amendment 2026-12-06 (resource cards: placement and budget; unit RC1)"): a resource
// offer that Hazbot ushers in (a card arriving in the tray, or the "about this model" note when it is relevant) is an
// engine move: it counts against the visit's maxMoves, waits out quietMs, waits while a run blocks a card (never during
// a run), and has its own limit (flood-scheduler.ts FloodSchedulerOptions.maxResources, default 1), never maxCards.
// Priority 7, after every row of the table: a statement card due at the same time goes first. Not a row of
// FLOOD_SITUATION_ROWS (the table and its tests are unchanged); raised only when the page hands the scaffold its
// resource offers (resources=1 with situations=1).
// Plan 018, unit RC2 (the owner's answer 2 of 2026-12-06): it no longer counts against maxMoves (flood-scheduler.ts,
// option `resourcesUseMoves` for RC1's rule); the rest stands.
export const FLOOD_RESOURCE_ROW: FloodSituationRow = { id: "R-resource", situation: "P4", folds: [], when: ["resource-due"], move: "usher:resource", card: false, priority: 7, check: "reach", dropWhen: null, newMove: false };

// Plan 018, unit FT2 (plan 018 amendments of 2026-12-06 "(owner's triad answers T1-T10; FT2 restated)" and "(owner's
// answers on triad pages, ...; units FT2, RC2)"; docs/completion/018-FT2.md): THE TRIAD RULE, a family dispute
// (contracts pose:triad) raised by the situations, only when the page says triads can be posed (`triadPoseable`:
// triads=1 with a family on the page; default never, so without it nothing here changes). Not a row of
// FLOOD_SITUATION_ROWS (the table and its tests are unchanged, as RC1's R-resource). A card: one card of the budget,
// priority 2 (the card's), the quiet interval, and NEVER while a run is open, not even paused past the peak
// (flood-scheduler.ts; the triad poser refuses an open run). Plan 018 SC1 (the owner: "yes, make both changes"): a
// triad is now due at a pause past the peak exactly as a card is (D8), and it goes ahead of a plain card due at the
// same time (the scheduler's order; its priority here stays 2). Two ways it is raised (T1 (a) and (c)):
//  (a) IN PLACE OF AN R-CARD: the card's claim is the target of an unretired triad (FLOOD_TRIADS, authored order:
//      the first that fits) and the student was at P2 or P3 for the claim on the page just BEFORE the moment's entry
//      (unit F4's path position over the entries before it; read at the moment itself the claim is P4 or above,
//      because the moment is an exposed piece and P4 to P6 come first in F4's order, so P2 and P3 could never hold).
//      The candidate keeps the R-card's moment and its moment check, situation S7.
//  (c) AT THE ROUTE STEPS, at a stance (stance-given) or a page entry (page-entered), state-based, situation
//      "route", checked by reach: two factor claims (claim kind effect or condition) attested (unit F3's attested
//      tier, any page), then TR-F-03, else TR-F-16 once TR-F-03 has been shown; else an effect claim attested, then
//      the first triad holding one of its conditions (a condition claim sharing a cause with it, by id; the triads
//      serving that claim, authored order). One route candidate per entry.
// Precedence (the owner's answers 2 and 7): a triad, else the interface's card; a triad never degrades to fewer
// signs: `triadPoseable` is false for a family smaller than the triad (and for a target that is not a statement of
// the page, answer 1), and then the R-card stands. Each triad once per student: not raised when the record shows it
// was put up (`triadsShown`, any page, any visit) or when it was raised on this visit already. A claim the triad
// posed may still be brought back beside a later run by R-revisit (I4), which is a card, not a triad.
export const FLOOD_TRIAD_ROW: FloodSituationRow = { id: "R-triad", situation: "S7", folds: [], when: ["seen-enough", "stance-given", "page-entered"], move: "pose:triad", card: true, priority: 2, check: "moment", dropWhen: null, newMove: false };

// The two route-step triads of T1 (c), in order.
export const FLOOD_ROUTE_TRIADS = ["TR-F-03", "TR-F-16"] as const;

// Plan 020, unit PW1 ("Prove me wrong"; docs/completion/020-PW1.md; the owner's direction in plan 020's last sections,
// verbatim: "identifying counterclaims that can be posed at a point where the student has sufficient evidence or
// experience to point to or generate evidence to disprove them ... in a separate card at the bottom right"): a
// COUNTERCLAIM (floodCounterable, below) raised at a seen-enough moment for the counterclaim itself or for its
// counterpart (`see-counterpart`, either direction), when the student has no stance on it and it was never put in the
// card before (any page, any visit). Raised ONLY when the page says counterclaims can be posed (`provePoseable`: prove=1
// with the card mounted; default never, so without it nothing here changes and the E2/H2 harness, which passes no such
// option, is unchanged). Not a row of FLOOD_SITUATION_ROWS (the table and its tests are unchanged, as R-resource and
// R-triad). Never a card of the budget: its own budget (flood-scheduler.ts `maxProves`, one per visit), not maxMoves,
// not maxCards; the quiet interval; never while a run is open (not even paused past the peak) and never before the
// first run's close; due no earlier than a quiet interval after the visit's last card (so never in the same moment group
// as the R-card for its pair: the card goes first, the counterclaim waits for the next quiet gap); dropped when a card
// naming the counterclaim itself is delivered on the visit, or the student answers the claim first. Priority 8, after every
// other row (a card due at the same time goes first).
export const FLOOD_PROVE_ROW: FloodSituationRow = { id: "R-prove", situation: "PW", folds: [], when: ["seen-enough"], move: "pose:counterclaim", card: false, priority: 8, check: "moment", dropWhen: null, newMove: false };

// Plan 021, unit OX4 (OX-D2 best guess (b), taken by the owner on 2026-12-09; docs/completion/021-OX4.md): ONE WORDLESS
// POINT at the question field when a run starts on the open page with no question in force there (the owner's e1, "the
// robot is a wordless guide", and the central-questions sheet's "urge them": a nudge, never a hold; plan 021 section 11
// rejects gating Start). Raised ONLY when the page says it has the field (`questionPoint`: open-statements=1 and
// question=1 on the open page; default never, so nothing here changes on any other page, and the E2/H2 harness, which
// passes no such option, is unchanged). Not a row of FLOOD_SITUATION_ROWS (the table and its tests are unchanged, as
// R-resource, R-triad and R-prove). At a `run-started` on a view page (`open:<map>`) when OX2's question in force on the
// host page is none (open-hazbot.ts openNoQuestionAt); once per HOST visit (a map switch continues the visit:
// `continuesVisit`). A move: it counts against the run's moves and the visit's cap like any point (not a card, so it
// does not wait for the run); dropped when the student sets a question first ("did it unaided first (a question
// set)"). Priority 6, as R-first-run (the other point at a control). Carried by the page (flood-situations-source.ts
// option `questionPoint`: Hazbot looks and points at the band, features/question-point.ts), not by the flood external.
export const FLOOD_QUESTION_ROW: FloodSituationRow = { id: "R-question", situation: "OQ", folds: [], when: ["run-started"], move: "point:question", card: false, priority: 6, check: "reach", dropWhen: "question-set", newMove: false };

// Plan 030, unit U7 (docs/plans/2026-12-10-030-intro-triads-investigation.md B3; docs/completion/030-U1-U8.md): THE INTRO
// SEQUENCE, raised ONLY when the page gives the situations its intro option (`intro`: intro=1, in flood's defaults profile since plan 030 EA,
// with the curriculum's intro rows; default absent, so without it nothing here changes and the E2/H2 harness, which
// passes no such option, is unchanged). Not rows of FLOOD_SITUATION_ROWS (the table and its tests are unchanged, as
// R-resource, R-triad, R-prove and R-question). Family-neutral rules (evidence/intro-sequence.ts); flood raises them. On
// the activity's ANCHOR page (round 2: the first page of the intro scope, the curriculum's first two model pages, offering a row), while no intro triad of the
// activity was put up:
//  - R-intro-runs (B3.1): at a run's close (its series in, as R-suggest's), when the page's closed runs are at most N
//    (INTRO_RUNS_N = 3, the owner's B9 Q2) and the save nudge is not raised: a WORDLESS point at Start (the anchor
//    R-first-run points at). A move (it counts against the run's moves and the visit's cap: B9 Q5b's default), priority
//    6 (as R-first-run), dropped if the student starts a run first. Round 3 (the owner's R2-Q3): after a run whose series
//    flooded nothing, the point is at the first setting the page prescribes (FLOOD_PAGE_TABLE `prescribed`) that the run
//    did not use, at that setting's anchor (evidence/intro-sequence.ts introRunsPoint; the candidate's `points`).
//  - R-intro-save (B3.2): at a run's close, when nothing is saved from the page, from run N - 1, and the closing run
//    supports a TRUE sign of a row of the page (INTRO_SAVE_COUNTS, B9 Q5's second half, the orchestrator's default), or
//    after run N + 1 anyway (B9 Q5 (i), decided), at most twice per activity: a WORDLESS point at the save control (page
//    anchor `page:save-run`). A move, priority 5 (ahead of R-intro-runs, behind cards), dropped by a `saved` entry for a
//    run of the page or by a run's Start (the save window closes).
//  - R-intro-triad (B3.3): at a `saved` entry for a run of the page; at each later run's close and page entry while it
//    is owed and a save of the page exists (so a triad the budget or a run held back comes at the next quiet moment):
//    the intro triad, chosen at delivery by the saved run (the page's presenter, features/intro-sequence.ts). A CARD
//    (the run's one card, B9 Q5b's default), ranked ahead of R-triad and R-card (flood-scheduler.ts), never while a run
//    is playing (D8: at a pause past the peak, as a card).
// "Nothing reacts to a save" (plan 005 R6/R21) is lifted for these two uses only (the save point's drop and condition,
// and the triad's raising and selection): plan 030 "Owner's answers", B9 Q11, 2026-12-10.
export const FLOOD_INTRO_RUNS_ROW: FloodSituationRow = { id: "R-intro-runs", situation: "IR", folds: [], when: ["run-ended", "run-cut"], move: "offer-first-run", card: false, priority: 6, check: "reach", dropWhen: "run-started", newMove: false };
export const FLOOD_INTRO_SAVE_ROW: FloodSituationRow = { id: "R-intro-save", situation: "IS", folds: [], when: ["run-ended", "run-cut"], move: "point:save-run", card: false, priority: 5, check: "reach", dropWhen: "saved", newMove: false };
export const FLOOD_INTRO_TRIAD_ROW: FloodSituationRow = { id: "R-intro-triad", situation: "IT", folds: [], when: ["saved", "run-ended", "run-cut", "page-entered"], move: "pose:intro-triad", card: true, priority: 2, check: "reach", dropWhen: null, newMove: false };
const INTRO_ROWS: readonly FloodSituationRow[] = [FLOOD_INTRO_RUNS_ROW, FLOOD_INTRO_SAVE_ROW, FLOOD_INTRO_TRIAD_ROW];
// Plan 030 BR2: the rows held while the intro sequence is live on a page (the ordinary statement cards and the
// counterclaim; see `add` in createFloodSituations' candidates).
export const INTRO_LIVE_HOLDS: ReadonlySet<FloodCandidateRowId> = new Set<FloodCandidateRowId>(["R-card", "R-revisit", "R-triad", "R-prove"]);
export const isIntroRow = (id: FloodCandidateRowId): boolean => id === "R-intro-runs" || id === "R-intro-save" || id === "R-intro-triad";

// Plan 030, Part C (docs/plans/2026-12-10-030-intro-triads-investigation.md C3, units C-U3 and C-U5; the owner's answers
// in "Owner's answers on the arc": C-stages yes, C-adapt test-this, C-point yes, C-author-trigger both): THE ARC after
// the intro pages, raised ONLY when the page gives the situations its arc option (`arc`: intro=1, in no defaults
// profile; default absent, so without it nothing here changes and the E2/H2 harness, which passes no such option, is
// unchanged). Not rows of FLOOD_SITUATION_ROWS (the table and its tests are unchanged). Family-neutral readers
// (evidence/arc-stages.ts); the page's stage is counted on the curriculum's page list (stageOf, the curriculum's
// `arcStages`), after the early trigger (effectiveStage: a stage-2 page behaves as stage 3 once the student has made two
// unprompted adaptations). Both are WORDLESS points at existing controls, moves of the run's budget and the visit's cap
// (the owner's C-point "within the move budget"), never delivered while a run is open (flood-scheduler.ts), each
// dropped when the student does the thing unaided first, and once per page visit (per statement for R-adapt):
//  - R-adapt (C-U3, stage 2): at the student's Agree or Disagree citing a run to a statement "Test this" may take up on
//    the page (the arc's `testFromIds`), when an EARLIER Agree or Disagree citing a run to it was followed by a
//    seen-enough moment for it (or its counterpart) on a later run (Part C C3 option (a); evidence/arc-stages.ts
//    adaptMomentAt) and the student has not adapted it yet: a point at the card's "Test this" (ARC_ADAPT_ANCHOR), which
//    the card shows once answered. Dropped by an adaptation of that statement ("did it unaided first (adapted)").
//  - R-author (C-U5, stage 3): at a run's close (its series in, as R-suggest's), when the run showed enough of NO
//    statement the student holds (answered Agree or Disagree, or adapted; a counterpart counts as the statement) and the
//    student has written nothing in the think box on the page: a point at the words box (ARC_AUTHOR_ANCHOR). Dropped by
//    a think-box entry on the page ("did it unaided first (wrote)").
// On stage-1 pages (and pages on no list) neither is raised: the intro sequence and the prior paradigm hold there.
export const FLOOD_ADAPT_ROW: FloodSituationRow = { id: "R-adapt", situation: "AD", folds: [], when: ["stance-given"], move: "point:test-this", card: false, priority: 6, check: "reach", dropWhen: "adapted", newMove: false };
export const FLOOD_AUTHOR_ROW: FloodSituationRow = { id: "R-author", situation: "AU", folds: [], when: ["run-ended", "run-cut"], move: "point:words", card: false, priority: 6, check: "reach", dropWhen: "authored", newMove: false };
export const isArcRow = (id: FloodCandidateRowId): boolean => id === "R-adapt" || id === "R-author";

export const rowOf = (id: FloodCandidateRowId): FloodSituationRow =>
  isIntroRow(id)
    ? INTRO_ROWS.find((r) => r.id === id)!
    : id === "R-adapt"
    ? FLOOD_ADAPT_ROW
    : id === "R-author"
    ? FLOOD_AUTHOR_ROW
    : id === "R-resource"
    ? FLOOD_RESOURCE_ROW
    : id === "R-triad"
      ? FLOOD_TRIAD_ROW
      : id === "R-prove"
        ? FLOOD_PROVE_ROW
        : id === "R-question"
          ? FLOOD_QUESTION_ROW
          : FLOOD_SITUATION_ROWS.find((r) => r.id === id)!;

// ---- What the rows raise.

export interface FloodCandidate {
  readonly row: FloodCandidateRowId;
  readonly situation: FloodSituationRow["situation"];
  // The folded situation the facts showed (M7): "S9" for a revisit whose earlier stance the run
  // contradicts; the move still names S9b.
  readonly folded: "S9" | null;
  readonly move: string;
  readonly claim: string | null;
  readonly page: string;
  // The entry that raised it (its decisionKey is "<row>:<triggerSeq>", as wildfire's policy).
  readonly triggerSeq: number;
  readonly at: number;
  readonly card: boolean;
  // D3: "moment" picks go to checkMomentPick with `moment`; "reach" picks to checkPick.
  readonly check: "moment" | "reach";
  readonly moment: { readonly claim: string } | null;
  // For a wordless point: the affordance ids it would point at (the claim's displays; the time
  // slider; Start). Empty for a card.
  readonly points: readonly string[];
  // R-card only: an approved sibling sign pair exists for the claim on the page (D7, second half).
  readonly signPair: boolean | null;
  // R-resource only (plan 018 RC1): the resource offer's id (features/resources.ts FLOOD_RESOURCES).
  readonly resource?: string;
  // R-triad only (plan 018 FT2): the triad's id (contracts FLOOD_TRIADS). Plan 030 U7: R-intro-triad: the intro row the
  // record chooses at the raise (the presenter chooses again at delivery, from the record then).
  readonly triad?: string;
  // R-prove only (plan 020 PW1): the counterclaim and its counterpart, when it has one (its pair, as M4 reads pairs).
  readonly pair?: readonly string[];
}

export interface FloodSituationFact {
  readonly fact: FloodSituationFactId;
  readonly seq: number;
  readonly page: string;
  readonly claim: string | null;
}

// The facts the rows read, as the flood snapshot gives them (seen-enough with `tiers: true`;
// stances and positions with `claimTiers: true`).
export interface FloodSituationFacts {
  readonly seenEnough: FloodSeenEnough;
  readonly claimTiers: FloodClaimTiers;
}

export interface FloodSituationsOptions {
  readonly decisions?: FloodScaffoldDecisionsInput;
  // Default: buildFloodSnapshot(entries, page, undefined, { tiers: true, claimTiers: true }).
  readonly facts?: (entries: readonly EvidenceEntry[], page: string) => FloodSituationFacts;
  // Reach's page fact of a claim on a page (`in-full`, `in-part-only`, ...). Default: the flood
  // snapshot's claims part of the record so far, read once per page (the page fact depends only on
  // the map and the page; unit H1 cached it the same way).
  readonly pageReveals?: (page: string, claim: string, entries: readonly EvidenceEntry[]) => string | null;
  // Whether a sibling sign can be posed on the page (D7's second half). Default: never.
  readonly signPoseable?: (page: string) => boolean;
  // Plan 018 FT2: whether triad `triad` can come up on `page` (triads=1 with a family at least as large as the triad,
  // every sign in the table, the target a statement of the page). Default: never (no triad is raised).
  readonly triadPoseable?: (page: string, triad: string) => boolean;
  // Plan 018 FT2: the triads the record shows were put up (default: features/statement-family.ts's reading,
  // `floodTriadsShown`).
  readonly triadsShown?: (entries: readonly EvidenceEntry[]) => ReadonlySet<string>;
  // Plan 020, unit PA1 (the owner, 2026-12-08: "1) yes", the revisit spacing; docs/completion/020-PA1.md): R-revisit
  // brings a claim back only when at least this many OTHER runs have started after the student's latest answer to it
  // and have ended or been cut ("other": not the run that made the revisit's moment). Default 1; 0 is plan 018's rule
  // (a revisit at the first moment after the answer).
  readonly revisitAfterRuns?: number;
  // Plan 020 PW1: whether counterclaim `claim` can be put in the "Prove me wrong" card on `page` (prove=1 with the card
  // mounted). Default: never (no R-prove is raised; the E2/H2 harness passes none).
  readonly provePoseable?: (page: string, claim: string) => boolean;
  // Plan 020 PW1: the counterclaims the record shows were put in the card (default: floodProveShown).
  readonly proveShown?: (entries: readonly EvidenceEntry[]) => ReadonlySet<string>;
  // Plan 021 OX4 (OX-D2 (b)): the open page has a question field, so R-question may be raised on its view pages.
  // Default: never.
  readonly questionPoint?: boolean;
  // Plan 021 OX4 (OX-D6 (c)): whether a page-entered at entry `e` continues the host page's visit (a map switch on the
  // open page, open-hazbot.ts floodOpenMapSwitch). Default: never (every entry is a new visit, as before).
  readonly continuesVisit?: (e: EvidenceEntry) => boolean;
  // Plan 030 U7: the intro sequence (intro=1). Absent: none of its rows is raised.
  readonly intro?: FloodIntroSituations;
  // Plan 030 Part C: the arc (intro=1). Absent: neither R-adapt nor R-author is raised.
  readonly arc?: FloodArcSituations;
}

// Plan 030 Part C: what the situations need for the arc.
export interface FloodArcSituations {
  // The curriculum's page list (curricula/index.ts introScopeListOf) and its stage boundaries (evidence/arc-stages.ts
  // arcStagesOf).
  readonly pageOrder: readonly string[];
  readonly stages: ArcStageBoundaries;
  // The statements "Test this" may take up on the page (evidence/claims.ts testFromIdsOf).
  readonly testFromIds: ReadonlySet<string>;
}

// Plan 030 U7: what the situations need for the intro sequence.
export interface FloodIntroSituations {
  // The curriculum's intro rows that may be posed (evidence/intro-sequence.ts introEligibleRows), authored order.
  readonly rows: readonly IntroTriadRow[];
  // The curriculum's page order (K12) and K16 page -> activity, for the anchor page.
  readonly pageOrder: readonly string[];
  readonly questionPages?: Readonly<Record<string, string>>;
  // The reader port (default flood's, sims/flooding-model/facts/intro-reader.ts).
  readonly reader?: IntroReader;
  // Whether the activity's sequence has faded (B9 Q3; default never).
  readonly faded?: (entries: readonly EvidenceEntry[]) => boolean;
}

// ---- Plan 020, unit PW1: counterclaims ("Prove me wrong").

// The record's mark of a counterclaim's posing (evidence/prove.ts), re-exported for the situations' readers.
export { PROVE_KEY_PREFIX, isProvePosing, floodProveShown };

// The rival statements of the unretired triads (a sign of stance "against" that is an approved statement, not a
// proposal).
const TRIAD_RIVALS: ReadonlySet<string> = new Set(FLOOD_TRIADS.filter((t) => !t.retired).flatMap((t) => t.signs.filter((x) => x.stance === "against" && !x.proposed).map((x) => x.ref)));

// The COUNTERABLE claims of a page: a statement the student could disprove with the model. Drawn from the misconception
// side of the claim map's counterpart pairs (`see-counterpart`) and the rival statements of the triads; each one
//  - a claim (contracts STATEMENT_CLAIM_KINDS gives it a claim kind; an "about" label, `outside-the-model` among them,
//    is never counterable),
//  - whose reveal (its counterpart's, for one that points at one) is not cannot-show, with a seen-enough condition,
//  - poseable on the page (its statement's `pages`, curricula/open-pages.ts `onPage`),
//  - and not held (FLOOD_NEVER_POSED).
// Nothing shown to the student says which side of a pair a claim is.
export function floodCounterable(page: string): string[] {
  return FLOOD_CLAIM_MAP.claims
    .filter((c) => {
      if (FLOOD_NEVER_POSED.includes(c.id)) return false;
      const cp = floodCounterpart(c.id);
      const misconceptionSide = cp !== null && isMisconception(c.id);
      if (!misconceptionSide && !TRIAD_RIVALS.has(c.id)) return false;
      const kind = STATEMENT_CLAIM_KINDS[c.id];
      if (kind === undefined || !("claim" in kind)) return false;
      const r = ownReveal(c.id);
      if (r === undefined || r.kind === "cannot-show" || c.seenEnough === undefined) return false;
      return poseableOnPage(c.id, page);
    })
    .map((c) => c.id)
    .sort();
}

// The counterclaims a seen-enough moment for `claim` makes due on `page`: the counterable claims that are `claim` itself
// or whose counterpart it is.
export function floodCounterclaimsAt(claim: string, page: string): string[] {
  return floodCounterable(page).filter((x) => x === claim || floodCounterpart(x) === claim);
}

// Plan 018 FT2: the triads the record shows were put up: an `action-dispatched` showSigns whose ideas are exactly a
// flood triad's sign refs, in order (features/statement-family.ts `triadsShown`, the same reading; repeated here so this
// module stays free of the page's modules).
export function floodTriadsShown(entries: readonly EvidenceEntry[]): Set<string> {
  const out = new Set<string>();
  for (const e of entries) {
    if (e.kind !== "action-dispatched" || e.action.type !== "showSigns") continue;
    const ideas = e.action.signs.map((x) => x.idea);
    for (const t of FLOOD_TRIADS) if (t.signs.length === ideas.length && t.signs.every((x, i) => x.ref === ideas[i])) out.add(t.id);
  }
  return out;
}

// Plan 018 FT2, T1 (c): the condition claims of an effect claim: condition claims sharing one of its causes, by id.
export function floodConditionsOf(effect: string): string[] {
  const e = FLOOD_CLAIM_MAP.claims.find((c) => c.id === effect);
  if (!e || e.claimKind !== "effect" || e.causes.length === 0) return [];
  return FLOOD_CLAIM_MAP.claims
    .filter((c) => c.claimKind === "condition" && c.causes.some((x) => e.causes.includes(x)))
    .map((c) => c.id)
    .sort();
}

const triadById = (id: string): TriadRow | undefined => FLOOD_TRIADS.find((t) => t.id === id);
// The unretired triads serving a claim, in the bank's authored order.
const triadsServing = (claim: string): TriadRow[] => {
  const serving = new Set(FLOOD_CLAIM_PATHS.triads.filter((t) => !t.retired && t.serves.includes(claim)).map((t) => t.id));
  return FLOOD_TRIADS.filter((t) => serving.has(t.id));
};

// ---- Static reads of the map (pure, computed once).

const recordOf = (id: string): ClaimMapRecord | undefined => FLOOD_CLAIM_MAP.claims.find((c) => c.id === id);

export function floodCounterpart(id: string): string | null {
  for (const c of FLOOD_CLAIM_MAP.claims) {
    if (c.reveal.kind !== "see-counterpart") continue;
    if (c.id === id) return c.reveal.counterpart;
    if (c.reveal.counterpart === id) return c.id;
  }
  return null;
}

const ownReveal = (id: string): ClaimMapRecord["reveal"] | undefined => {
  let r = recordOf(id)?.reveal;
  if (r?.kind === "see-counterpart") r = recordOf(r.counterpart)?.reveal;
  return r;
};

// The displays a claim reads (its counterpart's for a misconception that points at one).
export function floodClaimDisplays(id: string): string[] {
  const r = ownReveal(id);
  return r?.kind === "conditions" ? [...new Set(r.read.map((x) => x.display))].sort() : [];
}

// The claims a page can reveal for the rows: a seen-enough condition, available on the page.
export function floodPageClaims(page: string): string[] {
  return FLOOD_CLAIM_MAP.claims
    .filter((c) => c.seenEnough !== undefined && !FLOOD_NEVER_POSED.includes(c.id))
    .filter((c) => {
      const r = ownReveal(c.id);
      return r?.kind === "conditions" && onPage((r.availableOn ?? []).map((a) => a.page), page);
    })
    .map((c) => c.id)
    .sort();
}

// Plan 020, unit PA1, fix 4 (the owner, 2026-12-08, verbatim: "Let page claims go before repeats for 4."): where a
// card's claim sorts on `page`, among cards due at one time (flood-scheduler.ts's priority order; no claim's content
// changes). Exactly, for a page in the activity order (contracts FLOOD_PAGE_IDS: Concord's sequence 678, the same
// order as curricula/geo-flood-678/index.ts FLOOD_PAGE_ORDER), with the claim's approved statement row (contracts
// FLOOD_STATEMENTS) and its `pages`:
//  - OWN: `pages` lists `page` and no page before it in the activity order;
//  - REPEAT: `pages` lists `page` AND at least one page before it (floodClaimIsRepeat);
//  - NOT THE PAGE'S: `pages` does not list `page`, or the claim has no statement row (the page refuses such a card).
// floodClaimOrder is 0 for OWN and 1 for the other two: own claims go first, and repeats and claims not of the page
// keep their order as before among themselves (so a card the page refuses is still refused where it was, recorded as
// before, and costs nothing). A page not in the activity order (the open page's view pages `open:<map>`, which reach
// their maps' pages through curricula/open-pages.ts onPage) gives 0 for every claim: no reordering there. E.g.
// ST-F-042 (pages a1p7, a2p1, a5p2) is own on a1p7 and a repeat on a2p1 and a5p2; ST-F-005 (a2p1) is own on a2p1;
// ST-F-001 (a1p7) is own on a1p7 and not a2p1's.
const FLOOD_ORDER_INDEX = new Map<string, number>(FLOOD_PAGE_IDS.map((p, i) => [p, i]));
const statementPages = (claim: string): readonly string[] | undefined =>
  (FLOOD_STATEMENTS as readonly { id: string; pages: readonly string[] }[]).find((s) => s.id === claim)?.pages;
export function floodClaimIsRepeat(claim: string, page: string): boolean {
  const at = FLOOD_ORDER_INDEX.get(page);
  const pages = statementPages(claim);
  if (at === undefined || pages === undefined || !pages.includes(page)) return false;
  return pages.some((q) => (FLOOD_ORDER_INDEX.get(q) ?? Infinity) < at);
}
export function floodClaimOrder(claim: string, page: string): 0 | 1 {
  if (!FLOOD_ORDER_INDEX.has(page)) return 0;
  const pages = statementPages(claim);
  return pages !== undefined && pages.includes(page) && !floodClaimIsRepeat(claim, page) ? 0 : 1;
}

const isMisconception = (id: string): boolean => recordOf(id)?.nodeKind === "misconception";
const poseableOnPage = (id: string, page: string): boolean => {
  const pages = (FLOOD_STATEMENTS as readonly { id: string; pages: readonly string[] }[]).find((s) => s.id === id)?.pages;
  return pages !== undefined && onPage(pages, page);
};

// D7: the side of a pair the card poses.
export function pairCardClaim(a: string, b: string, page: string, side: "knowledge" | "rival"): string {
  const [k, m] = isMisconception(a) ? [b, a] : [a, b];
  const [first, second] = side === "knowledge" ? [k, m] : [m, k];
  if (poseableOnPage(first, page)) return first;
  if (poseableOnPage(second, page)) return second;
  return first;
}
const knowledgeSide = (a: string, b: string): string => (isMisconception(a) ? b : a);

// D7, second half: an approved sibling sign pair for a claim on a page (the definition of
// unit H1's D7-signs switch).
export function floodSignPair(claim: string, page: string): boolean {
  return FLOOD_CLAIM_PATHS.triads.some(
    (t) => !t.retired && t.serves.includes(claim) && onPage(t.fits.pages, page) && t.positions.filter((p) => p.wordsInTable).length >= 2 && t.positions.some((p) => p.ref === claim && p.wordsInTable),
  );
}

// D6 (M3): whether the stance surface asks the evidence request after an agree or disagree on a
// claim: "run-can-bear" = the statement has a claim record whose reveal (its counterpart's) is not
// cannot-show (the rule unit I2 built, features/flood-statement.ts floodBearsOnRuns); "always".
export function evidenceRequestAsked(claim: string, d6: FloodScaffoldDecisions["d6"]): boolean {
  if (d6 === "always") return true;
  const r = ownReveal(claim);
  return r !== undefined && r.kind !== "cannot-show";
}

const loadTab = (page: string): string => FLOOD_LOAD_TABS[page] ?? "graph";

const POINTER: ReadonlySet<string> = new Set(["SimulationMouseEnter", "SimulationMouseLeave"]);

// A student act, for the quiet interval and P0 (E2's harness: every simulation event but a pointer
// move, and every answer saved): a student's student-event other than a pointer move; a statement
// answer; a thinking save; a "Why?" reply; an opening answer.
// Plan 031 iteration 3, I3-T1: the anchor R-first-run points at (was the literal in its raise).
export const FLOOD_FIRST_RUN_ANCHOR = "start-stop-button";

export function isFloodStudentAct(e: EvidenceEntry): boolean {
  if (e.kind === "student-event") return e.actor === "student" && !POINTER.has(e.name);
  if (e.kind === "statement") return e.response !== null;
  if (e.kind === "opening") return e.phase === "answer";
  return e.kind === "thinking" || e.kind === "rationale";
}

const defaultFacts = (entries: readonly EvidenceEntry[], page: string): FloodSituationFacts => {
  const s = buildFloodSnapshot(entries, page, undefined, { tiers: true, claimTiers: true });
  return { seenEnough: s.seenEnough!, claimTiers: s.claimTiers! };
};

const revealsCache = new Map<string, ReadonlyMap<string, string>>();
const defaultPageReveals = (page: string, claim: string, entries: readonly EvidenceEntry[]): string | null => {
  let m = revealsCache.get(page);
  if (m === undefined) {
    const part = buildFloodSnapshot(entries, page, { map: FLOOD_CLAIM_MAP, paths: FLOOD_CLAIM_PATHS }).claims!;
    revealsCache.set(page, (m = new Map(part.reach.claims.map((c) => [c.id, c.reveals]))));
  }
  return m.get(claim) ?? null;
};

// E2's severalTogether (unit F4's P3): two consecutive runs differ in two or more settings, and no
// two runs differ in exactly one.
export function severalTogether(runs: readonly (readonly unknown[])[]): boolean {
  let several = false;
  let one = false;
  for (let i = 0; i < runs.length; i++)
    for (let j = i + 1; j < runs.length; j++) {
      const d = runs[i]!.filter((x, k) => x !== runs[j]![k]).length;
      if (d === 1) one = true;
      if (d >= 2 && j === i + 1) several = true;
    }
  return several && !one;
}

// ---- The stateful reader of the rows. `observe(e, fired)` is shown every record entry in order,
// with the triggers the scaffold trigger reader fired for it (readAll), and returns what the rows
// raise at that entry. `reoffer` takes the cards the scheduler held at a leave (D8) at the next
// entry to their page, under the same narrowing.

export interface FloodSituations {
  // `early`: raised by a run's close decided at this entry BEFORE its own triggers (they belong to
  // the visit that was open before the entry); `candidates`: raised by the entry itself.
  observe(e: EvidenceEntry, fired: readonly FloodTriggerFired[]): { readonly early: readonly FloodCandidate[]; readonly candidates: readonly FloodCandidate[]; readonly facts: readonly FloodSituationFact[] };
  reoffer(held: readonly FloodCandidate[], e: EvidenceEntry): readonly FloodCandidate[];
}

interface PendingClose {
  readonly kind: "run-ended" | "run-cut";
  readonly seq: number;
  readonly at: number;
  readonly page: string;
  readonly startedSeq: number;
}

interface Signal {
  readonly seq: number;
  readonly name: string;
  readonly value: string | null;
}

export function createFloodSituations(opts: FloodSituationsOptions = {}): FloodSituations {
  const dec = floodScaffoldDecisions(opts.decisions);
  const factsOf = opts.facts ?? defaultFacts;
  const revealsOf = opts.pageReveals ?? defaultPageReveals;
  const signPoseable = opts.signPoseable ?? (() => false);
  const triadPoseable = opts.triadPoseable ?? null;
  const shownOf = opts.triadsShown ?? floodTriadsShown;
  // Plan 020 PW1.
  const provePoseable = opts.provePoseable ?? null;
  const proveShownOf = opts.proveShown ?? floodProveShown;
  // Plan 021 OX4.
  const questionPoint = opts.questionPoint === true;
  const continuesVisit = opts.continuesVisit ?? (() => false);
  let questionPointed = false;
  const rowOn = (r: FloodSituationRow) => dec.d10 === "approved" || !r.newMove;

  const seen: EvidenceEntry[] = [];
  const moments: FloodSeenEnoughMoment[] = [];
  let page: string | null = null;
  let visitNo = 0;
  let visitStartSeq = 0;
  let tab: string | null = null;
  let actedThisVisit = false;
  // Plan 031 iteration 3, I3-T1: whether the page tour rang Start in this visit (a `pulse start-stop-button` of source
  // script): the tour's last stop already points at Start, so R-first-run is not raised after it (one Start point).
  let tourRangStart = false;
  let once = new Set<string>();
  const runEver = new Set<string>(); // pages with a run started
  const openRun = new Map<string, number>(); // page -> startedSeq of its open run
  const signals = new Map<number, Signal[]>(); // run startedSeq -> the student's attention events
  let pending: PendingClose | null = null;
  const runSettings = new Map<string, unknown[][]>(); // page -> each run's [rain, storm, water]
  // Plan 020, unit PA1: the start seqs of the runs that have ended or been cut (any page), for the revisit spacing.
  const revisitAfterRuns = opts.revisitAfterRuns ?? 1;
  const closedRuns: number[] = [];

  const make = (row: FloodSituationRow, claim: string | null, e: EvidenceEntry, p: string, extra: Partial<FloodCandidate> = {}): FloodCandidate => ({
    row: row.id,
    situation: row.situation,
    folded: null,
    move: row.move,
    claim,
    page: p,
    triggerSeq: e.seq,
    at: e.at,
    card: row.card,
    check: row.check === "moment" && dec.d3 === "moment" ? "moment" : "reach",
    moment: null,
    points: [],
    signPair: null,
    ...extra,
  });
  const add = (out: FloodCandidate[], c: FloodCandidate): void => {
    if (!rowOn(rowOf(c.row))) return;
    if (c.claim !== null && FLOOD_NEVER_POSED.includes(c.claim)) return;
    // Plan 030 BR2 (the owner on the first browser run: BR-cmm-clash yes; ordinary cards wait): while the intro sequence
    // is live on the candidate's page (intro=1, the page offers intro rows, no intro triad answered there yet, not faded),
    // no ordinary statement card (R-card, R-revisit, R-triad) and no counterclaim (R-prove, "Change my mind") is raised.
    // Not recorded in `once`, so the prior paradigm resumes at its next moment once the intro triad is answered. Without
    // the intro option (intro off) nothing here runs.
    if (intro !== null && INTRO_LIVE_HOLDS.has(c.row) && introLive(c.page)) return;
    // Plan 030 U7: an intro row once per raising entry (its own rules say when; they hold across a visit's runs).
    const k = c.row === "R-triad" ? `R-triad|${c.triad ?? ""}` : isIntroRow(c.row) ? `${c.row}|${c.triggerSeq}` : `${c.row}|${c.claim ?? ""}`;
    if (once.has(k)) return;
    once.add(k);
    out.push(c);
  };

  // Plan 018 FT2: a triad that may come up on page `p` now: unretired, posable here (the page's `triadPoseable`), not
  // shown before in the record, not raised on this visit.
  const eligible = (t: TriadRow | undefined, p: string): t is TriadRow =>
    t !== undefined && !t.retired && triadPoseable !== null && triadPoseable(p, t.id) && !once.has(`R-triad|${t.id}`) && !shownOf(seen).has(t.id);
  // T1 (a): the triad in place of the R-card for `claim` at the moment on entry `e`, or null.
  const triadInPlaceOf = (claim: string, e: EvidenceEntry, p: string): string | null => {
    if (triadPoseable === null || once.has(`R-card|${claim}`)) return null;
    const ts = FLOOD_TRIADS.filter((t) => t.target === claim && eligible(t, p));
    if (ts.length === 0) return null;
    const before = factsOf(
      seen.filter((x) => x.seq < e.seq),
      p,
    ).claimTiers.claims.find((r) => r.id === claim)?.position.path;
    return before === "P2" || before === "P3" ? ts[0]!.id : null;
  };
  // T1 (c): the route step's triad at entry `e` on page `p`, or null.
  const routeTriad = (p: string): TriadRow | null => {
    if (triadPoseable === null) return null;
    const rows = factsOf(seen, p).claimTiers.claims;
    const kindOf = (id: string) => recordOf(id)?.claimKind ?? null;
    const attested = rows.filter((r) => r.attested.length > 0).map((r) => r.id);
    const factors = attested.filter((id) => kindOf(id) === "effect" || kindOf(id) === "condition");
    if (factors.length >= 2) {
      const first = triadById(FLOOD_ROUTE_TRIADS[0]);
      if (eligible(first, p)) return first;
      const second = triadById(FLOOD_ROUTE_TRIADS[1]);
      if (shownOf(seen).has(FLOOD_ROUTE_TRIADS[0]) && eligible(second, p)) return second;
    }
    for (const eff of attested.filter((id) => kindOf(id) === "effect").sort()) {
      for (const c of floodConditionsOf(eff)) {
        const t = triadsServing(c).find((x) => eligible(x, p));
        if (t !== undefined) return t;
      }
    }
    return null;
  };

  const momentGroup = (e: EvidenceEntry, p: string, group: readonly FloodSeenEnoughMoment[], out: FloodCandidate[], facts: FloodSituationFact[]): void => {
    const tiers = factsOf(seen, p).claimTiers;
    const latestStance = (c: string) => {
      const st = tiers.claims.find((r) => r.id === c)?.stances.filter((s) => s.seq < e.seq) ?? [];
      return st.length > 0 ? st[st.length - 1]! : null;
    };
    const showing = tab ?? loadTab(p);
    const attended = (m: FloodSeenEnoughMoment): { proposed: boolean; refined: boolean } => {
      const disp = floodClaimDisplays(m.claim);
      const sig = (signals.get(m.startedSeq) ?? []).filter((s) => s.seq > visitStartSeq && s.seq <= e.seq);
      const proposed =
        m.how === "pause" ||
        sig.some((s) => (s.name === "SidePanelTabChanged" && s.value !== null && disp.includes(s.value)) || (s.name === "MapLayerChanged" && disp.includes("maps")) || s.name === "TimeSliderChanged");
      return { proposed, refined: proposed || disp.includes(showing) };
    };
    const revisit = (m: FloodSeenEnoughMoment, response: string, stanceSeq: number) => {
      // Plan 020, unit PA1: the revisit spacing (see FloodSituationsOptions.revisitAfterRuns). Not raised: no fact,
      // no candidate (the claim's card is not raised either: the student has answered it).
      if (closedRuns.filter((r) => r > stanceSeq && r !== m.startedSeq).length < revisitAfterRuns) return;
      const contradicted = (!isMisconception(m.claim) && response === "disagree") || (isMisconception(m.claim) && response === "agree");
      if (contradicted) facts.push({ fact: "S9", seq: e.seq, page: p, claim: m.claim });
      add(out, make(rowOf("R-revisit"), m.claim, e, p, { folded: contradicted ? "S9" : null, moment: { claim: m.claim } }));
    };
    const card = (claim: string, m: FloodSeenEnoughMoment) => {
      // Plan 018 FT2, T1 (a): a triad in place of the card (see FLOOD_TRIAD_ROW).
      const t = triadInPlaceOf(claim, e, p);
      if (t !== null) {
        add(out, make(FLOOD_TRIAD_ROW, claim, e, p, { moment: { claim: m.claim }, triad: t }));
        // The triad took the claim's card for this visit: a later moment of the claim on this visit raises neither
        // another triad nor the card (as the R-card's own once-key would).
        once.add(`R-card|${claim}`);
        return;
      }
      const pair = floodSignPair(claim, p);
      const signs = dec.d7.signs === "preferred" && pair && signPoseable(p);
      add(out, make(rowOf("R-card"), claim, e, p, { moment: { claim: m.claim }, signPair: pair, ...(signs ? { move: "pose:sibling-sign" } : {}) }));
    };
    const point = (claim: string, m: FloodSeenEnoughMoment) => add(out, make(rowOf("R-display"), claim, e, p, { moment: { claim: m.claim }, points: floodClaimDisplays(claim) }));
    const done = new Set<string>();
    for (const m of group) {
      if (FLOOD_NEVER_POSED.includes(m.claim)) continue;
      const cp = floodCounterpart(m.claim);
      if (cp !== null) {
        const key = [m.claim, cp].sort().join("~");
        if (done.has(key)) continue;
        done.add(key);
        const members = group.filter((x) => x.claim === m.claim || x.claim === cp);
        let stanced = false;
        for (const x of members) {
          const st = latestStance(x.claim);
          if (st) {
            stanced = true;
            revisit(x, st.response, st.seq);
          }
        }
        if (!stanced && !latestStance(m.claim) && !latestStance(cp)) card(pairCardClaim(m.claim, cp, p, dec.d7.side), m);
        if (members.some((x) => !attended(x).refined)) point(knowledgeSide(m.claim, cp), m);
        continue;
      }
      const st = latestStance(m.claim);
      if (st) revisit(m, st.response, st.seq);
      else card(m.claim, m);
      if (!attended(m).refined) point(m.claim, m);
    }
    // Plan 020 PW1: the counterclaims the group makes due (see FLOOD_PROVE_ROW), after every other row's candidates.
    if (provePoseable !== null) {
      let shown: ReadonlySet<string> | null = null;
      // Plan 021 OX4 (OX-D7 (b), widened by the owner): on a view page of the open page, the pool (open-hazbot.ts
      // openProvePool): relevant claims with no stance, or tested claims associated with the question or claims. Null on
      // every other page: PW1's rule exactly as before.
      const pool = openProvePool(seen, p, e.seq);
      for (const m of group) {
        for (const x of floodCounterclaimsAt(m.claim, p)) {
          const stanced = latestStance(x) !== null;
          if ((pool === null ? stanced : !openProveAllows(pool, x, stanced)) || !provePoseable(p, x)) continue;
          if ((shown ??= proveShownOf(seen)).has(x)) continue;
          const cp = floodCounterpart(x);
          add(out, make(FLOOD_PROVE_ROW, x, e, p, { moment: { claim: m.claim }, pair: cp === null ? [x] : [x, cp] }));
        }
      }
    }
  };

  // S1 and S2 at a run's close, once its series (if any) is in.
  const close = (pc: PendingClose, out: FloodCandidate[]): void => {
    const f = factsOf(seen, pc.page);
    const e = seen.find((x) => x.seq === pc.seq)!;
    if (pc.kind === "run-cut") {
      const pastPeak = f.seenEnough.reads.some((r) => r.startedSeq === pc.startedSeq && r.conditions.includes("A"));
      if (!pastPeak) add(out, make(rowOf("R-slider"), null, e, pc.page, { points: ["time-slider"] }));
    }
    const onPage = floodPageClaims(pc.page);
    const answers = seen.filter((x) => x.kind === "statement" && x.response !== null && x.seq < pc.seq && onPage.includes(x.statementId));
    const last = answers[answers.length - 1];
    if (last === undefined || last.kind !== "statement") return;
    const c = last.statementId;
    const rv = revealsOf(pc.page, c, seen);
    if (rv !== "in-full" && rv !== "separate-page-piece") return;
    if (moments.some((m) => m.claim === c && (m.startedSeq === pc.startedSeq || m.with.includes(pc.startedSeq)))) return;
    add(out, make(rowOf("R-suggest"), c, e, pc.page));
  };

  // ---- Plan 030 U7: the intro sequence (see FLOOD_INTRO_RUNS_ROW). Reads only the record so far (`seen`).
  const intro = opts.intro ?? null;
  // Plan 030 round 4: by default, flood's port over the intro rows given (their intro-only holds and intro-only
  // statements; sims/flooding-model/facts/intro-reader.ts). Without intro rows nothing here runs.
  const introReader = intro?.reader ?? (intro !== null ? floodIntroReaderFor(intro.rows) : floodIntroReaderFor([]));
  // Plan 030 EA (the owner's round-5 EP-scope-per-page = once): one intro triad per activity (introRowsOnFor; flood's
  // two scope pages are different activities, so nothing changes here).
  const introRows = (p: string): IntroTriadRow[] => (intro === null ? [] : introRowsOnFor(seen, intro.rows, p, intro.pageOrder, intro.questionPages));
  // The activity's sequence is over: a row of the page was put up, or it faded.
  // Plan 030 BR2: the intro sequence is live on page `p` (see `add`).
  const introLive = (p: string): boolean => {
    // Plan 031 I3-F3: not live once the student has a claim and no triad was put up (introLiveFor).
    return introLiveFor(seen, introRows(p), intro?.faded?.(seen) ?? false);
  };
  const introDone = (rows: readonly IntroTriadRow[]): boolean => introShown(seen, rows).size > 0 || (intro?.faded?.(seen) ?? false);
  const introTriadCandidate = (e: EvidenceEntry, p: string, out: FloodCandidate[]): void => {
    const rows = introRows(p);
    // Plan 031 iteration 3, I3-F3: no intro triad for a student who already has a claim (evidence/intro-sequence.ts introHasClaim).
    if (rows.length === 0 || introDone(rows) || savedFrom(seen, p).length === 0 || introHasClaim(seen)) return;
    add(out, make(FLOOD_INTRO_TRIAD_ROW, null, e, p, { triad: rows[0]!.id }));
  };
  const introAtClose = (pc: PendingClose, out: FloodCandidate[]): void => {
    const rows = introRows(pc.page);
    if (rows.length === 0) return;
    const e = seen.find((x) => x.seq === pc.seq)!;
    const done = introDone(rows);
    const saved = savedFrom(seen, pc.page).length;
    const nudge = introNudgeAtClose({
      closed: closedRunsOn(seen, pc.page, floodRunLifecycle).length,
      saved,
      done,
      saveNudges: saveNudgesOn(seen, pc.page),
      supports: settledSigns(rows, introReader(seen, pc.page, pc.startedSeq, null), INTRO_SAVE_COUNTS).length > 0,
    });
    if (nudge === "R-intro-save") add(out, make(FLOOD_INTRO_SAVE_ROW, null, e, pc.page, { points: [INTRO_SAVE_ANCHOR] }));
    // Plan 030 round 3 (the owner's R2-Q3): after a run that flooded nothing, at the setting the page prescribes that the
    // run did not use (sims/flooding-model/facts/intro-runs-point.ts); otherwise at Start, as before.
    else if (nudge === "R-intro-runs") add(out, make(FLOOD_INTRO_RUNS_ROW, null, e, pc.page, { points: [floodIntroRunsPoint(seen, pc.page, pc.startedSeq, pc.seq, "start-stop-button")] }));
    // A triad still owed after a save (held back by the budget or a run): offered again at this close.
    if (!done && saved > 0) introTriadCandidate(e, pc.page, out);
  };
  // Plan 030 U7 (B3.3 "Hand-off": the intro triad's statements count as posed): once the record shows an intro row put
  // up on the page, its signs' cards are not raised again on this visit (as the R-card's own once-key).
  const introPosed = (e: EvidenceEntry, p: string): void => {
    if (e.kind !== "action-dispatched" || e.action.type !== "showSigns") return;
    for (const id of introShown([e], introRows(p))) for (const sg of introRows(p).find((r) => r.id === id)!.signs) once.add(`R-card|${sg}`);
  };

  // ---- Plan 030 Part C: the arc (see FLOOD_ADAPT_ROW). Reads only the record so far (`seen`).
  const arc = opts.arc ?? null;
  const arcStage = (p: string) => (arc === null ? null : effectiveStage(stageOf(arc.pageOrder, p, arc.stages), unpromptedAdaptations(seen)));
  const adaptAt = (e: EvidenceEntry, p: string, out: FloodCandidate[]): void => {
    if (arc === null || e.kind !== "statement" || arcStage(p) !== 2) return;
    const id = e.statementId;
    if (!arc.testFromIds.has(id) || adaptedFrom(seen, id) || !adaptMomentAt(seen, e, moments, floodCounterpart)) return;
    add(out, make(FLOOD_ADAPT_ROW, id, e, p, { points: [ARC_ADAPT_ANCHOR] }));
  };
  const authorAtClose = (pc: PendingClose, out: FloodCandidate[]): void => {
    if (arc === null || arcStage(pc.page) !== 3 || wroteOn(seen, pc.page)) return;
    const held = heldStatements(seen);
    const shown = moments.filter((m) => m.startedSeq === pc.startedSeq || m.with.includes(pc.startedSeq)).flatMap((m) => [m.claim, floodCounterpart(m.claim)]);
    if (shown.some((c) => c !== null && held.has(c))) return;
    add(out, make(FLOOD_AUTHOR_ROW, null, seen.find((x) => x.seq === pc.seq)!, pc.page, { points: [ARC_AUTHOR_ANCHOR] }));
  };

  const observe = (e: EvidenceEntry, fired: readonly FloodTriggerFired[]) => {
    seen.push(e);
    const early: FloodCandidate[] = [];
    const out: FloodCandidate[] = [];
    const facts: FloodSituationFact[] = [];
    // A run's close waits for its series: decide it now unless this entry is that series, or the
    // record's own `abandoned` entry for the cut (written between the cut and its series).
    const isItsSeries = pending !== null && e.kind === "time-course" && e.sim !== "lab" && e.endedSeq === pending.seq;
    if (pending !== null && !isItsSeries && e.kind !== "abandoned") {
      const pc = pending;
      pending = null;
      close(pc, early);
      if (intro !== null) introAtClose(pc, early);
      if (arc !== null) authorAtClose(pc, early);
    }
    for (const f of fired) {
      if (f.trigger === "page-left") {
        // S3 (a fact, no move): several settings moved together on the visit's page, with no pair
        // of runs one setting apart (E2's severalTogether, as unit F4's P3).
        if (severalTogether(runSettings.get(f.page) ?? [])) facts.push({ fact: "S3", seq: e.seq, page: f.page, claim: null });
      } else if (f.trigger === "page-entered") {
        page = f.page;
        visitNo = f.visit;
        visitStartSeq = f.seq;
        tab = null;
        actedThisVisit = false;
        tourRangStart = false;
        once = new Set();
        // Plan 021 OX4: the question point is once per HOST visit (a map switch continues it).
        if (!continuesVisit(e)) questionPointed = false;
      } else if (f.trigger === "returned") {
        if (f.leftOpen !== null && !f.leftOpen.conditionsMet.includes("A")) add(out, make(rowOf("R-slider"), null, e, f.page, { points: ["time-slider"] }));
      }
    }
    const p = e.rung ?? page;
    if (p !== null && page !== null) {
      // The student's first act on the visit: P0 (D9).
      if (e.kind === "action-dispatched" && e.source === "script" && e.action.type === "pulse" && (e.action as { readonly anchor?: string }).anchor === FLOOD_FIRST_RUN_ANCHOR) tourRangStart = true;
      if (!actedThisVisit && isFloodStudentAct(e)) {
        actedThisVisit = true;
        const startsHere = fired.some((f) => f.trigger === "run-started");
        const allowed = dec.d9 === "first-act" || visitNo >= 2;
        if (!runEver.has(p) && !startsHere && allowed && !tourRangStart) add(out, make(rowOf("R-first-run"), null, e, p, { points: [FLOOD_FIRST_RUN_ANCHOR] }));
      }
      if (e.kind === "student-event") {
        const value = (e.data as { value?: unknown } | null | undefined)?.value;
        if (e.name === "SidePanelTabChanged" && typeof value === "string") tab = value;
        const run = openRun.get(p);
        if (run !== undefined && e.actor === "student" && (e.name === "SidePanelTabChanged" || e.name === "MapLayerChanged" || e.name === "TimeSliderChanged")) {
          (signals.get(run) ?? signals.set(run, []).get(run)!).push({ seq: e.seq, name: e.name, value: typeof value === "string" ? value : null });
        }
      }
      for (const f of fired) {
        if (f.trigger === "run-started") {
          // Plan 021 OX4 (OX-D2 (b)): a run starting on a view page with no question in force on the host.
          if (questionPoint && !questionPointed && openNoQuestionAt(seen, p, e.seq)) {
            questionPointed = true;
            add(out, make(FLOOD_QUESTION_ROW, null, e, p, { points: ["question"] }));
          }
          runEver.add(p);
          openRun.set(p, f.seq);
          const d = (e.kind === "student-event" ? e.data : null) as Record<string, unknown> | null;
          (runSettings.get(p) ?? runSettings.set(p, []).get(p)!).push([d?.rainIntensity ?? null, d?.stormDuration ?? null, d?.startingWaterLevel ?? null]);
        } else if (f.trigger === "run-ended" || f.trigger === "run-cut") {
          const startedSeq = f.trigger === "run-cut" ? f.startedSeq : openRun.get(p);
          openRun.delete(p);
          if (startedSeq !== undefined) closedRuns.push(startedSeq);
          if (startedSeq !== undefined) pending = { kind: f.trigger, seq: e.seq, at: e.at, page: p, startedSeq };
        } else if (f.trigger === "stance-given" && f.source === "statement") {
          const row = factsOf(seen, p).claimTiers.claims.find((r) => r.id === f.statementId);
          if (!runEver.has(p)) facts.push({ fact: "S5", seq: e.seq, page: p, claim: f.statementId });
          if (row?.position.position === "stated-nothing-behind" && (f.response === "agree" || f.response === "disagree")) facts.push({ fact: "S8", seq: e.seq, page: p, claim: f.statementId });
          if (row?.position.path === "P3" && f.response === "agree" && row.kind !== null && "claim" in row.kind && (row.kind.claim === "effect" || row.kind.claim === "condition")) facts.push({ fact: "S6", seq: e.seq, page: p, claim: f.statementId });
          // Plan 030 Part C, C-U3: R-adapt at the answer (the card now shows "Test this").
          if (arc !== null) adaptAt(e, p, out);
        }
      }
      const group = fired.flatMap((f) => (f.trigger === "seen-enough" ? [f.moment] : []));
      if (group.length > 0) {
        moments.push(...group);
        momentGroup(e, p, group, out, facts);
      }
      // Plan 018 FT2, T1 (c): the route steps, at a stance or a page entry.
      if (triadPoseable !== null && fired.some((f) => (f.trigger === "stance-given" && f.source === "statement") || f.trigger === "page-entered")) {
        const t = routeTriad(p);
        if (t !== null) add(out, make(FLOOD_TRIAD_ROW, t.target, e, p, { situation: "route", check: "reach", triad: t.id }));
      }
      // Plan 030 U7: the intro triad at a save of a run of the page, or at a later entry to the page while owed.
      if (intro !== null) {
        introPosed(e, p);
        if ((e.kind === "saved" && e.page === p && e.frame === undefined) || fired.some((f) => f.trigger === "page-entered")) introTriadCandidate(e, p, out);
      }
    }
    if (isItsSeries && pending !== null) {
      const pc = pending;
      pending = null;
      close(pc, out);
      if (intro !== null) introAtClose(pc, out);
      if (arc !== null) authorAtClose(pc, out);
    }
    return { early, candidates: out, facts };
  };

  const reoffer = (held: readonly FloodCandidate[], e: EvidenceEntry): FloodCandidate[] => {
    const out: FloodCandidate[] = [];
    for (const c of held) add(out, { ...c, at: e.at });
    return out;
  };

  return { observe, reoffer };
}
