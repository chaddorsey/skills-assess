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

// Places on our own surface a target may name.
export const SURFACE_IDS = ["home", "prompt", "sim"] as const;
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

export type Target =
  | { readonly kind: "anchor"; readonly id: AnchorId }
  | { readonly kind: "surface"; readonly id: SurfaceId }
  | { readonly kind: "region"; readonly region: RegionRef };

export const TARGET_KINDS = ["anchor", "surface", "region"] as const;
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
export interface MoveToAction { readonly type: "moveTo"; readonly target: Target }
export interface LookAtAction { readonly type: "lookAt"; readonly target: Target }
export interface PointAtAction { readonly type: "pointAt"; readonly target: Target }
export interface EmoteAction { readonly type: "emote"; readonly name: Emote }
export interface GoHomeAction { readonly type: "goHome" }
// A nonverbal cue on a control (R24).
export interface PulseAction { readonly type: "pulse"; readonly anchor: AnchorId }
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

// annotate — highlight a region inside the simulation's own rendering (K12).
export interface HighlightAction {
  readonly type: "highlight";
  readonly region: RegionRef;
  readonly style: HighlightStyle;
}
export interface ClearHighlightAction { readonly type: "clearHighlight" }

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
  | LookAtAction
  | PointAtAction
  | EmoteAction
  | GoHomeAction
  | PulseAction
  | SayAction
  | ViewAction
  | RestoreViewAction
  | HighlightAction
  | ClearHighlightAction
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
  "lookAt",
  "pointAt",
  "emote",
  "goHome",
  "pulse",
  "say",
  "view",
  "restoreView",
  "highlight",
  "clearHighlight",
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
  | { readonly kind: "anchor" }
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
  lookAt: { tier: "indicate", words: false, params: { target: { kind: "target" } } },
  pointAt: { tier: "indicate", words: false, params: { target: { kind: "target" } } },
  emote: { tier: "indicate", words: false, params: { name: { kind: "enum", values: EMOTES } } },
  goHome: { tier: "indicate", words: false, params: {} },
  pulse: { tier: "indicate", words: false, params: { anchor: { kind: "anchor" } } },
  say: {
    tier: "indicate",
    words: true,
    params: { presenter: { kind: "enum", values: PRESENTERS }, text: { kind: "text" } },
  },
  view: { tier: "view", words: false, params: { region: { kind: "region" } } },
  restoreView: { tier: "view", words: false, params: {} },
  highlight: {
    tier: "annotate",
    words: false,
    params: { region: { kind: "region" }, style: { kind: "enum", values: HIGHLIGHT_STYLES } },
  },
  clearHighlight: { tier: "annotate", words: false, params: {} },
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
