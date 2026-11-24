// The closed action vocabulary (R13), its tiers (R16), sources (R14) and
// presenters (R25). Types and constant tables only — no behaviour lives here.
// The dispatcher (apps/activity/src/actions) is the only thing that realises
// an action; the script language and every other source are table-driven from
// ACTION_SPECS so the vocabulary is stated exactly once.

export const TIERS = ["indicate", "view", "annotate", "gate", "operate", "edit"] as const;
export type Tier = (typeof TIERS)[number];

export const SOURCES = ["script", "rules", "model"] as const;
export type Source = (typeof SOURCES)[number];

export const PRESENTERS = ["hazbot", "activity"] as const;
export type Presenter = (typeof PRESENTERS)[number];

// Concord's ten anchor test ids, verbatim from
// wildfire-model/src/hazbot/wildfire/anchor-testids.ts at the pin.
// "terrain-button" is the button labelled Setup.
export const ANCHOR_IDS = [
  "restart-button",
  "clear-all-button",
  "terrain-button",
  "spark-button",
  "start-button",
  "fireline-button",
  "helitack-button",
  "terrain-panel-container",
  "terrain-next",
  "terrain-wind",
] as const;
export type AnchorId = (typeof ANCHOR_IDS)[number];

// Controls of the simulation that are NOT among Concord's ten (plan KE3 of
// docs/plans/2026-11-20-003-feat-pedagogical-engine-plan.md), kept apart so
// ANCHOR_IDS stays verbatim Concord's list. All three are upstream test ids:
// "right-panel" is the panel holding the graph, "right-panel-tab" the tab
// that opens and closes it (upstream src/components/right-panel*.tsx), and
// "vegetation-key-switch" the bottom bar's Vegetation Key switch (upstream
// src/components/vegetation-key-switch.tsx; found by Unit E1).
export const EXTRA_ANCHOR_IDS = ["right-panel-tab", "right-panel", "vegetation-key-switch"] as const;
export type ExtraAnchorId = (typeof EXTRA_ANCHOR_IDS)[number];

// Every anchor Hazbot may attend to: Concord's ten, then the extras.
//
// Which actions accept which list is decided here, once:
//  - a target of kind `anchor` (moveTo, stepTo, lookAt, pointAt) and `pulse`
//    accept ANY anchor — they only draw attention (indicate tier);
//  - `cover`, `uncover`, `hold` and `operate` accept Concord's ten ONLY. The
//    shield, the hold predicates (PREDICATE_NEEDS) and the upstream-contract
//    spec are built on those ten; no predicate needs the graph tab; and the
//    engine never gates or operates the graph (it opens it with `openGraph`).
export const ANY_ANCHOR_IDS = [...ANCHOR_IDS, ...EXTRA_ANCHOR_IDS] as const;
export type AnyAnchorId = (typeof ANY_ANCHOR_IDS)[number];

// Places on our own surface a target may name.
// `thinking` is the thinking box's own region (Unit E4); empty unless the page URL carries engine=causal.
export const SURFACE_IDS = ["home", "prompt", "sim", "thinking"] as const;
export type SurfaceId = (typeof SURFACE_IDS)[number];

// Named regions the bridge derives from cell state. `zone`, `spark` and `town`
// take an index; `burned` and `burning` take an optional component index
// (components are ordered largest first; omitted means the largest).
export const REGION_NAMES = ["burned", "burning", "zone", "spark", "town"] as const;
export type RegionName = (typeof REGION_NAMES)[number];

export interface RegionRef {
  readonly name: RegionName;
  readonly index?: number;
}

// A line on the simulation's own graph (plan KE3): one zone's series, and
// either the whole line or its steepest stretch.
export const GRAPH_SERIES = ["zone1", "zone2", "zone3"] as const;
export type GraphSeries = (typeof GRAPH_SERIES)[number];
export const GRAPH_STRETCHES = ["whole", "steepest"] as const;
export type GraphStretch = (typeof GRAPH_STRETCHES)[number];
// How much of the run the graph shows (Unit E11, plan amendment 58): every
// hour ("all") or the simulation's default, the most recent twenty points
// ("recent").
export const GRAPH_RANGES = ["all", "recent"] as const;
export type GraphRange = (typeof GRAPH_RANGES)[number];

export type Target =
  | { readonly kind: "anchor"; readonly id: AnyAnchorId }
  | { readonly kind: "surface"; readonly id: SurfaceId }
  | { readonly kind: "region"; readonly region: RegionRef }
  | { readonly kind: "graph"; readonly series: GraphSeries; readonly stretch: GraphStretch };

export const TARGET_KINDS = ["anchor", "surface", "region", "graph"] as const;
export type TargetKind = (typeof TARGET_KINDS)[number];

export const HIGHLIGHT_STYLES = ["tint", "outline", "blink"] as const;
export type HighlightStyle = (typeof HIGHLIGHT_STYLES)[number];

export const EMOTES = ["react-positive", "react-concern", "celebrate"] as const;
export type Emote = (typeof EMOTES)[number];

// Predicates over the event stream. A hold's `until` and a script's
// `wait for` name one of these; the implementations are registered in
// apps/activity/src/actions/predicates.ts. Release is always decided by code
// reading the stream, never by a model call (R18).
export const PREDICATE_NAMES = [
  "sim.runStarted",
  "sim.runEnded",
  "sim.restarted",
  "sim.sparkPlaced",
  "sim.setupChanged",
  "sim.setupChangedThenRun",
] as const;
export type PredicateName = (typeof PREDICATE_NAMES)[number];

// The controls a student must be able to reach for a predicate to come true.
// The dispatcher rejects a hold whose predicate needs a control that is
// currently covered or held by something other than the hold itself.
export const PREDICATE_NEEDS: { readonly [P in PredicateName]: readonly AnchorId[] } = {
  "sim.runStarted": ["start-button"],
  "sim.runEnded": ["start-button"],
  "sim.restarted": ["restart-button"],
  "sim.sparkPlaced": ["spark-button"],
  "sim.setupChanged": ["terrain-button"],
  "sim.setupChangedThenRun": ["terrain-button", "start-button"],
};

// ---- The actions -----------------------------------------------------------

// indicate — move, look, point, speak, cue. Changes nothing but attention.
// `moveTo` and `goHome` float; `stepTo` is the same journey on foot (the
// walking clip), reserved for select moves (plan KE3, owner decision 17).
export interface MoveToAction { readonly type: "moveTo"; readonly target: Target }
export interface StepToAction { readonly type: "stepTo"; readonly target: Target }
export interface LookAtAction { readonly type: "lookAt"; readonly target: Target }
export interface PointAtAction { readonly type: "pointAt"; readonly target: Target }
export interface EmoteAction { readonly type: "emote"; readonly name: Emote }
export interface GoHomeAction { readonly type: "goHome" }
// A nonverbal cue on a control (R24). Any anchor, extras included.
export interface PulseAction { readonly type: "pulse"; readonly anchor: AnyAnchorId }
// End every pulse ring (owner, 2026-11-23: a pulse stays on, pulsing, until
// cleared — the ladder clears it when its episode ends).
export interface ClearPulseAction { readonly type: "clearPulse" }
// Words. `presenter` says whether Hazbot (a bubble at its head) or the
// activity (the prompt area) is speaking.
export interface SayAction {
  readonly type: "say";
  readonly presenter: Presenter;
  readonly text: string;
}

// view — direct the simulation's camera without changing the experiment (R29).
export interface ViewAction { readonly type: "view"; readonly region: RegionRef }
export interface RestoreViewAction { readonly type: "restoreView" }
// Open or close the simulation's graph panel (plan KE3, owner decision 11).
// The record attributes the resulting ChartTabShown / ChartTabHidden to Hazbot.
export interface OpenGraphAction { readonly type: "openGraph" }
export interface CloseGraphAction { readonly type: "closeGraph" }
// Show all the run's hours on the graph, or only the recent ones, by pressing
// the graph's own "Show All Data" / "Show Recent Data" control (Unit E11, plan
// amendment 58: a view action — it changes what is shown, not the experiment).
// The record attributes the resulting GraphDataRangeToggled to Hazbot.
export interface SetGraphRangeAction { readonly type: "setGraphRange"; readonly range: GraphRange }

// annotate — highlight a region inside the simulation's own rendering (K12).
export interface HighlightAction {
  readonly type: "highlight";
  readonly region: RegionRef;
  readonly style: HighlightStyle;
}
export interface ClearHighlightAction { readonly type: "clearHighlight" }
// Mark a line in the graph's own drawing (patch 0003, owner decision 12).
export interface HighlightGraphAction {
  readonly type: "highlightGraph";
  readonly series: GraphSeries;
  readonly stretch: GraphStretch;
}
export interface ClearGraphHighlightAction { readonly type: "clearGraphHighlight" }

// gate — covers and holds. A hold is presented by the activity only (OD2).
export interface CoverAction { readonly type: "cover"; readonly anchor: AnchorId }
export interface UncoverAction { readonly type: "uncover"; readonly anchor: AnchorId }
export interface HoldAction {
  readonly type: "hold";
  readonly presenter: "activity";
  readonly anchor: AnchorId;
  readonly reason: string;
  readonly until: PredicateName;
  readonly maxMs: number;
}

// operate — act on the simulation itself. In the vocabulary, off by default (D7).
export interface OperateAction { readonly type: "operate"; readonly anchor: AnchorId }

// edit — change what the surface says around the simulation.
export interface SetPromptAction {
  readonly type: "setPrompt";
  readonly presenter: Presenter;
  readonly text: string;
}
export interface ClearPromptAction { readonly type: "clearPrompt" }

export type Action =
  | MoveToAction
  | StepToAction
  | LookAtAction
  | PointAtAction
  | EmoteAction
  | GoHomeAction
  | PulseAction
  | ClearPulseAction
  | SayAction
  | ViewAction
  | RestoreViewAction
  | OpenGraphAction
  | CloseGraphAction
  | SetGraphRangeAction
  | HighlightAction
  | ClearHighlightAction
  | HighlightGraphAction
  | ClearGraphHighlightAction
  | CoverAction
  | UncoverAction
  | HoldAction
  | OperateAction
  | SetPromptAction
  | ClearPromptAction;

export type ActionType = Action["type"];
export type ActionOf<T extends ActionType> = Extract<Action, { type: T }>;

export const ACTION_TYPES = [
  "moveTo",
  "stepTo",
  "lookAt",
  "pointAt",
  "emote",
  "goHome",
  "pulse",
  "clearPulse",
  "say",
  "view",
  "restoreView",
  "openGraph",
  "closeGraph",
  "setGraphRange",
  "highlight",
  "clearHighlight",
  "highlightGraph",
  "clearGraphHighlight",
  "cover",
  "uncover",
  "hold",
  "operate",
  "setPrompt",
  "clearPrompt",
] as const satisfies readonly ActionType[];

// What an action's parameter may hold; enough for a validator and a script
// parser to be driven from the table.
export type ParamSpec =
  | { readonly kind: "target" }
  | { readonly kind: "region" }
  // One of Concord's ten (ANCHOR_IDS).
  | { readonly kind: "anchor" }
  // Any anchor, extras included (ANY_ANCHOR_IDS).
  | { readonly kind: "anyAnchor" }
  | { readonly kind: "text" }
  | { readonly kind: "durationMs" }
  | { readonly kind: "enum"; readonly values: readonly string[] };

export interface ActionSpec<T extends ActionType = ActionType> {
  readonly tier: Tier;
  // True when the action shows words to the student; such an action's type
  // requires `presenter`.
  readonly words: boolean;
  // Every parameter is required; the vocabulary has no optional parameters.
  readonly params: { readonly [P in Exclude<keyof ActionOf<T>, "type">]: ParamSpec };
}

export const ACTION_SPECS: { readonly [T in ActionType]: ActionSpec<T> } = {
  moveTo: { tier: "indicate", words: false, params: { target: { kind: "target" } } },
  stepTo: { tier: "indicate", words: false, params: { target: { kind: "target" } } },
  lookAt: { tier: "indicate", words: false, params: { target: { kind: "target" } } },
  pointAt: { tier: "indicate", words: false, params: { target: { kind: "target" } } },
  emote: { tier: "indicate", words: false, params: { name: { kind: "enum", values: EMOTES } } },
  goHome: { tier: "indicate", words: false, params: {} },
  pulse: { tier: "indicate", words: false, params: { anchor: { kind: "anyAnchor" } } },
  clearPulse: { tier: "indicate", words: false, params: {} },
  say: {
    tier: "indicate",
    words: true,
    params: { presenter: { kind: "enum", values: PRESENTERS }, text: { kind: "text" } },
  },
  view: { tier: "view", words: false, params: { region: { kind: "region" } } },
  restoreView: { tier: "view", words: false, params: {} },
  openGraph: { tier: "view", words: false, params: {} },
  closeGraph: { tier: "view", words: false, params: {} },
  setGraphRange: { tier: "view", words: false, params: { range: { kind: "enum", values: GRAPH_RANGES } } },
  highlight: {
    tier: "annotate",
    words: false,
    params: { region: { kind: "region" }, style: { kind: "enum", values: HIGHLIGHT_STYLES } },
  },
  clearHighlight: { tier: "annotate", words: false, params: {} },
  highlightGraph: {
    tier: "annotate",
    words: false,
    params: { series: { kind: "enum", values: GRAPH_SERIES }, stretch: { kind: "enum", values: GRAPH_STRETCHES } },
  },
  clearGraphHighlight: { tier: "annotate", words: false, params: {} },
  cover: { tier: "gate", words: false, params: { anchor: { kind: "anchor" } } },
  uncover: { tier: "gate", words: false, params: { anchor: { kind: "anchor" } } },
  hold: {
    tier: "gate",
    words: true,
    params: {
      presenter: { kind: "enum", values: ["activity"] },
      anchor: { kind: "anchor" },
      reason: { kind: "text" },
      until: { kind: "enum", values: PREDICATE_NAMES },
      maxMs: { kind: "durationMs" },
    },
  },
  operate: { tier: "operate", words: false, params: { anchor: { kind: "anchor" } } },
  setPrompt: {
    tier: "edit",
    words: true,
    params: { presenter: { kind: "enum", values: PRESENTERS }, text: { kind: "text" } },
  },
  clearPrompt: { tier: "edit", words: false, params: {} },
};

// The longest a hold may last, whatever its own maximum says (OD2).
export const HOLD_MAX_MS_LIMIT = 300_000;
// The longest text any word-bearing action may carry.
export const TEXT_MAX_LENGTH = 400;

// ---- Permissions -----------------------------------------------------------

export type Permissions = { readonly [S in Source]: { readonly [T in Tier]: boolean } };

// `operate` is off for every source (D7). The model may not gate (OD2) and
// does not edit the surface by default.
export const DEFAULT_PERMISSIONS: Permissions = {
  script: { indicate: true, view: true, annotate: true, gate: true, operate: false, edit: true },
  rules: { indicate: true, view: true, annotate: true, gate: true, operate: false, edit: true },
  model: { indicate: true, view: true, annotate: true, gate: false, operate: false, edit: false },
};

// ---- The envelope a source hands to the dispatcher ---------------------------

export interface ActionRequest {
  readonly source: Source;
  readonly action: Action;
}

export const REJECTION_CODES = [
  "unknown-type",
  "missing-parameter",
  "invalid-parameter",
  "unknown-target",
  "not-permitted",
  "hold-unreachable",
  "refused",
] as const;
export type RejectionCode = (typeof REJECTION_CODES)[number];

export type DispatchResult =
  | { readonly ok: true; readonly seq: number }
  | { readonly ok: false; readonly code: RejectionCode; readonly reason: string; readonly seq: number };
