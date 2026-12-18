// Plan 012, unit G9: the moves, typed. One table of every move Hazbot, the
// activity and the family can make TODAY, read from the code as it stands at
// branch claims-map (HEAD 33860b8): each of the 35 action types of the closed
// vocabulary, the eight ladder rungs, the five ladder targets, the eight
// policy rows and the statement row, the three statement posings, the tours
// and scripts, the opening, the page change and the family's moves. Moves the
// plan anticipates that are NOT built are in MOVES_NOT_BUILT, never mixed in.
// Concord's fourteen kinds of teacher move are mapped onto the table in
// CONCORD_MOVES.
//
// Written by hand (an inventory of code, not of authored data): every entry
// names the file and symbol it rests on, and
// apps/activity/src/claims/moves.test.ts checks that each exists, that every
// action type, rung, ladder target, policy row and family action appears, and
// that the per-action simulation lists agree with the capability table
// (apps/activity/src/features/actions.ts CAPABILITY_NEEDS). Const data only;
// nothing here is shown to a student; nothing reads it but the G10 menu
// (apps/activity/src/claims/menu.ts), which is mounted nowhere.
//
// The table's order: the moves G10 may offer first, least help first (the
// ladder's order), then the moves it never offers, then the 35 actions in the
// vocabulary's order. The order is the help a move gives, never a merit.

import type { ConcordMoveMapping, MoveChannel, MoveEntry, MoveNotBuilt, MovePages } from "./claim-reach";
import { FLOOD_BAR_ANCHORS } from "../sims/flooding-model";
import { FLOOD_AFFORDANCES } from "./claim-affordances";
import { LAB_AFFORDANCES } from "./claim-affordances-lab";

const ALL_WILDFIRE: MovePages = { sim: "wildfire-model", pages: "every" };
const ALL_FLOOD: MovePages = { sim: "flooding-model", pages: "every" };
const CAUSAL: MovePages = { sim: "wildfire-model", pages: ["a2p3", "a2p5"] };

const F = {
  actions: "packages/contracts/src/actions.ts",
  engineContracts: "packages/contracts/src/engine.ts",
  targets: "apps/activity/src/engine/ladder/targets.ts",
  assist: "apps/activity/src/engine/ladder/assist.ts",
  causal: "apps/activity/src/engine/policy/causal.ts",
  words: "apps/activity/src/engine/policy/words.ts",
  pages: "apps/activity/src/engine/state/pages.ts",
  engine: "apps/activity/src/engine/index.ts",
  propose: "apps/activity/src/engine/external/propose.ts",
  statement: "apps/activity/src/features/statement.ts",
  statementFamily: "apps/activity/src/features/statement-family.ts",
  floodStatement: "apps/activity/src/features/flood-statement.ts",
  tour: "apps/activity/src/features/tour.ts",
  script: "apps/activity/src/features/script.ts",
  opening: "apps/activity/src/features/opening.ts",
  openingContracts: "packages/contracts/src/opening.ts",
  pageChange: "apps/activity/src/features/page-change.ts",
  family: "apps/activity/src/features/family.ts",
  signPick: "apps/activity/src/evidence/sign-pick.ts",
  surfaceActions: "apps/activity/src/features/actions.ts",
  wildfireScripts: "apps/activity/src/sims/wildfire-model/scripts.ts",
  floodScripts: "apps/activity/src/sims/flooding-model/scripts.ts",
  cbioScripts: "apps/activity/src/sims/connected-bio-spaces/scripts.ts",
  affordanceTour: "apps/activity/src/features/affordance-tour.ts",
  affordances: "packages/contracts/src/claims/claim-affordances.ts",
  pick: "apps/activity/src/claims/pick.ts",
} as const;

const NO_STAMP_OUTSIDE_EPISODE =
  "No stamp of its own: outside a ladder episode the student's act that follows is stamped by the record's assist hook as if no support was given (`unaided`, or `unaided-after-support` when the target needed support before; engine/ladder/assist.ts). A Hazbot-opened graph is `revealed`.";

const RULE_ONLY = (rows: string): { offered: false; why: string } => ({
  offered: false,
  why: `Fired by the engine's own rule (${rows}); a chooser cannot pick a rule. The same help is offered as the ladder-target move it starts, which an external proposal can start.`,
});

// The G3 items (settings, tools, displays) a pointing move can reach through an
// anchor or region of the simulation's vocabulary. Identity where the anchor
// id is the G3 tool id; otherwise the anchor whose control sets the setting
// (wildfire Setup holds drought, vegetation and terrain, its second step the
// wind: tour-a2p4.hazbot; flood's bar controls: FLOOD_BAR_ANCHORS and
// flood-page-table.ts, "rainIntensity" is rain-amount).
const POINTABLE = [
  // wildfire
  "drought",
  "vegetation",
  "terrain",
  "wind-speed",
  "wind-direction",
  "spark-position",
  "fireline-button",
  "helitack-button",
  "graph",
  "map",
  // flood
  "rain-amount",
  "storm-length",
  "starting-water-level",
  "levees",
  "time-slider",
  "gauge1",
  "gauge2",
  "gauge3",
  "maps",
] as const;
const POINTABLE_BASIS =
  "Wildfire: terrain-button (Setup: drought, vegetation, terrain), terrain-wind (wind speed and direction), spark-button, fireline-button, helitack-button (ANCHOR_IDS), right-panel-tab (graph), region targets zone and burned (the map). Flood: rain-intensity (rain-amount), rain-duration (storm-length), starting-water-level, levees-button, time-slider (FLOOD_BAR_ANCHORS), graph-tab, gauge-1/2/3-tab, maps-tab (FLOOD_ANCHORS), regions (the map). The pairing of an anchor with a G3 id was G9's reading; since unit G14 the exact table is claim-affordances.ts (each affordance's `targets`), and a pick's pointing is checked against it (apps/activity/src/claims/pick.ts). This list still decides which claims the move is offered for.";

// ---- Plan 018, units FT1 and FT2 (plan 018 amendments of 2026-12-06: "(family signs and triads on flood ...)",
// "(owner's triad answers T1-T10; FT2 restated)", "(owner's answers on triad pages, budget, re-pin, recurrence, tray
// polish; units FT2, RC2)") ------------------------------------------------------------------------------------------
//
// `pose:triad`: the family dispute. FT1 built the poser (debug handle only) and kept the row out of MOVES beside
// MOVES_NOT_BUILT's "dispute-triad"; FT2 removes "dispute-triad" and puts this row in MOVES with the `rule` channel
// (plan 018 FT2's final scope, "Cleanup", after the FT1 review deferred it there: the schemas' enums, the reach
// fixtures and menu.test.ts re-pinned, each listed in docs/completion/018-FT2.md).
// On a menu only for a claim that is the TARGET of an unretired triad serving it (claims/menu.ts: the flood rule
// raises a triad in place of that claim's card; the wildfire rule in place of the statement row's posing of it).
// The switch `triads=1` is carried by the rule's presence (flood: the situations get `triadPoseable` only with
// triads=1; wildfire: the engine gets the triad table only with triads=1), not in `switches`: adding it to PageSwitch
// would add a value to the `claims-switch` enum of both snapshot schemas.
const FT_FILES = {
  triads: "packages/contracts/src/statements/triads.ts",
  situations: "apps/activity/src/engine/external/flood-situations.ts",
} as const;

const POSE_TRIAD_ROW: MoveEntry = {
  id: "pose:triad",
  kind: "statement-posing",
  who: "sibling",
  what: "A family dispute: one sibling per sign enters and holds up a triad's signs in one showSigns (stagger); the student picks one, the card opens for that statement and the other signs come down; with no pick, the signs come down at the next Start.",
  tier: "edit",
  actions: ["familyEnter", "showSigns", "lowerSigns"],
  rung: 6,
  channels: ["rule", "debug-handle"],
  trigger:
    "Behind triads=1 with family=. Flood (statements=1, with situations=1 for the rule): the situations table's R-triad, in place of an R-card whose claim is a triad's target when the student was at P2 or P3 for it, and at the route steps (an effect attested, then a triad holding one of its conditions; two factor claims attested, then TR-F-03, then TR-F-16); a card under the budget (one card, the quiet interval, never during a run). Wildfire (engine=causal): in place of the statement row's posing when the statement it chose is a triad's target (engine/policy/causal.ts decideTriad). Each triad once per student. The debug handle window.__hazbot.triads.pose(id) too. Refused (a closed reason) for an unknown or retired triad, a family with fewer siblings than the triad has signs (the owner: triads do not degrade to fewer signs; the card is used instead), a target the page may not pose (a rival opens on this page through the triad only), or an open run.",
  switches: ["family"],
  writes: ["action-dispatched", "sign-pick", "support", "statement"],
  assistance: "prompted-content",
  assistanceNote: "A rule's showing writes the ask rung's support first (presenter sibling, target the triad's target; flood decisionKey \"R-triad:<triggerSeq>:<triad>\", wildfire the statement row's key) and the pick appends the posing of the picked statement naming it; a debug-handle pick writes the support then (decisionKey \"<triad id>:<showSigns seq>\"). Answers on the card are prompted-content.",
  words: "approved-table",
  where: [ALL_WILDFIRE, ALL_FLOOD],
  aimsAt: ["stated", "predicted"],
  aimsAtNone: null,
  scope: "statement",
  reaches: [],
  reachesBasis: "Matched by the triad's target statement id. Each sign shows the statement table's words or its approved sign wording.",
  menu: { offered: true },
  limits: [
    "Never fewer signs than the triad has: with a smaller family the claim is posed on the interface's card.",
    "On a menu only for a claim that is an unretired triad's target; the rule channel only with situations=1 on flood (D10).",
    "Siblings never ask and never speak: the card asks (answer e1).",
  ],
  code: [
    { file: F.statementFamily, symbol: "createTriadPoser" },
    { file: FT_FILES.triads, symbol: "FLOOD_TRIADS" },
    { file: FT_FILES.situations, symbol: "FLOOD_TRIAD_ROW" },
    { file: F.causal, symbol: "decideTriad" },
  ],
};

export const MOVES: readonly MoveEntry[] = [
  // ---- Offered by G10 ----------------------------------------------------------------
  {
    id: "ladder:thinking-box",
    kind: "ladder-target",
    who: "hazbot",
    what: "A ladder episode on the thinking box: Hazbot glances at it (rung 1) or goes to it and points (rung 2); the page asks (6) or tells (7) in its card.",
    tier: "indicate",
    actions: ["lookAt", "moveTo", "pointAt"],
    rung: 1,
    channels: ["rule", "proposal"],
    trigger: "Policy rows 1 (predict), 5 (return to the claim) and 7 (affirm) start it on a2p3 and a2p5; an external intent proposal names target thinking-box (engine.startIntent). Refused by the ladder's budget, quiet interval, run in progress above rung 2, an open episode.",
    switches: ["engine=causal"],
    writes: ["support", "action-dispatched", "uptake"],
    assistance: "cued",
    assistanceNote: "The evidence that follows carries the highest rung reached: cued (1-2), prompted-content (6), told (7) (LADDER_RUNGS records).",
    words: "engine-sentences",
    where: [ALL_WILDFIRE],
    aimsAt: ["predicted"],
    aimsAtNone: null,
    scope: "any-claim",
    reaches: [],
    reachesBasis: "The thinking box is not a G3 item; a framed version whose variable is one of the claim's causes is evidence under predicted (G6).",
    menu: { offered: true },
    limits: [
      "Wordless rungs need the page's thinking-box place (LadderPorts.places); without one only rungs 6-7 exist.",
      "A proposal's words (rungs 6-7) are checked by engine/external/rules.ts; the menu carries none.",
      "Flood has no thinking box and no engine.",
    ],
    code: [
      { file: F.targets, symbol: "LADDER_TARGETS" },
      { file: F.engine, symbol: "createEngine" },
    ],
  },
  {
    id: "ladder:setup-button",
    kind: "ladder-target",
    who: "hazbot",
    what: "A ladder episode on the Setup button: glance (1), go and point (2), pulse (3). No reveal: opening Setup would press a simulation control.",
    tier: "indicate",
    actions: ["lookAt", "moveTo", "pointAt", "pulse"],
    rung: 1,
    channels: ["rule", "proposal"],
    trigger: "Policy rows 2 (nameGap, notice), 3 (compare, reason) and 6 (notice) on a2p3 and a2p5; an external intent proposal naming setup-button.",
    switches: ["engine=causal"],
    writes: ["support", "action-dispatched", "uptake"],
    assistance: "cued",
    assistanceNote: "cued (1-3), prompted-content (6), told (7).",
    words: "engine-sentences",
    where: [ALL_WILDFIRE],
    aimsAt: ["produced"],
    aimsAtNone: null,
    scope: "items",
    reaches: ["drought", "vegetation", "terrain", "wind-speed", "wind-direction"],
    reachesBasis: "Setup (anchor terrain-button) holds each zone's drought, vegetation and terrain; its second step (terrain-wind) holds the wind (tour-a2p4.hazbot: \"Setup, the way to the wind\").",
    menu: { offered: true },
    limits: ["Points at Setup only; the wind is a second step inside it that Hazbot cannot open."],
    code: [{ file: F.targets, symbol: "LADDER_TARGETS" }],
  },
  {
    id: "ladder:graph-tab",
    kind: "ladder-target",
    who: "hazbot",
    what: "A ladder episode on the graph tab: glance (1), point (2), pulse (3), open the graph and show all its hours (4), light the zone's line and point at its steepest stretch (5), the page asks about the lines (6).",
    tier: "annotate",
    actions: ["lookAt", "moveTo", "pointAt", "pulse", "openGraph", "setGraphRange", "highlightGraph"],
    rung: 1,
    channels: ["rule", "proposal"],
    trigger: "Policy row 4 (a fair test with a fire big enough, graph never opened by the student) on a2p3 and a2p5; an external intent proposal naming graph-tab.",
    switches: ["engine=causal"],
    writes: ["support", "action-dispatched", "student-event", "uptake"],
    assistance: "cued",
    assistanceNote: "cued (1-3), revealed (4-5), prompted-content (6). A graph Hazbot opened is stamped revealed and is NOT the student's consulted piece (G6 counts only the student's own ChartTabShown).",
    words: "engine-sentences",
    where: [ALL_WILDFIRE],
    aimsAt: ["consulted"],
    aimsAtNone: null,
    scope: "items",
    reaches: ["graph"],
    reachesBasis: "The tab is right-panel-tab, which opens the graph panel (LADDER_TARGETS graph-tab).",
    menu: { offered: true },
    limits: ["Rung 5 needs a series (the zone's line)."],
    code: [{ file: F.targets, symbol: "LADDER_TARGETS" }],
  },
  {
    id: "ladder:graph-line",
    kind: "ladder-target",
    who: "hazbot",
    what: "A ladder episode on one zone's line in the graph: glance, point, light the line, open the graph, point at the steepest stretch. Never observed as noticed.",
    tier: "annotate",
    actions: ["lookAt", "moveTo", "pointAt", "highlightGraph", "openGraph"],
    rung: 1,
    channels: ["proposal"],
    trigger: "No policy row names it today; an external intent proposal naming graph-line with a series.",
    switches: ["engine=causal", "model=recorded"],
    writes: ["support", "action-dispatched"],
    assistance: "cued",
    assistanceNote: "Not observable: the episode ends on a time-out or when the student moves on, never as uptake; nothing the student does is stamped by it.",
    words: "engine-sentences",
    where: [ALL_WILDFIRE],
    aimsAt: ["consulted"],
    aimsAtNone: null,
    scope: "items",
    reaches: ["graph"],
    reachesBasis: "Targets a line of the graph (LADDER_TARGETS graph-line).",
    menu: { offered: true },
    limits: ["Every rung needs a series.", "Nothing inside the graph is logged, so G6 cannot see a reading of the line."],
    code: [{ file: F.targets, symbol: "LADDER_TARGETS" }],
  },
  {
    id: "ladder:burned-region",
    kind: "ladder-target",
    who: "hazbot",
    what: "A ladder episode on the largest burned region of the map: glance, point, outline it, frame it in the camera.",
    tier: "annotate",
    actions: ["lookAt", "moveTo", "pointAt", "highlight", "view"],
    rung: 1,
    channels: ["rule", "proposal"],
    trigger: "Policy rows 2 and 6 use it for affirm and holdBack (rungs 7 and 0); row 8 asks for more evidence at rung 6; an external intent proposal naming burned-region.",
    switches: ["engine=causal"],
    writes: ["support", "action-dispatched"],
    assistance: "cued",
    assistanceNote: "Not observable (no pointer or camera event over the map); nothing the student does is stamped by it.",
    words: "engine-sentences",
    where: [ALL_WILDFIRE],
    aimsAt: ["consulted"],
    aimsAtNone: null,
    scope: "items",
    reaches: ["map"],
    reachesBasis: "The burned region is drawn on the map (region `burned`).",
    menu: { offered: true },
    limits: ["G6 never derives a consulted piece for the map: it is on screen with no event."],
    code: [{ file: F.targets, symbol: "LADDER_TARGETS" }],
  },
  {
    id: "attend:hazbot",
    kind: "action",
    who: "hazbot",
    what: "Hazbot attends to a control, display or region outside any ladder episode: lookAt, moveTo or stepTo, pointAt, pulse (and clearPulse, goHome).",
    tier: "indicate",
    actions: ["lookAt", "moveTo", "stepTo", "pointAt", "pulse", "clearPulse", "goHome"],
    rung: null,
    channels: ["script", "proposal"],
    trigger: "A script's lines (`?script=`), or an external proposal's `actions` (wildfire, engine=causal and model=recorded; source model: indicate is permitted, DEFAULT_PERMISSIONS). Refused by the dispatcher when the target is not on screen.",
    switches: [],
    writes: ["action-dispatched", "action-rejected"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "none",
    where: [ALL_WILDFIRE, ALL_FLOOD],
    aimsAt: ["produced", "consulted"],
    aimsAtNone: null,
    scope: "items",
    reaches: POINTABLE,
    reachesBasis: POINTABLE_BASIS,
    menu: { offered: true },
    limits: [
      "A script is chosen by the page URL at load (`?script=`); a proposal needs wildfire with engine=causal and model=recorded:<name>, or (plan 014) a flood page with claims=1 and model=recorded:<name> (the flood chooser: a recorded file's picks only, at its triggers; no rule).",
      "Flood has no predicates: a flood script may not wait on the simulation.",
    ],
    code: [
      { file: F.actions, symbol: "ACTION_SPECS" },
      { file: F.actions, symbol: "DEFAULT_PERMISSIONS" },
      { file: F.script, symbol: "mountScript" },
      { file: F.propose, symbol: "createExternal" },
    ],
  },
  {
    id: "attend:sibling",
    kind: "family",
    who: "sibling",
    what: "A sibling enters and looks or points at a control, display or region (familyEnter, siblingLookAt, siblingPointAt, siblingReact, familyLeave).",
    tier: "indicate",
    actions: ["familyEnter", "siblingLookAt", "siblingPointAt", "siblingReact", "familyLeave"],
    rung: null,
    channels: ["script", "proposal"],
    trigger: "A script's lines or an external proposal's actions, only on a page loaded with `family=`; refused (\"this page has no family\") otherwise.",
    switches: ["family"],
    writes: ["action-dispatched", "action-rejected"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "none",
    where: [ALL_WILDFIRE, ALL_FLOOD],
    aimsAt: ["produced", "consulted"],
    aimsAtNone: null,
    scope: "items",
    reaches: POINTABLE,
    reachesBasis: POINTABLE_BASIS,
    menu: { offered: true },
    limits: ["The family never blocks, operates or changes the simulation (no family action is gate or operate tier)."],
    code: [
      { file: F.actions, symbol: "ACTION_SPECS" },
      { file: F.family, symbol: "mountFamily" },
    ],
  },
  {
    id: "reveal:graph",
    kind: "action",
    who: "hazbot",
    what: "Hazbot opens the graph and shows all its hours, or lights a zone's line in it (openGraph, setGraphRange, highlightGraph), outside a ladder episode.",
    tier: "annotate",
    actions: ["openGraph", "setGraphRange", "highlightGraph", "clearGraphHighlight", "closeGraph"],
    rung: null,
    channels: ["script", "proposal"],
    trigger: "A script's lines or an external proposal's actions (view and annotate are permitted to source model). Wildfire only (graphControl).",
    switches: [],
    writes: ["action-dispatched", "student-event"],
    assistance: "revealed",
    assistanceNote: "The ChartTabShown it causes is Hazbot's, stamped revealed (assist.ts, amendment 38); it is not the student's consulted piece.",
    words: "none",
    where: [ALL_WILDFIRE],
    aimsAt: ["consulted"],
    aimsAtNone: null,
    scope: "items",
    reaches: ["graph"],
    reachesBasis: "openGraph and highlightGraph act on the simulation's own graph (CAPABILITY_NEEDS graphControl).",
    menu: { offered: true },
    limits: ["Flood has no graphControl capability: refused there."],
    code: [
      { file: F.actions, symbol: "ACTION_SPECS" },
      { file: F.surfaceActions, symbol: "CAPABILITY_NEEDS" },
    ],
  },
  // Plan 012, unit G14: the affordance tour (was MOVES_NOT_BUILT "affordance-tour").
  {
    id: "tour:affordance",
    kind: "tour",
    who: "hazbot",
    what: "A short wordless Hazbot tour of one affordance (a setting, tool or display a G3 reveal condition names): look at it, point at it, pulse it where it is a control, then clear the pulse and go home. One tour per affordance (claim-affordances.ts); the menu's `about` lists the affordances whose tour it offers.",
    tier: "indicate",
    actions: ["lookAt", "pointAt", "pulse", "clearPulse", "goHome"],
    rung: null,
    channels: ["script", "proposal"],
    trigger: "Chosen at page load with `?affordance=<id>` (features/affordance-tour.ts: played once the page is ready, as a page tour is, and stopped by the student's first act), or carried as an external proposal's actions with a pick (wildfire, engine=causal and model=recorded); a pick's pointing must be at the targets of an affordance the item offers (claims/pick.ts). Never by a rule.",
    switches: [],
    writes: ["action-dispatched", "action-rejected"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "none",
    where: [ALL_WILDFIRE, ALL_FLOOD],
    aimsAt: ["produced", "consulted"],
    aimsAtNone: null,
    scope: "items",
    // The affordances with a tour, both simulations, each once (pinned against claim-affordances.ts by
    // apps/activity/src/claims/affordances.test.ts; written out so this table imports no value).
    reaches: ["drought", "vegetation", "terrain", "wind-speed", "wind-direction", "spark-position", "fireline-button", "helitack-button", "graph", "map", "town-markers", "rain-amount", "storm-length", "starting-water-level", "levees", "gauge1", "gauge2", "gauge3", "maps", "time-slider"],
    reachesBasis: "The affordances with a tour in claim-affordances.ts (generated from docs/pedagogy/store/authored/affordances-<sim>.json). Offered for a claim within reach for each affordance its path needs (the derived claim -> affordances table), whose tour exists on this page, and which the record does not show the student has used (apps/activity/src/claims/affordances.ts).",
    menu: { offered: true },
    limits: [
      "Offered only when the menu is given the affordance use facts (claims/menu.ts MenuOptions.affordanceUse); the snapshot's builder gives them.",
      "An affordance whose use the record cannot show (wildfire map, town markers) is offered whenever a claim needs it: the record never shows it used.",
      "Three affordances have no tour (no anchor): wildfire burn-index, flood time-period and map.",
      "On flood a tour is set going at page load, or (plan 014) carried as a recorded proposal's actions with a pick on a flood page with claims=1 and model=recorded:<name> (the flood chooser; no rule).",
    ],
    code: [
      { file: F.affordanceTour, symbol: "mountAffordanceTour" },
      { file: F.affordances, symbol: "WILDFIRE_AFFORDANCES" },
      { file: F.pick, symbol: "checkPick" },
    ],
  },
  {
    id: "pose:card",
    kind: "statement-posing",
    who: "activity",
    what: "The page poses one approved statement on its card; the student answers Agree or Disagree citing a completed run, or Wonder with a prediction.",
    tier: null,
    actions: [],
    rung: 6,
    channels: ["rule", "proposal", "debug-handle"],
    trigger: "The statement row (after a completed run, once per page visit, not during a run, the statement's page and test, not posed before, a knowledge statement only beside a rival already posed, procedure statements only after a wish to test); an external proposal naming the statement as an idea target at rung 6 (decideStatementFor, the same rules); the debug handle.",
    switches: ["engine=causal"],
    writes: ["support", "statement"],
    assistance: "prompted-content",
    assistanceNote: "Answers are stamped prompted-content with the posing's support (features/statement.ts).",
    words: "approved-table",
    where: [CAUSAL],
    aimsAt: ["stated", "predicted"],
    aimsAtNone: null,
    scope: "statement",
    reaches: [],
    reachesBasis: "Matched by the claim's own statement id (G6 stated reads answers to it; a Wonder is also predicted).",
    menu: { offered: true },
    limits: ["Only on causal pages (a2p3, a2p5): the row's gate (statementGate) and decideStatementFor refuse elsewhere.", "No words but the approved table's."],
    code: [
      { file: F.causal, symbol: "decideStatementFor" },
      { file: F.causal, symbol: "poseableOn" },
      { file: F.statement, symbol: "mountStatement" },
    ],
  },
  {
    id: "pose:sibling-sign",
    kind: "statement-posing",
    who: "sibling",
    what: "A sibling enters and holds up one approved statement on a sign (stagger layout); picking the sign opens the statement card.",
    tier: "edit",
    actions: ["familyEnter", "showSigns"],
    rung: 6,
    channels: ["rule", "proposal", "debug-handle"],
    trigger: "As pose:card, when the page has a family AND the test switch signs=1 (plan 018 FT2): the statement row and idea-target proposals pose through the sibling poser (source rules); nothing is posed during a run.",
    switches: ["engine=causal", "family"],
    writes: ["support", "action-dispatched", "statement", "sign-pick"],
    assistance: "prompted-content",
    assistanceNote: "The posing carries the ask rung's support; answers on the card are prompted-content. A sign pick is stamped by the assist hook (unaided: no ladder target shows it).",
    words: "approved-table",
    where: [CAUSAL],
    aimsAt: ["stated", "predicted"],
    aimsAtNone: null,
    scope: "statement",
    reaches: [],
    reachesBasis: "Matched by the claim's own statement id. The sign shows the table's words or the approved sign wording (WILDFIRE_SIGN_WORDINGS).",
    menu: { offered: true },
    limits: ["One sign only. Retired as a product path by the owner (plan 018 \"Amendment 2026-12-06 (wildfire single signs retired ...)\"): with family= alone the card poses; one sign only behind the test switch signs=1 (plan 018 FT2). The family dispute is pose:triad.", "A model never dispatches a sign-word action itself (edit tier is off for source model)."],
    code: [
      { file: F.statementFamily, symbol: "createFamilyPoser" },
      { file: F.statementFamily, symbol: "signRequest" },
      { file: F.signPick, symbol: "recordSignPick" },
    ],
  },
  {
    id: "pose:flood-card",
    kind: "statement-posing",
    who: "activity",
    what: "The statement card on a flood page: poses one approved flood statement of the page; answers as on wildfire.",
    tier: null,
    actions: [],
    rung: null,
    channels: ["proposal", "debug-handle"],
    trigger: "The debug handle (window.__hazbot.statement.pose), or (plan 014) a recorded proposal's pick naming the statement as an intent at rung 6, on a flood page with claims=1 and model=recorded:<name> (the flood chooser, at the file's triggers); flood has no engine and no policy row. Refused (floodPoseProblem) unless the statement is of this page, no run is open, and a run is completed (or the opening switch is on). No rule of ours decides when: the owner's to decide.",
    switches: ["statements=1"],
    writes: ["statement"],
    assistance: "prompted-content",
    assistanceNote: "Answers are stamped prompted-content (the card is T3's); the posing has no support entry (no ladder).",
    words: "approved-table",
    where: [ALL_FLOOD],
    aimsAt: ["stated", "predicted"],
    aimsAtNone: null,
    scope: "statement",
    reaches: [],
    reachesBasis: "Matched by the claim's own statement id.",
    menu: { offered: true },
    limits: [
      "No script or rule reaches it. A proposal reaches it only through the flood chooser (plan 014: claims=1 and model=recorded:<name>), whose posing writes one support (rung 6, source model) and one uptake, so the answer carries that supportSeq; the debug handle's posing writes no support.",
    ],
    code: [
      { file: F.floodStatement, symbol: "mountFloodStatement" },
      { file: F.floodStatement, symbol: "floodPoseProblem" },
    ],
  },
  // Plan 018, unit FT2 (was MOVES_NOT_BUILT "dispute-triad"; FT1's POSE_TRIAD_MOVE): the family dispute.
  POSE_TRIAD_ROW,

  // ---- Never offered by G10 (with the reason) --------------------------------------------
  ...(
    [
      [0, "wait", "Nothing is shown: a watching period (a rung-0 holdBack support is recorded when the engine holds back)."],
      [1, "glance", "Hazbot looks at the target."],
      [2, "indicate", "Hazbot goes to the target and points."],
      [3, "emphasise", "A pulse ring or a highlight on the target."],
      [4, "reveal", "Hazbot brings it into view: opens the graph, frames the region."],
      [5, "focus", "Hazbot lights the zone's line and points at its steepest stretch."],
      [6, "ask", "The page asks a question about a named feature, in its card."],
      [7, "tell", "The page tells, in its card."],
    ] as const
  ).map(
    ([rung, name, what]): MoveEntry => ({
      id: `rung:${rung}`,
      kind: "ladder-rung",
      who: rung === 0 || rung >= 6 ? "activity" : "hazbot",
      what: `Ladder rung ${rung}, "${name}": ${what}`,
      // A rung dispatches what its target realises (the ladder:* moves carry the actions and tiers).
      tier: null,
      actions: [],
      rung,
      channels: ["rule", "proposal"],
      trigger: "Reached by a ladder episode climbing on a target (engine/ladder); an episode starts at a decision's or proposal's start rung (fade from the second episode) and climbs to its ceiling.",
      switches: ["engine=causal"],
      writes: rung === 0 ? ["support"] : ["support", "action-dispatched"],
      assistance: (["unaided", "cued", "cued", "cued", "revealed", "revealed", "prompted-content", "told"] as const)[rung],
      assistanceNote: "LADDER_RUNGS `records`: the stamp of evidence that follows when this is the highest rung reached.",
      words: rung >= 6 ? "engine-sentences" : "none",
      where: [ALL_WILDFIRE],
      aimsAt: [],
      aimsAtNone: "A rung is a level of help, not a change of state; the target it is reached on names the change (the ladder:* moves).",
      scope: "none",
      reaches: [],
      reachesBasis: "",
      menu: { offered: false, why: "A rung is reached by an episode on a target; the menu offers the target (ladder:*), whose lowest rung it lists." },
      limits: rung === 7 ? ["Rung 8 (show, operate tier) is on hold by owner decision 4 and absent."] : [],
      code: [{ file: F.engineContracts, symbol: "LADDER_RUNGS" }],
    }),
  ),
  {
    id: "policy:row-1",
    kind: "policy-row",
    who: "hazbot",
    what: "Spark placed before the first completed run, thinking box empty: predict, on the thinking box, from rung 1 to 6 (the page asks for a prediction).",
    tier: "indicate",
    actions: ["lookAt", "moveTo", "pointAt"],
    rung: 1,
    channels: ["rule"],
    trigger: "ROWS row 1: a spark placed, no run in progress or completed, think box empty, never invited before.",
    switches: ["engine=causal"],
    writes: ["support", "action-dispatched"],
    assistance: "cued",
    assistanceNote: "cued to prompted-content (ceiling 6).",
    words: "engine-sentences",
    where: [CAUSAL],
    aimsAt: ["predicted"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: RULE_ONLY("policy row 1"),
    limits: [],
    code: [
      { file: F.causal, symbol: "ROWS" },
      { file: F.words, symbol: "WORDS" },
    ],
  },
  {
    id: "policy:row-2",
    kind: "policy-row",
    who: "activity",
    what: "A run ended at the page's starting state, not a fair test: the page asks what the student was trying to find out; then affirm and hold back, name the gap (Setup, rungs 6-7), or notice Setup (rungs 1-3).",
    tier: "indicate",
    actions: ["lookAt", "moveTo", "pointAt", "pulse"],
    rung: 1,
    channels: ["rule"],
    trigger: "ROWS row 2: the latest run atStartingState and fairTest.fair false; once per page and one question per run; 45 s lapse.",
    switches: ["engine=causal"],
    writes: ["elicitation", "support", "action-dispatched"],
    assistance: "prompted-neutral",
    assistanceNote: "The answer to the question is prompted-neutral; what follows Setup's cue is cued, or prompted-content and told at rungs 6-7.",
    words: "engine-sentences",
    where: [CAUSAL],
    aimsAt: ["produced"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: RULE_ONLY("policy row 2"),
    limits: ["The elicitation itself is the engine's only: a proposal's intent is a rung."],
    code: [
      { file: F.causal, symbol: "ROWS" },
      { file: F.words, symbol: "WORDS" },
    ],
  },
  {
    id: "policy:row-3",
    kind: "policy-row",
    who: "activity",
    what: "The zones differ on the page's variable and another: compare (ask, rung 6), then the reason for changing one thing (tell, rung 7) if the question times out.",
    tier: null,
    actions: [],
    rung: 6,
    channels: ["rule"],
    trigger: "ROWS row 3: fairTest.targetVaried and alsoVaried non-empty; at most twice on the page (ROW_3_MAX_FIRINGS).",
    switches: ["engine=causal"],
    writes: ["support"],
    assistance: "prompted-content",
    assistanceNote: "prompted-content, told at rung 7.",
    words: "engine-sentences",
    where: [CAUSAL],
    aimsAt: ["produced"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: RULE_ONLY("policy row 3"),
    limits: [],
    code: [{ file: F.causal, symbol: "ROWS" }],
  },
  {
    id: "policy:row-4",
    kind: "policy-row",
    who: "hazbot",
    what: "A fair test with a fire big enough to show, graph never opened by the student: notice the graph tab, rungs 1 to 6 in one episode.",
    tier: "annotate",
    actions: ["lookAt", "moveTo", "pointAt", "pulse", "openGraph", "setGraphRange", "highlightGraph"],
    rung: 1,
    channels: ["rule"],
    trigger: "ROWS row 4: fairTest.fair, some zone burned at least GRAPH_WORTH_SHOWING_ACRES, view.graph.firstByStudentSeq null.",
    switches: ["engine=causal"],
    writes: ["support", "action-dispatched", "student-event"],
    assistance: "cued",
    assistanceNote: "cued (1-3), revealed (4-5), prompted-content (6).",
    words: "engine-sentences",
    where: [CAUSAL],
    aimsAt: ["consulted"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: RULE_ONLY("policy row 4"),
    limits: [],
    code: [{ file: F.causal, symbol: "ROWS" }],
  },
  {
    id: "policy:row-5",
    kind: "policy-row",
    who: "hazbot",
    what: "A fair test and the claim not returned to since: notice the thinking box (rungs 1 to 6).",
    tier: "indicate",
    actions: ["lookAt", "moveTo", "pointAt"],
    rung: 1,
    channels: ["rule"],
    trigger: "ROWS row 5: fairTest.fair, a claim in the box, the run since its save bears on it.",
    switches: ["engine=causal"],
    writes: ["support", "action-dispatched"],
    assistance: "cued",
    assistanceNote: "cued to prompted-content.",
    words: "engine-sentences",
    where: [CAUSAL],
    aimsAt: ["predicted"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: RULE_ONLY("policy row 5"),
    limits: [],
    code: [{ file: F.causal, symbol: "ROWS" }],
  },
  {
    id: "policy:row-6",
    kind: "policy-row",
    who: "activity",
    what: "A third run in a row with the same setup: the page asks why; same-again is affirmed, not-sure notices Setup, anything else holds back.",
    tier: "indicate",
    actions: ["lookAt", "moveTo", "pointAt", "pulse"],
    rung: 1,
    channels: ["rule"],
    trigger: "ROWS row 6: identicalInARow at least 3; once per page.",
    switches: ["engine=causal"],
    writes: ["elicitation", "support", "action-dispatched"],
    assistance: "prompted-neutral",
    assistanceNote: "The answer is prompted-neutral; Setup's cue is cued; the affirmation told.",
    words: "engine-sentences",
    where: [CAUSAL],
    aimsAt: ["produced"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: RULE_ONLY("policy row 6"),
    limits: [],
    code: [{ file: F.causal, symbol: "ROWS" }],
  },
  {
    id: "policy:row-7",
    kind: "policy-row",
    who: "activity",
    what: "A fair test, the graph seen after it, the think box written after it: affirm (tell, rung 7), then hold back for the page.",
    tier: null,
    actions: [],
    rung: 7,
    channels: ["rule"],
    trigger: "ROWS row 7: fairTest.fair, graphAfter.seen, a claim version after the run; once per fair run; its holdBack silences the page (pageHeld).",
    switches: ["engine=causal"],
    writes: ["support"],
    assistance: "told",
    assistanceNote: "told.",
    words: "engine-sentences",
    where: [CAUSAL],
    aimsAt: [],
    aimsAtNone: "An affirmation names what was done; it aims at no new evidence.",
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: RULE_ONLY("policy row 7"),
    limits: ["After it the page holds back: the statement row poses nothing more there."],
    code: [{ file: F.causal, symbol: "ROWS" }],
  },
  {
    id: "policy:row-8",
    kind: "policy-row",
    who: "activity",
    what: "A fair test in which no zone burned 6,000 acres: the page asks for more evidence (rung 6) on the burned region.",
    tier: null,
    actions: [],
    rung: 6,
    channels: ["rule"],
    trigger: "ROWS row 8: fairTest.fair, no zone at GRAPH_WORTH_SHOWING_ACRES; once per page.",
    switches: ["engine=causal"],
    writes: ["support"],
    assistance: "prompted-content",
    assistanceNote: "prompted-content.",
    words: "engine-sentences",
    where: [CAUSAL],
    aimsAt: ["produced"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: RULE_ONLY("policy row 8"),
    limits: [],
    code: [{ file: F.causal, symbol: "ROWS" }],
  },
  {
    id: "policy:statement-row",
    kind: "policy-row",
    who: "activity",
    what: "The statement row: pose one approved statement whose test is possible here, after a completed run, once per page visit (rival or compare, ask rung, ceiling 6).",
    tier: null,
    actions: [],
    rung: 6,
    channels: ["rule"],
    trigger: "STATEMENT_ROW via decideStatement: the page-level gate, then the row's own ranking of the poseable statements (beside a posed rival, paired, raised by a shown-by item, lowest id).",
    switches: ["engine=causal"],
    writes: ["support", "statement"],
    assistance: "prompted-content",
    assistanceNote: "prompted-content.",
    words: "approved-table",
    where: [CAUSAL],
    aimsAt: ["stated", "predicted"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "The row chooses by its own ranking; a chooser poses a statement by id through pose:card or pose:sibling-sign (an idea-target proposal, bound by the same rules without the ranking)." },
    limits: [],
    code: [
      { file: F.causal, symbol: "STATEMENT_ROW" },
      { file: F.causal, symbol: "decideStatement" },
    ],
  },
  ...(
    [
      ["tour:a2p3", "a2p3", "tour-a2p3.hazbot", "Setup, the two zones, the Spark (pulsed), Start (looked at)."],
      ["tour:a2p4", "a2p4", "tour-a2p4.hazbot", "Setup (the way to the wind) and the graph tab (pulsed)."],
      ["tour:a2p5", "a2p5", "tour-a2p5.hazbot", "The two mountain zones, then the Spark (pulsed)."],
    ] as const
  ).map(
    ([id, page, file, what]): MoveEntry => ({
      id,
      kind: "tour",
      who: "hazbot",
      what: `The page's wordless tour on entering ${page}: ${what}`,
      tier: "indicate",
      actions: ["lookAt", "pointAt", "pulse", "clearPulse", "goHome"],
      rung: null,
      channels: ["page-entry"],
      trigger: "Played when the page is entered (its `rung` entry) once the page is ready (tour-ready.ts); stopped by the student's first act on the simulation; the engine waits while it plays.",
      switches: ["tour=1"],
      writes: ["action-dispatched", "action-rejected"],
      assistance: null,
      assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
      words: "none",
      where: [{ sim: "wildfire-model", pages: [page] }],
      aimsAt: ["produced", "consulted"],
      aimsAtNone: null,
      scope: "none",
      reaches: [],
      reachesBasis: "",
      menu: { offered: false, why: "Plays only on entering its page (features/tour.ts); a chooser cannot start it. Pointing at the same things is attend:hazbot; G14's tours (not built) will be menu entries." },
      limits: [],
      code: [
        { file: F.tour, symbol: "createTour" },
        { file: F.wildfireScripts, symbol: "wildfireScripts" },
        { file: `apps/activity/src/scripts/${file}`, symbol: null },
      ],
    }),
  ),
  {
    id: "script:first-run-reward",
    kind: "script",
    who: "hazbot",
    // Plan 031, unit V (V3; docs/completion/031-V.md): no simulation registers this script any more (the owner, 2026-12-16:
    // "that celebration shouldn't happen"), so the tour never arms it; the entry stays to name the file.
    what: "When the first run burns out by itself, Hazbot celebrates (emote). Not registered by any simulation since plan 031 unit V: played by nothing.",
    tier: "indicate",
    actions: ["emote"],
    rung: null,
    channels: ["page-entry"],
    trigger: "Armed by the tour (tour=1) when the sitting begins with no completed run; waits for sim.runEnded.",
    switches: ["tour=1"],
    writes: ["action-dispatched"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "none",
    where: [ALL_WILDFIRE],
    aimsAt: [],
    aimsAtNone: "A reward for a first run; it aims at no heading.",
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "Aims at no change of state." },
    limits: [],
    code: [
      { file: F.tour, symbol: "REWARD_SCRIPT" },
      { file: "apps/activity/src/scripts/first-run-reward.hazbot", symbol: null },
    ],
  },
  // Plan 031, unit S (S4; docs/completion/031-S.md): wildfire a2p3's Start cue.
  {
    id: "script:cue-a2p3-start",
    kind: "script",
    who: "hazbot",
    // Plan 031, unit V (V1, V2): from home (no moveTo), and its words are approved. Was: "Hazbot moves to Start, ..." with
    // actions lookAt, moveTo, pointAt, pulse and words "draft-rows" (a draft shown only with drafts=1).
    what: "On a2p3, once two sparks are placed and no run has started, Hazbot, from home, looks at Start, points at it and rings it; its words are Start's first-encounter words (W-S-W-tour-start, approved). It stands until the student's next act.",
    tier: "indicate",
    actions: ["lookAt", "pointAt", "pulse"],
    rung: null,
    channels: ["page-entry"],
    trigger: "Armed by the tour (tour=1) at an a2p3 entry when the record holds no SimulationStarted; played at the second SparkPlaced of the visit (Clear All resets the count; a Start cancels it).",
    switches: ["tour=1"],
    writes: ["action-dispatched", "action-rejected", "tour-words"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "approved-rows",
    where: [{ sim: "wildfire-model", pages: ["a2p3"] }],
    aimsAt: ["produced"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "Plays only at its count on its page (features/tour.ts, the adapter's tourCues); a chooser cannot start it." },
    limits: [],
    code: [
      { file: F.tour, symbol: "createTour" },
      { file: F.wildfireScripts, symbol: "WILDFIRE_TOUR_CUES" },
    ],
  },
  // Plan 031, unit V (V4; docs/completion/031-V.md): wildfire a2p3's Setup cue.
  {
    id: "script:cue-a2p3-setup",
    kind: "script",
    who: "hazbot",
    // Plan 031, unit W (W2): played at the first Restart or Clear All after the first run, not at its close. Was: "On a2p3, at
    // the close of the record's first run there, ..." and trigger "... played at the visit's first run close (the run
    // lifecycle: completed, or cut)."
    what: "On a2p3, at the student's first Restart or Clear All after the record's first run there (Setup is enabled again then), Hazbot looks at Setup, moves to it, points at it and rings it; its words are Setup's first-encounter words (W-V-W-tour-setup, the owner's sentence, approved). It stands until the student's next act.",
    tier: "indicate",
    actions: ["lookAt", "moveTo", "pointAt", "pulse"],
    rung: null,
    channels: ["page-entry"],
    trigger: "Armed by the tour (tour=1) at an a2p3 entry when the record holds neither words a tour showed at Setup nor a closed run of a2p3; played, once the visit's first run has closed (completed, or cut), at the next SimulationRestarted or SimulationReloaded (a Restart or Clear All that cuts the run plays it at once).",
    switches: ["tour=1"],
    writes: ["action-dispatched", "action-rejected", "tour-words"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "approved-rows",
    where: [{ sim: "wildfire-model", pages: ["a2p3"] }],
    aimsAt: ["produced"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "Plays only at its count on its page (features/tour.ts, the adapter's tourCues); a chooser cannot start it." },
    limits: [],
    code: [
      { file: F.tour, symbol: "createTour" },
      { file: F.wildfireScripts, symbol: "WILDFIRE_TOUR_CUES" },
    ],
  },
  // Plan 031, unit W (W1; docs/completion/031-W.md): wildfire a2p3's Restart cue.
  {
    id: "script:cue-a2p3-restart",
    kind: "script",
    who: "hazbot",
    what: "On a2p3, when the record's first run there ends by itself, Hazbot looks at Restart, moves to it, points at it and rings it; its words are Restart's first-encounter words (W-W-W-tour-restart, the owner's sentence, approved). It stands until the student's next act. Clear All is never rung.",
    tier: "indicate",
    actions: ["lookAt", "moveTo", "pointAt", "pulse"],
    rung: null,
    channels: ["page-entry"],
    trigger: "Armed by the tour (tour=1) at an a2p3 entry when the record holds neither words a tour showed at Restart nor a closed run of a2p3; played at the visit's first run close if that run completed (SimulationEnded ByItself); a first run cut by Restart or Clear All drops it.",
    switches: ["tour=1"],
    writes: ["action-dispatched", "action-rejected", "tour-words"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "approved-rows",
    where: [{ sim: "wildfire-model", pages: ["a2p3"] }],
    aimsAt: ["produced"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "Plays only at its count on its page (features/tour.ts, the adapter's tourCues); a chooser cannot start it." },
    limits: [],
    code: [
      { file: F.tour, symbol: "createTour" },
      { file: F.wildfireScripts, symbol: "WILDFIRE_TOUR_CUES" },
    ],
  },
  {
    id: "script:fixture-cross",
    kind: "script",
    who: "hazbot",
    what: "Milestone 1's script: after a run, Hazbot crosses to the burned region, looks, lights it and points, then goes home.",
    tier: "annotate",
    actions: ["moveTo", "lookAt", "highlight", "pointAt", "clearHighlight", "goHome"],
    rung: null,
    channels: ["script"],
    trigger: "`?script=fixture-cross`; waits for sim.runEnded.",
    switches: ["script"],
    writes: ["action-dispatched"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "none",
    where: [ALL_WILDFIRE],
    aimsAt: ["consulted"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "A fixed demonstration script; its actions are offered as attend:hazbot." },
    limits: [],
    code: [
      { file: F.wildfireScripts, symbol: "wildfireScripts" },
      { file: "apps/activity/src/scripts/fixture-cross.hazbot", symbol: null },
    ],
  },
  {
    id: "script:family-demo",
    kind: "script",
    who: "family",
    what: "Plan 008's demo: the three siblings enter, deliberate and each hold up an idea; the script waits for a pick; the chick cheers; they leave.",
    tier: "edit",
    actions: ["familyEnter", "familyDeliberate", "siblingReact", "familyLeave"],
    rung: null,
    channels: ["script"],
    trigger: "`?family=1&script=family-demo`; waits for family.signPicked.",
    switches: ["family", "script"],
    writes: ["action-dispatched", "sign-pick"],
    assistance: null,
    assistanceNote: "The sign pick is stamped by the assist hook (unaided).",
    words: "caller-supplied",
    where: [ALL_WILDFIRE],
    aimsAt: [],
    aimsAtNone: "Its sign words are demo strings, not approved statements; a pick opens no card for them.",
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "Its sign words are not approved (demo strings); the approved form of a family posing is pose:sibling-sign." },
    limits: [],
    code: [
      { file: F.wildfireScripts, symbol: "wildfireScripts" },
      { file: "apps/activity/src/scripts/family-demo.hazbot", symbol: null },
    ],
  },
  {
    id: "script:change-my-mind-demo",
    kind: "script",
    who: "family",
    what: "Plan 021's demo: the chick walks on, sets up a folding table draped CHANGE MY MIND, puts a sign with an approved statement's sign words (ST-W-026) on it and perches behind it (entrance walkOn).",
    tier: "edit",
    actions: ["changeMyMind"],
    rung: null,
    channels: ["script"],
    trigger: "`?family=1&script=change-my-mind-demo`.",
    switches: ["family", "script"],
    writes: ["action-dispatched"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "caller-supplied",
    where: [ALL_WILDFIRE],
    aimsAt: [],
    aimsAtNone: "A demonstration of the table set-up; the table's sign is not pickable (plan 021, Rejected), so it opens no card.",
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "A fixed demonstration script; the table's sign cannot be picked yet (plan 021, Rejected)." },
    limits: [],
    code: [
      { file: F.wildfireScripts, symbol: "wildfireScripts" },
      { file: "apps/activity/src/scripts/change-my-mind-demo.hazbot", symbol: null },
    ],
  },
  {
    id: "script:owl-demo",
    kind: "script",
    who: "family",
    what: "The owl's demo (docs/completion/034-OWL.md): the owl flies down, perches and holds a question with an open response field; the script waits for the student's response; the owl nods and flies off; Hazbot reacts.",
    tier: "edit",
    actions: ["owlAsk", "emote"],
    rung: null,
    channels: ["script"],
    trigger: "`?owl=1&script=owl-demo`; waits for owl.answered.",
    switches: ["script"],
    writes: ["action-dispatched", "owl-response"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "caller-supplied",
    where: [ALL_WILDFIRE],
    aimsAt: [],
    aimsAtNone: "A demonstration of the owl; its question is a placeholder, not approved wording, and nothing reads the response yet.",
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "A fixed demonstration script; its question is not approved wording." },
    limits: [],
    code: [
      { file: F.wildfireScripts, symbol: "wildfireScripts" },
      { file: "apps/activity/src/scripts/owl-demo.hazbot", symbol: null },
    ],
  },
  {
    id: "script:change-my-mind-in-place",
    kind: "script",
    who: "family",
    what: "Plan 021 amendment 1's demo: the rabbit enters onto its slot, then sets up the CHANGE MY MIND table where it stands (no walk), with an approved statement's sign words (ST-W-018), and perches behind it.",
    tier: "edit",
    actions: ["familyEnter", "changeMyMind"],
    rung: null,
    channels: ["script"],
    trigger: "`?family=1&script=change-my-mind-in-place`.",
    switches: ["family", "script"],
    writes: ["action-dispatched"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "caller-supplied",
    where: [ALL_WILDFIRE],
    aimsAt: [],
    aimsAtNone: "A demonstration of the table set-up; the table's sign is not pickable (plan 021, Rejected), so it opens no card.",
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "A fixed demonstration script; the table's sign cannot be picked yet (plan 021, Rejected)." },
    limits: [],
    code: [
      { file: F.wildfireScripts, symbol: "wildfireScripts" },
      { file: "apps/activity/src/scripts/change-my-mind-in-place.hazbot", symbol: null },
    ],
  },
  {
    id: "script:next-page",
    kind: "script",
    who: "activity",
    what: "A recorded script that asks for the next page when a run has burned out (nextPage).",
    tier: "edit",
    actions: ["nextPage"],
    rung: null,
    channels: [],
    trigger: "Not registered as a page script; run only by src/features/page-change-action.test.ts.",
    switches: [],
    writes: ["action-dispatched", "action-rejected", "rung"],
    assistance: null,
    assistanceNote: "A page change stamps nothing.",
    words: "none",
    where: [],
    aimsAt: [],
    aimsAtNone: "A page change aims at no heading of a claim.",
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "Not reachable on the page; a page change aims at no heading." },
    limits: [],
    code: [{ file: "apps/activity/src/scripts/next-page.hazbot", symbol: null }],
  },
  {
    id: "script:flood-tour",
    kind: "script",
    who: "hazbot",
    what: "Flood's wordless tour script: pulse and point at the rain and starting level inputs and Start, look at the graph tab, go home.",
    tier: "indicate",
    actions: ["pulse", "moveTo", "pointAt", "clearPulse", "lookAt", "goHome"],
    rung: null,
    channels: ["script"],
    trigger: "`?script=tour` on any flood page.",
    switches: ["script"],
    writes: ["action-dispatched"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "none",
    where: [ALL_FLOOD],
    aimsAt: ["produced", "consulted"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "A fixed script of one order; its actions are offered as attend:hazbot." },
    limits: [],
    code: [{ file: F.floodScripts, symbol: "floodScripts" }],
  },
  {
    id: "script:cbio-population-tour",
    kind: "script",
    who: "hazbot",
    what: "Connected Bio's population tour script (its actions are not inventoried here: no claims map).",
    tier: null,
    actions: [],
    rung: null,
    channels: ["script"],
    trigger: "`?script=population-tour` on Connected Bio.",
    switches: ["script"],
    writes: ["action-dispatched"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "none",
    where: [{ sim: "connected-bio-spaces", pages: "every" }],
    aimsAt: [],
    aimsAtNone: "Connected Bio has no claims map (plan 012: nothing for Connected Bio).",
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "Connected Bio has no claims." },
    limits: [],
    code: [{ file: F.cbioScripts, symbol: "cbioScripts" }],
  },
  {
    id: "opening",
    kind: "opening",
    who: "activity",
    what: "The pre-simulation opening: a captioned clip, then the owner's two open questions with a field each; Start Exploring dismisses it at any moment.",
    tier: null,
    actions: [],
    rung: null,
    channels: ["page-entry"],
    trigger: "`opening=modal` or `opening=beside`, only on the first page of each simulation's first activity (OPENINGS: wildfire a2p3, flood a1p7). Never a hold.",
    switches: ["opening"],
    writes: ["opening"],
    assistance: "prompted-neutral",
    assistanceNote: "Each answer version is prompted-neutral.",
    words: "opening-questions",
    where: [
      { sim: "wildfire-model", pages: ["a2p3"] },
      { sim: "flooding-model", pages: ["a1p7"] },
    ],
    aimsAt: [],
    aimsAtNone: "Its two answers (know, wonder) are free text that nothing reads into claims; only an answer to the system-view question (`connect`, unit G16), which this page does not ask, can be read into claims.",
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "Shown once at the start; aims at no heading until G16 reads its answers." },
    limits: [],
    code: [
      { file: F.opening, symbol: "openingFor" },
      { file: F.openingContracts, symbol: "OPENINGS" },
    ],
  },
  {
    id: "page-change",
    kind: "page-change",
    who: "student-control",
    what: "The next-page control on our page (the student presses it) and the same change as the action nextPage: a2p3, then a2p4, then a2p5.",
    tier: "edit",
    actions: ["nextPage"],
    rung: null,
    channels: ["student", "rule", "script"],
    trigger: "The student's press (`nextbutton`), Engine.nextPage (source rules), or a script's nextPage; refused while loading, while a run is open, while a statement card waits, and on the last page.",
    switches: ["engine=causal", "nextbutton"],
    writes: ["rung", "action-dispatched", "action-rejected"],
    assistance: null,
    assistanceNote: "A page change stamps nothing.",
    words: "none",
    where: [{ sim: "wildfire-model", pages: ["a2p3", "a2p4", "a2p5"] }],
    aimsAt: [],
    aimsAtNone: "It changes the page, not the evidence; which page can reveal a claim is G8's page fact.",
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "Aims at no heading of a claim; G8 reports which pages could reveal it." },
    limits: [],
    code: [
      { file: F.pageChange, symbol: "pageChangeBlock" },
      { file: F.pageChange, symbol: "WILDFIRE_PAGE_ORDER" },
    ],
  },

  // ---- The 40 actions of the closed vocabulary, in ACTION_TYPES order (plan 021 T2 added changeMyMind; the owl added
  // owlAsk and owlLeave, docs/completion/034-OWL.md; plan 033 unit O2 added owlAskPicture) ------------------------
  // (Plan 020, unit FR2: `caption` added after nextPage, was 35. It is not dispatched: a page tour draws it itself, so
  // its entry is its own, below, not the dispatched actions' map.)
  ...(
    [
      ["moveTo", "hazbot", "indicate"],
      ["stepTo", "hazbot", "indicate"],
      ["lookAt", "hazbot", "indicate"],
      ["pointAt", "hazbot", "indicate"],
      ["emote", "hazbot", "indicate"],
      ["goHome", "hazbot", "indicate"],
      ["pulse", "hazbot", "indicate"],
      ["clearPulse", "hazbot", "indicate"],
      ["say", "hazbot", "indicate"],
      ["view", "hazbot", "view"],
      ["restoreView", "hazbot", "view"],
      ["openGraph", "hazbot", "view"],
      ["closeGraph", "hazbot", "view"],
      ["setGraphRange", "hazbot", "view"],
      ["highlight", "hazbot", "annotate"],
      ["clearHighlight", "hazbot", "annotate"],
      ["highlightGraph", "hazbot", "annotate"],
      ["clearGraphHighlight", "hazbot", "annotate"],
      ["cover", "activity", "gate"],
      ["uncover", "activity", "gate"],
      ["hold", "activity", "gate"],
      ["operate", "hazbot", "operate"],
      ["setPrompt", "activity", "edit"],
      ["clearPrompt", "activity", "edit"],
      ["nextPage", "activity", "edit"],
      ["caption", "activity", "edit"],
      ["familyEnter", "sibling", "indicate"],
      ["familyLeave", "sibling", "indicate"],
      ["familyDeliberate", "sibling", "edit"],
      ["showSigns", "sibling", "edit"],
      ["changeSign", "sibling", "edit"],
      ["lowerSigns", "sibling", "indicate"],
      ["raiseSign", "sibling", "indicate"],
      ["siblingReact", "sibling", "indicate"],
      ["siblingLookAt", "sibling", "indicate"],
      ["siblingPointAt", "sibling", "indicate"],
      // Plan 021, unit T2: the table set-up (words on the table's sign, so tier edit).
      ["changeMyMind", "sibling", "edit"],
      // The owl (docs/completion/034-OWL.md): the question the owl holds (words, so tier edit), and the owl sent off.
      ["owlAsk", "sibling", "edit"],
      ["owlLeave", "sibling", "indicate"],
      // Plan 033, unit O2: the question with a picture.
      ["owlAskPicture", "sibling", "edit"],
    ] as const
  ).map(([type, who, tier]): MoveEntry => {
    // Plan 020, unit FR2: a tour step's caption (the owner's G-2 B, round 3), played only inside a page tour with tour=1
    // on the pages whose caption table names a row; drawn by the tour, never dispatched, so it writes nothing.
    if (type === "caption") {
      return {
        id: "action:caption",
        kind: "action",
        who,
        what: "The action caption (tier edit): an approved wording row's words beside the anchor a page-tour step rings.",
        tier,
        actions: [type],
        rung: null,
        channels: ["page-entry"],
        trigger: "Played inside a page tour (features/tour.ts) at the step that rings its anchor, from the page's caption table (the curriculum's context member, framing.tourCaptions; features/tour-captions.ts). Never dispatched: the dispatcher refuses it.",
        switches: ["tour=1"],
        writes: [],
        assistance: null,
        assistanceNote: "It writes nothing and stamps nothing; the tour around it is the move.",
        words: "approved-rows",
        where: [{ sim: "flooding-model", pages: ["a1p7", "a2p6", "a4p5", "a5p5"] }],
        aimsAt: [],
        aimsAtNone: "A caption names a control's purpose; the tour it is part of names the change of state.",
        scope: "none",
        reaches: [],
        reachesBasis: "",
        menu: { offered: false, why: "A single action inside a page tour; the menu never offers it." },
        limits: ["Only rows of the page's caption table, and only approved ones (features/tour.ts wordlessOnly); never free text."],
        code: [{ file: F.actions, symbol: "ACTION_SPECS" }, { file: F.tour, symbol: "wordlessOnly" }],
      };
    }
    // Wildfire-only: the capabilities flood lacks (graphControl, highlight,
    // predicates; its camera is read-only), Concord's gate anchors, and the page change.
    const wildfireOnly = ["view", "restoreView", "openGraph", "closeGraph", "setGraphRange", "highlight", "clearHighlight", "highlightGraph", "clearGraphHighlight", "cover", "uncover", "hold", "nextPage"].includes(type);
    // The owl's two actions need `owl=1`, not `family=`. As for `situations=1` and `triads=1` (see FLOOD_RULE_MOVES),
    // the switch is stated in `trigger` and not in `switches`: adding it to PageSwitch would change the reach tables.
    const owl = type === "owlAsk" || type === "owlLeave" || type === "owlAskPicture";
    const family = who === "sibling" && !owl;
    // A proposal (source model) may dispatch indicate, view and annotate actions
    // (DEFAULT_PERMISSIONS), except say, which propose.ts refuses.
    const proposable = (tier === "indicate" || tier === "view" || tier === "annotate") && type !== "say";
    const channels: readonly MoveChannel[] = type === "operate" ? [] : proposable ? ["script", "rule", "proposal"] : ["script", "rule"];
    return {
      id: `action:${type}`,
      kind: "action",
      who,
      what: `The action ${type} (tier ${tier}).`,
      tier,
      actions: [type],
      rung: null,
      channels,
      trigger:
        type === "operate"
          ? "Off for every source (DEFAULT_PERMISSIONS, decision D7); never dispatched."
          : `Dispatched through the single gate by a script, the engine (rules)${proposable ? " or an external proposal (source model)" : ""}, within DEFAULT_PERMISSIONS${family ? "; refused on a page without `family=`" : ""}${owl ? "; refused on a page without `owl=1`" : ""}.`,
      switches: family ? ["family"] : [],
      writes: type === "owlAsk" || type === "owlAskPicture" ? ["action-dispatched", "action-rejected", "owl-response"] : ["action-dispatched", "action-rejected"],
      assistance: null,
      assistanceNote: "An action stamps nothing itself; the ladder episode it belongs to, if any, stamps the evidence that follows.",
      words: type === "say" || type === "setPrompt" || type === "hold" ? "caller-supplied" : type === "familyDeliberate" || type === "showSigns" || type === "changeSign" || type === "changeMyMind" || type === "owlAsk" || type === "owlAskPicture" ? "caller-supplied" : "none",
      where: type === "operate" ? [] : wildfireOnly ? [ALL_WILDFIRE] : [ALL_WILDFIRE, ALL_FLOOD],
      aimsAt: [],
      aimsAtNone: "A single action is a means; the moves made of it name the change of state.",
      scope: "none",
      reaches: [],
      reachesBasis: "",
      menu:
        tier === "gate" || tier === "operate"
          ? { offered: false, why: `Tier ${tier}: the menu never offers a hold, a cover or an operation (plan 012 Boundaries).` }
          : { offered: false, why: "A single action; the menu offers the moves made of it (attend:*, reveal:graph, ladder:*, pose:*)." },
      limits: type === "say" ? ["An external proposal's say is refused (engine/external/propose.ts: Hazbot does not speak, amendment 46)."] : [],
      code: [{ file: F.actions, symbol: "ACTION_SPECS" }],
    };
  }),
];

export const MOVES_NOT_BUILT: readonly MoveNotBuilt[] = [
  {
    id: "cannot-test-answer",
    unit: "G15",
    what: "A fourth answer on the statement card: \"Can't test -- this statement is an opinion.\"",
    aimsAt: ["stated"],
    why: "Plan 012 unit G15 is not built; the card has Agree, Disagree and Wonder only. Every triad with an untestable sign needs it.",
  },
  {
    id: "system-view-question",
    unit: "G16",
    what: "Ask at the start of open exploration how the factors connect, and read the answer into stated evidence under several claims.",
    aimsAt: ["stated"],
    why: "Unit G16 built the question as data (a draft awaiting the owner), its `connect` opening answer, and the reading of an answer into stated pieces with recorded replies only (packages/reporting/src/claim-reading.ts); no page, rule, script or proposal asks it (the open-exploration page is a later plan) and no model reads it (plan 010 K4).",
  },
  {
    id: "rung-8-show",
    unit: "owner-decision-4",
    what: "Ladder rung 8, \"show\": Hazbot does it (operate tier).",
    aimsAt: ["produced"],
    why: "On hold by owner decision 4 and deliberately absent from LADDER_RUNGS; operate is off for every source (D7). Never to be offered.",
  },
  {
    id: "flood-posing-rule",
    unit: "owner-plan-010-C13",
    what: "When a flood statement is posed (a rule, a script or a proposal path for the flood card).",
    aimsAt: ["stated", "predicted"],
    why: "Flood has no engine and no policy row; the card is posed only through the debug handle. When is the owner's to decide.",
  },
];

// ---- Plan 018, unit S1 (owner decision D10, approved as recommended 2026-12-05) ------------
//
// The flood situations table's new moves (plan 018, "The situations table, and the fix for each
// E2 misfire"; apps/activity/src/engine/external/flood-situations.ts). Kept OUT of MOVES on
// purpose: every menu derived without the menu option `floodRules` (claims/menu.ts) keeps its
// bytes, and so does every snapshot schema (they enumerate MOVES' ids). A menu derived WITH
// `floodRules` on a flood page appends these rows to the moves table and keeps the `rule` channel
// (D10: "the `rule` channel on flood behind situations=1"). Nothing here is shown to a student;
// every move is an approved statement on the card or a wordless point.
const S1_FILES = {
  situations: "apps/activity/src/engine/external/flood-situations.ts",
  scheduler: "apps/activity/src/engine/external/flood-scheduler.ts",
} as const;

export const FLOOD_RULE_MOVES: readonly MoveEntry[] = [
  {
    id: "revisit-stance",
    kind: "statement-posing",
    who: "activity",
    what: "Bring a claim back: the flood card shows the student's earlier stance on an approved statement beside the run that has just shown enough (plan 018 I4's revisit view), then the evidence request and \"Why?\".",
    tier: null,
    actions: [],
    rung: null,
    channels: ["rule"],
    trigger: "The situations table's row R-revisit (S9b, S9 folded in): a seen-enough moment for a claim with an earlier stance, once per claim per page visit, priority 1. Under the scheduler's budget (flood-scheduler.ts). Checked by the moment check (claims/pick.ts checkMomentPick).",
    switches: ["statements=1"],
    writes: ["support", "statement"],
    assistance: "prompted-content",
    assistanceNote: "The new answer is stamped prompted-content with the posing's support, as any card answer.",
    words: "approved-table",
    where: [ALL_FLOOD],
    aimsAt: ["stated"],
    aimsAtNone: null,
    scope: "statement",
    reaches: [],
    reachesBasis: "Matched by the claim's own statement id.",
    menu: { offered: true },
    limits: ["On a menu only with the menu option floodRules (situations=1, D10).", "The card's revisit view is unit I4's; the wording W3 is a draft until the owner approves it (TD5)."],
    code: [
      { file: S1_FILES.situations, symbol: "FLOOD_SITUATION_ROWS" },
      { file: S1_FILES.scheduler, symbol: "createFloodScheduler" },
    ],
  },
  {
    id: "suggest-comparison",
    kind: "statement-posing",
    who: "activity",
    what: "After a run ended or was cut without showing enough for the claim of the student's last card answer, the flood card poses an approved statement about that claim (no new words).",
    tier: null,
    actions: [],
    rung: null,
    channels: ["rule"],
    trigger: "The situations table's row R-suggest (S2): run-ended or run-cut with no seen-enough moment in that run for the claim of the last card answer, a claim the page reveals in full or as a separate page piece (M9), once per claim per page visit, priority 3. Under the scheduler's budget.",
    switches: ["statements=1"],
    writes: ["support", "statement"],
    assistance: "prompted-content",
    assistanceNote: "Answers are stamped prompted-content with the posing's support.",
    words: "approved-table",
    where: [ALL_FLOOD],
    aimsAt: ["stated", "produced"],
    aimsAtNone: null,
    scope: "statement",
    reaches: [],
    reachesBasis: "Matched by the claim's own statement id.",
    menu: { offered: true },
    limits: ["On a menu only with the menu option floodRules (situations=1, D10).", "Which approved statement of the claim the card poses (its own, or a rival naming the second run) is unit S2's to wire; no new wording."],
    code: [{ file: S1_FILES.situations, symbol: "FLOOD_SITUATION_ROWS" }],
  },
  {
    id: "offer-first-run",
    kind: "action",
    who: "hazbot",
    what: "Wordless: Hazbot looks at the Start button, points at it with a ring, then clears the ring and goes home.",
    tier: "indicate",
    actions: ["lookAt", "pointAt", "pulse", "clearPulse", "goHome"],
    rung: null,
    channels: ["rule"],
    trigger: "The situations table's row R-first-run (P0): no run yet on the page at the student's first act (D9), priority 6; dropped if the student starts a run first.",
    switches: [],
    writes: ["action-dispatched", "action-rejected"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "none",
    where: [ALL_FLOOD],
    aimsAt: ["produced"],
    aimsAtNone: null,
    scope: "any-claim",
    reaches: [],
    reachesBasis: "Points only at the Start button (anchor start-stop-button, FLOOD_BAR_ANCHORS), checked by claims/pick.ts (FLOOD_FIRST_RUN_TARGET).",
    menu: { offered: true },
    limits: ["On a menu only with the menu option floodRules (situations=1, D10).", "Never presses Start: tier indicate only."],
    code: [{ file: S1_FILES.situations, symbol: "FLOOD_SITUATION_ROWS" }],
  },
];

// D10, the `rule` channel on flood: the existing flood moves the situations table sets going by
// rule (R-card poses pose:flood-card; R-display and R-slider point with attend:hazbot). With the
// menu option `floodRules` a flood menu adds `rule` to these moves' channels; without it, nothing
// changes (claims/menu.ts).
export const FLOOD_RULE_CHANNEL_MOVES: readonly string[] = ["pose:flood-card", "attend:hazbot"];

// ---- Plan 018, unit FS1 (plan 018 "Amendment 2026-12-06", FS1; the owner's G1-5 note "Implement siblings on flood
// across the board") ----------------------------------------------------------------------------------------------
//
// `pose:sibling-sign` widened to flood: the same move (a sibling enters and holds up one approved statement on a sign;
// picking the sign opens the card), on every flood page. Kept OUT of MOVES on purpose, as FLOOD_RULE_MOVES and
// FLOOD_LADDER_MOVES are: MOVES' own `pose:sibling-sign` row keeps its bytes (wildfire's causal pages), so every menu,
// menu fixture and snapshot schema keeps its bytes. A flood menu carries this row only when its caller passes a moves
// table with it in place of MOVES' row (engine/external/flood.ts `withFloodSignMove`), which it does only when the page's card poses through a
// sibling (`signs=1` with `family=`, features/flood-statement.ts). The switch `signs=1` is therefore carried by the
// row's presence, not in `switches` (as `situations=1` for FLOOD_RULE_MOVES): adding it to `PageSwitch` would change
// the `claims-switch` enum of both snapshot schemas.
const FS1_FILES = {
  floodExternal: "apps/activity/src/engine/external/flood.ts",
} as const;

export const FLOOD_SIGN_MOVE: MoveEntry = {
  id: "pose:sibling-sign",
  kind: "statement-posing",
  who: "sibling",
  what: "A sibling enters and holds up one approved flood statement on a sign (stagger layout); picking the sign opens the flood statement card.",
  tier: "edit",
  actions: ["familyEnter", "showSigns"],
  rung: 6,
  channels: ["rule", "proposal", "debug-handle"],
  trigger:
    "Behind signs=1 with family= on a flood page (statements=1). The situations table's R-card where D7 prefers sibling signs (an approved sign pair, flood-situations.ts signPoseable); every other flood posing (the debug handle, a recorded proposal's pose:flood-card, the situations' other card moves) is also held by a sibling then. Refused while a run is open (no D8 pause allowance) and by the card's own rules (floodPoseProblem).",
  switches: ["statements=1", "family"],
  writes: ["support", "action-dispatched", "statement", "sign-pick"],
  assistance: "prompted-content",
  assistanceNote: "The posing carries the ask rung's support (presenter sibling) when a rule or proposal posed it; answers on the card are prompted-content. A sign pick is stamped by the assist hook.",
  words: "approved-table",
  where: [ALL_FLOOD],
  aimsAt: ["stated", "predicted"],
  aimsAtNone: null,
  scope: "statement",
  reaches: [],
  reachesBasis: "Matched by the claim's own statement id. The sign shows the flood table's words or the approved sign wording (FLOOD_SIGN_WORDINGS).",
  menu: { offered: true },
  limits: [
    "On a flood menu only when the caller passes it in the moves table (signs=1 with family=).",
    "One sign only: the triad poser is unit FT1's.",
    "A model never dispatches a sign-word action itself (edit tier is off for source model).",
  ],
  code: [
    { file: F.statementFamily, symbol: "createFamilyPoser" },
    { file: F.floodStatement, symbol: "mountFloodStatement" },
    { file: FS1_FILES.floodExternal, symbol: "createFloodExternal" },
  ],
};

// ---- Plan 018, unit FT1 / FT2: `pose:triad` (defined above MOVES as POSE_TRIAD_ROW, a row of MOVES since FT2). -----
export const POSE_TRIAD_MOVE: MoveEntry = POSE_TRIAD_ROW;

// The only target offer-first-run may point at (FLOOD_BAR_ANCHORS "start-stop-button").
export const FLOOD_FIRST_RUN_TARGET = { kind: "anchor", id: "start-stop-button" } as const;

// ---- Plan 018, unit L2 (owner decisions D10 and D14, approved as recommended 2026-12-05) -----
//
// The flood ladder's targets as moves: `ladder:flood-<affordance>`, one per target of
// apps/activity/src/engine/ladder/flood-targets.ts (contracts FLOOD_LADDER_TARGET_IDS: the ten
// affordances of the approved flood table with an anchor and an observable use). Kept OUT of MOVES
// and FLOOD_RULE_MOVES on purpose: every menu, menu fixture and snapshot schema keeps its bytes. A
// menu carries them only when its caller passes them in the moves table (claims/snapshot-part.ts
// ClaimsInput.moves), which engine/external/flood.ts does only behind `flood-ladder=1`. Channels:
// `rule` (the situations table's R-display and R-slider, D10) and `proposal` (a recorded proposer's
// pick, plan 014's L2); the menu keeps `rule` on flood only with `floodRules` and `proposal` only
// with `floodProposals`, as for every flood move. Wordless; tier indicate; nothing is pressed.
const L2_FILES = {
  floodTargets: "apps/activity/src/engine/ladder/flood-targets.ts",
  floodExternal: "apps/activity/src/engine/external/flood.ts",
} as const;

// The affordances of the approved table with an anchor and an observable use, in its order, with their pages
// (claim-affordances.ts FLOOD_AFFORDANCES), and whether their anchor has a standing spot (a bottom-bar control,
// FLOOD_BAR_ANCHORS; D14).
const FLOOD_LADDER_AFFORDANCES: readonly { readonly id: string; readonly anchor: string; readonly display: boolean; readonly pages: readonly string[] }[] = FLOOD_AFFORDANCES.flatMap((a) => {
  const anchor = a.targets.find((t) => t.kind === "anchor");
  if (anchor === undefined || anchor.kind !== "anchor" || a.use.kind === "not-observable") return [];
  return [{ id: a.id, anchor: anchor.id, display: a.kind === "display", pages: a.pages }];
});
const hasBarSpot = (anchor: string): boolean => Object.hasOwn(FLOOD_BAR_ANCHORS, anchor);

export const FLOOD_LADDER_MOVES: readonly MoveEntry[] = FLOOD_LADDER_AFFORDANCES.map((a): MoveEntry => {
  const walk = hasBarSpot(a.anchor);
  return {
    id: `ladder:flood-${a.id}`,
    kind: "ladder-target",
    who: "hazbot",
    what: walk
      ? `A wordless flood ladder episode on ${a.id} (anchor ${a.anchor}): Hazbot looks at it (1), points at it from where it stands with a ring (2), walks to its standing spot above the bar and points with a ring (3). The ring is cleared when the episode ends.`
      : `A wordless flood ladder episode on ${a.id} (anchor ${a.anchor}): Hazbot looks at it (1), points at it from where it stands with a ring (2), points with a ring again after an encouraging gesture (3; the tab has no standing spot). The ring is cleared when the episode ends.`,
    tier: "indicate",
    actions: walk ? ["lookAt", "pointAt", "pulse", "moveTo"] : ["lookAt", "pointAt", "pulse", "emote"],
    rung: 1,
    channels: ["rule", "proposal"],
    trigger:
      "Behind flood-ladder=1 only. The situations table's R-display and R-slider (situations=1) start it at rung 1 on the display they point at; a recorded proposer's pick (model=recorded:<name>) may name it. Refused by the ladder's budget (6 per page visit), the 20 s quiet interval, an open episode, and rung 3 while a run is open (ENGINE_BUDGET).",
    switches: [],
    writes: ["support", "action-dispatched", "uptake"],
    assistance: "cued",
    assistanceNote: "The student's use of the affordance during the episode, or within the grace period after it, is stamped cued with the support of the highest rung reached (LADDER_RUNGS records; the record's assist hook is the flood ladder's only with flood-ladder=1).",
    words: "none",
    where: [{ sim: "flooding-model", pages: a.pages }],
    aimsAt: a.display ? ["consulted"] : ["produced"],
    aimsAtNone: null,
    scope: "items",
    reaches: [a.id],
    reachesBasis: `The target's anchor ${a.anchor} is the affordance's anchor in claim-affordances.ts FLOOD_AFFORDANCES.`,
    menu: { offered: true },
    limits: [
      "On a menu only when the caller passes FLOOD_LADDER_MOVES in its moves table (flood-ladder=1).",
      "Rungs 1 to 3 only (D14): no rung opens a tab, lights a line or speaks.",
    ],
    code: [
      { file: L2_FILES.floodTargets, symbol: "FLOOD_LADDER_TARGETS" },
      { file: L2_FILES.floodExternal, symbol: "createFloodExternal" },
    ],
  };
});

export const CONCORD_MOVES: readonly ConcordMoveMapping[] = [
  { concord: "frame", moves: ["opening"], avatarCannot: null, note: "The opening frames the scenario before the simulation; no move frames a page's task mid-activity." },
  { concord: "elicit a prediction", moves: ["policy:row-1", "ladder:thinking-box", "pose:card", "pose:sibling-sign"], avatarCannot: null, note: "Row 1 asks for a prediction before the first run; a Wonder on the card takes one." },
  { concord: "ask for evidence", moves: ["pose:card", "pose:sibling-sign", "pose:flood-card", "policy:row-8"], avatarCannot: null, note: "Agree and Disagree cite a completed run; row 8 asks for a second line of evidence." },
  { concord: "redirect to the model", moves: ["ladder:setup-button", "ladder:graph-tab", "ladder:burned-region", "attend:hazbot", "attend:sibling"], avatarCannot: null, note: "Wordless rungs and pointing draw the student back to the simulation." },
  { concord: "prompt comparison", moves: ["policy:row-3", "policy:row-2"], avatarCannot: null, note: "Row 3 asks for a comparison; row 2 names the gap after a run at the starting state." },
  { concord: "prompt control of variables", moves: ["policy:row-3", "policy:row-2"], avatarCannot: null, note: "Row 3 tells the reason for changing one thing at a time (rung 7)." },
  { concord: "press for reasoning", moves: ["policy:row-5", "ladder:thinking-box"], avatarCannot: null, note: "Row 5 returns the student to their claim after a fair test." },
  { concord: "surface a rival idea", moves: ["policy:statement-row", "pose:card", "pose:sibling-sign"], avatarCannot: null, note: "The statement row poses a rival (misconception) statement first; the dispute triad that would surface rivals as a family is not built." },
  { concord: "connect to background", moves: [], avatarCannot: "No move brings in outside background (readings, local events); the pages that do are non-simulation pages, out of scope (D8).", note: "" },
  { concord: "discuss as a class", moves: [], avatarCannot: "Whole-class: the avatar works with one student.", note: "" },
  { concord: "check understanding", moves: ["pose:card", "pose:sibling-sign"], avatarCannot: null, note: "A posed statement asks the student to take a position with evidence; nothing grades it." },
  { concord: "extend", moves: ["page-change"], avatarCannot: null, note: "The page change moves on to the next investigation; no move extends within a page." },
  { concord: "orient to the interface", moves: ["tour:a2p3", "tour:a2p4", "tour:a2p5", "script:flood-tour", "ladder:graph-tab", "ladder:setup-button", "tour:affordance"], avatarCannot: null, note: "The page tours, the wordless rungs and the per-affordance tours (G14)." },
  { concord: "teacher background", moves: [], avatarCannot: "Teacher-facing: content for the teacher, not a move toward a student.", note: "" },
];

// ---- Plan 016, unit L8 (section 6b.3 L8; section 4.4's table): the scaffolding moves for the Lab water model and the
// companion. EVERY ONE WAS PROPOSED (the Lab's claims content and tours are the owner's alone, OL13, and stay PROPOSED,
// built on in draft: the owner's answers of 2026-12-07 in plan 016 6b.3 L7); APPROVED by the owner on 2026-12-08 ("Rows
// yes", plan 019 unit G4; PROPOSED_L8 below says so in each move's limits). Kept OUT of MOVES, FLOOD_RULE_MOVES and
// FLOOD_LADDER_MOVES on purpose, as FLOOD_SIGN_MOVE is: every menu, menu fixture and snapshot schema keeps its bytes. A
// Lab menu carries the first two only when its caller passes them (the Lab face's `claims.ruleMoves`, read with the menu
// option `floodRules`, or a `moves` table given to the claims part); nothing on a page does so yet (no page mounts the
// Lab's situations: docs/completion/016-L8.md). No move here needs a new action type, target kind, rejection code or
// hold: the actions are lookAt, pointAt, pulse, clearPulse, goHome and emote at anchors and regions of the page's
// vocabulary (the Lab's, and the companion's tab anchors `model-tab:<sim>:<page>` of features/companion.ts, unit L7).
const L8_FILES = {
  situations: "apps/activity/src/curricula/geo-flood-678/situations.ts",
  labSituations: "apps/activity/src/claims/lab-situations.ts",
  companionSituations: "apps/activity/src/claims/companion-situations.ts",
  labTargets: "apps/activity/src/engine/ladder/lab-targets.ts",
  companion: "apps/activity/src/features/companion.ts",
  labAffordances: "packages/contracts/src/claims/claim-affordances-lab.ts",
} as const;

const LAB_PAGES: MovePages = { sim: "lab", pages: ["a2p5", "a3p2"] };
const OPEN_FLOOD: MovePages = { sim: "flooding-model", pages: ["open"] };
const moveOf = (id: string): MoveEntry => {
  const m = MOVES.find((x) => x.id === id);
  if (m === undefined) throw new Error(`claim-moves: no move ${id} in MOVES`);
  return m;
};
// Plan 019, unit G4 (the owner, 2026-12-08, "Rows yes": the L8 rows and the Lab ladder approved): was "PROPOSED (plan
// 016 L8): runs only where the Lab's claims member runs, which is refused without drafts=1 (features/scaffold-words.ts
// draftMembersRefusal; the Lab face's drafts)." The draft WORDS a move can reach are not approved by it.
const PROPOSED_L8 = "APPROVED (plan 016 L8; the owner's \"Rows yes\", 2026-12-08, plan 019 G4): runs without drafts=1 where the Lab's situations or ladder run; any draft words it reaches (W-LK-*, W-CO-*) still show only with drafts=1.";

// `pose:flood-card` widened to the Lab's two guided pages (section 4.4: "pose:flood-card with ST-F-034 or ST-F-035 ... a
// Lab seen-enough moment for that claim, the Lab model in view and not running"). The same move as MOVES' row (the
// statement card of features/flood-statement.ts, which poses the Lab face's statements on a Lab page since unit L5),
// with the `rule` channel: the Lab situations row R-lab-card raises it.
export const LAB_CARD_MOVE: MoveEntry = {
  ...moveOf("pose:flood-card"),
  channels: ["rule", "debug-handle"],
  trigger:
    "The Lab situations row R-lab-card (curricula/geo-flood-678/situations.ts LAB_SITUATION_ROWS): a Lab seen-enough moment (the Lab facts' first read at which ST-F-034's or ST-F-035's condition holds on its page, sims/lab/facts/fold.ts) for a claim with no earlier answer; once per claim per page visit. Checked by the moment check (claims/pick.ts checkMomentPick) against a Lab claims part. Refused by the card's own rules (a span open, the statement not of the page).",
  where: [LAB_PAGES],
  limits: [PROPOSED_L8, "On a Lab menu only when the caller passes it (the Lab face's claims.ruleMoves with the menu option floodRules)."],
  code: [
    { file: L8_FILES.situations, symbol: "LAB_SITUATION_ROWS" },
    { file: L8_FILES.labSituations, symbol: "deriveLabCandidates" },
    { file: F.floodStatement, symbol: "mountFloodStatement" },
  ],
};

// `tour:affordance` widened to the Lab (section 4.4: "the Lab model is in view and the mechanism's reveal names an
// affordance not yet used"). The Lab's tours are unit L7's (LAB_AFFORDANCES, PROPOSED).
export const LAB_TOUR_MOVE: MoveEntry = {
  ...moveOf("tour:affordance"),
  channels: ["rule", "script"],
  trigger:
    "The Lab situations row R-lab-tour (curricula/geo-flood-678/situations.ts LAB_SITUATION_ROWS): a Lab span closed (Reset or a template change) on a guided Lab page while a claim of the page has no seen-enough moment and an affordance its path needs, whose use the record can show, has not been used on the page; once per affordance per page visit. Or ?affordance=<id> at page load (unit L7). Checked by checkPick against a Lab claims part.",
  where: [LAB_PAGES],
  reaches: LAB_AFFORDANCES.filter((a) => a.tour !== null).map((a) => a.id),
  reachesBasis: "The Lab affordances with a tour (claim-affordances-lab.ts LAB_AFFORDANCES, unit L7, PROPOSED).",
  limits: [PROPOSED_L8, "An affordance whose use the record cannot show (model-view) is never raised by the row: it would be raised at every span's close."],
  code: [
    { file: L8_FILES.situations, symbol: "LAB_SITUATION_ROWS" },
    { file: L8_FILES.labSituations, symbol: "deriveLabCandidates" },
    { file: L8_FILES.labAffordances, symbol: "LAB_AFFORDANCES" },
  ],
};

// The Lab's ladder targets as moves, `ladder:lab-<affordance>` (contracts LAB_LADDER_TARGET_IDS), on flood's L2 pattern:
// wordless rungs 1 to 3 (look; point and ring; an encouraging gesture, then point and ring again: no Lab control has a
// standing spot). The rule channel only: the Lab situations' R-lab-tour starts it on its affordance where the page has
// the ladder on (machinery: no page mounts it yet).
export const LAB_LADDER_MOVES: readonly MoveEntry[] = LAB_AFFORDANCES.flatMap((a): MoveEntry[] => {
  const anchor = a.targets.find((t) => t.kind === "anchor");
  if (anchor === undefined || anchor.kind !== "anchor" || a.use.kind === "not-observable") return [];
  return [
    {
      id: `ladder:lab-${a.id}`,
      kind: "ladder-target",
      who: "hazbot",
      what: `A wordless Lab ladder episode on ${a.id} (anchor ${anchor.id}): Hazbot looks at it (1), points at it with a ring (2), points with a ring again after an encouraging gesture (3; no Lab control has a standing spot). The ring is cleared when the episode ends.`,
      tier: "indicate",
      actions: ["lookAt", "pointAt", "pulse", "emote"],
      rung: 1,
      channels: ["rule"],
      trigger: "The Lab situations row R-lab-tour on this affordance, where the page's ladder is on (no page mounts it yet: plan 016 L8 builds the member and the target table).",
      switches: [],
      writes: ["support", "action-dispatched", "uptake"],
      assistance: "cued",
      assistanceNote: "As flood's ladder: the student's use of the affordance during the episode or its grace period is stamped cued with the support of the highest rung reached.",
      words: "none",
      where: [{ sim: "lab", pages: a.pages }],
      aimsAt: ["produced"],
      aimsAtNone: null,
      scope: "items",
      reaches: [a.id],
      reachesBasis: `The target's anchor ${anchor.id} is the affordance's anchor in claim-affordances-lab.ts LAB_AFFORDANCES.`,
      menu: { offered: true },
      limits: [PROPOSED_L8, "Rungs 1 to 3 only: no rung opens anything, presses anything or speaks."],
      code: [
        { file: L8_FILES.labTargets, symbol: "LAB_LADDER_TARGETS" },
        { file: L8_FILES.labSituations, symbol: "labProposalOf" },
      ],
    },
  ];
});

// `tour:model-tab` (section 4.4): Hazbot tours the model tab of the open flood page's companion. The tour itself is unit
// L7's (features/companion.ts modelTabTourScript; contracts MODEL_TAB_TOUR, PROPOSED), played today only with
// tour=model-tab at page load. The companion row R-co-model-tab raises it. Not on any menu: its pointing is at a tab
// anchor of our page (model-tab:<sim>:<page>), which no claim's affordance table holds, so checkPick's G14 pointing
// check would refuse it; the companion row is its check (an effect claim exposed or better, its mechanism with nothing).
export const MODEL_TAB_TOUR_MOVE: MoveEntry = {
  id: "tour:model-tab",
  kind: "tour",
  who: "hazbot",
  what: "A short wordless Hazbot tour of the companion's model tab on the open flood page: look at the tab, point at it, ring it, wait, clear the ring, go home. Nothing is pressed.",
  tier: "indicate",
  actions: ["lookAt", "pointAt", "pulse", "clearPulse", "goHome"],
  rung: null,
  channels: ["rule", "script"],
  trigger:
    "The companion row R-co-model-tab (curricula/geo-flood-678/situations.ts COMPANION_SITUATION_ROWS, read by claims/companion-situations.ts): on a host page with the Lab as its companion, an effect claim (ST-F-011 or ST-F-014, the host's end of a link pair) has exposed or better evidence in the host model, its mechanism claim (ST-F-034 or ST-F-035) has none in either model, and the host model is in view; once per pair per page visit. Or tour=model-tab at page load (unit L7).",
  switches: [],
  writes: ["action-dispatched", "action-rejected"],
  assistance: null,
  assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
  words: "none",
  where: [OPEN_FLOOD],
  aimsAt: ["produced"],
  aimsAtNone: null,
  scope: "any-claim",
  reaches: [],
  reachesBasis: "Points only at the companion's tab anchor model-tab:<sim>:<page> for the setup that reveals the mechanism (features/companion.ts modelTabAnchor).",
  menu: { offered: false, why: "Machinery only (plan 016 L8): posing on the open page waits for plan 019 F5 (open-statements=1); the tab is no affordance of a claim's table, so the companion row, not the menu, is its check." },
  limits: [PROPOSED_L8, "The tab tour's script is unit L7's, PROPOSED (docs/pedagogy/review/affordance-tours-lab.md)."],
  code: [
    { file: L8_FILES.situations, symbol: "COMPANION_SITUATION_ROWS" },
    { file: L8_FILES.companionSituations, symbol: "deriveCompanionCandidates" },
    { file: L8_FILES.companion, symbol: "modelTabTourScript" },
  ],
};

// `ask:link` (new, section 4.4; OL9 "a draft row asking which saved item shows why", the owner's alone): the card or the
// words box asks which saved item shows why; attaching an item is the answer (an idea carrying items of both frames is a
// linked piece, claims/linked.ts). Its words are draft rows W-LK-* (contracts LAB_LINK_WORDS, generated from the authored
// flood wording file's `labLink`). The companion row R-co-link raises it.
export const ASK_LINK_MOVE: MoveEntry = {
  id: "ask:link",
  kind: "elicitation",
  who: "activity",
  what: "The page asks, in its card or the words box, which of the student's saved runs shows why (a draft question); the student answers by attaching a saved item, which makes an idea with items of both models a linked piece.",
  tier: null,
  actions: [],
  rung: null,
  channels: ["rule"],
  trigger:
    "The companion row R-co-link (curricula/geo-flood-678/situations.ts COMPANION_SITUATION_ROWS, read by claims/companion-situations.ts): on a host page with the Lab as its companion, a link pair's effect claim has exposed or better evidence in the host model, its mechanism claim has a Lab seen-enough moment (exposed) on the companion, and no linked piece for the pair exists (claims/linked.ts linkedPieces); once per pair per page visit.",
  switches: ["statements=1"],
  writes: ["support"],
  assistance: "prompted-content",
  assistanceNote: "An item attached after the ask would carry the ask's support (as a card answer does); not built: no page carries the ask yet.",
  words: "draft-rows",
  where: [OPEN_FLOOD],
  aimsAt: ["stated"],
  aimsAtNone: null,
  scope: "statement",
  reaches: [],
  reachesBasis: "Matched by the mechanism claim of the link pair (claims/linked.ts linkPairs).",
  menu: { offered: false, why: "Machinery only (plan 016 L8): no page carries the ask until plan 019 F5 builds the open page's posing (open-statements=1); its words are draft rows (OL9)." },
  limits: [PROPOSED_L8, "Its words are the draft row W-LK-ask-link (OL9, the owner's alone); shown only with drafts=1 and marked."],
  code: [
    { file: L8_FILES.situations, symbol: "COMPANION_SITUATION_ROWS" },
    { file: L8_FILES.companionSituations, symbol: "deriveCompanionCandidates" },
    { file: "apps/activity/src/claims/linked.ts", symbol: "linkedPieces" },
  ],
};

// The Lab face's rule moves (labFace.claims.ruleMoves): what a Lab menu built with `floodRules` appends.
export const LAB_RULE_MOVES: readonly MoveEntry[] = [LAB_CARD_MOVE, LAB_TOUR_MOVE];
// The moves a Lab pick is checked against (claims/pick.ts checkPick and checkMomentPick, `moves`).
export const LAB_PICK_MOVES: readonly MoveEntry[] = [LAB_CARD_MOVE, LAB_TOUR_MOVE, ...LAB_LADDER_MOVES];
// The companion's moves (machinery only until plan 019 F5).
export const COMPANION_MOVES: readonly MoveEntry[] = [MODEL_TAB_TOUR_MOVE, ASK_LINK_MOVE];
