// Plan 023 (docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md), unit EC9, decision D5: the Evolution
// Readiness situations table (K10), as data. No causal engine: these rows drive the COMMON scheduler
// (engine/external/flood-scheduler.ts, through engine/external/rows-situations.ts) with the curriculum's own reader
// (engine/external/er-situations-reader.ts, registered by one row in engine/external/situation-readers.ts, the Lab's
// precedent of plan 019 G2d). PROPOSED, NOT APPROVED (plan 023 D3): the curriculum lists `situations` in its `drafts`,
// so features/engine.ts `mountRowsSituations` runs these rows only with drafts=1.
//
// The parameters are flood's (the owner's D3 to D10 as FLOOD_SCAFFOLD_DEFAULTS, the same object as the flood face's):
// at most one card and two moves per RUN (D4 `per: "run"`, the owner's "one card per run" of plan 020 PA1), four moves
// a visit, 20 s of quiet before a move, no card while the model runs (D8). Best guess (docs/completion/023-EC9.md): the
// owner's decisions for flood are the nearest the owner has given; the Lab face's `per: "visit"` was a choice for two
// guided pages with one claim each, and an Evolution Readiness page has two to seven claims.
//
// Plan 023 EC9 built one row, R-er-card (situation S7, as flood's R-card and the Lab's R-lab-card): when a run on a curriculum page
// CLOSES by the facts fold's rule (sims/evolution-readiness/facts/runs.ts: the student pauses it, the model stops
// itself, or the student resets it; best guess EC7-2), the card poses one claim of that page whose statement lists the
// page, not yet answered and not yet posed on this visit, the claims relevant to the question in force first (the
// reader says how). A card is never raised before a page's first closed run, and never a second time in one run.
// No tour row: the affordance tours play by address (`affordance=<id>`, features/affordance-tour.ts) and the page tours
// with `tour=1` (sims/evolution-readiness/scripts.ts); the rows hold the statement card only (best guess, the note).
//
// Plan 028, unit SI (the owner's D-situations = yes, "draft the nudges", docs/completion/028-OWNER-ANSWERS-2026-12-10.md;
// docs/completion/028-SI.md): six more rows, the nudges flood's table has (R-revisit, R-suggest, R-display, R-slider,
// R-first-run, R-question), each on this curriculum's facts; every one PROPOSED, its words draft rows W17-*. Not built:
// a triad row (BR: no triad can be posed on these pages yet), Change my mind and resource cards (the owner's answers),
// the Lab rows, the ladder and the fade. The reader's header gives each row's trigger.
//
// Data only (imports contracts alone), as curricula/geo-flood-678/situations.ts is.
import { ER_CURRICULUM_PAGE_IDS, MOVES, type MoveEntry } from "@hazbot/contracts";
import { FLOOD_SCAFFOLD_DEFAULTS, type FloodScaffoldDecisions } from "../geo-flood-678/situations";

export type ErSituationRowId =
  | "R-er-card"
  // Plan 028, unit SI (the owner's D-situations = yes, "draft the nudges"; docs/completion/028-SI.md): the nudges flood's
  // table has and this one lacked. PROPOSED, with draft words (docs/pedagogy/store/authored/scaffold-wording-evo.json,
  // section W17).
  | "R-er-revisit"
  | "R-er-suggest"
  | "R-er-display"
  | "R-er-control"
  | "R-er-first-run"
  | "R-er-question";

export interface ErSituationRow {
  readonly id: ErSituationRowId;
  // The design's name (flood's: S7 a card at a moment where the run has shown enough; S9b a revisit; S2 a suggestion
  // after a run that did not show the claim last answered; S4 a display not looked at; S1 a control (flood: the time
  // slider); P0 no run yet; OQ the open page's question field).
  readonly situation: "S7" | "S9b" | "S2" | "S4" | "S1" | "P0" | "OQ";
  // What raises it: a run on the page closing ("er-run-closed", the facts fold's rule), a run starting
  // ("er-run-started"), or the student's first act on a page visit with no run yet on the page ("first-act").
  readonly when: readonly ("er-run-closed" | "er-run-started" | "first-act")[];
  // The move: the statement card (ER_CARD_MOVE below) or, for every nudge, ER_NUDGE_MOVE (Hazbot looks and points at
  // one control of the page, and says the row's draft words when the page may show them).
  readonly move: "pose:flood-card" | "nudge:er";
  // Counted against the budget's one card and waits while a run blocks a card (flood's R-revisit and R-suggest are
  // cards; its points are not).
  readonly card: boolean;
  // Flood's priority scale (FLOOD_SITUATION_ROWS: revisit 1, card 2, S2 3, S4 4, S1 5, P0 6; R-question 6).
  readonly priority: number;
  // "moment": the card's moment pick (claims/pick.ts checkMomentPick), as flood's R-card is. "row": the nudge's own
  // check (engine/external/er-situations-reader.ts `checkErNudge`): a nudge names no claim of the menu, or names one
  // only to say which idea it is about.
  readonly check: "moment" | "row";
  // What the student doing first drops it before it is delivered (flood's rows' values): a run started (R-first-run),
  // a question set (R-question); the others are held stale by the reader (`stale`) when the student did it first.
  readonly dropWhen: "run-started" | "question-set" | null;
  // The wording row whose words the nudge says (W17-*), or null (the card has its own words). A `{…}` slot is filled by
  // the reader. R-er-control's words are per page (ER_CONTROL_NUDGES).
  readonly words: string | null;
  readonly status: "PROPOSED";
}

export const ER_SITUATION_ROWS: readonly ErSituationRow[] = [
  { id: "R-er-card", situation: "S7", when: ["er-run-closed"], move: "pose:flood-card", card: true, priority: 2, check: "moment", dropWhen: null, words: null, status: "PROPOSED" },
  // Plan 028 SI. Each in the reader's header, with its trigger.
  { id: "R-er-revisit", situation: "S9b", when: ["er-run-closed"], move: "nudge:er", card: true, priority: 1, check: "row", dropWhen: null, words: "W17-revisit", status: "PROPOSED" },
  { id: "R-er-suggest", situation: "S2", when: ["er-run-closed"], move: "nudge:er", card: true, priority: 3, check: "row", dropWhen: null, words: "W17-suggest", status: "PROPOSED" },
  { id: "R-er-display", situation: "S4", when: ["er-run-closed"], move: "nudge:er", card: false, priority: 4, check: "row", dropWhen: null, words: "W17-display", status: "PROPOSED" },
  { id: "R-er-control", situation: "S1", when: ["er-run-closed"], move: "nudge:er", card: false, priority: 5, check: "row", dropWhen: null, words: null, status: "PROPOSED" },
  { id: "R-er-first-run", situation: "P0", when: ["first-act"], move: "nudge:er", card: false, priority: 6, check: "row", dropWhen: "run-started", words: "W17-first-run", status: "PROPOSED" },
  { id: "R-er-question", situation: "OQ", when: ["er-run-started"], move: "nudge:er", card: false, priority: 6, check: "row", dropWhen: "question-set", words: "W17-question", status: "PROPOSED" },
];

// Plan 028 SI: R-er-control's control per page, the one the page's question turns on (a setting the claims of the page
// vary or hold: contracts EVO_CLAIM_MAP `causes` and reveal holds), with the anchor Hazbot points at (contracts
// ER_ANCHORS; each on the page's model, held by engine/external/er-nudges.test.ts to sims/evolution-readiness/layout.ts) and the words.
// "Changed" is read from the record: a `ControlChanged` whose id is one of `ids`, or (a10) an `OrganismsRemoved`.
export interface ErControlNudge {
  readonly page: string;
  readonly anchor: string;
  // The control ids whose `ControlChanged` counts as changing it; empty: an `OrganismsRemoved` counts (a10's remove
  // buttons are logged as removals, not as control changes).
  readonly ids: readonly string[];
  readonly words: string;
}
const MOUNTAIN_IDS = ["mountains1", "mountains2", "mountains3", "mountains4", "mountains5"];
const ARROW_IDS = ["up", "left", "right", "down"];
// Plan 028 INT2 (the rename, scripts/er-028-rename-pages.mjs): the entry of the dropped page a4p2
// (mountain-sunlight-variation-chart, no real page) is removed, as the script removes a dropped page's own records; the
// new page a10p9 (super-model-foxes-open, as a10p8) gets its twin's entry, as the script's twin rule does for lists.
export const ER_CONTROL_NUDGES: readonly ErControlNudge[] = [
  { page: "a4p3", anchor: "mountains3", ids: MOUNTAIN_IDS, words: "W17-control-mountains" },
  { page: "a6p2", anchor: "up", ids: ARROW_IDS, words: "W17-control-steer" },
  { page: "a6p4", anchor: "up", ids: ARROW_IDS, words: "W17-control-steer" },
  { page: "a7p3", anchor: "water-level-select", ids: ["water-level-select", "rain-ok"], words: "W17-control-rain" },
  { page: "a8p4", anchor: "build-button", ids: ["build-button"], words: "W17-control-dam-build" },
  { page: "a8p6", anchor: "remove-button", ids: ["remove-button"], words: "W17-control-dam-remove" },
  { page: "a10p5", anchor: "remove-hawks", ids: [], words: "W17-control-remove" },
  { page: "a10p8", anchor: "remove-foxes", ids: [], words: "W17-control-remove" },
  { page: "a10p9", anchor: "remove-foxes", ids: [], words: "W17-control-remove" },
];

// Plan 028 SI: R-er-display's graph button per page: the pages whose graph is opened by the student's press
// (sims/evolution-readiness/reporting/extractor.ts ER_GRAPH_CONTROLS: `make-graph`, `chart-visibility`). On every other
// page a graph, where there is one, is on screen whenever the page shows it, so there is nothing to point at.
export const ER_GRAPH_BUTTONS: { readonly [page: string]: string } = { a1p4: "make-graph", a4p3: "chart-visibility" };

// Plan 028 SI: the open pages, where the central question's band asks the student's own question (R-er-question).
// Plan 028 INT2 (the rename's twin rule; was the two old open pages): a10p9 is open too.
// Plan 028 SQ (docs/completion/028-SQ.md; was ["a10p5", "a10p8", "a10p9"]): a10p5 carries activity 10's real central
// question (CQ-E-a10), so it is no longer an open page; the open pages are a10p8 and a10p9.
// Plan 028, unit AP (was ["a10p8", "a10p9"]): a10p8 carries CQ-E-a10 now (the orchestrator's structure call, the real
// page's fixed challenge); the one open page is a10p9.
export const ER_QUESTION_NUDGE_PAGES: readonly string[] = ["a10p9"];

// The parameters (K10 `situations.defaults`): flood's, unchanged (above).
export const ER_SCAFFOLD_DEFAULTS: FloodScaffoldDecisions = FLOOD_SCAFFOLD_DEFAULTS;

const moveOf = (id: string): MoveEntry => {
  const m = MOVES.find((x) => x.id === id);
  if (m === undefined) throw new Error(`curricula/evolution-readiness/situations: no move ${id} in MOVES`);
  return m;
};

// `pose:flood-card` widened to the 21 curriculum pages, with the `rule` channel (the Lab's LAB_CARD_MOVE precedent,
// contracts claim-moves.ts): the statement card of features/flood-statement.ts, which poses this curriculum's statements
// on its pages (statements=1, drafts=1). Kept out of contracts (claim-moves.ts is frozen by plan 023's gate O): it
// travels in the curriculum's `claims.ruleMoves`, as plan 023 section 7 says rule moves do. PROPOSED.
export const ER_CARD_MOVE: MoveEntry = {
  ...moveOf("pose:flood-card"),
  channels: ["rule", "debug-handle"],
  trigger:
    "The Evolution Readiness situations row R-er-card (curricula/evolution-readiness/situations.ts ER_SITUATION_ROWS): a run on a curriculum page closed by the facts fold's rule (sims/evolution-readiness/facts/runs.ts: paused by the student, stopped by the model, or reset), for a claim of the page whose statement lists the page, not answered and not posed on the visit, the question in force's claims first; at most once per run. Checked as at a moment (claims/pick.ts checkMomentPick) against the Evolution Readiness claims part. Refused by the card's own rules (a run open, the statement not of the page).",
  where: [{ sim: "evolution-readiness", pages: [...ER_CURRICULUM_PAGE_IDS] }],
  limits: [
    "PROPOSED (plan 023 D3): runs only with drafts=1 (the curriculum's drafts list situations and claims).",
    "On an Evolution Readiness menu only when the caller passes it (the curriculum's claims.ruleMoves with the menu option floodRules).",
  ],
  code: [
    { file: "apps/activity/src/curricula/evolution-readiness/situations.ts", symbol: "ER_SITUATION_ROWS" },
    { file: "apps/activity/src/engine/external/er-situations-reader.ts", symbol: "createErSituationsReader" },
    { file: "apps/activity/src/features/flood-statement.ts", symbol: "mountFloodStatement" },
  ],
};

// Plan 028 SI: the nudges' move. Kept OUT of ER_RULE_MOVES and ER_PICK_MOVES (so no claims menu, snapshot or card
// changes): a nudge names no claim of the menu, and its pick is held by the reader's own row check
// (engine/external/er-situations-reader.ts `checkErNudge`). PROPOSED, with draft words.
export const ER_NUDGE_MOVE: MoveEntry = {
  id: "nudge:er",
  kind: "action",
  who: "hazbot",
  what: "Hazbot looks and points at one control of the page (Play, a page control, a graph button), or at nothing, and says the row's draft words when the page may show them (drafts=1); then goes home.",
  tier: "indicate",
  // Plan 028 FIN: a point also rings the control (pulse), cleared at the end of the hold (clearPulse).
  actions: ["lookAt", "pointAt", "pulse", "say", "clearPulse", "goHome"],
  rung: null,
  channels: ["rule"],
  trigger: "The Evolution Readiness situations rows R-er-revisit, R-er-suggest, R-er-display, R-er-control, R-er-first-run and R-er-question (curricula/evolution-readiness/situations.ts ER_SITUATION_ROWS; engine/external/er-situations-reader.ts).",
  switches: [],
  writes: ["action-dispatched", "action-rejected"],
  assistance: null,
  assistanceNote: "A nudge stamps no evidence: it is not an episode of the ladder.",
  words: "draft-rows",
  where: [{ sim: "evolution-readiness", pages: [...ER_CURRICULUM_PAGE_IDS] }],
  aimsAt: ["produced"],
  aimsAtNone: null,
  scope: "none",
  reaches: [],
  reachesBasis: "Points only at the control its row names for the page (ER_CONTROL_NUDGES, ER_GRAPH_BUTTONS, or play).",
  menu: { offered: false, why: "A nudge names no claim of the menu; the reader holds its pick to its row (checkErNudge), not to a claim's menu." },
  limits: ["PROPOSED (plan 028 SI): runs only with drafts=1 (the curriculum's drafts list situations).", "Never presses anything: tier indicate only."],
  code: [
    { file: "apps/activity/src/curricula/evolution-readiness/situations.ts", symbol: "ER_SITUATION_ROWS" },
    { file: "apps/activity/src/engine/external/er-situations-reader.ts", symbol: "createErSituationsReader" },
  ],
};

// The curriculum's rule moves (K4 `claims.ruleMoves`) and the moves a pick of its rows is checked against.
export const ER_RULE_MOVES: readonly MoveEntry[] = [ER_CARD_MOVE];
export const ER_PICK_MOVES: readonly MoveEntry[] = [ER_CARD_MOVE];
