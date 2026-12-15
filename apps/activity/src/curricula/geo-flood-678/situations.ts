// Plan 019, unit A7: flood's situations table parameters (K10), the owner's decisions D3 to D10 with their defaults,
// and the rows, moved here VERBATIM from engine/external/flood-situations.ts (which re-exports every name below, so its
// readers and tests are unchanged) so the flood curriculum can carry it as a member. Data only: this file imports
// nothing but contracts (curricula/geo-flood-678/index.ts's rule: sims/ may import it).

// ---- The owner's decisions D3 to D10 as options (plan 018, "Owner decisions needed"; answers of
// 2026-12-05). Each default is the recommendation, or the owner's answer where it differs; the
// other value is the alternative, so a different answer is a configuration change.
export interface FloodScaffoldDecisions {
  // D3 (M1): how picks at a seen-enough moment are checked. "moment" = TD6's moment check
  // (claims/pick.ts checkMomentPick), the owner's (a). "reach" = (c), leave reach as it is: the
  // pick goes to checkPick, which refuses a claim already evidenced. (b), widening reach itself, is
  // not built: it changes reach's rule (a Boundary of plan 018).
  readonly d3: "moment" | "reach";
  // D4: the budget, and whether the interface's prompts count against it.
  // Plan 020, unit PA1 (the owner, 2026-12-08, verbatim: "one card per run yes"; docs/completion/020-PA1.md): `per`,
  // what the budget's maxMoves and maxCards count over. "visit" = a page visit (plan 018's D4 as built; absent means
  // "visit"). "run" = a RUN: the counts start again at each run's Start (the `run-started` trigger on the visit's
  // page) as well as at the page's entry, so the stretch from the entry to the first Start is a budget of its own.
  // quietMs, maxResources (per visit), the D8 hold and "no card during a run" are unchanged.
  // Plan 020, unit PA1, the owner's follow-up ("3) yes -- per run and four"): `maxVisitMoves`, a cap on the engine
  // moves of a whole page VISIT, counted as maxMoves counts them (every move the budget counts), on top of the per-run
  // budget. Absent: no cap.
  readonly d4: { readonly maxMoves: number; readonly maxCards: number; readonly quietMs: number; readonly promptsCount: boolean; readonly per?: "visit" | "run"; readonly maxVisitMoves?: number };
  // D5 (M2): "priority" = revisit, card, S2, S4, S1, P0 among candidates due at one time;
  // "first-come" = by due time only (E2's design as first written).
  readonly d5: "priority" | "first-come";
  // D6 (M3): the evidence request only after a stance on a claim a Flood Explorer run can bear on
  // ("run-can-bear"), or after every agree or disagree ("always").
  readonly d6: "run-can-bear" | "always";
  // D7 (M4, read as a rule by the orchestrator): which side of a pair the card poses, and whether
  // an approved sibling sign pair is preferred over the card where signs can be posed.
  readonly d7: { readonly side: "knowledge" | "rival"; readonly signs: "preferred" | "never" };
  // D8 (M6): a card may be shown while the run is paused past the peak; a card still held by an
  // open run when the student leaves is offered at the next entry to that page.
  readonly d8: { readonly pausedPastPeak: boolean; readonly heldToNextEntry: boolean };
  // D9 (M8): the first-run offer at the first act ("first-act"), or only on a return ("returned-only").
  readonly d9: "first-act" | "returned-only";
  // D10: the new moves (revisit-stance, suggest-comparison, offer-first-run) and the rule
  // channel. "withheld": R-revisit, R-suggest and R-first-run raise nothing.
  readonly d10: "approved" | "withheld";
}

export const FLOOD_SCAFFOLD_DEFAULTS: FloodScaffoldDecisions = {
  d3: "moment",
  // Plan 020, unit PA1: per "run" and at most 4 moves a visit (was absent, i.e. per page visit with no cap:
  // `d4: { maxMoves: 2, maxCards: 1, quietMs: 20_000, promptsCount: false }`).
  d4: { maxMoves: 2, maxCards: 1, quietMs: 20_000, promptsCount: false, per: "run", maxVisitMoves: 4 },
  d5: "priority",
  d6: "run-can-bear",
  d7: { side: "knowledge", signs: "preferred" },
  d8: { pausedPastPeak: true, heldToNextEntry: true },
  d9: "first-act",
  d10: "approved",
};

// ---- The rows (data).

export type FloodSituationRowId = "R-revisit" | "R-card" | "R-suggest" | "R-display" | "R-slider" | "R-first-run";

// Plan 018, unit RC1: a candidate's row is a row of the situations table, or the resource row (FLOOD_RESOURCE_ROW),
// which is not a situation of the table: its candidates come from the resource reader (features/resources.ts),
// handed to the scaffold by the page (flood-scheduler.ts FloodResourceOffers).
// Plan 020, unit PW1: "R-prove", the "Prove me wrong" counterclaim (engine/external/flood-situations.ts FLOOD_PROVE_ROW),
// raised only when the page says counterclaims can be posed (prove=1); not a row of FLOOD_SITUATION_ROWS.
// Plan 021, unit OX4: "R-question", OX-D2's wordless point at the question field on the open page (engine/external/
// flood-situations.ts FLOOD_QUESTION_ROW), raised only when the page says it has the field; not a row of
// FLOOD_SITUATION_ROWS.
// Plan 030, unit U7 (docs/plans/2026-12-10-030-intro-triads-investigation.md B3): the intro sequence's rows
// "R-intro-runs" (a wordless point at Start, toward N runs), "R-intro-save" (a wordless point at the save control) and
// "R-intro-triad" (the intro triad, chosen by the saved run), raised only with the page's intro option (intro=1);
// not rows of FLOOD_SITUATION_ROWS (engine/external/flood-situations.ts FLOOD_INTRO_*_ROW).
// Plan 030, Part C (units C-U3, C-U5; docs/plans/2026-12-10-030-intro-triads-investigation.md C3): the arc's rows
// "R-author" (a wordless point at the words box, stage 3), raised only with the page's arc option (intro=1); not a row
// of FLOOD_SITUATION_ROWS (engine/external/flood-situations.ts FLOOD_AUTHOR_ROW). Plan 031 unit M (M2; the owner,
// 2026-12-15: "Retire the nudge"; docs/completion/031-M.md): "R-adapt" (the point at the card's "Test this", stage 2) is
// RETIRED and removed from this type, with its situation "AD" and its drop "adapted".
export type FloodCandidateRowId = FloodSituationRowId | "R-resource" | "R-triad" | "R-prove" | "R-question" | "R-intro-runs" | "R-intro-save" | "R-intro-triad" | "R-author";

export interface FloodSituationRow {
  readonly id: FloodCandidateRowId;
  // Plan 018 FT2: "route" for a triad at the design's route steps (T1 (c)).
  // Plan 020 PW1: "PW" for a counterclaim posed in the "Prove me wrong" card (FLOOD_PROVE_ROW).
  // Plan 021 OX4: "OQ" for the open page's point at the question field (FLOOD_QUESTION_ROW).
  // Plan 030 U7: "IR", "IS", "IT" for the intro sequence's runs point, save point and triad.
  // Plan 030 Part C: "AU" (author: R-author). (Plan 031 M2: "AD", R-adapt's, removed.)
  readonly situation: "S9b" | "S7" | "S2" | "S4" | "S1" | "P0" | "P4" | "route" | "PW" | "OQ" | "IR" | "IS" | "IT" | "AU";
  // Situations folded into this row (M7); kept as recorded facts.
  readonly folds: readonly string[];
  // What raises it: trigger names (contracts FLOOD_SCAFFOLD_TRIGGERS, FLOOD_PROPOSAL_TRIGGERS),
  // or "first-act" (the student's first act on a page visit).
  readonly when: readonly string[];
  // The menu move (contracts MOVES or FLOOD_RULE_MOVES).
  readonly move: string;
  // A card (counted against the budget's one card; waits while a run is in progress).
  readonly card: boolean;
  readonly priority: number;
  // How a pick of it is checked: at a moment (D3) or by reach (checkPick).
  readonly check: "moment" | "reach";
  // What the student doing first drops it (a wordless point only).
  // Plan 021 OX4: "question-set" (the open page's question point, dropped when the student sets a question first).
  // Plan 030 U7: "saved" (the intro save point): dropped by a `saved` entry for a run of the page, or by a run's Start
  // (the save window closes at the next Start).
  // Plan 030 Part C: "authored" (R-author: dropped when the student writes in the think box on the page first). (Plan 031
  // M2: "adapted", R-adapt's, removed.)
  readonly dropWhen: "looked" | "run-started" | "question-set" | "saved" | "authored" | null;
  // A move the owner approved under D10 (raised only with d10 "approved").
  readonly newMove: boolean;
}

export const FLOOD_SITUATION_ROWS: readonly FloodSituationRow[] = [
  { id: "R-revisit", situation: "S9b", folds: ["S9"], when: ["seen-enough"], move: "revisit-stance", card: true, priority: 1, check: "moment", dropWhen: null, newMove: true },
  { id: "R-card", situation: "S7", folds: [], when: ["seen-enough"], move: "pose:flood-card", card: true, priority: 2, check: "moment", dropWhen: null, newMove: false },
  { id: "R-suggest", situation: "S2", folds: [], when: ["run-ended", "run-cut"], move: "suggest-comparison", card: true, priority: 3, check: "reach", dropWhen: null, newMove: true },
  { id: "R-display", situation: "S4", folds: [], when: ["seen-enough"], move: "attend:hazbot", card: false, priority: 4, check: "moment", dropWhen: "looked", newMove: false },
  { id: "R-slider", situation: "S1", folds: [], when: ["run-cut", "returned"], move: "attend:hazbot", card: false, priority: 5, check: "reach", dropWhen: "run-started", newMove: false },
  { id: "R-first-run", situation: "P0", folds: [], when: ["first-act"], move: "offer-first-run", card: false, priority: 6, check: "reach", dropWhen: "run-started", newMove: true },
];

// ---- Plan 016, unit L8 (section 6b.3 L8; section 4.4): the scaffolding rows for the Lab water model and the companion.
// EVERY ROW WAS PROPOSED (the Lab's claims content and tours stay PROPOSED, built on in draft: the owner's answers of
// 2026-12-07, plan 016 6b.3 L7). Plan 019, unit G4: the owner APPROVED the four rows on 2026-12-08, verbatim "Rows yes"
// (docs/completion/REVIEW-GUIDE-2026-12-08.md, last section); `status` says so. The draft words a row can reach
// (ask:link's W-LK-*, the tab row's W-CO-*) are not approved by it and stay drafts. Flood's rows above, FLOOD_SITUATION_ROWS, and the flood curriculum's members are
// unchanged: these rows are the Lab face's `situations` member (curricula/geo-flood-678/lab.ts), read by
// claims/lab-situations.ts (the guided Lab pages a2p5 and a3p2) and claims/companion-situations.ts
// (a host page with the Lab as its companion: rows that read both frames). Data only.
//
// Where the companion rows live (a departure from plan 016 6b.3 L8's "rows on the flood face", recorded in
// docs/completion/016-L8.md): on the COMPANION simulation's face, as `situations.hosted`, the rows it brings to any page
// that hosts it (the host page's K15 member names the companion; the companion's face names its rows). Section 6b.7
// forbids changing floodCurriculum's existing members, and K15 (`companions`) is one of them.

// What the rows raise, by row (the move's table is contracts claim-moves.ts, plan 016 L8).
export type LabSituationRowId = "R-lab-card" | "R-lab-tour";
export type CompanionSituationRowId = "R-co-model-tab" | "R-co-link";

export interface LabSituationRow {
  readonly id: LabSituationRowId | CompanionSituationRowId;
  // The design's names (section 4.4's table): S7 a card at a seen-enough moment (as flood's R-card); "L-affordance" a Lab
  // affordance not yet used; "C-switch" the model tab; "C-link" the link question.
  readonly situation: "S7" | "L-affordance" | "C-switch" | "C-link";
  // What raises it: "lab-seen-enough" (the Lab facts' moment read, its `time-course` entry), "lab-span-closed" (a Lab
  // span completed by Reset or a template change), "host-state" (any entry on a host page, the state read after it).
  readonly when: readonly ("lab-seen-enough" | "lab-span-closed" | "host-state")[];
  // The move (contracts LAB_CARD_MOVE, LAB_TOUR_MOVE, MODEL_TAB_TOUR_MOVE, ASK_LINK_MOVE).
  readonly move: "pose:flood-card" | "tour:affordance" | "tour:model-tab" | "ask:link";
  readonly card: boolean;
  // Flood's priority scale (FLOOD_SITUATION_ROWS: revisit 1, card 2, S2 3, S4 4, S1 5, P0 6).
  readonly priority: number;
  readonly check: "moment" | "reach" | "row";
  // What the student doing first drops it: "used" (the affordance's use), "model-shown" (the student opened the tab).
  readonly dropWhen: "used" | "model-shown" | null;
  // Plan 019, unit G4: "APPROVED" since the owner's "Rows yes" (2026-12-08); was "PROPOSED".
  readonly status: "PROPOSED" | "APPROVED";
}

// The guided Lab pages' rows (labFace.situations.rows).
//  - R-lab-card: at a Lab seen-enough moment for ST-F-034 (a2p5) or ST-F-035 (a3p2) with no earlier answer to the
//    claim's statement, the card poses the claim (pose:flood-card widened to the Lab, LAB_CARD_MOVE). A card: under the
//    scheduler it would wait while a span is open (the Lab card's own rule refuses an open span, unit L5).
//  - R-lab-tour: at a span's close (completed) on the page, for an affordance with an observable use that a claim of the
//    page with no moment yet needs (LAB_CLAIM_AFFORDANCES) and that the record does not show used on the page: its
//    wordless tour (tour:affordance widened to the Lab, LAB_TOUR_MOVE). On a2p5 that is starting-water-level (the
//    Starting Water Level menu); a3p2's only claim needs model-view, whose use is not observable, so nothing there.
export const LAB_SITUATION_ROWS: readonly LabSituationRow[] = [
  { id: "R-lab-card", situation: "S7", when: ["lab-seen-enough"], move: "pose:flood-card", card: true, priority: 2, check: "moment", dropWhen: null, status: "APPROVED" },
  { id: "R-lab-tour", situation: "L-affordance", when: ["lab-span-closed"], move: "tour:affordance", card: false, priority: 4, check: "reach", dropWhen: "used", status: "APPROVED" },
];

// The rows the Lab brings to a page that hosts it (labFace.situations.hosted), reading both frames. Machinery only: no
// page poses on the open flood page until plan 019 F5 (open-statements=1).
//  - R-co-model-tab: an effect claim (the host's end of a link pair, claims/linked.ts linkPairs: ST-F-011, ST-F-014) is
//    exposed or better in the host model, its mechanism claim (ST-F-034, ST-F-035) has nothing in either model (no host
//    tier, no answer, no span, read or saved item of the Lab setup that reveals it), and the host model is in view:
//    Hazbot tours the tab of that setup (tour:model-tab).
//  - R-co-link: the effect is exposed or better in the host model, the mechanism has a Lab seen-enough moment on the
//    companion, and no linked piece exists for the pair: the page asks which saved run shows why (ask:link, words W-LK-*,
//    draft).
export const COMPANION_SITUATION_ROWS: readonly LabSituationRow[] = [
  { id: "R-co-model-tab", situation: "C-switch", when: ["host-state"], move: "tour:model-tab", card: false, priority: 4, check: "row", dropWhen: "model-shown", status: "APPROVED" },
  { id: "R-co-link", situation: "C-link", when: ["host-state"], move: "ask:link", card: true, priority: 3, check: "row", dropWhen: null, status: "APPROVED" },
];
